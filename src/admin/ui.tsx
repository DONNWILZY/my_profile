//src\admin\ui.tsx

import {useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode} from 'react';
import {Search, TrendingDown, TrendingUp, type LucideIcon} from 'lucide-react';
import type {BookingStatus, LeadStatus, OrderStatus, ProductStatus} from './adminData';

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/* ---------- formatting ---------- */

export function compactNaira(amount: number) {
  if (amount >= 1_000_000) return `₦${(amount / 1_000_000).toFixed(amount >= 10_000_000 ? 0 : 1)}M`;
  if (amount >= 1_000) return `₦${Math.round(amount / 1_000)}k`;
  return `₦${Math.round(amount)}`;
}

export const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-NG', {day: 'numeric', month: 'short', year: 'numeric'});
export const shortDateTime = (iso: string) => new Date(iso).toLocaleString('en-NG', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});

export function timeAgo(iso: string) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 60) return `${minutes || 1}m ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
  return `${Math.round(minutes / 1440)}d ago`;
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const escape = (cell: string | number) => `"${String(cell).replace(/"/g, '""')}"`;
  const blob = new Blob([rows.map(row => row.map(escape).join(',')).join('\n')], {type: 'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), {href: url, download: filename});
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/* ---------- tones ---------- */

export type Tone = 'neutral' | 'blue' | 'green' | 'amber' | 'red' | 'violet';

const tones: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-600',
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-rose-50 text-rose-700',
  violet: 'bg-violet-50 text-violet-700',
};

export const orderTone: Record<OrderStatus, Tone> = {pending: 'amber', paid: 'blue', processing: 'violet', shipped: 'blue', delivered: 'green', cancelled: 'neutral', refunded: 'red'};
export const leadTone: Record<LeadStatus, Tone> = {new: 'blue', contacted: 'amber', quoted: 'violet', won: 'green', lost: 'neutral'};
export const bookingTone: Record<BookingStatus, Tone> = {requested: 'amber', confirmed: 'blue', completed: 'green', cancelled: 'neutral'};
export const productTone: Record<ProductStatus, Tone> = {published: 'green', draft: 'amber', archived: 'neutral'};

export function Badge({tone = 'neutral', children}: {tone?: Tone; children: ReactNode}) {
  return <span className={cx('inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize leading-none', tones[tone])}>{children}</span>;
}

/* ---------- buttons & fields ---------- */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function buttonCls(variant: Variant = 'secondary', size: 'sm' | 'md' = 'md') {
  const variants: Record<Variant, string> = {
    primary: 'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)]',
    secondary: 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
    ghost: 'text-slate-600 hover:bg-slate-100',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
  };
  return cx(
    'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-50',
    size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm',
    variants[variant],
  );
}

export function Button({variant, size, className, ...props}: ButtonHTMLAttributes<HTMLButtonElement> & {variant?: Variant; size?: 'sm' | 'md'}) {
  return <button type="button" className={cx(buttonCls(variant, size), className)} {...props}/>;
}

export const inputCls = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20';

export function Field({label, htmlFor, hint, children}: {label: string; htmlFor: string; hint?: string; children: ReactNode}) {
  return <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium text-slate-600">{label}</label>
    {children}
    {hint && <p className="mt-1.5 text-[11px] text-slate-400">{hint}</p>}
  </div>;
}

export function SearchInput({value, onChange, placeholder, label}: {value: string; onChange: (value: string) => void; placeholder: string; label: string}) {
  return <label className="relative block w-full sm:w-64">
    <span className="sr-only">{label}</span>
    <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
    <input type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={cx(inputCls, 'pl-9')}/>
  </label>;
}

export function Switch({checked, onChange, label}: {checked: boolean; onChange: (next: boolean) => void; label: string}) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
    className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-[var(--brand-primary)]' : 'bg-slate-300')}>
    <span className={cx('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition', checked && 'translate-x-5')}/>
  </button>;
}

export function Pills<T extends string>({value, options, onChange, label}: {value: T; options: {value: T; label: string; count?: number}[]; onChange: (value: T) => void; label: string}) {
  return <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
    {options.map(option => <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}
      className={cx('rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize transition',
        value === option.value ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50')}>
      {option.label}{option.count !== undefined && <span className={cx('ml-1.5', value === option.value ? 'text-white/70' : 'text-slate-400')}>{option.count}</span>}
    </button>)}
  </div>;
}

/* ---------- layout blocks ---------- */

export function PageHeader({title, description, actions}: {title: string; description?: string; actions?: ReactNode}) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
      {description && <p className="mt-1.5 max-w-2xl text-sm text-slate-500">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>;
}

export function Card({title, description, action, children, className, flush = false}: {title?: string; description?: string; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean}) {
  return <section className={cx('rounded-2xl border border-slate-200 bg-white shadow-sm', className)}>
    {(title || action) && <div className="flex items-start justify-between gap-4 px-5 pb-0 pt-5">
      <div>{title && <h2 className="text-sm font-semibold text-slate-900">{title}</h2>}{description && <p className="mt-1 text-xs text-slate-500">{description}</p>}</div>
      {action}
    </div>}
    <div className={flush ? 'mt-4' : 'p-5'}>{children}</div>
  </section>;
}

export function StatCard({label, value, hint, icon: Icon, delta, data}: {label: string; value: string; hint?: string; icon: LucideIcon; delta?: number | null; data?: number[]}) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--brand-tint)] text-[var(--brand-primary)]"><Icon size={18} aria-hidden="true"/></span>
    </div>
    <div className="mt-3 flex items-end justify-between gap-3">
      <p className="font-display text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      {data && <Sparkline data={data}/>}
    </div>
    <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
      {delta !== undefined && delta !== null && <span className={cx('inline-flex items-center gap-1 font-semibold', delta >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
        {delta >= 0 ? <TrendingUp size={13} aria-hidden="true"/> : <TrendingDown size={13} aria-hidden="true"/>}{Math.abs(delta).toFixed(0)}%
      </span>}
      {hint}
    </p>
  </div>;
}

export function EmptyState({title, children}: {title: string; children?: ReactNode}) {
  return <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
    <h2 className="text-base font-semibold text-slate-900">{title}</h2>
    {children && <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{children}</p>}
  </div>;
}

/* ---------- table ---------- */

/** Scrollable, keyboard-focusable table region with a screen-reader caption. */
export function TableWrap({label, minWidth = 'min-w-[760px]', children}: {label: string; minWidth?: string; children: ReactNode}) {
  const id = useId();
  return <div role="region" tabIndex={0} aria-labelledby={id}
    className="max-h-[70vh] overflow-auto rounded-2xl border border-slate-200 bg-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]">
    <table className={cx('w-full border-separate border-spacing-0 text-sm', minWidth)}>
      <caption id={id} className="sr-only">{label}</caption>
      {children}
    </table>
  </div>;
}

export function Th({children, className}: {children?: ReactNode; className?: string}) {
  return <th scope="col" className={cx('sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500', className)}>{children}</th>;
}

export function Td({children, className, colSpan}: {children?: ReactNode; className?: string; colSpan?: number}) {
  return <td colSpan={colSpan} className={cx('border-b border-slate-100 px-4 py-3 align-middle text-slate-700', className)}>{children}</td>;
}

/* ---------- charts ---------- */

export function Sparkline({data, className = 'h-10 w-24 text-[var(--brand-primary)]'}: {data: number[]; className?: string}) {
  if (data.length < 2) return null;
  const max = Math.max(...data), min = Math.min(...data), span = max - min || 1;
  const points = data.map((v, i) => `${(i / (data.length - 1)) * 100},${28 - ((v - min) / span) * 24}`).join(' ');
  return <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={className} aria-hidden="true">
    <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
  </svg>;
}

export function BarChart({data, format, label}: {data: {label: string; title: string; value: number}[]; format: (n: number) => string; label: string}) {
  const max = Math.max(1, ...data.map(d => d.value));
  return <>
    <div role="img" aria-label={label} className="flex h-56 items-end gap-1.5 pt-8 sm:gap-2">
      {data.map(d => <div key={d.title} className="group relative flex h-full flex-1 flex-col justify-end">
        <div className="rounded-t-md bg-[var(--brand-primary)]/75 transition group-hover:bg-[var(--brand-primary)]" style={{height: `${Math.max(2, (d.value / max) * 85)}%`}}/>
        <span className="pointer-events-none absolute -top-1 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white group-hover:block">{d.title}: {format(d.value)}</span>
        <span className="mt-2 text-center text-[10px] text-slate-400">{d.label}</span>
      </div>)}
    </div>
    <ul className="sr-only">{data.map(d => <li key={d.title}>{d.title}: {format(d.value)}</li>)}</ul>
  </>;
}

export function MeterRow({label, detail, share}: {label: string; detail: string; share: number}) {
  return <div>
    <div className="flex items-center justify-between gap-3 text-xs"><span className="font-medium text-slate-700">{label}</span><span className="text-slate-500">{detail}</span></div>
    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100" role="presentation">
      <div className="h-full rounded-full bg-[var(--brand-primary)]" style={{width: `${Math.max(2, Math.min(100, share))}%`}}/>
    </div>
  </div>;
}

/* ---------- dialogs ---------- */

/**
 * Native modal <dialog>: the browser handles focus containment, Esc, the backdrop and focus return.
 * Add `data-autofocus` to the first field (or the safe button in destructive confirmations).
 */
export function Modal({open, onClose, title, children, wide = false}: {open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // React's autoFocus doesn't set the native attribute dialogs use, so focus the marked control here.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return <dialog
    ref={ref}
    aria-labelledby={titleId}
    onClose={onClose}
    {...({closedby: 'any'} as object)}
    className={cx(
      'm-auto max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl bg-white p-0 text-slate-900 shadow-2xl [&:modal]:overscroll-contain',
      'backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-slate-900/50',
      wide ? 'max-w-3xl' : 'max-w-lg',
    )}
  >
    {open && <div className="p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <h1 id={titleId} className="font-display text-xl font-bold tracking-tight">{title}</h1>
        <form method="dialog"><button aria-label="Close dialog" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">✕</button></form>
      </div>
      {children}
    </div>}
  </dialog>;
}

export function ConfirmModal({open, title, children, confirmLabel, onConfirm, onClose}: {open: boolean; title: string; children: ReactNode; confirmLabel: string; onConfirm: () => void; onClose: () => void}) {
  return <Modal open={open} onClose={onClose} title={title}>
    <div className="text-sm leading-6 text-slate-600">{children}</div>
    <div className="mt-6 flex justify-end gap-2">
      <Button variant="danger" onClick={() => {onConfirm(); onClose();}}>{confirmLabel}</Button>
      <Button data-autofocus onClick={onClose}>Cancel</Button>
    </div>
  </Modal>;
}
