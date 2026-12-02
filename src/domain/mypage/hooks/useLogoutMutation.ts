import { useMutation } from '@tanstack/react-query';

import { logout } from '@/domain/mypage/api/myPageApi';
import { useClearSession } from '@/domain/mypage/hooks/useClearSession';

export function useLogoutMutation() {
  const clearSession = useClearSession();

  return useMutation({
    mutationFn: logout,
    // 서버 요청이 실패해도(네트워크 오류, 토큰 만료 등) 기기에서는 로그아웃되어야 함
    onSettled: clearSession,
  });
}
