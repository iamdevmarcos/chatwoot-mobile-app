import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import {
  KeyboardChatScrollView,
  KeyboardStickyView,
  type KeyboardChatScrollViewRef,
} from 'react-native-keyboard-controller';
import AnimatedReanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Image } from 'expo-image';
import { Galeria } from '@nandorojo/galeria';
import { Icon } from '@/components-next';
import type { AuthStackParamList } from '@/navigation/stack/authStackTypes';
import { ChevronLeft, DoubleCheckIcon } from '@/svg-icons';
import { tailwind } from '@/theme';
import { useHaptic, useScaleAnimation } from '@/utils';
import {
  filterValidMediaAssets,
  isVideoAsset,
  pickFromCamera,
  pickFromGallery,
} from '@/utils/conversationMediaPicker';
import { showToast } from '@/utils/toastUtils';

import { AudioRecorder } from '@/screens/chat-screen/components/audio-recorder/AudioRecorder';
import {
  AudioStatus,
  startPlayer,
  stopPlayer,
} from '@/screens/chat-screen/components/audio-recorder';
import type { AttachmentFile } from '@/store/conversation/conversationTypes';

import { AttachAction } from './login-preview/AttachMenu';
import { COMPOSER_SPRING } from './login-preview/composerMotion';
import { ChatComposer } from './login-preview/ChatComposer';
import { CHAT_PAPER, ChatWallpaper } from './login-preview/ChatWallpaper';
import {
  CameraGlyph,
  ChatsGlyph,
  MailGlyph,
  PeopleGlyph,
  PhoneGlyph,
} from './login-preview/glyphs';
import type { ChannelMark } from './login-preview/inboxCatalog';
import { COLOR_BRAND } from '@/theme/brandColors';

const HEADER = '#F7F4EE';
const HAIRLINE = '#E4E4E4';
const CHANNEL = '#5C5C5C';
const INK = '#0C0C0C';
const INCOMING = '#FFFFFF';
const OUTGOING = '#D8F5C8';
const TIME = '#667781';
const READ = '#228BE6';
const ENTRY_MS = 300;
const ENTRY_OFFSET = 8;

type ChatRoute = RouteProp<AuthStackParamList, 'ChatPreview'>;

interface TextMessage {
  id: string;
  kind: 'text';
  mine: boolean;
  text: string;
  time: string;
}

interface AudioMessage {
  id: string;
  kind: 'audio';
  mine: boolean;
  uri: string;
  time: string;
}

interface ImageMessage {
  id: string;
  kind: 'image';
  mine: boolean;
  uri: string;
  time: string;
  width?: number;
  height?: number;
}

interface VideoMessage {
  id: string;
  kind: 'video';
  mine: boolean;
  uri: string;
  time: string;
}

type ThreadItem =
  | { id: string; kind: 'date'; label: string }
  | TextMessage
  | AudioMessage
  | ImageMessage
  | VideoMessage;

const INITIAL_THREAD: ThreadItem[] = [
  { id: 'date', kind: 'date', label: 'Ontem' },
  { id: 'm1', kind: 'text', mine: false, text: 'Luciano!!!\nBoa Tarde', time: '13:39' },
  { id: 'm2', kind: 'text', mine: true, text: 'Oi', time: '13:40' },
  { id: 'm3', kind: 'text', mine: false, text: 'Tá pela Jurema?', time: '13:45' },
  { id: 'm4', kind: 'text', mine: false, text: 'Tudo Bem?', time: '13:45' },
];

function HeaderChannelIcon({ mark }: { mark: ChannelMark }) {
  if (mark === 'phone') return <PhoneGlyph color={CHANNEL} size={14} />;
  if (mark === 'camera') return <CameraGlyph color={CHANNEL} size={14} />;
  if (mark === 'people') return <PeopleGlyph color={CHANNEL} size={14} />;
  if (mark === 'mail') return <MailGlyph color={CHANNEL} size={14} />;
  return <ChatsGlyph color={CHANNEL} size={14} />;
}

function HeaderButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress?: () => void;
  children: React.ReactNode;
}) {
  const { handlers, animatedStyle } = useScaleAnimation({
    type: 'timing',
    value: 0.97,
    config: { duration: 120 },
  });

  return (
    <AnimatedReanimated.View style={animatedStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        hitSlop={8}
        {...handlers}
        style={tailwind.style('w-9 h-9 items-center justify-center')}>
        {children}
      </Pressable>
    </AnimatedReanimated.View>
  );
}

function AudioBubble({ message }: { message: AudioMessage }) {
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    return () => {
      stopPlayer().catch(() => undefined);
    };
  }, []);

  const toggle = () => {
    if (isPlaying) {
      stopPlayer()
        .catch(() => undefined)
        .finally(() => setIsPlaying(false));
      return;
    }
    startPlayer(message.uri, ({ status }) => {
      if (status === AudioStatus.STOPPED) setIsPlaying(false);
    })
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  };

  return (
    <Pressable
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel="Mensagem de áudio"
      style={{
        alignSelf: 'flex-end',
        backgroundColor: OUTGOING,
        borderRadius: 16,
        borderBottomRightRadius: 4,
        paddingHorizontal: 12,
        paddingTop: 8,
        paddingBottom: 4,
        marginBottom: 3,
      }}>
      <Text style={tailwind.style('text-[16px] leading-5 font-inter-medium-24 text-[#0C0C0C]')}>
        {isPlaying ? 'Reproduzindo áudio' : 'Mensagem de áudio'}
      </Text>
      <View style={tailwind.style('flex-row items-center justify-end mt-0.5')}>
        <Text style={[tailwind.style('text-[11px] font-inter-normal-20'), { color: TIME }]}>
          {message.time}
        </Text>
        <View style={tailwind.style('ml-1')}>
          <Icon size={14} icon={<DoubleCheckIcon stroke={READ} />} />
        </View>
      </View>
    </Pressable>
  );
}

function mediaBubbleSize(width?: number, height?: number) {
  const maxSide = 220;
  if (!width || !height || width <= 0 || height <= 0) {
    return { width: maxSide, height: Math.round(maxSide * 0.75) };
  }
  const ratio = width / height;
  if (width >= height) {
    return { width: maxSide, height: Math.max(96, Math.round(maxSide / ratio)) };
  }
  return { width: Math.max(96, Math.round(maxSide * ratio)), height: maxSide };
}

function ImageBubble({ message }: { message: ImageMessage }) {
  const size = mediaBubbleSize(message.width, message.height);
  return (
    <View
      style={{
        alignSelf: message.mine ? 'flex-end' : 'flex-start',
        maxWidth: '78%',
        backgroundColor: message.mine ? OUTGOING : INCOMING,
        borderRadius: 16,
        borderBottomRightRadius: message.mine ? 4 : 16,
        borderBottomLeftRadius: message.mine ? 16 : 4,
        padding: 3,
        marginBottom: 3,
        overflow: 'hidden',
      }}>
      <Galeria urls={[message.uri]} theme="dark">
        <Galeria.Image>
          <Image
            source={{ uri: message.uri }}
            contentFit="cover"
            accessibilityLabel="Ampliar foto"
            style={{ width: size.width, height: size.height, borderRadius: 13 }}
          />
        </Galeria.Image>
      </Galeria>
      <View style={tailwind.style('flex-row items-center justify-end px-1.5 pb-0.5 pt-1')}>
        <Text style={[tailwind.style('text-[11px] font-inter-normal-20'), { color: TIME }]}>
          {message.time}
        </Text>
        {message.mine ? (
          <View style={tailwind.style('ml-1')}>
            <Icon size={14} icon={<DoubleCheckIcon stroke={READ} />} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

function VideoBubble({ message }: { message: VideoMessage }) {
  return (
    <View
      style={{
        alignSelf: message.mine ? 'flex-end' : 'flex-start',
        maxWidth: '78%',
        backgroundColor: message.mine ? OUTGOING : INCOMING,
        borderRadius: 16,
        borderBottomRightRadius: message.mine ? 4 : 16,
        borderBottomLeftRadius: message.mine ? 16 : 4,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 3,
      }}>
      <Text style={tailwind.style('text-[15px] font-inter-medium-24 text-[#0C0C0C]')}>
        Vídeo anexado
      </Text>
      <View style={tailwind.style('flex-row items-center justify-end mt-1')}>
        <Text style={[tailwind.style('text-[11px] font-inter-normal-20'), { color: TIME }]}>
          {message.time}
        </Text>
        {message.mine ? (
          <View style={tailwind.style('ml-1')}>
            <Icon size={14} icon={<DoubleCheckIcon stroke={READ} />} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

function TextBubble({ message }: { message: TextMessage }) {
  return (
    <View
      style={{
        alignSelf: message.mine ? 'flex-end' : 'flex-start',
        maxWidth: '78%',
        backgroundColor: message.mine ? OUTGOING : INCOMING,
        borderRadius: 16,
        borderBottomRightRadius: message.mine ? 4 : 16,
        borderBottomLeftRadius: message.mine ? 16 : 4,
        paddingHorizontal: 10,
        paddingTop: 6,
        paddingBottom: 4,
        marginBottom: 3,
      }}>
      <Text style={tailwind.style('text-[16px] leading-5 font-inter-normal-20 text-[#0C0C0C]')}>
        {message.text}
      </Text>
      <View style={tailwind.style('flex-row items-center justify-end mt-0.5')}>
        <Text style={[tailwind.style('text-[11px] font-inter-normal-20'), { color: TIME }]}>
          {message.time}
        </Text>
        {message.mine ? (
          <View style={tailwind.style('ml-1')}>
            <Icon size={14} icon={<DoubleCheckIcon stroke={READ} />} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const ChatPreviewScreen = () => {
  const navigation = useNavigation();
  const { params } = useRoute<ChatRoute>();
  const insets = useSafeAreaInsets();
  const tap = useHaptic('selection');
  const [draft, setDraft] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [privateNote, setPrivateNote] = useState(false);
  const [signatureOn, setSignatureOn] = useState(false);
  const attachScrim = useSharedValue(0);
  const [thread, setThread] = useState<ThreadItem[]>(INITIAL_THREAD);
  const listRef = useRef<KeyboardChatScrollViewRef>(null);
  const listMetrics = useRef({ content: 0, viewport: 0, inset: 0 });
  const [reduceMotion, setReduceMotion] = useState(false);
  const enter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    attachScrim.value = reduceMotion
      ? attachOpen
        ? 1
        : 0
      : withSpring(attachOpen ? 1 : 0, COMPOSER_SPRING);
  }, [attachOpen, attachScrim, reduceMotion]);

  const attachScrimStyle = useAnimatedStyle(() => ({
    opacity: attachScrim.value * 0.04,
  }));

  useEffect(() => {
    if (reduceMotion) {
      enter.setValue(1);
      return;
    }
    Animated.timing(enter, {
      toValue: 1,
      duration: ENTRY_MS,
      useNativeDriver: true,
    }).start();
  }, [enter, reduceMotion]);

  const sendDraft = useCallback(() => {
    const text = draft.trim();
    if (!text) {
      return;
    }
    const now = new Date();
    const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    setThread(current => [
      ...current,
      { id: `${now.getTime()}`, kind: 'text', mine: true, text, time },
    ]);
    setDraft('');
    tap();
  }, [draft, tap]);

  const appendMedia = useCallback(
    (assets: Awaited<ReturnType<typeof pickFromGallery>>) => {
      if (!assets.length) return;
      const now = new Date();
      const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      const rows: ThreadItem[] = assets
        .filter(asset => asset.uri)
        .map((asset, index) => {
          const base = { id: `${now.getTime()}-${index}`, mine: true, time, uri: asset.uri ?? '' };
          if (isVideoAsset(asset)) {
            return { ...base, kind: 'video' as const };
          }
          return {
            ...base,
            kind: 'image' as const,
            width: asset.width,
            height: asset.height,
          };
        });
      if (!rows.length) return;
      setThread(current => [...current, ...rows]);
      tap?.();
    },
    [tap],
  );

  const sendVoiceNote = useCallback(
    (file: AttachmentFile) => {
      const now = new Date();
      const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      setThread(current => [
        ...current,
        { id: `${now.getTime()}`, kind: 'audio', mine: true, uri: file.uri, time },
      ]);
      tap();
    },
    [tap],
  );

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: CHAT_PAPER }]}>
      <ChatWallpaper forceLight />
      <View
        style={{
          backgroundColor: HEADER,
          paddingTop: insets.top,
          borderBottomWidth: 0.5,
          borderBottomColor: HAIRLINE,
        }}>
        <View
          style={[
            tailwind.style('flex-row items-center px-1'),
            { minHeight: 56, paddingVertical: 6 },
          ]}>
          <HeaderButton label="Voltar" onPress={() => navigation.goBack()}>
            <Icon size={22} icon={<ChevronLeft stroke={INK} strokeWidth={2} />} />
          </HeaderButton>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              borderWidth: params.hasStatusRing ? 2 : 0,
              borderColor: COLOR_BRAND,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 8,
            }}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: params.avatarColor,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text style={tailwind.style('text-[11px] font-inter-semibold-20 text-white')}>
                {params.initials}
              </Text>
            </View>
          </View>
          <View style={tailwind.style('flex-1 mr-2')}>
            <Text
              numberOfLines={1}
              style={tailwind.style('text-[17px] font-inter-semibold-20 text-[#0C0C0C]')}>
              {params.title}
            </Text>
            {params.channelName ? (
              <View style={tailwind.style('flex-row items-center mt-0.5')}>
                <HeaderChannelIcon mark={params.channelMark} />
                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    marginLeft: 4,
                    color: CHANNEL,
                    fontSize: 13,
                    lineHeight: 18,
                    fontFamily: 'Inter-400-20',
                  }}>
                  {params.channelName}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <Animated.View
        style={{
          flex: 1,
          opacity: enter,
          transform: [
            {
              translateY: enter.interpolate({
                inputRange: [0, 1],
                outputRange: [reduceMotion ? 0 : ENTRY_OFFSET, 0],
              }),
            },
          ],
        }}>
        <KeyboardChatScrollView
          ref={listRef}
          style={{ flex: 1 }}
          keyboardLiftBehavior="always"
          applyWorkaroundForContentInsetHitTestBug
          onLayout={event => {
            listMetrics.current.viewport = event.nativeEvent.layout.height;
          }}
          onContentInsetChange={insets => {
            listMetrics.current.inset = insets.bottom;
          }}
          onContentSizeChange={(_width, height) => {
            listMetrics.current.content = height;
            const { viewport, inset } = listMetrics.current;
            if (!viewport) return;
            listRef.current?.scrollTo({
              y: Math.max(0, height - viewport + inset),
              animated: true,
            });
          }}
          contentContainerStyle={{ paddingHorizontal: 10, paddingTop: 8, paddingBottom: 12 }}
          keyboardShouldPersistTaps="handled">
          {thread.map(item => {
            if (item.kind === 'date') {
              return (
                <View key={item.id} style={tailwind.style('items-center my-2')}>
                  <View
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}>
                    <Text
                      style={[tailwind.style('text-[12px] font-inter-medium-24'), { color: TIME }]}>
                      {item.label}
                    </Text>
                  </View>
                </View>
              );
            }
            if (item.kind === 'audio') return <AudioBubble key={item.id} message={item} />;
            if (item.kind === 'image') return <ImageBubble key={item.id} message={item} />;
            if (item.kind === 'video') return <VideoBubble key={item.id} message={item} />;
            return <TextBubble key={item.id} message={item} />;
          })}
        </KeyboardChatScrollView>
      </Animated.View>

      <AnimatedReanimated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { zIndex: 2, backgroundColor: INK }, attachScrimStyle]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fechar anexo"
        onPress={() => setAttachOpen(false)}
        style={[StyleSheet.absoluteFill, { zIndex: 2, opacity: attachOpen ? 1 : 0 }]}
        pointerEvents={attachOpen ? 'auto' : 'none'}
      />
      <View style={{ zIndex: 3 }}>
        <KeyboardStickyView>
          {isRecording ? (
            <View style={{ backgroundColor: HEADER, paddingBottom: insets.bottom }}>
              <AudioRecorder
                audioFormat="audio/m4a"
                onDismiss={() => setIsRecording(false)}
                onRecordingComplete={sendVoiceNote}
              />
            </View>
          ) : (
            <ChatComposer
              value={draft}
              reduceMotion={reduceMotion}
              bottomInset={insets.bottom}
              menuOpen={attachOpen}
              privateNote={privateNote}
              signatureOn={signatureOn}
              onChangeText={setDraft}
              onSend={sendDraft}
              onMic={() => {
                setAttachOpen(false);
                setIsRecording(true);
              }}
              onCamera={() => {
                tap?.();
                setAttachOpen(false);
                void pickFromCamera()
                  .then(assets => {
                    const accepted = filterValidMediaAssets(assets);
                    if (assets.length && !accepted.length) {
                      showToast({ message: 'O arquivo passou do limite de 20 MB.' });
                      return;
                    }
                    appendMedia(accepted);
                    listRef.current?.scrollToEnd({ animated: true });
                  })
                  .catch(() => {
                    showToast({ message: 'Não foi possível abrir a câmera.' });
                  });
              }}
              onToggleMenu={() => {
                tap?.();
                setAttachOpen(open => !open);
              }}
              onTogglePrivateNote={() => {
                tap?.();
                setPrivateNote(note => !note);
              }}
              onSelectAttach={(action: AttachAction) => {
                tap?.();
                if (action === 'signature') {
                  setSignatureOn(on => !on);
                  setAttachOpen(false);
                  return;
                }
                if (action === 'media') {
                  setAttachOpen(false);
                  void pickFromGallery()
                    .then(assets => {
                      const accepted = filterValidMediaAssets(assets);
                      if (assets.length && !accepted.length) {
                        showToast({ message: 'O arquivo passou do limite de 20 MB.' });
                        return;
                      }
                      appendMedia(accepted);
                      listRef.current?.scrollToEnd({ animated: true });
                    })
                    .catch(() => {
                      showToast({ message: 'Não foi possível abrir a galeria.' });
                    });
                  return;
                }
                setAttachOpen(false);
              }}
            />
          )}
        </KeyboardStickyView>
      </View>
    </View>
  );
};

export default ChatPreviewScreen;
