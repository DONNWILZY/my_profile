//src\profile\ui.tsx

import {useEffect, useId, useRef, type ReactNode} from 'react';

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/* ---------- time ---------- */

export function timeAgo(iso: string) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.round(minutes / 60)}h`;
  if (minutes < 43200) return `${Math.round(minutes / 1440)}d`;
  return new Date(iso).toLocaleDateString('en-NG', {day: 'numeric', month: 'short', year: 'numeric'});
}

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-NG', {day: 'numeric', month: 'short', year: 'numeric'});

/* ---------- blocks ---------- */

export function Card({children, className, id}: {children: ReactNode; className?: string; id?: string}) {
  return <section id={id} className={cx('scroll-mt-24 rounded-xl border border-slate-200 bg-white shadow-sm', className)}>{children}</section>;
}

export function SectionCard({title, action, id, children}: {title: string; action?: ReactNode; id?: string; children: ReactNode}) {
  return <Card id={id} className="p-5 sm:p-6">
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">{title}</h2>
      {action}
    </div>
    {children}
  </Card>;
}

const sizes = {sm: 'h-8 w-8 text-[11px]', md: 'h-11 w-11 text-sm', lg: 'h-28 w-28 text-3xl sm:h-36 sm:w-36 sm:text-4xl'};

export function Avatar({name, src, size = 'md', className}: {name: string; src?: string; size?: keyof typeof sizes; className?: string}) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || '?';
  return src
    ? <img src={src} alt="" className={cx('shrink-0 rounded-full object-cover', sizes[size], className)} {...(size === 'lg' ? {fetchPriority: 'high' as const} : {loading: 'lazy' as const})}/>
    : <span aria-hidden="true" className={cx('grid shrink-0 place-items-center rounded-full bg-[var(--brand-tint)] font-bold text-[var(--brand-primary)]', sizes[size], className)}>{initials}</span>;
}

/**
 * Long text with a native <details> "see more". The hidden part stays searchable with Find in page
 * and stays available to screen readers, with no script involved.
 */
export function ReadMore({text, limit = 280, className}: {text: string; limit?: number; className?: string}) {
  if (text.length <= limit) return <p className={cx('whitespace-pre-wrap break-words', className)}>{text}</p>;
  const head = text.slice(0, limit);
  const candidates = [head.lastIndexOf('\n\n'), head.lastIndexOf('\n'), head.lastIndexOf('. ') + 1, head.lastIndexOf(' ')];
  const at = candidates.find(index => index > limit * 0.5) ?? limit;
  return <div className={className}>
    <p className="whitespace-pre-wrap break-words">{text.slice(0, at)}</p>
    <details className="group">
      <summary className="cursor-pointer list-none text-xs font-semibold text-slate-500 hover:text-[var(--brand-primary)] group-open:hidden">…see more</summary>
      <p className="whitespace-pre-wrap break-words">{text.slice(at)}</p>
    </details>
  </div>;
}

/* ---------- dialogs ---------- */

/** Native modal <dialog>: the browser handles focus containment, Esc, backdrop and focus return. Mark the first control with `data-autofocus`. */
export function Modal({open, onClose, title, children}: {open: boolean; onClose: () => void; title: string; children: ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return <dialog ref={ref} aria-labelledby={titleId} onClose={onClose} {...({closedby: 'any'} as object)}
    className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-slate-900/50 [&:modal]:overscroll-contain">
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
      <button type="button" onClick={() => {onConfirm(); onClose();}} className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700">{confirmLabel}</button>
      <button type="button" data-autofocus onClick={onClose} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Cancel</button>
    </div>
  </Modal>;
}
