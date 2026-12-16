//src\admin\pages\OrdersPage.tsx

import {useMemo, useState} from 'react';
import {Download} from 'lucide-react';
import {formatPrice} from '../../components/products/productCatalog';
import {useAdmin} from '../AdminProvider';
import {orderStatuses, orderValue, type Order, type OrderStatus} from '../adminData';
import {Badge, Button, EmptyState, Field, Modal, PageHeader, Pills, SearchInput, TableWrap, Td, Th, downloadCsv, inputCls, orderTone, shortDate, shortDateTime} from '../ui';

function OrderDetails({order, onStatus, onClose}: {order: Order; onStatus: (status: OrderStatus) => void; onClose: () => void}) {
  const subtotal = order.items.reduce((sum, line) => sum + line.price * line.quantity, 0);
  return <>
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
      <Badge tone={orderTone[order.status]}>{order.status}</Badge>
      <span>Placed {shortDateTime(order.createdAt)}</span><span aria-hidden="true">·</span><span>via {order.source}</span>
    </div>

    <dl className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 text-[13px] sm:grid-cols-2">
      <div><dt className="text-xs text-slate-500">Customer</dt><dd className="mt-0.5 font-medium">{order.customer}</dd></div>
      <div><dt className="text-xs text-slate-500">City</dt><dd className="mt-0.5 font-medium">{order.city}</dd></div>
      <div><dt className="text-xs text-slate-500">Email</dt><dd className="mt-0.5"><a className="font-medium text-[var(--brand-primary)]" href={`mailto:${order.email}`}>{order.email}</a></dd></div>
      <div><dt className="text-xs text-slate-500">Phone</dt><dd className="mt-0.5"><a className="font-medium text-[var(--brand-primary)]" href={`tel:${order.phone.replace(/\s/g, '')}`}>{order.phone}</a></dd></div>
    </dl>

    <ul className="mt-5 divide-y divide-slate-100 text-[13px]">
      {order.items.map(line => <li key={line.slug} className="flex items-start justify-between gap-4 py-3">
        <span><span className="font-medium text-slate-900">{line.title}</span><span className="block text-xs text-slate-500">{line.quantity} × {formatPrice(line.price)}</span></span>
        <span className="font-medium">{formatPrice(line.price * line.quantity)}</span>
      </li>)}
    </ul>
    <dl className="mt-2 grid gap-2 border-t border-slate-200 pt-4 text-[13px]">
      <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
      <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd>{order.shipping ? formatPrice(order.shipping) : 'Free'}</dd></div>
      <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{formatPrice(orderValue(order))}</dd></div>
    </dl>

    <div className="mt-6">
      <Field label="Order status" htmlFor="order-status">
        <select id="order-status" data-autofocus className={`${inputCls} capitalize`} value={order.status} onChange={e => onStatus(e.target.value as OrderStatus)}>
          {orderStatuses.map(status => <option key={status} value={status}>{status}</option>)}
        </select>
      </Field>
      <p className="mt-2 text-[11px] leading-5 text-slate-400">Changes save immediately. Connect your backend to email the customer when the status changes.</p>
    </div>
    <div className="mt-6 flex justify-end"><Button variant="primary" onClick={onClose}>Done</Button></div>
  </>;
}

export default function OrdersPage() {
  const {state, dispatch} = useAdmin();
  const [status, setStatus] = useState<OrderStatus | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = {all: state.orders.length};
    orderStatuses.forEach(s => { map[s] = state.orders.filter(o => o.status === s).length; });
    return map;
  }, [state.orders]);

  const visible = state.orders.filter(order =>
    (status === 'all' || order.status === status)
    && `${order.id} ${order.customer} ${order.email}`.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = state.orders.find(order => order.id === selectedId);

  const exportCsv = () => downloadCsv('orders.csv', [
    ['Order', 'Date', 'Customer', 'Email', 'City', 'Items', 'Delivery', 'Total', 'Status', 'Source'],
    ...visible.map(o => [o.id, o.createdAt, o.customer, o.email, o.city, o.items.map(i => `${i.quantity}× ${i.title}`).join('; '), o.shipping, orderValue(o), o.status, o.source]),
  ]);

  return <>
    <PageHeader title="Orders" description="Track payment and fulfilment for digital downloads, gadgets and solar equipment."
      actions={<Button onClick={exportCsv} disabled={!visible.length}><Download size={16} aria-hidden="true"/>Export CSV</Button>}/>

    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <Pills label="Filter orders by status" value={status} onChange={setStatus}
        options={[{value: 'all', label: 'All', count: counts.all}, ...orderStatuses.map(s => ({value: s, label: s, count: counts[s]}))]}/>
      <SearchInput value={query} onChange={setQuery} label="Search orders" placeholder="Order, name or email"/>
    </div>

    {visible.length
      ? <TableWrap label={`Orders, ${visible.length} shown`}>
        <thead><tr><Th>Order</Th><Th>Date</Th><Th>Customer</Th><Th>Items</Th><Th>Source</Th><Th className="text-right">Total</Th><Th>Status</Th></tr></thead>
        <tbody>{visible.map(order => <tr key={order.id} className="hover:bg-slate-50/70">
          <Td><button type="button" onClick={() => setSelectedId(order.id)} className="font-semibold text-[var(--brand-primary)] hover:underline">{order.id}</button></Td>
          <Td className="whitespace-nowrap text-slate-500">{shortDate(order.createdAt)}</Td>
          <Td><span className="block font-medium text-slate-900">{order.customer}</span><span className="block text-xs text-slate-400">{order.city}</span></Td>
          <Td className="max-w-[260px]"><span className="block truncate">{order.items[0].title}</span>{order.items.length > 1 && <span className="text-xs text-slate-400">+{order.items.length - 1} more</span>}</Td>
          <Td className="text-slate-500">{order.source}</Td>
          <Td className="whitespace-nowrap text-right font-medium">{formatPrice(orderValue(order))}</Td>
          <Td><Badge tone={orderTone[order.status]}>{order.status}</Badge></Td>
        </tr>)}</tbody>
      </TableWrap>
      : <EmptyState title="No orders match.">Try another status or search term.</EmptyState>}

    <Modal open={Boolean(selected)} onClose={() => setSelectedId(null)} title={selected ? `Order ${selected.id}` : 'Order'}>
      {selected && <OrderDetails order={selected} onStatus={next => dispatch({type: 'order/status', id: selected.id, status: next})} onClose={() => setSelectedId(null)}/>}
    </Modal>
  </>;
}
