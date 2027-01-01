<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';

const pageSize = 24;
const products = ref([]);
const orders = ref([]);
const loading = ref(true);
const orderLoading = ref(false);
const checkingOut = ref(false);
const error = ref('');
const receipt = ref('');
const search = ref('');
const category = ref('all');
const sort = ref('id');
const page = ref(1);
const route = ref(readRoute());
const cart = ref(readCart());

const links = ['catalog', 'cart', 'orders', 'dashboard'];
const money = cents => '$' + (cents / 100).toFixed(2);
const categories = computed(() => [...new Set(products.value.map(product => product.category))].sort());
const productMap = computed(() => new Map(products.value.map(product => [product.id, product])));
const matching = computed(() => {
  const query = search.value.trim().toLowerCase();
  const filtered = products.value.filter(p =>
    p.name.toLowerCase().includes(query) && (category.value === 'all' || p.category === category.value));
  return filtered.sort((a, b) => sort.value === 'price-asc' ? a.price - b.price || a.id - b.id
    : sort.value === 'price-desc' ? b.price - a.price || a.id - b.id : a.id - b.id);
});
const pages = computed(() => Math.max(1, Math.ceil(matching.value.length / pageSize)));
const visible = computed(() => matching.value.slice((page.value - 1) * pageSize, page.value * pageSize));
const detail = computed(() => productMap.value.get(Number(route.value.split('/')[1])));
const cartCount = computed(() => Object.values(cart.value).reduce((sum, quantity) => sum + quantity, 0));
const rows = computed(() => Object.entries(cart.value).map(([id, quantity]) => ({
  product: productMap.value.get(Number(id)), quantity
})).filter(row => row.product));
const subtotal = computed(() => rows.value.reduce((sum, row) => sum + row.product.price * row.quantity, 0));
const stock = computed(() => products.value.reduce((sum, product) => sum + product.stock, 0));
const average = computed(() => products.value.length
  ? products.value.reduce((sum, product) => sum + product.price, 0) / products.value.length : 0);

watch([search, category, sort], () => {page.value = 1;});
watch(pages, count => {page.value = Math.min(page.value, count);});
watch(cart, value => {
  try { localStorage.setItem('atlas-market-cart', JSON.stringify(value)); }
  catch { /* Browsing can continue without persistence. */ }
}, {deep: true, flush: 'sync'});

function readRoute() {
  const hash = location.hash.slice(1) || 'catalog';
  return linksSafe(hash) || /^product\/\d+$/.test(hash) ? hash : 'catalog';
}
function linksSafe(value) {
  return ['catalog', 'cart', 'orders', 'dashboard'].includes(value);
}
function readCart() {
  try {
    const stored = JSON.parse(localStorage.getItem('atlas-market-cart') || '{}');
    return Object.fromEntries(Object.entries(stored).filter(([id, qty]) =>
      /^\d+$/.test(id) && Number.isSafeInteger(qty) && qty > 0));
  } catch { return {}; }
}
async function request(path, init) {
  const response = await fetch(path, init);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
async function loadProducts() {
  loading.value = true;
  try { products.value = (await request('/api/products')).products; }
  catch (err) { error.value = err.message; }
  finally { loading.value = false; }
}
let orderGeneration = 0;
async function loadOrders() {
  const generation = ++orderGeneration;
  orderLoading.value = true;
  try {
    const data = await request('/api/orders');
    if (generation === orderGeneration) orders.value = data.orders;
  } catch (err) { if (generation === orderGeneration) error.value = err.message; }
  finally { if (generation === orderGeneration) orderLoading.value = false; }
}
function syncRoute() {
  const next = readRoute();
  if (next !== route.value) {
    route.value = next;
    error.value = '';
  }
  if (next === 'orders') loadOrders();
}
function add(product) {
  const quantity = cart.value[product.id] || 0;
  if (quantity < product.stock) cart.value[product.id] = quantity + 1;
}
function updateQuantity(product, event) {
  const value = Number(event.target.value);
  if (Number.isSafeInteger(value) && value > 0 && value <= product.stock) {
    cart.value[product.id] = value;
  } else {
    event.target.value = cart.value[product.id];
  }
}
function remove(id) {
  delete cart.value[id];
}
async function checkout() {
  if (checkingOut.value || !rows.value.length) return;
  checkingOut.value = true;
  error.value = '';
  receipt.value = '';
  const items = rows.value.map(row => ({id: row.product.id, quantity: row.quantity}));
  try {
    const {order} = await request('/api/orders', {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({items})
    });
    cart.value = {};
    receipt.value = String(order.id);
    await loadProducts();
  } catch (err) { error.value = err.message; }
  finally { checkingOut.value = false; }
}
onMounted(() => {
  window.addEventListener('hashchange', syncRoute);
  loadProducts();
  syncRoute();
});
onUnmounted(() => window.removeEventListener('hashchange', syncRoute));
</script>

<template>
  <header>
    <strong>Atlas Market</strong>
    <nav aria-label="Main navigation">
      <a v-for="link in links" :key="link" :href="'#' + link" :data-testid="'nav-' + link"
         :aria-current="route === link ? 'page' : undefined">
        {{ link[0].toUpperCase() + link.slice(1) }}
        <span v-if="link === 'cart'">(<span data-testid="cart-count">{{ cartCount }}</span>)</span>
      </a>
    </nav>
  </header>
  <main>
    <p v-if="error" role="alert" class="notice">{{ error }}</p>
    <section v-if="route === 'catalog'" data-testid="catalog">
      <div class="hero">
        <h1>Explore the market</h1>
        <p>Discover {{ products.length }} products across our collection.</p>
      </div>
      <div class="controls">
        <label>Search <input v-model="search" type="search" placeholder="Find a product" data-testid="search"></label>
        <label>Category <select v-model="category" data-testid="category"><option value="all">All</option>
          <option v-for="item in categories" :key="item" :value="item">{{ item }}</option></select></label>
        <label>Sort <select v-model="sort" data-testid="sort"><option value="id">Default</option>
          <option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
      </div>
      <p data-testid="result-count" aria-live="polite">{{ matching.length }} of {{ products.length }} products</p>
      <p v-if="loading">Loading products…</p>
      <div v-else class="grid">
        <article v-for="p in visible" :key="p.id" :data-id="p.id" data-testid="product-card" class="card">
          <div class="art" aria-hidden="true">{{ p.category.slice(0, 2).toUpperCase() }}</div>
          <a :href="'#product/' + p.id" data-testid="product-name">{{ p.name }}</a>
          <span class="muted">{{ p.category }} · ★ {{ p.rating }}</span>
          <span class="muted">{{ p.stock }} in stock</span>
          <span class="price">{{ money(p.price) }}</span>
          <button type="button" data-testid="add" @click="add(p)" :disabled="(cart[p.id] || 0) >= p.stock">Add</button>
        </article>
      </div>
      <p v-if="!loading && !matching.length">No matching products.</p>
      <div class="paging">
        <button type="button" data-testid="prev-page" @click="page--" :disabled="page <= 1">Previous</button>
        <span data-testid="page-number">Page {{ page }} of {{ pages }}</span>
        <button type="button" data-testid="next-page" @click="page++" :disabled="page >= pages">Next</button>
      </div>
    </section>
    <section v-else-if="route.startsWith('product/')" data-testid="detail">
      <a href="#catalog">← Back to catalog</a>
      <p v-if="loading">Loading product…</p>
      <article v-else-if="detail" class="detail">
        <div class="art" aria-hidden="true">{{ detail.category.slice(0, 2).toUpperCase() }}</div>
        <h1>{{ detail.name }}</h1>
        <p>{{ detail.description }}</p>
        <p class="muted">{{ detail.category }} · ★ {{ detail.rating }} · {{ detail.stock }} in stock</p>
        <p class="price">{{ money(detail.price) }}</p>
        <button type="button" data-testid="add" @click="add(detail)" :disabled="(cart[detail.id] || 0) >= detail.stock">Add</button>
      </article>
      <p v-else>Product not found.</p>
    </section>
    <section v-else-if="route === 'cart'" data-testid="cart">
      <h1>Your cart</h1>
      <p v-if="receipt" class="notice" data-testid="receipt" role="status">Order confirmed: {{ receipt }}</p>
      <p v-if="!rows.length">Your cart is empty.</p>
      <div v-for="row in rows" :key="row.product.id" :data-id="row.product.id" data-testid="cart-row" class="row">
        <strong>{{ row.product.name }}</strong><span>{{ money(row.product.price) }}</span>
        <label>Quantity <input type="number" min="1" :max="row.product.stock" :value="row.quantity"
          data-testid="quantity" @change="updateQuantity(row.product, $event)" :disabled="checkingOut"></label>
        <button type="button" data-testid="remove" @click="remove(row.product.id)" :disabled="checkingOut">Remove</button>
      </div>
      <p class="price">Subtotal: <span data-testid="subtotal">{{ money(subtotal) }}</span></p>
      <button type="button" data-testid="checkout" @click="checkout" :disabled="checkingOut || !rows.length">{{ checkingOut ? 'Checking out…' : 'Checkout' }}</button>
    </section>
    <section v-else-if="route === 'orders'" data-testid="orders">
      <h1>Orders</h1>
      <p v-if="orderLoading">Loading orders…</p>
      <p v-else-if="!orders.length">No orders yet.</p>
      <div v-for="order in orders" :key="order.id" data-testid="order-row" class="row">
        <strong>{{ order.id }}</strong><span>{{ order.createdAt }}</span><span class="price">{{ money(order.total) }}</span>
      </div>
    </section>
    <section v-else-if="route === 'dashboard'" data-testid="dashboard">
      <h1>Dashboard</h1>
      <div class="metrics">
        <div class="metric"><h2>Products</h2><strong>{{ products.length }}</strong></div>
        <div class="metric"><h2>Units in stock</h2><strong>{{ stock }}</strong></div>
        <div class="metric"><h2>Average price</h2><strong>{{ money(average) }}</strong></div>
      </div>
    </section>
  </main>
  <footer>Atlas Market · Demo store</footer>
</template>
