import { isPasswordAcceptable, validatePassword, validateProfile } from '../profileForm';

describe('validateProfile', () => {
  it('accepts a name and a valid email', () => {
    expect(validateProfile({ name: 'Maria', email: 'maria@example.com' })).toBeNull();
  });

  it('rejects an empty name', () => {
    expect(validateProfile({ name: '   ', email: 'maria@example.com' })).toBe('name');
  });

  it('rejects an invalid email', () => {
    expect(validateProfile({ name: 'Maria', email: 'maria' })).toBe('email');
  });
});

describe('validatePassword', () => {
  const valid = {
    currentPassword: 'Oldpass1!',
    password: 'Newpass1!',
    passwordConfirmation: 'Newpass1!',
  };

  it('accepts a password that matches the platform rules', () => {
    expect(isPasswordAcceptable('Newpass1!')).toBe(true);
    expect(validatePassword(valid)).toBeNull();
  });

  it('rejects a missing current password', () => {
    expect(validatePassword({ ...valid, currentPassword: '' })).toBe('current');
  });

  it('rejects a password without the required characters', () => {
    expect(
      validatePassword({ ...valid, password: 'newpass1', passwordConfirmation: 'newpass1' }),
    ).toBe('password');
  });

  it('rejects a confirmation that does not match', () => {
    expect(validatePassword({ ...valid, passwordConfirmation: 'Otherpass1!' })).toBe(
      'confirmation',
    );
  });
});
