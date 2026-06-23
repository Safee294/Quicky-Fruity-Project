import React, { useState, useEffect } from 'react'
import fruitLeft from '../assets/fruit-left.png'
import fruitRight from '../assets/fruit-right.png'
import characterImg from '../assets/character.png'
import appleJuice from '../assets/apple-juice.webp'
import orangeJuice from '../assets/orange-juice.jpg'
import papayaJuice from '../assets/papaya-juice.jpg'
import TrioGroup from '../assets/16.png'
import BurstOutline from '../assets/3.png'
import BurstSolid from '../assets/8.png'
import BurstSolidLarge from '../assets/17.png'
import CharacterGroup from '../assets/19.png'
import Funnyfruit from '../assets/7.png'
import SummerGuava from '../assets/9.png'
import TestimonialCharacter from '../assets/11.png'
import FreshCloud from '../assets/5.png'
import './Home.css'

// ── Backend API URL ────────────────────────────────────────────────────────
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// ── Image map: matches the imageKey stored in MongoDB ─────────────────────
// Add a new entry here whenever you add a product with a new image.
const IMAGE_MAP = {
  'apple-juice':  appleJuice,
  'orange-juice': orangeJuice,
  'papaya-juice': papayaJuice,
};

// ── Fallback products (shown when the backend is unreachable) ──────────────
const FALLBACK_PRODUCTS = [
  { id: 1, name: 'Apple Juice',  price: 5.00, imageKey: 'apple-juice',  isDoubleDeal: false },
  { id: 2, name: 'Orange Juice', price: 3.00, imageKey: 'orange-juice', isDoubleDeal: false },
  { id: 3, name: 'Papaya Juice', price: 4.70, imageKey: 'papaya-juice', isDoubleDeal: true  },
];

/** Resolve a product's display image from its imageKey or img path. */
const resolveImg = (img, imageKey) => {
  if (imageKey && IMAGE_MAP[imageKey]) {
    return IMAGE_MAP[imageKey];
  }
  if (img) {
    return img;
  }
  return appleJuice;
};

const getProductKey = (product) => String(product._id ?? product.id);

const normalizeProducts = (products) =>
  products.map((product) => ({
    ...product,
    cartId: getProductKey(product),
  }));

function Home({ cart, addToCart, updateCartQty, removeFromCart, clearCart, isDrawerOpen, setIsDrawerOpen }) {
  // ── Product data from backend ──────────────────────────────────────────────
  const [products, setProducts]         = useState([]);
  const [quantities, setQuantities] = useState({});
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError]     = useState(null);
  const [isBackendOffline, setIsBackendOffline] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch(`${API_URL}/api/products`)
      .then((res) => {
        if (!res.ok) throw new Error(`Server responded with ${res.status}`);
        return res.json();
      })
      .then((result) => {
        if (!cancelled) {
          const data = normalizeProducts(Array.isArray(result) ? result : (result.data || []));
          // Initialise quantity selector for every fetched product
          const initQty = {};
          data.forEach((p) => { initQty[p.cartId] = 1; });
          setQuantities(initQty);
          setProducts(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.warn('⚠️  Could not reach backend — using fallback products.', err.message);

          // Check if it is a network connectivity error (backend actually offline)
          const isNetworkError =
            err instanceof TypeError ||
            err.message.includes('Failed to fetch') ||
            err.message.includes('NetworkError') ||
            err.message.includes('Failed to load') ||
            err.message.includes('Load failed') ||
            err.message.includes('refused') ||
            err.message.includes('unreachable');

          if (isNetworkError) {
            setIsBackendOffline(true);
            setProductsError('Could not load products. Is the backend running on port 5000?');
            setProducts([]);
          } else {
            // Server responded with an error, e.g. 500
            setProductsError('Backend offline — showing local products.');
            // Seed local quantities for fallback
            const fallbackProducts = normalizeProducts(FALLBACK_PRODUCTS);
            const initQty = {};
            fallbackProducts.forEach((p) => { initQty[p.cartId] = 1; });
            setQuantities(initQty);
            setProducts(fallbackProducts);
          }
        }
      })
      .finally(() => { if (!cancelled) setProductsLoading(false); });

    return () => { cancelled = true; };
  }, []);

  const [toast, setToast] = useState('');
  const [newsletterSuccess, setNewsletterSuccess] = useState(false);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    subject: '',
    message: ''
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e, field) => {
    setForm(prev => ({
      ...prev,
      [field]: e.target.value
    }));

    setErrors(prev => ({
      ...prev,
      [field]: false
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    let newErrors = {};

    if (!form.firstName.trim()) newErrors.firstName = true;
    if (!form.lastName.trim()) newErrors.lastName = true;
    if (!form.subject.trim()) newErrors.subject = true;
    if (!form.message.trim()) newErrors.message = true;

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      console.log("Form submitted:", form);
      setNewsletterSuccess(true);

      setForm({
        firstName: '',
        lastName: '',
        subject: '',
        message: ''
      });
    }
  };

  const increase = (id) => {
    setQuantities(prev => ({ ...prev, [id]: (prev[id] ?? 1) + 1 }));
  };

  const decrease = (id) => {
    setQuantities(prev => ({ ...prev, [id]: Math.max(1, (prev[id] ?? 1) - 1) }));
  };

  const handleAddToCart = (product) => {
    // isDoubleDeal comes directly from the MongoDB document
    const { isDoubleDeal } = product;
    const productKey = product.cartId ?? getProductKey(product);
    const qty = quantities[productKey] ?? 1;
    const cartIncrement = isDoubleDeal ? qty * 2 : qty;

    // Resolve the display image path for the cart drawer
    const resolvedImgSrc = resolveImg(product.img, product.imageKey);

    // addToCart expects an object with an `id` field used as the cart key
    addToCart({ ...product, id: productKey, img: resolvedImgSrc }, cartIncrement);

    if (isDoubleDeal) {
      setToast(`🔥 Double Deal! ${cartIncrement} items added to cart`);
    } else {
      setToast(`🛒 ${product.name} (${cartIncrement}) added to cart`);
    }

    setTimeout(() => setToast(''), 2500);
    setIsDrawerOpen(true);

  };

  return (
    <div className="page">


      {/* HERO SECTION */}
      <main className="hero">
        <div className="fruit-left">
          <div className="character-burst-container">
            <img src={BurstOutline} alt="" className="burst-bg" />
            <img src={fruitLeft} alt="Cool fruit character" className="character-img" />
          </div>
          <p className="open-hours">
            open from<br />
            <span>8 am – 10 pm</span>
          </p>
        </div>

        <div className="hero-text">
          <h1>
            Treat<br />
            yourself<br />
            with<br />
            something<br />
            <span className="highlight">fresh & tasty!</span>
          </h1>
          <button className="learn-btn">LEARN MORE</button>
        </div>

        <div className="fruit-right">
          <div className="character-burst-container">
            <img src={BurstOutline} alt="" className="burst-bg" />
            <img src={fruitRight} alt="Angry fruit character" className="character-img" />
          </div>
          <p className="tagline">
            treat yourself<br />
            with something fresh<br />
            and tasty!
          </p>
        </div>
      </main>

      {/* FRESH SECTION */}
      <section className="fresh-section">
        <div className="fresh-text">
          <p>
            <strong>Lorem ipsum dolor sit amet</strong> consectetur adipiscing
            elit, sed do eiusmod tempor incididunt ut labore et dolore magna
            aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo
            viverra maecenas.
          </p>
          <button className="menu-btn">SEE MENU</button>
        </div>

        <div className="fresh-burst">
          <img src={FreshCloud} alt="Fresh Cloud" className="fresh-cloud-img" />
          <div className="fresh-cloud-text">
            Deliciously <br /> Fresh!
          </div>
        </div>

        <div className="fresh-character">
          <img src={characterImg} alt="Character" />
        </div>
      </section>

      {/* ── ALL TIME FAVORITES ── */}
      <section className="favorites-section">
        <h2 className="favorites-title">All time Favorites</h2>

        <div className="favorites-container">

          {/* LEFT CHARACTER */}
          <div className="favorites-character">
            <img src={Funnyfruit} alt="Funny fruit character" />
          </div>

          {/* MENU LIST */}
          <div className="favorites-menu">

            {/* SMOOTHIES */}
            <div className="favorites-column">
              <div className="favorites-header">SMOOTHIES</div>

              {[
                "Papaya Smoothie",
                "Apple Smoothie",
                "Pineapple Smoothie",
                "Cherry Smoothie",
                "Avocado Smoothie",
                "Kiwi Smoothie",
                "Bango Smoothie"
              ].map((item, i) => (
                <div className="favorites-item" key={i}>
                  <span>{item}</span>
                  <span>$2.30</span>
                </div>
              ))}
            </div>

            {/* FRESH JUICE */}
            <div className="favorites-column">
              <div className="favorites-header">FRESH JUICE</div>

              {[
                "Papaya Fresh Juice",
                "Apple Fresh Juice",
                "Pineapple Fresh Juice",
                "Cherry Fresh Juice",
                "Avocado Fresh Juice",
                "Kiwi Fresh Juice",
                "Bango Fresh Juice"
              ].map((item, i) => (
                <div className="favorites-item" key={i}>
                  <span>{item}</span>
                  <span>$2.30</span>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>

      {/* ── BEAT SUMMER HEAT SECTION ── */}
      <section className="summer-section">
        {/* Decorative scattered circles */}
        <div className="summer-circle summer-circle--filled" style={{ width: 28, height: 28, top: '12%', left: '2%' }} />
        <div className="summer-circle summer-circle--outline" style={{ width: 48, height: 48, top: '55%', left: '1%' }} />
        <div className="summer-circle summer-circle--filled" style={{ width: 18, height: 18, top: '78%', left: '5%' }} />
        <div className="summer-circle summer-circle--filled" style={{ width: 22, height: 22, top: '30%', left: '38%' }} />
        <div className="summer-circle summer-circle--outline" style={{ width: 36, height: 36, top: '70%', left: '35%' }} />
        <div className="summer-circle summer-circle--filled" style={{ width: 16, height: 16, top: '88%', left: '50%' }} />
        <div className="summer-circle summer-circle--outline" style={{ width: 52, height: 52, top: '10%', right: '3%' }} />
        <div className="summer-circle summer-circle--filled" style={{ width: 20, height: 20, top: '60%', right: '2%' }} />
        <div className="summer-circle summer-circle--outline" style={{ width: 30, height: 30, top: '82%', right: '8%' }} />
        <div className="summer-circle summer-circle--filled" style={{ width: 14, height: 14, top: '45%', right: '20%' }} />

        {/* Left side: text content */}
        <div className="summer-content">
          <h2 className="summer-heading">
            Beat summer<br />
            heat with<br />
            <span className="summer-highlight">quirky fruity!</span>
          </h2>
          <p className="summer-body">
            <strong>Lorem ipsum dolor sit amet</strong> consectetur adipiscing
            elit, sed do eiusmod tempor incididunt ut labore et dolore magna
            cliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra
            maecenas.
          </p>
          <button className="summer-btn">SEE MORE</button>
        </div>

        {/* Right side: burst + character */}
        <div className="summer-visual">
          <div className="summer-burst">
            <img src={SummerGuava} alt="Quirky fruit character" className="summer-character-img" />
          </div>
        </div>
      </section>


      {/* MENU SECTION */}
      <section className={`menu-section ${isBackendOffline ? 'offline' : ''}`} id="menu-section">
        {isBackendOffline ? (
          <div className="offline-container">
            {/* Scattered circles */}
            <div className="offline-circle filled" style={{ width: 18, height: 18, bottom: '5%', left: '5%' }} />
            <div className="offline-circle outline" style={{ width: 32, height: 32, top: '50%', left: '20%' }} />
            <div className="offline-circle outline" style={{ width: 28, height: 28, bottom: '25%', left: '30%' }} />
            <div className="offline-circle filled" style={{ width: 26, height: 26, bottom: '20%', left: '33%' }} />
            <div className="offline-circle outline" style={{ width: 30, height: 30, top: '55%', left: '52%' }} />
            <div className="offline-circle outline" style={{ width: 28, height: 28, top: '52%', right: '15%' }} />
            <div className="offline-circle filled" style={{ width: 24, height: 24, bottom: '5%', right: '30%' }} />
            <div className="offline-circle outline" style={{ width: 28, height: 28, bottom: '25%', right: '5%' }} />
            <div className="offline-circle filled" style={{ width: 24, height: 24, bottom: '20%', right: '2%' }} />

            <div className="offline-message">
              Could not load products. Is the backend running on port 5000?
            </div>
          </div>
        ) : (
          <>
            <h2 className="menu-heading">
              Treat yourself with something <span className="highlight">fresh</span> &amp; <span className="highlight">tasty</span>
            </h2>

            {/* ── Backend status banners ── */}
            {productsLoading && (
              <div className="menu-status-banner loading">
                <span className="menu-spinner" />
                Loading fresh products from our menu…
              </div>
            )}

            {!productsLoading && productsError && (
              <div className="menu-status-banner warning">
                ⚠️ {productsError}
              </div>
            )}

            {/* ── Product Grid ── */}
            {!productsLoading && (
              <div className="menu-grid">
                {products.map(product => (
                  <div className="product-card" key={product.cartId}>
                    <img src={resolveImg(product.img, product.imageKey)} alt={product.name} />
                    <h3>{product.name}</h3>
                    {product.isDoubleDeal && (
                      <span className="double-deal-badge">🔥 Double Deal!</span>
                    )}
                    <p className="price">${Number(product.price).toFixed(2)}</p>
                    {product.description && (
                      <p className="product-description">{product.description}</p>
                    )}

                    <div className="quantity-control">
                      <button className="qty-btn" onClick={() => decrease(product.cartId)}>−</button>
                      <span className="qty-display">{quantities[product.cartId] ?? 1}</span>
                      <button className="qty-btn" onClick={() => increase(product.cartId)}>+</button>
                    </div>

                    <button className="cart-btn" onClick={() => handleAddToCart(product)}>
                      🛒 ADD TO CART
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* MINI HERO */}
      <section className="mini-hero">
        <img src={TrioGroup} alt="Quirky fruity characters" className="mini-hero-trio" />
        <div className="mini-hero-copy">
          <h2>
            Try something<br />
            that feels <span>new</span><br />
            and <span>you!</span>
          </h2>
          <button className="pill-btn dark mini">SEE MORE</button>
        </div>
      </section>

      <section className="refresh-banner">
        <img src={BurstSolid} alt="" className="refresh-burst refresh-burst-left" aria-hidden="true" />
        <img src={BurstSolidLarge} alt="" className="refresh-burst refresh-burst-right" aria-hidden="true" />
        <div className="refresh-copy">
          <h2>
            Feel refreshed and energize<br />
            with these <span>fresh fruit</span> drinks!
          </h2>
          <button className="pill-btn-orange">LEARN MORE</button>
        </div>
        <div className="lineup-wrap">
          <img src={CharacterGroup} alt="Quirky fruity lineup" className="refresh-group" />
          <div className="lineup-shadows" aria-hidden="true">
            <span /><span /><span /><span /><span />
          </div>
        </div>
      </section>

      {/* ── TESTIMONIAL SECTION ── */}
      <section className="testimonial-section">
        {/* Decorative circles */}
        <div className="circle filled" style={{ top: '10%', left: '15%' }} />
        <div className="circle outline" style={{ top: '20%', right: '10%' }} />
        <div className="circle filled" style={{ bottom: '15%', left: '20%' }} />
        <div className="circle outline" style={{ bottom: '10%', right: '15%' }} />
        <div className="circle filled" style={{ top: '50%', right: '30%' }} />
        <div className="circle outline" style={{ top: '40%', left: '35%' }} />

        <div className="testimonial-card">
          <div className="testimonial-avatar">
            <img src={TestimonialCharacter} alt="Customer" />
          </div>

          <h2 className="testimonial-name">
            Christian <span>Amon</span>
          </h2>

          <p className="testimonial-text">
            Lorem ipsum dolor sit amet consectetur adipisicing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
            Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis.
          </p>

          <div className="testimonial-stars">
            ⭐ ⭐ ⭐ ⭐ ⭐
          </div>
        </div>
      </section>

      {/* ── NEWSLETTER ── */}
      <section className="newsletter-section-new">

        {/* Floating circles */}
        <div className="newsletter-circle filled" style={{ top: '15%', left: '10%' }} />
        <div className="newsletter-circle outline" style={{ top: '25%', right: '10%' }} />
        <div className="newsletter-circle filled" style={{ bottom: '20%', left: '15%' }} />
        <div className="newsletter-circle outline" style={{ bottom: '10%', right: '20%' }} />
        <div className="newsletter-circle filled" style={{ top: '60%', right: '5%' }} />

        <h2 className="newsletter-title">
          Newsletter <span>Registration</span>
        </h2>

        {newsletterSuccess ? (
          <div className="newsletter-success-box">
            <div className="success-icon">🎉</div>
            <h3>Registration Successful!</h3>
            <p>Thank you for subscribing. We will send you updates on new juices and double deals soon!</p>
            <button className="success-back-btn" onClick={() => setNewsletterSuccess(false)}>
              Send another message
            </button>
          </div>
        ) : (
          <form className="newsletter-form-new" onSubmit={handleSubmit}>

            <div className="row">
              <input
                type="text"
                placeholder="First Name*"
                value={form.firstName}
                onChange={(e) => handleChange(e, 'firstName')}
                className={errors.firstName ? 'error' : ''}
              />

              <input
                type="text"
                placeholder="Last Name*"
                value={form.lastName}
                onChange={(e) => handleChange(e, 'lastName')}
                className={errors.lastName ? 'error' : ''}
              />
            </div>

            <input
              type="text"
              placeholder="Email Subject*"
              value={form.subject}
              onChange={(e) => handleChange(e, 'subject')}
              className={errors.subject ? 'error' : ''}
            />

            <textarea
              placeholder="Message..."
              value={form.message}
              onChange={(e) => handleChange(e, 'message')}
              className={errors.message ? 'error' : ''}
            />

            <button type="submit" className="submit-btn">
              SUBMIT EMAIL
            </button>
          </form>
        )}
      </section>

      {/* ── FOOTER ── */}
      <footer className="footer">

        {/* LEFT SIDE */}
        <div className="footer-left">
          <h2 className="footer-logo">
            quirky<br />-fruity
          </h2>

          <div className="footer-links">

            <div className="footer-column">
              <a href="#">Home</a>
              <a href="#">About</a>
              <a href="#">Menu</a>
            </div>

            <div className="footer-column">
              <a href="#">Smoothies</a>
              <a href="#">Juices</a>
              <a href="#">Fruits</a>
            </div>

            <div className="footer-column">
              <a href="#">Imports</a>
              <a href="#">Branches</a>
              <a href="#">Social Media</a>
            </div>

            <div className="footer-column">
              <a href="#">History</a>
              <a href="#">Job Vacancies</a>
            </div>

          </div>
        </div>

        {/* RIGHT CHARACTER */}
        <div className="footer-character">
          <img src={fruitRight} alt="Footer Character" />
        </div>

      </footer>

      {/* ── CART DRAWER OVERLAY ── */}
      {isDrawerOpen && <div className="cart-overlay" onClick={() => setIsDrawerOpen(false)} />}

      {/* ── CART DRAWER CONTAINER ── */}
      <div className={`cart-drawer ${isDrawerOpen ? 'open' : ''}`}>
        <div className="cart-drawer-header">
          <h2>Your Cart 🛒</h2>
          <button className="close-drawer-btn" onClick={() => setIsDrawerOpen(false)}>×</button>
        </div>

        <div className="cart-drawer-content">
          {cart.length === 0 ? (
            <div className="empty-cart-state">
              <span className="empty-cart-emoji">🥤</span>
              <p className="empty-title">Your cart is empty.</p>
              <p className="empty-subtitle">Treat yourself with something fresh & tasty!</p>
            </div>
          ) : (
            <div className="cart-items-list">
              {cart.map(item => (
                <div className="cart-item-card" key={item.id}>
                  <img src={item.img} alt={item.name} className="cart-item-img" />
                  <div className="cart-item-details">
                    <h4>{item.name}</h4>
                    {item.name === 'Papaya Juice' && <span className="cart-double-badge">🔥 Double Deal!</span>}
                    <p className="cart-item-price">${item.price.toFixed(2)}</p>
                    <div className="cart-item-controls">
                      <button className="cart-qty-btn" onClick={() => updateCartQty(item.id, item.qty - 1)}>−</button>
                      <span className="cart-qty-display">{item.qty}</span>
                      <button className="cart-qty-btn" onClick={() => updateCartQty(item.id, item.qty + 1)}>+</button>
                    </div>
                  </div>
                  <button className="cart-item-remove-btn" onClick={() => removeFromCart(item.id)} title="Remove Item">
                    🗑️
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-drawer-footer">
            <div className="cart-summary-row">
              <span>Subtotal:</span>
              <span className="cart-subtotal-price">
                ${cart.reduce((total, item) => total + item.price * item.qty, 0).toFixed(2)}
              </span>
            </div>
            <div className="cart-drawer-actions">
              <button className="cart-drawer-clear-btn" onClick={clearCart}>
                Clear Cart
              </button>
              <button className="cart-drawer-checkout-btn" onClick={() => alert('🎉 Order placed successfully! Thank you for supporting quirky-fruity!')}>
                Checkout
              </button>
            </div>
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}

    </div>
  );
}

export default Home
