import {Link} from 'react-router-dom';

export default function CheckoutPage() {
  return <div className="shop-page">
    <div className="shop-wrap shop-empty">
      <p className="shop-kicker">Checkout</p>
      <h1>Online checkout is not available yet.</h1>
      <p>Your cart is still saved in this browser. Contact me to ask about ordering these products.</p>
      <div className="offering-actions">
        <Link to="/contact?topic=Product%20enquiry" className="shop-button">Ask about an order</Link>
        <Link to="/cart" className="shop-button shop-button-light">Return to cart</Link>
      </div>
    </div>
  </div>;
}
