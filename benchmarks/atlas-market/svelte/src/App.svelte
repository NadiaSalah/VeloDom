<script>
  import { onMount } from 'svelte';

  const pageSize = 24;
  const storageKey = 'atlas-market-cart';
  const currency = cents => '$' + (cents / 100).toFixed(2);

  function storedCart() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return Object.fromEntries(Object.entries(data).filter(([id, qty]) =>
        /^\d+$/.test(id) && Number.isInteger(qty) && qty > 0));
    } catch {
      return {};
    }
  }

  function currentRoute() {
    return location.hash.slice(1) || 'catalog';
  }

  let route = $state(currentRoute());
  let products = $state([]);
  let orders = $state([]);
  let cart = $state(storedCart());
  let search = $state('');
  let category = $state('all');
  let sort = $state('id');
  let page = $state(1);
  let loading = $state(true);
  let ordersLoading = $state(false);
  let submitting = $state(false);
  let receipt = $state('');
  let error = $state('');

  const categories = $derived([...new Set(products.map(p => p.category))].sort());
  const productById = $derived(new Map(products.map(p => [p.id, p])));
  const filtered = $derived.by(() => {
    const needle = search.trim().toLowerCase();
    const matches = products.filter(p =>
      p.name.toLowerCase().includes(needle) &&
      (category === 'all' || category === p.category));
    matches.sort((a, b) => {
      if (sort === 'price-asc') return a.price - b.price || a.id - b.id;
      if (sort === 'price-desc') return b.price - a.price || a.id - b.id;
      return a.id - b.id;
    });
    return matches;
  });
  const totalPages = $derived(Math.max(1, Math.ceil(filtered.length / pageSize)));
  const pageProducts = $derived(filtered.slice((page - 1) * pageSize, page * pageSize));
  const selected = $derived(route.startsWith('product/') ? productById.get(Number(route.slice(8))) : undefined);
  const cartCount = $derived(Object.values(cart).reduce((sum, qty) => sum + qty, 0));
  const cartRows = $derived(Object.entries(cart).map(([id, quantity]) => ({
    product: productById.get(Number(id)), quantity
  })).filter(row => row.product));
  const subtotal = $derived(cartRows.reduce((sum, row) => sum + row.product.price * row.quantity, 0));
  const units = $derived(products.reduce((sum, p) => sum + p.stock, 0));
  const averagePrice = $derived(products.length ? products.reduce((sum, p) => sum + p.price, 0) / products.length : 0);

  function persistCart() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch { /* storage may be disabled */ }
  }

  function setQuantity(product, value) {
    const quantity = Math.max(0, Math.min(product.stock, Math.trunc(Number(value) || 0)));
    const next = { ...cart };
    if (quantity > 0) next[product.id] = quantity;
    else delete next[product.id];
    cart = next;
    persistCart();
  }

  function add(product) {
    setQuantity(product, (cart[product.id] || 0) + 1);
  }

  async function request(path, options) {
    const response = await fetch('/api/' + path, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  async function loadProducts() {
    try {
      const data = await request('products');
      products = data.products;
    } catch (err) {
      error = err.message;
    } finally {
      loading = false;
    }
  }

  async function loadOrders() {
    ordersLoading = true;
    try {
      const data = await request('orders');
      orders = data.orders;
    } catch (err) {
      error = err.message;
    } finally {
      ordersLoading = false;
    }
  }

  async function checkout() {
    if (submitting || !cartRows.length) return;
    submitting = true;
    error = '';
    receipt = '';
    try {
      const data = await request('orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cartRows.map(({ product, quantity }) => ({ id: product.id, quantity })) })
      });
      cart = {};
      persistCart();
      receipt = data.order.id;
      await loadProducts();
    } catch (err) {
      error = err.message;
    } finally {
      submitting = false;
    }
  }

  function updateRoute() {
    route = currentRoute();
    error = '';
    if (route === 'orders') void loadOrders();
  }

  onMount(() => {
    void loadProducts();
    if (route === 'orders') void loadOrders();
    window.addEventListener('hashchange', updateRoute);
    return () => window.removeEventListener('hashchange', updateRoute);
  });
</script>

<header>
  <strong>Atlas Market</strong>
  <nav aria-label="Main navigation">
    <a href="#catalog" data-testid="nav-catalog">Catalog</a>
    <a href="#cart" data-testid="nav-cart">Cart (<span data-testid="cart-count">{cartCount}</span>)</a>
    <a href="#orders" data-testid="nav-orders">Orders</a>
    <a href="#dashboard" data-testid="nav-dashboard">Dashboard</a>
  </nav>
</header>

<main>
  {#if error}<p class="notice" role="alert">{error}</p>{/if}
  {#if route === 'cart'}
    <section data-testid="cart">
      <h1>Your cart</h1>
      {#if receipt}<p class="notice" data-testid="receipt">Order confirmed: {receipt}</p>{/if}
      {#if !cartRows.length}
        <p>Your cart is empty. <a href="#catalog">Browse products</a>.</p>
      {:else}
        {#each cartRows as row (row.product.id)}
          <div class="row" data-testid="cart-row" data-id={row.product.id}>
            <strong>{row.product.name}</strong>
            <span>{currency(row.product.price)}</span>
            <label>Quantity <input type="number" min="1" max={row.product.stock} value={row.quantity} data-testid="quantity" onchange={e => setQuantity(row.product, e.currentTarget.value)}></label>
            <button type="button" data-testid="remove" onclick={() => setQuantity(row.product, 0)}>Remove</button>
          </div>
        {/each}
      {/if}
      <p class="price">Subtotal: <span data-testid="subtotal">{currency(subtotal)}</span></p>
      <button type="button" data-testid="checkout" disabled={!cartRows.length || submitting} onclick={checkout}>{submitting ? 'Processing…' : 'Checkout'}</button>
    </section>
  {:else if route === 'orders'}
    <section data-testid="orders">
      <h1>Orders</h1>
      {#if ordersLoading}<p>Loading orders…</p>{:else if !orders.length}<p>No orders yet.</p>{/if}
      {#each orders as order (order.id)}
        <div class="row" data-testid="order-row">
          <strong>{order.id}</strong><span>{currency(order.total)}</span>
          <span class="muted">{order.createdAt}</span>
        </div>
      {/each}
    </section>
  {:else if route === 'dashboard'}
    <section data-testid="dashboard">
      <h1>Dashboard</h1>
      <div class="metrics">
        <div class="metric"><span>Products</span><h2>{products.length}</h2></div>
        <div class="metric"><span>Units in stock</span><h2>{units}</h2></div>
        <div class="metric"><span>Average price</span><h2>{currency(averagePrice)}</h2></div>
      </div>
    </section>
  {:else if route.startsWith('product/')}
    <section class="detail" data-testid="detail">
      <a href="#catalog">← Back to catalog</a>
      {#if selected}
        <div class="art" aria-hidden="true">{selected.name.slice(0, 1)}</div>
        <h1>{selected.name}</h1>
        <p class="muted">{selected.category} · Rating {selected.rating} · Stock {selected.stock}</p>
        <p>{selected.description}</p>
        <p class="price">{currency(selected.price)}</p>
        <button type="button" data-testid="add" disabled={(cart[selected.id] || 0) >= selected.stock} onclick={() => add(selected)}>Add to cart</button>
      {:else}<p>{loading ? 'Loading product…' : 'Product not found.'}</p>{/if}
    </section>
  {:else}
    <section data-testid="catalog">
      <div class="hero"><h1>Explore Atlas Market</h1><p>Find products, compare prices and build your cart.</p></div>
      <div class="controls">
        <label>Search <input type="search" data-testid="search" placeholder="Search products" value={search} oninput={e => { search = e.currentTarget.value; page = 1; }}></label>
        <label>Category <select data-testid="category" value={category} onchange={e => { category = e.currentTarget.value; page = 1; }}>
          <option value="all">All categories</option>
          {#each categories as item (item)}<option value={item}>{item}</option>{/each}
        </select></label>
        <label>Sort <select data-testid="sort" value={sort} onchange={e => { sort = e.currentTarget.value; page = 1; }}>
          <option value="id">Default</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
        </select></label>
      </div>
      <p class="muted" data-testid="result-count">{filtered.length} of {products.length} products</p>
      {#if loading}<p>Loading products…</p>{/if}
      <div class="grid">
        {#each pageProducts as product (product.id)}
          <article class="card" data-testid="product-card" data-id={product.id}>
            <div class="art" aria-hidden="true">{product.name.slice(0, 1)}</div>
            <a data-testid="product-name" href={'#product/' + product.id}>{product.name}</a>
            <span class="muted">{product.category} · Rating {product.rating} · Stock {product.stock}</span>
            <span class="price">{currency(product.price)}</span>
            <button type="button" data-testid="add" disabled={(cart[product.id] || 0) >= product.stock} onclick={() => add(product)}>Add to cart</button>
          </article>
        {/each}
      </div>
      <div class="paging">
        <button type="button" data-testid="prev-page" disabled={page <= 1} onclick={() => page--}>Previous</button>
        <span data-testid="page-number">{page}</span>
        <span class="muted">of {totalPages}</span>
        <button type="button" data-testid="next-page" disabled={page >= totalPages} onclick={() => page++}>Next</button>
      </div>
    </section>
  {/if}
</main>
<footer>Atlas Market · Demo storefront</footer>
