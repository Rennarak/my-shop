const products = [
  { id: 1, name: "เสื้อยืดสีดำ", price: 199 },
  { id: 2, name: "แก้วน้ำพกพา", price: 149 },
  { id: 3, name: "หูฟัง", price: 399 },
  { id: 4, name: "กระเป๋าผ้า", price: 129 },
  { id: 5, name: "เมาส์ไร้สาย", price: 259 },
  { id: 6, name: "สมุดโน้ต", price: 89 },
  { id: 7, name: "เสื้อฮู้ดดี้", price: 499 },
  { id: 8, name: "ลำโพงบลูทูธ", price: 599 },
];

const els = {
  orderItems: document.getElementById("orderItems"),
  orderTotal: document.getElementById("orderTotal"),
  grandTotal: document.getElementById("grandTotal"),

  fullName: document.getElementById("fullName"),
  phone: document.getElementById("phone"),
  email: document.getElementById("email"),
  address: document.getElementById("address"),
  payment: document.getElementById("payment"),
  placeOrder: document.getElementById("placeOrder"),
  msg: document.getElementById("msg"),

  cartBtn: document.getElementById("cartBtn"),
  cartPanel: document.getElementById("cartPanel"),
  cartItems: document.getElementById("cartItems"),
  cartTotal: document.getElementById("cartTotal"),
  cartCount: document.getElementById("cartCount"),
  clearCart: document.getElementById("clearCart"),
};

let cart = loadCart();

function saveCart() { localStorage.setItem("cart", JSON.stringify(cart)); }
function loadCart() {
  try { return JSON.parse(localStorage.getItem("cart")) || {}; }
  catch { return {}; }
}

function loadOrders() {
  try { return JSON.parse(localStorage.getItem("orders")) || []; }
  catch { return []; }
}
function saveOrders(list) {
  localStorage.setItem("orders", JSON.stringify(list));
}

function calcCart() {
  let total = 0;
  let count = 0;
  const lines = [];

  for (const [idStr, qty] of Object.entries(cart)) {
    const id = Number(idStr);
    const p = products.find(x => x.id === id);
    if (!p) continue;
    const q = Number(qty) || 0;
    if (q <= 0) continue;

    const lineTotal = p.price * q;
    total += lineTotal;
    count += q;
    lines.push({ id, name: p.name, price: p.price, qty: q, lineTotal });
  }

  return { total, count, lines };
}

function renderOrderSummary() {
  const { total, lines } = calcCart();

  if (lines.length === 0) {
    els.orderItems.innerHTML = `<div class="notice err"><strong>ตะกร้าว่าง</strong><div class="muted">กลับไปเลือกสินค้าก่อนนะมึง</div></div>`;
    els.orderTotal.textContent = "0";
    els.grandTotal.textContent = "0";
    return;
  }

  els.orderItems.innerHTML = lines.map(l => `
    <div class="item">
      <div>
        <div><strong>${l.name}</strong></div>
        <small>${l.price} บาท x ${l.qty}</small>
      </div>
      <div><strong>${l.lineTotal.toLocaleString("th-TH")}</strong></div>
    </div>
  `).join("");

  els.orderTotal.textContent = total.toLocaleString("th-TH");
  els.grandTotal.textContent = total.toLocaleString("th-TH");
}

function cartSummaryUI() {
  const { total, count } = calcCart();
  els.cartTotal.textContent = total.toLocaleString("th-TH");
  els.cartCount.textContent = count;
}

function renderCartPanel() {
  const { lines } = calcCart();
  if (lines.length === 0) {
    els.cartItems.innerHTML = `<small class="muted">ตะกร้าว่าง</small>`;
    cartSummaryUI();
    return;
  }

  els.cartItems.innerHTML = lines.map(l => `
    <div class="item">
      <div>
        <div><strong>${l.name}</strong></div>
        <small>${l.price} บาท/ชิ้น</small>
      </div>
      <div class="qty">
        <button class="icon" data-dec="${l.id}">-</button>
        <strong>${l.qty}</strong>
        <button class="icon" data-inc="${l.id}">+</button>
      </div>
    </div>
  `).join("");

  cartSummaryUI();
}

function inc(id) { cart[id] = (cart[id] || 0) + 1; saveCart(); renderAll(); }
function dec(id) {
  if (!cart[id]) return;
  cart[id] -= 1;
  if (cart[id] <= 0) delete cart[id];
  saveCart();
  renderAll();
}

function renderAll() {
  renderOrderSummary();
  renderCartPanel();
}

function setMsg(type, text) {
  els.msg.innerHTML = `<div class="notice ${type}">${text}</div>`;
}

function validateForm() {
  const name = els.fullName.value.trim();
  const phone = els.phone.value.trim().replaceAll("-", "");
  const address = els.address.value.trim();

  if (!name) return "กรอกชื่อ-นามสกุลด้วยมึง";
  if (!phone) return "กรอกเบอร์โทรด้วยมึง";
  if (!/^[0-9]{9,12}$/.test(phone)) return "เบอร์โทรดูแปลก ๆ (ให้เป็นตัวเลข 9-12 หลัก)";
  if (!address) return "กรอกที่อยู่จัดส่งด้วยมึง";

  const { lines } = calcCart();
  if (lines.length === 0) return "ตะกร้าว่าง—กลับไปเลือกสินค้าก่อน";

  return null;
}

els.placeOrder.addEventListener("click", () => {
  const err = validateForm();
  if (err) return setMsg("err", `<strong>ทำไม่ได้</strong><div class="muted">${err}</div>`);

  const { total, lines } = calcCart();
  const order = {
    id: "OD" + Date.now(),
    createdAt: new Date().toISOString(),
    customer: {
      fullName: els.fullName.value.trim(),
      phone: els.phone.value.trim(),
      email: els.email.value.trim(),
      address: els.address.value.trim(),
    },
    payment: els.payment.value,
    items: lines,
    total,
  };

  const orders = loadOrders();
  orders.unshift(order);
  saveOrders(orders);

  cart = {};
  saveCart();

  setMsg("ok", `<strong>สั่งซื้อสำเร็จ (เดโม่)</strong><div class="muted">เลขออเดอร์: ${order.id}</div><div class="muted">กูเคลียร์ตะกร้าให้แล้ว</div>`);
  renderAll();
});

els.cartBtn.addEventListener("click", () => {
  els.cartPanel.classList.toggle("hidden");
});

els.clearCart.addEventListener("click", () => {
  cart = {};
  saveCart();
  renderAll();
});

els.cartItems.addEventListener("click", (e) => {
  const incBtn = e.target.closest("[data-inc]");
  const decBtn = e.target.closest("[data-dec]");
  if (incBtn) return inc(Number(incBtn.dataset.inc));
  if (decBtn) return dec(Number(decBtn.dataset.dec));
});

renderAll();