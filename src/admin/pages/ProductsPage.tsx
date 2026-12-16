//src\admin\pages\ProductsPage.tsx

import {useState, type FormEvent} from 'react';
import {AlertTriangle, Ban, Boxes, Eye, Minus, Pencil, Plus, Trash2} from 'lucide-react';
import {formatPrice, kindLabels, type ProductKind} from '../../components/products/productCatalog';
import {useAdmin} from '../AdminProvider';
import type {AdminProduct, ProductStatus} from '../adminData';
import {Badge, Button, ConfirmModal, EmptyState, Field, Modal, PageHeader, Pills, SearchInput, StatCard, TableWrap, Td, Th, cx, inputCls, productTone, timeAgo} from '../ui';

type Draft = {title: string; kind: ProductKind; category: string; purchase: 'cart' | 'quote'; price: string; compareAt: string; stock: string; status: ProductStatus};

const blank: Draft = {title: '', kind: 'gadget', category: '', purchase: 'cart', price: '', compareAt: '', stock: '10', status: 'draft'};

const toDraft = (p: AdminProduct): Draft => ({
  title: p.title, kind: p.kind, category: p.category, purchase: p.purchase, price: String(p.price),
  compareAt: p.compareAtPrice ? String(p.compareAtPrice) : '', stock: p.stock === null ? '' : String(p.stock), status: p.status,
});

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function ProductForm({existing, taken, onSave, onCancel}: {existing?: AdminProduct; taken: Set<string>; onSave: (product: AdminProduct) => void; onCancel: () => void}) {
  const [draft, setDraft] = useState<Draft>(existing ? toDraft(existing) : blank);
  const [error, setError] = useState('');
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft(current => ({...current, [key]: value}));
  const tracksStock = draft.kind !== 'digital' && draft.purchase === 'cart';

  function submit(event: FormEvent) {
    event.preventDefault();
    const price = Number(draft.price), compare = draft.compareAt ? Number(draft.compareAt) : undefined, stock = Number(draft.stock);
    if (!draft.title.trim()) return setError('Add a product name.');
    if (!draft.category.trim()) return setError('Add a category.');
    if (!Number.isFinite(price) || price < 0) return setError('Enter a valid price.');
    if (compare !== undefined && (!Number.isFinite(compare) || compare < price)) return setError('The compare-at price must be higher than the price.');
    if (tracksStock && (!Number.isInteger(stock) || stock < 0)) return setError('Stock must be a whole number, 0 or more.');

    let slug = existing?.slug ?? (slugify(draft.title) || 'product');
    if (!existing) for (let n = 2; taken.has(slug); n++) slug = `${slugify(draft.title) || 'product'}-${n}`;
    onSave({
      slug, title: draft.title.trim(), kind: draft.kind, category: draft.category.trim(), price: Math.round(price), compareAtPrice: compare ? Math.round(compare) : undefined,
      stock: tracksStock ? stock : null, purchase: draft.kind === 'digital' ? 'cart' : draft.purchase, status: draft.status, updatedAt: existing?.updatedAt ?? new Date().toISOString(),
    });
  }

  return <form onSubmit={submit} className="grid gap-4" noValidate>
    <Field label="Product name" htmlFor="p-title"><input id="p-title" data-autofocus className={inputCls} value={draft.title} onChange={e => set('title', e.target.value)} maxLength={120}/></Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Type" htmlFor="p-kind">
        <select id="p-kind" className={inputCls} value={draft.kind} onChange={e => set('kind', e.target.value as ProductKind)}>
          {(Object.keys(kindLabels) as ProductKind[]).map(kind => <option key={kind} value={kind}>{kindLabels[kind]}</option>)}
        </select>
      </Field>
      <Field label="Category" htmlFor="p-category"><input id="p-category" className={inputCls} value={draft.category} onChange={e => set('category', e.target.value)} maxLength={60} placeholder="e.g. Audio, Panels, Guides"/></Field>
    </div>
    {draft.kind === 'solar' && <Field label="How is it sold?" htmlFor="p-purchase" hint="Quote-only products show a “Request a quote” button instead of add to cart.">
      <select id="p-purchase" className={inputCls} value={draft.purchase} onChange={e => set('purchase', e.target.value as 'cart' | 'quote')}>
        <option value="cart">Add to cart</option><option value="quote">Request a quote</option>
      </select>
    </Field>}
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label={draft.purchase === 'quote' && draft.kind === 'solar' ? 'From price (₦)' : 'Price (₦)'} htmlFor="p-price"><input id="p-price" inputMode="numeric" className={inputCls} value={draft.price} onChange={e => set('price', e.target.value)}/></Field>
      <Field label="Compare-at (₦)" htmlFor="p-compare" hint="Optional"><input id="p-compare" inputMode="numeric" className={inputCls} value={draft.compareAt} onChange={e => set('compareAt', e.target.value)}/></Field>
      {tracksStock
        ? <Field label="Stock" htmlFor="p-stock"><input id="p-stock" inputMode="numeric" className={inputCls} value={draft.stock} onChange={e => set('stock', e.target.value)}/></Field>
        : <Field label="Stock" htmlFor="p-stock-na"><input id="p-stock-na" className={cx(inputCls, 'bg-slate-50 text-slate-400')} value="Not tracked" disabled/></Field>}
    </div>
    <Field label="Status" htmlFor="p-status">
      <select id="p-status" className={`${inputCls} capitalize`} value={draft.status} onChange={e => set('status', e.target.value as ProductStatus)}>
        <option value="draft">Draft (hidden)</option><option value="published">Published</option><option value="archived">Archived</option>
      </select>
    </Field>
    <p role="alert" className={cx('min-h-5 text-xs font-medium text-rose-600', !error && 'invisible')}>{error || ' '}</p>
    <div className="flex justify-end gap-2">
      <Button onClick={onCancel}>Cancel</Button>
      <Button type="submit" variant="primary">{existing ? 'Save changes' : 'Add product'}</Button>
    </div>
  </form>;
}

export default function ProductsPage() {
  const {state, dispatch} = useAdmin();
  const [kind, setKind] = useState<ProductKind | 'all'>('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null);
  const [deleting, setDeleting] = useState<AdminProduct | null>(null);
  const threshold = state.settings.lowStockThreshold;

  const visible = state.products.filter(p => (kind === 'all' || p.kind === kind) && `${p.title} ${p.category}`.toLowerCase().includes(query.trim().toLowerCase()));
  const out = state.products.filter(p => p.stock === 0 && p.status !== 'archived').length;
  const low = state.products.filter(p => p.stock !== null && p.stock > 0 && p.stock <= threshold && p.status !== 'archived').length;

  return <>
    <PageHeader title="Products" description="Manage inventory, prices and visibility across digital products, gadgets and solar."
      actions={<Button variant="primary" onClick={() => setEditing('new')}><Plus size={16} aria-hidden="true"/>Add product</Button>}/>

    <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Products" icon={Boxes} value={String(state.products.length)} hint="in the catalog"/>
      <StatCard label="Published" icon={Eye} value={String(state.products.filter(p => p.status === 'published').length)} hint="visible to customers"/>
      <StatCard label="Low stock" icon={AlertTriangle} value={String(low)} hint={`${threshold} or fewer left`}/>
      <StatCard label="Out of stock" icon={Ban} value={String(out)} hint="cannot be ordered"/>
    </div>

    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <Pills label="Filter products by type" value={kind} onChange={setKind}
        options={[{value: 'all', label: 'All', count: state.products.length}, ...(Object.keys(kindLabels) as ProductKind[]).map(k => ({value: k, label: kindLabels[k], count: state.products.filter(p => p.kind === k).length}))]}/>
      <SearchInput value={query} onChange={setQuery} label="Search products" placeholder="Search products"/>
    </div>

    {visible.length
      ? <TableWrap label={`Products, ${visible.length} shown`} minWidth="min-w-[860px]">
        <thead><tr><Th>Product</Th><Th>Type</Th><Th className="text-right">Price</Th><Th>Stock</Th><Th>Status</Th><Th className="text-right"><span className="sr-only">Actions</span></Th></tr></thead>
        <tbody>{visible.map(product => {
          const isOut = product.stock === 0, isLow = product.stock !== null && product.stock > 0 && product.stock <= threshold;
          return <tr key={product.slug} className="hover:bg-slate-50/70">
            <Td><span className="block font-medium text-slate-900">{product.title}</span><span className="block text-xs text-slate-400">{product.category} · updated {timeAgo(product.updatedAt)}</span></Td>
            <Td><Badge tone={product.kind === 'digital' ? 'blue' : product.kind === 'gadget' ? 'violet' : 'amber'}>{product.kind}</Badge>{product.purchase === 'quote' && <span className="ml-2 text-xs text-slate-400">quote</span>}</Td>
            <Td className="whitespace-nowrap text-right font-medium">{product.purchase === 'quote' ? 'From ' : ''}{formatPrice(product.price)}</Td>
            <Td>{product.stock === null
              ? <span className="text-xs text-slate-400">Not tracked</span>
              : <div className="flex items-center gap-2">
                <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200">
                  <button type="button" aria-label={`Remove one from ${product.title}`} disabled={product.stock === 0} onClick={() => dispatch({type: 'product/stock', slug: product.slug, delta: -1})} className="grid h-7 w-7 place-items-center hover:bg-slate-100 disabled:opacity-40"><Minus size={12}/></button>
                  <output className={cx('min-w-8 text-center text-xs font-semibold', isOut && 'text-rose-600', isLow && 'text-amber-600')}>{product.stock}</output>
                  <button type="button" aria-label={`Add one to ${product.title}`} onClick={() => dispatch({type: 'product/stock', slug: product.slug, delta: 1})} className="grid h-7 w-7 place-items-center hover:bg-slate-100"><Plus size={12}/></button>
                </div>
                {isOut && <Badge tone="red">Out</Badge>}{isLow && <Badge tone="amber">Low</Badge>}
              </div>}
            </Td>
            <Td><Badge tone={productTone[product.status]}>{product.status}</Badge></Td>
            <Td className="text-right"><div className="inline-flex gap-1">
              <button type="button" aria-label={`Edit ${product.title}`} onClick={() => setEditing(product)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Pencil size={15}/></button>
              <button type="button" aria-label={`Delete ${product.title}`} onClick={() => setDeleting(product)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15}/></button>
            </div></Td>
          </tr>;
        })}</tbody>
      </TableWrap>
      : <EmptyState title="No products found.">Try another filter, or add a new product.</EmptyState>}

    <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add product' : 'Edit product'}>
      {editing !== null && <ProductForm existing={editing === 'new' ? undefined : editing} taken={new Set(state.products.map(p => p.slug))}
        onCancel={() => setEditing(null)} onSave={product => {dispatch({type: 'product/save', product}); setEditing(null);}}/>}
    </Modal>

    <ConfirmModal open={deleting !== null} onClose={() => setDeleting(null)} title="Delete this product?" confirmLabel="Delete product"
      onConfirm={() => deleting && dispatch({type: 'product/delete', slug: deleting.slug})}>
      <p><strong>{deleting?.title}</strong> will be removed from the catalog. Existing orders keep their records. To hide it without deleting, archive it instead.</p>
    </ConfirmModal>
  </>;
}
