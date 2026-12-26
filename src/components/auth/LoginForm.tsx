//src\components\auth\LoginForm.tsx

import {useRef, useState, type FormEvent} from 'react';
import {Link, useLocation, useNavigate} from 'react-router-dom';
import {AuthError} from '../../auth/authTypes';
import {useAuth} from '../../auth/AuthProvider';
import {Alert, Checkbox, PasswordField, PrimaryButton, TextField, textLinkCls} from './authUi';
import {emailPattern, safeRedirect} from '../../auth/validation';

export default function LoginForm() {
  const {api, setUser} = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as {from?: string} | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{email?: string; password?: string}>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const next: typeof errors = {};
    if (!emailPattern.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    setFormError('');
    if (next.email) { emailRef.current?.focus(); return; }
    if (next.password) { passwordRef.current?.focus(); return; }

    setBusy(true);
    try {
      const result = await api.signIn({email: email.trim(), password, remember});
      if (result.status === 'ok') { setUser(result.user); navigate(safeRedirect(from), {replace: true}); }
      else if (result.status === 'two-factor') navigate('/login/2fa', {state: {challengeId: result.challengeId, email: email.trim(), from}});
      else navigate('/verify-email', {state: {email: result.email}});
    } catch (error) {
      setFormError(error instanceof AuthError ? error.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return <form onSubmit={submit} noValidate className="grid gap-5">
    {formError && <Alert key={formError} focus>{formError}</Alert>}
    <TextField ref={emailRef} id="login-email" name="email" type="email" label="Email address" autoComplete="username" placeholder="you@example.com"
      value={email} onChange={e => setEmail(e.target.value)} error={errors.email}/>
    <PasswordField ref={passwordRef} id="login-password" name="password" label="Password" autoComplete="current-password" placeholder="Enter your password"
      value={password} onChange={e => setPassword(e.target.value)} error={errors.password}
      labelAction={<Link to="/forgot-password" className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">Forgot password?</Link>}/>
    <Checkbox id="login-remember" label="Keep me logged in on this device" checked={remember} onChange={e => setRemember(e.target.checked)}/>
    <PrimaryButton loading={busy}>{busy ? 'Logging in…' : 'Log in'}</PrimaryButton>
    <p className="text-center text-sm text-slate-600">New here? <Link to="/signup" className={textLinkCls}>Create an account</Link></p>
  </form>;
}