//src\admin\pages\BookingsPage.tsx

import {useState} from 'react';
import {useAdmin} from '../AdminProvider';
import {bookingStatuses, type Booking, type BookingStatus} from '../adminData';
import {Badge, EmptyState, PageHeader, Pills, TableWrap, Td, Th, bookingTone, cx, inputCls} from '../ui';

const dayLabel = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-NG', {weekday: 'short', day: 'numeric', month: 'short'});

export default function BookingsPage() {
  const {state, dispatch} = useAdmin();
  const [status, setStatus] = useState<BookingStatus | 'all'>('all');
  const today = new Date().toISOString().slice(0, 10);

  const visible = state.bookings
    .filter(b => status === 'all' || b.status === status)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  const upcoming = visible.filter(b => b.date >= today);
  const past = visible.filter(b => b.date < today).reverse();

  const table = (rows: Booking[], label: string) => <TableWrap label={label} minWidth="min-w-[760px]">
    <thead><tr><Th>When</Th><Th>Client</Th><Th>Type</Th><Th>Notes</Th><Th>Reference</Th><Th>Status</Th></tr></thead>
    <tbody>{rows.map(b => <tr key={b.id} className={cx('hover:bg-slate-50/70', b.date === today && 'bg-blue-50/40')}>
      <Td className="whitespace-nowrap"><span className="block font-medium text-slate-900">{dayLabel(b.date)}{b.date === today && <span className="ml-2 text-xs font-semibold text-[var(--brand-primary)]">Today</span>}</span><span className="text-xs text-slate-400">{b.time} WAT</span></Td>
      <Td><span className="block font-medium text-slate-900">{b.name}</span><a href={`mailto:${b.email}`} className="text-xs text-[var(--brand-primary)] hover:underline">{b.email}</a></Td>
      <Td>{b.type}</Td>
      <Td className="max-w-[240px] truncate text-slate-500" >{b.notes}</Td>
      <Td className="text-xs text-slate-400">{b.reference}</Td>
      <Td>
        <div className="flex items-center gap-2">
          <Badge tone={bookingTone[b.status]}>{b.status}</Badge>
          <select aria-label={`Status for ${b.name} on ${dayLabel(b.date)}`} value={b.status} className={cx(inputCls, 'w-28 py-1.5 text-xs capitalize')}
            onChange={e => dispatch({type: 'booking/status', id: b.id, status: e.target.value as BookingStatus})}>
            {bookingStatuses.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </Td>
    </tr>)}</tbody>
  </TableWrap>;

  return <>
    <PageHeader title="Bookings" description="Consultations, site assessments and speaking calls. Confirm requests as you schedule them."/>
    <div className="mb-6">
      <Pills label="Filter bookings by status" value={status} onChange={setStatus}
        options={[{value: 'all', label: 'All', count: state.bookings.length}, ...bookingStatuses.map(s => ({value: s, label: s, count: state.bookings.filter(b => b.status === s).length}))]}/>
    </div>

    <h2 className="mb-3 text-sm font-semibold">Upcoming <span className="font-normal text-slate-400">({upcoming.length})</span></h2>
    {upcoming.length ? table(upcoming, 'Upcoming bookings') : <EmptyState title="No upcoming bookings.">Requests from your booking page appear here.</EmptyState>}

    {past.length > 0 && <>
      <h2 className="mb-3 mt-8 text-sm font-semibold">Past <span className="font-normal text-slate-400">({past.length})</span></h2>
      {table(past, 'Past bookings')}
    </>}
  </>;
}
