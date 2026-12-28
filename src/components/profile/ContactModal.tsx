import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Briefcase, Copy, Globe} from 'lucide-react';
import {brand} from '../../brand';
import {owner} from './profileData';
import {Modal} from './ui';

function socialMark(name: string) {
  const marks: Record<string, string> = {LinkedIn: 'in', WhatsApp: 'WA', Instagram: 'IG', Pinterest: 'P', TikTok: 'TT', Medium: 'M'};
  return marks[name] ?? name.slice(0, 2).toUpperCase();
}

export default function ContactModal({open, onClose}: {open: boolean; onClose: () => void}) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/profile`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be unavailable in non-secure contexts.
    }
  };

  return <Modal open={open} onClose={onClose} title={owner.name}>
    <div className="grid gap-5">
      <div className="grid gap-2 sm:grid-cols-2">
        <a data-autofocus href={owner.website} target="_blank" rel="noopener noreferrer" className="group flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-tint)]">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[var(--brand-navy)] text-white"><Globe size={17} aria-hidden="true"/></span>
          <span className="min-w-0"><span className="block text-[11px] font-medium uppercase tracking-wide text-slate-400">Website</span><span className="block truncate text-sm font-semibold text-slate-800 group-hover:text-[var(--brand-primary)]">{owner.website.replace(/^https?:\/\//, '')}</span></span>
        </a>
        <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[var(--brand-tint)] text-[var(--brand-primary)]"><Copy size={17} aria-hidden="true"/></span>
          <span className="min-w-0"><span className="block text-[11px] font-medium uppercase tracking-wide text-slate-400">Profile link</span><span className="flex min-w-0 items-center gap-2"><a href={url} className="truncate text-sm font-semibold text-slate-800 hover:text-[var(--brand-primary)]">{url.replace(/^https?:\/\//, '')}</a><button type="button" onClick={copy} className="shrink-0 text-xs font-semibold text-[var(--brand-primary)] hover:underline" role="status">{copied ? 'Copied' : 'Copy'}</button></span></span>
        </div>
      </div>

      <section aria-labelledby="social-profiles-title">
        <div className="mb-2.5 flex items-end justify-between gap-3"><div><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Stay connected</p><h2 id="social-profiles-title" className="mt-1 text-base font-bold text-slate-900">Find me online</h2></div><span className="text-xs text-slate-400">${brand.socials.length} profiles</span></div>
        <div className="grid grid-cols-2 gap-2.5">
          {brand.socials.map(social => <a key={social.name} href={social.url} target="_blank" rel="noopener noreferrer" className="group flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-tint)]">
            <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-[11px] font-bold text-[var(--brand-primary)] shadow-sm">{socialMark(social.name)}</span>
            <span className="min-w-0"><strong className="block truncate text-xs font-semibold text-slate-800 group-hover:text-[var(--brand-primary)]">{social.name}</strong><span className="block text-[11px] text-slate-400">Open profile</span></span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>)}
        </div>
      </section>

      <div className="flex items-start gap-3 rounded-xl bg-[var(--brand-navy)] p-4 text-white">
        <Briefcase size={18} className="mt-0.5 shrink-0 text-[var(--brand-accent)]" aria-hidden="true"/>
        <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">Work together</p><p className="mt-1 text-sm text-white/85">Have a project, course, or speaking idea?</p><div className="mt-3 flex flex-wrap gap-2"><Link to="/contact" className="rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-[var(--brand-navy)] hover:bg-[var(--brand-tint)]">Send a message</Link><Link to="/book" className="rounded-full border border-white/30 px-3.5 py-2 text-xs font-semibold text-white hover:border-white hover:bg-white/10">Book a call</Link></div></div>
      </div>
    </div>
  </Modal>;
}
