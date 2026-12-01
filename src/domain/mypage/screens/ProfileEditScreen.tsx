import { useRef, useState } from 'react';

import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmModal } from '@/common/components/ConfirmModal';
import { ErrorView } from '@/common/components/ErrorView';
import { LoadingView } from '@/common/components/LoadingView';
import { Toast } from '@/common/components/Toast';
import { borderRadius, colors, spacing, typography } from '@/common/styles/theme';

import type { RootStackParamList } from '@/app/navigation';
import defaultAvatar from '@/assets/images/profile.png';

import { KakaoIcon } from '@/domain/auth/components/KakaoIcon';
import { useDeleteMyPageProfileImageMutation } from '@/domain/mypage/hooks/useDeleteMyPageProfileImageMutation';
import { useMyPageProfileQuery } from '@/domain/mypage/hooks/useMyPageProfileQuery';
import { useUpdateMyPageProfileImageMutation } from '@/domain/mypage/hooks/useUpdateMyPageProfileImageMutation';
import { useUpdateMyPageProfileMutation } from '@/domain/mypage/hooks/useUpdateMyPageProfileMutation';

type ProfileEditScreenProps = NativeStackScreenProps<RootStackParamList, 'ProfileEdit'>;

// 백엔드 UpdateNicknameRequest의 @Size(max = 20)과 동일한 제한. TextInput의 maxLength로 입력 단계에서부터 막음
const NAME_MAX_LENGTH = 20;

function getSaveErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = (error.response?.data as { message?: string } | undefined)?.message;
    if (message) {
      return message;
    }
  }

  return '프로필 저장에 실패했어요. 잠시 후 다시 시도해 주세요.';
}

function getPhotoErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 413) {
      return '5MB 이하의 사진만 올릴 수 있어요.';
    }
    if (error.response?.status === 400) {
      return 'JPG 또는 PNG 사진만 올릴 수 있어요.';
    }
  }

  return '프로필 사진 변경에 실패했어요. 잠시 후 다시 시도해 주세요.';
}

// 프로필(사진/닉네임/연결 계정)을 관리하는 화면 (Figma node 698:4976).
// 알림 설정은 이 화면이 아니라 마이페이지 설정 목록에서 바로 펼쳐지는 인라인 패널로 분리되어 있다.
export function ProfileEditScreen({ navigation }: ProfileEditScreenProps) {
  const { data: profile, isLoading, isError } = useMyPageProfileQuery();
  const updateProfileMutation = useUpdateMyPageProfileMutation();

  const [name, setName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updatePhotoMutation = useUpdateMyPageProfileImageMutation();
  const deletePhotoMutation = useDeleteMyPageProfileImageMutation();
  const [isPickingPhoto, setIsPickingPhoto] = useState(false);
  const [showDeletePhotoModal, setShowDeletePhotoModal] = useState(false);
  // 렌더링 전 연속 터치도 막도록 사진 선택부터 요청 완료까지 잠금
  const photoBusyRef = useRef(false);
  const isPhotoBusy =
    isPickingPhoto || updatePhotoMutation.isPending || deletePhotoMutation.isPending;

  const handleChangePhoto = async () => {
    if (photoBusyRef.current) {
      return;
    }
    photoBusyRef.current = true;
    setIsPickingPhoto(true);

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];
      if (asset.mimeType && asset.mimeType !== 'image/jpeg' && asset.mimeType !== 'image/png') {
        setErrorMessage('JPG 또는 PNG 사진만 올릴 수 있어요.');
        return;
      }
      if (asset.fileSize != null && asset.fileSize > 5 * 1024 * 1024) {
        setErrorMessage('5MB 이하의 사진만 올릴 수 있어요.');
        return;
      }

      await updatePhotoMutation.mutateAsync({
        uri: asset.uri,
        name: asset.fileName ?? (asset.mimeType === 'image/png' ? 'profile.png' : 'profile.jpg'),
        // 편집을 거친 사진은 JPEG로 저장되므로 MIME 정보가 없으면 JPEG로 전송
        type: asset.mimeType ?? 'image/jpeg',
      });
    } catch (error) {
      setErrorMessage(getPhotoErrorMessage(error));
    } finally {
      photoBusyRef.current = false;
      setIsPickingPhoto(false);
    }
  };

  const handleDeletePhoto = async () => {
    if (photoBusyRef.current || !profile?.profileImg) {
      return;
    }
    photoBusyRef.current = true;
    setShowDeletePhotoModal(false);

    try {
      await deletePhotoMutation.mutateAsync();
    } catch {
      setErrorMessage('프로필 사진 삭제에 실패했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      photoBusyRef.current = false;
    }
  };

  const handleSave = () => {
    if (!profile || isLoading || isError) {
      return;
    }

    const trimmedName = (name ?? profile.nickname).trim();
    if (trimmedName === profile.nickname.trim()) {
      navigation.goBack();
      return;
    }
    if (!trimmedName) {
      return;
    }

    updateProfileMutation.mutate(
      { nickname: trimmedName },
      {
        onSuccess: () => navigation.goBack(),
        onError: (error) => setErrorMessage(getSaveErrorMessage(error)),
      },
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={8}
          style={styles.backButton}
          accessibilityLabel="뒤로 가기"
        >
          <Ionicons name="chevron-back" size={22} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.title}>프로필 편집</Text>
        <Pressable
          onPress={handleSave}
          disabled={updateProfileMutation.isPending}
          hitSlop={8}
          style={styles.saveButton}
        >
          <Text style={styles.saveLabel}>저장</Text>
        </Pressable>
      </View>

      {isLoading && <LoadingView />}
      {isError && <ErrorView message="프로필 정보를 불러오지 못했습니다." />}

      {!isLoading && !isError && profile && (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.avatarSection}>
            <View style={styles.avatarWrapper}>
              <Image
                source={profile.profileImg ? { uri: profile.profileImg } : defaultAvatar}
                style={styles.avatar}
              />
              <Pressable
                style={styles.avatarBadge}
                onPress={handleChangePhoto}
                disabled={isPhotoBusy}
                accessibilityLabel="사진 변경"
                hitSlop={8}
              >
                <Ionicons name="camera" size={13} color={colors.background} />
              </Pressable>
            </View>
            <View style={styles.photoActions}>
              <Pressable onPress={handleChangePhoto} disabled={isPhotoBusy} hitSlop={8}>
                <Text style={styles.changePhotoLabel}>
                  {updatePhotoMutation.isPending
                    ? '변경 중...'
                    : isPickingPhoto
                      ? '선택 중...'
                      : '사진 변경'}
                </Text>
              </Pressable>
              {profile.profileImg && (
                <Pressable
                  onPress={() => setShowDeletePhotoModal(true)}
                  disabled={isPhotoBusy}
                  hitSlop={8}
                >
                  <Text style={styles.changePhotoLabel}>
                    {deletePhotoMutation.isPending ? '삭제 중...' : '사진 삭제'}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.nameField}>
            <Text style={styles.nameFieldLabel}>이름</Text>
            {/* defaultValue + onChangeText 조합 이유: NameInputScreen 참고 (완전 controlled 시 iOS 빠른 입력/한글 조합 중 입력 씹힘) */}
            <TextInput
              style={styles.nameFieldInput}
              defaultValue={profile.nickname}
              onChangeText={setName}
              maxLength={NAME_MAX_LENGTH}
              placeholderTextColor={colors.text.disabled}
            />
          </View>

          {profile.isKakaoLinked && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>연결된 계정</Text>
              <View style={styles.accountRow}>
                <KakaoIcon size={38} background />
                <View style={styles.accountBody}>
                  <Text style={styles.accountName}>카카오</Text>
                  {profile.kakaoEmail !== null && (
                    <Text style={styles.accountEmail}>{profile.kakaoEmail}</Text>
                  )}
                </View>
                <View style={styles.connectedBadge}>
                  <View style={styles.connectedDot} />
                  <Text style={styles.connectedLabel}>연결됨</Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      )}

      <ConfirmModal
        visible={showDeletePhotoModal}
        message="프로필 사진을 삭제할까요?"
        cancelLabel="취소"
        confirmLabel="삭제"
        onCancel={() => setShowDeletePhotoModal(false)}
        onConfirm={handleDeletePhoto}
      />
      {errorMessage && <Toast message={errorMessage} onDismiss={() => setErrorMessage(null)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.notifDivider,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    ...typography.body1,
    fontSize: 16,
    fontWeight: '500',
    color: colors.text.primary,
  },
  saveButton: {
    height: 44,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveLabel: {
    ...typography.body2,
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  avatarSection: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  avatarWrapper: {
    width: 88,
    height: 88,
    // Figma 실제 값: 0px 6px 10px rgba(92,86,212,0.31)
    shadowColor: '#5C56D4',
    shadowOpacity: 0.31,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background,
  },
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    borderWidth: 2.5,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  changePhotoLabel: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.primary,
    marginTop: spacing.sm,
  },
  nameField: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 12,
    padding: 14,
    marginBottom: spacing.md,
  },
  nameFieldLabel: {
    ...typography.caption,
    color: colors.notifReadText,
    marginBottom: spacing.sm,
  },
  nameFieldInput: {
    ...typography.body1,
    fontSize: 16,
    color: colors.text.primary,
    padding: 0,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 12,
    backgroundColor: colors.background,
    padding: 14,
    marginBottom: spacing.md,
  },
  cardTitle: {
    ...typography.caption,
    color: colors.notifReadText,
    marginBottom: spacing.sm,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    // Figma 실제 값(아이콘~텍스트 간격 12px)
    gap: 12,
  },
  accountBody: {
    flex: 1,
  },
  accountName: {
    ...typography.body2,
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.primary,
  },
  accountEmail: {
    ...typography.caption,
    fontSize: 12,
    color: colors.notifReadText,
    marginTop: 2,
  },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs / 2,
    borderRadius: 8,
    backgroundColor: colors.notifReceivedBg,
  },
  connectedDot: {
    width: 6,
    height: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.notifReceivedIcon,
  },
  connectedLabel: {
    ...typography.caption,
    fontSize: 11,
    fontWeight: '600',
    color: colors.notifReceivedIcon,
  },
});
