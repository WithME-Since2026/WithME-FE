import { useMutation } from '@tanstack/react-query';

import { loginLocal } from '@/domain/auth/api/authApi';
import { useCompleteLogin } from '@/domain/auth/hooks/useCompleteLogin';
import type { LoginRequest } from '@/domain/auth/types';

export function useLoginMutation() {
  const completeLogin = useCompleteLogin();

  return useMutation({
    mutationFn: (request: LoginRequest) => loginLocal(request),
    onSuccess: completeLogin,
  });
}
