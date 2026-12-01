import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateMyPageProfileImage } from '@/domain/mypage/api/myPageApi';
import { myPageQueryKeys } from '@/domain/mypage/hooks/useMyPageProfileQuery';
import type { MyPageProfileResponse } from '@/domain/mypage/types';

export function useUpdateMyPageProfileImageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMyPageProfileImage,
    onSuccess: async (data) => {
      await queryClient.cancelQueries({ queryKey: myPageQueryKeys.profile() });
      queryClient.setQueryData<MyPageProfileResponse>(myPageQueryKeys.profile(), (profile) =>
        profile ? { ...profile, profileImg: data.profileImg } : profile,
      );
    },
  });
}
