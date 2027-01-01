import { ChangeDetectionStrategy, Component, computed, HostListener, OnInit, signal } from '@angular/core';

interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  rating: number;
  description: string;
}

interface OrderItem { id: number; quantity: number; }
interface Order {
  id: string;
  total: number;
  items: OrderItem[];
  createdAt: string;
}
type Cart = Record<number, number>;
type View = 'catalog' | 'cart' | 'orders' | 'dashboard' | 'product';
type Sort = 'id' | 'price-asc' | 'price-desc';

const PAGE_SIZE = 24;
const CART_KEY = 'atlas-market-cart';
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function restoreCart(): Cart {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
    const cart: Cart = {};
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
      for (const [id, quantity] of Object.entries(stored)) {
        const productId = Number(id);
        if (Number.isSafeInteger(productId) && productId > 0
          && typeof quantity === 'number' && Number.isSafeInteger(quantity) && quantity > 0) {
          cart[productId] = quantity;
        }
      }
    }
    return cart;
  } catch {
    return {};
  }
}

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch('/api/' + path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent implements OnInit {
  readonly products = signal<Product[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly cart = signal<Cart>(restoreCart());
  readonly view = signal<View>('catalog');
  readonly productId = signal<number | null>(null);
  readonly search = signal('');
  readonly category = signal('all');
  readonly sort = signal<Sort>('id');
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly ordering = signal(false);
  readonly error = signal('');
  readonly receipt = signal('');

  readonly categories = computed(() => [...new Set(this.products().map(product => product.category))].sort());
  readonly byId = computed(() => new Map(this.products().map(product => [product.id, product])));
  readonly detail = computed(() => this.byId().get(this.productId() ?? -1));
  readonly filtered = computed(() => {
    const search = this.search().toLowerCase();
    const category = this.category();
    const sort = this.sort();
    const results = this.products().filter(product =>
      product.name.toLowerCase().includes(search) && (category === 'all' || product.category === category)
    );
    return results.sort((a, b) => sort === 'price-asc' ? a.price - b.price || a.id - b.id
      : sort === 'price-desc' ? b.price - a.price || a.id - b.id : a.id - b.id);
  });
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  readonly visible = computed(() => this.filtered().slice((this.page() - 1) * PAGE_SIZE, this.page() * PAGE_SIZE));
  readonly cartCount = computed(() => Object.values(this.cart()).reduce((total, quantity) => total + quantity, 0));
  readonly cartRows = computed(() => Object.entries(this.cart()).flatMap(([id, quantity]) => {
    const product = this.byId().get(Number(id));
    return product ? [{ product, quantity }] : [];
  }));
  readonly subtotal = computed(() => this.cartRows().reduce((total, row) => total + row.product.price * row.quantity, 0));
  readonly totalStock = computed(() => this.products().reduce((total, product) => total + product.stock, 0));
  readonly averagePrice = computed(() => this.products().length
    ? this.products().reduce((total, product) => total + product.price, 0) / this.products().length
    : 0);

  ngOnInit(): void {
    this.updateRoute();
    void this.loadProducts();
  }

  @HostListener('window:hashchange')
  updateRoute(): void {
    const route = window.location.hash.slice(1) || 'catalog';
    const match = /^product\/(\d+)$/.exec(route);
    this.error.set('');
    if (match) {
      this.productId.set(Number(match[1]));
      this.view.set('product');
      return;
    }
    const next = (['cart', 'orders', 'dashboard'] as const).find(view => view === route) || 'catalog';
    this.view.set(next);
    if (next === 'orders') void this.loadOrders();
  }

  async loadProducts(): Promise<void> {
    this.loading.set(true);
    try {
      const data = await api<{ products: Product[] }>('products');
      this.products.set(data.products);
      this.page.set(Math.min(this.page(), this.pageCount()));
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : String(error));
    } finally {
      this.loading.set(false);
    }
  }

  async loadOrders(): Promise<void> {
    try {
      const data = await api<{ orders: Order[] }>('orders');
      this.orders.set(data.orders);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : String(error));
    }
  }

  setSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  setCategory(value: string): void {
    this.category.set(value);
    this.page.set(1);
  }

  setSort(value: string): void {
    if (value === 'id' || value === 'price-asc' || value === 'price-desc') {
      this.sort.set(value);
      this.page.set(1);
    }
  }

  changePage(delta: number): void {
    this.page.update(current => Math.max(1, Math.min(this.pageCount(), current + delta)));
  }

  money(cents: number): string {
    return currency.format(cents / 100);
  }

  add(product: Product): void {
    const quantity = this.cart()[product.id] ?? 0;
    if (quantity < product.stock) this.updateQuantity(product, quantity + 1);
  }

  updateQuantity(product: Product, quantity: number): void {
    if (!Number.isFinite(quantity)) return;
    if (product.stock < 1) {
      this.remove(product.id);
      return;
    }
    const next = Math.max(1, Math.min(product.stock, Math.floor(quantity)));
    if (this.cart()[product.id] !== next) this.saveCart({ ...this.cart(), [product.id]: next });
  }

  remove(id: number): void {
    const next = { ...this.cart() };
    delete next[id];
    this.saveCart(next);
  }

  private saveCart(next: Cart): void {
    this.cart.set(next);
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(next));
    } catch {
      // The in-memory cart remains usable if persistence is unavailable.
    }
  }

  async checkout(): Promise<void> {
    if (this.ordering() || !this.cartRows().length) return;
    this.error.set('');
    this.receipt.set('');
    this.ordering.set(true);
    try {
      const items = this.cartRows().map(row => ({ id: row.product.id, quantity: row.quantity }));
      const { order } = await api<{ order: Order }>('orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items })
      });
      this.saveCart({});
      this.receipt.set(order.id);
      await this.loadProducts();
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : String(error));
    } finally {
      this.ordering.set(false);
    }
  }
}
