//src\admin\pages\FormBuilder.tsx

import {useEffect, useMemo, useRef, useState} from 'react';
import {Link, useNavigate, useParams, useSearchParams} from 'react-router-dom';
import {ArrowDown, ArrowLeft, ArrowUp, ChevronDown, Inbox, Plus, Trash2} from 'lucide-react';
import DynamicForm from '../../forms/DynamicForm';
import {newFieldId, publicFormLink, validateSchema} from '../../forms/formLogic';
import {formsApi, isLocalForms, useFormsData} from '../../forms/formsApi';
import {createFromTemplate, type TemplateKey} from '../../forms/formTemplates';
import {fieldTypes, hasOptions, serviceOptions, type Condition, type FieldType, type FormField, type FormSchema} from '../../forms/formTypes';
import {Badge, Button, Card, EmptyState, Field, PageHeader, cx, inputCls} from '../ui';

/** Trim options and drop empty ones, so the saved form and the preview match. */
function normalizeForm(form: FormSchema): FormSchema {
  return {
    ...form,
    slug: form.slug.trim(),
    fields: form.fields.map(field => ({...field, label: field.label.trim(), options: hasOptions(field.type) ? (field.options ?? []).map(o => o.trim()).filter(Boolean) : undefined})),
  };
}

function newField(type: FieldType): FormField {
  const label = type === 'hidden' ? 'Hidden value' : fieldTypes.find(t => t.type === type)!.label;
  return {
    id: newFieldId(label), type, label, required: false,
    ...(hasOptions(type) ? {options: ['Option 1', 'Option 2']} : {}),
    ...(type === 'hidden' ? {hiddenFrom: 'service' as const} : {}),
  };
}

/* ---------- one question's editor ---------- */

function FieldEditor({field, index, fields, onChange}: {field: FormField; index: number; fields: FormField[]; onChange: (patch: Partial<FormField>) => void}) {
  const earlier = fields.slice(0, index);
  const source = earlier.find(f => f.id === field.showIf?.field);
  const sourceOptions = source ? (source.type === 'rating' ? ['1', '2', '3', '4', '5'] : source.type === 'consent' ? ['yes'] : source.options?.filter(Boolean)) : undefined;
  const n = (value: string) => (value === '' ? undefined : Number(value));
  const lengthBased = field.type === 'text' || field.type === 'textarea';
  const uid = (name: string) => `${field.id}-${name}`;

  return <div className="grid gap-4 border-t border-slate-100 px-4 pb-5 pt-4">
    {field.type !== 'hidden' && <Field label="Question" htmlFor={uid('label')}><input id={uid('label')} data-autofocus className={inputCls} value={field.label} onChange={e => onChange({label: e.target.value})} maxLength={200}/></Field>}
    {field.type === 'hidden' && <>
      <Field label="Name (for your reference)" htmlFor={uid('label')}><input id={uid('label')} className={inputCls} value={field.label} onChange={e => onChange({label: e.target.value})} maxLength={80}/></Field>
      <Field label="Value comes from" htmlFor={uid('from')} hint="Captured automatically. Visitors never see it.">
        <select id={uid('from')} className={inputCls} value={field.hiddenFrom ?? 'service'} onChange={e => onChange({hiddenFrom: e.target.value as FormField['hiddenFrom']})}>
          <option value="service">The service page the form was opened on</option>
          <option value="item">The item being viewed (project, course, product)</option>
          <option value="source">Where the visitor came from (link source)</option>
          <option value="custom">A fixed value</option>
        </select>
      </Field>
      {field.hiddenFrom === 'custom' && <Field label="Fixed value" htmlFor={uid('default')}><input id={uid('default')} className={inputCls} value={field.defaultValue ?? ''} onChange={e => onChange({defaultValue: e.target.value})}/></Field>}
    </>}

    {field.type !== 'hidden' && field.type !== 'consent' && <Field label="Help text" htmlFor={uid('help')} hint="Optional, shown under the question."><input id={uid('help')} className={inputCls} value={field.help ?? ''} onChange={e => onChange({help: e.target.value || undefined})} maxLength={200}/></Field>}

    {(lengthBased || field.type === 'email' || field.type === 'phone' || field.type === 'number' || field.type === 'select') && <Field label="Placeholder" htmlFor={uid('placeholder')}><input id={uid('placeholder')} className={inputCls} value={field.placeholder ?? ''} onChange={e => onChange({placeholder: e.target.value || undefined})} maxLength={100}/></Field>}

    {hasOptions(field.type) && <Field label="Options" htmlFor={uid('option-0')} hint="Add each option in its own field. At least two.">
      <div className="grid gap-2">
        {(field.options?.length ? field.options : ['']).map((option, optionIndex, optionRows) => <div key={`${field.id}-option-${optionIndex}`} className="flex items-center gap-2">
          <label htmlFor={uid(`option-${optionIndex}`)} className="sr-only">Option {optionIndex + 1}</label>
          <input id={uid(`option-${optionIndex}`)} className={inputCls} value={option} onChange={e => onChange({options: optionRows.map((current, index) => index === optionIndex ? e.target.value : current)})} placeholder={`Option ${optionIndex + 1}`}/>
          <button type="button" aria-label={`Remove option ${optionIndex + 1}`} disabled={optionRows.length <= 2} onClick={() => onChange({options: optionRows.filter((_, index) => index !== optionIndex)})} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30">
            <Trash2 size={15} aria-hidden="true"/>
          </button>
        </div>)}
        <button type="button" onClick={() => onChange({options: [...(field.options?.length ? field.options : ['']), '']})} className="inline-flex w-fit items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-tint)]">
          <Plus size={14} aria-hidden="true"/>Add option
        </button>
      </div>
    </Field>}

    {(lengthBased || field.type === 'number') && <div className="grid grid-cols-2 gap-4">
      <Field label={lengthBased ? 'Minimum length' : 'Minimum value'} htmlFor={uid('min')}><input id={uid('min')} type="number" className={inputCls} value={field.min ?? ''} onChange={e => onChange({min: n(e.target.value)})}/></Field>
      <Field label={lengthBased ? 'Maximum length' : 'Maximum value'} htmlFor={uid('max')}><input id={uid('max')} type="number" className={inputCls} value={field.max ?? ''} onChange={e => onChange({max: n(e.target.value)})}/></Field>
    </div>}

    {field.type !== 'hidden' && <label className="flex items-center gap-2.5 text-sm text-slate-700">
      <input type="checkbox" className="h-4 w-4 rounded border-slate-300 accent-[var(--brand-primary)]" checked={Boolean(field.required)} onChange={e => onChange({required: e.target.checked})}/>Required
    </label>}

    {field.type !== 'hidden' && <div className="rounded-xl bg-slate-50 p-4">
      <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
        <input type="checkbox" className="h-4 w-4 rounded border-slate-300 accent-[var(--brand-primary)]" disabled={earlier.length === 0} checked={Boolean(field.showIf)}
          onChange={e => onChange({showIf: e.target.checked ? ({field: earlier[0].id, op: 'equals', value: ''} as Condition) : undefined})}/>
        Only show this question if…
      </label>
      {earlier.length === 0 && <p className="mt-2 text-xs text-slate-400">Add a question above this one to use conditions.</p>}
      {field.showIf && <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div><label htmlFor={uid('cond-field')} className="sr-only">Depends on question</label>
          <select id={uid('cond-field')} className={inputCls} value={field.showIf.field} onChange={e => onChange({showIf: {...field.showIf!, field: e.target.value, value: ''}})}>
            {earlier.map(f => <option key={f.id} value={f.id}>{f.label || 'Untitled question'}</option>)}
          </select></div>
        <div><label htmlFor={uid('cond-op')} className="sr-only">Condition</label>
          <select id={uid('cond-op')} className={inputCls} value={field.showIf.op} onChange={e => onChange({showIf: {...field.showIf!, op: e.target.value as Condition['op']}})}>
            <option value="equals">is</option><option value="not-equals">is not</option><option value="includes">contains</option><option value="filled">has an answer</option>
          </select></div>
        {field.showIf.op !== 'filled' && <div><label htmlFor={uid('cond-value')} className="sr-only">Value</label>
          {sourceOptions?.length && field.showIf.op !== 'includes'
            ? <select id={uid('cond-value')} className={inputCls} value={field.showIf.value ?? ''} onChange={e => onChange({showIf: {...field.showIf!, value: e.target.value}})}><option value="">Choose…</option>{sourceOptions.map(o => <option key={o} value={o}>{o}</option>)}</select>
            : <input id={uid('cond-value')} className={inputCls} value={field.showIf.value ?? ''} onChange={e => onChange({showIf: {...field.showIf!, value: e.target.value}})} placeholder="Value"/>}
        </div>}
      </div>}
    </div>}
  </div>;
}

/* ---------- the builder ---------- */

function Builder({initial, isNew}: {initial: FormSchema; isNew: boolean}) {
  const navigate = useNavigate();
  const {data: forms} = useFormsData(() => formsApi.listForms(), []);
  const [draft, setDraft] = useState<FormSchema>(initial);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial));
  const [selected, setSelected] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);

  const dirty = JSON.stringify(draft) !== baseline;
  const normalized = useMemo(() => normalizeForm(draft), [draft]);
  const otherSlugs = (forms ?? []).filter(f => f.id !== draft.id).map(f => f.slug);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = <K extends keyof FormSchema>(key: K, value: FormSchema[K]) => setDraft(d => ({...d, [key]: value}));
  const patchField = (id: string, patch: Partial<FormField>) => setDraft(d => ({...d, fields: d.fields.map(f => (f.id === id ? {...f, ...patch} : f))}));

  function move(index: number, direction: -1 | 1) {
    setDraft(d => {
      const to = index + direction;
      if (to < 0 || to >= d.fields.length) return d;
      const fields = [...d.fields];
      [fields[index], fields[to]] = [fields[to], fields[index]];
      // A condition must point at an earlier question, so clear any that no longer do.
      return {...d, fields: fields.map((f, i) => (f.showIf && fields.findIndex(x => x.id === f.showIf!.field) >= i ? {...f, showIf: undefined} : f))};
    });
  }

  function removeField(id: string) {
    setDraft(d => ({...d, fields: d.fields.filter(f => f.id !== id).map(f => (f.showIf?.field === id ? {...f, showIf: undefined} : f))}));
    setSelected(null);
  }

  function addField(type: FieldType) {
    const field = newField(type);
    setDraft(d => ({...d, fields: [...d.fields, field]}));
    setSelected(field.id);
  }

  async function save() {
    const form = normalizeForm(draft);
    const found = validateSchema(form, otherSlugs);
    setProblems(found);
    if (found.length) { window.setTimeout(() => alertRef.current?.focus(), 0); return; }
    setSaving(true);
    try {
      const saved = await formsApi.saveForm(form);
      setDraft(saved);
      setBaseline(JSON.stringify(saved));
      if (isNew) navigate(`/admin/forms/${saved.id}`, {replace: true});
    } catch (error) {
      setProblems([error instanceof Error ? error.message : 'Couldn’t save the form. Please try again.']);
      window.setTimeout(() => alertRef.current?.focus(), 0);
    } finally {
      setSaving(false);
    }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(publicFormLink(draft.slug)); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* clipboard unavailable */ }
  }

  const toggleService = (key: string) => set('services', draft.services.includes(key) ? draft.services.filter(s => s !== key) : [...draft.services, key]);

  return <>
    <PageHeader title={draft.title || 'Untitled form'} description={isNew ? 'New form. It isn’t saved until you press Save.' : dirty ? 'You have unsaved changes.' : 'All changes saved.'}
      actions={<>
        <Link to="/admin/forms" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><ArrowLeft size={16} aria-hidden="true"/>Forms</Link>
        {!isNew && <Link to={`/admin/forms/${draft.id}/responses`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Inbox size={16} aria-hidden="true"/>Responses</Link>}
        <Button variant="primary" onClick={save} disabled={saving || (!dirty && !isNew)}>{saving ? 'Saving…' : 'Save form'}</Button>
      </>}/>

    {problems.length > 0 && <div ref={alertRef} tabIndex={-1} role="alert" className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 focus:outline-none">
      <p className="font-semibold">{problems.length === 1 ? 'One thing to fix:' : `${problems.length} things to fix:`}</p>
      <ul className="mt-1.5 list-disc pl-5">{problems.map(p => <li key={p}>{p}</li>)}</ul>
    </div>}

    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="grid gap-6">
        <Card title="Details">
          <div className="grid gap-4">
            <Field label="Form title" htmlFor="f-title"><input id="f-title" className={inputCls} value={draft.title} maxLength={120} onChange={e => set('title', e.target.value)}/></Field>
            <Field label="Description" htmlFor="f-desc" hint="Shown above the form."><textarea id="f-desc" rows={2} className={inputCls} value={draft.description} maxLength={400} onChange={e => set('description', e.target.value)}/></Field>
            <Field label="Why you’re collecting this" htmlFor="f-purpose" hint="Shown to respondents. Say what the data is for and what you’ll do with it."><textarea id="f-purpose" rows={2} className={inputCls} value={draft.purpose} maxLength={300} onChange={e => set('purpose', e.target.value)}/></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Link name" htmlFor="f-slug" hint={`Public link: /f/${draft.slug || '…'}`}><input id="f-slug" className={inputCls} value={draft.slug} maxLength={60} onChange={e => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}/></Field>
              <Field label="Status" htmlFor="f-status" hint="Drafts are hidden. Closed forms show a polite message.">
                <select id="f-status" className={`${inputCls} capitalize`} value={draft.status} onChange={e => set('status', e.target.value as FormSchema['status'])}><option value="draft">Draft</option><option value="open">Open</option><option value="closed">Closed</option></select>
              </Field>
            </div>
            <fieldset>
              <legend className="mb-2 text-xs font-medium text-slate-600">Show this form on these services</legend>
              <div className="flex flex-wrap gap-2">
                {serviceOptions.map(service => <label key={service.key} className={cx('flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition focus-within:ring-2 focus-within:ring-[var(--brand-primary)]/30',
                  draft.services.includes(service.key) ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)] text-[var(--brand-primary)]' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50')}>
                  <input type="checkbox" className="sr-only" checked={draft.services.includes(service.key)} onChange={() => toggleService(service.key)}/>{service.label}
                </label>)}
              </div>
              <p className="mt-2 text-[11px] text-slate-400">Leave all unticked for a standalone form that you share by link.</p>
            </fieldset>
          </div>
        </Card>

        <Card title="Questions" description="Open a question to edit it. Conditions can only depend on questions above.">
          {draft.fields.length === 0 && <EmptyState title="No questions yet.">Add one below.</EmptyState>}
          <ol className="grid gap-3">
            {draft.fields.map((field, index) => {
              const open = selected === field.id;
              return <li key={field.id} className={cx('rounded-xl border bg-white', open ? 'border-[var(--brand-primary)] shadow-sm' : 'border-slate-200')}>
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <button type="button" aria-expanded={open} aria-controls={`editor-${field.id}`} onClick={() => setSelected(open ? null : field.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-500">{index + 1}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-900">{field.label || 'Untitled question'}{field.required && <span className="text-rose-600"> *</span>}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5"><Badge tone="neutral">{fieldTypes.find(t => t.type === field.type)?.label}</Badge>{field.showIf && <Badge tone="violet">Conditional</Badge>}</span>
                    </span>
                    <ChevronDown size={16} aria-hidden="true" className={cx('ml-auto shrink-0 text-slate-400 transition-transform motion-reduce:transition-none', open && 'rotate-180')}/>
                  </button>
                  <div className="flex shrink-0 items-center">
                    <button type="button" aria-label={`Move “${field.label || 'question'}” up`} disabled={index === 0} onClick={() => move(index, -1)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowUp size={15}/></button>
                    <button type="button" aria-label={`Move “${field.label || 'question'}” down`} disabled={index === draft.fields.length - 1} onClick={() => move(index, 1)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowDown size={15}/></button>
                    <button type="button" aria-label={`Delete “${field.label || 'question'}”`} onClick={() => removeField(field.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15}/></button>
                  </div>
                </div>
                {open && <div id={`editor-${field.id}`}><FieldEditor field={field} index={index} fields={draft.fields} onChange={patch => patchField(field.id, patch)}/></div>}
              </li>;
            })}
          </ol>
          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="mb-2.5 text-xs font-medium text-slate-600">Add a question</p>
            <div className="flex flex-wrap gap-2">
              {fieldTypes.map(type => <button key={type.type} type="button" title={type.hint} onClick={() => addField(type.type)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"><Plus size={13} aria-hidden="true"/>{type.label}</button>)}
            </div>
          </div>
        </Card>

        <Card title="After submitting">
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Button text" htmlFor="f-submit"><input id="f-submit" className={inputCls} value={draft.submitLabel} maxLength={40} onChange={e => set('submitLabel', e.target.value)}/></Field>
              <Field label="Thank-you title" htmlFor="f-success-title"><input id="f-success-title" className={inputCls} value={draft.successTitle} maxLength={80} onChange={e => set('successTitle', e.target.value)}/></Field>
            </div>
            <Field label="Thank-you message" htmlFor="f-success"><textarea id="f-success" rows={2} className={inputCls} value={draft.successMessage} maxLength={300} onChange={e => set('successMessage', e.target.value)}/></Field>
            <Field label="Redirect after submitting (optional)" htmlFor="f-redirect" hint="A path like /thank-you, or an https link."><input id="f-redirect" className={inputCls} value={draft.redirectUrl ?? ''} onChange={e => set('redirectUrl', e.target.value.trim() || undefined)} placeholder="/thank-you"/></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Stop accepting on (optional)" htmlFor="f-closes"><input id="f-closes" type="date" className={inputCls} value={draft.closesAt ?? ''} onChange={e => set('closesAt', e.target.value || undefined)}/></Field>
              <Field label="Response limit (optional)" htmlFor="f-max"><input id="f-max" type="number" min={1} className={inputCls} value={draft.maxResponses ?? ''} onChange={e => set('maxResponses', e.target.value ? Math.max(1, Number(e.target.value)) : undefined)}/></Field>
            </div>
          </div>
        </Card>
      </div>

      <aside className="grid gap-6 xl:sticky xl:top-24">
        <Card title="Share & embed">
          <p className="break-all rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{publicFormLink(draft.slug || 'your-form')}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={copyLink} disabled={!draft.slug}><span role="status">{copied ? 'Copied' : 'Copy link'}</span></Button>
            {draft.status !== 'draft' && !isNew && <a href={`/f/${draft.slug}`} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[var(--brand-primary)] hover:underline">Open form</a>}
          </div>
          <p className="mt-3 text-[11px] leading-5 text-slate-400">Source is captured automatically from <code className="rounded bg-slate-100 px-1">utm_*</code> links and external referrers. Add <code className="rounded bg-slate-100 px-1">?source=whatsapp</code> to override it, or <code className="rounded bg-slate-100 px-1">?item=…</code> to record what they were looking at.</p>
          {draft.services.length > 0 && <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-xs font-medium text-slate-600">Show on a service page</p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-[11px] leading-5 text-slate-100"><code>{draft.services.map(key => `<ServiceForm service="${key}" />`).join('\n')}</code></pre>
          </div>}
          {isLocalForms && <p className="mt-3 text-[11px] text-amber-700">Demo data: saved in this browser only.</p>}
        </Card>

        <Card title="Live preview" description="Exactly what visitors see. Try the conditional questions.">
          <div className="rounded-2xl border border-slate-200 p-4">
            <h2 className="font-display text-xl font-bold text-slate-900">{normalized.title || 'Untitled form'}</h2>
            {normalized.description && <p className="mb-4 mt-1 text-sm text-slate-500">{normalized.description}</p>}
            <div className={normalized.description ? '' : 'mt-4'}>
              <DynamicForm key={draft.fields.map(f => `${f.id}:${f.type}:${(f.options ?? []).join('|')}`).join(',')} form={{...normalized, responseCount: 0}} preview/>
            </div>
          </div>
        </Card>
      </aside>
    </div>
  </>;
}

export default function FormBuilder() {
  const {id = ''} = useParams();
  const [params] = useSearchParams();
  const isNew = id === 'new';
  const template = (params.get('template') as TemplateKey | null) ?? 'blank';
  const fresh = useMemo(() => (isNew ? createFromTemplate(template) : null), [isNew, template]);
  const {data: existing, loading, error} = useFormsData(() => (isNew ? Promise.resolve(null) : formsApi.getForm(id)), [id, isNew]);

  if (isNew && fresh) return <Builder key={fresh.id} initial={fresh} isNew/>;
  if (loading) return <p role="status" className="py-20 text-center text-sm text-slate-500">Loading form…</p>;
  if (error || !existing) return <EmptyState title="Form not found.">{error || 'It may have been deleted.'} <Link to="/admin/forms" className="font-semibold text-[var(--brand-primary)]">Back to forms</Link></EmptyState>;
  return <Builder key={existing.id} initial={existing} isNew={false}/>;
}
