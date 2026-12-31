// The live preview inside the page builder. The console (one origin) frames a
// page of the public site (another origin) and the two talk with postMessage:
// the console sends the document being edited, the canvas draws it with the
// site's real components and reports what the editor clicks.

import type { PageDocument } from './blocks';
import type { SiteId } from './paths';

/** The public-site page the console frames. */
export const CANVAS_PATH = '/builder-canvas';

/** The public-site page that shows a draft to whoever holds a preview link (?token=). */
export const PREVIEW_PATH = '/page-preview';
export const previewUrl = (siteUrl: string, token: string) => `${siteUrl.replace(/\/+$/, '')}${PREVIEW_PATH}?token=${encodeURIComponent(token)}`;

export const CANVAS_SOURCE = { builder: 'wdlc-builder', canvas: 'wdlc-canvas' } as const;

export type BuilderMessage = {
  source: typeof CANVAS_SOURCE.builder;
  type: 'render';
  site: SiteId;
  /** Key of the built-in page being edited, when it is one: its own coded parts can then be shown. */
  pageKey: string | null;
  blocks: PageDocument;
  selectedId: string | null;
  /** Scroll the selected element into view (it was picked in the console, not on the canvas). */
  reveal: boolean;
};

export type CanvasAction = 'up' | 'down' | 'duplicate' | 'delete' | 'add-below';

/** What the canvas tells the console. */
export type CanvasEvent =
  | { type: 'ready' }
  | { type: 'select'; id: string | null }
  | { type: 'action'; action: CanvasAction; id: string };

export type CanvasMessage = CanvasEvent & { source: typeof CANVAS_SOURCE.canvas };

export const isBuilderMessage = (data: unknown): data is BuilderMessage =>
  typeof data === 'object' && data !== null && (data as { source?: unknown }).source === CANVAS_SOURCE.builder;

export const isCanvasMessage = (data: unknown): data is CanvasMessage =>
  typeof data === 'object' && data !== null && (data as { source?: unknown }).source === CANVAS_SOURCE.canvas;
