//src\components\CartPage.tsx

import {Link} from 'react-router-dom';
import {Trash2} from 'lucide-react';
import {maxFor, useCart, useCheckout} from './cart';
import {formatPrice, productPath} from './productCatalog';
import ProductCover from './ProductCover';
import {QuantityStepper} from './Shop';
import './shop.css';

export default function CartPage() {
  const {items, subtotal, setQuantity, remove} = useCart();
  const checkout = useCheckout();

  if (!items.length) return <div className="shop-page"><div className="shop-wrap shop-empty">
    <p className="shop-kicker">Your cart</p>
    <h1>Your cart is empty.</h1>
    <p>Browse digital products, gadgets and solar equipment to get started.</p>
    <Link to="/shop" className="shop-button">Browse the shop</Link>
  </div></div>;

  return <div className="shop-page">
    <div className="shop-wrap">
      <h1 className="shop-title shop-cart-title">Your cart</h1>
      <div className="shop-cart-layout">
        <ul className="shop-lines">
          {items.map(item => <li key={`${item.product.slug}|${item.variant ?? ''}`} className="shop-line">
            <Link to={productPath(item.product)} className="shop-line-cover" tabIndex={-1} aria-hidden="true"><ProductCover product={item.product}/></Link>
            <div>
              <h2><Link to={productPath(item.product)}>{item.product.title}</Link></h2>
              {item.variant && <p className="shop-line-variant">{item.variant}</p>}
              <p className="shop-line-unit">{formatPrice(item.unit)}{item.quantity > 1 && ` each`}</p>
              <div className="shop-line-controls">
                {item.product.kind !== 'digital' && <QuantityStepper
                  value={item.quantity} max={maxFor(item.product)} label={`Quantity for ${item.product.title}`}
                  onChange={next => setQuantity(item, next)}/>}
                <button type="button" className="shop-remove" onClick={() => remove(item)}><Trash2 size={14} aria-hidden="true"/>Remove<span className="sr-only"> {item.product.title}</span></button>
              </div>
            </div>
            <p className="shop-line-total">{formatPrice(item.total)}</p>
          </li>)}
        </ul>

        <aside className="shop-summary-card" aria-label="Order summary">
          <h2>Order summary</h2>
          <dl>
            <div><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div><dt>Delivery</dt><dd>Calculated at checkout</dd></div>
          </dl>
          <button type="button" className="shop-button" onClick={checkout}>Checkout</button>
          <Link to="/shop" className="shop-button shop-button-light">Continue shopping</Link>
          <p className="shop-note">Solar installation is quoted separately after a site assessment.</p>
        </aside>
      </div>
    </div>
  </div>;
}
