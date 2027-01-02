//src\profile\ProfileProvider.tsx

import {createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode} from 'react';
import {owner} from './profileData';
import {useViewer, type Viewer} from './profileSession';

/**
 * Notes, comments and reactions are saved in this browser (localStorage), so they are NOT shared between
 * visitors yet. To go live, replace the dispatch calls below with API requests; the permission rules
 * (only the owner writes notes, only signed-in users comment or react) must be enforced on your server.
 */

export type ReactionType = 'like' | 'celebrate' | 'insightful' | 'love' | 'support';
export const reactionTypes: ReactionType[] = ['like', 'celebrate', 'insightful', 'love', 'support'];
export const reactionMeta: Record<ReactionType, {label: string; emoji: string}> = {
  like: {label: 'Like', emoji: '👍'},
  celebrate: {label: 'Celebrate', emoji: '👏'},
  insightful: {label: 'Insightful', emoji: '💡'},
  love: {label: 'Love', emoji: '❤️'},
  support: {label: 'Support', emoji: '🙌'},
};

export type Note = {id: string; slug: string; text: string; createdAt: string; editedAt?: string; pinned?: boolean};
export type Comment = {id: string; targetId: string; parentId: string | null; authorId: string; authorName: string; text: string; createdAt: string};
export type Reaction = {targetId: string; userId: string; type: ReactionType};
export type Intro = {headline: string; location: string; about: string};

type State = {version: 1; notes: Note[]; comments: Comment[]; reactions: Reaction[]; intro: Intro | null};

type Action =
  | {type: 'note/add'; note: Note}
  | {type: 'note/edit'; id: string; text: string; editedAt: string}
  | {type: 'note/pin'; id: string}
  | {type: 'note/delete'; id: string}
  | {type: 'comment/add'; comment: Comment}
  | {type: 'comment/delete'; id: string}
  | {type: 'react'; targetId: string; userId: string; reaction: ReactionType | null}
  | {type: 'intro'; intro: Intro};

const KEY = 'profile.timeline.v1';
export const LIMITS = {note: 2000, comment: 1000};

const slugPart = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64);
export const makeNoteSlug = (text: string, id: string) => `${slugPart(text.split(/\n/)[0]) || 'note'}-${slugPart(id).slice(0, 8) || 'entry'}`;
export const noteTitle = (note: Pick<Note, 'text'>) => note.text.split(/\n/)[0].trim().slice(0, 90) || 'Note';
export const notePath = (note: Pick<Note, 'slug'>) => `/profile/notes/${note.slug}`;

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'note/add':
      return {...state, notes: [action.note, ...state.notes]};
    case 'note/edit':
      return {...state, notes: state.notes.map(n => (n.id === action.id ? {...n, text: action.text, editedAt: action.editedAt} : n))};
    case 'note/pin':
      return {...state, notes: state.notes.map(n => (n.id === action.id ? {...n, pinned: !n.pinned} : n))};
    case 'note/delete': {
      const target = `note:${action.id}`;
      const gone = new Set(state.comments.filter(c => c.targetId === target).map(c => `comment:${c.id}`));
      return {
        ...state,
        notes: state.notes.filter(n => n.id !== action.id),
        comments: state.comments.filter(c => c.targetId !== target),
        reactions: state.reactions.filter(r => r.targetId !== target && !gone.has(r.targetId)),
      };
    }
    case 'comment/add':
      return {...state, comments: [...state.comments, action.comment]};
    case 'comment/delete': {
      const ids = new Set([action.id, ...state.comments.filter(c => c.parentId === action.id).map(c => c.id)]);
      return {
        ...state,
        comments: state.comments.filter(c => !ids.has(c.id)),
        reactions: state.reactions.filter(r => ![...ids].some(id => r.targetId === `comment:${id}`)),
      };
    }
    case 'react': {
      const rest = state.reactions.filter(r => !(r.targetId === action.targetId && r.userId === action.userId));
      return {...state, reactions: action.reaction ? [...rest, {targetId: action.targetId, userId: action.userId, type: action.reaction}] : rest};
    }
    case 'intro':
      return {...state, intro: action.intro};
  }
}

const empty = (): State => ({version: 1, notes: [], comments: [], reactions: [], intro: null});

function load(): State {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (parsed?.version === 1 && ['notes', 'comments', 'reactions'].every(key => Array.isArray(parsed[key]))) {
      const notes = parsed.notes.map((note: Partial<Note>) => {
        const id = typeof note.id === 'string' && note.id ? note.id : newId();
        const text = typeof note.text === 'string' ? note.text : '';
        return {...note, id, text, slug: typeof note.slug === 'string' && note.slug ? note.slug : makeNoteSlug(text, id), pinned: Boolean(note.pinned)};
      });
      return {...empty(), ...parsed, notes};
    }
  } catch { /* start fresh */ }
  return empty();
}

const newId = () => (typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`);

export type ReactionSummary = {total: number; counts: Partial<Record<ReactionType, number>>; mine?: ReactionType};

type Context = {
  state: State;
  viewer: Viewer | null;
  profile: Intro;
  addNote: (text: string) => boolean;
  editNote: (id: string, text: string) => boolean;
  toggleNotePin: (id: string) => void;
  deleteNote: (id: string) => void;
  addComment: (targetId: string, text: string, parentId?: string) => boolean;
  deleteComment: (id: string) => void;
  react: (targetId: string, type: ReactionType | null) => void;
  saveIntro: (intro: Intro) => boolean;
  commentsOf: (targetId: string) => Comment[];
  summaryOf: (targetId: string) => ReactionSummary;
};

const ProfileContext = createContext<Context | null>(null);

export function ProfileProvider({children}: {children: ReactNode}) {
  const viewer = useViewer();
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked: changes last for this visit */ }
  }, [state]);

  const addNote = useCallback((text: string) => {
    const value = text.trim().slice(0, LIMITS.note);
    if (!viewer?.isOwner || !value) return false;
    const id = newId();
    dispatch({type: 'note/add', note: {id, slug: makeNoteSlug(value, id), text: value, createdAt: new Date().toISOString(), pinned: false}});
    return true;
  }, [viewer]);

  const editNote = useCallback((id: string, text: string) => {
    const value = text.trim().slice(0, LIMITS.note);
    if (!viewer?.isOwner || !value) return false;
    dispatch({type: 'note/edit', id, text: value, editedAt: new Date().toISOString()});
    return true;
  }, [viewer]);

  const deleteNote = useCallback((id: string) => { if (viewer?.isOwner) dispatch({type: 'note/delete', id}); }, [viewer]);

  const toggleNotePin = useCallback((id: string) => { if (viewer?.isOwner) dispatch({type: 'note/pin', id}); }, [viewer]);

  const addComment = useCallback((targetId: string, text: string, parentId?: string) => {
    const value = text.trim().slice(0, LIMITS.comment);
    if (!viewer || !value) return false;
    // Replies are one level deep: replying to a reply attaches to the original comment.
    const parent = parentId ? state.comments.find(c => c.id === parentId) : undefined;
    dispatch({type: 'comment/add', comment: {
      id: newId(), targetId, parentId: parent ? parent.parentId ?? parent.id : null,
      authorId: viewer.id, authorName: viewer.name, text: value, createdAt: new Date().toISOString(),
    }});
    return true;
  }, [viewer, state.comments]);

  const deleteComment = useCallback((id: string) => {
    const comment = state.comments.find(c => c.id === id);
    if (comment && viewer && (viewer.isOwner || viewer.id === comment.authorId)) dispatch({type: 'comment/delete', id});
  }, [viewer, state.comments]);

  const react = useCallback((targetId: string, type: ReactionType | null) => {
    if (viewer) dispatch({type: 'react', targetId, userId: viewer.id, reaction: type});
  }, [viewer]);

  const saveIntro = useCallback((intro: Intro) => {
    if (!viewer?.isOwner) return false;
    dispatch({type: 'intro', intro: {headline: intro.headline.trim().slice(0, 120), location: intro.location.trim().slice(0, 80), about: intro.about.trim().slice(0, 2000)}});
    return true;
  }, [viewer]);

  const commentsOf = useCallback((targetId: string) => state.comments.filter(c => c.targetId === targetId), [state.comments]);

  const summaryOf = useCallback((targetId: string): ReactionSummary => {
    const items = state.reactions.filter(r => r.targetId === targetId);
    const counts: ReactionSummary['counts'] = {};
    items.forEach(r => { counts[r.type] = (counts[r.type] ?? 0) + 1; });
    return {total: items.length, counts, mine: viewer ? items.find(r => r.userId === viewer.id)?.type : undefined};
  }, [state.reactions, viewer]);

  const profile = useMemo<Intro>(() => state.intro ?? {headline: owner.headline, location: owner.location, about: owner.about}, [state.intro]);

  const value = useMemo<Context>(() => ({
    state, viewer, profile, addNote, editNote, deleteNote, toggleNotePin, addComment, deleteComment, react, saveIntro, commentsOf, summaryOf,
  }), [state, viewer, profile, addNote, editNote, deleteNote, toggleNotePin, addComment, deleteComment, react, saveIntro, commentsOf, summaryOf]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error('useProfile must be used inside <ProfileProvider>');
  return context;
}
