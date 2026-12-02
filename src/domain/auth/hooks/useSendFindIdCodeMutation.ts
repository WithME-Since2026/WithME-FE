import { useMutation } from '@tanstack/react-query';

import { sendFindIdCode } from '@/domain/auth/api/authApi';
import type { SendFindIdCodeRequest } from '@/domain/auth/types';

export function useSendFindIdCodeMutation() {
  return useMutation({
    mutationFn: (request: SendFindIdCodeRequest) => sendFindIdCode(request),
  });
}
