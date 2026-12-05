import { useEffect, useRef, useState } from 'react';

import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import axios from 'axios';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorView } from '@/common/components/ErrorView';
import { LoadingView } from '@/common/components/LoadingView';
import { Toast } from '@/common/components/Toast';
import { borderRadius, colors, spacing, typography } from '@/common/styles/theme';

import type { RootStackParamList } from '@/app/navigation';

import { WithdrawStepHeader } from '@/domain/mypage/components/WithdrawStepHeader';
import { useMyGroupsQuery } from '@/domain/mypage/hooks/useMyGroupsQuery';
import { useMyPageAttendanceQuery } from '@/domain/mypage/hooks/useMyPageAttendanceQuery';
import { useWithdrawMutation } from '@/domain/mypage/hooks/useWithdrawMutation';

type WithdrawConfirmScreenProps = NativeStackScreenProps<RootStackParamList, 'WithdrawConfirm'>;

const WITHDRAW_CONFIRM_PHRASE = '탈퇴합니다';

// 회원 탈퇴 3/3: 데이터 유실 확인 체크 + "탈퇴합니다" 문구 입력을 모두 마쳐야 탈퇴 버튼이 활성화되는 최종 확인 화면 (Figma node 885:20)
export function WithdrawConfirmScreen({ navigation, route }: WithdrawConfirmScreenProps) {
  const {
    data: attendance,
    isLoading: isAttendanceLoading,
    isError: isAttendanceError,
  } = useMyPageAttendanceQuery();
  const { data: groups, isLoading: isGroupsLoading, isError: isGroupsError } = useMyGroupsQuery();
  const [isDataLossChecked, setIsDataLossChecked] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const withdrawMutation = useWithdrawMutation();

  // 요청 중 화면이 빠지면 onSuccess의 완료 화면 이동이 실행되지 않으므로 뒤로 가기·취소를 막음.
  // mutate 콜백이 리렌더보다 먼저 실행돼 isPending 대신 ref로 판단해야 성공 시 reset이 막히지 않음
  const isWithdrawingRef = useRef(false);
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (event) => {
        if (isWithdrawingRef.current) {
          event.preventDefault();
        }
      }),
    [navigation],
  );
  // iOS 스와이프 뒤로 가기는 beforeRemove로 막히지 않아 제스처 자체를 끔
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !withdrawMutation.isPending });
  }, [navigation, withdrawMutation.isPending]);

  const isLoading = isAttendanceLoading || isGroupsLoading;
  const isError = isAttendanceError || isGroupsError;
  const isWithdrawEnabled =
    isDataLossChecked && confirmText === WITHDRAW_CONFIRM_PHRASE && !withdrawMutation.isPending;

  const handleWithdrawPress = () => {
    if (!isWithdrawEnabled) {
      return;
    }

    // 서버는 사유를 문자열 하나로 받으므로 선택 사유와 상세 내용을 합쳐 보냄
    const reason = [route.params?.reason, route.params?.detail?.trim()].filter(Boolean).join(': ');
    isWithdrawingRef.current = true;
    withdrawMutation.mutate(reason, {
      // 세션이 정리된 뒤라 뒤로 가기로 탈퇴 단계에 돌아오지 않도록 스택을 초기화
      onSuccess: () => {
        isWithdrawingRef.current = false;
        navigation.reset({ index: 0, routes: [{ name: 'WithdrawComplete' }] });
      },
      onError: (error) => {
        isWithdrawingRef.current = false;
        setErrorMessage(
          axios.isAxiosError(error) && error.response?.status === 409
            ? '모임장으로 있는 모임이 있어 탈퇴할 수 없어요. 모임장을 위임한 뒤 다시 시도해 주세요.'
            : '회원 탈퇴에 실패했어요. 잠시 후 다시 시도해 주세요.',
        );
      },
    });
  };

  // navigate('Main')는 현재 화면을 제거하지 않아 beforeRemove로 막히지 않으므로 직접 차단
  const handleCancelPress = () => {
    if (isWithdrawingRef.current) {
      return;
    }
    navigation.navigate('Main', { screen: 'My' });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <WithdrawStepHeader step={3} onBackPress={() => navigation.goBack()} />

      {isLoading && <LoadingView />}
      {isError && <ErrorView message="회원 정보를 불러오지 못했습니다." />}

      {!isLoading && !isError && attendance && groups && (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>마지막 확인이에요</Text>
            <Text style={styles.subtitle}>아래 두 가지를 확인하면 탈퇴 버튼이 활성화됩니다.</Text>
          </View>

          <Pressable
            style={styles.checkboxCard}
            onPress={() => setIsDataLossChecked((prev) => !prev)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isDataLossChecked }}
          >
            <Ionicons
              name={isDataLossChecked ? 'checkmark-circle' : 'ellipse-outline'}
              size={22}
              color={isDataLossChecked ? colors.primary : colors.neutralBorder}
              style={styles.checkboxIcon}
            />
            <Text style={styles.checkboxLabel}>
              참여 모임 {groups.length}개, 참석 기록 {attendance.attendCount}건, 프리미엄 구독이
              복구되지 않는다는 점을 확인했습니다.
            </Text>
          </Pressable>

          <View style={styles.confirmTextSection}>
            <Text style={styles.confirmTextLabel}>
              확인을 위해 <Text style={styles.confirmTextHighlight}>{WITHDRAW_CONFIRM_PHRASE}</Text>{' '}
              를 입력해주세요.
            </Text>
            <TextInput
              style={styles.confirmInput}
              placeholder={WITHDRAW_CONFIRM_PHRASE}
              placeholderTextColor={colors.text.disabled}
              value={confirmText}
              onChangeText={setConfirmText}
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.footerNotice}>
            탈퇴 후 30일간 같은 카카오 계정으로 재가입할 수 없습니다. 법령에 따라{'\n'}결제 기록은
            5년간 별도 보관됩니다.
          </Text>

          <Pressable
            style={[styles.withdrawButton, !isWithdrawEnabled && styles.withdrawButtonDisabled]}
            onPress={handleWithdrawPress}
            disabled={!isWithdrawEnabled}
          >
            <Text
              style={[
                styles.withdrawButtonLabel,
                !isWithdrawEnabled && styles.withdrawButtonLabelDisabled,
              ]}
            >
              회원 탈퇴
            </Text>
          </Pressable>

          <Pressable
            onPress={handleCancelPress}
            disabled={withdrawMutation.isPending}
            hitSlop={8}
            style={styles.cancelButton}
          >
            <Text style={styles.cancelLabel}>취소</Text>
          </Pressable>
        </ScrollView>
      )}
      {errorMessage && <Toast message={errorMessage} onDismiss={() => setErrorMessage(null)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  titleSection: {
    marginBottom: spacing.md,
  },
  title: {
    ...typography.heading2,
    fontSize: 22,
    color: colors.textStrong,
  },
  subtitle: {
    ...typography.caption,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  checkboxCard: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  checkboxIcon: {
    marginTop: 2,
    marginRight: spacing.sm,
  },
  checkboxLabel: {
    flex: 1,
    ...typography.caption,
    fontSize: 13,
    color: colors.textStrong,
    lineHeight: 18,
  },
  confirmTextSection: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  confirmTextLabel: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textMuted,
  },
  confirmTextHighlight: {
    fontWeight: '600',
    color: colors.destructiveText,
  },
  confirmInput: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    marginTop: spacing.sm,
    ...typography.body2,
    color: colors.text.primary,
  },
  footerNotice: {
    ...typography.caption,
    fontSize: 11,
    color: colors.text.disabled,
    marginTop: spacing.md,
    lineHeight: 16,
  },
  withdrawButton: {
    height: 54,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  withdrawButtonDisabled: {
    backgroundColor: colors.border,
  },
  withdrawButtonLabel: {
    ...typography.body1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.background,
  },
  withdrawButtonLabelDisabled: {
    color: colors.textMuted,
  },
  cancelButton: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  cancelLabel: {
    ...typography.body2,
    fontSize: 15,
    color: colors.text.secondary,
  },
});
