//src\components\auth\AuthLayout.tsx

import {useEffect, useRef, type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {Check, FlaskConical} from 'lucide-react';
import {brand} from '../../brand';
import BrandLogo from '../BrandLogo';
import type {AuthMode} from '../../auth/authTypes';
import {authPageData} from './authPageData';
import {isMockAuth} from '../../auth/authApi';
import DevMailbox from './DevMailbox';
import {textLinkCls} from './authUi';

const benefits = [
  'Save projects, courses and insights to your dashboard',
  'Book sessions and keep your enquiries in one place',
  'React and comment on notes from the profile',
];

type Props = {mode: AuthMode; children: ReactNode; title?: string; description?: ReactNode; footer?: ReactNode};

export default function AuthLayout({mode, children, title, description, footer}: Props) {
  const data = authPageData[mode];
  const heading = useRef<HTMLHeadingElement>(null);

  // Each step is a new page: move focus to its heading so keyboard and screen-reader users start at the top.
  useEffect(() => { heading.current?.focus({preventScroll: true}); }, [mode]);

  return <section className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-8 sm:py-14">
    <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-[5fr_6fr]">

      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[var(--brand-navy)] p-10 text-white lg:flex">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[var(--brand-primary)]/40 blur-3xl"/>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-[var(--brand-accent)]/25 blur-3xl"/>
        <Link to="/" aria-label={`${brand.fullName} home`} className="relative w-fit"><BrandLogo variant="inverse"/></Link>
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[.16em] text-[var(--brand-accent)]">{brand.auth.eyebrow}</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight">Everything you save, in one place.</h2>
          <ul className="mt-6 grid gap-3.5 text-sm text-white/80">
            {benefits.map(text => <li key={text} className="flex items-start gap-3"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/15"><Check size={12} aria-hidden="true"/></span>{text}</li>)}
          </ul>
        </div>
        <p className="relative text-xs text-white/50">© {new Date().getFullYear()} {brand.fullName}</p>
      </aside>

      <div className="px-5 py-8 sm:px-10 sm:py-12">
        <div className="mx-auto w-full max-w-sm">
          <Link to="/" aria-label={`${brand.fullName} home`} className="mb-8 inline-block lg:hidden"><BrandLogo markOnly/></Link>

          {isMockAuth && <p className="mb-6 flex items-start gap-2.5 rounded-xl bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-800">
            <FlaskConical size={15} className="mt-0.5 shrink-0" aria-hidden="true"/>
            <span><strong>Demo mode.</strong> Accounts are stored in this browser only, and no real email is sent. Use the demo inbox to open links.</span>
          </p>}

          <h1 ref={heading} tabIndex={-1} className="font-display text-3xl font-bold tracking-tight text-slate-900 focus:outline-none">{title ?? data.title}</h1>
          <p className="mt-2 text-[15px] leading-6 text-slate-500">{description ?? data.description}</p>

          <div className="mt-7">{children}</div>
          {footer && <div className="mt-7 text-center text-sm text-slate-600">{footer}</div>}

          <div className="mt-8 border-t border-slate-100 pt-5 text-center text-xs leading-6 text-slate-500">
            <Link to="/dashboard" className={textLinkCls}>Continue without an account</Link>
            <span className="mx-2" aria-hidden="true">·</span>
            <Link to="/" className="hover:text-slate-800 hover:underline">Back to home</Link>
          </div>
        </div>
      </div>
    </div>
    <DevMailbox/>
  </section>;
}
