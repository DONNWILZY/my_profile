//src\forms\formLogic.ts

import type {Answers, AnswerValue, FormField, FormSchema, PublicForm, SubmitContext} from './formTypes';

export const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const newId = () => (typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`);
export const newFieldId = (label: string) => `${slugify(label).replace(/-/g, '_').slice(0, 22) || 'field'}_${Math.random().toString(36).slice(2, 6)}`;

export const publicFormLink = (slug: string) => `${window.location.origin}/f/${slug}`;

export const answerText = (value: AnswerValue | undefined) => (Array.isArray(value) ? value.join('; ') : value ?? '');

const cleanSourceValue = (value: string | null | undefined) => {
  const cleaned = value?.trim().replace(/\s+/g, ' ');
  return cleaned ? cleaned.slice(0, 120) : undefined;
};

/** Resolve an explicit, campaign, referrer, or direct form source. */
export function resolveFormSource(params?: URLSearchParams, fallback = 'direct-link') {
  const query = params ?? (typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : undefined);
  const explicit = cleanSourceValue(query?.get('source'));
  if (explicit) return explicit;

  const utmSource = cleanSourceValue(query?.get('utm_source'));
  const utmMedium = cleanSourceValue(query?.get('utm_medium'));
  const utmCampaign = cleanSourceValue(query?.get('utm_campaign'));
  if (utmSource) return [utmSource, utmMedium, utmCampaign].filter(Boolean).join(' / ');

  if (typeof document !== 'undefined' && document.referrer) {
    try {
      const referrer = new URL(document.referrer);
      const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
      if (!currentOrigin || referrer.origin !== currentOrigin) return referrer.hostname.replace(/^www\./, '');
    } catch { /* ignore malformed referrers */ }
  }

  return cleanSourceValue(fallback) ?? 'direct-link';
}

const asList = (value: AnswerValue | undefined) => (Array.isArray(value) ? value : value ? [value] : []).map(v => v.trim()).filter(Boolean);

/** A field is visible when it has no condition, or its condition is met by an earlier, visible field. */
export function isVisible(field: FormField, fields: FormField[], answers: Answers, depth = 0): boolean {
  const condition = field.showIf;
  if (!condition) return true;
  if (depth > 10) return false;
  const source = fields.find(f => f.id === condition.field);
  if (!source || !isVisible(source, fields, answers, depth + 1)) return false;
  const list = asList(answers[condition.field]);
  const target = (condition.value ?? '').trim();
  switch (condition.op) {
    case 'filled': return list.length > 0;
    case 'equals': return list.includes(target);
    case 'not-equals': return !list.includes(target);
    case 'includes': return list.some(v => v.toLowerCase().includes(target.toLowerCase()));
  }
}

const phonePattern = /^[+()\d\s.-]{7,20}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validates only the fields that are currently visible. Returns {fieldId: message}. Run this on the server too. */
export function validateAnswers(fields: FormField[], answers: Answers) {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.type === 'hidden' || !isVisible(field, fields, answers)) continue;
    const raw = answers[field.id];
    const list = asList(raw);
    const text = Array.isArray(raw) ? '' : (raw ?? '').trim();
    const empty = field.type === 'checkboxes' ? list.length === 0 : field.type === 'consent' ? text !== 'yes' : text === '';

    if (empty) {
      if (field.required) errors[field.id] = field.type === 'consent' ? 'Please tick this box to continue.' : field.type === 'checkboxes' ? 'Choose at least one option.' : 'This field is required.';
      continue;
    }

    switch (field.type) {
      case 'text': case 'textarea': {
        const limit = field.max ?? (field.type === 'textarea' ? 5000 : 200);
        if (field.min && text.length < field.min) errors[field.id] = `Please write at least ${field.min} characters.`;
        else if (text.length > limit) errors[field.id] = `Please keep this under ${limit} characters.`;
        break;
      }
      case 'email': if (!emailPattern.test(text)) errors[field.id] = 'Enter a valid email address.'; break;
      case 'phone': if (!phonePattern.test(text) || text.replace(/\D/g, '').length < 7) errors[field.id] = 'Enter a valid phone number.'; break;
      case 'number': {
        const value = Number(text);
        if (!Number.isFinite(value)) errors[field.id] = 'Enter a number.';
        else if (field.min !== undefined && value < field.min) errors[field.id] = `Enter ${field.min} or more.`;
        else if (field.max !== undefined && value > field.max) errors[field.id] = `Enter ${field.max} or less.`;
        break;
      }
      case 'date': if (Number.isNaN(Date.parse(text))) errors[field.id] = 'Choose a valid date.'; break;
      case 'select': case 'radio': if (!(field.options ?? []).includes(text)) errors[field.id] = 'Choose one of the options.'; break;
      case 'checkboxes': if (list.some(v => !(field.options ?? []).includes(v))) errors[field.id] = 'Choose from the listed options.'; break;
      case 'rating': { const top = field.max ?? 5; const n = Number(text); if (!Number.isInteger(n) || n < 1 || n > top) errors[field.id] = `Choose a rating from 1 to ${top}.`; break; }
    }
  }
  return errors;
}

/** Keeps only visible fields' answers, trimmed. Hidden-by-condition answers are dropped. */
export function cleanAnswers(fields: FormField[], answers: Answers): Answers {
  const out: Answers = {};
  for (const field of fields) {
    if (!isVisible(field, fields, answers)) continue;
    const raw = answers[field.id];
    if (raw === undefined) continue;
    out[field.id] = Array.isArray(raw) ? raw.map(v => v.trim()).filter(Boolean) : raw.trim();
  }
  return out;
}

/** Starting values: hidden fields from context, then anything passed in the link (?fieldId=value). */
export function initialAnswers(fields: FormField[], context: SubmitContext, params?: URLSearchParams, source = context.source ?? resolveFormSource(params)): Answers {
  const answers: Answers = {};
  for (const field of fields) {
    if (field.type === 'hidden') {
      const fromContext = field.hiddenFrom === 'source'
        ? source
        : field.hiddenFrom && field.hiddenFrom !== 'custom'
          ? context[field.hiddenFrom]
          : undefined;
      answers[field.id] = fromContext ?? field.defaultValue ?? '';
      continue;
    }
    const fromLink = params?.get(field.id);
    if (fromLink !== null && fromLink !== undefined) answers[field.id] = field.type === 'checkboxes' ? fromLink.split(',').map(v => v.trim()).filter(Boolean) : fromLink;
    else answers[field.id] = field.type === 'checkboxes' ? [] : field.defaultValue ?? '';
  }
  return answers;
}

export function formAvailability(form: PublicForm, now = new Date()): {open: boolean; reason: string} {
  if (form.status === 'draft') return {open: false, reason: 'This form isn’t available yet.'};
  if (form.status === 'closed') return {open: false, reason: 'This form is no longer accepting responses.'};
  if (form.closesAt && new Date(`${form.closesAt}T23:59:59`) < now) return {open: false, reason: 'This form closed on ' + new Date(form.closesAt).toLocaleDateString('en-NG', {day: 'numeric', month: 'long', year: 'numeric'}) + '.'};
  if (form.maxResponses && form.responseCount >= form.maxResponses) return {open: false, reason: 'This form has reached its response limit.'};
  return {open: true, reason: ''};
}

/** Problems that stop a form being saved. Returns a list of messages. */
export function validateSchema(form: FormSchema, otherSlugs: string[]) {
  const problems: string[] = [];
  if (!form.title.trim()) problems.push('Give the form a title.');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) problems.push('The link name can only use lowercase letters, numbers and hyphens.');
  if (otherSlugs.includes(form.slug)) problems.push('Another form already uses that link name.');
  if (!form.fields.some(f => f.type !== 'hidden')) problems.push('Add at least one question.');
  if (!form.purpose.trim()) problems.push('Describe why you are collecting this data. It is shown to respondents.');
  if (form.redirectUrl && !/^(\/(?!\/)|https:\/\/)/.test(form.redirectUrl)) problems.push('The redirect must be a path on this site (like /thank-you) or an https link.');
  form.fields.forEach((field, index) => {
    const name = field.label.trim() || `Question ${index + 1}`;
    if (field.type !== 'hidden' && !field.label.trim()) problems.push(`Question ${index + 1} needs a label.`);
    if (hasOptionsType(field) && (field.options ?? []).filter(o => o.trim()).length < 2) problems.push(`“${name}” needs at least two options.`);
    if (field.showIf) {
      const position = form.fields.findIndex(f => f.id === field.showIf!.field);
      if (position < 0 || position >= index) problems.push(`“${name}” depends on a question that doesn’t come before it.`);
    }
  });
  return problems;
}

const hasOptionsType = (field: FormField) => field.type === 'select' || field.type === 'radio' || field.type === 'checkboxes';

/** Only allow redirects to this site or an https address. */
export function safeFormRedirect(url: string | undefined) {
  if (!url) return undefined;
  return /^(\/(?!\/)|https:\/\/)/.test(url) ? url : undefined;
}
