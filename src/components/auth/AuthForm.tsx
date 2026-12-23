
//src\components\auth\AuthForm.tsx
import {useState} from 'react';
import type {AuthMode} from './authTypes';
import {authPageData} from './authPageData';

export default function AuthForm({mode}: {mode: AuthMode}) {
  const [visible, setVisible] = useState(false);
  const signup = mode === 'signup';
  const data = authPageData[mode];

  return <form onSubmit={event => event.preventDefault()} aria-label={signup ? 'Sign up preview' : 'Login preview'}>
    {signup && <div className="auth-field">
      <label htmlFor="account-name">Full name</label>
      <input id="account-name" name="name" autoComplete="name" placeholder="Your full name" required/>
    </div>}
    <div className="auth-field">
      <label htmlFor="account-email">Email address</label>
      <input id="account-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required/>
    </div>
    <div className="auth-field">
      <label htmlFor="account-password">Password</label>
      <input id="account-password" name="password" type={visible ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} minLength={8} placeholder={signup ? 'At least 8 characters' : 'Enter your password'} required/>
    </div>
    <label className="auth-show-password">
      <input type="checkbox" checked={visible} onChange={event => setVisible(event.target.checked)}/>
      Show password
    </label>
    <button className="auth-submit" disabled type="submit">{data.submitLabel} — coming soon</button>
    <p className="auth-privacy">This preview does not send or save your details.</p>
  </form>;
}
