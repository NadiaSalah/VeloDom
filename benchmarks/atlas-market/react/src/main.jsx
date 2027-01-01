import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const SIZE = 24;
const CART_KEY = 'atlas-market-cart';
const dollars = cents => '$' + (cents / 100).toFixed(2);
const route = () => location.hash.slice(1) || 'catalog';
function readCart() {
  try {
    const value = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
    return Object.fromEntries(Object.entries(value).filter(([key, qty]) => /^\d+$/.test(key) && Number.isInteger(qty) && qty > 0));
  } catch { return {}; }
}
async function request(path, options) {
  const response = await fetch('/api/' + path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}
function Add({ item, disabled, onAdd }) {
  return <button data-testid="add" disabled={disabled} onClick={() => onAdd(item)}>Add</button>;
}
function App() {
  const [view, setView] = useState(route);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(readCart);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('id');
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState([]);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [orderLoading, setOrderLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [orderError, setOrderError] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  async function refreshProducts() {
    setLoading(true); setError('');
    try { setProducts((await request('products')).products); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { refreshProducts(); }, []);
  useEffect(() => {
    const change = () => setView(route());
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* storage unavailable */ }
  }, [cart]);
  useEffect(() => {
    if (view !== 'orders') return;
    let active = true;
    setOrderLoading(true); setOrderError('');
    request('orders').then(data => { if (active) setOrders(data.orders); })
      .catch(e => { if (active) setOrderError(e.message); })
      .finally(() => { if (active) setOrderLoading(false); });
    return () => { active = false; };
  }, [view]);
  const categories = useMemo(() => [...new Set(products.map(p => p.category))].sort(), [products]);
  const byId = useMemo(() => new Map(products.map(p => [p.id, p])), [products]);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter(p => p.name.toLowerCase().includes(term) && (category === 'all' || p.category === category))
      .sort((a, b) => sort === 'price-asc' ? a.price - b.price || a.id - b.id : sort === 'price-desc' ? b.price - a.price || a.id - b.id : a.id - b.id);
  }, [products, query, category, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / SIZE));
  const currentPage = Math.min(page, pages);
  const shown = filtered.slice((currentPage - 1) * SIZE, currentPage * SIZE);
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const cartRows = Object.entries(cart).map(([id, quantity]) => ({ product: byId.get(Number(id)), quantity })).filter(row => row.product);
  const subtotal = cartRows.reduce((sum, row) => sum + row.product.price * row.quantity, 0);
  const product = view.startsWith('product/') ? byId.get(Number(view.slice(8))) : null;
  const metrics = useMemo(() => ({
    stock: products.reduce((sum, p) => sum + p.stock, 0),
    average: products.length ? Math.round(products.reduce((sum, p) => sum + p.price, 0) / products.length) : 0
  }), [products]);
  function add(product) {
    setReceipt(null);
    setCart(old => ({ ...old, [product.id]: Math.min(product.stock, (old[product.id] || 0) + 1) }));
  }
  function remove(id) {
    setCart(old => { const next = { ...old }; delete next[id]; return next; });
  }
  function changeQuantity(id, value) {
    const qty = Number(value), product = byId.get(id);
    if (!Number.isInteger(qty) || !product) return;
    if (qty <= 0) { remove(id); return; }
    setCart(old => ({ ...old, [id]: Math.min(product.stock, qty) }));
  }
  async function checkout() {
    if (busy || !cartRows.length) return;
    setBusy(true); setCheckoutError(''); setReceipt(null);
    try {
      const items = cartRows.map(({ product, quantity }) => ({ id: product.id, quantity }));
      const { order } = await request('orders', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({items})});
      setCart({}); setReceipt(order); refreshProducts();
    } catch (e) { setCheckoutError(e.message); }
    finally { setBusy(false); }
  }
  return <>
    <header><strong>Atlas Market</strong><nav aria-label="Main navigation">
      <a data-testid="nav-catalog" href="#catalog">Catalog</a>
      <a data-testid="nav-cart" href="#cart">Cart (<span data-testid="cart-count">{cartCount}</span>)</a>
      <a data-testid="nav-orders" href="#orders">Orders</a>
      <a data-testid="nav-dashboard" href="#dashboard">Dashboard</a>
    </nav></header>
    <main>
      {error && <p role="alert">{error} <button onClick={refreshProducts}>Retry</button></p>}
      {loading && !products.length && <p role="status">Loading products…</p>}
      {view === 'catalog' && <section data-testid="catalog">
        <div className="hero"><h1>Atlas Market</h1><p>Browse a curated collection of {products.length} everyday essentials.</p></div>
        <div className="controls">
          <label>Search <input data-testid="search" type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} /></label>
          <label>Category <select data-testid="category" value={category} onChange={event => { setCategory(event.target.value); setPage(1); }}><option value="all">All</option>{categories.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
          <label>Sort <select data-testid="sort" value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}><option value="id">Default</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
        </div>
        <p data-testid="result-count">{filtered.length} of {products.length} products</p>
        {!loading && filtered.length === 0 && <p>No products match your search.</p>}
        <div className="grid">{shown.map(item => <article className="card" key={item.id} data-testid="product-card" data-id={item.id}>
          <div className="art" aria-hidden="true">{item.category.slice(0, 2).toUpperCase()}</div>
          <a data-testid="product-name" href={'#product/' + item.id}>{item.name}</a>
          <span className="muted">{item.category} · ★ {item.rating} · {item.stock} in stock</span>
          <span className="price">{dollars(item.price)}</span><Add item={item} disabled={busy || item.stock <= (cart[item.id] || 0)} onAdd={add}/>
        </article>)}</div>
        <div className="paging"><button data-testid="prev-page" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button><span data-testid="page-number">Page {currentPage} of {pages}</span><button data-testid="next-page" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>Next</button></div>
      </section>}
      {view.startsWith('product/') && <section data-testid="detail" className="detail">
        <a href="#catalog">← Back to catalog</a>
        {product ? <><div className="art" aria-hidden="true">{product.category.slice(0, 2).toUpperCase()}</div><h1>{product.name}</h1><p className="muted">{product.category} · ★ {product.rating} · {product.stock} in stock</p><p>{product.description}</p><p className="price">{dollars(product.price)}</p><Add item={product} disabled={busy || product.stock <= (cart[product.id] || 0)} onAdd={add}/></> : !loading && <h1>Product not found</h1>}
      </section>}
      {view === 'cart' && <section data-testid="cart">
        <h1>Cart</h1>
        {receipt && <p className="notice" data-testid="receipt" role="status">Order confirmed: {receipt.id}</p>}
        {checkoutError && <p role="alert">{checkoutError}</p>}
        {!cartRows.length && <p>Your cart is empty.</p>}
        {cartRows.map(({product: item, quantity}) => <div className="row" key={item.id} data-testid="cart-row" data-id={item.id}>
          <strong>{item.name}</strong><span>{dollars(item.price)}</span>
          <label>Qty <input data-testid="quantity" type="number" min="1" max={item.stock} value={quantity} disabled={busy} onChange={event => { if (event.target.value !== '') changeQuantity(item.id, event.target.value); }}/></label>
          <span>{dollars(item.price * quantity)}</span><button data-testid="remove" disabled={busy} onClick={() => remove(item.id)}>Remove</button>
        </div>)}
        <p className="price" data-testid="subtotal">Subtotal: {dollars(subtotal)}</p>
        <button data-testid="checkout" disabled={busy || !cartRows.length} onClick={checkout}>{busy ? 'Checking out…' : 'Checkout'}</button>
      </section>}
      {view === 'orders' && <section data-testid="orders"><h1>Orders</h1>{orderLoading && <p>Loading orders…</p>}{orderError && <p role="alert">{orderError}</p>}{!orders.length && !orderLoading && <p>No orders yet.</p>}{orders.map(order => <div className="row" data-testid="order-row" key={order.id}><strong>{order.id}</strong><span>{dollars(order.total)}</span><time dateTime={order.createdAt}>{order.createdAt}</time></div>)}</section>}
      {view === 'dashboard' && <section data-testid="dashboard"><h1>Dashboard</h1><div className="metrics"><article className="metric"><h2>Products</h2><strong>{products.length}</strong></article><article className="metric"><h2>Units in stock</h2><strong>{metrics.stock}</strong></article><article className="metric"><h2>Average price</h2><strong>{dollars(metrics.average)}</strong></article></div></section>}
      {!['catalog','cart','orders','dashboard'].includes(view) && !view.startsWith('product/') && <section><h1>Page not found</h1><a href="#catalog">Back to catalog</a></section>}
    </main><footer>Atlas Market · Demo storefront</footer>
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
