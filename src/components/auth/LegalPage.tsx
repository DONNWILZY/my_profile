import {Link} from 'react-router-dom';

export default function LegalPage({kind}: {kind: 'terms' | 'privacy'}) {
  const terms = kind === 'terms';
  return <section className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
    <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--brand-primary)]">Account information</p>
    <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">{terms ? 'Terms of use' : 'Privacy policy'}</h1>
    <div className="mt-6 grid gap-4 text-sm leading-7 text-slate-600">
      {terms
        ? <><p>Use your account responsibly and provide accurate information. You are responsible for keeping your password secure and for activity performed with your account.</p><p>Demo accounts are browser-only and may be reset without notice. A production backend must add server-side authorization and account safeguards before real users are accepted.</p></>
        : <><p>This site stores demo account information in your browser only. It does not send account details to a remote server when authentication is in demo mode.</p><p>When a custom authentication API is configured, its server-side privacy and retention practices apply. Do not enter sensitive information until the production backend is reviewed.</p></>}
    </div>
    <Link to="/signup" className="mt-8 inline-block font-semibold text-[var(--brand-primary)] hover:underline">Back to sign up</Link>
  </section>;
}
