import { PRODUCTS, PAGE_SIZE, money, escapeHTML } from "./data.js";
import { store, getCartLines, getCartCount, getCartTotal, getCurrentUser } from "./store.js";
import { rules, field, setupForm } from "./validation.js";

const $ = selector => document.querySelector(selector);
const app = $("#app");
const header = $("#header");
let currentRoute = null;
let toastTimeout;

// DEMO ONLY: credentials are visible in browser source code.
const ADMIN_EMAIL = "admin@taluglog.store";
const ADMIN_PASSWORD = "TaluglogAdmin2026!";

const routes = [
  { pattern: /^\/$/, title: "Home", render: Home },
  { pattern: /^\/products$/, title: "Mga Produkto", render: Products, reactive: true },
  { pattern: /^\/product\/(\d+)$/, title: "Product Details", render: Detail, reactive: true },
  { pattern: /^\/cart$/, title: "Shopping Cart", render: Cart, reactive: true },
  { pattern: /^\/login$/, title: "Login", render: Login },
  { pattern: /^\/admin-login$/, title: "Admin Login", render: AdminLogin },
  { pattern: /^\/admin$/, title: "Admin Dashboard", render: AdminDashboard, admin: true },
  { pattern: /^\/signup$/, title: "Sign Up", render: Signup },
  { pattern: /^\/checkout$/, title: "Checkout", render: Checkout, auth: true },
  { pattern: /^\/orders$/, title: "My Orders", render: Orders, auth: true, reactive: true }
];

function parseRoute() {
  const [path, queryString] = (location.hash.slice(1) || "/").split("?");
  return { path: path || "/", query: new URLSearchParams(queryString || "") };
}
function navigate(path, replace = false) {
  const hash = `#${path}`;
  if (replace) location.replace(hash);
  else location.hash = hash;
}
function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => element.classList.remove("show"), 2200);
}

function renderHeader() {
  const state = store.getState();
  const { path } = parseRoute();
  const link = (href, label, extra = "") =>
    `<a href="#${href}" ${path === href ? 'aria-current="page"' : ""} ${extra}>${label}</a>`;

  header.innerHTML = `
    <div class="header-inner">
      <a class="brand" href="#/" aria-label="Sari-Sari Store Taluglog home">
        <span class="brand-mark">🏪</span>
        <span>Sari-Sari Store<br>Taluglog</span>
      </a>
      <nav class="nav-links" aria-label="Main navigation">
        ${link("/", "Home")}
        ${link("/products", "Products")}
        ${link("/cart", `Cart <span class="cart-count">${getCartCount(state)}</span>`, 'class="cart-link"')}
        ${state.session === ADMIN_EMAIL ? `${link("/admin", "Admin Dashboard")}<button type="button" data-action="logout">Log out</button>` :
          state.session ? `${link("/orders", "My Orders")}<button type="button" data-action="logout">Log out</button>` :
          `${link("/login", "Login")}${link("/signup", "Sign up")}${link("/admin-login", "Admin")}`}
      </nav>
    </div>`;
}

function render() {
  const { path, query } = parseRoute();
  const matchRoute = routes.map(route => ({ route, match: path.match(route.pattern) }))
    .find(item => item.match);
  const route = matchRoute?.route;
  const match = matchRoute?.match;

  if (route?.admin && store.getState().session !== ADMIN_EMAIL) {
    navigate("/admin-login", true);
    return;
  }

  if (route?.auth && !store.getState().session) {
    navigate(`/login?next=${encodeURIComponent(path)}`, true);
    return;
  }

  currentRoute = { route, path, query };
  const output = route ? route.render({ match: match?.slice(1) || [], query, state: store.getState() }) : NotFound();
  const html = Array.isArray(output) ? output[0] : output;
  app.innerHTML = html;
  if (Array.isArray(output) && output[1]) output[1](app);
  renderHeader();
  document.title = `${route?.title || "Page Not Found"} | Sari-Sari Store Taluglog`;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

window.addEventListener("hashchange", render);
store.subscribe(() => {
  renderHeader();
  if (currentRoute?.route?.reactive) {
    const y = window.scrollY;
    const { path, query } = parseRoute();
    const match = path.match(currentRoute.route.pattern);
    const output = currentRoute.route.render({ match: match?.slice(1) || [], query, state: store.getState() });
    const html = Array.isArray(output) ? output[0] : output;
    app.innerHTML = html;
    if (Array.isArray(output) && output[1]) output[1](app);
    window.scrollTo(0, y);
  }
});
document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;

  if (action === "add") {
    store.dispatch({ type: "cart/add", id: Number(button.dataset.id) });
    toast("Added to your cart!");
  }
  if (action === "quantity") {
    const id = Number(button.dataset.id);
    const change = Number(button.dataset.change);
    store.dispatch({ type: "cart/set", id, qty: (store.getState().cart[id] || 0) + change });
  }
  if (action === "remove") {
    store.dispatch({ type: "cart/set", id: Number(button.dataset.id), qty: 0 });
    toast("Item removed.");
  }
  if (action === "clear") {
    store.dispatch({ type: "cart/clear" });
    toast("Your cart is now empty.");
  }
  if (action === "logout") {
    store.dispatch({ type: "auth/logout" });
    navigate("/");
    toast("You have logged out.");
  }
});

function productCard(product) {
  return `<article class="product-card">
    <a class="product-visual" href="#/product/${product.id}" aria-label="View ${escapeHTML(product.name)}">${product.emoji}</a>
    <h3><a href="#/product/${product.id}">${escapeHTML(product.name)}</a></h3>
    <p class="product-category">${product.category}</p>
    <div class="product-bottom">
      <span class="price">${money(product.price)}</span>
      <button class="btn btn-small" data-action="add" data-id="${product.id}">+ Add to cart</button>
    </div>
  </article>`;
}

function Home({ state }) {
  const user = getCurrentUser(state);
  return `<section class="hero">
      <div>
        <span class="eyebrow">Welcome, suki!</span>
        <h1>${user ? `Hello, ${escapeHTML(user.name.split(" ")[0])}!` : "Your friendly neighborhood store."}</h1>
        <p>Mga paborito mong pang-araw-araw na bilihin, nasa isang lugar na. Mamili nang madali at convenient!</p>
        <a class="btn" href="#/products">Explore products <span aria-hidden="true">→</span></a>
      </div>
      <div class="hero-art" aria-hidden="true">🧺</div>
    </section>
    <div class="section-heading">
      <div><h2>Popular picks</h2><p>Mga madalas bilhin ng ating mga suki.</p></div>
      <a class="text-link" href="#/products">View all products →</a>
    </div>
    <section class="product-grid">${PRODUCTS.slice(0, 3).map(productCard).join("")}</section>
    <section class="section-heading"><div><h2>Why shop with us?</h2><p>Simple, convenient, and suki-friendly.</p></div></section>
    <section class="product-grid">
      <article class="content-card"><h3>🛒 Easy shopping</h3><p class="muted">Browse products and add your favorites to your cart.</p></article>
      <article class="content-card"><h3>📦 Order tracking</h3><p class="muted">Review the orders you placed in this demo store.</p></article>
      <article class="content-card"><h3>📱 Mobile friendly</h3><p class="muted">Use the store on your phone, tablet, or computer.</p></article>
    </section>`;
}

function getFilteredProducts(query) {
  const search = (query.get("q") || "").toLowerCase().trim();
  const category = query.get("category") || "";
  const sort = query.get("sort") || "";
  const list = PRODUCTS.filter(product =>
    (!category || product.category === category) &&
    (!search || product.name.toLowerCase().includes(search))
  );
  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

function Products({ query }) {
  const categories = ["", ...new Set(PRODUCTS.map(product => product.category))];
  const products = getFilteredProducts(query);
  const pageCount = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(query.get("page")) || 1), pageCount);
  const visible = products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const html = `<section class="page-head">
      <h1 class="page-title">Our Products</h1>
      <p>Find your everyday essentials at Sari-Sari Store Taluglog.</p>
    </section>
    <div class="filters">
      <input id="search" type="search" placeholder="Search products..." aria-label="Search products" value="${escapeHTML(query.get("q") || "")}">
      <select id="category" aria-label="Filter by category">
        ${categories.map(category => `<option value="${category}" ${query.get("category") === category ? "selected" : ""}>${category || "All categories"}</option>`).join("")}
      </select>
      <select id="sort" aria-label="Sort products">
        <option value="">Sort: Default</option>
        <option value="low" ${query.get("sort") === "low" ? "selected" : ""}>Price: Low to high</option>
        <option value="high" ${query.get("sort") === "high" ? "selected" : ""}>Price: High to low</option>
        <option value="name" ${query.get("sort") === "name" ? "selected" : ""}>Name: A to Z</option>
      </select>
    </div>
    <p class="muted">${products.length} product(s) found</p>
    ${visible.length ? `<section class="product-grid">${visible.map(productCard).join("")}</section>` :
      `<div class="empty-state"><div class="empty-icon">🔎</div><h2>No products found</h2><p>Try another keyword or category.</p></div>`}
    <nav class="pager" aria-label="Product pages">
      ${page > 1 ? `<a href="${makeProductURL(query, page - 1)}">← Previous</a>` : ""}
      <span>Page ${page} of ${pageCount}</span>
      ${page < pageCount ? `<a href="${makeProductURL(query, page + 1)}">Next →</a>` : ""}
    </nav>`;

  return [html, root => {
    const update = () => {
      const params = new URLSearchParams();
      const search = $("#search", root).value.trim();
      const category = $("#category", root).value;
      const sort = $("#sort", root).value;
      if (search) params.set("q", search);
      if (category) params.set("category", category);
      if (sort) params.set("sort", sort);
      const hash = `#/products${params.toString() ? `?${params}` : ""}`;
      history.replaceState(null, "", hash);
      render();
      const searchBox = $("#search");
      searchBox?.focus();
      if (searchBox) searchBox.setSelectionRange(searchBox.value.length, searchBox.value.length);
    };
    $("#search", root).addEventListener("input", update);
    $("#category", root).addEventListener("change", update);
    $("#sort", root).addEventListener("change", update);
  }];
}

function makeProductURL(query, page) {
  const params = new URLSearchParams(query);
  params.set("page", page);
  return `#/products?${params}`;
}

function Detail({ match, state }) {
  const product = PRODUCTS.find(item => item.id === Number(match[0]));
  if (!product) return NotFound();
  const quantity = state.cart[product.id] || 0;
  return `<p><a class="text-link" href="#/products">← Back to products</a></p>
    <section class="detail-layout">
      <div class="detail-visual">${product.emoji}</div>
      <div class="content-card detail-info">
        <span class="eyebrow">${product.category}</span>
        <h1>${escapeHTML(product.name)}</h1>
        <p class="muted">${escapeHTML(product.description)}</p>
        <p class="price">${money(product.price)}</p>
        <button class="btn" data-action="add" data-id="${product.id}">Add to cart</button>
        ${quantity ? `<p class="muted">Already in your cart: ${quantity}</p>` : ""}
      </div>
    </section>`;
}

function Cart({ state }) {
  const lines = getCartLines(state);
  if (!lines.length) return `<div class="page-head"><h1 class="page-title">Shopping Cart</h1></div>
    <div class="empty-state"><div class="empty-icon">🛒</div><h2>Your cart is empty</h2><p>Looks like you haven't added anything yet.</p><a class="btn" href="#/products">Start shopping</a></div>`;

  return `<section class="page-head"><h1 class="page-title">Shopping Cart</h1><p>Review your items before checkout.</p></section>
    <div class="table-wrap"><table>
      <thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th>Action</th></tr></thead>
      <tbody>${lines.map(({ product, qty }) => `<tr>
        <td>${product.emoji} ${escapeHTML(product.name)}</td>
        <td>${money(product.price)}</td>
        <td><span class="qty-control">
          <button data-action="quantity" data-id="${product.id}" data-change="-1" aria-label="Decrease quantity">−</button>
          <strong>${qty}</strong>
          <button data-action="quantity" data-id="${product.id}" data-change="1" aria-label="Increase quantity">+</button>
        </span></td>
        <td><strong>${money(product.price * qty)}</strong></td>
        <td><button class="btn btn-light btn-small" data-action="remove" data-id="${product.id}">Remove</button></td>
      </tr>`).join("")}</tbody>
    </table></div>
    <div class="cart-summary">
      <button class="btn btn-light" data-action="clear">Clear cart</button>
      <div><span class="muted">Total</span><div class="total">${money(getCartTotal(state))}</div></div>
      <a class="btn btn-dark" href="#/checkout">Proceed to checkout →</a>
    </div>`;
}

function Login({ query }) {
  const html = `<section class="page-head"><h1 class="page-title">Welcome back</h1><p>Log in to view your orders and checkout.</p></section>
    <form class="form-card" id="login-form" novalidate>
      <p class="form-message" id="form-message" role="alert"></p>
      ${field("email", "Email address", "email", { autocomplete: "email" })}
      ${field("password", "Password", "password", { autocomplete: "current-password" })}
      <button class="btn btn-dark" type="submit">Log in</button>
      <p class="muted">New here? <a class="text-link" href="#/signup">Create an account</a></p>
      <p class="muted">Store owner? <a class="text-link" href="#/admin-login">Admin login</a></p>
    </form>`;
  return [html, root => setupForm($("#login-form", root), {
    email: [rules.required(), rules.email],
    password: [rules.required()]
  }, async data => {
    await new Promise(resolve => setTimeout(resolve, 250));
    const email = data.email.trim().toLowerCase();
    if (email === ADMIN_EMAIL && data.password === ADMIN_PASSWORD) {
      store.dispatch({ type: "auth/login", email: ADMIN_EMAIL });
      navigate("/admin");
      toast("Welcome, Admin!");
      return;
    }
    const user = store.getState().users.find(item => item.email === email && item.password === data.password);
    if (!user) {
      $("#form-message", root).textContent = "Incorrect email or password. Please try again.";
      return;
    }
    store.dispatch({ type: "auth/login", email });
    const next = query.get("next");
    navigate(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
    toast("You are now logged in.");
  })];
}

function Signup() {
  const html = `<section class="page-head"><h1 class="page-title">Create your account</h1><p>Join our suki community.</p></section>
    <form class="form-card" id="signup-form" novalidate>
      ${field("name", "Full name", "text", { autocomplete: "name" })}
      ${field("email", "Email address", "email", { autocomplete: "email" })}
      ${field("password", "Password (8+ characters, include a number)", "password", { autocomplete: "new-password" })}
      ${field("confirm", "Confirm password", "password", { autocomplete: "new-password" })}
      <div class="check-row"><input type="checkbox" id="agree" name="agree"><label for="agree">I agree to the store demo terms.</label></div>
      <small class="form-error" data-error="agree" id="agree-error"></small>
      <button class="btn btn-dark" type="submit">Create account</button>
      <p class="muted">Already registered? <a class="text-link" href="#/login">Log in</a></p>
    </form>`;
  return [html, root => setupForm($("#signup-form", root), {
    name: [rules.required()],
    email: [rules.required(), rules.email],
    password: [rules.required(), rules.minLength(8), rules.hasNumber],
    confirm: [rules.required(), rules.matches("password")],
    agree: [rules.agreed]
  }, async data => {
    await new Promise(resolve => setTimeout(resolve, 250));
    const email = data.email.trim().toLowerCase();
    if (store.getState().users.some(user => user.email === email)) {
      root.querySelector('[data-error="email"]').textContent = "This email is already registered.";
      return;
    }
    store.dispatch({ type: "auth/signup", user: { name: data.name.trim(), email, password: data.password } });
    navigate("/");
    toast("Your account has been created!");
  })];
}


function AdminLogin() {
  const html = `<section class="page-head"><h1 class="page-title">Admin Login</h1><p>Sign in to manage Sari-Sari Store Taluglog.</p></section>
    <form class="form-card" id="admin-login-form" novalidate>
      <p class="form-message" id="admin-form-message" role="alert"></p>
      ${field("email", "Admin email", "email", { autocomplete: "username" })}
      ${field("password", "Admin password", "password", { autocomplete: "current-password" })}
      <button class="btn btn-dark" type="submit">Sign in as Admin</button>
      <p class="muted"><a class="text-link" href="#/">← Back to store</a></p>
    </form>`;
  return [html, root => setupForm($("#admin-login-form", root), {
    email: [rules.required(), rules.email], password: [rules.required()]
  }, async data => {
    const email = data.email.trim().toLowerCase();
    if (email !== ADMIN_EMAIL || data.password !== ADMIN_PASSWORD) {
      $("#admin-form-message", root).textContent = "Invalid admin email or password.";
      return;
    }
    store.dispatch({ type: "auth/login", email: ADMIN_EMAIL });
    navigate("/admin");
    toast("Welcome, Admin!");
  })];
}

function AdminDashboard({ state }) {
  const totalSales = state.orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const customers = state.users.length;
  const orders = state.orders.length;
  return `<section class="page-head admin-heading">
      <div><span class="eyebrow">STORE MANAGEMENT</span><h1 class="page-title">Admin Dashboard</h1><p>Welcome, Store Admin. Here is your store overview.</p></div>
      <span class="admin-pill">Administrator</span>
    </section>
    <section class="admin-stats">
      <article class="admin-stat"><span>Total Orders</span><strong>${orders}</strong><small>All placed demo orders</small></article>
      <article class="admin-stat"><span>Registered Customers</span><strong>${customers}</strong><small>Customer accounts</small></article>
      <article class="admin-stat"><span>Total Sales</span><strong>${money(totalSales)}</strong><small>Based on saved orders</small></article>
    </section>
    <section class="section-heading admin-section-title"><div><h2>Recent Orders</h2><p>Review orders submitted by customers.</p></div></section>
    ${orders ? `<div class="table-wrap"><table><thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Payment</th><th>Total</th></tr></thead>
      <tbody>${state.orders.map(order => `<tr><td><strong>${escapeHTML(order.id)}</strong></td><td>${escapeHTML(order.recipient || "Customer")}</td><td>${escapeHTML(order.date || "-")}</td><td>${escapeHTML(order.payment || "-")}</td><td><strong>${money(order.total || 0)}</strong></td></tr>`).join("")}</tbody></table></div>` :
      `<div class="empty-state"><div class="empty-icon">📦</div><h2>No orders yet</h2><p>Customer orders will appear here after checkout.</p></div>`}
    <section class="admin-note"><strong>Demo reminder:</strong> This dashboard reads data saved in this browser only. It is not connected to a real database.</section>`;
}

function Checkout({ state }) {
  const lines = getCartLines(state);
  if (!lines.length) return `<div class="page-head"><h1 class="page-title">Checkout</h1></div>
    <div class="empty-state"><div class="empty-icon">🧺</div><h2>Your cart is empty</h2><a class="btn" href="#/products">Browse products</a></div>`;

  const user = getCurrentUser(state);
  const html = `<section class="page-head"><h1 class="page-title">Checkout</h1><p>Enter your delivery details to place your demo order.</p></section>
    <div class="checkout-layout">
      <form class="form-card" id="checkout-form" novalidate>
        ${field("name", "Recipient name", "text", { value: escapeHTML(user?.name || ""), autocomplete: "name" })}
        ${field("phone", "Mobile number", "tel", { autocomplete: "tel" })}
        ${field("address", "Complete delivery address", "textarea")}
        ${field("payment", "Payment method", "select", { options: ["Cash on delivery", "GCash (demo only)"] })}
        <button class="btn btn-dark" type="submit">Place order</button>
      </form>
      <aside class="content-card summary-card">
        <h2>Order summary</h2>
        ${lines.map(({ product, qty }) => `<div class="summary-line"><span>${qty} × ${escapeHTML(product.name)}</span><strong>${money(product.price * qty)}</strong></div>`).join("")}
        <div class="summary-line"><strong>Total</strong><strong class="total">${money(getCartTotal(state))}</strong></div>
        <p class="muted">This is a demo checkout. No actual payment will be collected.</p>
      </aside>
    </div>`;
  return [html, root => setupForm($("#checkout-form", root), {
    name: [rules.required()],
    phone: [rules.required(), rules.phone],
    address: [rules.required(), rules.minLength(10)],
    payment: [rules.required()]
  }, async data => {
    const latestState = store.getState();
    const order = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      date: new Date().toLocaleString("en-PH"),
      items: getCartLines(latestState).map(({ product, qty }) => ({
        name: product.name, qty, price: product.price
      })),
      total: getCartTotal(latestState),
      payment: data.payment,
      recipient: data.name.trim(),
      phone: data.phone.trim(),
      address: data.address.trim()
    };
    store.dispatch({ type: "order/place", order });
    navigate("/orders");
    toast(`Order ${order.id} has been placed.`);
  })];
}

function Orders({ state }) {
  if (!state.orders.length) return `<section class="page-head"><h1 class="page-title">My Orders</h1></section>
    <div class="empty-state"><div class="empty-icon">📦</div><h2>No orders yet</h2><p>Your placed orders will appear here.</p><a class="btn" href="#/products">Shop now</a></div>`;

  return `<section class="page-head"><h1 class="page-title">My Orders</h1><p>Here are the orders saved in this browser.</p></section>
    ${state.orders.map(order => `<article class="content-card order-card">
      <div class="order-top"><span class="order-id">${escapeHTML(order.id)}</span><span class="muted">${escapeHTML(order.date)}</span></div>
      <p>${order.items.map(item => `${item.qty} × ${escapeHTML(item.name)}`).join(", ")}</p>
      <p class="muted">${escapeHTML(order.payment)} · ${escapeHTML(order.address)}</p>
      <strong class="total">${money(order.total)}</strong>
    </article>`).join("")}`;
}

function NotFound() {
  return `<div class="empty-state"><div class="empty-icon">🤔</div><h2>Page not found</h2><p>The page you're looking for doesn't exist.</p><a class="btn" href="#/">Back to home</a></div>`;
}

render();
