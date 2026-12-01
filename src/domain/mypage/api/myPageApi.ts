import { apiClient } from '@/common/api/apiClient';
import type { ApiResponse } from '@/common/types/api';

import type {
  MyGroupResponse,
  MyPageAttendanceResponse,
  MyPageProfileResponse,
  NotificationSettingsResponse,
  UpdateNicknameRequest,
  UpdateNotificationSettingsRequest,
  WeeklyAttendanceResponse,
} from '@/domain/mypage/types';

export async function getMyPageProfile() {
  const response = await apiClient.get<ApiResponse<MyPageProfileResponse>>(
    '/api/v1/users/me/profile',
  );

  return response.data.data;
}

export async function updateMyPageProfile(request: UpdateNicknameRequest) {
  const response = await apiClient.patch<ApiResponse<MyPageProfileResponse>>(
    '/api/v1/users/me/profile',
    request,
  );

  return response.data.data;
}

export async function updateMyPageProfileImage(image: { uri: string; name: string; type: string }) {
  const formData = new FormData();
  // RN은 URI 파일 객체를 지원하지만 DOM FormData 타입에는 없어 단언이 필요함
  formData.append('image', image as unknown as Blob);

  const response = await apiClient.patch<ApiResponse<{ profileImg: string }>>(
    '/api/v1/users/me/profile-image',
    formData,
    {
      // 기본 JSON 헤더로 인한 FormData 변환을 막고 boundary는 axios에 맡김
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    },
  );

  return response.data.data;
}

export async function deleteMyPageProfileImage() {
  await apiClient.delete<ApiResponse<void>>('/api/v1/users/me/profile-image');
}

export async function getMyPageAttendance() {
  const response = await apiClient.get<ApiResponse<MyPageAttendanceResponse>>(
    '/api/v1/users/me/attendance',
  );

  return response.data.data;
}

export async function getMyPageWeeklyAttendance() {
  const response = await apiClient.get<ApiResponse<WeeklyAttendanceResponse[]>>(
    '/api/v1/users/me/attendance/weekly',
    { params: { weeks: 6 } },
  );

  return response.data.data;
}

export async function getUserGroups() {
  const response = await apiClient.get<ApiResponse<MyGroupResponse[]>>('/api/v1/users/me/groups');

  return response.data.data;
}

export async function getNotificationSettings() {
  const response = await apiClient.get<ApiResponse<NotificationSettingsResponse>>(
    '/api/v1/users/me/notifications',
  );

  return response.data.data;
}

export async function updateNotificationSettings(request: UpdateNotificationSettingsRequest) {
  const response = await apiClient.patch<ApiResponse<NotificationSettingsResponse>>(
    '/api/v1/users/me/notifications',
    request,
  );

  return response.data.data;
}

// TODO: FCM 연동 후 deviceId를 body로 보내면 서버가 해당 기기 FCM 토큰도 삭제함
export async function logout() {
  await apiClient.post<ApiResponse<void>>('/api/v1/auth/logout');
}

export async function withdraw(reason?: string) {
  const trimmedReason = reason?.trim();
  await apiClient.delete<ApiResponse<void>>('/api/v1/users/me', {
    data: trimmedReason ? { reason: trimmedReason } : {},
  });
}
