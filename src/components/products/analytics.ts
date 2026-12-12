//src\analytics.ts

/**
 * Conversion tracking for the Google tag (GA4 + optional Google Ads) and the Meta (Facebook) Pixel.
 *
 * Configure with env vars (all optional; anything missing is simply skipped):
 *   VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
 *   VITE_GOOGLE_ADS_ID=AW-XXXXXXXXXX
 *   VITE_GOOGLE_ADS_PURCHASE_LABEL=xxxxxxxxxxxx
 *   VITE_GOOGLE_ADS_LEAD_LABEL=xxxxxxxxxxxx
 *   VITE_META_PIXEL_ID=1234567890
 *   VITE_TRACKING_REQUIRES_CONSENT=true   (load nothing until the visitor accepts)
 *
 * In development every event is also printed to the console as "[tracking]".
 */

import {CURRENCY, type TrackItem} from './shopTypes';
export {CURRENCY};
export type {TrackItem};

const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined;
const ADS_ID = import.meta.env.VITE_GOOGLE_ADS_ID as string | undefined;
const ADS_PURCHASE_LABEL = import.meta.env.VITE_GOOGLE_ADS_PURCHASE_LABEL as string | undefined;
const ADS_LEAD_LABEL = import.meta.env.VITE_GOOGLE_ADS_LEAD_LABEL as string | undefined;
const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID as string | undefined;

export const trackingConsentRequired = import.meta.env.VITE_TRACKING_REQUIRES_CONSENT === 'true';

type Params = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

const CONSENT_KEY = 'tracking-consent';
const PURCHASES_KEY = 'tracked-purchases';
let started = false;

const store = {
  get(key: string) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch { /* storage blocked */ }
  },
};

/* ---------- consent ---------- */

export function getTrackingConsent(): 'granted' | 'denied' | 'unset' {
  const value = store.get(CONSENT_KEY);
  return value === 'granted' || value === 'denied' ? value : 'unset';
}

const allowed = () => !trackingConsentRequired || getTrackingConsent() === 'granted';

export function setTrackingConsent(granted: boolean) {
  store.set(CONSENT_KEY, granted ? 'granted' : 'denied');
  if (granted) {
    initAnalytics();
    trackPageView();
    return;
  }
  if (GA_ID) (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true;
  window.fbq?.('consent', 'revoke');
}

/* ---------- loaders ---------- */

function gtag(..._args: unknown[]) {
  // gtag.js expects the Arguments object itself, not an array.
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer = window.dataLayer || []).push(arguments);
}

function loadGoogle(ids: string[]) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = gtag;
  gtag('js', new Date());
  ids.forEach(id => gtag('config', id, {send_page_view: false}));
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ids[0])}`;
  document.head.appendChild(script);
}

function loadMeta(id: string) {
  if (!window.fbq) {
    // Standard Meta Pixel bootstrap: queue calls until fbevents.js arrives.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stub: any = function () {
      // eslint-disable-next-line prefer-rest-params
      stub.callMethod ? stub.callMethod.apply(stub, arguments) : stub.queue.push(arguments);
    };
    window.fbq = stub;
    if (!window._fbq) window._fbq = stub;
    stub.push = stub;
    stub.loaded = true;
    stub.version = '2.0';
    stub.queue = [];
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }
  window.fbq?.('init', id);
}

export function initAnalytics() {
  if (started || typeof window === 'undefined' || !allowed()) return;
  const googleIds = [GA_ID, ADS_ID].filter((id): id is string => Boolean(id));
  if (!googleIds.length && !PIXEL_ID) return;
  started = true;
  if (googleIds.length) loadGoogle(googleIds);
  if (PIXEL_ID) loadMeta(PIXEL_ID);
}

/* ---------- dispatch ---------- */

type GoogleEvent = {name: string; params: Params};
type MetaEvent = {name: string; params?: Params; custom?: boolean; eventId?: string};

function send(google: GoogleEvent | null, meta: MetaEvent | null) {
  if (import.meta.env.DEV) console.debug('[tracking]', {google, meta});
  if (typeof window === 'undefined' || !allowed()) return;
  initAnalytics();
  if (google && window.gtag) window.gtag('event', google.name, google.params);
  if (meta && window.fbq) {
    const args: unknown[] = [meta.custom ? 'trackCustom' : 'track', meta.name, meta.params ?? {}];
    // eventID lets Meta de-duplicate this browser event against a server-side (Conversions API) copy.
    if (meta.eventId) args.push({eventID: meta.eventId});
    window.fbq(...args);
  }
}

function adsConversion(label: string | undefined, params: Params) {
  if (ADS_ID && label && allowed() && window.gtag) {
    window.gtag('event', 'conversion', {send_to: `${ADS_ID}/${label}`, ...params});
  }
}

/* ---------- item helpers ---------- */

const qty = (item: TrackItem) => item.quantity ?? 1;
const round = (n: number) => Math.round(n * 100) / 100;
const valueOf = (items: TrackItem[]) => round(items.reduce((sum, i) => sum + i.price * qty(i), 0));

const gaItems = (items: TrackItem[]) => items.map((i, index) => ({
  item_id: i.id,
  item_name: i.name,
  item_brand: i.brand,
  item_category: i.category,
  item_variant: i.variant,
  price: i.price,
  quantity: qty(i),
  index,
}));

const metaProducts = (items: TrackItem[]): Params => ({
  content_type: 'product',
  content_ids: items.map(i => i.id),
  contents: items.map(i => ({id: i.id, quantity: qty(i), item_price: i.price})),
  num_items: items.reduce((sum, i) => sum + qty(i), 0),
});

function ecommerce(gaName: string, metaName: string, items: TrackItem[]) {
  const value = valueOf(items);
  send(
    {name: gaName, params: {currency: CURRENCY, value, items: gaItems(items)}},
    {
      name: metaName,
      params: {
        ...metaProducts(items),
        content_name: items.map(i => i.name).join(', '),
        content_category: items[0]?.category,
        value,
        currency: CURRENCY,
      },
    },
  );
}

/* ---------- public events ---------- */

/** Call on every route change (see RouteTracker). */
export function trackPageView(path?: string) {
  send(
    {
      name: 'page_view',
      params: {
        page_path: path ?? window.location.pathname + window.location.search,
        page_location: window.location.href,
        page_title: document.title,
      },
    },
    {name: 'PageView'},
  );
}

/** GA4 view_item_list (Meta has no equivalent). */
export function trackViewItemList(listName: string, items: TrackItem[]) {
  send({name: 'view_item_list', params: {item_list_name: listName, items: gaItems(items)}}, null);
}

/** GA4 view_item + Meta ViewContent. */
export const trackViewItem = (item: TrackItem) => ecommerce('view_item', 'ViewContent', [item]);

/** GA4 add_to_cart + Meta AddToCart. */
export const trackAddToCart = (item: TrackItem) => ecommerce('add_to_cart', 'AddToCart', [item]);

/** GA4 begin_checkout + Meta InitiateCheckout. Pass every item in the cart. */
export const trackBeginCheckout = (items: TrackItem[]) => ecommerce('begin_checkout', 'InitiateCheckout', items);

/** Visitor clicked "Request a quote" (custom event, useful for audiences). */
export function trackQuoteIntent(item: TrackItem) {
  const value = valueOf([item]);
  send(
    {name: 'quote_click', params: {currency: CURRENCY, value, items: gaItems([item])}},
    {name: 'QuoteClick', custom: true, params: {content_ids: [item.id], content_name: item.name, value, currency: CURRENCY}},
  );
}

/**
 * GA4 generate_lead + Meta Lead (+ Google Ads lead conversion).
 * Call it after a quote/contact form has been submitted successfully, not on click.
 */
export function trackLead(lead: {type: string; value?: number; itemName?: string; eventId?: string}) {
  const money = lead.value ? {value: lead.value, currency: CURRENCY} : {};
  send(
    {name: 'generate_lead', params: {lead_type: lead.type, ...money}},
    {name: 'Lead', eventId: lead.eventId, params: {content_name: lead.itemName, content_category: lead.type, ...money}},
  );
  adsConversion(ADS_LEAD_LABEL, money);
}

/**
 * GA4 purchase + Meta Purchase (+ Google Ads purchase conversion).
 * Call once from the order-confirmation page, after payment is verified. Repeats for the same
 * transactionId (refresh, back button) are ignored. Returns false when it was skipped.
 */
export function trackPurchase(order: {transactionId: string; items: TrackItem[]; shipping?: number; tax?: number; coupon?: string}) {
  let done: string[] = [];
  try { done = JSON.parse(store.get(PURCHASES_KEY) ?? '[]'); } catch { /* ignore corrupt value */ }
  if (done.includes(order.transactionId)) return false;

  const value = valueOf(order.items);
  send(
    {
      name: 'purchase',
      params: {
        transaction_id: order.transactionId,
        currency: CURRENCY,
        value,
        shipping: order.shipping,
        tax: order.tax,
        coupon: order.coupon,
        items: gaItems(order.items),
      },
    },
    {name: 'Purchase', eventId: order.transactionId, params: {...metaProducts(order.items), value, currency: CURRENCY}},
  );
  adsConversion(ADS_PURCHASE_LABEL, {value, currency: CURRENCY, transaction_id: order.transactionId});

  if (allowed()) store.set(PURCHASES_KEY, JSON.stringify([...done, order.transactionId].slice(-50)));
  return true;
}
