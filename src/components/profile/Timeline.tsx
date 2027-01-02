//src\profile\Timeline.tsx

import {useEffect, useId, useMemo, useState, type KeyboardEvent, type ReactNode} from 'react';
import {Link, useParams} from 'react-router-dom';
import {CalendarDays, Link2, MessageCircle, Pencil, Pin, Share2, SmilePlus, StickyNote, ThumbsUp, Trash2} from 'lucide-react';
import {posts, type BlogPost} from '../../blogData';
import {events} from '../../data';
import {owner} from './profileData';
import {LIMITS, makeNoteSlug, notePath, noteTitle, ProfileProvider, reactionMeta, reactionTypes, useProfile, type Comment, type Note, type ReactionType} from './ProfileProvider';
import {signInPath} from './profileSession';
import {Avatar, Card, ConfirmModal, ReadMore, cx, timeAgo} from './ui';

type EventItem = (typeof events)[number];
type Article = BlogPost & {publishedAt?: string};

type Item =
  | {kind: 'note'; key: string; targetId: string; at: number; note: Note}
  | {kind: 'article'; key: string; targetId: string; at: number; post: Article}
  | {kind: 'event'; key: string; targetId: string; at: number; event: EventItem};

type Filter = 'all' | 'note' | 'article' | 'event';

/** Items without a real date sort after dated ones. */
const UNDATED = -1e15;
const articleTime = (post: Article) => { const t = post.publishedAt ? Date.parse(post.publishedAt) : NaN; return Number.isFinite(t) ? t : UNDATED; };
const eventTime = (event: EventItem) => { const year = Number(event.year); return Number.isFinite(year) ? Date.UTC(year, 0, 1) : UNDATED; };
const byDate = (a: Comment, b: Comment) => a.createdAt.localeCompare(b.createdAt);
const itemOrder = (a: Item, b: Item) => {
  const pinnedA = a.kind === 'note' && a.note.pinned ? 1 : 0;
  const pinnedB = b.kind === 'note' && b.note.pinned ? 1 : 0;
  return pinnedB - pinnedA || b.at - a.at;
};

/* ---------- shared pieces ---------- */

function SignInPrompt({action}: {action: string}) {
  return <p role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
    <Link to={signInPath} className="font-semibold text-[var(--brand-primary)] hover:underline">Sign in</Link> to {action}.
  </p>;
}

/** Textarea that grows with its content. Enter sends (Shift+Enter adds a line) unless an IME is composing. */
function CommentForm({label, placeholder, submitLabel, name, onSubmit, onCancel, autoFocus}: {
  label: string; placeholder: string; submitLabel: string; name: string; onSubmit: (text: string) => boolean; onCancel?: () => void; autoFocus?: boolean;
}) {
  const [text, setText] = useState('');
  const id = useId();
  const send = () => { if (onSubmit(text)) setText(''); };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    if (!event.nativeEvent.isComposing) send();
  };
  return <form onSubmit={event => {event.preventDefault(); send();}} className="flex items-start gap-2">
    <Avatar name={name} size="sm" src={name === owner.name ? owner.avatar : undefined}/>
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="sr-only">{label}</label>
      <textarea id={id} autoFocus={autoFocus} value={text} maxLength={LIMITS.comment} onChange={event => setText(event.target.value)} onKeyDown={onKeyDown} placeholder={placeholder}
        className="block max-h-[10lh] min-h-[2.75rem] w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm [field-sizing:content] placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20"/>
      {(text.trim() || onCancel) && <div className="mt-2 flex items-center gap-2">
        <button type="submit" disabled={!text.trim()} className="rounded-full bg-[var(--brand-primary)] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-50">{submitLabel}</button>
        {onCancel && <button type="button" onClick={onCancel} className="rounded-full px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100">Cancel</button>}
      </div>}
    </div>
  </form>;
}

/* ---------- comments ---------- */

function CommentItem({comment, replies, targetId, isReply = false}: {comment: Comment; replies: Comment[]; targetId: string; isReply?: boolean}) {
  const {viewer, summaryOf, react, addComment, deleteComment} = useProfile();
  const [replying, setReplying] = useState(false);
  const likes = summaryOf(`comment:${comment.id}`);
  const canDelete = Boolean(viewer && (viewer.isOwner || viewer.id === comment.authorId));
  const isAuthor = comment.authorId === owner.id;

  return <li className="flex gap-2">
    <Avatar name={comment.authorName} src={isAuthor ? owner.avatar : undefined} size="sm"/>
    <div className="min-w-0 flex-1">
      <div className="rounded-2xl bg-slate-100 px-3.5 py-2.5">
        <p className="flex flex-wrap items-center gap-x-2 text-xs"><strong className="text-slate-900">{comment.authorName}</strong>
          {isAuthor && <span className="rounded bg-[var(--brand-tint)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--brand-primary)]">Author</span>}
          <span className="text-slate-400">{timeAgo(comment.createdAt)}</span></p>
        <ReadMore text={comment.text} limit={400} className="mt-1 text-[13px] leading-5 text-slate-700"/>
      </div>
      {viewer && <div className="mt-1 flex items-center gap-4 px-2 text-xs font-semibold text-slate-500">
        <button type="button" aria-pressed={likes.mine === 'like'} onClick={() => react(`comment:${comment.id}`, likes.mine ? null : 'like')}
          className={cx('hover:text-[var(--brand-primary)]', likes.mine && 'text-[var(--brand-primary)]')}>Like{likes.total > 0 && ` · ${likes.total}`}</button>
        {!isReply && <button type="button" aria-expanded={replying} onClick={() => setReplying(v => !v)} className="hover:text-[var(--brand-primary)]">Reply</button>}
        {canDelete && <button type="button" onClick={() => deleteComment(comment.id)} className="hover:text-rose-600">Delete</button>}
      </div>}
      {!viewer && likes.total > 0 && <p className="mt-1 px-2 text-xs text-slate-400">{likes.total} {likes.total === 1 ? 'like' : 'likes'}</p>}
      {replying && viewer && <div className="mt-3"><CommentForm autoFocus label={`Reply to ${comment.authorName}`} placeholder="Write a reply…" submitLabel="Reply" name={viewer.name}
        onCancel={() => setReplying(false)} onSubmit={text => { const ok = addComment(targetId, text, comment.id); if (ok) setReplying(false); return ok; }}/></div>}
      {replies.length > 0 && <ul className="mt-3 grid gap-3 border-l-2 border-slate-100 pl-3">{replies.map(reply => <CommentItem key={reply.id} comment={reply} replies={[]} targetId={targetId} isReply/>)}</ul>}
    </div>
  </li>;
}

function CommentSection({targetId}: {targetId: string}) {
  const {viewer, commentsOf, addComment} = useProfile();
  const [limit, setLimit] = useState(5);
  const all = commentsOf(targetId);
  const top = all.filter(c => !c.parentId).sort(byDate);
  return <div className="mt-3 grid gap-4 border-t border-slate-100 pt-4">
    {viewer
      ? <CommentForm label="Add a comment" placeholder="Add a comment…" submitLabel="Comment" name={viewer.name} onSubmit={text => addComment(targetId, text)}/>
      : <SignInPrompt action="join the conversation"/>}
    {top.length > 0 && <ul className="grid gap-4">
      {top.slice(0, limit).map(c => <CommentItem key={c.id} comment={c} targetId={targetId} replies={all.filter(r => r.parentId === c.id).sort(byDate)}/>)}
    </ul>}
    {top.length > limit && <button type="button" onClick={() => setLimit(l => l + 5)} className="justify-self-start text-xs font-semibold text-slate-500 hover:text-[var(--brand-primary)]">Load more comments ({top.length - limit})</button>}
  </div>;
}

/* ---------- reactions & actions ---------- */

function Engagement({targetId, anchor, expanded = false, sharePath}: {targetId: string; anchor: string; expanded?: boolean; sharePath?: string}) {
  const {viewer, summaryOf, commentsOf, react} = useProfile();
  const [open, setOpen] = useState(expanded);
  const [picker, setPicker] = useState(false);
  const [prompt, setPrompt] = useState(false);
  const [copied, setCopied] = useState(false);

  const summary = summaryOf(targetId);
  const commentCount = commentsOf(targetId).length;
  const mine = summary.mine;
  const choose = (type: ReactionType) => { react(targetId, mine === type ? null : type); setPicker(false); };
  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${sharePath ?? `/profile#${anchor}`}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  };

  const actionCls = 'flex flex-1 items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 sm:text-[13px]';

  return <div className="mt-3">
    <div className="relative flex items-center gap-1 border-t border-slate-100 pt-1">
      <div className="relative flex min-w-0 flex-1 items-center">
      {picker && <div role="group" aria-label="Choose a reaction" onKeyDown={event => event.key === 'Escape' && setPicker(false)}
        className="absolute bottom-full left-0 z-10 mb-2 flex gap-1 rounded-full border border-slate-200 bg-white p-1.5 shadow-lg">
        {reactionTypes.map(type => <button key={type} type="button" aria-label={reactionMeta[type].label} aria-pressed={mine === type} onClick={() => choose(type)}
          className={cx('grid h-10 w-10 place-items-center rounded-full text-xl transition hover:scale-125 hover:bg-slate-100', mine === type && 'bg-[var(--brand-tint)]')}>{reactionMeta[type].emoji}</button>)}
      </div>}
      <button type="button" aria-pressed={Boolean(mine)} onClick={() => viewer ? react(targetId, mine ? null : 'like') : setPrompt(true)}
        className={cx(actionCls, mine && 'text-[var(--brand-primary)]')}>
        {mine ? <span aria-hidden="true">{reactionMeta[mine].emoji}</span> : <ThumbsUp size={16} aria-hidden="true"/>}
        <span>{mine ? reactionMeta[mine].label : 'Like'}{summary.total > 0 && <span className="ml-1 text-slate-400">{summary.total}</span>}</span>
      </button>
      <button type="button" aria-label="Choose a reaction" aria-expanded={picker} onClick={() => viewer ? setPicker(v => !v) : setPrompt(true)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><SmilePlus size={16}/></button>
      </div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className={actionCls}><MessageCircle size={16} aria-hidden="true"/>Comment{commentCount > 0 && <span className="text-slate-400">{commentCount}</span>}</button>
      <button type="button" onClick={share} className={actionCls}>{copied ? <Link2 size={16} aria-hidden="true"/> : <Share2 size={16} aria-hidden="true"/>}<span role="status">{copied ? 'Link copied' : 'Share'}</span></button>
    </div>

    {prompt && !viewer && <div className="mt-2"><SignInPrompt action="react and comment"/></div>}
    {open && <CommentSection targetId={targetId}/>}
  </div>;
}

/* ---------- feed cards ---------- */

function CardShell({anchor, label, at, actions, children}: {anchor: string; label: string; at?: string; actions?: ReactNode; children: ReactNode}) {
  const {profile} = useProfile();
  return <article id={anchor} className="min-w-0 scroll-mt-24 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    <header className="flex items-start gap-3">
      <Avatar name={owner.name} src={owner.avatar} className="object-[50%_-30%]"/>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{owner.name}</p>
        <p className="truncate text-xs text-slate-500">{profile.headline}</p>
        <p className="mt-0.5 text-xs text-slate-400">{label}{at && <> · <time dateTime={at}>{timeAgo(at)}</time></>}</p>
      </div>
      {actions}
    </header>
    {children}
  </article>;
}

function NoteCard({note, detail = false}: {note: Note; detail?: boolean}) {
  const {viewer, editNote, deleteNote, toggleNotePin} = useProfile();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.text);
  const [deleting, setDeleting] = useState(false);
  const canEdit = Boolean(viewer?.isOwner);
  const anchor = `note-${note.id}`;
  const path = notePath({slug: note.slug || makeNoteSlug(note.text, note.id)});

  return <CardShell anchor={anchor} label={note.editedAt ? 'Note · edited' : 'Note'} at={note.createdAt} actions={canEdit && !editing && <div className="flex gap-1">
    <button type="button" aria-label={note.pinned ? 'Unpin note' : 'Pin note'} aria-pressed={Boolean(note.pinned)} onClick={() => toggleNotePin(note.id)} className={cx('grid h-8 w-8 place-items-center rounded-lg transition hover:bg-slate-100', note.pinned ? 'text-[var(--brand-primary)]' : 'text-slate-400 hover:text-slate-700')}><Pin size={15} fill={note.pinned ? 'currentColor' : 'none'}/></button>
    <button type="button" aria-label="Edit note" onClick={() => {setDraft(note.text); setEditing(true);}} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Pencil size={15}/></button>
    <button type="button" aria-label="Delete note" onClick={() => setDeleting(true)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15}/></button>
  </div>}>
    {editing
      ? <form className="mt-3" onSubmit={event => {event.preventDefault(); if (editNote(note.id, draft)) setEditing(false);}}>
        <label htmlFor={`edit-${note.id}`} className="sr-only">Edit note</label>
        <textarea id={`edit-${note.id}`} autoFocus value={draft} maxLength={LIMITS.note} onChange={event => setDraft(event.target.value)}
          className="block max-h-[16lh] min-h-[6lh] w-full resize-none rounded-xl border border-slate-200 p-3 text-sm [field-sizing:content] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20"/>
        <div className="mt-2 flex gap-2">
          <button type="submit" disabled={!draft.trim()} className="rounded-full bg-[var(--brand-primary)] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Save</button>
          <button type="button" onClick={() => setEditing(false)} className="rounded-full px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100">Cancel</button>
        </div>
      </form>
      : <>
        {note.pinned && <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-tint)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-primary)]"><Pin size={12} fill="currentColor" aria-hidden="true"/>Pinned</span>}
        {detail && <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-900">{noteTitle(note)}</h1>}
        <ReadMore text={note.text} className={cx('text-sm leading-6 text-slate-800', !detail && 'mt-3')}/>
        {!detail && <Link to={path} className="mt-3 inline-flex text-xs font-semibold text-[var(--brand-primary)] hover:underline">Open note</Link>}
      </>}
    <Engagement targetId={`note:${note.id}`} anchor={anchor} expanded={detail} sharePath={path}/>
    <ConfirmModal open={deleting} onClose={() => setDeleting(false)} title="Delete this note?" confirmLabel="Delete note" onConfirm={() => deleteNote(note.id)}>
      <p>This also removes its comments and reactions. It can’t be undone.</p>
    </ConfirmModal>
  </CardShell>;
}

function NoteDetailView() {
  const {slug = ''} = useParams();
  const {state} = useProfile();
  const note = state.notes.find(item => (item.slug || makeNoteSlug(item.text, item.id)) === slug);
  const description = note?.text.replace(/\s+/g, ' ').trim().slice(0, 160) ?? '';

  useEffect(() => {
    const previousTitle = document.title;
    const nextTitle = note ? `${noteTitle(note)} | ${owner.name}` : `Note not found | ${owner.name}`;
    document.title = nextTitle;

    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]') ?? Object.assign(document.createElement('meta'), {name: 'description'});
    const createdMeta = !meta.parentNode;
    const previousDescription = meta.getAttribute('content');
    if (createdMeta) document.head.appendChild(meta);
    if (description) meta.setAttribute('content', description);

    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? Object.assign(document.createElement('link'), {rel: 'canonical'});
    const createdCanonical = !canonical.parentNode;
    const previousCanonical = canonical.getAttribute('href');
    if (createdCanonical) document.head.appendChild(canonical);
    if (note) canonical.setAttribute('href', `${window.location.origin}${notePath(note)}`);

    return () => {
      document.title = previousTitle;
      if (previousDescription === null) meta.removeAttribute('content'); else meta.setAttribute('content', previousDescription);
      if (createdMeta) meta.remove();
      if (previousCanonical === null) canonical.removeAttribute('href'); else canonical.setAttribute('href', previousCanonical);
      if (createdCanonical) canonical.remove();
    };
  }, [description, note]);

  if (!note) return <div className="bg-[var(--brand-surface)]"><div className="mx-auto max-w-3xl px-4 py-16 sm:px-6"><Link to="/profile" className="text-sm font-semibold text-[var(--brand-primary)] hover:underline">Back to profile</Link><div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"><h1 className="font-display text-2xl font-bold text-slate-900">Note not found</h1><p className="mt-2 text-sm text-slate-500">This note may have been removed or is not available in this browser.</p></div></div></div>;

  const schema = {'@context': 'https://schema.org', '@type': 'Article', headline: noteTitle(note), description, datePublished: note.createdAt, dateModified: note.editedAt ?? note.createdAt, author: { '@type': 'Person', name: owner.name, url: owner.website }, mainEntityOfPage: `${window.location.origin}${notePath(note)}`};
  return <div className="bg-[var(--brand-surface)]"><script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(schema)}}/><div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-8"><Link to="/profile" className="text-sm font-semibold text-[var(--brand-primary)] hover:underline">Back to profile</Link><div className="mt-5"><NoteCard note={note} detail/></div></div></div>;
}

export function ProfileNotePage() {
  return <ProfileProvider><NoteDetailView/></ProfileProvider>;
}

function ArticleCard({post}: {post: Article}) {
  const anchor = `article-${post.slug}`;
  const at = post.publishedAt && Number.isFinite(Date.parse(post.publishedAt)) ? post.publishedAt : undefined;
  return <CardShell anchor={anchor} label="Article" at={at}>
    <Link to={`/blog/${post.slug}`} className="group mt-3 block overflow-hidden rounded-lg border border-slate-200 transition hover:border-[var(--brand-primary)]">
      <div className="h-24" style={{background: 'var(--brand-navy)'}} aria-hidden="true"/>
      <div className="p-4">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--brand-primary)]">{post.category}</p>
        <h3 className="mt-1 font-display text-base font-bold leading-snug text-slate-900 group-hover:underline">{post.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-500">{post.excerpt}</p>
        <p className="mt-3 text-xs font-semibold text-[var(--brand-primary)]">Read article →</p>
      </div>
    </Link>
    <Engagement targetId={`article:${post.slug}`} anchor={anchor}/>
  </CardShell>;
}

function EventCard({event}: {event: EventItem}) {
  const anchor = `event-${String(event.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  return <CardShell anchor={anchor} label={`Event · ${event.year}`}>
    <div className="mt-3 flex gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-white text-[var(--brand-primary)] shadow-sm"><CalendarDays size={20} aria-hidden="true"/></span>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{event.type} · {event.year}</p>
        <h3 className="mt-0.5 font-display text-base font-bold leading-snug text-slate-900">{event.title}</h3>
        {event.description && <ReadMore text={String(event.description)} limit={200} className="mt-1.5 text-xs leading-5 text-slate-600"/>}
      </div>
    </div>
    <Engagement targetId={`event:${event.title}`} anchor={anchor}/>
  </CardShell>;
}

/* ---------- composer ---------- */

function NoteComposer() {
  const {addNote} = useProfile();
  const [text, setText] = useState('');
  const id = useId();
  const submit = () => { if (addNote(text)) setText(''); };
  return <form onSubmit={event => {event.preventDefault(); submit();}} className="flex gap-3">
    <Avatar name={owner.name} src={owner.avatar}/>
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="sr-only">Write a note</label>
      <textarea id={id} value={text} maxLength={LIMITS.note} onChange={event => setText(event.target.value)}
        onKeyDown={event => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); submit(); } }}
        placeholder="Write a note…"
        className="block max-h-[16lh] min-h-[4lh] w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm [field-sizing:content] placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20"/>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-[11px] text-slate-400">{text.length}/{LIMITS.note} · Ctrl or ⌘ + Enter to add</p>
        <button type="submit" disabled={!text.trim()} className="rounded-full bg-[var(--brand-primary)] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-50">Add note</button>
      </div>
    </div>
  </form>;
}

/* ---------- timeline ---------- */

export default function Timeline({postsOnly = false}: {postsOnly?: boolean}) {
  const {state, viewer} = useProfile();
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(10);

  const feed = useMemo<Item[]>(() => {
    const articles = (posts as Article[]).map((post): Item => ({kind: 'article', key: `article-${post.slug}`, targetId: `article:${post.slug}`, at: articleTime(post), post}));
    if (postsOnly) return articles.sort(itemOrder);
    return [
      ...state.notes.map((note): Item => ({kind: 'note', key: `note-${note.id}`, targetId: `note:${note.id}`, at: Date.parse(note.createdAt), note})),
      ...articles,
      ...events.map((event): Item => ({kind: 'event', key: `event-${event.title}`, targetId: `event:${event.title}`, at: eventTime(event), event})),
    ].sort(itemOrder);
  }, [postsOnly, state.notes]);

  const counts: Record<Filter, number> = {
    all: feed.length, note: state.notes.length, article: posts.length, event: events.length,
  };
  const visible = postsOnly ? feed : feed.filter(item => filter === 'all' || item.kind === filter);

  const tabs: {value: Filter; label: string}[] = [{value: 'all', label: 'All'}, {value: 'note', label: 'Notes'}, {value: 'article', label: 'Articles'}, {value: 'event', label: 'Events'}];

  return <section id={postsOnly ? 'posts' : 'notes'} aria-labelledby="notes-heading" className="scroll-mt-24">
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="notes-heading" className="font-display text-lg font-bold tracking-tight text-slate-900">{postsOnly ? 'Posts' : 'Notes'}</h2>
          <p className="mt-1 text-xs text-slate-500">
            {postsOnly ? `Articles and updates from ${owner.name.split(' ')[0]}.` : viewer?.isOwner ? 'Only you can write notes. Signed-in members can react and comment.' : `Notes, articles and events from ${owner.name.split(' ')[0]}. Sign in to react and comment.`}
          </p>
        </div>
        {!postsOnly && <div role="group" aria-label="Filter the timeline" className="flex flex-wrap gap-1.5">
          {tabs.map(tab => <button key={tab.value} type="button" aria-pressed={filter === tab.value} onClick={() => {setFilter(tab.value); setLimit(10);}}
            className={cx('rounded-full border px-3.5 py-1.5 text-xs font-semibold transition', filter === tab.value ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50')}>
            {tab.label} <span className={filter === tab.value ? 'text-white/70' : 'text-slate-400'}>{counts[tab.value]}</span>
          </button>)}
        </div>}
      </div>
      {!postsOnly && viewer?.isOwner && <div className="mt-5 border-t border-slate-100 pt-5"><NoteComposer/></div>}
    </Card>

    <div className="mt-4 grid gap-4">
      {visible.slice(0, limit).map(item => item.kind === 'note' ? <NoteCard key={item.key} note={item.note}/>
        : item.kind === 'article' ? <ArticleCard key={item.key} post={item.post}/>
        : <EventCard key={item.key} event={item.event}/>)}
      {!visible.length && <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <StickyNote className="mx-auto text-slate-300" size={28} aria-hidden="true"/>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">{filter === 'note' ? 'No notes yet.' : 'Nothing here yet.'}</h3>
        <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">{filter === 'note' && viewer?.isOwner ? 'Write your first note above.' : 'New updates will appear here.'}</p>
      </div>}
      {visible.length > limit && <button type="button" onClick={() => setLimit(l => l + 10)} className="justify-self-center rounded-full border border-slate-200 bg-white px-6 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50">Show more ({visible.length - limit})</button>}
    </div>
  </section>;
}
