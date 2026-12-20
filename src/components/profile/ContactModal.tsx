import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Briefcase, Copy, ExternalLink, Globe} from 'lucide-react';
import {brand} from '../../brand';
import {owner} from './profileData';
import {Modal} from './ui';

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
    <ul className="grid gap-4 text-sm">
      <li className="flex gap-3"><Globe size={18} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true"/><span><span className="block text-xs text-slate-500">Website</span><a data-autofocus href={owner.website} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--brand-primary)] hover:underline">{owner.website.replace(/^https?:\/\//, '')}</a></span></li>
      <li className="flex gap-3"><Copy size={18} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true"/><span><span className="block text-xs text-slate-500">Profile</span><a href={url} className="break-all font-semibold text-[var(--brand-primary)] hover:underline">{url}</a> <button type="button" onClick={copy} className="ml-2 text-xs font-semibold text-[var(--brand-primary)] hover:underline" role="status">{copied ? 'Copied' : 'Copy'}</button></span></li>
      <li className="flex gap-3"><ExternalLink size={18} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true"/><span><span className="block text-xs text-slate-500">Social profiles</span><span className="mt-2 flex flex-wrap gap-2">{brand.socials.map(social => <a key={social.name} href={social.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-tint)]">{social.name}<span className="sr-only"> (opens in a new tab)</span></a>)}</span></span></li>
      <li className="flex gap-3"><Briefcase size={18} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true"/><span><span className="block text-xs text-slate-500">Work together</span><Link to="/contact" className="font-semibold text-[var(--brand-primary)] hover:underline">Send a message</Link> · <Link to="/book" className="font-semibold text-[var(--brand-primary)] hover:underline">Book a call</Link></span></li>
    </ul>
  </Modal>;
}
