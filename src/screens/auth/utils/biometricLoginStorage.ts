import AsyncStorage from '@react-native-async-storage/async-storage';

const HAS_LOGGED_IN_KEY = 'criachat_has_successful_login';
const CREDENTIALS_KEY = 'criachat_login_credentials';

interface StoredCredentials {
  email: string;
  password: string;
}

type LocalAuthenticationModule = typeof import('expo-local-authentication');
type SecureStoreModule = typeof import('expo-secure-store');

function loadLocalAuthentication(): LocalAuthenticationModule | null {
  try {
    return require('expo-local-authentication') as LocalAuthenticationModule;
  } catch {
    return null;
  }
}

function loadSecureStore(): SecureStoreModule | null {
  try {
    return require('expo-secure-store') as SecureStoreModule;
  } catch {
    return null;
  }
}

export async function getBiometricLoginEligibility(): Promise<boolean> {
  const localAuth = loadLocalAuthentication();
  if (!localAuth) {
    return false;
  }

  try {
    const [hasLoggedIn, hasHardware, isEnrolled] = await Promise.all([
      AsyncStorage.getItem(HAS_LOGGED_IN_KEY),
      localAuth.hasHardwareAsync(),
      localAuth.isEnrolledAsync(),
    ]);
    return hasLoggedIn === 'true' && hasHardware && isEnrolled;
  } catch {
    return false;
  }
}

export async function saveCredentialsForBiometric(email: string, password: string): Promise<void> {
  const secureStore = loadSecureStore();
  const tasks: Promise<void>[] = [AsyncStorage.setItem(HAS_LOGGED_IN_KEY, 'true')];

  if (secureStore) {
    tasks.push(
      secureStore.setItemAsync(
        CREDENTIALS_KEY,
        JSON.stringify({ email, password } satisfies StoredCredentials),
      ),
    );
  }

  await Promise.all(tasks);
}

export async function authenticateWithBiometric(): Promise<StoredCredentials | null> {
  const localAuth = loadLocalAuthentication();
  const secureStore = loadSecureStore();

  if (!localAuth || !secureStore) {
    return null;
  }

  try {
    const result = await localAuth.authenticateAsync({
      promptMessage: 'Entrar no CriaChat',
      cancelLabel: 'Cancelar',
      disableDeviceFallback: false,
    });

    if (!result.success) {
      return null;
    }

    const raw = await secureStore.getItemAsync(CREDENTIALS_KEY);
    if (!raw) {
      return null;
    }

    return JSON.parse(raw) as StoredCredentials;
  } catch {
    return null;
  }
}