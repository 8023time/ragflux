import { schemaResolver, useForm } from '@mantine/form';
import { Box, Button, Group, Input, Stack, Text, TextInput } from '@mantine/core';
import { Mail } from 'lucide-react';
import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';
import { SEND_CODE_COOLDOWN_SECONDS, LOGIN_CODE_LENGTH } from '@/constants/login';
import { useLogin, useSendCode } from '@/hooks/use-login-request';
import { loginSchema, sendCodeSchema } from '@/pages/login/schemas';
import { Routes } from '@/routes';

function LoginForm() {
  const navigate = useNavigate();
  const { loading: sending, sendCode } = useSendCode();
  const { loading: submitting, login } = useLogin();
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const form = useForm({
    mode: 'controlled',
    initialValues: { email: '', code: '' },
    validate: schemaResolver(loginSchema, { sync: true }),
  });
  const sendingRef = useRef(false);
  const submittingRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const deadlineRef = useRef(0);
  const sendingStep = !codeSent;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  function clearTimer() {
    if (timerRef.current === null) return;
    window.clearInterval(timerRef.current);
    timerRef.current = null;
  }

  function startCountdown(seconds: number) {
    clearTimer();
    deadlineRef.current = Date.now() + seconds * 1000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setCountdown(left);
      if (left === 0) clearTimer();
    };
    tick();
    timerRef.current = window.setInterval(tick, 250);
  }

  async function send() {
    if (sendingRef.current || countdown > 0) return;
    const emailCheck = form.validateField('email');
    const parsed = sendCodeSchema.safeParse({ email: form.getValues().email });
    if (emailCheck.hasError || !parsed.success) {
      if (!parsed.success) form.setFieldError('email', parsed.error.issues[0]?.message ?? '请输入正确的邮箱地址');
      return;
    }
    sendingRef.current = true;
    try {
      await sendCode(parsed.data);
      setCodeSent(true);
      startCountdown(SEND_CODE_COOLDOWN_SECONDS);
    } finally {
      sendingRef.current = false;
    }
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    form.onSubmit(async (value) => {
      if (submittingRef.current) return;
      const parsed = loginSchema.safeParse(value);
      if (!parsed.success) return;
      submittingRef.current = true;
      try {
        const session = await login(parsed.data);
        if (!session.data) return;
        navigate(Routes.Datasets);
      } finally {
        submittingRef.current = false;
      }
    })(event);
  }

  function changeEmail() {
    if (sendingRef.current || submittingRef.current) return;
    setCodeSent(false);
    form.setFieldValue('code', '');
  }

  return (
    <form
      onSubmit={(event) => {
        if (codeSent) submit(event);
        else {
          event.preventDefault();
          send();
        }
      }}
    >
      <Stack gap="md">
        <Box
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) auto',
            columnGap: 'var(--mantine-spacing-sm)',
            rowGap: 'calc(var(--mantine-spacing-xs) / 2)',
            alignItems: 'end',
          }}
        >
          <TextInput
            id="login-email"
            label="邮箱"
            type="email"
            autoComplete="email"
            placeholder="输入你的邮箱"
            disabled={codeSent || sending || submitting}
            aria-errormessage={form.errors.email ? 'login-email-error' : undefined}
            leftSection={<Mail size={16} />}
            style={{ minWidth: 0 }}
            {...form.getInputProps('email')}
            error={Boolean(form.errors.email)}
          />
          <Button
            type={sendingStep ? 'submit' : 'button'}
            onClick={sendingStep ? undefined : () => send()}
            disabled={sending || countdown > 0 || submitting}
          >
            {sending ? '发送中...' : countdown > 0 ? `${countdown} 秒` : codeSent ? '重新发送' : '发送验证码'}
          </Button>
          {form.errors.email ? <Input.Error id="login-email-error">{form.errors.email}</Input.Error> : null}
        </Box>

        <Stack gap={4}>
          <Group justify="space-between">
            <Text component="label" htmlFor="login-code" size="sm" fw={500}>
              验证码
            </Text>
            {codeSent ? (
              <Button
                type="button"
                variant="subtle"
                size="compact-xs"
                color="gray"
                onClick={changeEmail}
                disabled={sending || submitting}
              >
                更换邮箱
              </Button>
            ) : null}
          </Group>
          <TextInput
            id="login-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={LOGIN_CODE_LENGTH}
            placeholder="输入 6 位验证码"
            disabled={!codeSent || submitting}
            {...form.getInputProps('code')}
            onChange={(event) => {
              form.setFieldValue('code', event.currentTarget.value.replace(/\D/g, '').slice(0, LOGIN_CODE_LENGTH));
            }}
          />
        </Stack>

        <Button
          type={sendingStep ? 'button' : 'submit'}
          disabled={submitting || !codeSent || form.values.code.length !== LOGIN_CODE_LENGTH || sending}
          fullWidth
        >
          {submitting ? '登录中...' : '登录'}
        </Button>
      </Stack>
    </form>
  );
}

export default LoginForm;
