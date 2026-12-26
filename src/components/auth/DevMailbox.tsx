//src\components\auth\DevMailbox.tsx

import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {Mail as MailIcon, X} from 'lucide-react';
import {isMockAuth, mockTools, type Mail} from '../../auth/authApi';

/**
 * Demo only: the demo backend can't send real email, so its "sent" messages and the current
 * authenticator codes appear here. Renders nothing when a real backend is connected.
 */
export default function DevMailbox() {
  const [open, setOpen] = useState(false);
  const [mail, setMail] = useState<Mail[]>([]);
  const [codes, setCodes] = useState<{email: string; code: string; left: number}[]>([]);

  useEffect(() => {
    if (!isMockAuth) return;
    const refresh = () => setMail(mockTools.readMail());
    refresh();
    return mockTools.subscribe(refresh);
  }, []);

  useEffect(() => {
    if (!isMockAuth || !open) return;
    let alive = true;
    const tick = () => mockTools.activeCodes().then(list => { if (alive) setCodes(list); });
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [open]);

  if (!isMockAuth) return null;

  return <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3">
    {open && <section aria-label="Demo inbox" className="max-h-[70vh] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900">Demo inbox</h2>
        <div className="flex items-center gap-2">
          {mail.length > 0 && <button type="button" onClick={mockTools.clearMail} className="text-xs font-semibold text-slate-500 hover:text-slate-900">Clear</button>}
          <button type="button" aria-label="Close demo inbox" onClick={() => setOpen(false)} className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"><X size={16}/></button>
        </div>
      </div>
      <p className="mb-3 text-xs leading-5 text-slate-500">No real email is sent in demo mode. Messages and codes show up here instead.</p>

      {codes.length > 0 && <div className="mb-4 rounded-xl bg-slate-50 p-3">
        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Authenticator codes</p>
        <ul className="mt-2 grid gap-2">{codes.map(item => <li key={item.email} className="flex items-center justify-between gap-3">
          <span className="min-w-0 truncate text-xs text-slate-600">{item.email}</span>
          <span className="font-mono text-base font-bold tracking-widest text-slate-900">{item.code}<span className="ml-2 text-[10px] font-normal tracking-normal text-slate-400">{item.left}s</span></span>
        </li>)}</ul>
      </div>}

      {mail.length === 0
        ? <p className="py-6 text-center text-xs text-slate-400">No messages yet.</p>
        : <ul className="grid gap-3">{mail.map(item => <li key={item.id} className="rounded-xl border border-slate-200 p-3">
          <p className="text-xs text-slate-400">To {item.to}</p>
          <p className="mt-0.5 font-semibold text-slate-900">{item.subject}</p>
          <p className="mt-1 text-xs leading-5 text-slate-600">{item.text}</p>
          {item.link && <Link to={item.link.path} onClick={() => setOpen(false)} className="mt-2 inline-block rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-semibold text-white">{item.link.label}</Link>}
        </li>)}</ul>}
    </section>}
    <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-slate-800">
      <MailIcon size={15} aria-hidden="true"/>Demo inbox{mail.length > 0 && <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-900">{mail.length}</span>}
    </button>
  </div>;
}