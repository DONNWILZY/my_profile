import {useEffect, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {Link, useLocation, useNavigate, useSearchParams} from 'react-router-dom';
import {CheckCircle2, Mail} from 'lucide-react';
import {AuthError, type AuthMode} from '../../auth/authTypes';
import {useAuth} from '../../auth/AuthProvider';
import {emailPattern, passwordError, safeRedirect} from '../../auth/validation';
import AuthLayout from './AuthLayout';
import {Alert, Checkbox, CodeField, PasswordField, PasswordStrength, PrimaryButton, StatusIcon, TextField, textLinkCls} from './authUi';

type FlowMode = Extract<AuthMode, 'forgot' | 'forgot-sent' | 'reset' | 'reset-done' | 'verify-email' | 'verify-confirm' | 'two-factor' | 'recovery'>;

function FlowFooter({children}: {children: ReactNode}) {
  return <div className="text-sm text-slate-600">{children}</div>;
}

function ForgotForm() {
  const {api} = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!emailPattern.test(email.trim())) { setError('Enter a valid email address.'); ref.current?.focus(); return; }
    setBusy(true);
    setError('');
    try {
      await api.requestPasswordReset(email.trim());
      navigate('/forgot-password/sent', {replace: true, state: {email: email.trim()}});
    } catch (cause) {
      setError(cause instanceof AuthError ? cause.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return <form onSubmit={submit} noValidate className="grid gap-5">
    {error && <Alert key={error} focus>{error}</Alert>}
    <TextField ref={ref} id="forgot-email" name="email" type="email" label="Email address" autoComplete="email" placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} />
    <PrimaryButton loading={busy}>{busy ? 'Sending…' : 'Send reset link'}</PrimaryButton>
    <p className="text-center text-sm text-slate-600"><Link to="/login" className={textLinkCls}>Back to log in</Link></p>
  </form>;
}

function ResetForm() {
  const {api} = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!token) { setError('This reset link is invalid or has expired.'); return; }
    const weak = passwordError(password);
    if (weak) { setError(weak); ref.current?.focus(); return; }
    if (password !== confirm) { setError('The passwords do not match.'); ref.current?.focus(); return; }
    setBusy(true);
    setError('');
    try {
      await api.resetPassword({token, password});
      navigate('/reset-password/done', {replace: true});
    } catch (cause) {
      setError(cause instanceof AuthError ? cause.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return <form onSubmit={submit} noValidate className="grid gap-5">
    {error && <Alert key={error} focus>{error}</Alert>}
    <div>
      <PasswordField ref={ref} id="reset-password" name="password" label="New password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={event => setPassword(event.target.value)} />
      <PasswordStrength password={password}/>
    </div>
    <PasswordField id="reset-confirm" name="confirm-password" label="Confirm new password" autoComplete="new-password" placeholder="Repeat your new password" value={confirm} onChange={event => setConfirm(event.target.value)} />
    <PrimaryButton loading={busy}>{busy ? 'Updating…' : 'Update password'}</PrimaryButton>
  </form>;
}

function VerifyEmailForm() {
  const {api} = useAuth();
  const location = useLocation();
  const email = (location.state as {email?: string} | null)?.email ?? '';
  const [value, setValue] = useState(email);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function resend() {
    if (!emailPattern.test(value.trim())) { setError('Enter a valid email address.'); return; }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api.resendVerification(value.trim());
      setMessage('A new verification link has been sent.');
    } catch (cause) {
      setError(cause instanceof AuthError ? cause.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="grid gap-5">
    {error && <Alert key={error} focus>{error}</Alert>}
    {message && <Alert tone="success">{message}</Alert>}
    <TextField id="verify-email" name="email" type="email" label="Email address" autoComplete="email" value={value} onChange={event => setValue(event.target.value)} />
    <PrimaryButton loading={busy} onClick={resend}>{busy ? 'Sending…' : 'Resend verification email'}</PrimaryButton>
    <p className="text-center text-sm text-slate-600"><Link to="/login" className={textLinkCls}>Back to log in</Link></p>
  </div>;
}

function VerifyConfirm() {
  const {api} = useAuth();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState<'busy' | 'done' | 'error'>('busy');
  const [message, setMessage] = useState('');
  const confirmation = useRef<{token: string; promise: Promise<void>} | null>(null);

  useEffect(() => {
    let alive = true;
    if (!token) { setStatus('error'); setMessage('This verification link is invalid or has expired.'); return; }
    if (!confirmation.current || confirmation.current.token !== token) confirmation.current = {token, promise: api.confirmEmail(token)};
    confirmation.current.promise.then(() => { if (alive) setStatus('done'); }).catch(cause => {
      if (alive) { setStatus('error'); setMessage(cause instanceof AuthError ? cause.message : 'Something went wrong. Please try again.'); }
    });
    return () => { alive = false; };
  }, [api, token]);

  if (status === 'busy') return <p role="status" className="text-sm text-slate-500">Checking your verification link…</p>;
  if (status === 'error') return <Alert focus>{message}</Alert>;
  return <FlowFooter><StatusIcon tone="green"><CheckCircle2 size={26}/></StatusIcon><p>Your email has been verified.</p><Link to="/login" className={textLinkCls}>Continue to log in</Link></FlowFooter>;
}

function TwoFactorForm({recovery}: {recovery?: boolean}) {
  const {api, setUser} = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as {challengeId?: string; from?: string} | null;
  const challengeId = state?.challengeId ?? '';
  const [code, setCode] = useState('');
  const [trustDevice, setTrustDevice] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!challengeId) { setError('This sign-in has expired. Please log in again.'); return; }
    if (!code.trim()) { setError(recovery ? 'Enter a recovery code.' : 'Enter your 6-digit code.'); ref.current?.focus(); return; }
    setBusy(true);
    setError('');
    try {
      const user = recovery
        ? await api.verifyRecoveryCode({challengeId, code: code.trim()})
        : await api.verifyTwoFactor({challengeId, code: code.trim(), trustDevice});
      setUser(user);
      navigate(safeRedirect(state?.from), {replace: true});
    } catch (cause) {
      setError(cause instanceof AuthError ? cause.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return <form onSubmit={submit} noValidate className="grid gap-5">
    {error && <Alert key={error} focus>{error}</Alert>}
    {recovery
      ? <TextField ref={ref} id="recovery-code" name="recovery-code" label="Recovery code" autoComplete="one-time-code" placeholder="xxxxx-xxxxx" value={code} onChange={event => setCode(event.target.value)} />
      : <CodeField ref={ref} id="two-factor-code" name="two-factor-code" label="Verification code" value={code} onValue={setCode}/>}
    {!recovery && <Checkbox id="trust-device" label="Trust this device for 30 days" checked={trustDevice} onChange={event => setTrustDevice(event.target.checked)}/>}
    <PrimaryButton loading={busy}>{busy ? 'Checking…' : recovery ? 'Use recovery code' : 'Verify and log in'}</PrimaryButton>
    <p className="text-center text-sm text-slate-600">{recovery
      ? <Link to="/login/2fa" state={state} className={textLinkCls}>Use an authenticator code</Link>
      : <Link to="/login/recovery" state={state} className={textLinkCls}>Use a recovery code</Link>}</p>
  </form>;
}

export default function AuthFlowPage({mode}: {mode: FlowMode}) {
  const location = useLocation();
  const email = (location.state as {email?: string} | null)?.email;
  const footer = mode === 'forgot' ? <Link to="/login" className={textLinkCls}>Back to log in</Link>
    : mode === 'forgot-sent' ? <Link to="/login" className={textLinkCls}>Return to log in</Link>
    : mode === 'reset-done' ? <Link to="/login" className={textLinkCls}>Continue to log in</Link>
    : mode === 'verify-email' ? <Link to="/login" className={textLinkCls}>Back to log in</Link>
    : mode === 'two-factor' ? <Link to="/login" className={textLinkCls}>Start over</Link>
    : mode === 'recovery' ? <Link to="/login" className={textLinkCls}>Start over</Link>
    : undefined;

  const content = mode === 'forgot' ? <ForgotForm/>
    : mode === 'forgot-sent' ? <FlowFooter><StatusIcon tone="green"><Mail size={26}/></StatusIcon><p>If an account exists for {email ?? 'that email'}, a reset link is on its way.</p></FlowFooter>
    : mode === 'reset' ? <ResetForm/>
    : mode === 'reset-done' ? <FlowFooter><StatusIcon tone="green"><CheckCircle2 size={26}/></StatusIcon><p>Your password has been updated.</p></FlowFooter>
    : mode === 'verify-email' ? <VerifyEmailForm/>
    : mode === 'verify-confirm' ? <VerifyConfirm/>
    : mode === 'two-factor' ? <TwoFactorForm/>
    : <TwoFactorForm recovery/>;

  return <AuthLayout mode={mode} footer={footer}>{content}</AuthLayout>;
}
