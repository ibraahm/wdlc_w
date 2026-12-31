'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { PAGE_TOKENS } from '@wdlc/shared/pages/tokens';
import { cx } from '@/components/ui/cx';
import { cleanHtml } from './rich-html';

// A small word-processor for a text field: bold, italic, links, and (when not
// `inline`) headings, lists and quotes. The browser's own editing does the
// work; what leaves this component has been through cleanHtml.

type Command = { label: string; title: string; run: () => void; className?: string };

const exec = (command: string, value?: string) => document.execCommand(command, false, value);

export const LINKS_LIST_ID = 'wdlc-page-links';

export function RichText({ value, onChange, inline = false, label }: {
  value: string;
  onChange: (html: string) => void;
  inline?: boolean;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const emitted = useRef(value);
  const range = useRef<Range | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const labelId = useId();

  // Write the value into the editor only when it changed from outside (undo,
  // another element selected): rewriting on our own edits would move the caret.
  useEffect(() => {
    const el = ref.current;
    if (el && value !== emitted.current) {
      el.innerHTML = value;
      emitted.current = value;
    }
  }, [value]);
  useEffect(() => {
    if (ref.current) ref.current.innerHTML = value;
    // Once, for the first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function emit() {
    const el = ref.current;
    if (!el) return;
    const html = cleanHtml(el.innerHTML, inline);
    emitted.current = html;
    onChange(html);
  }

  function command(run: () => void) {
    ref.current?.focus();
    run();
    emit();
  }

  function saveSelection() {
    const selection = window.getSelection();
    range.current = selection && selection.rangeCount && ref.current?.contains(selection.anchorNode) ? selection.getRangeAt(0).cloneRange() : null;
  }

  function restoreSelection() {
    ref.current?.focus();
    const selection = window.getSelection();
    if (range.current && selection) {
      selection.removeAllRanges();
      selection.addRange(range.current);
    }
  }

  function openLink() {
    saveSelection();
    const anchor = (window.getSelection()?.anchorNode?.parentElement)?.closest('a');
    setLink(anchor?.getAttribute('href') ?? '');
  }

  function applyLink(href: string | null) {
    restoreSelection();
    if (href) exec('createLink', href.trim());
    else exec('unlink');
    setLink(null);
    emit();
  }

  function paste(event: React.ClipboardEvent) {
    event.preventDefault();
    const html = event.clipboardData.getData('text/html');
    if (html) exec('insertHTML', cleanHtml(html, inline));
    else exec('insertText', event.clipboardData.getData('text/plain'));
    emit();
  }

  const format: Command[] = [
    { label: 'B', title: 'Bold', className: 'font-semibold', run: () => exec('bold') },
    { label: 'I', title: 'Italic', className: 'italic', run: () => exec('italic') },
  ];
  const blocks: Command[] = inline ? [] : [
    { label: 'H2', title: 'Heading', run: () => exec('formatBlock', 'h2') },
    { label: 'H3', title: 'Smaller heading', run: () => exec('formatBlock', 'h3') },
    { label: '¶', title: 'Ordinary paragraph', run: () => exec('formatBlock', 'p') },
    { label: '•', title: 'Bulleted list', run: () => exec('insertUnorderedList') },
    { label: '1.', title: 'Numbered list', run: () => exec('insertOrderedList') },
    { label: '”', title: 'Quote', run: () => exec('formatBlock', 'blockquote') },
  ];

  return (
    <div className="rich">
      <div className="rich-bar" role="toolbar" aria-label={`Formatting for ${label}`}>
        {[...format, ...blocks].map((c) => (
          <button key={c.title} type="button" title={c.title} aria-label={c.title} className={cx('rich-btn', c.className)} onMouseDown={(e) => e.preventDefault()} onClick={() => command(c.run)}>
            {c.label}
          </button>
        ))}
        <button type="button" title="Link" aria-label="Link" className="rich-btn underline" onMouseDown={(e) => e.preventDefault()} onClick={openLink}>Link</button>
        <select
          className="rich-select" aria-label="Insert a value the site keeps up to date" value=""
          onMouseDown={saveSelection}
          onChange={(e) => { const name = e.target.value; restoreSelection(); exec('insertText', `{{${name}}}`); emit(); }}
        >
          <option value="">Insert value…</option>
          {PAGE_TOKENS.map((t) => <option key={t.name} value={t.name}>{t.label} ({t.sample})</option>)}
        </select>
      </div>

      {link !== null && (
        <form className="rich-link" onSubmit={(e) => { e.preventDefault(); applyLink(link); }}>
          <input
            autoFocus className="input" aria-label="Link address" placeholder="/us/find-an-agent or https://…" list={LINKS_LIST_ID}
            value={link} onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') setLink(null); }}
          />
          <button type="submit" className="btn btn-primary btn-sm">Apply</button>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => applyLink(null)}>Remove</button>
        </form>
      )}

      <div
        ref={ref}
        className={cx('rich-text', inline && 'rich-text-inline')}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline={!inline}
        aria-labelledby={labelId}
        onFocus={() => { if (!inline) exec('defaultParagraphSeparator', 'p'); }}
        onInput={emit}
        onBlur={saveSelection}
        onPaste={paste}
        onKeyDown={(e) => { if (inline && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); exec('insertLineBreak'); emit(); } }}
      />
      <span id={labelId} className="sr-only">{label}</span>
    </div>
  );
}
