//src\components\Shop.tsx

import {useEffect, useMemo, useState, type ReactNode} from 'react';
import {Link, useParams, useSearchParams} from 'react-router-dom';
import {Check, Download, Minus, Plus, ShieldCheck, Sun, Truck, Zap, type LucideIcon} from 'lucide-react';
import {CURRENCY, trackAddToCart, trackQuoteIntent, trackViewItem, trackViewItemList} from './analytics';
import {maxFor, useCart, useCheckout} from './cart';
import {
  formatPrice, kindLabels, kindSingular, productPath, products, questionPath, quotePath, toTrackItem, unitPrice,
  type Product, type ProductKind,
} from './productCatalog';
import ProductCover from './ProductCover';
import './shop.css';

/* ---------- helpers ---------- */

type Availability = {label: string; tone: 'ok' | 'low' | 'out'; canBuy: boolean};

function availability(product: Product, variant?: string): Availability {
  if (product.kind === 'digital') return {label: 'Instant download', tone: 'ok', canBuy: true};
  const option = product.variants?.options.find(o => o.label === variant);
  if (option?.inStock === false || product.stock === 0) return {label: 'Out of stock', tone: 'out', canBuy: false};
  if (product.stock !== undefined && product.stock <= 5) return {label: `Only ${product.stock} left`, tone: 'low', canBuy: true};
  return {label: 'In stock', tone: 'ok', canBuy: true};
}

function assurances(product: Product): {Icon: LucideIcon; text: string}[] {
  if (product.kind === 'digital') return [
    {Icon: Download, text: 'Instant download after payment'},
    {Icon: ShieldCheck, text: 'Secure checkout'},
  ];
  if (product.kind === 'gadget') return [
    {Icon: Truck, text: 'Fast delivery, fee shown at checkout'},
    {Icon: ShieldCheck, text: product.warranty ? `${product.warranty} warranty` : 'Secure checkout'},
  ];
  return [
    {Icon: Sun, text: product.purchase === 'quote' ? 'Free site assessment with every quote' : 'Genuine, warrantied components'},
    {Icon: ShieldCheck, text: product.warranty ?? 'Secure checkout'},
    ...(product.installation ? [{Icon: Zap, text: 'Professional installation available'}] : []),
  ];
}

const includedHeading: Record<ProductKind, string> = {digital: 'What you get', gadget: 'In the box', solar: 'What’s included'};

export function QuantityStepper({value, max, onChange, label}: {value: number; max: number; onChange: (next: number) => void; label: string}) {
  return <div className="shop-qty" role="group" aria-label={label}>
    <button type="button" aria-label="Decrease quantity" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={14}/></button>
    <output aria-live="polite">{value}</output>
    <button type="button" aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={14}/></button>
  </div>;
}

function Price({product, price, large = false}: {product: Product; price: number; large?: boolean}) {
  const quote = product.purchase === 'quote';
  return <p className={`shop-price ${large ? 'shop-price-large' : ''}`}>
    <span>{quote ? 'From ' : ''}{formatPrice(price)}</span>
    {product.compareAtPrice && !quote && <s aria-label={`Was ${formatPrice(product.compareAtPrice)}`}>{formatPrice(product.compareAtPrice)}</s>}
  </p>;
}

/* ---------- card ---------- */

export function ProductCard({product}: {product: Product}) {
  const quote = product.purchase === 'quote';
  const stock = availability(product);
  return <article className="shop-card">
    <Link to={productPath(product)} className="shop-card-cover" tabIndex={-1} aria-hidden="true"><ProductCover product={product}/></Link>
    <div className="shop-card-body">
      <p className="shop-card-meta"><span>{kindSingular[product.kind]}</span><span>{product.category}</span></p>
      <h3><Link to={productPath(product)} className="shop-card-title">{product.title}</Link></h3>
      <p className="shop-card-summary">{product.summary}</p>
      <div className="shop-card-footer">
        <Price product={product} price={product.price}/>
        <span className={`shop-stock shop-stock-${quote ? 'ok' : stock.tone}`}>{quote ? 'Request a quote' : stock.label}</span>
      </div>
    </div>
  </article>;
}

/* ---------- listing ---------- */

const kinds: (ProductKind | 'all')[] = ['all', 'digital', 'gadget', 'solar'];

export function Shop() {
  const [params, setParams] = useSearchParams();
  const kindParam = params.get('kind');
  const kind: ProductKind | 'all' = kindParam === 'digital' || kindParam === 'gadget' || kindParam === 'solar' ? kindParam : 'all';
  const query = params.get('q') ?? '';

  const visible = useMemo(() => products.filter(product =>
    (kind === 'all' || product.kind === kind)
    && `${product.title} ${product.category} ${product.summary}`.toLowerCase().includes(query.trim().toLowerCase())), [kind, query]);

  const listName = kind === 'all' ? 'All products' : kindLabels[kind];

  // Report the list to Google after the visitor stops changing filters or typing.
  useEffect(() => {
    if (!visible.length) return;
    const timer = window.setTimeout(() => trackViewItemList(listName, visible.map(p => toTrackItem(p))), 800);
    return () => window.clearTimeout(timer);
  }, [visible, listName]);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && !(key === 'kind' && value === 'all')) next.set(key, value); else next.delete(key);
    setParams(next, {replace: true});
  };

  return <div className="shop-page">
    <section className="shop-wrap shop-hero">
      <p className="shop-kicker">Shop</p>
      <h1 className="shop-title">Digital products, gadgets and solar power.</h1>
      <p className="shop-lead">Download instantly, order devices and accessories, or power your home and business with solar.</p>
    </section>

    <section className="shop-wrap" aria-label="Products">
      <div className="shop-toolbar">
        <div className="shop-filters" role="group" aria-label="Product type">
          {kinds.map(value => <button key={value} type="button" aria-pressed={kind === value} onClick={() => update('kind', value)}>
            {value === 'all' ? 'All products' : kindLabels[value]}
          </button>)}
        </div>
        <label className="shop-search"><span className="sr-only">Search products</span>
          <input type="search" value={query} onChange={event => update('q', event.target.value)} placeholder="Search products"/>
        </label>
      </div>
      <p className="shop-count" role="status">{visible.length} {visible.length === 1 ? 'product' : 'products'}</p>
      {visible.length
        ? <div className="shop-grid">{visible.map(product => <ProductCard key={product.slug} product={product}/>)}</div>
        : <div className="shop-empty"><h2>No products found.</h2><p>Try another search or browse everything.</p><button type="button" className="shop-button shop-button-light" onClick={() => setParams({})}>Clear filters</button></div>}
    </section>
  </div>;
}

/* ---------- detail ---------- */

function NotFound() {
  return <div className="shop-page"><div className="shop-wrap shop-empty">
    <p className="shop-kicker">Shop</p><h1>Product not found.</h1>
    <p>It may have been removed or the link is incorrect.</p>
    <Link to="/shop" className="shop-button">Browse the shop</Link>
  </div></div>;
}

export function ProductDetails() {
  const {slug} = useParams();
  const product = products.find(item => item.slug === slug);
  // key: reset variant, quantity and gallery state when moving between products
  return product ? <ProductView key={product.slug} product={product}/> : <NotFound/>;
}

function Section({title, children}: {title: string; children: ReactNode}) {
  return <section className="shop-info-section"><h2>{title}</h2>{children}</section>;
}

function ProductView({product}: {product: Product}) {
  const cart = useCart();
  const checkout = useCheckout();
  const quote = product.purchase === 'quote';
  const [variant, setVariant] = useState(() => product.variants?.options.find(o => o.inStock !== false)?.label);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);

  const price = unitPrice(product, variant);
  const stock = availability(product, variant);
  const max = maxFor(product);
  const related = [...products.filter(p => p.slug !== product.slug && p.kind === product.kind), ...products.filter(p => p.kind !== product.kind)].slice(0, 3);

  // One view_item / ViewContent per product page visit (not per variant click).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { trackViewItem(toTrackItem(product, variant)); }, [product]);

  const addToCart = () => {
    cart.add(product, {variant, quantity});
    trackAddToCart(toTrackItem(product, variant, quantity));
    setAdded(true);
  };

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.summary,
    sku: product.sku ?? product.slug,
    category: product.category,
    ...(product.brand && {brand: {'@type': 'Brand', name: product.brand}}),
    ...(product.images.length > 0 && {image: product.images}),
    offers: quote
      ? {'@type': 'AggregateOffer', priceCurrency: CURRENCY, lowPrice: product.price}
      : {'@type': 'Offer', priceCurrency: CURRENCY, price, availability: `https://schema.org/${stock.canBuy ? 'InStock' : 'OutOfStock'}`},
  };

  const primary = quote
    ? <Link to={quotePath(product)} className="shop-button" onClick={() => trackQuoteIntent(toTrackItem(product))}>Request a quote</Link>
    : <button type="button" className="shop-button" disabled={!stock.canBuy} onClick={addToCart}>{stock.canBuy ? 'Add to cart' : 'Out of stock'}</button>;

  return <div className="shop-page shop-page-detail">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(schema)}}/>
    <div className="shop-wrap">
      <nav className="shop-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span>/</span><Link to="/shop">Shop</Link><span>/</span>
        <Link to={`/shop?kind=${product.kind}`}>{kindLabels[product.kind]}</Link><span>/</span>
        <span aria-current="page">{product.title}</span>
      </nav>

      <div className="shop-detail-top">
        <div className="shop-gallery">
          <div className="shop-gallery-main">
            <ProductCover product={product} image={product.images[imageIndex]} alt={product.title} priority/>
          </div>
          {product.images.length > 1 && <div className="shop-thumbs" role="group" aria-label="Product images">
            {product.images.map((src, index) => <button key={src} type="button" aria-label={`Show image ${index + 1}`} aria-pressed={index === imageIndex} onClick={() => setImageIndex(index)}>
              <img src={src} alt="" width={76} height={76}/>
            </button>)}
          </div>}
        </div>

        <div className="shop-buy">
          <p className="shop-card-meta"><span>{kindSingular[product.kind]}</span><span>{product.category}</span></p>
          <h1>{product.title}</h1>
          {product.brand && <p className="shop-brand">by {product.brand}</p>}
          <Price product={product} price={price} large/>
          {quote && <p className="shop-note">Starting price. Your quote is confirmed after a free site assessment.</p>}
          <p className="shop-summary">{product.summary}</p>

          {product.variants && <fieldset className="shop-options">
            <legend>{product.variants.name}: <b>{variant}</b></legend>
            <div className="shop-options-list">
              {product.variants.options.map(option => <label key={option.label} className="shop-option">
                <input type="radio" name="variant" value={option.label} checked={variant === option.label} disabled={option.inStock === false}
                  onChange={() => { setVariant(option.label); setAdded(false); }}/>
                {option.label}
              </label>)}
            </div>
          </fieldset>}

          {!quote && <p className={`shop-stock shop-stock-${stock.tone} shop-stock-line`}>{stock.label}</p>}

          {!quote && product.kind !== 'digital' && stock.canBuy && <div className="shop-qty-row">
            <span>Quantity</span>
            <QuantityStepper value={quantity} max={max} onChange={setQuantity} label="Quantity"/>
          </div>}

          <div className="shop-actions">
            {primary}
            <Link to={questionPath(product)} className="shop-button shop-button-light">Ask a question</Link>
          </div>

          <div className="shop-added" role="status">
            {added && <>
              <p><Check size={16}/> Added to your cart.</p>
              <div><button type="button" className="shop-button" onClick={checkout}>Checkout</button><Link to="/cart" className="shop-button shop-button-light">View cart</Link></div>
            </>}
          </div>

          <ul className="shop-assure">{assurances(product).map(({Icon, text}) => <li key={text}><Icon size={16} aria-hidden="true"/>{text}</li>)}</ul>
        </div>
      </div>

      <div className="shop-info">
        <Section title="Overview">
          {product.description.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          <ul className="shop-checks">{product.highlights.map(item => <li key={item}><Check size={15} aria-hidden="true"/>{item}</li>)}</ul>
        </Section>
        {product.kind === 'solar' && product.powers && <Section title={quote ? 'What it can power' : 'Works with'}>
          <ul className="shop-checks">{product.powers.map(item => <li key={item}><Check size={15} aria-hidden="true"/>{item}</li>)}</ul>
        </Section>}
        <Section title={includedHeading[product.kind]}>
          <ul className="shop-checks">{product.included.map(item => <li key={item}><Check size={15} aria-hidden="true"/>{item}</li>)}</ul>
        </Section>
        <Section title="Specifications">
          <dl className="shop-specs">{product.specs.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </Section>
        <Section title={product.kind === 'digital' ? 'Delivery' : 'Delivery & warranty'}>
          <p>{product.delivery}</p>
          {product.warranty && product.kind !== 'digital' && <p><b>Warranty:</b> {product.warranty}</p>}
        </Section>
        <section className="shop-info-section shop-faq" aria-labelledby="product-faq">
          <h2 id="product-faq">Questions</h2>
          {product.faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        </section>
      </div>

      <section className="shop-related" aria-labelledby="related-heading">
        <h2 id="related-heading">You may also like</h2>
        <div className="shop-grid">{related.map(item => <ProductCard key={item.slug} product={item}/>)}</div>
      </section>
    </div>

    <div className="shop-mobile-bar">
      <Price product={product} price={price}/>
      {primary}
    </div>
  </div>;
}
