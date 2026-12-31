// Each built-in page as the site ships it, written as a builder document. This
// is what the public site renders until someone publishes a change in the
// console, what the builder opens the first time, and what "Reset to original"
// goes back to.
//
// A page that has not been split into blocks is one module: its whole coded
// design. Splitting a page means writing its sections here as blocks, keeping
// as modules only the parts that need code.

import type { PageDocument } from '../blocks';
import { BUILT_IN_PAGES } from '../built-in';
import { bodyModuleKey } from '../modules';

const SPLIT: Record<string, PageDocument> = {};

export const DEFAULT_DOCUMENTS: Record<string, PageDocument> = Object.fromEntries(
  BUILT_IN_PAGES.map((p) => [p.key, SPLIT[p.key] ?? [{ id: 'body', type: 'module', module: bodyModuleKey(p.key) }]]),
);

export const defaultDocument = (pageKey: string): PageDocument => DEFAULT_DOCUMENTS[pageKey] ?? [];
