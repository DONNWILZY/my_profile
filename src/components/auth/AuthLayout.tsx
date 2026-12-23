//src\components\auth\AuthLayout.tsx

import type {ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {LockKeyhole} from 'lucide-react';
import {brand} from '../../brand';
import BrandLogo from '../BrandLogo';
import type {AuthMode} from './authTypes';
import {authPageData} from './authPageData';

export default function AuthLayout({mode, children}: {mode: AuthMode; children: ReactNode}) {
  const data = authPageData[mode];

  return <section className="auth-page">
    <div className="auth-card">
      <Link to="/" className="auth-mark" aria-label={`${brand.fullName} home`}><BrandLogo markOnly/></Link>
      <span className="auth-eyebrow">{brand.auth.eyebrow}</span>
      <h1>{data.title}</h1>
      <p className="auth-description">{data.description}</p>
      <div className="auth-notice" role="note"><LockKeyhole size={18}/><p>{data.notice}</p></div>
      {children}
      <p className="auth-switch">{data.switchPrompt} <Link to={`/${data.switchTo}`}>{data.switchLabel}</Link></p>
    </div>
    <Link className="btn-primary mt-6" to="/dashboard">Open my personal dashboard</Link>
    <p className="mt-3 max-w-sm text-center text-xs leading-6 text-muted">Save course plans, notes, and booking ideas on this device while account access is being prepared.</p>
    <Link className="auth-back" to="/">Back to home</Link>
  </section>;
}
