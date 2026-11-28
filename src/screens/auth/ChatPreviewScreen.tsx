import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import AnimatedReanimated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components-next';
import { AuthStackParamList } from '@/navigation/stack/AuthStack';
import { ChevronLeft, DoubleCheckIcon } from '@/svg-icons';
import { tailwind } from '@/theme';
import { useHaptic, useScaleAnimation } from '@/utils';

import { AudioRecorder } from '@/screens/chat-screen/components/audio-recorder/AudioRecorder';
import {
  AudioStatus,
  startPlayer,
  stopPlayer,
} from '@/screens/chat-screen/components/audio-recorder';
import type { AttachmentFile } from '@/store/conversation/conversationTypes';

import { ChatComposer } from './login-preview/ChatComposer';

const WALLPAPER = '#F3EEE4';
const HEADER = '#F7F4EE';
const INK = '#0C0C0C';
const INCOMING = '#FFFFFF';
const OUTGOING = '#D8F5C8';
const TIME = '#667781';
const NEON = '#70F250';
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

type ThreadItem = { id: string; kind: 'date'; label: string } | TextMessage | AudioMessage;

const INITIAL_THREAD: ThreadItem[] = [
  { id: 'date', kind: 'date', label: 'Ontem' },
  { id: 'm1', kind: 'text', mine: false, text: 'Luciano!!!\nBoa Tarde', time: '13:39' },
  { id: 'm2', kind: 'text', mine: true, text: 'Oi', time: '13:40' },
  { id: 'm3', kind: 'text', mine: false, text: 'Tá pela Jurema?', time: '13:45' },
  { id: 'm4', kind: 'text', mine: false, text: 'Tudo Bem?', time: '13:45' },
];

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
  const [thread, setThread] = useState<ThreadItem[]>(INITIAL_THREAD);
  const listRef = useRef<ScrollView>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const enter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);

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
    <View style={[tailwind.style('flex-1'), { backgroundColor: WALLPAPER }]}>
      <View style={{ backgroundColor: HEADER, paddingTop: insets.top }}>
        <View style={tailwind.style('flex-row items-center px-1 h-14')}>
          <HeaderButton label="Voltar" onPress={() => navigation.goBack()}>
            <Icon size={22} icon={<ChevronLeft stroke={INK} strokeWidth={2} />} />
          </HeaderButton>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              borderWidth: params.hasStatusRing ? 2 : 0,
              borderColor: NEON,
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
          <Text
            numberOfLines={1}
            style={tailwind.style('flex-1 text-[17px] font-inter-semibold-20 text-[#0C0C0C]')}>
            {params.title}
          </Text>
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
        <ScrollView
          ref={listRef}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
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
            return <TextBubble key={item.id} message={item} />;
          })}
        </ScrollView>
      </Animated.View>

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
            onChangeText={setDraft}
            onSend={sendDraft}
            onMic={() => setIsRecording(true)}
          />
        )}
      </KeyboardStickyView>
    </View>
  );
};

export default ChatPreviewScreen;
