//src\admin\pages\CustomersPage.tsx

import {useMemo, useState} from 'react';
import {Download} from 'lucide-react';
import {formatPrice} from '../../components/products/productCatalog';
import {useAdmin} from '../AdminProvider';
import {orderValue, revenueStatuses} from '../adminData';
import {Badge, Button, EmptyState, PageHeader, SearchInput, TableWrap, Td, Th, downloadCsv, shortDate} from '../ui';

export default function CustomersPage() {
  const {state} = useAdmin();
  const [query, setQuery] = useState('');

  // Customers are built from orders, so this list stays in sync with your sales.
  const customers = useMemo(() => {
    const map = new Map<string, {name: string; email: string; phone: string; city: string; orders: number; spent: number; last: string}>();
    state.orders.forEach(order => {
      const entry = map.get(order.email) ?? {name: order.customer, email: order.email, phone: order.phone, city: order.city, orders: 0, spent: 0, last: order.createdAt};
      entry.orders += 1;
      if (revenueStatuses.includes(order.status)) entry.spent += orderValue(order);
      if (order.createdAt > entry.last) entry.last = order.createdAt;
      map.set(order.email, entry);
    });
    return [...map.values()].sort((a, b) => b.spent - a.spent);
  }, [state.orders]);

  const visible = customers.filter(c => `${c.name} ${c.email} ${c.city}`.toLowerCase().includes(query.trim().toLowerCase()));

  return <>
    <PageHeader title="Customers" description="Everyone who has ordered from you, ranked by what they have spent."
      actions={<Button disabled={!visible.length} onClick={() => downloadCsv('customers.csv', [['Name', 'Email', 'Phone', 'City', 'Orders', 'Total spent', 'Last order'], ...visible.map(c => [c.name, c.email, c.phone, c.city, c.orders, c.spent, c.last])])}><Download size={16} aria-hidden="true"/>Export CSV</Button>}/>
    <div className="mb-4 flex justify-end"><SearchInput value={query} onChange={setQuery} label="Search customers" placeholder="Name, email or city"/></div>
    {visible.length
      ? <TableWrap label={`Customers, ${visible.length} shown`}>
        <thead><tr><Th>Customer</Th><Th>Contact</Th><Th>City</Th><Th className="text-right">Orders</Th><Th className="text-right">Total spent</Th><Th>Last order</Th></tr></thead>
        <tbody>{visible.map(c => <tr key={c.email} className="hover:bg-slate-50/70">
          <Td><span className="font-medium text-slate-900">{c.name}</span>{c.orders > 2 && <span className="ml-2 align-middle"><Badge tone="green">Repeat</Badge></span>}</Td>
          <Td><a className="block text-[var(--brand-primary)] hover:underline" href={`mailto:${c.email}`}>{c.email}</a><span className="text-xs text-slate-400">{c.phone}</span></Td>
          <Td>{c.city}</Td>
          <Td className="text-right">{c.orders}</Td>
          <Td className="whitespace-nowrap text-right font-medium">{formatPrice(c.spent)}</Td>
          <Td className="whitespace-nowrap text-slate-500">{shortDate(c.last)}</Td>
        </tr>)}</tbody>
      </TableWrap>
      : <EmptyState title="No customers match.">Try a different name, email or city.</EmptyState>}
  </>;
}
