import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteMyPageProfileImage } from '@/domain/mypage/api/myPageApi';
import { myPageQueryKeys } from '@/domain/mypage/hooks/useMyPageProfileQuery';
import type { MyPageProfileResponse } from '@/domain/mypage/types';

export function useDeleteMyPageProfileImageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteMyPageProfileImage,
    onSuccess: () => {
      queryClient.setQueryData<MyPageProfileResponse>(myPageQueryKeys.profile(), (profile) =>
        profile ? { ...profile, profileImg: null } : profile,
      );
    },
  });
}
