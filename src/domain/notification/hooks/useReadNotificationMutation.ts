import { useMutation, useQueryClient } from '@tanstack/react-query';

import { readNotification } from '@/domain/notification/api/notificationApi';
import { notificationQueryKeys } from '@/domain/notification/hooks/useNotificationsQuery';
import type { NotificationResponse } from '@/domain/notification/types';

export function useReadNotificationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: readNotification,
    onSuccess: async (_data, notificationId) => {
      queryClient.setQueryData<NotificationResponse[]>(notificationQueryKeys.all, (previous) =>
        previous?.map((notification) =>
          notification.notificationId === notificationId
            ? { ...notification, isRead: true }
            : notification,
        ),
      );
      // 데이터가 없을 때 invalidate는 진행 중인 이전 조회를 재사용하므로 먼저 취소
      await queryClient.cancelQueries({ queryKey: notificationQueryKeys.unreadCount });
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unreadCount });
    },
  });
}
