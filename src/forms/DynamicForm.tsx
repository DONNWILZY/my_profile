//src\forms\DynamicForm.tsx

import {useMemo, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {AlertCircle, CheckCircle2, Loader2} from 'lucide-react';
import {trackLead} from '../components/products/analytics';
import {cleanAnswers, isVisible, initialAnswers, resolveFormSource, safeFormRedirect, validateAnswers} from './formLogic';
import {formsApi} from './formsApi';
import type {Answers, AnswerValue, FormField, PublicForm, SubmitContext} from './formTypes';

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const controlBase = 'block w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-4';
const controlOk = 'border-slate-200 focus:border-[var(--brand-primary)] focus:ring-[var(--brand-primary)]/15';
const controlBad = 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15';

/* ---------- one field ---------- */

function FieldView({field, value, error, onChange}: {field: FormField; value: AnswerValue | undefined; error?: string; onChange: (value: AnswerValue) => void}) {
  const id = `ff-${field.id}`;
  const text = Array.isArray(value) ? '' : value ?? '';
  const list = Array.isArray(value) ? value : [];
  const describedBy = [error && `${id}-error`, field.help && `${id}-help`].filter(Boolean).join(' ') || undefined;
  const control = cx(controlBase, error ? controlBad : controlOk);
  const common = {id, name: field.id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy, required: field.required} as const;

  const message = <>
    {field.help && !error && <p id={`${id}-help`} className="mt-1.5 text-xs text-slate-500">{field.help}</p>}
    {error && <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
  </>;

  // Groups of choices use a fieldset so screen readers announce the question with each option.
  if (field.type === 'radio' || field.type === 'checkboxes' || field.type === 'rating') {
    const options = field.type === 'rating' ? Array.from({length: field.max ?? 5}, (_, i) => String(i + 1)) : field.options ?? [];
    return <fieldset data-field={field.id} aria-describedby={describedBy} aria-invalid={error ? true : undefined} className="min-w-0">
      <legend className="mb-2 text-sm font-medium text-slate-700">{field.label}{field.required && <span className="text-rose-600"> *</span>}</legend>
      <div className={cx('flex flex-wrap gap-2', field.type === 'rating' && 'gap-2.5')}>
        {options.map(option => {
          const selected = field.type === 'checkboxes' ? list.includes(option) : text === option;
          return <label key={option} className={cx('relative flex cursor-pointer items-center rounded-xl border px-4 py-2.5 text-sm transition focus-within:ring-4 focus-within:ring-[var(--brand-primary)]/20',
            field.type === 'rating' && 'min-w-12 justify-center font-semibold',
            selected ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)] text-[var(--brand-primary)]' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50')}>
            <input className="absolute inset-0 h-full w-full cursor-pointer opacity-0" type={field.type === 'checkboxes' ? 'checkbox' : 'radio'} name={field.id} value={option} checked={selected}
              onChange={event => onChange(field.type === 'checkboxes' ? (event.target.checked ? [...list, option] : list.filter(v => v !== option)) : option)}/>
            {option}
          </label>;
        })}
      </div>
      {field.type === 'rating' && <p className="mt-1.5 flex justify-between text-[11px] text-slate-400" aria-hidden="true"><span>Poor</span><span>Excellent</span></p>}
      {message}
    </fieldset>;
  }

  if (field.type === 'consent') {
    return <div data-field={field.id}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm text-slate-600">
        <input {...common} type="checkbox" checked={text === 'yes'} onChange={event => onChange(event.target.checked ? 'yes' : '')} className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[var(--brand-primary)]"/>
        <span>{field.label}{field.required && <span className="text-rose-600"> *</span>}</span>
      </label>
      {message}
    </div>;
  }

  let input: ReactNode;
  if (field.type === 'textarea') {
    input = <textarea {...common} value={text} maxLength={field.max ?? 5000} placeholder={field.placeholder} onChange={e => onChange(e.target.value)}
      className={cx(control, 'max-h-[16lh] min-h-[5lh] resize-none [field-sizing:content]')}/>;
  } else if (field.type === 'select') {
    input = <select {...common} value={text} onChange={e => onChange(e.target.value)} className={control}>
      <option value="">{field.placeholder || 'Choose an option'}</option>
      {(field.options ?? []).map(option => <option key={option} value={option}>{option}</option>)}
    </select>;
  } else {
    const kind = {text: 'text', email: 'email', phone: 'tel', number: 'number', date: 'date'}[field.type as 'text'];
    const autoComplete = field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : field.id === 'name' ? 'name' : undefined;
    input = <input {...common} type={kind} value={text} placeholder={field.placeholder} autoComplete={autoComplete} onChange={e => onChange(e.target.value)} className={control}
      {...(field.type === 'number' ? {inputMode: 'decimal' as const, step: 'any', min: field.min, max: field.max} : field.type === 'text' ? {maxLength: field.max ?? 200} : {})}/>;
  }

  return <div data-field={field.id}>
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{field.label}{field.required && <span className="text-rose-600"> *</span>}</label>
    {input}{message}
  </div>;
}

/* ---------- the form ---------- */

type Props = {
  form: PublicForm;
  context?: SubmitContext;
  /** Query-string values that prefill fields by id, e.g. ?item=5kVA. */
  params?: URLSearchParams;
  /** Show the form exactly as visitors will, without sending anything. */
  preview?: boolean;
};

export default function DynamicForm({form, context = {}, params, preview = false}: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const source = context.source ?? resolveFormSource(params);
  const [answers, setAnswers] = useState<Answers>(() => initialAnswers(form.fields, context, params, source));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const visible = useMemo(() => form.fields.filter(field => field.type !== 'hidden' && isVisible(field, form.fields, answers)), [form.fields, answers]);

  function update(id: string, value: AnswerValue) {
    setAnswers(current => ({...current, [id]: value}));
    if (errors[id]) setErrors(current => { const next = {...current}; delete next[id]; return next; });
  }

  function focusField(id: string) {
    formRef.current?.querySelector<HTMLElement>(`[data-field="${id}"] :is(input, select, textarea)`)?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || preview) return;
    // Spam trap: real visitors never see or fill this field. Pretend it worked.
    if ((new FormData(event.currentTarget).get('website') as string)?.length) { setDone(true); return; }

    const found = validateAnswers(form.fields, answers);
    setErrors(found);
    setFormError('');
    const firstId = form.fields.find(field => found[field.id])?.id;
    if (firstId) { focusField(firstId); return; }

    setBusy(true);
    try {
      await formsApi.submit(form.slug, {
        answers: cleanAnswers(form.fields, answers), page: window.location.pathname + window.location.search,
        service: context.service, item: context.item, source,
      });
      trackLead({type: form.slug, itemName: context.item ?? form.title});
      setDone(true);
      const target = safeFormRedirect(form.redirectUrl);
      if (target) window.setTimeout(() => window.location.assign(target), 1500);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (done) return <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center sm:p-8">
    <CheckCircle2 size={40} className="mx-auto text-emerald-600" aria-hidden="true"/>
    <h2 className="mt-4 font-display text-2xl font-bold text-slate-900">{form.successTitle}</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{form.successMessage}</p>
    <button type="button" onClick={() => {setAnswers(initialAnswers(form.fields, context, params, source)); setErrors({}); setDone(false);}}
      className="mt-5 text-sm font-semibold text-[var(--brand-primary)] hover:underline">Submit another response</button>
  </div>;

  const errorCount = Object.keys(errors).length;
  return <form ref={formRef} onSubmit={submit} noValidate className="grid gap-5">
    {errorCount > 0 && <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true"/>Please fix {errorCount === 1 ? '1 answer' : `${errorCount} answers`} highlighted below.
    </div>}
    {formError && <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true"/>{formError}</div>}

    {visible.map(field => <FieldView key={field.id} field={field} value={answers[field.id]} error={errors[field.id]} onChange={value => update(field.id, value)}/>)}

    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off"/></label></div>

    {form.purpose && <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500"><strong className="font-semibold text-slate-700">Why we ask: </strong>{form.purpose}</p>}

    <button type="submit" disabled={busy || preview} aria-busy={busy || undefined}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-primary-hover)] active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-60">
      {busy && <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true"/>}{busy ? 'Sending…' : form.submitLabel || 'Submit'}
    </button>
    {preview && <p className="-mt-2 text-center text-xs text-slate-400">Preview only. Nothing is sent.</p>}
  </form>;
}
