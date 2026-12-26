//src\components\auth\SignupForm.tsx

import {useRef, useState, type FormEvent, type ReactNode} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {AuthError} from '../../auth/authTypes';
import {useAuth} from '../../auth/AuthProvider';
import {Alert, Checkbox, PasswordField, PasswordStrength, PrimaryButton, TextField, textLinkCls} from './authUi';
import {emailPattern, passwordError} from '../../auth/validation';

type Errors = {name?: string; email?: ReactNode; password?: string; terms?: string};

export default function SignupForm() {
  const {api} = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const refs = {name: useRef<HTMLInputElement>(null), email: useRef<HTMLInputElement>(null), password: useRef<HTMLInputElement>(null), terms: useRef<HTMLInputElement>(null)};

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const next: Errors = {};
    if (name.trim().length < 2) next.name = 'Enter your full name.';
    if (!emailPattern.test(email.trim())) next.email = 'Enter a valid email address.';
    const weak = passwordError(password);
    if (weak) next.password = weak;
    if (!terms) next.terms = 'Please accept the terms to continue.';
    setErrors(next);
    setFormError('');
    const first = (['name', 'email', 'password', 'terms'] as const).find(key => next[key]);
    if (first) { refs[first].current?.focus(); return; }

    setBusy(true);
    try {
      const result = await api.signUp({name: name.trim(), email: email.trim(), password});
      navigate('/verify-email', {state: {email: result.email}});
    } catch (error) {
      if (error instanceof AuthError && error.code === 'email-taken') {
        setErrors({email: <>An account with this email already exists. <Link to="/login" className="underline">Log in instead</Link>.</>});
        refs.email.current?.focus();
      } else if (error instanceof AuthError && error.code === 'weak-password') {
        setErrors({password: error.message});
        refs.password.current?.focus();
      } else setFormError(error instanceof AuthError ? error.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return <form onSubmit={submit} noValidate className="grid gap-5">
    {formError && <Alert key={formError} focus>{formError}</Alert>}
    <TextField ref={refs.name} id="signup-name" name="name" label="Full name" autoComplete="name" placeholder="Your full name" value={name} onChange={e => setName(e.target.value)} error={errors.name}/>
    <TextField ref={refs.email} id="signup-email" name="email" type="email" label="Email address" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} error={errors.email}/>
    <div>
      <PasswordField ref={refs.password} id="signup-password" name="password" label="Password" autoComplete="new-password" placeholder="At least 8 characters"
        value={password} onChange={e => setPassword(e.target.value)} error={errors.password}/>
      <PasswordStrength password={password}/>
    </div>
    <Checkbox ref-id="terms" id="signup-terms" checked={terms} onChange={e => setTerms(e.target.checked)} error={errors.terms}
      label={<>I agree to the <Link to="/terms" className={textLinkCls}>Terms</Link> and <Link to="/privacy" className={textLinkCls}>Privacy Policy</Link>.</>}/>
    <PrimaryButton loading={busy}>{busy ? 'Creating account…' : 'Create account'}</PrimaryButton>
    <p className="text-center text-sm text-slate-600">Already have an account? <Link to="/login" className={textLinkCls}>Log in</Link></p>
  </form>;
}