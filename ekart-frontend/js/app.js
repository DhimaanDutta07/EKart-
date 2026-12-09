// ---------- helpers ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n) || 0);
const app = $("#app");
const state = { products: [], adminTab: "products", query: "", sort: "default", inStock: false };

function toast(msg, kind = "") {
  const t = document.createElement("div");
  t.className = "toast " + kind; t.textContent = msg;
  $("#toasts").append(t); setTimeout(() => t.remove(), 4200);
}
const loading = () => (app.innerHTML = `<div class="spinner">Loading…</div>`);
const errBox = (e) => `<div class="alert" role="alert">${esc(e.message || e)}</div>`;
async function run(fn, okMsg) {
  try { const r = await fn(); if (okMsg) toast(okMsg, "ok"); return r; }
  catch (e) { toast(e.message, "err"); return undefined; }
}
function hue(name) { let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
const tile = (p, href) => `<a class="tile" ${href ? `href="${href}"` : ""} aria-hidden="true" style="background:linear-gradient(135deg,hsl(${hue(p.product_name)} 45% 32%),hsl(${(hue(p.product_name) + 40) % 360} 50% 22%))">${esc((p.product_name || "?")[0].toUpperCase())}<img src="${productImageUrl(p)}" alt="" loading="lazy" onerror="if(this.src.indexOf('_default')<0){this.src='images/_default.svg'}else{this.remove()}"></a>`;
const stockInfo = (q) => q <= 0 ? ["out", "Out of stock"] : q <= 10 ? ["low", `Only ${q} left`] : ["ok", `${q} in stock`];
const isAdmin = () => !!Auth.get()?.is_admin;
// ---------- orders placed from this browser ----------
// The backend's GET /order/get_orders is the admin "all orders" route, so normal users get
// their own list from the orders they place here (create_order returns the new order's id).
const MyOrders = {
  key() { return "ekart_orders_" + (Auth.get()?.email || "anon"); },
  get() { try { return JSON.parse(localStorage.getItem(this.key())) || []; } catch { return []; } },
  add(item, resp) {
    const o = Array.isArray(resp) ? resp[0] : resp;
    const id = o?.id ?? o?.order_id;
    const list = this.get();
    list.unshift({ id, product_id: o?.product_id ?? item.id, product_name: item.name, quantity: item.qty, total_price: o?.total_price ?? item.qty * item.price });
    localStorage.setItem(this.key(), JSON.stringify(list));
  },
  remove(id) { localStorage.setItem(this.key(), JSON.stringify(this.get().filter(o => String(o.id) !== String(id)))); },
  has(id) { return this.get().some(o => String(o.id) === String(id)); },
};

// ---------- cart ----------
const Cart = {
  get() { try { return JSON.parse(localStorage.getItem("ekart_cart")) || []; } catch { return []; } },
  save(c) { localStorage.setItem("ekart_cart", JSON.stringify(c)); renderNav(); },
  count() { return this.get().reduce((s, i) => s + i.qty, 0); },
  total() { return this.get().reduce((s, i) => s + i.qty * i.price, 0); },
  add(p, n = 1) {
    const c = this.get(); const it = c.find(i => i.id === p.id);
    const max = p.product_quantity;
    if (it) it.qty = Math.min(it.qty + n, max); else c.push({ id: p.id, name: p.product_name, price: p.product_prize, qty: Math.min(n, max), max });
    this.save(c);
  },
  setQty(id, q) { const c = this.get(); const it = c.find(i => i.id === id); if (!it) return; it.qty = Math.max(1, Math.min(q, it.max)); this.save(c); },
  remove(id) { this.save(this.get().filter(i => i.id !== id)); },
  clear() { this.save([]); },
};

// ---------- nav ----------
function renderNav() {
  const auth = Auth.get(); const loggedIn = Auth.isLoggedIn(); const here = location.hash || "#/";
  const a = (href, label) => `<a href="${href}" class="${here === href ? "on" : ""}">${label}</a>`;
  const n = Cart.count();
  $("#nav").innerHTML = loggedIn
    ? a("#/", "Shop") + a("#/cart", `Cart${n ? `<span class="badge">${n}</span>` : ""}`) + a("#/orders", "Orders") + (isAdmin() ? a("#/admin", "Admin") : "") +
      `<span style="color:#cfe3e8;padding:0 8px">${esc(auth?.email || "")}</span><button data-action="logout">Log out</button>`
    : a("#/login", "Log in") + a("#/register", "Create account");
}

// ---------- modal ----------
function openModal(html) {
  $("#modal-root").innerHTML = `<div class="scrim" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" onclick="event.stopPropagation()">${html}</div></div>`;
  const f = $("#modal-root input, #modal-root textarea"); if (f) f.focus();
}
const closeModal = () => ($("#modal-root").innerHTML = "");

// ---------- pages ----------
async function ensureProducts(force) {
  if (force || !state.products.length) state.products = (await API.products()) || [];
  return state.products;
}

function productCard(p) {
  const [cls, label] = stockInfo(p.product_quantity);
  return `<article class="card">${tile(p, `#/product/${p.id}`)}
    <div class="body"><h3><a href="#/product/${p.id}">${esc(p.product_name)}</a></h3>
    <div class="price">${money(p.product_prize)}</div><div class="stock ${cls}">${label}</div>
    <div class="actions"><button class="btn sm" data-action="add" data-id="${p.id}" ${p.product_quantity <= 0 ? "disabled" : ""}>Add to cart</button>
    <a class="btn sm ghost" href="#/product/${p.id}">Details</a></div></div></article>`;
}

function shopList() {
  let list = state.products.filter(p => p.product_name.toLowerCase().includes(state.query.toLowerCase()));
  if (state.inStock) list = list.filter(p => p.product_quantity > 0);
  const s = state.sort;
  if (s === "low") list.sort((a, b) => a.product_prize - b.product_prize);
  if (s === "high") list.sort((a, b) => b.product_prize - a.product_prize);
  if (s === "name") list.sort((a, b) => a.product_name.localeCompare(b.product_name));
  $("#shop-grid").innerHTML = list.length ? list.map(productCard).join("")
    : `<div class="empty grow"><h3>No products match</h3><p>Try a different search or clear the filters.</p></div>`;
}

async function pageShop() {
  loading();
  try { await ensureProducts(true); } catch (e) { app.innerHTML = errBox(e); return; }
  app.innerHTML = `<section class="hero"><h1>Everything for home and desk</h1><p class="muted">${state.products.length} products, delivered fast.</p></section>
  <div class="toolbar"><input id="q" type="search" placeholder="Search products" aria-label="Search products" value="${esc(state.query)}">
  <select id="sort" aria-label="Sort"><option value="default">Sort: featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name: A to Z</option></select>
  <label class="row" style="margin:0"><input id="stock" type="checkbox" style="width:auto" ${state.inStock ? "checked" : ""}> In stock only</label></div>
  <div class="grid" id="shop-grid"></div>`;
  $("#sort").value = state.sort; shopList();
  $("#q").oninput = (e) => { state.query = e.target.value; shopList(); };
  $("#sort").onchange = (e) => { state.sort = e.target.value; shopList(); };
  $("#stock").onchange = (e) => { state.inStock = e.target.checked; shopList(); };
}

async function pageProduct(id) {
  loading();
  let p; try { p = await API.product(id); } catch (e) { app.innerHTML = errBox(e) + `<a href="#/">Back to shop</a>`; return; }
  const [cls, label] = stockInfo(p.product_quantity);
  app.innerHTML = `<p><a href="#/">← All products</a></p><div class="detail">${tile(p)}
  <div><h1>${esc(p.product_name)}</h1><div class="price" style="font-size:1.8rem">${money(p.product_prize)}</div>
  <p class="stock ${cls}">${label}</p>
  <div class="row"><div class="qty"><button data-action="dq" data-d="-1" aria-label="Decrease">−</button><span id="dq">1</span><button data-action="dq" data-d="1" aria-label="Increase">+</button></div>
  <button class="btn" id="addbtn" data-action="add-detail" ${p.product_quantity <= 0 ? "disabled" : ""}>Add to cart</button></div></div></div>`;
  app.dataset.max = p.product_quantity; window._p = p;
}

function pageCart() {
  const c = Cart.get();
  if (!c.length) { app.innerHTML = `<div class="empty"><h3>Your cart is empty</h3><p>Add something from the shop to get started.</p><a class="btn" href="#/">Browse products</a></div>`; return; }
  app.innerHTML = `<h1>Your cart</h1><div class="tablewrap"><table><thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th></th></tr></thead><tbody>
  ${c.map(i => `<tr><td><a href="#/product/${i.id}">${esc(i.name)}</a></td><td>${money(i.price)}</td>
  <td><div class="qty"><button data-action="cq" data-id="${i.id}" data-d="-1" aria-label="Decrease">−</button><span>${i.qty}</span><button data-action="cq" data-id="${i.id}" data-d="1" aria-label="Increase">+</button></div></td>
  <td>${money(i.price * i.qty)}</td><td><button class="btn sm danger" data-action="rm" data-id="${i.id}">Remove</button></td></tr>`).join("")}</tbody></table></div>
  <div class="summary"><span>Total</span><span>${money(Cart.total())}</span></div>
  <div class="row"><button class="btn" data-action="checkout">Place order</button><button class="btn ghost" data-action="clear-cart">Clear cart</button></div>`;
}

function authForm(kind) {
  const reg = kind === "register";
  app.innerHTML = `<div class="panel narrow"><h2>${reg ? "Create your account" : "Log in to EKart"}</h2><div id="ferr"></div>
  <form data-form="${kind}">${reg ? `<label>Username<input name="Username" required autocomplete="username"></label>` : ""}
  <label>Email<input name="email" type="email" required autocomplete="email"></label>
  <label>Password<input name="password" type="password" required minlength="${reg ? 6 : 1}" autocomplete="${reg ? "new-password" : "current-password"}"></label>
  <button class="btn" style="width:100%">${reg ? "Create account" : "Log in"}</button></form>
  <p class="muted">${reg ? `Already registered? <a href="#/login">Log in</a>` : `New here? <a href="#/register">Create an account</a>`}</p></div>`;
}

async function pageOrders() {
  loading();
  let rows, note = "";
  const products = await API.products().catch(() => []);
  const pm = Object.fromEntries(products.map(p => [p.id, p]));
  if (isAdmin()) {
    try { const r = await API.orders(); rows = (Array.isArray(r) ? r : r?.orders || []).map(o => ({ ...o, mine: MyOrders.has(o.id) })); note = "All customers' orders (admin view)."; }
    catch (e) { app.innerHTML = `<h1>Orders</h1>` + errBox(e); return; }
  } else {
    rows = MyOrders.get().map(o => ({ ...o, mine: true })); note = "Orders you placed from this browser.";
  }
  if (!rows.length) { app.innerHTML = `<h1>Orders</h1><div class="empty"><h3>No orders yet</h3><p>Orders you place will show up here.</p><a class="btn" href="#/">Start shopping</a></div>`; return; }
  app.innerHTML = `<h1>Orders</h1><p class="muted">${note}</p><div class="tablewrap"><table><thead><tr><th>Order</th>${isAdmin() ? "<th>User</th>" : ""}<th>Product</th><th>Qty</th><th>Total</th><th></th></tr></thead><tbody>
  ${rows.map(o => {
    const name = o.product_name || pm[o.product_id]?.product_name || `Product #${o.product_id}`;
    return `<tr><td>${o.id != null ? "#" + esc(o.id) : "—"}</td>${isAdmin() ? `<td>${esc(o.user_id ?? "")}</td>` : ""}<td>${esc(name)}</td><td>${esc(o.quantity)}</td><td>${money(o.total_price)}</td>
    <td>${o.mine && o.id != null ? `<button class="btn sm danger" data-action="cancel" data-id="${esc(o.id)}">Cancel</button>` : ""}</td></tr>`;
  }).join("")}</tbody></table></div>`;
}

// ---------- admin ----------
async function pageAdmin() {
  if (!isAdmin()) { toast("Admin access required", "err"); location.hash = "#/"; return; }
  const tabs = [["products", "Products"], ["users", "Users"], ["revenue", "Revenue"]];
  app.innerHTML = `<h1>Admin</h1><div class="tabs">${tabs.map(([k, l]) => `<button data-action="tab" data-tab="${k}" class="${state.adminTab === k ? "on" : ""}">${l}</button>`).join("")}</div><div id="tab"></div>`;
  const box = $("#tab"); box.innerHTML = `<div class="spinner">Loading…</div>`;
  try {
    if (state.adminTab === "products") {
      const list = await ensureProducts(true);
      box.innerHTML = `<div class="row between" style="margin-bottom:14px"><span class="muted">${list.length} products</span>
      <div class="row"><button class="btn ghost" data-action="bulk">Bulk import</button><button class="btn" data-action="new-product">New product</button></div></div>
      ${list.length ? `<div class="tablewrap"><table><thead><tr><th>ID</th><th>Name</th><th>Price</th><th>Stock</th><th></th></tr></thead><tbody>
      ${list.map(p => `<tr><td>${p.id}</td><td>${esc(p.product_name)}</td><td>${money(p.product_prize)}</td><td>${p.product_quantity}</td>
      <td class="row"><button class="btn sm ghost" data-action="edit-product" data-id="${p.id}">Edit</button><button class="btn sm danger" data-action="del-product" data-id="${p.id}">Delete</button></td></tr>`).join("")}</tbody></table></div>`
      : `<div class="empty"><h3>No products yet</h3><p>Add one, or load the sample catalogue with Bulk import.</p></div>`}`;
    } else if (state.adminTab === "users") {
      let users = await API.users(); users = Array.isArray(users) ? users : (users?.users || []);
      box.innerHTML = users.length ? `<div class="tablewrap"><table><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead><tbody>
      ${users.map(u => { const adm = u.is_admin === true || u.role === "admin"; return `<tr><td>${esc(u.id ?? "")}</td><td>${esc(u.Username ?? u.username ?? u.name ?? "")}</td><td>${esc(u.email)}</td>
      <td>${adm ? `<span class="pill good">Admin</span>` : `<span class="pill">User</span>`}</td>
      <td>${adm ? "" : `<button class="btn sm ghost" data-action="make-admin" data-email="${esc(u.email)}">Make admin</button>`}</td></tr>`; }).join("")}</tbody></table></div>`
        : `<div class="empty"><h3>No users found</h3></div>`;
    } else {
      const r = await API.revenue();
      const val = typeof r === "number" ? r : (r?.total_revenue ?? r?.revenue ?? r?.total ?? null);
      box.innerHTML = `<div class="panel"><p class="muted">Total revenue</p>${val != null ? `<div class="bigstat">${money(val)}</div>` : ""}
      ${val == null ? `<pre><code>${esc(JSON.stringify(r, null, 2))}</code></pre>` : ""}<button class="btn ghost" data-action="refresh-admin">Refresh</button></div>`;
    }
  } catch (e) { box.innerHTML = errBox(e) + `<p class="muted">This section needs an admin account. Log in as an admin, or have an existing admin promote you from the Users tab.</p>`; }
}

function productForm(p = {}) {
  openModal(`<h2>${p.id ? "Edit product" : "New product"}</h2><form data-form="product" data-id="${p.id ?? ""}">
  <label>Name<input name="product_name" required value="${esc(p.product_name ?? "")}"></label>
  <div class="row"><label class="grow">Price (₹)<input name="product_prize" type="number" min="0" step="any" required value="${esc(p.product_prize ?? "")}"></label>
  <label class="grow">Quantity<input name="product_quantity" type="number" min="0" step="1" required value="${esc(p.product_quantity ?? "")}"></label></div>
  <div class="row"><button class="btn">${p.id ? "Save changes" : "Create product"}</button><button type="button" class="btn ghost" data-action="close-modal">Cancel</button></div></form>`);
}
function bulkForm() {
  openModal(`<h2>Bulk import products</h2><p class="muted">Paste a JSON array, or load the 23-item sample catalogue.</p>
  <form data-form="bulk"><label>Products (JSON)<textarea class="code" name="json" rows="12" placeholder='[{"product_name":"Mouse","product_prize":500,"product_quantity":50}]'></textarea></label>
  <div class="row"><button class="btn">Import products</button><button type="button" class="btn ghost" data-action="load-seed">Load sample catalogue</button><button type="button" class="btn ghost" data-action="close-modal">Cancel</button></div></form>`);
}

// ---------- events ----------
const actions = {
  "close-modal": closeModal,
  logout() { API.logout(); Cart.clear(); toast("Logged out"); },
  async add({ id }) { const p = state.products.find(x => x.id == id); if (p) { Cart.add(p); toast(`${p.product_name} added to cart`, "ok"); } },
  dq({ d }) { const el = $("#dq"); el.textContent = Math.max(1, Math.min(+el.textContent + +d, +app.dataset.max)); },
  "add-detail"() { Cart.add(window._p, +$("#dq").textContent); toast(`${window._p.product_name} added to cart`, "ok"); },
  cq({ id, d }) { const it = Cart.get().find(i => i.id == id); Cart.setQty(+id, it.qty + +d); pageCart(); },
  rm({ id }) { Cart.remove(+id); pageCart(); },
  "clear-cart"() { Cart.clear(); pageCart(); },
  async checkout() {
    const items = Cart.get(); let done = 0;
    for (const it of items) {
      try { const r = await API.createOrder(it); MyOrders.add(it, r); Cart.remove(it.id); done++; }
      catch (e) { toast(`${it.name}: ${e.message}`, "err"); }
    }
    if (done) toast(`${done} order${done > 1 ? "s" : ""} placed`, "ok");
    if (!Cart.get().length) location.hash = "#/orders"; else pageCart();
  },
  async cancel({ id }) { if (!confirm("Cancel this order? Stock will be returned.")) return; if (await run(() => API.cancelOrder(+id), "Order cancelled") !== undefined) { MyOrders.remove(id); pageOrders(); } },
  tab({ tab }) { state.adminTab = tab; pageAdmin(); },
  "refresh-admin": pageAdmin,
  "new-product": () => productForm(),
  "edit-product"({ id }) { productForm(state.products.find(p => p.id == id)); },
  async "del-product"({ id }) { if (!confirm("Delete this product?")) return; if (await run(() => API.deleteProduct(id), "Product deleted") !== undefined) pageAdmin(); },
  bulk: bulkForm,
  "load-seed"() { $("#modal-root textarea").value = JSON.stringify(SEED_PRODUCTS, null, 2); },
  async "make-admin"({ email }) { if (await run(() => API.makeAdmin(email), `${email} is now an admin`) !== undefined) pageAdmin(); },
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]"); if (!el) return;
  if (el.dataset.action === "close-modal" && el.classList.contains("scrim") && e.target !== el) return;
  const fn = actions[el.dataset.action]; if (fn) fn({ ...el.dataset }, e);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

document.addEventListener("submit", async (e) => {
  const form = e.target.closest("[data-form]"); if (!form) return;
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form)); const kind = form.dataset.form;
  const btn = form.querySelector("button:not([type])"); if (btn) btn.disabled = true;
  try {
    if (kind === "register") {
      await API.register(f); toast("Account created. Please log in.", "ok"); location.hash = "#/login";
    } else if (kind === "login") {
      await API.login(f);                       // stores the JWT; every later request sends Authorization: Bearer <token>
      Auth.set({ ...Auth.get(), email: f.email, is_admin: false });
      try { await API.users(); Auth.set({ ...Auth.get(), is_admin: true }); } catch { /* 403 => normal user */ }
      renderNav(); toast("Welcome back", "ok"); location.hash = "#/"; route();
    } else if (kind === "product") {
      const id = form.dataset.id;
      if (id) await API.updateProduct(id, f); else await API.createProduct(f);
      closeModal(); toast(id ? "Product updated" : "Product created", "ok"); pageAdmin();
    } else if (kind === "bulk") {
      let list; try { list = JSON.parse(f.json); } catch { throw new Error("That isn't valid JSON."); }
      if (!Array.isArray(list) || !list.length) throw new Error("Paste a non-empty JSON array of products.");
      await API.bulkCreate(list); closeModal(); toast(`${list.length} products imported`, "ok"); pageAdmin();
    }
  } catch (err) {
    const box = $("#ferr"); if (box && (kind === "login" || kind === "register")) box.innerHTML = errBox(err); else toast(err.message, "err");
  } finally { if (btn) btn.disabled = false; }
});

// ---------- router ----------
const PUBLIC_PAGES = ["login", "register"];
function route() {
  closeModal();
  const [, page = "", arg] = (location.hash || "#/").split("/");
  const loggedIn = Auth.isLoggedIn();
  // Guard: logged-out users can only see login/register (default = login)
  if (!loggedIn && !PUBLIC_PAGES.includes(page)) { location.hash = "#/login"; return; }
  // Guard: logged-in users never see login/register, they go to the shop
  if (loggedIn && PUBLIC_PAGES.includes(page)) { location.hash = "#/"; return; }
  renderNav();
  ({ "": pageShop, product: () => pageProduct(arg), cart: pageCart, login: () => authForm("login"),
     register: () => authForm("register"), orders: pageOrders, admin: pageAdmin }[page] || pageShop)();
  window.scrollTo(0, 0); app.focus({ preventScroll: true });
}
window.addEventListener("hashchange", route);
window.addEventListener("auth-changed", route);   // fired by api.js on a 401 (expired/invalid token)
route();
