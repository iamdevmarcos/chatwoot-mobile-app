import React from 'react';
import type { SharedValue } from 'react-native-reanimated';
import TestRenderer, { act } from 'react-test-renderer';

import { AttachmentPanel, type AttachmentKey } from '../AttachmentPanel';
import { CameraButton } from '../buttons/CameraButton';
import { ReplySendOrMicButton } from '../buttons/ReplySendOrMicButton';

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { out: () => undefined, cubic: undefined },
    useAnimatedStyle: (build: () => object) => build(),
    useSharedValue: (value: number) => ({ value }),
    withDelay: (_delay: number, value: number) => value,
    withTiming: (value: number) => value,
  };
});
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (callback: (...args: unknown[]) => void, ...args: unknown[]) => callback(...args),
}));
jest.mock('react-native-gesture-handler', () => {
  const pan: Record<string, unknown> = {};
  const chained = ['enabled', 'maxPointers', 'activateAfterLongPress', 'shouldCancelWhenOutside'];
  chained.forEach(name => (pan[name] = () => pan));
  ['onStart', 'onUpdate', 'onFinalize'].forEach(name => {
    pan[name] = (handler: unknown) => {
      pan[`${name}Handler`] = handler;
      return pan;
    };
  });
  return {
    pan,
    Gesture: { Pan: () => pan },
    GestureDetector: ({ children }: { children: React.ReactNode }) => children,
  };
});
jest.mock('react-native-keyboard-controller', () => ({
  useReanimatedKeyboardAnimation: () => ({ height: { value: 0 }, progress: { value: 0 } }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({ style: () => ({}), color: () => '#000000' }),
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/hooks', () => ({ useAppSelector: () => false }));
jest.mock('@/store/conversation/sendMessageSlice', () => ({ selectIsPrivateMessage: jest.fn() }));
jest.mock('@/utils', () => ({ useScaleAnimation: () => ({ animatedStyle: {}, handlers: {} }) }));
jest.mock('@/components-next/common', () => ({ Icon: () => null }));
jest.mock('@/svg-icons', () => ({
  AttachFileIcon: () => null,
  CameraIcon: () => null,
  LockIcon: () => null,
  MacrosIcon: () => null,
  PaperPlaneIcon: () => null,
  PhotosIcon: () => null,
  VoiceNote: () => null,
  WhatsAppMonochromeIcon: () => null,
}));
jest.mock('@/screens/crm/components/crmUi', () => ({ ScalePressable: 'ScalePressable' }));
jest.mock('../buttons/ReplyGlassCircle', () => ({ ReplyGlassCircle: 'ReplyGlassCircle' }));

let tree: TestRenderer.ReactTestRenderer;

type PanDouble = {
  onStartHandler: () => void;
  onUpdateHandler: (event: { translationX: number; translationY: number }) => void;
  onFinalizeHandler: (event: object, success: boolean) => void;
};

const pan = () =>
  (jest.requireMock('react-native-gesture-handler') as unknown as { pan: PanDouble }).pan;

const holdProps = () => ({
  isHolding: false,
  holdOffset: { value: 0 } as SharedValue<number>,
  onHoldStart: jest.fn(),
  onHoldLock: jest.fn(),
  onHoldEnd: jest.fn(),
});

const render = (element: React.ReactElement) =>
  act(async () => {
    tree = TestRenderer.create(element);
  });
const byId = (testID: string) => tree.root.findAll(node => node.props.testID === testID)[0];

describe('composer bar', () => {
  afterEach(async () => {
    await act(async () => tree.unmount());
  });

  it('offers every attachment on WhatsApp and reports the chosen one', async () => {
    const onSelect = jest.fn();
    await render(
      <AttachmentPanel open showTemplates keyboardOpening={false} onSelect={onSelect} />,
    );
    const keys: AttachmentKey[] = [
      'photos',
      'camera',
      'attach_file',
      'macros',
      'whatsapp_templates',
    ];
    keys.forEach(key => byId(`attachment-${key}`).props.onPress());
    expect(onSelect.mock.calls.map(([key]) => key)).toEqual(keys);
  });

  it('hides templates on other channels and blocks taps while closed', async () => {
    await render(
      <AttachmentPanel
        open={false}
        showTemplates={false}
        keyboardOpening={false}
        onSelect={jest.fn()}
      />,
    );
    expect(byId('attachment-whatsapp_templates')).toBeUndefined();
    expect(byId('attachment-photos').props.disabled).toBe(true);
  });

  it('cannot open the camera while it is hidden', async () => {
    await render(<CameraButton visible={false} onPress={jest.fn()} />);
    expect(byId('reply-camera').props.disabled).toBe(true);
  });

  it('swaps the microphone for send once there is something to send', async () => {
    const onSend = jest.fn();
    const onMic = jest.fn();
    const hold = holdProps();
    await render(
      <ReplySendOrMicButton {...hold} showMic showSend={false} onSend={onSend} onMic={onMic} />,
    );
    byId('reply-mic').props.onPress();
    await act(async () =>
      tree.update(
        <ReplySendOrMicButton {...hold} showMic showSend onSend={onSend} onMic={onMic} />,
      ),
    );
    byId('reply-send').props.onPress();
    expect(onMic).toHaveBeenCalledTimes(1);
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  const renderMic = async () => {
    const hold = holdProps();
    await render(
      <ReplySendOrMicButton
        {...hold}
        showMic
        showSend={false}
        onSend={jest.fn()}
        onMic={jest.fn()}
      />,
    );
    pan().onStartHandler();
    return hold;
  };

  it('records while the microphone is held and sends on release', async () => {
    const hold = await renderMic();
    pan().onUpdateHandler({ translationX: -20, translationY: -10 });
    pan().onFinalizeHandler({}, true);
    expect(hold.onHoldStart).toHaveBeenCalledTimes(1);
    expect(hold.onHoldEnd.mock.calls).toEqual([['send']]);
  });

  it('cancels once when sliding left or when the gesture is interrupted', async () => {
    const slid = await renderMic();
    pan().onUpdateHandler({ translationX: -200, translationY: 0 });
    pan().onFinalizeHandler({}, true);
    expect(slid.onHoldEnd.mock.calls).toEqual([['cancel']]);
    await act(async () => tree.unmount());

    const interrupted = await renderMic();
    pan().onFinalizeHandler({}, false);
    expect(interrupted.onHoldEnd.mock.calls).toEqual([['cancel']]);
  });

  it('keeps recording hands-free after sliding up', async () => {
    const hold = await renderMic();
    pan().onUpdateHandler({ translationX: 0, translationY: -200 });
    pan().onFinalizeHandler({}, true);
    expect(hold.onHoldLock).toHaveBeenCalledTimes(1);
    expect(hold.onHoldEnd).not.toHaveBeenCalled();
  });
});
