import { useMutation } from '@tanstack/react-query';

import { withdraw } from '@/domain/mypage/api/myPageApi';
import { useClearSession } from '@/domain/mypage/hooks/useClearSession';

export function useWithdrawMutation() {
  const clearSession = useClearSession();

  return useMutation({
    mutationFn: withdraw,
    // 서버 탈퇴는 이미 끝났으므로 기기 정리 실패를 탈퇴 실패로 안내하지 않음
    onSuccess: () => clearSession().catch(() => undefined),
  });
}
