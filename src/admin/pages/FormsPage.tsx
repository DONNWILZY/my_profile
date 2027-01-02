//src\admin\pages\FormsPage.tsx

import {useState} from 'react';
import {Link, Route, Routes, useNavigate} from 'react-router-dom';
import {Copy, FlaskConical, Inbox, Pencil, Plus, Trash2} from 'lucide-react';
import {formsApi, isLocalForms, useFormsData} from '../../forms/formsApi';
import {newId, publicFormLink, slugify} from '../../forms/formLogic';
import {templateList} from '../../forms/formTemplates';
import {serviceLabel, type FormStatus} from '../../forms/formTypes';
import {Badge, Button, ConfirmModal, EmptyState, Modal, PageHeader, TableWrap, Td, Th, cx, timeAgo, type Tone} from '../ui';
import FormBuilder from './FormBuilder';
import FormResponses from './FormResponses';

const statusTone: Record<FormStatus, Tone> = {open: 'green', draft: 'amber', closed: 'neutral'};

function FormList() {
  const navigate = useNavigate();
  const {data: forms, loading, error, reload} = useFormsData(() => formsApi.listForms(), []);
  const [choosing, setChoosing] = useState(false);
  const [deleting, setDeleting] = useState<{id: string; title: string} | null>(null);
  const [copied, setCopied] = useState('');

  async function copyLink(slug: string) {
    try { await navigator.clipboard.writeText(publicFormLink(slug)); setCopied(slug); window.setTimeout(() => setCopied(''), 2000); } catch { /* clipboard unavailable */ }
  }

  async function duplicate(id: string) {
    const original = await formsApi.getForm(id);
    if (!original) return;
    const now = new Date().toISOString();
    const copy = await formsApi.saveForm({
      ...original, id: newId(), title: `${original.title} (copy)`, slug: `${slugify(original.slug)}-copy-${Math.random().toString(36).slice(2, 5)}`,
      status: 'draft', services: [], createdAt: now, updatedAt: now,
    });
    navigate(`/admin/forms/${copy.id}`);
  }

  async function setStatus(id: string, status: FormStatus) {
    const form = await formsApi.getForm(id);
    if (form) { await formsApi.saveForm({...form, status}); reload(); }
  }

  return <>
    <PageHeader title="Forms" description="Collect data for any purpose. Link a form to a service page, or share its own link."
      actions={<Button variant="primary" onClick={() => setChoosing(true)}><Plus size={16} aria-hidden="true"/>New form</Button>}/>

    {isLocalForms && <p className="mb-5 flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
      <FlaskConical size={15} className="mt-0.5 shrink-0" aria-hidden="true"/>
      <span><strong>Demo data.</strong> Forms and responses are saved in this browser only, so visitors’ responses won’t reach you yet. Set <code className="rounded bg-amber-100 px-1">VITE_FORMS_API_URL</code> to connect your server.</span>
    </p>}
    {error && <p role="alert" className="mb-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

    {loading ? <p role="status" className="py-16 text-center text-sm text-slate-500">Loading forms…</p>
      : !forms?.length ? <EmptyState title="No forms yet.">Create your first form from a template.</EmptyState>
      : <TableWrap label={`Forms, ${forms.length}`} minWidth="min-w-[900px]">
        <thead><tr><Th>Form</Th><Th>Linked to</Th><Th>Status</Th><Th className="text-right">Responses</Th><Th>Updated</Th><Th className="text-right"><span className="sr-only">Actions</span></Th></tr></thead>
        <tbody>{forms.map(form => <tr key={form.id} className="hover:bg-slate-50/70">
          <Td className="max-w-[280px]">
            <Link to={`/admin/forms/${form.id}`} className="block font-semibold text-slate-900 hover:text-[var(--brand-primary)]">{form.title}</Link>
            <span className="block truncate text-xs text-slate-400">/f/{form.slug}</span>
          </Td>
          <Td>{form.services.length
            ? <div className="flex flex-wrap gap-1.5">{form.services.map(key => <Badge key={key} tone="blue">{serviceLabel(key)}</Badge>)}</div>
            : <span className="text-xs text-slate-400">Standalone link</span>}</Td>
          <Td><div className="flex items-center gap-2"><Badge tone={statusTone[form.status]}>{form.status}</Badge>
            {form.status !== 'draft' && <button type="button" onClick={() => setStatus(form.id, form.status === 'open' ? 'closed' : 'open')} className="text-xs font-semibold text-slate-500 hover:text-slate-900">{form.status === 'open' ? 'Close' : 'Reopen'}</button>}</div></Td>
          <Td className="text-right">
            <Link to={`/admin/forms/${form.id}/responses`} className="inline-flex items-center gap-1.5 font-medium text-[var(--brand-primary)] hover:underline">
              {form.responseCount}{form.newCount > 0 && <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{form.newCount} new</span>}
            </Link>
          </Td>
          <Td className="whitespace-nowrap text-slate-500">{timeAgo(form.updatedAt)}</Td>
          <Td className="text-right"><div className="inline-flex items-center gap-1">
            <button type="button" onClick={() => copyLink(form.slug)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100" role="status">{copied === form.slug ? 'Copied' : 'Copy link'}</button>
            <Link to={`/admin/forms/${form.id}/responses`} aria-label={`Responses to ${form.title}`} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Inbox size={15}/></Link>
            <Link to={`/admin/forms/${form.id}`} aria-label={`Edit ${form.title}`} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Pencil size={15}/></Link>
            <button type="button" aria-label={`Duplicate ${form.title}`} onClick={() => duplicate(form.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Copy size={15}/></button>
            <button type="button" aria-label={`Delete ${form.title}`} onClick={() => setDeleting({id: form.id, title: form.title})} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15}/></button>
          </div></Td>
        </tr>)}</tbody>
      </TableWrap>}

    <Modal open={choosing} onClose={() => setChoosing(false)} title="Start a new form" wide>
      <ul className="grid gap-3 sm:grid-cols-2">
        {templateList.map((template, index) => <li key={template.key}>
          <Link to={`/admin/forms/new?template=${template.key}`} {...(index === 0 ? {'data-autofocus': true} : {})}
            className={cx('block h-full rounded-xl border border-slate-200 p-4 transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-tint)]/40')}>
            <span className="block text-sm font-semibold text-slate-900">{template.label}</span>
            <span className="mt-1 block text-xs leading-5 text-slate-500">{template.description}</span>
          </Link>
        </li>)}
      </ul>
    </Modal>

    <ConfirmModal open={deleting !== null} onClose={() => setDeleting(null)} title="Delete this form?" confirmLabel="Delete form"
      onConfirm={async () => { if (deleting) { await formsApi.deleteForm(deleting.id); reload(); } }}>
      <p><strong>{deleting?.title}</strong> and all of its responses will be permanently deleted. The public link will stop working. Export the responses first if you need a copy.</p>
    </ConfirmModal>
  </>;
}

export default function FormsAdmin() {
  return <Routes>
    <Route index element={<FormList/>}/>
    <Route path=":id" element={<FormBuilder/>}/>
    <Route path=":id/responses" element={<FormResponses/>}/>
  </Routes>;
}

