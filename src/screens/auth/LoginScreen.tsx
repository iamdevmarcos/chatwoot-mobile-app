import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  AccessibilityInfo,
  Animated,
  Image,
  Keyboard,
  Platform,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import AnimatedReanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { textLinkColor } from '@/theme/brandColors';
import { useTailwind } from '@/theme/useTailwind';
import { BRAND_LINKS, storeListingUrl } from '../settings/brandLinks';

import { EMAIL_REGEX } from '@/constants';
import { EyeIcon, EyeSlash, LockKeyholeIcon, MailIcon } from '@/svg-icons';
import { tailwind } from '@/theme';
import i18n from '@/i18n';
import { clearAuthError, resetAuth } from '@/store/auth/authSlice';
import { resetFilters } from '@/store/conversation/conversationFilterSlice';
import { authActions } from '@/store/auth/authActions';
import { useAppDispatch, useAppSelector } from '@/hooks';
import {
  selectIsLoggingIn,
  selectAuthError,
  selectResetPasswordLoading,
} from '@/store/auth/authSelectors';
import { settingsActions } from '@/store/settings/settingsActions';
import { selectInstallationUrl } from '@/store/settings/settingsSelectors';
import { showToast } from '@/utils/toastUtils';
import { openURL } from '@/utils/urlUtils';

import { AUTH_INPUT_ICON_COLOR, AuthInput, PasswordToggle } from './components/AuthInput';
import { LoginPrimaryButton } from './components/LoginPrimaryButton';
import { LoginTopGradient } from './components/LoginTopGradient';
import { useLoginTransition, type LoginTaskResult } from './login-transition/LoginTransition';
import type { ButtonOrigin } from './login-transition/loginMotion';
import { confirmPasswordReset } from './utils/confirmPasswordReset';
import { showMfaSetupRequiredAlert } from './utils/mfaSetupRequiredAlert';
import { saveCredentialsForBiometric } from './utils/biometricLoginStorage';

function waitForKeyboardToHide() {
  if (typeof Keyboard.isVisible === 'function' && !Keyboard.isVisible()) {
    return Promise.resolve();
  }
  Keyboard.dismiss();
  return new Promise<void>(resolve => {
    const timeout = setTimeout(() => {
      subscription.remove();
      resolve();
    }, 280);
    const subscription = Keyboard.addListener('keyboardDidHide', () => {
      clearTimeout(timeout);
      subscription.remove();
      resolve();
    });
  });
}

function measureButton(node: View | null) {
  return new Promise<ButtonOrigin | null>(resolve => {
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, width, height) => {
      if (width <= 0 || height <= 0) {
        resolve(null);
        return;
      }
      resolve({ x, y, width, height });
    });
  });
}

type FormData = {
  email: string;
  password: string;
};

const defaultInstallationUrl =
  process.env.EXPO_PUBLIC_CHATWOOT_BASE_URL?.trim() || 'https://app.chatwoot.com';

const FIELD_HEIGHT = 54;
const FIELD_GAP = 12;
const BEFORE_BUTTON = 20;
const BUTTON_HEIGHT = 56;
const KEYBOARD_GAP = 16;
const CLEARANCE_BELOW_PASSWORD = BEFORE_BUTTON + BUTTON_HEIGHT + KEYBOARD_GAP;
const CLEARANCE_BELOW_EMAIL = FIELD_GAP + FIELD_HEIGHT + CLEARANCE_BELOW_PASSWORD;

const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL?.trim() || 'https://cria.chat/termos-de-uso';
const PRIVACY_URL =
  process.env.EXPO_PUBLIC_PRIVACY_URL?.trim() || 'https://cria.chat/politica-de-privacidade';

const LoginScreen = () => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { isDark } = useTailwind();
  const linkColor = textLinkColor(isDark);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const [showPassword, setShowPassword] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [loginSubmitError, setLoginSubmitError] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);

  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const buttonHostRef = useRef<View>(null);
  const running = useRef(false);
  const shakeX = useSharedValue(0);
  const blockEnter = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  const { phase, buttonHidden, formStyle, runFromButton } = useLoginTransition();
  const isLoggingIn = useAppSelector(selectIsLoggingIn);
  const isSendingReset = useAppSelector(selectResetPasswordLoading);
  const authError = useAppSelector(selectAuthError);
  const installationUrl = useAppSelector(selectInstallationUrl);

  const {
    control,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: { email: '', password: '' },
  });

  const emailValue = useWatch({ control, name: 'email' });
  const passwordValue = useWatch({ control, name: 'password' });

  const isFormValid =
    EMAIL_REGEX.test(emailValue?.trim() ?? '') && (passwordValue?.length ?? 0) >= 6;

  const showCredentialsError = phase === 'idle' && (loginSubmitError || Boolean(authError));

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const runEntryAnimation = useCallback(() => {
    if (reduceMotion) {
      blockEnter.setValue(1);
      return;
    }
    Animated.timing(blockEnter, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [blockEnter, reduceMotion]);

  const runShake = useCallback(() => {
    if (reduceMotion) {
      return;
    }
    shakeX.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(-6, { duration: 50 }),
      withTiming(6, { duration: 50 }),
      withTiming(0, { duration: 50 }),
    );
  }, [reduceMotion, shakeX]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => setKeyboardOpen(true));
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    runEntryAnimation();
  }, [runEntryAnimation]);

  useEffect(() => {
    dispatch(resetAuth());
    void dispatch(settingsActions.setInstallationUrl(defaultInstallationUrl));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  useEffect(() => {
    if (phase !== 'idle' || !authError) {
      return;
    }
    setLoginSubmitError(true);
    runShake();
  }, [authError, phase, runShake]);

  const attemptLogin = useCallback(
    async (data: FormData): Promise<LoginTaskResult> => {
      const { email, password } = data;
      dispatch(resetAuth());
      setLoginSubmitError(false);

      try {
        const result = await dispatch(authActions.login({ email, password })).unwrap();

        if ('mfa_setup_required' in result) {
          return 'setup';
        }

        if ('mfa_required' in result && result.mfa_required) {
          return 'mfa';
        }

        dispatch(resetFilters());
        await saveCredentialsForBiometric(email, password);
        return 'success';
      } catch {
        return 'error';
      }
    },
    [dispatch],
  );

  const settleLogin = useCallback(
    (outcome: LoginTaskResult) => {
      if (outcome === 'mfa') {
        navigation.navigate('MFAScreen' as never);
        return;
      }
      if (outcome === 'setup') {
        showMfaSetupRequiredAlert(installationUrl);
      }
    },
    [installationUrl, navigation],
  );

  const performLogin = useCallback(
    async (data: FormData) => {
      if (running.current) {
        return;
      }
      running.current = true;
      try {
        await waitForKeyboardToHide();
        const origin = await measureButton(buttonHostRef.current);
        const outcome = await runFromButton({
          origin,
          label: i18n.t('LOGIN.LOGIN'),
          reduceMotion,
          task: () => attemptLogin(data),
        });
        settleLogin(outcome);
      } finally {
        running.current = false;
      }
    },
    [attemptLogin, reduceMotion, runFromButton, settleLogin],
  );

  const onSubmit = (data: FormData) => {
    void performLogin(data);
  };

  const handleEnterPress = () => {
    handleSubmit(onSubmit)();
  };

  const handleForgotPassword = () => {
    const email = emailValue?.trim() ?? '';
    if (!EMAIL_REGEX.test(email)) {
      void trigger('email');
      emailRef.current?.focus();
      return;
    }
    confirmPasswordReset(email, () => {
      void dispatch(authActions.resetPassword({ email }))
        .unwrap()
        .then(() => {
          showToast({ message: i18n.t('FORGOT_PASSWORD.API_SUCCESS') });
        })
        .catch(() => undefined);
    });
  };

  const blockAnimatedStyle = {
    opacity: blockEnter,
    transform: [
      {
        translateY: blockEnter.interpolate({
          inputRange: [0, 1],
          outputRange: [reduceMotion ? 0 : 8, 0],
        }),
      },
    ],
  };

  const gradientHeight = windowHeight * 0.52;
  const bottomOffset =
    focusedField === 'password' ? CLEARANCE_BELOW_PASSWORD : CLEARANCE_BELOW_EMAIL;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#FFFFFF',
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }}>
      <LoginTopGradient height={gradientHeight} />

      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        bottomOffset={bottomOffset}
        style={tailwind.style('flex-1')}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 24,
          paddingBottom: 72,
        }}>
        <Animated.View
          style={[
            {
              width: '100%',
              maxWidth: 400,
              alignSelf: 'center',
              alignItems: 'center',
            },
            blockAnimatedStyle,
          ]}>
          <AnimatedReanimated.View style={[{ width: '100%', alignItems: 'center' }, formStyle]}>
            <Image
              source={require('@/assets/images/PNG/Logo/cria.chat - Logo horizontal Preto.png')}
              style={{ height: 44, width: 200, maxWidth: '100%' }}
              resizeMode="contain"
              accessibilityLabel="cria.chat"
            />

            <Text
              style={{
                marginTop: 24,
                fontSize: 28,
                lineHeight: 34,
                fontFamily: 'Inter-600-20',
                color: '#0C0C0C',
                letterSpacing: -0.56,
                textAlign: 'center',
              }}>
              {i18n.t('LOGIN.TITLE')}
            </Text>

            <Text
              style={{
                marginTop: 8,
                fontSize: 16,
                lineHeight: 22,
                color: '#5C5C5C',
                textAlign: 'center',
                maxWidth: 320,
              }}>
              {i18n.t('LOGIN.SUBTITLE')}
            </Text>
          </AnimatedReanimated.View>

          <AnimatedReanimated.View style={[shakeStyle, { width: '100%', marginTop: 32 }]}>
            <AnimatedReanimated.View style={formStyle}>
              <Controller
                control={control}
                name="email"
                rules={{
                  required: i18n.t('LOGIN.EMAIL_REQUIRED'),
                  pattern: {
                    value: EMAIL_REGEX,
                    message: i18n.t('LOGIN.EMAIL_ERROR'),
                  },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <AuthInput
                    ref={emailRef}
                    testID="login-email"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={text => {
                      onChange(text);
                      if (loginSubmitError) {
                        setLoginSubmitError(false);
                      }
                      if (authError) {
                        dispatch(clearAuthError());
                      }
                    }}
                    placeholder="Digite seu e-mail"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    returnKeyType="next"
                    onFocus={() => setFocusedField('email')}
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    hasError={Boolean(errors.email)}
                    errorMessage={errors.email?.message}
                    leftIcon={<MailIcon stroke={AUTH_INPUT_ICON_COLOR} strokeWidth={1.5} />}
                  />
                )}
              />

              <View style={{ height: 12 }} />

              <Controller
                control={control}
                name="password"
                rules={{
                  required: i18n.t('LOGIN.PASSWORD_REQUIRED'),
                  minLength: { value: 6, message: i18n.t('LOGIN.PASSWORD_ERROR') },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <AuthInput
                    ref={passwordRef}
                    testID="login-password"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={text => {
                      onChange(text);
                      if (loginSubmitError) {
                        setLoginSubmitError(false);
                      }
                      if (authError) {
                        dispatch(clearAuthError());
                      }
                    }}
                    placeholder="Sua senha"
                    secureTextEntry={!showPassword}
                    autoComplete="password"
                    textContentType="password"
                    returnKeyType="go"
                    onFocus={() => setFocusedField('password')}
                    onSubmitEditing={() => {
                      if (isFormValid) {
                        handleEnterPress();
                      }
                    }}
                    hasError={Boolean(errors.password) || showCredentialsError}
                    errorMessage={
                      errors.password?.message ??
                      (showCredentialsError ? i18n.t('LOGIN.LOGIN_ERROR') : undefined)
                    }
                    leftIcon={<LockKeyholeIcon stroke={AUTH_INPUT_ICON_COLOR} />}
                    rightAccessory={
                      <PasswordToggle
                        showPassword={showPassword}
                        onToggle={() => setShowPassword(current => !current)}
                        icon={<EyeIcon />}
                        hiddenIcon={<EyeSlash />}
                      />
                    }
                  />
                )}
              />
            </AnimatedReanimated.View>

            <View style={{ height: 20 }} />

            <View
              ref={buttonHostRef}
              collapsable={false}
              accessibilityElementsHidden={buttonHidden}
              importantForAccessibility={buttonHidden ? 'no-hide-descendants' : 'auto'}
              style={{ width: '100%', opacity: buttonHidden ? 0 : 1 }}>
              <LoginPrimaryButton
                label={i18n.t('LOGIN.LOGIN')}
                disabled={!isFormValid}
                isLoading={isLoggingIn && !buttonHidden}
                reduceMotion={reduceMotion}
                onPress={handleEnterPress}
              />
            </View>
            <AnimatedReanimated.View style={formStyle}>
              <Pressable
                testID="login-forgot-password"
                accessibilityRole="button"
                accessibilityLabel={i18n.t('LOGIN.FORGOT_PASSWORD_SHORT')}
                disabled={isSendingReset || phase !== 'idle'}
                onPress={handleForgotPassword}
                style={{
                  alignSelf: 'center',
                  marginTop: 14,
                  paddingVertical: 10,
                  paddingHorizontal: 8,
                  opacity: isSendingReset ? 0.5 : 1,
                }}>
                <Text style={{ fontSize: 15, lineHeight: 20, color: linkColor }}>
                  {i18n.t('LOGIN.FORGOT_PASSWORD_SHORT')}
                </Text>
              </Pressable>
            </AnimatedReanimated.View>
          </AnimatedReanimated.View>
        </Animated.View>
      </KeyboardAwareScrollView>

      {keyboardOpen ? null : (
        <AnimatedReanimated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: Math.max(insets.bottom, 8),
              paddingHorizontal: 24,
              alignItems: 'center',
              backgroundColor: '#FFFFFF',
            },
            formStyle,
          ]}>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}>
            <Pressable
              onPress={() => void openURL({ URL: BRAND_LINKS.terms })}
              accessibilityRole="link"
              accessibilityLabel={i18n.t('LOGIN.FOOTER_TERMS')}
              hitSlop={8}
              style={{ paddingVertical: 10, paddingHorizontal: 4 }}>
              <Text style={{ fontSize: 12, lineHeight: 16, color: linkColor }}>
                {i18n.t('LOGIN.FOOTER_TERMS')}
              </Text>
            </Pressable>
            <Text style={{ fontSize: 12, lineHeight: 16, color: '#767676' }}>·</Text>
            <Pressable
              onPress={() => void openURL({ URL: BRAND_LINKS.privacy })}
              accessibilityRole="link"
              accessibilityLabel={i18n.t('LOGIN.FOOTER_PRIVACY')}
              hitSlop={8}
              style={{ paddingVertical: 10, paddingHorizontal: 4 }}>
              <Text style={{ fontSize: 12, lineHeight: 16, color: linkColor }}>
                {i18n.t('LOGIN.FOOTER_PRIVACY')}
              </Text>
            </Pressable>
          </View>
        </AnimatedReanimated.View>
      )}
    </View>
  );
};

export default LoginScreen;
