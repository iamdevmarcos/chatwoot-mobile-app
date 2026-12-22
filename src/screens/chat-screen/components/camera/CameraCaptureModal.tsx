import React, { type ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, StyleSheet, Text, View } from 'react-native';
import { type CameraType, CameraView } from 'expo-camera';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import type { Asset } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components-next/common';
import i18n from '@/i18n';
import { ScalePressable } from '@/screens/crm/components/crmUi';
import { CloseIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { useHaptic } from '@/utils';
import { pickFromGallery } from '@/utils/conversationMediaPicker';

import { assetFromPicture, assetFromRecentPhoto, type RecentPhoto } from './cameraAsset';
import { FlashIcon, FlipCameraIcon, GalleryIcon } from './cameraIcons';
import { RecentPhotosStrip } from './RecentPhotosStrip';
import { useCaptureAccess } from './useCaptureAccess';
import { useRecentPhotos } from './useRecentPhotos';

const PHOTO_QUALITY = 0.85;
const ICON_SIZE = 24;
const WHITE = '#FFFFFF';
const INK = '#0C0C0C';

type CaptureProps = {
  onClose: () => void;
  onPicked: (assets: Asset[]) => void;
};

const RoundButton = ({
  label,
  testID,
  icon,
  disabled,
  onPress,
}: {
  label: string;
  testID: string;
  icon: ReactNode;
  disabled?: boolean;
  onPress: () => void;
}) => (
  <ScalePressable
    testID={testID}
    accessibilityRole="button"
    accessibilityLabel={label}
    disabled={disabled}
    onPress={onPress}
    style={styles.roundButton}>
    <Icon icon={icon} size={ICON_SIZE} />
  </ScalePressable>
);

const CameraNotice = ({ text, onOpenSettings }: { text: string; onOpenSettings?: () => void }) => {
  const tailwind = useTailwind();
  return (
    <View style={styles.notice}>
      <Text style={[tailwind.style('text-base font-inter-normal-20 text-center'), styles.white]}>
        {text}
      </Text>
      {onOpenSettings ? (
        <ScalePressable
          testID="camera-open-settings"
          accessibilityRole="button"
          onPress={onOpenSettings}
          style={styles.noticeAction}>
          <Text style={[tailwind.style('text-base font-inter-medium-24'), styles.onGreen]}>
            {i18n.t('CAMERA_CAPTURE.OPEN_SETTINGS')}
          </Text>
        </ScalePressable>
      ) : null}
    </View>
  );
};

const PhotoReview = ({
  photo,
  onRetake,
  onSend,
}: {
  photo: Asset;
  onRetake: () => void;
  onSend: () => void;
}) => {
  const tailwind = useTailwind();
  const insets = useSafeAreaInsets();
  return (
    <View
      testID="camera-review"
      style={[styles.review, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <Image source={{ uri: photo.uri }} contentFit="contain" style={styles.reviewPhoto} />
      <View style={styles.reviewActions}>
        <ScalePressable
          testID="camera-retake"
          accessibilityRole="button"
          onPress={onRetake}
          style={[styles.reviewButton, styles.retake]}>
          <Text style={[tailwind.style('text-base font-inter-medium-24'), styles.white]}>
            {i18n.t('CAMERA_CAPTURE.RETAKE')}
          </Text>
        </ScalePressable>
        <ScalePressable
          testID="camera-send"
          accessibilityRole="button"
          onPress={onSend}
          style={[styles.reviewButton, styles.send]}>
          <Text style={[tailwind.style('text-base font-inter-medium-24'), styles.onGreen]}>
            {i18n.t('CAMERA_CAPTURE.SEND')}
          </Text>
        </ScalePressable>
      </View>
    </View>
  );
};

export const CameraCapture = ({ onClose, onPicked }: CaptureProps) => {
  const insets = useSafeAreaInsets();
  const haptic = useHaptic();
  const cameraRef = useRef<CameraView>(null);
  const open = useRef(true);
  const working = useRef(false);
  const delivered = useRef(false);
  const [taken, setTaken] = useState<Asset | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [facing, setFacing] = useState<CameraType>('back');
  const [flashOn, setFlashOn] = useState(false);
  const [preparingId, setPreparingId] = useState<string | null>(null);
  const { camera, photos: photosAccess, allowPhotos } = useCaptureAccess();
  const { photos, loadMore, chooseMore } = useRecentPhotos(photosAccess);

  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  const deliver = (assets: Asset[]) => {
    if (delivered.current || assets.length === 0) return;
    delivered.current = true;
    onPicked(assets);
  };

  const run = async (
    task: () => Promise<Asset[]>,
    onAssets: (assets: Asset[]) => void,
    failureKey: string,
  ) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    try {
      const assets = await task();
      if (open.current) onAssets(assets);
    } catch {
      if (open.current) Alert.alert(i18n.t(failureKey));
    } finally {
      working.current = false;
      if (open.current) {
        setBusy(false);
        setPreparingId(null);
      }
    }
  };

  const takePhoto = () => {
    haptic?.();
    void run(
      async () => {
        const picture = await cameraRef.current?.takePictureAsync({ quality: PHOTO_QUALITY });
        if (!picture) throw new Error('capture-unavailable');
        return [await assetFromPicture(picture)];
      },
      ([photo]) => setTaken(photo),
      'CAMERA_CAPTURE.CAPTURE_FAILED',
    );
  };

  const pickRecent = (photo: RecentPhoto) => {
    haptic?.();
    setPreparingId(photo.id);
    void run(
      async () => [await assetFromRecentPhoto(photo)],
      deliver,
      'CAMERA_CAPTURE.PHOTO_FAILED',
    );
  };

  const openGallery = () => {
    void run(pickFromGallery, deliver, 'CAMERA_CAPTURE.PHOTO_FAILED');
  };

  const cameraOn = camera === 'granted' && !failed;

  return (
    <View
      testID="camera-capture"
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar style="light" />
      <View style={styles.topBar}>
        <RoundButton
          testID="camera-close"
          label={i18n.t('CAMERA_CAPTURE.CLOSE')}
          icon={<CloseIcon stroke={WHITE} />}
          onPress={onClose}
        />
        {cameraOn && facing === 'back' ? (
          <RoundButton
            testID="camera-flash"
            label={i18n.t(flashOn ? 'CAMERA_CAPTURE.FLASH_OFF' : 'CAMERA_CAPTURE.FLASH_ON')}
            icon={<FlashIcon off={!flashOn} />}
            onPress={() => setFlashOn(current => !current)}
          />
        ) : null}
      </View>

      <View style={styles.stage}>
        {cameraOn ? (
          <CameraView
            ref={cameraRef}
            testID="camera-preview"
            style={styles.preview}
            facing={facing}
            flash={flashOn && facing === 'back' ? 'on' : 'off'}
            ratio="4:3"
            onCameraReady={() => setReady(true)}
            onMountError={() => setFailed(true)}
          />
        ) : null}
        {camera === 'denied' ? (
          <CameraNotice
            text={i18n.t('CAMERA_CAPTURE.CAMERA_DENIED')}
            onOpenSettings={() => void Linking.openSettings()}
          />
        ) : null}
        {camera === 'granted' && failed ? (
          <CameraNotice text={i18n.t('CAMERA_CAPTURE.CAMERA_UNAVAILABLE')} />
        ) : null}
      </View>

      <View style={styles.controls}>
        <RecentPhotosStrip
          access={photosAccess}
          photos={photos}
          preparingId={preparingId}
          disabled={busy}
          onPick={pickRecent}
          onLoadMore={loadMore}
          onAllow={() => void allowPhotos().catch(() => undefined)}
          onChooseMore={() => void chooseMore().catch(() => undefined)}
        />
        <View style={styles.shutterRow}>
          <RoundButton
            testID="camera-gallery"
            label={i18n.t('CAMERA_CAPTURE.OPEN_GALLERY')}
            icon={<GalleryIcon />}
            disabled={busy}
            onPress={openGallery}
          />
          <ScalePressable
            testID="camera-shutter"
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CAMERA_CAPTURE.TAKE_PHOTO')}
            disabled={!cameraOn || !ready || busy}
            onPress={takePhoto}
            style={[styles.shutter, !cameraOn || !ready ? styles.dimmed : null]}>
            <View style={styles.shutterCore}>
              {busy && !preparingId ? <ActivityIndicator color={INK} /> : null}
            </View>
          </ScalePressable>
          <RoundButton
            testID="camera-flip"
            label={i18n.t('CAMERA_CAPTURE.FLIP')}
            icon={<FlipCameraIcon />}
            disabled={!cameraOn || busy}
            onPress={() => setFacing(current => (current === 'back' ? 'front' : 'back'))}
          />
        </View>
      </View>
      {taken ? (
        <PhotoReview
          photo={taken}
          onRetake={() => setTaken(null)}
          onSend={() => {
            haptic?.();
            deliver([taken]);
          }}
        />
      ) : null}
    </View>
  );
};

export const CameraCaptureModal = ({
  visible,
  onClose,
  onPicked,
}: CaptureProps & { visible: boolean }) => (
  <Modal
    visible={visible}
    animationType="slide"
    statusBarTranslucent
    navigationBarTranslucent
    onRequestClose={onClose}>
    {visible ? <CameraCapture onClose={onClose} onPicked={onPicked} /> : null}
  </Modal>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  white: { color: WHITE },
  onGreen: { color: INK },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  roundButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  preview: { width: '100%', aspectRatio: 3 / 4, maxHeight: '100%' },
  notice: { alignItems: 'center', gap: 20, paddingHorizontal: 32 },
  noticeAction: {
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#70F250',
  },
  controls: { gap: 20, paddingTop: 12, paddingBottom: 16 },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterCore: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: WHITE,
  },
  dimmed: { opacity: 0.4 },
  review: { ...StyleSheet.absoluteFill, backgroundColor: '#000000' },
  reviewPhoto: { flex: 1 },
  reviewActions: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 16 },
  reviewButton: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retake: { backgroundColor: 'rgba(255, 255, 255, 0.16)' },
  send: { backgroundColor: '#70F250' },
});
