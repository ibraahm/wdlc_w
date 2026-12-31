import { createElement, type ComponentType, type ReactNode } from 'react';
import { pageModule } from '@wdlc/shared/pages/modules';
import HQMap from '@/components/HQMap';
import ProofBar from '@/components/ProofBar';

// The component behind each module key in packages/shared/src/pages/modules.ts:
// the parts of a page that are built in code. A builder document names them;
// this is where the site finds them.
//
// A page imports only the modules it can place - these, which any page may
// use, and its own (the *_MODULES map beside its components) - so its
// visitors are not sent the script of every form on the site. registry.tsx
// gathers them all for the builder's canvas and the draft preview.

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- components differ in their optional props
export type ModuleComponents = Record<string, ComponentType<any>>;

/** Modules any page may place, including pages made in the console. */
export const SHARED_MODULES: ModuleComponents = {
  'proof-bar': ProofBar,
  'hq-map': HQMap,
};

/**
 * Elements for the module keys a document places. A key the page may not use
 * (another built-in page's own part) or that has no component here is left
 * out, so nothing renders for it.
 */
export function moduleNodes(components: ModuleComponents, keys: string[], pageKey: string | null): Record<string, ReactNode> {
  const nodes: Record<string, ReactNode> = {};
  for (const key of new Set(keys)) {
    const entry = pageModule(key);
    const component = components[key];
    if (!entry || !component || (entry.page && entry.page !== pageKey)) continue;
    nodes[key] = createElement(component);
  }
  return nodes;
}
