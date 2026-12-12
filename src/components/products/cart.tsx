//src\cart.tsx

import {createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode} from 'react';
import {useNavigate} from 'react-router-dom';
import {trackBeginCheckout} from './analytics';
import {products, toTrackItem, unitPrice, type Product} from './productCatalog';

type Stored = {slug: string; variant?: string; quantity: number};
type Key = Pick<Stored, 'slug' | 'variant'>;
type Action =
  | {type: 'add'; line: Stored}
  | ({type: 'set'} & Stored)
  | ({type: 'remove'} & Key)
  | {type: 'clear'};

export type CartItem = {product: Product; variant?: string; quantity: number; unit: number; total: number};

const KEY = 'cart-v1';
const find = (slug: string) => products.find(p => p.slug === slug);
const same = (a: Key, b: Key) => a.slug === b.slug && a.variant === b.variant;
const maxQuantity = (p: Product) => (p.kind === 'digital' ? 1 : Math.min(p.stock ?? 10, 10));
export const maxFor = maxQuantity;
const clamp = (p: Product, quantity: number) => Math.max(1, Math.min(maxQuantity(p), quantity));

function reducer(state: Stored[], action: Action): Stored[] {
  switch (action.type) {
    case 'add': {
      const product = find(action.line.slug);
      if (!product) return state;
      const index = state.findIndex(line => same(line, action.line));
      if (index === -1) return [...state, {...action.line, quantity: clamp(product, action.line.quantity)}];
      return state.map((line, i) => (i === index ? {...line, quantity: clamp(product, line.quantity + action.line.quantity)} : line));
    }
    case 'set': {
      const product = find(action.slug);
      if (!product) return state;
      return state.map(line => (same(line, action) ? {...line, quantity: clamp(product, action.quantity)} : line));
    }
    case 'remove':
      return state.filter(line => !same(line, action));
    case 'clear':
      return [];
  }
}

function load(): Stored[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(line => line && find(line.slug) && line.quantity > 0) : [];
  } catch {
    return [];
  }
}

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (product: Product, options?: {variant?: string; quantity?: number}) => void;
  setQuantity: (item: Pick<CartItem, 'variant'> & {product: Product}, quantity: number) => void;
  remove: (item: Pick<CartItem, 'variant'> & {product: Product}) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({children}: {children: ReactNode}) {
  const [lines, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* storage blocked */ }
  }, [lines]);

  const items = useMemo<CartItem[]>(() => lines.flatMap(line => {
    const product = find(line.slug);
    if (!product) return [];
    const unit = unitPrice(product, line.variant);
    return [{product, variant: line.variant, quantity: line.quantity, unit, total: unit * line.quantity}];
  }), [lines]);

  const add = useCallback<CartContextValue['add']>((product, options = {}) =>
    dispatch({type: 'add', line: {slug: product.slug, variant: options.variant, quantity: options.quantity ?? 1}}), []);
  const setQuantity = useCallback<CartContextValue['setQuantity']>((item, quantity) =>
    dispatch({type: 'set', slug: item.product.slug, variant: item.variant, quantity}), []);
  const remove = useCallback<CartContextValue['remove']>(item =>
    dispatch({type: 'remove', slug: item.product.slug, variant: item.variant}), []);
  const clear = useCallback(() => dispatch({type: 'clear'}), []);

  const value = useMemo<CartContextValue>(() => ({
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.total, 0),
    add, setQuantity, remove, clear,
  }), [items, add, setQuantity, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside <CartProvider>');
  return context;
}

/** Fires GA4 begin_checkout + Meta InitiateCheckout for the whole cart, then opens /checkout. */
export function useCheckout() {
  const {items} = useCart();
  const navigate = useNavigate();
  return useCallback(() => {
    trackBeginCheckout(items.map(item => toTrackItem(item.product, item.variant, item.quantity)));
    navigate('/checkout');
  }, [items, navigate]);
}
