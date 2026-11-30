import { useRef, useState } from 'react';

import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import axios from 'axios';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmModal } from '@/common/components/ConfirmModal';
import { ErrorView } from '@/common/components/ErrorView';
import { LoadingView } from '@/common/components/LoadingView';
import { TextField } from '@/common/components/TextField';
import { Toast } from '@/common/components/Toast';
import { borderRadius, colors, spacing, typography } from '@/common/styles/theme';

import type { MainTabParamList, RootStackParamList } from '@/app/navigation';

import { KakaoIcon } from '@/domain/auth/components/KakaoIcon';
import { AttendanceStatsCard } from '@/domain/mypage/components/AttendanceStatsCard';
import { ProfileCard } from '@/domain/mypage/components/ProfileCard';
import { SettingsListItem } from '@/domain/mypage/components/SettingsListItem';
import { WeeklyAttendanceChart } from '@/domain/mypage/components/WeeklyAttendanceChart';
import { useLogoutMutation } from '@/domain/mypage/hooks/useLogoutMutation';
import { useMyGroupsQuery } from '@/domain/mypage/hooks/useMyGroupsQuery';
import { useMyPageAttendanceQuery } from '@/domain/mypage/hooks/useMyPageAttendanceQuery';
import { useMyPageProfileQuery } from '@/domain/mypage/hooks/useMyPageProfileQuery';
import { useMyPageWeeklyAttendanceQuery } from '@/domain/mypage/hooks/useMyPageWeeklyAttendanceQuery';
import { useWithdrawMutation } from '@/domain/mypage/hooks/useWithdrawMutation';
import { useUnreadNotificationCountQuery } from '@/domain/notification/hooks/useUnreadNotificationCountQuery';

type MyPageScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'My'>,
  NativeStackScreenProps<RootStackParamList>
>;

// 프로필/참여율 통계/설정 메뉴를 모아 보여주는 마이페이지 화면
// 하단 탭의 '마이' 탭 화면
export function MyPageScreen({ navigation }: MyPageScreenProps) {
  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileError,
  } = useMyPageProfileQuery();
  const {
    data: attendance,
    isLoading: isAttendanceLoading,
    isError: isAttendanceError,
  } = useMyPageAttendanceQuery();
  const {
    data: weeklyAttendance,
    isLoading: isWeeklyAttendanceLoading,
    isError: isWeeklyAttendanceError,
  } = useMyPageWeeklyAttendanceQuery();
  const logoutMutation = useLogoutMutation();
  const withdrawMutation = useWithdrawMutation();
  const { data: unreadNotificationCount } = useUnreadNotificationCountQuery();
  const { data: groups } = useMyGroupsQuery();
  // 로그아웃/탈퇴 확인 모달 표시 여부
  const [isExitModalVisible, setIsExitModalVisible] = useState(false);
  // 닫히는 페이드 동안 문구가 바뀌지 않도록 표시 여부와 분리해 유지
  const [exitAction, setExitAction] = useState<'logout' | 'withdraw'>('logout');
  const [withdrawReason, setWithdrawReason] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const exitRequestInFlight = useRef(false);
  const isExiting = logoutMutation.isPending || withdrawMutation.isPending;

  const isLoading = isProfileLoading || isAttendanceLoading;
  const isError = isProfileError || isAttendanceError;
  const hasUnreadNotifications = (unreadNotificationCount ?? 0) > 0;

  const handleOpenExit = (action: 'logout' | 'withdraw') => {
    setExitAction(action);
    setIsExitModalVisible(true);
  };

  const handleCloseExit = () => {
    Keyboard.dismiss();
    setIsExitModalVisible(false);
    setWithdrawReason('');
  };

  const handleConfirmExit = () => {
    if (!isExitModalVisible || exitRequestInFlight.current || isExiting) {
      return;
    }

    // 상태가 다시 렌더링되기 전의 연속 탭도 중복 요청하지 않도록 막음
    exitRequestInFlight.current = true;
    if (exitAction === 'withdraw') {
      withdrawMutation.mutate(withdrawReason, {
        onSuccess: () => {
          navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Start' }] });
        },
        onError: (error) => {
          setErrorMessage(
            axios.isAxiosError(error) && error.response?.status === 409
              ? '모임장으로 있는 모임이 있어 탈퇴할 수 없어요. 모임장을 위임한 뒤 다시 시도해 주세요.'
              : '회원 탈퇴에 실패했어요. 잠시 후 다시 시도해 주세요.',
          );
        },
        onSettled: () => {
          exitRequestInFlight.current = false;
        },
      });
    } else {
      logoutMutation.mutate(undefined, {
        onSettled: () => {
          exitRequestInFlight.current = false;
          // 탭 내부가 아닌 최상위 스택을 초기화해야 시작 화면으로 이동함
          navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Start' }] });
        },
      });
    }

    handleCloseExit();
  };

  const handleNotificationSettingsPress = () => navigation.navigate('NotificationSettings');
  const handleEditProfilePress = () => navigation.navigate('ProfileEdit');

  // TODO: 내 모임 관리/결제수단 등록/문제 신고/프리미엄 화면(API)이 아직 없어 우선 자리만 만들어 둠
  const noop = () => {};

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>마이페이지</Text>
        <Pressable
          style={styles.bellButton}
          onPress={() => navigation.navigate('Notification')}
          hitSlop={8}
        >
          <Ionicons name="notifications-outline" size={20} color={colors.text.primary} />
          {hasUnreadNotifications && <View style={styles.bellDot} />}
        </Pressable>
      </View>

      {isLoading && <LoadingView />}
      {isError && <ErrorView message="마이페이지 정보를 불러오지 못했습니다." />}

      {!isLoading && !isError && profile && attendance && (
        <ScrollView contentContainerStyle={styles.content}>
          <ProfileCard profile={profile} onEditPress={handleEditProfilePress} />

          <AttendanceStatsCard
            groupCount={groups?.length}
            attendCount={attendance.attendCount}
            attendanceRate={attendance.attendanceRate}
          />

          {!isWeeklyAttendanceLoading && !isWeeklyAttendanceError && weeklyAttendance && (
            <WeeklyAttendanceChart weeks={weeklyAttendance} />
          )}

          <Pressable style={styles.premiumBanner} onPress={noop}>
            <KakaoIcon size={36} background />
            <View style={styles.premiumBody}>
              <View style={styles.premiumTitleRow}>
                <Text style={styles.premiumTitle}>프리미엄 업그레이드</Text>
                <View style={styles.premiumProBadge}>
                  <Text style={styles.premiumProBadgeLabel}>PRO</Text>
                </View>
              </View>
              <Text style={styles.premiumSubtitle}>알림톡 리마인드 · 첫 달 100원</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </Pressable>

          <View style={styles.settingsCard}>
            <SettingsListItem
              label="내 모임 관리"
              badge={{ label: String(groups?.length ?? '-'), variant: 'accent' }}
              onPress={noop}
            />
            <SettingsListItem label="알림 설정" onPress={handleNotificationSettingsPress} />
            <SettingsListItem
              label="결제수단 등록"
              badge={{ label: '카드 · 1234', variant: 'neutral' }}
              onPress={noop}
            />
            <SettingsListItem label="문제 신고" onPress={noop} showDivider={false} />
          </View>

          <View style={styles.exitRow}>
            <Pressable
              onPress={() => handleOpenExit('logout')}
              disabled={isExiting}
              hitSlop={8}
            >
              <Text style={styles.logoutLabel}>로그아웃</Text>
            </Pressable>
            <Pressable
              onPress={() => handleOpenExit('withdraw')}
              disabled={isExiting}
              hitSlop={8}
            >
              <Text style={styles.withdrawLabel}>회원 탈퇴</Text>
            </Pressable>
          </View>
        </ScrollView>
      )}

      <ConfirmModal
        visible={isExitModalVisible}
        message={exitAction === 'withdraw' ? '정말 탈퇴하시겠어요?' : '정말 로그아웃 하시겠어요?'}
        onCancel={handleCloseExit}
        onConfirm={handleConfirmExit}
      >
        {exitAction === 'withdraw' && (
          <View style={styles.withdrawReason}>
            {/* 한글 조합 중 입력이 씹히지 않도록 비제어 입력을 사용함 (ProfileEditScreen 참고) */}
            <TextField
              label="탈퇴 사유 (선택)"
              defaultValue=""
              onChangeText={setWithdrawReason}
              maxLength={200}
            />
          </View>
        )}
      </ConfirmModal>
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
    paddingHorizontal: 20,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  title: {
    ...typography.heading1,
    fontSize: 26,
    color: colors.textStrong,
  },
  bellButton: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: borderRadius.full,
    backgroundColor: colors.error,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  premiumBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    // Figma 실제 값(아이콘~텍스트 간격 12px)
    gap: 12,
    height: 68,
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.premiumGold,
    paddingHorizontal: 12,
    // Figma 실제 값: 0px 2px 4px rgba(200,168,75,0.15)
    shadowColor: colors.premiumGold,
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  premiumBody: {
    flex: 1,
  },
  premiumTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  premiumTitle: {
    ...typography.body2,
    fontSize: 15,
    fontWeight: '700',
    color: colors.premiumTitleText,
  },
  premiumProBadge: {
    width: 28,
    height: 15,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.premiumTitleText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumProBadgeLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.premiumGold,
  },
  premiumSubtitle: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  settingsCard: {
    borderRadius: 24,
    backgroundColor: colors.background,
    overflow: 'hidden',
    // Figma 실제 값: 0px 1px 2px rgba(0,0,0,0.08)
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  exitRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingVertical: spacing.sm,
  },
  logoutLabel: {
    ...typography.caption,
    fontWeight: '500',
    // Figma 실제 값(#49454F) — 알림 화면의 읽음 처리된 본문 색과 동일해 재사용
    color: colors.notifReadText,
  },
  withdrawReason: {
    width: '100%',
  },
  withdrawLabel: {
    ...typography.caption,
    fontWeight: '500',
    color: colors.destructiveText,
  },
});
