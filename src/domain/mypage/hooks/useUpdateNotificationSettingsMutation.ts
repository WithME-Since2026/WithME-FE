import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateNotificationSettings } from '@/domain/mypage/api/myPageApi';
import { myPageQueryKeys } from '@/domain/mypage/hooks/useMyPageProfileQuery';
import type { NotificationSettingsResponse } from '@/domain/mypage/types';

type SettingsUpdate = (
  settings: NotificationSettingsResponse,
) => Partial<NotificationSettingsResponse>;

// 저장 중 화면을 나갔다 돌아와도 이어지도록 화면 인스턴스 밖에서 공유. 대기 요청이 없으면 다음 변경 때 다시 채워짐
let confirmed: NotificationSettingsResponse | undefined;
const pending = new Map<SettingsUpdate, Partial<NotificationSettingsResponse>>();
let session = 0;

// 로그아웃/탈퇴 시 호출. 진행 중이던 이전 세션 요청의 콜백은 session 불일치로 무시됨
export function resetNotificationSettingsState() {
  confirmed = undefined;
  pending.clear();
  session++;
}

export function useUpdateNotificationSettingsMutation(onError: () => void) {
  const queryClient = useQueryClient();
  const queryKey = myPageQueryKeys.notificationSettings();

  // 완료된 요청을 제외한 변경분은 유지해 이전 응답/실패가 최신 토글을 덮어쓰지 않게 함
  const removePendingUpdate = (update: SettingsUpdate) => {
    pending.delete(update);
    if (confirmed) {
      const settings = { ...confirmed };
      pending.forEach((patch) => Object.assign(settings, patch));
      queryClient.setQueryData(queryKey, settings);
    }
  };

  return useMutation({
    mutationKey: queryKey,
    // 서버에도 전체 설정을 보내므로 저장 순서를 보장하되 화면은 즉시 갱신
    scope: { id: 'notification-settings' },
    mutationFn: (update: SettingsUpdate) => {
      if (!confirmed) {
        throw new Error('알림 설정을 불러오지 못했습니다.');
      }
      return updateNotificationSettings({ ...confirmed, ...pending.get(update) });
    },
    onMutate: async (update: SettingsUpdate) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<NotificationSettingsResponse>(queryKey);
      if (!previous) {
        throw new Error('알림 설정을 불러오지 못했습니다.');
      }
      if (pending.size === 0) {
        confirmed = previous;
      }
      const patch = update(previous);
      const next = { ...previous, ...patch };
      pending.set(update, patch);
      queryClient.setQueryData(queryKey, next);
      return { session };
    },
    onSuccess: (data, update, context) => {
      if (context?.session !== session) return;
      confirmed = data;
      removePendingUpdate(update);
    },
    onError: (_error, update, context) => {
      if (context?.session !== session) return;
      removePendingUpdate(update);
      onError();
    },
  });
}
