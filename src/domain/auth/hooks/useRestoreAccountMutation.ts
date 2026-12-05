import { useMutation } from '@tanstack/react-query';

import { restoreAccount } from '@/domain/auth/api/authApi';
import { useCompleteLogin } from '@/domain/auth/hooks/useCompleteLogin';
import type { RestoreAccountRequest } from '@/domain/auth/types';

export function useRestoreAccountMutation() {
  const completeLogin = useCompleteLogin();

  return useMutation({
    mutationFn: (request: RestoreAccountRequest) => restoreAccount(request),
    // 복구 토큰은 1회용이므로 자동으로 재시도하지 않음
    retry: false,
    onSuccess: completeLogin,
  });
}
