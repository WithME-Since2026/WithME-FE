import { useMutation } from '@tanstack/react-query';

import { sendFindPasswordCode } from '@/domain/auth/api/authApi';
import type { SendFindPasswordCodeRequest } from '@/domain/auth/types';

export function useSendFindPasswordCodeMutation() {
  return useMutation({
    mutationFn: (request: SendFindPasswordCodeRequest) => sendFindPasswordCode(request),
  });
}
