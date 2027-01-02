//src\forms\formTypes.ts

export type FieldType =
  | 'text' | 'textarea' | 'email' | 'phone' | 'number' | 'date'
  | 'select' | 'radio' | 'checkboxes' | 'rating' | 'consent' | 'hidden';

export const fieldTypes: {type: FieldType; label: string; hint: string}[] = [
  {type: 'text', label: 'Short answer', hint: 'One line of text'},
  {type: 'textarea', label: 'Long answer', hint: 'A paragraph'},
  {type: 'email', label: 'Email', hint: 'Checked for a valid address'},
  {type: 'phone', label: 'Phone', hint: 'Checked for a valid number'},
  {type: 'number', label: 'Number', hint: 'Optional minimum and maximum'},
  {type: 'date', label: 'Date', hint: 'Date picker'},
  {type: 'select', label: 'Dropdown', hint: 'Pick one from a list'},
  {type: 'radio', label: 'Multiple choice', hint: 'Pick one, all options visible'},
  {type: 'checkboxes', label: 'Checkboxes', hint: 'Pick any number'},
  {type: 'rating', label: 'Rating', hint: '1 to 5'},
  {type: 'consent', label: 'Consent checkbox', hint: 'A statement to agree to'},
  {type: 'hidden', label: 'Hidden value', hint: 'Captured automatically, like the service, item, or source'},
];

export const hasOptions = (type: FieldType) => type === 'select' || type === 'radio' || type === 'checkboxes';

export type Condition = {field: string; op: 'equals' | 'not-equals' | 'includes' | 'filled'; value?: string};
export type HiddenSource = 'service' | 'item' | 'source' | 'custom';

export type FormField = {
  /** Stable id used as the key in every response. Never changes once created. */
  id: string;
  type: FieldType;
  label: string;
  help?: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
  /** Number fields: minimum value. Text fields: minimum length. */
  min?: number;
  /** Number fields: maximum value. Text fields: maximum length. Rating: top score (default 5). */
  max?: number;
  /** Hidden fields: where the value comes from. */
  hiddenFrom?: HiddenSource;
  defaultValue?: string;
  /** Only show (and validate) this field when the condition is met. */
  showIf?: Condition;
};

/** Services a form can be linked to. Add yours here and `<ServiceForm service="…"/>` picks them up. */
export const serviceOptions = [
  {key: 'software', label: 'Software development', path: '/software'},
  {key: 'marketing', label: 'Digital marketing', path: '/marketing'},
  {key: 'speaking', label: 'Speaking & workshops', path: '/speaking'},
  {key: 'courses', label: 'Courses', path: '/courses'},
  {key: 'digital-products', label: 'Digital products', path: '/digital-products'},
  {key: 'shop', label: 'Shop', path: '/shop'},
  {key: 'solar', label: 'Solar quotes', path: '/shop?kind=solar'},
] as const;

export type ServiceKey = (typeof serviceOptions)[number]['key'];
export const serviceLabel = (key: string) => serviceOptions.find(s => s.key === key)?.label ?? key;

export type FormStatus = 'draft' | 'open' | 'closed';

export type FormSchema = {
  id: string;
  /** Public link is /f/<slug>. */
  slug: string;
  title: string;
  description: string;
  /** Shown to respondents: why you are collecting this data and what you'll do with it. */
  purpose: string;
  status: FormStatus;
  /** Services this form appears on. Leave empty for a standalone form shared only by link. */
  services: string[];
  fields: FormField[];
  submitLabel: string;
  successTitle: string;
  successMessage: string;
  /** Optional: send people here after a successful submit (a path on this site or an https link). */
  redirectUrl?: string;
  /** Stop accepting responses after this date (YYYY-MM-DD). */
  closesAt?: string;
  maxResponses?: number;
  createdAt: string;
  updatedAt: string;
};

export type PublicForm = FormSchema & {responseCount: number};

export type AnswerValue = string | string[];
export type Answers = Record<string, AnswerValue>;

export type SubmissionStatus = 'new' | 'read' | 'archived';
export const submissionStatuses: SubmissionStatus[] = ['new', 'read', 'archived'];

export type Submission = {
  id: string;
  formId: string;
  formSlug: string;
  answers: Answers;
  /** Context captured when the form was opened. */
  service?: string;
  item?: string;
  source?: string;
  page: string;
  status: SubmissionStatus;
  createdAt: string;
};

/** Context saved with a response. `source` is inferred automatically when omitted. */
export type SubmitContext = {service?: string; item?: string; source?: string};
