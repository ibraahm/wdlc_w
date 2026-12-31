// Starting points for a new page. Each is an ordinary document: once the page
// exists, everything in it can be changed or removed in the builder.

import type { PageDocument } from '@wdlc/shared/pages/blocks';
import { withFreshIds } from './document';

export type PageTemplate = { id: string; name: string; description: string; build: (title: string) => PageDocument };

const doc = (blocks: PageDocument) => withFreshIds(blocks);

export const PAGE_TEMPLATES: PageTemplate[] = [
  {
    id: 'blank',
    name: 'Blank',
    description: 'Just the page title. Build the rest yourself.',
    build: (title) => doc([
      { id: 'a', type: 'hero', title },
      { id: 'b', type: 'section', layout: 'one', columns: [[{ id: 'c', type: 'text', style: 'body', html: '<p>Write here.</p>' }]] },
    ]),
  },
  {
    id: 'standard',
    name: 'Standard page',
    description: 'Title, an opening paragraph, text with headings, and a closing band.',
    build: (title) => doc([
      { id: 'a', type: 'hero', title, subtitle: 'A sentence that says what this page is for.' },
      {
        id: 'b', type: 'section', layout: 'one',
        columns: [[
          { id: 'c', type: 'text', style: 'lead', html: '<p>Open with the one thing a reader should take away.</p>' },
          { id: 'd', type: 'text', style: 'prose', html: '<h2>First heading</h2><p>Explain it in plain words.</p><h2>Second heading</h2><p>Add the detail a reader needs next.</p>' },
        ]],
      },
      { id: 'e', type: 'cta', heading: 'Questions?', subtext: 'Our team can help.', buttons: [{ label: 'Contact us', href: '/us/support/contact' }] },
    ]),
  },
  {
    id: 'notice',
    name: 'Notice',
    description: 'A short announcement: what is happening, what to do, who to call.',
    build: (title) => doc([
      { id: 'a', type: 'hero', eyebrow: 'Notice', title, subtitle: 'What is happening, in one sentence.' },
      {
        id: 'b', type: 'section', layout: 'one',
        columns: [[
          { id: 'c', type: 'callout', variant: 'gold', width: 'narrow', html: 'The one thing readers must know.' },
          { id: 'd', type: 'text', style: 'body', html: '<p>Say what changes, from when, and what customers should do.</p>' },
          { id: 'e', type: 'facts', width: 'narrow', rows: [{ label: 'Phone', value: '<a href="tel:{{company.tollFree}}">{{company.tollFree}}</a>' }, { label: 'Email', value: '<a href="mailto:{{company.email}}">{{company.email}}</a>' }] },
        ]],
      },
    ]),
  },
  {
    id: 'questions',
    name: 'Questions and answers',
    description: 'A list of questions that open to show their answers.',
    build: (title) => doc([
      { id: 'a', type: 'hero', title, subtitle: 'Answers to what customers ask most.' },
      {
        id: 'b', type: 'section', layout: 'split', title: 'Common questions',
        columns: [[{ id: 'c', type: 'accordion', items: [{ q: 'A question customers ask?', a: '<p>The answer, in a sentence or two.</p>' }, { q: 'Another question?', a: '<p>Its answer.</p>' }, { q: 'A third question?', a: '<p>Its answer.</p>' }] }]],
      },
      { id: 'd', type: 'cta', heading: 'Still need help?', buttons: [{ label: 'Contact us', href: '/us/support/contact' }] },
    ]),
  },
  {
    id: 'landing',
    name: 'Landing page',
    description: 'Title with buttons, licence facts, three reasons, steps and a closing band.',
    build: (title) => doc([
      { id: 'a', type: 'hero', eyebrow: 'World Direct Link', title, subtitle: 'Say who this is for and what they get.', buttons: [{ label: 'Find an Agent', href: '/us/find-an-agent' }, { label: 'Contact us', href: '/us/support/contact', style: 'secondary' }] },
      { id: 'b', type: 'module', module: 'proof-bar' },
      {
        id: 'c', type: 'section', layout: 'one', eyebrow: 'Why us', title: 'Three reasons',
        columns: [[{ id: 'd', type: 'cards', columns: 3, items: [{ title: 'Licensed', html: 'State-licensed in {{licenses.count}} U.S. jurisdictions.' }, { title: 'In person', html: 'Every transfer is completed at an authorized agent.' }, { title: 'Nothing hidden', html: 'Fees and rates shown in writing before you pay.' }] }]],
      },
      {
        id: 'e', type: 'section', layout: 'one', background: 'muted', eyebrow: 'How it works', title: 'Three steps',
        columns: [[{ id: 'f', type: 'steps', columns: true, items: [{ title: 'Bring your ID', body: 'A valid government photo ID and your receiver’s details.' }, { title: 'Review and pay', body: 'See the fee, rate and amount delivered before you pay.' }, { title: 'Share the reference', body: 'Your receiver collects with it and their ID.' }] }]],
      },
      { id: 'g', type: 'cta', heading: 'Ready to send money?', buttons: [{ label: 'Find an Agent', href: '/us/find-an-agent' }] },
    ]),
  },
];

export const pageTemplate = (id: string) => PAGE_TEMPLATES.find((t) => t.id === id) ?? PAGE_TEMPLATES[0];
