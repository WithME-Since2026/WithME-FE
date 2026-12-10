import { useQueryClient } from '@tanstack/react-query';

import { tokenManager } from '@/common/api/tokenManager';

import { useAuthStore } from '@/domain/auth/store/authStore';
import { resetNotificationSettingsState } from '@/domain/mypage/hooks/useUpdateNotificationSettingsMutation';
import { useSubscriptionStore } from '@/domain/subscription/store/subscriptionStore';

export function useClearSession() {
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const clearSubscription = useSubscriptionStore((state) => state.clearSubscription);

  return async () => {
    try {
      await tokenManager.clearTokens();
    } finally {
      clearAuth();
      clearSubscription();
      resetNotificationSettingsState();
      queryClient.clear();
    }
  };
}
