import { tokenManager } from '@/common/api/tokenManager';

import { useAuthStore } from '@/domain/auth/store/authStore';
import type { LoginResponse } from '@/domain/auth/types';

export function useCompleteLogin() {
  const setAuth = useAuthStore((state) => state.setAuth);

  return async (data: LoginResponse) => {
    // 토큰을 먼저 저장해야 이후 화면의 API 요청에 Authorization 헤더가 바로 실림
    await tokenManager.setTokens(data.accessToken, data.refreshToken);
    setAuth();
  };
}
