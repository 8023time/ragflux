import { schemaResolver, useForm } from '@mantine/form';
import { Button, Group, Input, Stack, TextInput } from '@mantine/core';
import { Mail } from 'lucide-react';
import { useEffect, useState, type SubmitEvent } from 'react';
import { useNavigate } from 'react-router';
import { LOGIN_CODE_LENGTH, SEND_CODE_COOLDOWN_SECONDS } from '@/constants/login';
import { useLogin, useSendCode } from '@/hooks/use-login-request';
import { emailSchema, loginSchema } from './schemas';
import { routePaths } from '@/routes';

export function LoginContent() {
  const navigate = useNavigate();
  const { loading: sending, sendCode } = useSendCode();
  const { loading: submitting, login } = useLogin();
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const form = useForm({
    mode: 'controlled',
    initialValues: { email: '', code: '' },
    validate: schemaResolver(loginSchema, { sync: true }),
    transformValues: (values) => loginSchema.parse(values),
  });
  const pending = sending || submitting;
  const sendOnSubmit = !codeSent;

  useEffect(() => {
    if (countdown === 0) return;
    const timer = window.setTimeout(() => setCountdown((current) => current - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  async function send() {
    if (pending || countdown > 0) return;
    const parsed = emailSchema.safeParse(form.getValues().email);
    if (!parsed.success) {
      form.setFieldError('email', parsed.error.issues[0]?.message ?? '请输入正确的邮箱地址');
      return;
    }
    await sendCode({ email: parsed.data });
    setCodeSent(true);
    setCountdown(SEND_CODE_COOLDOWN_SECONDS);
  }

  const submitLogin = form.onSubmit(async (values) => {
    await login(values);
    navigate(routePaths.Chat);
  });

  function changeEmail() {
    setCodeSent(false);
    form.setFieldValue('code', '');
  }

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    if (sendOnSubmit) {
      event.preventDefault();
      send();
      return;
    }
    submitLogin(event);
  }

  return (
    <form noValidate onSubmit={onSubmit}>
      <Stack gap="md">
        <Input.Wrapper label="邮箱" error={form.errors.email}>
          <Group wrap="nowrap" gap="sm">
            <Input
              {...form.getInputProps('email')}
              className="min-w-0 flex-1"
              type="email"
              autoComplete="email"
              placeholder="输入你的邮箱"
              disabled={codeSent || pending}
              leftSection={<Mail size={16} />}
            />
            <Button
              type={sendOnSubmit ? 'submit' : 'button'}
              className="shrink-0"
              onClick={sendOnSubmit ? undefined : () => void send()}
              disabled={pending || countdown > 0}
            >
              {sendCodeLabel(sending, countdown, codeSent)}
            </Button>
          </Group>
        </Input.Wrapper>

        <Stack gap={4}>
          <Group justify="space-between">
            <Input.Label htmlFor="login-code">验证码</Input.Label>
            {codeSent && (
              <Button
                type="button"
                variant="subtle"
                size="compact-xs"
                color="gray"
                onClick={changeEmail}
                disabled={pending}
              >
                更换邮箱
              </Button>
            )}
          </Group>
          <TextInput
            id="login-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={LOGIN_CODE_LENGTH}
            placeholder={`输入 ${LOGIN_CODE_LENGTH} 位验证码`}
            disabled={!codeSent || submitting}
            {...form.getInputProps('code')}
            onChange={(event) =>
              form.setFieldValue('code', event.currentTarget.value.replace(/\D/g, '').slice(0, LOGIN_CODE_LENGTH))
            }
          />
        </Stack>

        <Button
          type={sendOnSubmit ? 'button' : 'submit'}
          disabled={!codeSent || pending || form.values.code.length !== LOGIN_CODE_LENGTH}
          fullWidth
        >
          {submitting ? '登录中...' : '登录'}
        </Button>
      </Stack>
    </form>
  );
}

function sendCodeLabel(sending: boolean, countdown: number, codeSent: boolean): string {
  if (sending) return '发送中...';
  if (countdown > 0) return `${countdown} 秒`;
  if (codeSent) return '重新发送';
  return '发送验证码';
}
