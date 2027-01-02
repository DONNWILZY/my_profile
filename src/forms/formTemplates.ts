//src\forms\formTemplates.ts

import {newId, slugify} from './formLogic';
import type {FormField, FormSchema} from './formTypes';

export type TemplateKey = 'blank' | 'enquiry' | 'quote' | 'feedback';

export const templateList: {key: TemplateKey; label: string; description: string}[] = [
  {key: 'blank', label: 'Blank form', description: 'Start from scratch and add your own questions.'},
  {key: 'enquiry', label: 'Project enquiry', description: 'Name, contact details, topic, budget and a message.'},
  {key: 'quote', label: 'Quote request', description: 'Location, property type, goals and a free site visit option.'},
  {key: 'feedback', label: 'Feedback', description: 'A rating, a comment and permission to quote.'},
];

const f = (field: FormField) => field;
const name = f({id: 'name', type: 'text', label: 'Full name', required: true, placeholder: 'Your full name'});
const email = f({id: 'email', type: 'email', label: 'Email address', required: true, placeholder: 'you@example.com'});
const phone = (required = false) => f({id: 'phone', type: 'phone', label: 'Phone number', required, help: 'Include your country code if you are outside Nigeria.'});
const service = f({id: 'service', type: 'hidden', label: 'Service', hiddenFrom: 'service'});
const item = f({id: 'item', type: 'hidden', label: 'Item or page', hiddenFrom: 'item'});
const submissionSource = f({id: 'submission_source', type: 'hidden', label: 'Submission source', hiddenFrom: 'source'});
const consent = (text: string) => f({id: 'consent', type: 'consent', label: text, required: true});

const bodies: Record<TemplateKey, Pick<FormSchema, 'title' | 'description' | 'purpose' | 'fields' | 'submitLabel' | 'successTitle' | 'successMessage'>> = {
  blank: {
    title: 'Untitled form', description: '', purpose: 'We use your answers to respond to you.',
    fields: [name, email, submissionSource], submitLabel: 'Submit', successTitle: 'Thank you', successMessage: 'We’ve received your response.',
  },
  enquiry: {
    title: 'Project enquiry', description: 'Tell us a little about what you have in mind.',
    purpose: 'We use your answers to reply to your enquiry and prepare for our conversation. We don’t share them.',
    fields: [
      name, email, phone(),
      f({id: 'topic', type: 'select', label: 'What do you need help with?', required: true, options: ['A new project', 'Improving an existing product', 'Marketing support', 'Something else']}),
      f({id: 'budget', type: 'select', label: 'Approximate budget', options: ['Under ₦500,000', '₦500,000 – ₦2,000,000', '₦2,000,000 – ₦5,000,000', 'Above ₦5,000,000', 'Not sure yet']}),
      f({id: 'message', type: 'textarea', label: 'Tell us more', required: true, min: 20, placeholder: 'What are you trying to achieve?'}),
      service, item, submissionSource, consent('I agree to be contacted about this enquiry.'),
    ],
    submitLabel: 'Send enquiry', successTitle: 'Enquiry received', successMessage: 'Thank you. We’ll get back to you shortly.',
  },
  quote: {
    title: 'Request a quote', description: 'Answer a few questions and we’ll prepare a quote for you.',
    purpose: 'We use your answers to size a system and prepare your quote, and to arrange a site visit if you ask for one.',
    fields: [
      name, email, phone(true),
      f({id: 'location', type: 'text', label: 'Where will it be installed?', required: true, placeholder: 'Town or area, and state'}),
      f({id: 'property', type: 'select', label: 'Type of property', required: true, options: ['Home', 'Shop or office', 'Church, school or clinic', 'Farm', 'Other']}),
      f({id: 'goals', type: 'checkboxes', label: 'What matters most?', required: true, options: ['Backup during outages', 'Replace my generator', 'Lower electricity costs', 'Power a business']}),
      f({id: 'appliances', type: 'textarea', label: 'Main appliances you want to run', placeholder: 'For example: 2 air conditioners, fridge, TV, pumping machine'}),
      f({id: 'visit', type: 'radio', label: 'Would you like a free site visit?', required: true, options: ['Yes', 'No, a quote is enough for now']}),
      f({id: 'visitDate', type: 'date', label: 'Preferred visit date', showIf: {field: 'visit', op: 'equals', value: 'Yes'}}),
      item, service, submissionSource, consent('I agree to be contacted about this quote.'),
    ],
    submitLabel: 'Request quote', successTitle: 'Quote request received', successMessage: 'Thank you. We’ll contact you to confirm the details.',
  },
  feedback: {
    title: 'Share your feedback', description: 'It takes about a minute, and it helps us improve.',
    purpose: 'We use your feedback to improve our services. We only quote you if you give permission.',
    fields: [
      f({id: 'rating', type: 'rating', label: 'How was your experience?', required: true}),
      f({id: 'source', type: 'select', label: 'How did you find us?', options: ['Google', 'Facebook or Instagram', 'WhatsApp', 'A friend', 'Other']}),
      f({id: 'comment', type: 'textarea', label: 'Anything you’d like to add?', placeholder: 'What went well? What could be better?'}),
      f({id: 'email', type: 'email', label: 'Email (optional)', help: 'Only if you’d like a reply.'}),
      f({id: 'quote', type: 'consent', label: 'You may quote my feedback, without my name.'}), submissionSource,
    ],
    submitLabel: 'Send feedback', successTitle: 'Thank you for your feedback', successMessage: 'We read every response.',
  },
};

export function createFromTemplate(key: TemplateKey, overrides: Partial<FormSchema> = {}): FormSchema {
  const body = bodies[key];
  const now = new Date().toISOString();
  return {
    id: newId(), slug: slugify(overrides.title ?? body.title), status: 'draft', services: [],
    ...JSON.parse(JSON.stringify(body)), createdAt: now, updatedAt: now, ...overrides,
  };
}
