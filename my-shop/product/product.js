const products = [
  { id: 1, name: "เสื้อยืดสีดำ", price: 199, category: "เสื้อผ้า", img: "https://picsum.photos/seed/shirt/800/600", desc: "ผ้านุ่ม ใส่สบาย แมตช์ง่าย ใส่ได้ทุกวัน" },
  { id: 2, name: "แก้วน้ำพกพา", price: 149, category: "ของใช้", img: "https://picsum.photos/seed/cup/800/600", desc: "พกง่าย กันหก เหมาะกับไปเรียน/ไปทำงาน" },
  { id: 3, name: "หูฟัง", price: 399, category: "อิเล็กทรอนิกส์", img: "https://picsum.photos/seed/headphone/800/600", desc: "เสียงแน่น เบสชัด ฟังเพลง/เล่นเกมได้" },
  { id: 4, name: "กระเป๋าผ้า", price: 129, category: "เสื้อผ้า", img: "https://picsum.photos/seed/bag/800/600", desc: "จุของได้เยอะ สายแน่น ทน ใส่โน้ตบุ๊คได้" },
  { id: 5, name: "เมาส์ไร้สาย", price: 259, category: "อิเล็กทรอนิกส์", img: "https://picsum.photos/seed/mouse/800/600", desc: "คลิกนุ่ม ใช้งานลื่น แบตอึด เหมาะเรียน/ทำงาน" },
  { id: 6, name: "สมุดโน้ต", price: 89, category: "ของใช้", img: "https://picsum.photos/seed/notebook/800/600", desc: "กระดาษดี เขียนลื่น เหมาะจดสรุป" },
  { id: 7, name: "เสื้อฮู้ดดี้", price: 499, category: "เสื้อผ้า", img: "https://picsum.photos/seed/hoodie/800/600", desc: "อุ่นกำลังดี ทรงสวย ใส่ถ่ายรูปขึ้น" },
  { id: 8, name: "ลำโพงบลูทูธ", price: 599, category: "อิเล็กทรอนิกส์", img: "https://picsum.photos/seed/speaker/800/600", desc: "เสียงดังชัด ต่อได้ไว พกไปปิกนิกได้" },
];

const els = {
  detail: document.getElementById("detail"),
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
function getIdFromUrl() {
  const params = new URLSearchParams(location.search);
  return Number(params.get("id"));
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
    total += p.price * q;
    count += q;
    lines.push({ id, name: p.name, price: p.price, qty: q });
  }
  return { total, count, lines };
}

function cartSummary() {
  const { total, count } = calcCart();
  els.cartTotal.textContent = total.toLocaleString("th-TH");
  els.cartCount.textContent = count;
}

function renderCart() {
  const { lines } = calcCart();
  if (lines.length === 0) {
    els.cartItems.innerHTML = `<small class="muted">ตะกร้าว่าง</small>`;
    cartSummary();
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

  cartSummary();
}

function addToCart(id, qty) {
  const q = Math.max(1, Number(qty) || 1);
  cart[id] = (cart[id] || 0) + q;
  saveCart();
  renderCart();
}
function inc(id) { cart[id] = (cart[id] || 0) + 1; saveCart(); renderCart(); }
function dec(id) {
  if (!cart[id]) return;
  cart[id] -= 1;
  if (cart[id] <= 0) delete cart[id];
  saveCart();
  renderCart();
}

function renderDetail() {
  const id = getIdFromUrl();
  const p = products.find(x => x.id === id);

  if (!p) {
    els.detail.innerHTML = `<div class="box"><strong>ไม่พบสินค้า</strong><div class="muted">กลับไปหน้ารวมสินค้าแล้วลองใหม่</div></div>`;
    return;
  }

  els.detail.innerHTML = `
    <div class="detail-wrap">
      <img class="bigimg" src="${p.img}" alt="${p.name}">
      <div class="box">
        <div class="row" style="margin-bottom:8px">
          <span class="badge2">${p.category}</span>
          <span class="pill"><span class="price">${p.price}</span><span class="muted">บาท</span></span>
        </div>

        <h2 style="margin:0 0 8px">${p.name}</h2>
        <p class="desc" style="margin:0">${p.desc}</p>

        <div class="qtyline">
          <label style="min-width:90px" class="muted">จำนวน</label>
          <input id="qtyInput" type="number" min="1" value="1" inputmode="numeric" />
          <button class="btn primary" id="addBtn">ใส่ตะกร้า</button>
        </div>

        <div class="hr"></div>
        <div class="notice">ทิป: กดตะกร้าขวาบน แล้วไป checkout ได้</div>

        <div style="margin-top:10px">
          <a class="link" href="../checkout/checkout.html">ไปหน้า Checkout →</a>
        </div>
      </div>
    </div>
  `;

  document.getElementById("addBtn").addEventListener("click", () => {
    const qty = document.getElementById("qtyInput").value;
    addToCart(p.id, qty);
  });
}

els.cartItems.addEventListener("click", (e) => {
  const incBtn = e.target.closest("[data-inc]");
  const decBtn = e.target.closest("[data-dec]");
  if (incBtn) return inc(Number(incBtn.dataset.inc));
  if (decBtn) return dec(Number(decBtn.dataset.dec));
});

els.cartBtn.addEventListener("click", () => {
  els.cartPanel.classList.toggle("hidden");
});

els.clearCart.addEventListener("click", () => {
  cart = {};
  saveCart();
  renderCart();
});

renderDetail();
renderCart();