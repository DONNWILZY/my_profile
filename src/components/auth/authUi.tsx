//src\components\auth\authUi.tsx

import {forwardRef, useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode} from 'react';
import {AlertCircle, CheckCircle2, Eye, EyeOff, Info, Loader2} from 'lucide-react';
import {passwordRules, passwordStrength, strengthLabels} from '../../auth/validation';

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/* ---------- fields ---------- */

const inputBase = 'block w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-4 disabled:bg-slate-50 disabled:text-slate-400';
const inputOk = 'border-slate-200 focus:border-[var(--brand-primary)] focus:ring-[var(--brand-primary)]/15';
const inputBad = 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15';

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string; label: string; error?: ReactNode; hint?: ReactNode; labelAction?: ReactNode;
};

export const TextField = forwardRef<HTMLInputElement, FieldProps>(function TextField({id, label, error, hint, labelAction, className, ...props}, ref) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return <div>
    <div className="mb-1.5 flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>
      {labelAction}
    </div>
    <input ref={ref} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={cx(inputBase, error ? inputBad : inputOk, className)} {...props}/>
    {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    {error && <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
  </div>;
});

export const PasswordField = forwardRef<HTMLInputElement, Omit<FieldProps, 'type'>>(function PasswordField({id, className, ...props}, ref) {
  const [visible, setVisible] = useState(false);
  return <div className="relative">
    <TextField ref={ref} id={id} type={visible ? 'text' : 'password'} className={cx('pr-12', className)} {...props}/>
    <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible(v => !v)}
      className="absolute right-2 top-[30px] grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
      {visible ? <EyeOff size={18} aria-hidden="true"/> : <Eye size={18} aria-hidden="true"/>}
    </button>
  </div>;
});

export function Checkbox({id, label, error, ...props}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> & {id: string; label: ReactNode; error?: ReactNode}) {
  return <div>
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm text-slate-600">
      <input id={id} type="checkbox" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[var(--brand-primary)]" {...props}/>
      <span>{label}</span>
    </label>
    {error && <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
  </div>;
}

/** One field for a 6-digit code: works with paste and with iOS and Android one-time-code autofill. */
export const CodeField = forwardRef<HTMLInputElement, Omit<FieldProps, 'type' | 'onChange' | 'value'> & {value: string; onValue: (digits: string) => void}>(
  function CodeField({value, onValue, ...props}, ref) {
    return <TextField ref={ref} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={7} placeholder="000000" spellCheck={false}
      className="text-center text-3xl font-semibold tracking-[.4em] tabular-nums placeholder:text-slate-300" value={value}
      onChange={event => onValue(event.target.value.replace(/\D/g, '').slice(0, 6))} {...props}/>;
  });

/* ---------- strength meter ---------- */

export function PasswordStrength({password}: {password: string}) {
  if (!password) return null;
  const level = passwordStrength(password);
  const colors = ['bg-rose-500', 'bg-rose-500', 'bg-amber-500', 'bg-emerald-500', 'bg-emerald-600'];
  return <div className="mt-3" aria-live="polite">
    <div className="flex items-center gap-3">
      <div className="grid flex-1 grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map(bar => <span key={bar} className={cx('h-1.5 rounded-full transition-colors', level >= bar ? colors[level] : 'bg-slate-200')}/>)}
      </div>
      <p className="w-16 text-right text-xs font-semibold text-slate-600">{strengthLabels[level]}</p>
    </div>
    <ul className="mt-3 grid gap-1.5 text-xs sm:grid-cols-2">
      {passwordRules.map(rule => {
        const ok = rule.test(password);
        return <li key={rule.id} className={cx('flex items-center gap-2', ok ? 'text-emerald-700' : 'text-slate-500')}>
          <CheckCircle2 size={14} aria-hidden="true" className={ok ? 'text-emerald-600' : 'text-slate-300'}/>{rule.label}<span className="sr-only">{ok ? ' (done)' : ' (not yet)'}</span>
        </li>;
      })}
    </ul>
  </div>;
}

/* ---------- buttons & alerts ---------- */

export function PrimaryButton({loading, children, className, disabled, ...props}: ButtonHTMLAttributes<HTMLButtonElement> & {loading?: boolean}) {
  return <button type="submit" disabled={disabled || loading} aria-busy={loading || undefined}
    className={cx('flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-primary-hover)] active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-60', className)} {...props}>
    {loading && <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true"/>}{children}
  </button>;
}

export const secondaryButtonCls = 'flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-60';
export const textLinkCls = 'font-semibold text-[var(--brand-primary)] hover:underline';

const alertTones = {
  error: {cls: 'border-rose-200 bg-rose-50 text-rose-800', icon: AlertCircle},
  info: {cls: 'border-blue-200 bg-blue-50 text-blue-800', icon: Info},
  success: {cls: 'border-emerald-200 bg-emerald-50 text-emerald-800', icon: CheckCircle2},
};

/** Give it a changing `key` and `focus` so screen readers announce each new error and keyboard focus moves to it. */
export function Alert({tone = 'error', focus = false, children}: {tone?: keyof typeof alertTones; focus?: boolean; children: ReactNode}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (focus) ref.current?.focus(); }, [focus]);
  const {cls, icon: Icon} = alertTones[tone];
  return <div ref={ref} tabIndex={-1} role={tone === 'error' ? 'alert' : 'status'} className={cx('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm focus:outline-none', cls)}>
    <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true"/><div className="min-w-0">{children}</div>
  </div>;
}

/* ---------- misc ---------- */

/** Counts down in seconds, e.g. before a "resend email" button is allowed again. */
export function useCooldown(seconds = 60) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const timer = window.setTimeout(() => setLeft(value => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [left]);
  return [left, () => setLeft(seconds)] as const;
}

export function StatusIcon({children, tone = 'blue'}: {children: ReactNode; tone?: 'blue' | 'green' | 'amber'}) {
  const tones = {blue: 'bg-[var(--brand-tint)] text-[var(--brand-primary)]', green: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600'};
  return <span aria-hidden="true" className={cx('mb-5 grid h-14 w-14 place-items-center rounded-2xl', tones[tone])}>{children}</span>;
}