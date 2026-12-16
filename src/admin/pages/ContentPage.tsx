//src\admin\pages\ContentPage.tsx

import {useState, type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {Pencil, Plus, Trash2} from 'lucide-react';
import {useAdmin} from '../AdminProvider';
import type {AdminPost, PostStatus} from '../adminData';
import {Badge, Button, ConfirmModal, EmptyState, Field, Modal, PageHeader, Pills, TableWrap, Td, Th, cx, inputCls, shortDate} from '../ui';

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function PostForm({existing, taken, onSave, onCancel}: {existing?: AdminPost; taken: Set<string>; onSave: (post: AdminPost) => void; onCancel: () => void}) {
  const [title, setTitle] = useState(existing?.title ?? '');
  const [category, setCategory] = useState(existing?.category ?? '');
  const [excerpt, setExcerpt] = useState(existing?.excerpt ?? '');
  const [status, setStatus] = useState<PostStatus>(existing?.status ?? 'draft');
  const [error, setError] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return setError('Add a title.');
    if (!category.trim()) return setError('Add a category.');
    let slug = existing?.slug ?? (slugify(title) || 'post');
    if (!existing) for (let n = 2; taken.has(slug); n++) slug = `${slugify(title) || 'post'}-${n}`;
    onSave({slug, title: title.trim(), category: category.trim(), excerpt: excerpt.trim(), status, updatedAt: existing?.updatedAt ?? new Date().toISOString()});
  }

  return <form onSubmit={submit} className="grid gap-4" noValidate>
    <Field label="Title" htmlFor="post-title"><input id="post-title" data-autofocus className={inputCls} value={title} onChange={e => setTitle(e.target.value)} maxLength={140}/></Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Category" htmlFor="post-category"><input id="post-category" className={inputCls} value={category} onChange={e => setCategory(e.target.value)} maxLength={60}/></Field>
      <Field label="Status" htmlFor="post-status">
        <select id="post-status" className={`${inputCls} capitalize`} value={status} onChange={e => setStatus(e.target.value as PostStatus)}><option value="draft">Draft</option><option value="published">Published</option></select>
      </Field>
    </div>
    <Field label="Excerpt" htmlFor="post-excerpt" hint="One or two sentences shown on the blog list."><textarea id="post-excerpt" rows={3} className={inputCls} value={excerpt} onChange={e => setExcerpt(e.target.value)} maxLength={300}/></Field>
    <p role="alert" className={cx('min-h-5 text-xs font-medium text-rose-600', !error && 'invisible')}>{error || ' '}</p>
    <div className="flex justify-end gap-2"><Button onClick={onCancel}>Cancel</Button><Button type="submit" variant="primary">{existing ? 'Save changes' : 'Create post'}</Button></div>
  </form>;
}

export default function ContentPage() {
  const {state, dispatch} = useAdmin();
  const [status, setStatus] = useState<PostStatus | 'all'>('all');
  const [editing, setEditing] = useState<AdminPost | 'new' | null>(null);
  const [deleting, setDeleting] = useState<AdminPost | null>(null);
  const visible = state.posts.filter(p => status === 'all' || p.status === status);

  return <>
    <PageHeader title="Content" description="Blog posts and insights. Publish when you are ready, or keep them as drafts."
      actions={<Button variant="primary" onClick={() => setEditing('new')}><Plus size={16} aria-hidden="true"/>New post</Button>}/>
    <div className="mb-4">
      <Pills label="Filter posts by status" value={status} onChange={setStatus}
        options={[{value: 'all', label: 'All', count: state.posts.length}, {value: 'published', label: 'Published', count: state.posts.filter(p => p.status === 'published').length}, {value: 'draft', label: 'Draft', count: state.posts.filter(p => p.status === 'draft').length}]}/>
    </div>

    {visible.length
      ? <TableWrap label={`Posts, ${visible.length} shown`} minWidth="min-w-[720px]">
        <thead><tr><Th>Title</Th><Th>Category</Th><Th>Status</Th><Th>Updated</Th><Th className="text-right"><span className="sr-only">Actions</span></Th></tr></thead>
        <tbody>{visible.map(post => <tr key={post.slug} className="hover:bg-slate-50/70">
          <Td className="max-w-[360px]"><span className="block font-medium text-slate-900">{post.title}</span><span className="block truncate text-xs text-slate-400">{post.excerpt}</span></Td>
          <Td>{post.category}</Td>
          <Td><Badge tone={post.status === 'published' ? 'green' : 'amber'}>{post.status}</Badge></Td>
          <Td className="whitespace-nowrap text-slate-500">{shortDate(post.updatedAt)}</Td>
          <Td className="text-right"><div className="inline-flex items-center gap-1">
            {post.status === 'published' && <Link to={`/blog/${post.slug}`} className="mr-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline">View</Link>}
            <button type="button" aria-label={`Edit ${post.title}`} onClick={() => setEditing(post)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Pencil size={15}/></button>
            <button type="button" aria-label={`Delete ${post.title}`} onClick={() => setDeleting(post)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15}/></button>
          </div></Td>
        </tr>)}</tbody>
      </TableWrap>
      : <EmptyState title="No posts here yet.">Create a post to start your next article.</EmptyState>}

    <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'New post' : 'Edit post'}>
      {editing !== null && <PostForm existing={editing === 'new' ? undefined : editing} taken={new Set(state.posts.map(p => p.slug))}
        onCancel={() => setEditing(null)} onSave={post => {dispatch({type: 'post/save', post}); setEditing(null);}}/>}
    </Modal>
    <ConfirmModal open={deleting !== null} onClose={() => setDeleting(null)} title="Delete this post?" confirmLabel="Delete post"
      onConfirm={() => deleting && dispatch({type: 'post/delete', slug: deleting.slug})}>
      <p><strong>{deleting?.title}</strong> will be removed. This can’t be undone, except by resetting the sample data.</p>
    </ConfirmModal>
  </>;
}
