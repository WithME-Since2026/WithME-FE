export type LoginRequest = {
  localId: string;
  password: string;
};

// 로그인 응답에는 userId가 없음 (회원가입 응답과 다름)
export type LoginResponse = {
  accessToken: string;
  refreshToken: string;
};

export type RestoreAccountRequest = {
  restoreToken: string;
};

export type ReissueRequest = {
  refreshToken: string;
};

export type ReissueResponse = {
  accessToken: string;
  refreshToken: string;
};

export type CheckLoginIdRequest = {
  localId: string;
};

export type CheckLoginIdResponse = {
  isDuplicated: boolean;
};

export type SignUpRequest = {
  localId: string;
  password: string;
  passwordConfirm: string;
  email: string;
  serviceTermsAgreed: boolean;
  privacyPolicyAgreed: boolean;
  marketingAgreed: boolean;
  nickname: string;
};

export type SignUpResponse = {
  userId: number;
  nickname: string;
  accessToken: string;
  refreshToken: string;
};

export type SendFindIdCodeRequest = {
  nickname: string;
  email: string;
};

export type SendFindPasswordCodeRequest = {
  localId: string;
  email: string;
};

export type FindLoginIdRequest = {
  email: string;
  code: string;
};

export type FindLoginIdResponse = {
  localId: string;
};

export type ResetPasswordRequest = {
  email: string;
  code: string;
  newPassword: string;
  newPasswordConfirm: string;
};

export type ResetPasswordResponse = null;
