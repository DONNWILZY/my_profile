//src\forms\FormPage.tsx

import {useEffect, type ReactNode} from 'react';
import {Link, useParams, useSearchParams} from 'react-router-dom';
import {Lock} from 'lucide-react';
import DynamicForm from './DynamicForm';
import {formAvailability, resolveFormSource} from './formLogic';
import {formsApi, useFormsData} from './formsApi';
import type {PublicForm} from './formTypes';

function Shell({children, narrow = true}: {children: ReactNode; narrow?: boolean}) {
  return <section className={`mx-auto w-full px-4 py-10 sm:py-14 ${narrow ? 'max-w-2xl' : ''}`}>{children}</section>;
}

function Closed({reason, title}: {reason: string; title: string}) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
    <Lock size={28} className="mx-auto text-slate-300" aria-hidden="true"/>
    <h2 className="mt-3 font-display text-xl font-bold text-slate-900">{title}</h2>
    <p className="mt-2 text-sm text-slate-500">{reason}</p>
    <Link to="/contact" className="mt-5 inline-block text-sm font-semibold text-[var(--brand-primary)] hover:underline">Contact us instead</Link>
  </div>;
}

/** Keeps a standalone form out of search results: these links are meant to be shared directly. */
function useNoIndex(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const meta = Object.assign(document.createElement('meta'), {name: 'robots', content: 'noindex,nofollow'});
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [active]);
}

/**
 * Standalone page at /f/:slug, for collecting data for a single purpose.
 * Links can carry context and prefill answers: /f/solar-quote?item=5kVA&source=whatsapp&name=Ada
 */
export default function FormPage() {
  const {slug = ''} = useParams();
  const [params] = useSearchParams();
  const {data: form, loading, error} = useFormsData(() => formsApi.getPublicForm(slug), [slug]);
  useNoIndex(true);

  useEffect(() => {
    if (!form) return;
    const previous = document.title;
    document.title = form.title;
    return () => { document.title = previous; };
  }, [form]);

  if (loading) return <Shell><p role="status" className="py-20 text-center text-sm text-slate-500">Loading form…</p></Shell>;
  if (error || !form) return <Shell><Closed title="Form not found" reason={error || 'This link may be wrong, or the form has been removed.'}/></Shell>;

  const availability = formAvailability(form);
  return <Shell>
    <header className="mb-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{form.title}</h1>
      {form.description && <p className="mt-2 text-[15px] leading-6 text-slate-500">{form.description}</p>}
    </header>
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      {availability.open
        ? <DynamicForm form={form} params={params} context={{service: params.get('service') ?? form.services[0], item: params.get('item') ?? undefined, source: resolveFormSource(params)}}/>
        : <Closed title="Not accepting responses" reason={availability.reason}/>}
    </div>
  </Shell>;
}

type ServiceFormProps = {
  /** Which service page this is on. Shows the first open form linked to that service in the admin. */
  service: string;
  /** Show this exact form instead (by its link name). */
  slug?: string;
  /** What the visitor was looking at, saved with the response (for example a project or course title). */
  item?: string;
  heading?: string;
  /** Shown when no form is linked to this service. Defaults to nothing. */
  fallback?: ReactNode;
  className?: string;
};

/** Drop this into any service page to show its linked form inline. */
export function ServiceForm({service, slug, item, heading, fallback = null, className}: ServiceFormProps) {
  const {data: form, loading} = useFormsData<PublicForm | null>(
    () => (slug ? formsApi.getPublicForm(slug) : formsApi.getFormForService(service)), [service, slug],
  );

  if (loading) return <p role="status" className="py-8 text-center text-sm text-slate-400">Loading form…</p>;
  if (!form) return <>{fallback}</>;

  const availability = formAvailability(form);
  return <section aria-labelledby={`form-${form.id}`} className={className ?? 'rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8'}>
    <h2 id={`form-${form.id}`} className="font-display text-2xl font-bold tracking-tight text-slate-900">{heading ?? form.title}</h2>
    {form.description && <p className="mb-6 mt-2 text-sm leading-6 text-slate-500">{form.description}</p>}
    {availability.open ? <DynamicForm form={form} context={{service, item, source: resolveFormSource(undefined, `service:${service}`)}}/> : <Closed title="Not accepting responses" reason={availability.reason}/>}
  </section>;
}
