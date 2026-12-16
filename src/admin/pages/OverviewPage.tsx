//src\admin\pages\OverviewPage.tsx

import {useMemo} from 'react';
import {Link} from 'react-router-dom';
import {AlertTriangle, CalendarDays, MessageSquare, Receipt, ShoppingBag, Users, Wallet} from 'lucide-react';
import {formatPrice} from '../../components/products/productCatalog';
import {useAdmin} from '../AdminProvider';
import {DAY, orderValue, revenueStatuses, trafficSources, type Order} from '../adminData';
import {Badge, BarChart, Card, MeterRow, PageHeader, StatCard, TableWrap, Td, Th, compactNaira, orderTone, shortDateTime} from '../ui';

const isRevenue = (order: Order) => revenueStatuses.includes(order.status);
const sum = (orders: Order[]) => orders.reduce((total, order) => total + orderValue(order), 0);
const change = (now: number, before: number) => (before ? ((now - before) / before) * 100 : null);

export default function OverviewPage() {
  const {state} = useAdmin();

  const data = useMemo(() => {
    const now = Date.now();
    const paid = state.orders.filter(isRevenue);
    const within = (from: number, to: number) => paid.filter(o => {
      const t = new Date(o.createdAt).getTime();
      return t >= now - from * DAY && t < now - to * DAY;
    });
    const last7 = within(7, 0), prev7 = within(14, 7);

    const days = Array.from({length: 14}, (_, i) => {
      const date = new Date(now - (13 - i) * DAY);
      const key = date.toISOString().slice(0, 10);
      return {
        key,
        label: String(date.getUTCDate()),
        title: date.toLocaleDateString('en-NG', {day: 'numeric', month: 'short'}),
        value: sum(paid.filter(o => o.createdAt.slice(0, 10) === key)),
      };
    });

    const byKind: Record<string, number> = {digital: 0, gadget: 0, solar: 0};
    paid.forEach(o => o.items.forEach(line => {
      const kind = state.products.find(p => p.slug === line.slug)?.kind ?? 'digital';
      byKind[kind] += line.price * line.quantity;
    }));
    const kindTotal = Object.values(byKind).reduce((a, b) => a + b, 0) || 1;

    const bySource = trafficSources.map(source => {
      const orders = paid.filter(o => o.source === source);
      return {source, orders: orders.length, revenue: sum(orders)};
    });

    // Sample funnel derived from real order counts. Replace with GA4 numbers once tracking is live.
    const purchases = paid.length;
    const checkout = Math.round(purchases / 0.62);
    const carts = Math.round(checkout / 0.55);
    const views = Math.round(carts / 0.22);
    const sessions = Math.round(views / 0.55);

    return {paid, last7, prev7, days, byKind, kindTotal, bySource, funnel: [
      {label: 'Sessions', value: sessions}, {label: 'Product views', value: views}, {label: 'Added to cart', value: carts},
      {label: 'Started checkout', value: checkout}, {label: 'Purchased', value: purchases},
    ]};
  }, [state.orders, state.products]);

  const threshold = state.settings.lowStockThreshold;
  const lowStock = state.products.filter(p => p.stock !== null && p.status !== 'archived' && p.stock <= threshold);
  const pending = state.orders.filter(o => o.status === 'pending').length;
  const newLeads = state.leads.filter(l => l.status === 'new').length;
  const requested = state.bookings.filter(b => b.status === 'requested').length;
  const revenue = sum(data.paid);
  const customers = new Set(state.orders.map(o => o.email)).size;
  const hour = new Date().getHours();

  const attention = [
    {show: pending > 0, to: '/admin/orders', text: `${pending} ${pending === 1 ? 'order is' : 'orders are'} waiting for payment`, icon: Receipt},
    {show: newLeads > 0, to: '/admin/leads', text: `${newLeads} new ${newLeads === 1 ? 'lead needs' : 'leads need'} a reply`, icon: MessageSquare},
    {show: requested > 0, to: '/admin/bookings', text: `${requested} ${requested === 1 ? 'booking is' : 'bookings are'} waiting for confirmation`, icon: CalendarDays},
    {show: lowStock.length > 0, to: '/admin/products', text: `${lowStock.length} ${lowStock.length === 1 ? 'product is' : 'products are'} low or out of stock`, icon: AlertTriangle},
  ].filter(item => item.show);

  return <>
    <PageHeader title={hour < 12 ? 'Good morning.' : hour < 17 ? 'Good afternoon.' : 'Good evening.'} description="Sales, leads and stock across your digital products, gadgets and solar business. Figures cover the last 30 days of sample data."/>

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Revenue" icon={Wallet} value={compactNaira(revenue)} delta={change(sum(data.last7), sum(data.prev7))} hint="vs previous 7 days" data={data.days.map(d => d.value)}/>
      <StatCard label="Orders" icon={ShoppingBag} value={String(data.paid.length)} delta={change(data.last7.length, data.prev7.length)} hint="vs previous 7 days"/>
      <StatCard label="Average order" icon={Receipt} value={compactNaira(data.paid.length ? revenue / data.paid.length : 0)} hint="per paid order"/>
      <StatCard label="Customers" icon={Users} value={String(customers)} hint={`${newLeads} new ${newLeads === 1 ? 'lead' : 'leads'}`}/>
    </div>

    <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <Card title="Revenue, last 14 days" description="Paid, processing, shipped and delivered orders">
        <BarChart data={data.days} format={compactNaira} label="Revenue per day for the last 14 days"/>
      </Card>
      <Card title="Needs attention">
        {attention.length
          ? <ul className="grid gap-1">{attention.map(item => <li key={item.to}>
            <Link to={item.to} className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-[13px] text-slate-700 transition hover:bg-slate-50">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600"><item.icon size={16} aria-hidden="true"/></span>{item.text}
            </Link>
          </li>)}</ul>
          : <p className="py-6 text-center text-sm text-slate-500">You’re all caught up.</p>}
      </Card>
    </div>

    <div className="mt-6 grid gap-6 lg:grid-cols-3">
      <Card title="Store funnel" description="Sample numbers derived from your orders">
        <div className="grid gap-4">
          {data.funnel.map((step, i) => <MeterRow key={step.label} label={step.label}
            detail={`${step.value.toLocaleString()}${i ? ` · ${Math.round((step.value / data.funnel[i - 1].value) * 100)}%` : ''}`}
            share={(step.value / data.funnel[0].value) * 100}/>)}
        </div>
        <p className="mt-4 text-[11px] leading-5 text-slate-400">Connect Google Analytics and the Meta Pixel to replace these with real counts.</p>
      </Card>
      <Card title="Sales by product type">
        <div className="grid gap-4">
          {(['digital', 'gadget', 'solar'] as const).map(kind => <MeterRow key={kind} label={kind === 'digital' ? 'Digital products' : kind === 'gadget' ? 'Gadgets' : 'Solar'}
            detail={`${compactNaira(data.byKind[kind])} · ${Math.round((data.byKind[kind] / data.kindTotal) * 100)}%`} share={(data.byKind[kind] / data.kindTotal) * 100}/>)}
        </div>
      </Card>
      <Card title="Where orders come from">
        <ul className="grid gap-3">
          {data.bySource.map(row => <li key={row.source} className="flex items-center justify-between text-[13px]">
            <span className="font-medium text-slate-700">{row.source}</span>
            <span className="text-slate-500">{row.orders} {row.orders === 1 ? 'order' : 'orders'} · {compactNaira(row.revenue)}</span>
          </li>)}
        </ul>
      </Card>
    </div>

    <div className="mt-6">
      <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Recent orders</h2><Link to="/admin/orders" className="text-xs font-semibold text-[var(--brand-primary)]">View all</Link></div>
      <TableWrap label="Most recent orders" minWidth="min-w-[640px]">
        <thead><tr><Th>Order</Th><Th>Customer</Th><Th>Date</Th><Th>Total</Th><Th>Status</Th></tr></thead>
        <tbody>{state.orders.slice(0, 6).map(order => <tr key={order.id}>
          <Td className="font-semibold text-slate-900">{order.id}</Td><Td>{order.customer}</Td>
          <Td className="text-slate-500">{shortDateTime(order.createdAt)}</Td><Td className="font-medium">{formatPrice(orderValue(order))}</Td>
          <Td><Badge tone={orderTone[order.status]}>{order.status}</Badge></Td>
        </tr>)}</tbody>
      </TableWrap>
    </div>
  </>;
}
