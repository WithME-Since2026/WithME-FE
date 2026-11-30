import { useRef, useState } from 'react';

import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import axios from 'axios';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/common/components/Button';
import { ConfirmModal } from '@/common/components/ConfirmModal';
import { ScreenHeader } from '@/common/components/ScreenHeader';
import { TextField } from '@/common/components/TextField';
import { colors, spacing, typography } from '@/common/styles/theme';
import type { ApiResponse } from '@/common/types/api';

import type { RootStackParamList } from '@/app/navigation';

import { KakaoIcon } from '@/domain/auth/components/KakaoIcon';
import { useLoginMutation } from '@/domain/auth/hooks/useLoginMutation';
import { useRestoreAccountMutation } from '@/domain/auth/hooks/useRestoreAccountMutation';

type LoginScreenProps = NativeStackScreenProps<RootStackParamList, 'Login'>;

// 아이디/비밀번호 로그인, 카카오 로그인 진입점 화면
export function LoginScreen({ navigation }: LoginScreenProps) {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');

  const [restoreToken, setRestoreToken] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>();
  const isRestoring = useRef(false);

  const { mutate: login, isPending } = useLoginMutation();
  const { mutate: restoreAccount, isPending: isRestorePending } = useRestoreAccountMutation();

  const isSubmitDisabled = !loginId || !password || isRestorePending;

  const handleLoginPress = () => {
    if (isPending || isRestoring.current) return;

    setErrorMessage(undefined);
    setRestoreToken(null);
    login(
      { localId: loginId, password },
      {
        onSuccess: () => navigation.replace('Main'),
        onError: (error) => {
          if (
            axios.isAxiosError<ApiResponse<{ restoreToken?: unknown }>>(error) &&
            error.response?.status === 403 &&
            typeof error.response.data?.data?.restoreToken === 'string'
          ) {
            setRestoreToken(error.response.data.data.restoreToken);
            return;
          }
          setErrorMessage('아이디 또는 비밀번호를 확인해주세요.');
        },
      },
    );
  };

  const handleRestoreConfirm = () => {
    if (restoreToken === null || isRestoring.current) return;

    // 상태 반영 전 연속 탭도 막고, 일회용 토큰은 요청 직후 화면에서 버림
    isRestoring.current = true;
    setRestoreToken(null);
    restoreAccount(
      { restoreToken },
      {
        onSuccess: () => navigation.replace('Main'),
        onError: (error) => {
          setErrorMessage(
            axios.isAxiosError(error) && error.response?.status === 400
              ? '복구 시간이 만료되었어요. 다시 로그인해 주세요.'
              : '계정 복구에 실패했어요. 다시 로그인해 주세요.',
          );
        },
        onSettled: () => {
          isRestoring.current = false;
        },
      },
    );
  };

  const handleKakaoLogin = () => {
    // TODO: 카카오 SDK 연동 후 카카오 로그인 플로우 연결 (api/v1/auth/login/kakao)
  };

  const handleSignUpPress = () => {
    navigation.navigate('SignUp');
  };

  const handleFindIdPress = () => {
    navigation.navigate('FindAccount', { initialTab: 'ID' });
  };

  const handleFindPasswordPress = () => {
    navigation.navigate('FindAccount', { initialTab: 'PASSWORD' });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="로그인" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.logoWrapper}>
            <Text style={styles.logoText}>
              With<Text style={styles.logoTextAccent}>ME</Text>
            </Text>
          </View>

          <View style={styles.form}>
            <TextField
              label="아이디"
              placeholder="아이디를 입력해주세요"
              value={loginId}
              onChangeText={setLoginId}
              autoComplete="username"
            />
            <TextField
              label="비밀번호"
              placeholder="비밀번호를 입력해주세요"
              value={password}
              onChangeText={setPassword}
              autoComplete="password"
              secureToggle
              errorMessage={errorMessage}
            />
          </View>

          <Button
            label="로그인"
            onPress={handleLoginPress}
            loading={isPending || isRestorePending}
            disabled={isSubmitDisabled}
            style={styles.loginButton}
          />

          <View style={styles.findAccountRow}>
            <Pressable onPress={handleFindIdPress} hitSlop={8}>
              <Text style={styles.findAccountLinkText}>아이디 찾기</Text>
            </Pressable>
            <Text style={styles.findAccountDivider}>|</Text>
            <Pressable onPress={handleFindPasswordPress} hitSlop={8}>
              <Text style={styles.findAccountLinkText}>비밀번호 찾기</Text>
            </Pressable>
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>또는</Text>
            <View style={styles.dividerLine} />
          </View>

          <Button
            label="카카오로 로그인"
            variant="kakao"
            icon={<KakaoIcon />}
            onPress={handleKakaoLogin}
          />

          <Pressable style={styles.signUpLink} onPress={handleSignUpPress} hitSlop={8}>
            <Text style={styles.signUpLinkText}>
              아직 계정이 없으신가요? <Text style={styles.signUpLinkHighlight}>회원가입</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
      <ConfirmModal
        visible={restoreToken !== null}
        message="탈퇴한 계정이에요. 계정을 복구할까요? 참여 중이던 모임은 복구되지 않아 다시 초대받아야 해요."
        cancelLabel="취소"
        confirmLabel="복구"
        onCancel={() => setRestoreToken(null)}
        onConfirm={handleRestoreConfirm}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl * 2,
  },
  logoWrapper: {
    alignSelf: 'center',
    marginBottom: spacing.xxl * 1.5,
  },
  logoText: {
    fontFamily: 'FredokaOne_400Regular',
    fontSize: 42,
    lineHeight: 42,
    color: colors.text.primary,
  },
  logoTextAccent: {
    color: colors.primary,
  },
  form: {
    marginBottom: spacing.lg,
  },
  loginButton: {
    marginBottom: spacing.md,
  },
  findAccountRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  findAccountLinkText: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  findAccountDivider: {
    ...typography.caption,
    color: colors.border,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    ...typography.caption,
    color: colors.text.disabled,
  },
  signUpLink: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  signUpLinkText: {
    ...typography.body2,
    color: colors.text.secondary,
  },
  signUpLinkHighlight: {
    fontWeight: '700',
    color: colors.text.primary,
    textDecorationLine: 'underline',
  },
});
