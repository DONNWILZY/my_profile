//src\admin\pages\LeadsPage.tsx

import {useMemo, useState} from 'react';
import {Mail, Phone} from 'lucide-react';
import {formatPrice} from '../../components/products/productCatalog';
import {useAdmin} from '../AdminProvider';
import {leadStatuses, type Lead, type LeadStatus} from '../adminData';
import {Badge, PageHeader, Pills, compactNaira, cx, inputCls, leadTone, timeAgo} from '../ui';

const columnAccent: Record<LeadStatus, string> = {
  new: 'border-t-blue-500', contacted: 'border-t-amber-500', quoted: 'border-t-violet-500', won: 'border-t-emerald-500', lost: 'border-t-slate-300',
};

function LeadCard({lead, onStatus}: {lead: Lead; onStatus: (status: LeadStatus) => void}) {
  return <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex items-start justify-between gap-2">
      <h3 className="text-[13px] font-semibold text-slate-900">{lead.name}</h3>
      <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(lead.createdAt)}</span>
    </div>
    <div className="mt-2 flex flex-wrap gap-1.5"><Badge tone="neutral">{lead.topic}</Badge><Badge tone="blue">{lead.source}</Badge></div>
    <p className="mt-3 text-xs font-medium text-slate-700">{lead.item}</p>
    <p className="mt-1 line-clamp-3 text-xs leading-5 text-slate-500">{lead.message}</p>
    {lead.value > 0 && <p className="mt-3 text-xs font-semibold text-slate-900">Est. {formatPrice(lead.value)}</p>}
    <div className="mt-4 flex items-center gap-2">
      <select aria-label={`Status for ${lead.name}`} value={lead.status} onChange={e => onStatus(e.target.value as LeadStatus)} className={cx(inputCls, 'py-1.5 text-xs capitalize')}>
        {leadStatuses.map(status => <option key={status} value={status}>{status}</option>)}
      </select>
      <a href={`mailto:${lead.email}`} aria-label={`Email ${lead.name}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"><Mail size={14}/></a>
      <a href={`tel:${lead.phone.replace(/\s/g, '')}`} aria-label={`Call ${lead.name}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"><Phone size={14}/></a>
    </div>
  </article>;
}

export default function LeadsPage() {
  const {state, dispatch} = useAdmin();
  const [topic, setTopic] = useState('all');
  const topics = useMemo(() => [...new Set(state.leads.map(l => l.topic))], [state.leads]);
  const visible = state.leads.filter(l => topic === 'all' || l.topic === topic);

  const open = visible.filter(l => l.status !== 'won' && l.status !== 'lost');
  const pipeline = open.reduce((sum, l) => sum + l.value, 0);
  const won = visible.filter(l => l.status === 'won').reduce((sum, l) => sum + l.value, 0);

  return <>
    <PageHeader title="Leads" description="Quote requests and enquiries from the site. Move each one through your pipeline."/>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <Pills label="Filter leads by topic" value={topic} onChange={setTopic} options={[{value: 'all', label: 'All topics'}, ...topics.map(t => ({value: t, label: t}))]}/>
      <p className="text-xs text-slate-500">Open pipeline <strong className="text-slate-900">{compactNaira(pipeline)}</strong> · Won <strong className="text-emerald-600">{compactNaira(won)}</strong></p>
    </div>

    <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 xl:grid xl:grid-cols-5 xl:overflow-visible">
      {leadStatuses.map(status => {
        const items = visible.filter(l => l.status === status);
        return <section key={status} aria-labelledby={`col-${status}`} className={cx('w-72 shrink-0 rounded-2xl border border-t-4 border-slate-200 bg-slate-100/60 p-3 xl:w-auto', columnAccent[status])}>
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 id={`col-${status}`} className="text-xs font-semibold capitalize text-slate-700">{status}</h2>
            <Badge tone={leadTone[status]}>{items.length}</Badge>
          </div>
          <div className="grid gap-3">
            {items.map(lead => <LeadCard key={lead.id} lead={lead} onStatus={next => dispatch({type: 'lead/status', id: lead.id, status: next})}/>)}
            {!items.length && <p className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-400">Nothing here</p>}
          </div>
        </section>;
      })}
    </div>
  </>;
}
