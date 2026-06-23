import React from 'react';
import './Navbar.css';

function Navbar({ cartCount, clearCart, setIsDrawerOpen }) {
  return (
    <nav className="navbar">
      <div className="logo">
        quirky<br />-fruity
      </div>
      <div className="nav-right">
        <ul className="nav-links">
          <li className="active">Home</li>
          <li>Beverages</li>
          <li>Stores</li>
          <li>About</li>
        </ul>
        <div className="nav-cart-section">
          <button className="cart-icon-btn" onClick={() => setIsDrawerOpen(prev => !prev)} title="Open Cart">
            <span className="cart-emoji">🛒</span>
            <span className="cart-count">{cartCount}</span>
          </button>
          <button className="clear-cart-btn" onClick={clearCart}>
            Clear cart
          </button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;