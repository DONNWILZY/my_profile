//src\forms\formsApi.ts

import {useCallback, useEffect, useState} from 'react';
import {cleanAnswers, formAvailability, newId, validateAnswers} from './formLogic';
import {createFromTemplate} from './formTemplates';
import type {Answers, FormSchema, PublicForm, Submission, SubmissionStatus, SubmitContext} from './formTypes';

/**
 * Where forms and responses live:
 *   1. VITE_FORMS_API_URL set -> your server (createHttpFormsApi, adjust paths to match it)
 *   2. dev, or VITE_FORMS_MOCK=true -> this browser's storage (demo only: responses never leave the device)
 *   3. otherwise -> nothing is connected, so forms show as unavailable
 *
 * Your server must: validate every submission again (use validateAnswers), rate-limit the public endpoints,
 * and require an admin session for everything marked "admin" below.
 */
const apiUrl = import.meta.env.VITE_FORMS_API_URL as string | undefined;
export const isLocalForms = !apiUrl && (import.meta.env.DEV || import.meta.env.VITE_FORMS_MOCK === 'true');

export type FormSummary = FormSchema & {responseCount: number; newCount: number};

export interface FormsApi {
  // public
  getPublicForm(slug: string): Promise<PublicForm | null>;
  getFormForService(service: string): Promise<PublicForm | null>;
  submit(slug: string, payload: {answers: Answers; page: string} & SubmitContext): Promise<void>;
  // admin
  listForms(): Promise<FormSummary[]>;
  getForm(id: string): Promise<FormSchema | null>;
  saveForm(form: FormSchema): Promise<FormSchema>;
  deleteForm(id: string): Promise<void>;
  listSubmissions(formId: string): Promise<Submission[]>;
  setSubmissionStatus(id: string, status: SubmissionStatus): Promise<void>;
  deleteSubmission(id: string): Promise<void>;
}

/* ====================================================================== */
/* HTTP adapter                                                           */
/* ====================================================================== */

export function createHttpFormsApi(baseUrl: string): FormsApi {
  async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method, credentials: 'include',
        headers: body === undefined ? undefined : {'Content-Type': 'application/json'},
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new Error('We couldn’t reach the server. Check your connection and try again.');
    }
    if (response.status === 404) return null as T;
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message ?? 'Something went wrong. Please try again.');
    return data as T;
  }
  return {
    getPublicForm: slug => call(`/public/${encodeURIComponent(slug)}`),
    getFormForService: service => call(`/public/service/${encodeURIComponent(service)}`),
    submit: (slug, payload) => call<void>(`/public/${encodeURIComponent(slug)}/submissions`, 'POST', payload),
    listForms: () => call('/forms'),
    getForm: id => call(`/forms/${encodeURIComponent(id)}`),
    saveForm: form => call('/forms', 'PUT', form),
    deleteForm: id => call<void>(`/forms/${encodeURIComponent(id)}`, 'DELETE'),
    listSubmissions: formId => call(`/forms/${encodeURIComponent(formId)}/submissions`),
    setSubmissionStatus: (id, status) => call<void>(`/submissions/${encodeURIComponent(id)}`, 'PATCH', {status}),
    deleteSubmission: id => call<void>(`/submissions/${encodeURIComponent(id)}`, 'DELETE'),
  };
}

/* ====================================================================== */
/* Browser-storage demo backend                                           */
/* ====================================================================== */

type Db = {forms: FormSchema[]; submissions: Submission[]};
const KEY = 'forms.db.v1';
const CHANGE = 'forms-change';
const sleep = (ms = 250) => new Promise(resolve => window.setTimeout(resolve, ms));
const DAY = 86_400_000;

function seed(): Db {
  const now = Date.now();
  const make = (template: Parameters<typeof createFromTemplate>[0], overrides: Partial<FormSchema>) => ({...createFromTemplate(template, overrides), status: 'open' as const});
  const forms = [
    make('enquiry', {title: 'Project enquiry', slug: 'project-enquiry', services: ['software', 'marketing']}),
    make('quote', {title: 'Solar quote request', slug: 'solar-quote', services: ['solar']}),
    make('enquiry', {title: 'Speaking invitation', slug: 'speaking-invitation', services: ['speaking'], description: 'Invite me to speak at your event.', successTitle: 'Invitation received'}),
    make('feedback', {title: 'Share your feedback', slug: 'feedback'}),
  ];
  const byslug = (slug: string) => forms.find(form => form.slug === slug)!;
  const row = (slug: string, answers: Answers, ageDays: number, status: SubmissionStatus, context: SubmitContext = {}): Submission => ({
    id: newId(), formId: byslug(slug).id, formSlug: slug, answers, ...context, page: `/f/${slug}`, status, createdAt: new Date(now - ageDays * DAY).toISOString(),
  });
  const submissions = [
    row('project-enquiry', {name: 'Chidinma Okafor', email: 'chidinma.okafor@example.com', phone: '+234 800 000 1001', topic: 'A new project', budget: '₦2,000,000 – ₦5,000,000', message: 'We want an online store with payments for our electronics shop.', service: 'software', item: '', consent: 'yes'}, 0.4, 'new', {service: 'software'}),
    row('project-enquiry', {name: 'Yusuf Danjuma', email: 'yusuf.danjuma@example.com', topic: 'Marketing support', budget: 'Not sure yet', message: 'Looking for help growing our Instagram and WhatsApp sales this quarter.', service: 'marketing', item: '', consent: 'yes'}, 2, 'read', {service: 'marketing'}),
    row('solar-quote', {name: 'Amaka Eze', email: 'amaka.eze@example.com', phone: '+234 800 000 1003', location: 'Enugu, Enugu State', property: 'Home', goals: ['Backup during outages', 'Lower electricity costs'], appliances: '2 air conditioners, fridge, TV', visit: 'Yes', visitDate: new Date(now + 6 * DAY).toISOString().slice(0, 10), item: '5kVA Home Solar System', service: 'solar', consent: 'yes'}, 1, 'new', {service: 'solar', item: '5kVA Home Solar System'}),
    row('solar-quote', {name: 'Peter Okon', email: 'peter.okon@example.com', phone: '+234 800 000 1004', location: 'Uyo, Akwa Ibom State', property: 'Church, school or clinic', goals: ['Power a business'], visit: 'No, a quote is enough for now', item: '', service: 'solar', consent: 'yes'}, 5, 'read', {service: 'solar'}),
    row('speaking-invitation', {name: 'Emeka Nwosu', email: 'emeka.nwosu@example.com', topic: 'Something else', message: 'Invitation to give a keynote on digital adoption at our conference in March.', service: 'speaking', item: '', consent: 'yes'}, 3, 'new', {service: 'speaking'}),
    row('feedback', {rating: '5', source: 'Google', comment: 'Clear communication and the site loads fast now.', quote: 'yes'}, 4, 'read'),
    row('feedback', {rating: '4', source: 'A friend', comment: 'Great course outline, I’d like more examples.'}, 7, 'archived'),
  ];
  return {forms, submissions};
}

function readDb(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.forms) && Array.isArray(parsed?.submissions)) return parsed;
    }
  } catch { /* fall through to seed data */ }
  const fresh = seed();
  writeDb(fresh, false);
  return fresh;
}

function writeDb(db: Db, notify = true) {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage blocked */ }
  if (notify) window.dispatchEvent(new Event(CHANGE));
}

const toPublic = (db: Db, form: FormSchema): PublicForm => ({...form, responseCount: db.submissions.filter(s => s.formId === form.id).length});

function createLocalFormsApi(): FormsApi {
  return {
    async getPublicForm(slug) {
      await sleep(150);
      const db = readDb();
      const form = db.forms.find(f => f.slug === slug);
      return form && form.status !== 'draft' ? toPublic(db, form) : null;
    },

    async getFormForService(service) {
      await sleep(150);
      const db = readDb();
      const form = db.forms.find(f => f.status === 'open' && f.services.includes(service));
      return form ? toPublic(db, form) : null;
    },

    async submit(slug, payload) {
      await sleep(500);
      const db = readDb();
      const form = db.forms.find(f => f.slug === slug);
      if (!form) throw new Error('This form doesn’t exist any more.');
      const pub = toPublic(db, form);
      const availability = formAvailability(pub);
      if (!availability.open) throw new Error(availability.reason);
      const errors = validateAnswers(form.fields, payload.answers); // never trust the browser: check again here
      if (Object.keys(errors).length) throw new Error('Some answers need another look. Please review the form and try again.');
      db.submissions.unshift({
        id: newId(), formId: form.id, formSlug: form.slug, answers: cleanAnswers(form.fields, payload.answers),
        service: payload.service, item: payload.item, source: payload.source, page: payload.page.slice(0, 300), status: 'new', createdAt: new Date().toISOString(),
      });
      writeDb(db);
    },

    async listForms() {
      await sleep(150);
      const db = readDb();
      return db.forms.map(form => ({
        ...form,
        responseCount: db.submissions.filter(s => s.formId === form.id).length,
        newCount: db.submissions.filter(s => s.formId === form.id && s.status === 'new').length,
      }));
    },

    async getForm(id) {
      await sleep(100);
      return readDb().forms.find(f => f.id === id) ?? null;
    },

    async saveForm(form) {
      await sleep(250);
      const db = readDb();
      if (db.forms.some(f => f.slug === form.slug && f.id !== form.id)) throw new Error('Another form already uses that link name.');
      const saved = {...form, updatedAt: new Date().toISOString()};
      db.forms = db.forms.some(f => f.id === form.id) ? db.forms.map(f => (f.id === form.id ? saved : f)) : [saved, ...db.forms];
      writeDb(db);
      return saved;
    },

    async deleteForm(id) {
      await sleep(150);
      const db = readDb();
      db.forms = db.forms.filter(f => f.id !== id);
      db.submissions = db.submissions.filter(s => s.formId !== id);
      writeDb(db);
    },

    async listSubmissions(formId) {
      await sleep(150);
      return readDb().submissions.filter(s => s.formId === formId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async setSubmissionStatus(id, status) {
      const db = readDb();
      db.submissions = db.submissions.map(s => (s.id === id ? {...s, status} : s));
      writeDb(db);
    },

    async deleteSubmission(id) {
      const db = readDb();
      db.submissions = db.submissions.filter(s => s.id !== id);
      writeDb(db);
    },
  };
}

function createUnavailableApi(): FormsApi {
  const fail = () => Promise.reject(new Error('Forms aren’t connected yet.'));
  return {
    getPublicForm: () => Promise.resolve(null), getFormForService: () => Promise.resolve(null), submit: fail,
    listForms: fail, getForm: fail, saveForm: fail, deleteForm: fail, listSubmissions: fail, setSubmissionStatus: fail, deleteSubmission: fail,
  };
}

export const formsApi: FormsApi = apiUrl ? createHttpFormsApi(apiUrl) : isLocalForms ? createLocalFormsApi() : createUnavailableApi();

/* ====================================================================== */
/* Hook                                                                   */
/* ====================================================================== */

/** Loads data and reloads it when forms change (demo backend only) or `reload()` is called. */
export function useFormsData<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{data: T | undefined; loading: boolean; error: string}>({data: undefined, loading: true, error: ''});

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(() => {
    load().then(data => setState({data, loading: false, error: ''}))
      .catch(error => setState(prev => ({...prev, loading: false, error: error instanceof Error ? error.message : 'Something went wrong.'})));
  }, deps);

  useEffect(() => {
    setState(prev => ({...prev, loading: true}));
    run();
    if (!isLocalForms) return;
    window.addEventListener(CHANGE, run);
    return () => window.removeEventListener(CHANGE, run);
  }, [run]);

  return {...state, reload: run};
}
