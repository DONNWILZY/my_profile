//src\admin\pages\SettingsPage.tsx

import {useState, type FormEvent} from 'react';
import {Download} from 'lucide-react';
import {trackingConsentRequired} from '../../components/products/analytics';
import {useAdmin} from '../AdminProvider';
import {orderValue} from '../adminData';
import {Badge, Button, Card, ConfirmModal, Field, PageHeader, Switch, downloadCsv, inputCls} from '../ui';

const mask = (id: string) => (id.length > 6 ? `${id.slice(0, 2)}••••${id.slice(-4)}` : id);

const tracking = [
  {name: 'Google Analytics 4', id: import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined, note: 'Page views, product views, add to cart, checkout and purchases'},
  {name: 'Google Ads conversions', id: import.meta.env.VITE_GOOGLE_ADS_ID as string | undefined, note: 'Purchase and lead conversions for ad campaigns'},
  {name: 'Meta Pixel', id: import.meta.env.VITE_META_PIXEL_ID as string | undefined, note: 'ViewContent, AddToCart, InitiateCheckout, Purchase and Lead'},
];

export default function SettingsPage() {
  const {state, dispatch} = useAdmin();
  const {settings} = state;
  const [storeName, setStoreName] = useState(settings.storeName);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [threshold, setThreshold] = useState(String(settings.lowStockThreshold));
  const [orderAlerts, setOrderAlerts] = useState(settings.orderAlerts);
  const [leadAlerts, setLeadAlerts] = useState(settings.leadAlerts);
  const [message, setMessage] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  function save(event: FormEvent) {
    event.preventDefault();
    const limit = Number(threshold);
    if (!storeName.trim()) return setMessage('Add a store name.');
    if (!/^\S+@\S+\.\S+$/.test(supportEmail)) return setMessage('Enter a valid support email.');
    if (!Number.isInteger(limit) || limit < 0 || limit > 1000) return setMessage('Low-stock level must be a whole number from 0 to 1000.');
    dispatch({type: 'settings', settings: {storeName: storeName.trim(), supportEmail: supportEmail.trim(), lowStockThreshold: limit, orderAlerts, leadAlerts}});
    setMessage('Settings saved.');
  }

  return <>
    <PageHeader title="Settings" description="Store preferences, tracking status and your data."/>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <Card title="Store">
        <form onSubmit={save} className="grid gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Store name" htmlFor="s-name"><input id="s-name" className={inputCls} value={storeName} onChange={e => {setStoreName(e.target.value); setMessage('');}} maxLength={80}/></Field>
            <Field label="Support email" htmlFor="s-email"><input id="s-email" type="email" autoComplete="email" className={inputCls} value={supportEmail} onChange={e => {setSupportEmail(e.target.value); setMessage('');}}/></Field>
          </div>
          <Field label="Low-stock level" htmlFor="s-threshold" hint="Products at or below this number are flagged as low stock."><input id="s-threshold" inputMode="numeric" className={`${inputCls} sm:w-40`} value={threshold} onChange={e => {setThreshold(e.target.value); setMessage('');}}/></Field>
          <div className="grid gap-3 rounded-xl bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-4"><span><span className="block text-[13px] font-medium">New order alerts</span><span className="text-xs text-slate-500">Email when an order is placed</span></span><Switch checked={orderAlerts} onChange={v => {setOrderAlerts(v); setMessage('');}} label="New order alerts"/></div>
            <div className="flex items-center justify-between gap-4"><span><span className="block text-[13px] font-medium">New lead alerts</span><span className="text-xs text-slate-500">Email when a quote or enquiry arrives</span></span><Switch checked={leadAlerts} onChange={v => {setLeadAlerts(v); setMessage('');}} label="New lead alerts"/></div>
          </div>
          <div className="flex items-center gap-4"><Button type="submit" variant="primary">Save settings</Button><p role="status" className="text-xs font-medium text-[var(--brand-primary)]">{message}</p></div>
          <p className="text-[11px] leading-5 text-slate-400">Alerts need a backend to send email. For now these preferences are stored with the sample data.</p>
        </form>
      </Card>

      <Card title="Tracking" description="Set the IDs in your .env file, then rebuild.">
        <ul className="grid gap-4">
          {tracking.map(item => <li key={item.name} className="flex items-start justify-between gap-3">
            <span><span className="block text-[13px] font-medium text-slate-900">{item.name}</span><span className="block text-xs text-slate-500">{item.note}</span>{item.id && <span className="mt-1 block font-mono text-[11px] text-slate-400">{mask(item.id)}</span>}</span>
            <Badge tone={item.id ? 'green' : 'neutral'}>{item.id ? 'Connected' : 'Not set'}</Badge>
          </li>)}
          <li className="flex items-start justify-between gap-3 border-t border-slate-100 pt-4">
            <span><span className="block text-[13px] font-medium text-slate-900">Ask for consent first</span><span className="block text-xs text-slate-500">Nothing loads until a visitor accepts</span></span>
            <Badge tone={trackingConsentRequired ? 'green' : 'amber'}>{trackingConsentRequired ? 'On' : 'Off'}</Badge>
          </li>
        </ul>
      </Card>
    </div>

    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <Card title="Export data" description="Download your sample data as CSV files.">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => downloadCsv('orders.csv', [['Order', 'Date', 'Customer', 'Email', 'Total', 'Status', 'Source'], ...state.orders.map(o => [o.id, o.createdAt, o.customer, o.email, orderValue(o), o.status, o.source])])}><Download size={16} aria-hidden="true"/>Orders</Button>
          <Button onClick={() => downloadCsv('products.csv', [['Slug', 'Title', 'Type', 'Category', 'Price', 'Stock', 'Status'], ...state.products.map(p => [p.slug, p.title, p.kind, p.category, p.price, p.stock ?? '', p.status])])}><Download size={16} aria-hidden="true"/>Products</Button>
          <Button onClick={() => downloadCsv('leads.csv', [['ID', 'Name', 'Email', 'Topic', 'Item', 'Value', 'Status', 'Source'], ...state.leads.map(l => [l.id, l.name, l.email, l.topic, l.item, l.value, l.status, l.source])])}><Download size={16} aria-hidden="true"/>Leads</Button>
        </div>
      </Card>
      <Card title="Reset sample data" description="Restore the original sample orders, products, leads, bookings and posts.">
        <p className="mb-4 text-xs leading-5 text-slate-500">Your changes are stored only in this browser. Resetting removes them.</p>
        <Button variant="danger" onClick={() => setConfirmReset(true)}>Reset sample data</Button>
      </Card>
    </div>

    <ConfirmModal open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset all sample data?" confirmLabel="Yes, reset"
      onConfirm={() => dispatch({type: 'reset'})}>
      <p>Everything you changed in the admin will be replaced with the original sample data. This can’t be undone.</p>
    </ConfirmModal>
  </>;
}
