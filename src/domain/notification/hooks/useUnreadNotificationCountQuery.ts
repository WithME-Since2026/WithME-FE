import { useQuery } from '@tanstack/react-query';

import { getUnreadNotificationCount } from '@/domain/notification/api/notificationApi';
import { notificationQueryKeys } from '@/domain/notification/hooks/useNotificationsQuery';

export function useUnreadNotificationCountQuery() {
  return useQuery({
    queryKey: notificationQueryKeys.unreadCount,
    queryFn: getUnreadNotificationCount,
  });
}
