'use client';

import { useInlineEditor } from '@/lib/use-inline-editor';
import { useState } from 'react';
import type { NewsPost, NewsPostInput } from '@/features/news/types';
import { createNewsPostAction, updateNewsPostAction, deleteNewsPostAction } from '@/features/news/actions';
import { ErrorBox, PageHeader, type PageHead } from '@/components/page';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Badge, type Tone } from '@/components/ui/Status';
import { FROM_MD, Table } from '@/components/ui/Table';
import { formatNumericDate } from '@/lib/format';

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const EMPTY: NewsPostInput = {
  title: '',
  slug: '',
  category: 'NEWS',
  summary: '',
  body: '',
  author: '',
  status: 'DRAFT',
  publishedAt: null,
};

function PostForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial: NewsPostInput;
  submitLabel: string;
  busy: boolean;
  onSubmit: (data: NewsPostInput) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<NewsPostInput>(initial);

  function set<K extends keyof NewsPostInput>(key: K, value: NewsPostInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleTitleChange(title: string) {
    setForm((f) => ({
      ...f,
      title,
      slug: f.slug && f.slug !== slugify(f.title || '') ? f.slug : slugify(title),
    }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.slug.trim()) return;
    onSubmit(form);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Title *" value={form.title} onChange={(e) => handleTitleChange(e.target.value)} placeholder="Post title" required />
        <Field
          label="Slug *"
          controlClassName="font-mono"
          value={form.slug}
          onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
          placeholder="url-friendly-slug"
          required
        />
        <Field as="select" label="Category" value={form.category} onChange={(e) => set('category', e.target.value)}>
          <option value="NEWS">News</option>
          <option value="PRESS">Press Release</option>
        </Field>
        <Field as="select" label="Status" value={form.status} onChange={(e) => set('status', e.target.value)}>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
        </Field>
        <Field label="Author" value={form.author || ''} onChange={(e) => set('author', e.target.value)} placeholder="Author name" />
        <Field
          label="Publish date"
          type="date"
          value={form.publishedAt ? form.publishedAt.slice(0, 10) : ''}
          onChange={(e) => set('publishedAt', e.target.value ? e.target.value : null)}
        />
      </div>
      <Field
        label="Summary (shown in listing)"
        value={form.summary || ''}
        onChange={(e) => set('summary', e.target.value)}
        placeholder="One-paragraph summary for the listing page"
      />
      <Field as="textarea"
        label="Body (HTML or plain text)"
        controlClassName="font-mono"
        value={form.body || ''}
        onChange={(e) => set('body', e.target.value)}
        placeholder="Full article content…"
        rows={10}
      />
      <Field label="Image URL (optional)" value={form.imageUrl || ''} onChange={(e) => set('imageUrl', e.target.value)} placeholder="https://…" />
      <div className="form-actions">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

const CATEGORY_LABEL: Record<string, string> = { NEWS: 'News', PRESS: 'Press Release' };
const STATUS: Record<string, { label: string; tone: Tone }> = {
  PUBLISHED: { label: 'Published', tone: 'success' },
  DRAFT: { label: 'Draft', tone: 'neutral' },
};

export default function NewsManager({ posts, head }: { posts: NewsPost[]; head: PageHead }) {
  const editor = useInlineEditor();
  const { pending: isPending, error, creating, editingId } = editor;

  function handleCreate(data: NewsPostInput) {
    editor.create(() => createNewsPostAction(data));
  }

  function handleUpdate(id: string, data: NewsPostInput) {
    editor.update(() => updateNewsPostAction(id, data));
  }

  function handleDelete(id: string, title: string) {
    void editor.remove(
      { title: 'Delete post', message: `Delete "${title}"? This cannot be undone.`, confirmLabel: 'Delete' },
      () => deleteNewsPostAction(id),
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader {...head} actions={!creating && <Button onClick={editor.startCreating}>New post</Button>} />
      <ErrorBox>{error}</ErrorBox>

      {creating && (
        <Card title="New post">
          <PostForm initial={EMPTY} submitLabel="Create post" busy={isPending} onSubmit={handleCreate} onCancel={editor.cancelCreating} />
        </Card>
      )}

      {posts.length === 0 ? (
        !creating && <EmptyState title="No posts yet" description="Create a news article or press release to show it on the public site." />
      ) : (
        <Card flush>
          <Table
            stack
            caption="News posts"
            columns={[{ label: 'Post' }, { label: 'Category', className: FROM_MD }, { label: 'Status' }, { label: 'Actions', className: 'text-right' }]}
          >
            {posts.map((post) =>
              editingId === post.id ? (
                <tr key={post.id} className="row-panel">
                  <td colSpan={4}>
                    <PostForm
                      initial={{
                        title: post.title,
                        slug: post.slug,
                        category: post.category,
                        summary: post.summary,
                        body: post.body,
                        author: post.author,
                        imageUrl: post.imageUrl,
                        status: post.status,
                        publishedAt: post.publishedAt ?? null,
                      }}
                      submitLabel="Save changes"
                      busy={isPending}
                      onSubmit={(data) => handleUpdate(post.id, data)}
                      onCancel={editor.cancelEditing}
                    />
                  </td>
                </tr>
              ) : (
                <tr key={post.id}>
                  <td className="sm:w-full sm:max-w-0">
                    <div className="cell-title truncate">{post.title}</div>
                    <div className="cell-sub truncate">
                      {[`/${post.slug}`, post.author, post.publishedAt && formatNumericDate(post.publishedAt)].filter(Boolean).join(' · ')}
                    </div>
                    {post.summary && <div className="cell-sub truncate">{post.summary}</div>}
                  </td>
                  <td className={`${FROM_MD} whitespace-nowrap`}>{CATEGORY_LABEL[post.category] ?? post.category}</td>
                  <td><Badge tone={STATUS[post.status]?.tone}>{STATUS[post.status]?.label ?? post.status}</Badge></td>
                  <td className="text-right whitespace-nowrap">
                    <div className="row-actions">
                      <Button variant="secondary" size="sm" onClick={() => editor.startEditing(post.id)}>Edit</Button>
                      <Button variant="quiet" size="sm" destructive onClick={() => handleDelete(post.id, post.title)} disabled={isPending}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ),
            )}
          </Table>
        </Card>
      )}
    </div>
  );
}
