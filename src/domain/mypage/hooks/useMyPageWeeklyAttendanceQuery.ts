import { useQuery } from '@tanstack/react-query';

import { getMyPageWeeklyAttendance } from '@/domain/mypage/api/myPageApi';
import { myPageQueryKeys } from '@/domain/mypage/hooks/useMyPageProfileQuery';

export function useMyPageWeeklyAttendanceQuery() {
  return useQuery({
    queryKey: myPageQueryKeys.weeklyAttendance(),
    queryFn: getMyPageWeeklyAttendance,
  });
}
