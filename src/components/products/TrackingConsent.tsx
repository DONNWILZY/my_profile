//src\components\TrackingConsent.tsx

import {useEffect, useState} from 'react';
import {useLocation} from 'react-router-dom';
import {getTrackingConsent, setTrackingConsent, trackPageView, trackingConsentRequired} from './analytics';

/** Mount once inside <BrowserRouter>. Sends a page view to Google and Meta on every route change. */
export function RouteTracker() {
  const {pathname, search} = useLocation();
  useEffect(() => { trackPageView(pathname + search); }, [pathname, search]);
  return null;
}

/** Only renders when VITE_TRACKING_REQUIRES_CONSENT=true and the visitor has not chosen yet. */
export function ConsentBanner() {
  const [choice, setChoice] = useState(getTrackingConsent);
  if (!trackingConsentRequired || choice !== 'unset') return null;

  const decide = (granted: boolean) => {
    setTrackingConsent(granted);
    setChoice(granted ? 'granted' : 'denied');
  };

  return <div role="region" aria-label="Cookie and tracking preferences"
    className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-2xl bg-[var(--brand-navy)] p-5 text-white shadow-soft">
    <p className="text-sm leading-6">
      We use Google and Meta tools to measure visits and purchases and to show relevant ads. You can accept or decline.
    </p>
    <div className="mt-4 flex gap-3">
      <button type="button" onClick={() => decide(true)} className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-[var(--brand-navy)]">Accept</button>
      <button type="button" onClick={() => decide(false)} className="rounded-full border border-white/30 px-5 py-2 text-xs font-semibold">Decline</button>
    </div>
  </div>;
}
