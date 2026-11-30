import { EMAIL_REGEX } from '@/constants';

export const PASSWORD_MIN_LENGTH = 6;
const REQUIRED_CHARACTER_COUNT = 1;
const SPECIAL_CHARACTER = /[!@#$%^&*()_+=[\]{}|'-]/;

export type ProfileFieldError = 'name' | 'email';

export type ProfileInput = {
  name: string;
  email: string;
};

export function validateProfile(input: ProfileInput): ProfileFieldError | null {
  if (!input.name.trim()) {
    return 'name';
  }
  if (!EMAIL_REGEX.test(input.email.trim())) {
    return 'email';
  }
  return null;
}

export type PasswordFieldError = 'current' | 'password' | 'confirmation';

export type PasswordInput = {
  currentPassword: string;
  password: string;
  passwordConfirmation: string;
};

export function isPasswordAcceptable(password: string): boolean {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return false;
  }
  const uppercase = password.match(/[A-Z]/g)?.length ?? 0;
  const lowercase = password.match(/[a-z]/g)?.length ?? 0;
  const numbers = password.match(/[0-9]/g)?.length ?? 0;
  const special = password.match(new RegExp(SPECIAL_CHARACTER.source, 'g'))?.length ?? 0;
  return (
    uppercase >= REQUIRED_CHARACTER_COUNT &&
    lowercase >= REQUIRED_CHARACTER_COUNT &&
    numbers >= REQUIRED_CHARACTER_COUNT &&
    special >= REQUIRED_CHARACTER_COUNT
  );
}

export function validatePassword(input: PasswordInput): PasswordFieldError | null {
  if (!input.currentPassword) {
    return 'current';
  }
  if (!isPasswordAcceptable(input.password)) {
    return 'password';
  }
  if (input.password !== input.passwordConfirmation) {
    return 'confirmation';
  }
  return null;
}
