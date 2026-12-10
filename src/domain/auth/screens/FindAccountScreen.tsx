import { useEffect, useState } from 'react';

import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import axios from 'axios';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/common/components/Button';
import { ScreenHeader } from '@/common/components/ScreenHeader';
import { SegmentedTabs } from '@/common/components/SegmentedTabs';
import { TextField } from '@/common/components/TextField';
import { useCountdown } from '@/common/hooks/useCountdown';
import { colors, spacing } from '@/common/styles/theme';
import { isValidEmail, isValidEmailCode } from '@/common/utils/validators';

import type { RootStackParamList } from '@/app/navigation';

import { EmailVerificationField } from '@/domain/auth/components/EmailVerificationField';
import { useFindLoginIdMutation } from '@/domain/auth/hooks/useFindLoginIdMutation';
import { useSendFindIdCodeMutation } from '@/domain/auth/hooks/useSendFindIdCodeMutation';
import { useSendFindPasswordCodeMutation } from '@/domain/auth/hooks/useSendFindPasswordCodeMutation';

// 화면의 재전송 안내 타이머이며 실제 인증번호 유효성은 서버에서 판단
const CODE_EXPIRATION_SECONDS = 300;

type FindTab = 'ID' | 'PASSWORD';

type FindAccountScreenProps = NativeStackScreenProps<RootStackParamList, 'FindAccount'>;

// 아이디는 인증 후 조회하고, 비밀번호는 재설정 요청에서 인증번호를 확인
export function FindAccountScreen({ navigation, route }: FindAccountScreenProps) {
  const [activeTab, setActiveTab] = useState<FindTab>(route.params?.initialTab ?? 'ID');
  const [name, setName] = useState('');
  const [loginId, setLoginId] = useState('');
  const [emailLocal, setEmailLocal] = useState('');
  const [emailDomain, setEmailDomain] = useState('');
  const [code, setCode] = useState('');
  const [hasSentCode, setHasSentCode] = useState(false);
  const [codeErrorMessage, setCodeErrorMessage] = useState<string>();

  const {
    remainingSeconds,
    start: startCountdown,
    reset: resetCountdown,
  } = useCountdown(CODE_EXPIRATION_SECONDS);

  const sendFindIdCodeMutation = useSendFindIdCodeMutation();
  const sendFindPasswordCodeMutation = useSendFindPasswordCodeMutation();
  const sendCodeMutation =
    activeTab === 'ID' ? sendFindIdCodeMutation : sendFindPasswordCodeMutation;
  const findLoginIdMutation = useFindLoginIdMutation();

  const email = emailLocal && emailDomain ? `${emailLocal}@${emailDomain}` : '';
  const isEmailFormatValid = email.length === 0 || isValidEmail(email);
  const isCodeExpired = hasSentCode && remainingSeconds <= 0;

  const identifierValue = (activeTab === 'ID' ? name : loginId).trim();
  const isNextDisabled =
    !hasSentCode ||
    !isValidEmailCode(code) ||
    !identifierValue ||
    isCodeExpired ||
    sendCodeMutation.isPending ||
    findLoginIdMutation.isPending;

  // 재설정 화면에서 인증번호 오류로 돌아오면 틀린 번호를 비우고 다시 입력하도록 안내
  const isCodeInvalid = route.params?.isCodeInvalid;
  useEffect(() => {
    if (!isCodeInvalid) {
      return;
    }
    setCode('');
    setCodeErrorMessage('인증번호가 일치하지 않거나 만료되었습니다. 다시 입력해주세요.');
    navigation.setParams({ isCodeInvalid: undefined });
  }, [isCodeInvalid, navigation]);

  const resetVerification = () => {
    setCode('');
    setHasSentCode(false);
    setCodeErrorMessage(undefined);
    resetCountdown();
    sendFindIdCodeMutation.reset();
    sendFindPasswordCodeMutation.reset();
    findLoginIdMutation.reset();
  };

  const handleTabChange = (tab: FindTab) => {
    setActiveTab(tab);
    setEmailLocal('');
    setEmailDomain('');
    resetVerification();
  };

  const handleCodeChange = (value: string) => {
    setCode(value);
    setCodeErrorMessage(undefined);
  };

  const handleSendCode = () => {
    setCodeErrorMessage(undefined);
    const options = {
      onSuccess: () => {
        setHasSentCode(true);
        setCode('');
        startCountdown();
      },
    };

    if (activeTab === 'ID') {
      sendFindIdCodeMutation.mutate({ nickname: identifierValue, email }, options);
    } else {
      sendFindPasswordCodeMutation.mutate({ localId: identifierValue, email }, options);
    }
  };

  const handleNextPress = () => {
    if (activeTab === 'PASSWORD') {
      // 비밀번호 찾기에는 코드만 확인하는 API가 없어 재설정 화면으로 전달
      navigation.navigate('ResetPassword', { email, code });
      return;
    }

    setCodeErrorMessage(undefined);
    findLoginIdMutation.mutate(
      { email, code },
      {
        onSuccess: (result) => {
          navigation.navigate('FindIdResult', { localId: result.localId });
        },
        onError: (error) => {
          setCodeErrorMessage(
            axios.isAxiosError(error) && error.response?.status === 400
              ? '인증번호가 일치하지 않거나 만료되었습니다. 다시 확인해주세요.'
              : '아이디 찾기에 실패했습니다. 다시 시도해주세요.',
          );
        },
      },
    );
  };

  const sendErrorMessage = sendCodeMutation.isError
    ? axios.isAxiosError(sendCodeMutation.error) && sendCodeMutation.error.response?.status === 404
      ? activeTab === 'ID'
        ? '이름과 이메일이 일치하는 계정이 없습니다.'
        : '아이디와 이메일이 일치하는 계정이 없습니다.'
      : '인증번호 발송에 실패했습니다. 입력 정보를 확인하고 다시 시도해주세요.'
    : undefined;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="계정 찾기" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <SegmentedTabs
            tabs={[
              { value: 'ID', label: '아이디 찾기' },
              { value: 'PASSWORD', label: '비밀번호 찾기' },
            ]}
            value={activeTab}
            onChange={handleTabChange}
          />

          <View style={styles.form}>
            {activeTab === 'ID' ? (
              <TextField
                label="이름"
                placeholder="이름을 입력해주세요"
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  resetVerification();
                }}
              />
            ) : (
              <TextField
                label="아이디"
                placeholder="아이디를 입력해주세요"
                value={loginId}
                onChangeText={(value) => {
                  setLoginId(value);
                  resetVerification();
                }}
                autoComplete="username"
              />
            )}

            <EmailVerificationField
              emailLocal={emailLocal}
              onEmailLocalChange={(value) => {
                setEmailLocal(value);
                resetVerification();
              }}
              emailDomain={emailDomain}
              onEmailDomainChange={(value) => {
                setEmailDomain(value);
                resetVerification();
              }}
              email={email}
              emailErrorMessage={
                !isEmailFormatValid ? '올바른 이메일 형식이 아닙니다.' : sendErrorMessage
              }
              isSendDisabled={
                !isEmailFormatValid || !identifierValue || findLoginIdMutation.isPending
              }
              hasSentCode={hasSentCode}
              isSendingCode={sendCodeMutation.isPending}
              onSendCode={handleSendCode}
              code={code}
              onCodeChange={handleCodeChange}
              codeErrorMessage={codeErrorMessage}
              remainingSeconds={remainingSeconds}
            />
          </View>

          <View style={styles.footer}>
            <Button
              label="다음"
              onPress={handleNextPress}
              loading={findLoginIdMutation.isPending}
              disabled={isNextDisabled}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  form: {
    marginTop: spacing.lg,
  },
  footer: {
    marginTop: 'auto',
    gap: spacing.sm,
  },
});
