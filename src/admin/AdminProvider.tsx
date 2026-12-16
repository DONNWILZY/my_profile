//src\admin\AdminProvider.tsx

import {createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode} from 'react';
import {
  seedState, type AdminPost, type AdminProduct, type AdminSettings, type AdminState, type BookingStatus, type LeadStatus, type OrderStatus,
} from './adminData';

export type AdminAction =
  | {type: 'order/status'; id: string; status: OrderStatus}
  | {type: 'product/save'; product: AdminProduct}
  | {type: 'product/delete'; slug: string}
  | {type: 'product/stock'; slug: string; delta: number}
  | {type: 'lead/status'; id: string; status: LeadStatus}
  | {type: 'booking/status'; id: string; status: BookingStatus}
  | {type: 'post/save'; post: AdminPost}
  | {type: 'post/delete'; slug: string}
  | {type: 'settings'; settings: Partial<AdminSettings>}
  | {type: 'reset'};

const STORAGE_KEY = 'admin.dashboard.v1';

function reducer(state: AdminState, action: AdminAction): AdminState {
  const stamp = new Date().toISOString();
  switch (action.type) {
    case 'order/status':
      return {...state, orders: state.orders.map(o => (o.id === action.id ? {...o, status: action.status} : o))};
    case 'product/save': {
      const product = {...action.product, updatedAt: stamp};
      const exists = state.products.some(p => p.slug === product.slug);
      return {...state, products: exists ? state.products.map(p => (p.slug === product.slug ? product : p)) : [product, ...state.products]};
    }
    case 'product/delete':
      return {...state, products: state.products.filter(p => p.slug !== action.slug)};
    case 'product/stock':
      return {...state, products: state.products.map(p => (p.slug === action.slug && p.stock !== null ? {...p, stock: Math.max(0, p.stock + action.delta), updatedAt: stamp} : p))};
    case 'lead/status':
      return {...state, leads: state.leads.map(l => (l.id === action.id ? {...l, status: action.status} : l))};
    case 'booking/status':
      return {...state, bookings: state.bookings.map(b => (b.id === action.id ? {...b, status: action.status} : b))};
    case 'post/save': {
      const post = {...action.post, updatedAt: stamp};
      const exists = state.posts.some(p => p.slug === post.slug);
      return {...state, posts: exists ? state.posts.map(p => (p.slug === post.slug ? post : p)) : [post, ...state.posts]};
    }
    case 'post/delete':
      return {...state, posts: state.posts.filter(p => p.slug !== action.slug)};
    case 'settings':
      return {...state, settings: {...state.settings, ...action.settings}};
    case 'reset':
      return seedState();
  }
}

function load(): AdminState {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    const lists = ['products', 'orders', 'leads', 'bookings', 'posts'] as const;
    if (parsed?.version === 1 && lists.every(key => Array.isArray(parsed[key])) && parsed.settings && typeof parsed.settings === 'object') return parsed;
  } catch { /* fall through to sample data */ }
  return seedState();
}

type Value = {state: AdminState; dispatch: Dispatch<AdminAction>};
const AdminContext = createContext<Value | null>(null);

export function AdminProvider({children}: {children: ReactNode}) {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage blocked: changes last for this visit */ }
  }, [state]);

  const value = useMemo(() => ({state, dispatch}), [state]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) throw new Error('useAdmin must be used inside <AdminProvider>');
  return context;
}
