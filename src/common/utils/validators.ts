const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const EMAIL_CODE_LENGTH = 6;

export function isValidEmail(email: string) {
  return EMAIL_REGEX.test(email);
}

export function isValidEmailCode(code: string) {
  return code.length === EMAIL_CODE_LENGTH && /^[0-9]+$/.test(code);
}

export const PASSWORD_MIN_LENGTH = 8;

export type PasswordRuleStatus = {
  minLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
};

export function getPasswordRuleStatus(password: string): PasswordRuleStatus {
  return {
    minLength: password.length >= PASSWORD_MIN_LENGTH,
    hasLetter: /[A-Za-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecialChar: /[^A-Za-z0-9]/.test(password),
  };
}

// 특수문자는 선택이며, 영문·숫자와 @$!%*#?& 외의 문자는 허용하지 않음
export function isPasswordValid(password: string) {
  return /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/.test(password);
}
