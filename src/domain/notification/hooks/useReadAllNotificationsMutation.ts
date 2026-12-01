import { useMutation, useQueryClient } from '@tanstack/react-query';

import { readAllNotifications } from '@/domain/notification/api/notificationApi';
import { notificationQueryKeys } from '@/domain/notification/hooks/useNotificationsQuery';
import type { NotificationResponse } from '@/domain/notification/types';

export function useReadAllNotificationsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: readAllNotifications,
    onSuccess: async () => {
      queryClient.setQueryData<NotificationResponse[]>(notificationQueryKeys.all, (previous) =>
        previous?.map((notification) => ({ ...notification, isRead: true })),
      );
      // 데이터가 없을 때 invalidate는 진행 중인 이전 조회를 재사용하므로 먼저 취소
      await queryClient.cancelQueries({ queryKey: notificationQueryKeys.unreadCount });
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unreadCount });
    },
  });
}
