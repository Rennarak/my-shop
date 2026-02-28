/* =========================================================
  system2 upgraded:
  - Profile on far right with avatar
  - Admin can change site name/tagline/logo
  - Animations via CSS (page fade, topbar drop, modal pop)
  - Hero announcement slider
========================================================= */

const LS = {
  reviews: "gs2_reviews",
  orders: "gs2_orders",
  theme: "gs2_theme",
  users: "gs2_users",
  items: "gs2_items",
  session: "gs2_session",
  reset: "gs2_reset_codes",
  settings: "gs2_settings",
};

const $ = (s) => document.querySelector(s);

const view = $("#view");
const pageTitle = $("#pageTitle");
const pageSub = $("#pageSub");
const toast = $("#toast");

const navPublic = $("#navPublic");
const navAuthed = $("#navAuthed");
const adminLink = $("#adminLink");
const loginBtn = $("#loginBtn");
const logoutBtn = $("#logoutBtn");
const balancePill = $("#balancePill");
const balanceText = $("#balanceText");
const whoami = $("#whoami");

const announceSlot = $("#announceSlot");

// brand ui
const siteNameEl = $("#siteName");
const siteTaglineEl = $("#siteTagline");
const siteLogoEl = $("#siteLogo");

// profile top right
const profileLink = $("#profileLink");
const avatarTop = $("#avatarTop");
const topUsername = $("#topUsername");

// modal
const modal = $("#modal");
const modalTitle = $("#modalTitle");
const modalBody = $("#modalBody");
const modalFoot = $("#modalFoot");

function now() { return Date.now(); }
function uid() { return "U" + Math.random().toString(16).slice(2) + Date.now().toString(16); }

function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function sha256(text) {
  const enc = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,"0")).join("");
}

function esc(s) {
  return String(s)
    .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
    .replaceAll('"',"&quot;").replaceAll("'","&#039;");
}

/* ---------- Toast ---------- */
function showToast(type, msgHtml) {
  toast.style.display = "block";
  toast.className = "toast " + (type || "info");
  toast.innerHTML = `<div class="row"><span class="badge">${esc(type || "info")}</span><div>${msgHtml}</div></div>`;
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function clearToast(){ toast.style.display="none"; toast.innerHTML=""; toast.className="toast"; }

/* ---------- Modal ---------- */
function openModal({ title, titleSub, bodyHtml, footHtml }) {
  if (titleSub != null && titleSub !== "") {
    modalTitle.innerHTML = `${esc(title || "แจ้งเตือน")}<div class="modal-title-sub">${esc(titleSub)}</div>`;
  } else {
    modalTitle.textContent = title || "แจ้งเตือน";
  }
  modalBody.innerHTML = bodyHtml || "";
  modalFoot.innerHTML = footHtml || `<button class="btn primary" data-close="1">โอเค</button>`;
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden","false");
}
function closeModal(){
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden","true");
}
modal.addEventListener("click", (e)=>{
  const c = e.target.closest("[data-close]");
  if (c) closeModal();
});

/* ---------- Data ---------- */
function getUsers(){ return loadJSON(LS.users, []); }
function setUsers(v){ saveJSON(LS.users, v); }

function getItems(){ return loadJSON(LS.items, []); }
function setItems(v){ saveJSON(LS.items, v); }

function getSession(){ return loadJSON(LS.session, null); }
function setSession(v){ saveJSON(LS.session, v); }

function getSettings(){ return loadJSON(LS.settings, null); }
function setSettings(v){ saveJSON(LS.settings, v); }

function currentUser(){
  const s = getSession();
  if (!s?.userId) return null;
  return getUsers().find(u => u.id === s.userId) || null;
}
function isAdmin(u){ return u?.role === "admin"; }

function requireAuth(){
  const u = currentUser();
  if (!u){
    location.hash = "#/login";
    showToast("warn", "มึงต้องเข้าสู่ระบบก่อนนะ");
    return null;
  }
  return u;
}

function setPage(t, s=""){ pageTitle.textContent=t; pageSub.textContent=s; }
function render(html){ view.innerHTML = `<div class="content">${html}</div>`; }

function saveUserPatch(userId, patchFn){
  const users = getUsers();
  const idx = users.findIndex(u => u.id === userId);
  if (idx === -1) return null;
  const copy = { ...users[idx] };
  patchFn(copy);
  users[idx] = copy;
  setUsers(users);
  return copy;
}

function weightedPick(segments){
  const clean = segments
    .map(s => ({...s, weight:Number(s.weight)}))
    .filter(s => Number.isFinite(s.weight) && s.weight > 0);

  const sum = clean.reduce((a,s)=>a+s.weight,0);
  let r = Math.random() * sum;
  for (const s of clean){
    r -= s.weight;
    if (r <= 0) return s;
  }
  return clean[clean.length-1];
}

function wheelGradient(segments){
  const n = Math.max(1, segments.length);
  const step = 360 / n;
  const stops = segments.map((s,i)=>{
    const a0 = i*step;
    const a1 = (i+1)*step;
    const c = s.color || "#fee2e2";
    return `${c} ${a0}deg ${a1}deg`;
  });
  return `conic-gradient(from -90deg, ${stops.join(",")})`;
}

function segmentIndex(segments, id){
  return Math.max(0, segments.findIndex(s => s.id === id));
}

function imgPlaceholderHtml(){
  const s = getSettings();
  const w = Number(s?.imageRecommend?.w || 512);
  const h = Number(s?.imageRecommend?.h || 512);
  return `<div class="placeholder">IMAGE<small>แนะนำ: ${w} x ${h}</small></div>`;
}

function defaultAvatarDataURI(){
  // simple inline svg avatar (no external file)
  const svg =
`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80">
  <defs><linearGradient id="g" x1="0" x2="1">
    <stop offset="0" stop-color="#ef4444"/><stop offset="1" stop-color="#dc2626"/>
  </linearGradient></defs>
  <rect width="80" height="80" rx="40" fill="url(#g)"/>
  <circle cx="40" cy="32" r="14" fill="rgba(255,255,255,0.9)"/>
  <path d="M16 70c6-14 18-18 24-18s18 4 24 18" fill="rgba(255,255,255,0.9)"/>
</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

/* ---------- Seed ---------- */
function seedIfEmpty(){
  let settings = getSettings();
  if (!settings){
    settings = {
      site: {
        name: "GameShop",
        tagline: "ขายของในเกม • วงล้อสุ่ม • Balance • Admin",
        logo: "" // url or base64
      },

      signupBonus: 200,
      dailyBonus: 100,
      imageRecommend: { w: 512, h: 512 },

      wheel: {
        cooldownSec: 20,
        segments: [
          { id:"S1", label:"+5", reward:5,  weight:30, color:"#fee2e2" },
          { id:"S2", label:"+10", reward:10, weight:24, color:"#fecaca" },
          { id:"S3", label:"+20", reward:20, weight:18, color:"#fca5a5" },
          { id:"S4", label:"+35", reward:35, weight:12, color:"#fb7185" },
          { id:"S5", label:"+60", reward:60, weight:8,  color:"#f87171" },
          { id:"S6", label:"+120", reward:120, weight:4, color:"#ef4444" },
          { id:"S7", label:"+300", reward:300, weight:2, color:"#dc2626" },
          { id:"S8", label:"JACKPOT +1000", reward:1000, weight:0.6, color:"#991b1b" },
        ],
      },

      announcements: {
        enabled: true,
        autoMs: 3500,
        slides: [
          { id:"A1", kicker:"VHOUSE STYLE", title:"MODEL V", subtitle:"ขนาดแนะนำ 2000 x 500 px", image:"", link:"#/store", enabled:true },
          { id:"A2", kicker:"PROMOTION", title:"หมุนวงล้อ", subtitle:"รับเหรียญแล้วไปซื้อของ", image:"", link:"#/wheel", enabled:true },
        ],
      },

      payment: {
        enabled: true,
        bank: "กสิกรไทย",
        accountName: "Demo Account",
        accountNo: "xxx-x-xxxxx-x",
        note: "โอนแล้วส่งสลิปให้แอดมิน (เดโม่)",
        qrImage: "",
      },

      theme: {
        primaryColor: "#f43f5e",
        fontFamily: "Plus Jakarta Sans",
      },

      categories: [
        { id: "C1", name: "อาวุธ", description: "หมวดอาวุธในเกม", image: "", link: "#/store", order: 0 },
        { id: "C2", name: "เกราะ", description: "หมวดเกราะและชุด", image: "", link: "#/store", order: 1 },
        { id: "C3", name: "ไอเทม", description: "ไอเทมใช้ได้", image: "", link: "#/store", order: 2 },
        { id: "C4", name: "กาชา", description: "กล่องสุ่มและกาชา", image: "", link: "#/store", order: 3 },
      ],

      contactChannels: [
        { id: "CC1", name: "Facebook", link: "https://facebook.com", imageUrl: "", order: 0, enabled: true },
        { id: "CC2", name: "LINE", link: "https://line.me", imageUrl: "", order: 1, enabled: true },
      ],
    };
    setSettings(settings);
  }
  settings = getSettings();
  if (!Array.isArray(settings.categories)) { settings.categories = []; setSettings(settings); }
  if (!Array.isArray(settings.contactChannels)) { settings.contactChannels = []; setSettings(settings); }

  if (getItems().length === 0){
    setItems([
      { id:"I1", name:"ดาบเพลิง +1", category:"อาวุธ", price:250, stock:999, desc:"ตีแรงขึ้น 10% (เดโม่)", image:"" },
      { id:"I2", name:"ชุดเกราะมืด", category:"เกราะ", price:400, stock:999, desc:"ลดดาเมจ 8% (เดโม่)", image:"" },
      { id:"I3", name:"โพชั่นเลือด", category:"ไอเทม", price:35, stock:999, desc:"ฟื้น HP (เดโม่)", image:"" },
      { id:"I4", name:"กล่องสุ่มกาชา", category:"กาชา", price:120, stock:999, desc:"สุ่มของ 1 ชิ้น (เดโม่)", image:"" },
    ]);
  }

  if (getUsers().length === 0){
    (async () => {
      const adminPass = await sha256("admin1234");
      const admin = {
        id: uid(),
        username: "admin",
        email: "admin@demo.local",
        passHash: adminPass,
        role: "admin",
        balance: 9999,
        inventory: [],
        avatar: "",
        stats: { spins:0, earned:0 },
        wheel: { lastSpinAt:0, lastDailyAt:0 },
        createdAt: now(),
      };
      setUsers([admin]);
      setSession(null);
      updateTopbar();
    })();
  }
}

/* ---------- Site brand render ---------- */
function updateBrand(){
  const s = getSettings();
  const name = s?.site?.name || "GameShop";
  const tagline = s?.site?.tagline || "";
  const logo = s?.site?.logo || "";

  // title
  document.title = name;

  // brand text
  if (siteNameEl) siteNameEl.innerHTML = `${esc(name)}<span class="dot">.</span>`;
  if (siteTaglineEl) siteTaglineEl.textContent = tagline;

  // logo
  if (siteLogoEl){
    if (logo){
      siteLogoEl.src = logo;
      siteLogoEl.style.display = "block";
    } else {
      siteLogoEl.style.display = "none";
    }
  }

  applyTheme();
}

function darkenHex(hex, pct){
  if (!hex || hex.length < 4) return hex;
  const h = hex.replace(/^#/, "");
  if (h.length !== 6 && h.length !== 3) return hex;
  const parse = (n) => {
    if (n.length === 2) return parseInt(n, 16);
    return parseInt(n + n, 16);
  };
  let r = h.length === 6 ? parse(h.slice(0,2)) : parse(h[0]);
  let g = h.length === 6 ? parse(h.slice(2,4)) : parse(h[1]);
  let b = h.length === 6 ? parse(h.slice(4,6)) : parse(h[2]);
  r = Math.max(0, Math.round(r * (1 - pct)));
  g = Math.max(0, Math.round(g * (1 - pct)));
  b = Math.max(0, Math.round(b * (1 - pct)));
  return "#" + [r,g,b].map(x => x.toString(16).padStart(2,"0")).join("");
}

function applyTheme(){
  const s = getSettings();
  const theme = s?.theme || {};
  const primary = theme.primaryColor || "#f43f5e";
  const primaryDark = darkenHex(primary, 0.12);
  const font = theme.fontFamily || "Plus Jakarta Sans";

  const root = document.documentElement;
  root.style.setProperty("--red", primary);
  root.style.setProperty("--red2", primaryDark);

  const hexToRgba = (hex, a) => {
    const h = hex.replace(/^#/, "");
    if (h.length !== 6) return hex;
    const r = parseInt(h.slice(0,2), 16), g = parseInt(h.slice(2,4), 16), b = parseInt(h.slice(4,6), 16);
    return `rgba(${r},${g},${b},${a})`;
  };
  root.style.setProperty("--redSoft", hexToRgba(primary, 0.12));
  root.style.setProperty("--redGlow", hexToRgba(primary, 0.25));

  const r = document.body;
  if (r) r.style.fontFamily = `"${font}", system-ui, sans-serif`;
}

/* ---------- Topbar ---------- */
function updateTopbar(){
  updateBrand();

  const u = currentUser();
  if (!u){
    navPublic.style.display="flex";
    navAuthed.style.display="none";
    loginBtn.style.display="inline-flex";
    logoutBtn.style.display="none";
    balancePill.style.display="none";
    adminLink.style.display="none";
    whoami.textContent="guest";
    return;
  }

  navPublic.style.display="none";
  navAuthed.style.display="flex";
  loginBtn.style.display="none";
  logoutBtn.style.display="inline-flex";
  balancePill.style.display="inline-flex";
  balanceText.textContent = Number(u.balance||0).toLocaleString("th-TH");
  adminLink.style.display = isAdmin(u) ? "inline-flex" : "none";
  whoami.textContent = `${u.username}${isAdmin(u) ? " (admin)" : ""}`;

  // top right profile info
  if (topUsername) topUsername.textContent = u.username;
  if (avatarTop){
    avatarTop.src = u.avatar || defaultAvatarDataURI();
  }
}

/* ---------- Announcements HERO ---------- */
function renderAnnouncements(){
  const s = getSettings();
  if (!s?.announcements?.enabled){
    announceSlot.innerHTML = "";
    return;
  }

  const slides = (s.announcements.slides || []).filter(x => x.enabled !== false);
  if (slides.length === 0){
    announceSlot.innerHTML = "";
    return;
  }

  const autoMs = Math.max(1200, Number(s.announcements.autoMs || 3500));

  announceSlot.innerHTML = `
    <div class="announce">
      <div class="hero" id="hero">
        <div class="heroTrack" id="heroTrack">
          ${slides.map(sl => `
            <div class="heroSlide">
              ${
                sl.image
                  ? `<img src="${esc(sl.image)}" alt="${esc(sl.title||"")}" />`
                  : `<div class="heroPlaceholder">BANNER IMAGE<small>แนะนำ: 2000 x 500</small></div>`
              }
              <div class="heroOverlay"></div>

              <div class="heroText">
                <div class="kicker">${esc(sl.kicker || "ประกาศ")}</div>
                <div class="title">${esc(sl.title || "MODEL V")}</div>
                <div class="sub">${esc(sl.subtitle || "")}</div>
              </div>

              <div class="heroTopRight">
                ${sl.link ? `<a href="${esc(sl.link)}">ไปหน้า</a>` : ``}
              </div>
            </div>
          `).join("")}
        </div>

        <div class="heroControls">
          <button class="heroBtn" id="heroPrev" aria-label="prev">‹</button>
          <div class="heroDots" id="heroDots">
            ${slides.map((_,i)=>`<button class="heroDot ${i===0?"active":""}" data-i="${i}"></button>`).join("")}
          </div>
          <button class="heroBtn" id="heroNext" aria-label="next">›</button>
        </div>
      </div>
    </div>
  `;

  const track = $("#heroTrack");
  const dots = $("#heroDots");
  const prev = $("#heroPrev");
  const next = $("#heroNext");

  let idx = 0;
  let timer = null;

  function setIdx(i){
    idx = (i + slides.length) % slides.length;
    track.style.transform = `translateX(${-idx*100}%)`;
    dots.querySelectorAll(".heroDot").forEach((b,k)=>b.classList.toggle("active", k===idx));
  }

  function start(){
    stop();
    timer = setInterval(()=> setIdx(idx+1), autoMs);
  }
  function stop(){
    if (timer) clearInterval(timer);
    timer = null;
  }

  dots.addEventListener("click", (e)=>{
    const b = e.target.closest("[data-i]");
    if (!b) return;
    setIdx(Number(b.dataset.i));
    start();
  });

  prev.addEventListener("click", ()=>{ setIdx(idx-1); start(); });
  next.addEventListener("click", ()=>{ setIdx(idx+1); start(); });

  const hero = $("#hero");
  hero.addEventListener("mouseenter", stop);
  hero.addEventListener("mouseleave", start);

  start();

  const stopOnRoute = ()=>{ stop(); window.removeEventListener("hashchange", stopOnRoute); };
  window.addEventListener("hashchange", stopOnRoute);
}

/* ---------- Dark Mode ---------- */
function applyThemeMode(dark){
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  const btn = $("#themeToggleBtn");
  if (btn) btn.textContent = dark ? "☀️" : "🌙";
  localStorage.setItem(LS.theme, dark ? "dark" : "light");
}
function initTheme(){
  const saved = localStorage.getItem(LS.theme);
  const dark = saved ? saved === "dark" : true;
  applyThemeMode(dark);
  document.getElementById("themeToggleBtn")?.addEventListener("click", ()=>{
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    applyThemeMode(!isDark);
  });
}

/* ---------- Router ---------- */
const routes = {
  "/": () => goStore(),
  "/store": () => goStore(),
  "/wheel": () => goWheel(),
  "/topup": () => goTopup(),
  "/inventory": () => goInventory(),
  "/orders": () => goOrders(),
  "/profile": () => goProfile(),
  "/login": () => goLogin(),
  "/register": () => goRegister(),
  "/forgot": () => goForgot(),
  "/admin": () => goAdmin(),
};

function parseHash(){ return (location.hash || "#/store").replace("#",""); }
function router(){
  updateTopbar();
  renderAnnouncements();

  const path = parseHash();
  const fn = routes[path] || (() => { setPage("ไม่พบหน้า","404"); render(`<div class="box">ไม่พบ: <b>${esc(path)}</b></div>`); });
  fn();
}

/* ---------- Top up (เติมเงิน) ---------- */
function goTopup(){
  const u = currentUser();
  if (!u){
    location.hash = "#/login";
    showToast("warn", "กรุณาเข้าสู่ระบบก่อนเติมเงิน");
    return;
  }

  setPage("เติมเงิน","เลือกช่องทางชำระเงินที่ต้องการ");
  const settings = getSettings();
  const pay = settings.payment || {};
  const inwApiKey = settings.inwApiKey || "";

  render(`
    <div class="box topup-balance">
      <h3 style="margin:0 0 8px">💰 ยอดเหรียญปัจจุบัน</h3>
      <div style="font-size:28px;font-weight:800;color:var(--red2);margin:4px 0">${Number(u.balance||0).toLocaleString("th-TH")} 🪙</div>
      <div class="muted small">เลือกช่องทางด้านล่าง เติมเงินได้เลย</div>
    </div>

    <h2 class="topup-title">ช่องทางการชำระเงิน</h2>
    <p class="topup-subtitle">Payment Methods</p>

    <div class="topup-cards">
      <div class="topup-card" data-channel="promptpay">
        <div class="topup-card__icon" style="background:linear-gradient(135deg,#1d4ed8,#2563eb)">
          <span>📱</span>
        </div>
        <div class="topup-card__title">พร้อมเพย์</div>
        <div class="topup-card__sub">สแกน QR • inwcloud API</div>
        <div style="font-size:11px;background:rgba(34,197,94,0.15);color:#86efac;padding:3px 10px;border-radius:999px;font-weight:700">⚡ เติมทันที อัตโนมัติ</div>
        <button type="button" class="btn topup-card__btn" style="background:linear-gradient(135deg,#1d4ed8,#2563eb);color:#fff;border:0;box-shadow:0 4px 16px rgba(29,78,216,0.35)">สร้าง QR เลย</button>
      </div>

      <div class="topup-card" data-channel="slip">
        <div class="topup-card__icon topup-card__icon--purple">
          <span>🏦</span>
        </div>
        <div class="topup-card__title">โอนเงิน</div>
        <div class="topup-card__sub">Bank Transfer + แนบสลิป</div>
        <div style="font-size:11px;background:rgba(129,140,248,0.15);color:#a5b4fc;padding:3px 10px;border-radius:999px;font-weight:700">⏳ รอแอดมินตรวจ</div>
        <button type="button" class="btn topup-card__btn topup-card__btn--purple">เลือกช่องทางนี้</button>
      </div>

      <div class="topup-card" data-channel="angpao">
        <div class="topup-card__icon topup-card__icon--red">
          <span>🧧</span>
        </div>
        <div class="topup-card__title">ซองอั่งเปา</div>
        <div class="topup-card__sub">True Money Wallet</div>
        <div style="font-size:11px;background:rgba(251,191,36,0.15);color:#fde68a;padding:3px 10px;border-radius:999px;font-weight:700">⏳ รอแอดมินตรวจ</div>
        <button type="button" class="btn topup-card__btn topup-card__btn--yellow">เลือกช่องทางนี้</button>
      </div>
    </div>
  `);

  function fileToDataURL(file){
    return new Promise((resolve, reject)=>{
      const reader = new FileReader();
      reader.onload = ()=> resolve(String(reader.result||""));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /* ── PromptPay QR via inwcloud API ── */
  function showPromptPayModal(){
    if (!inwApiKey){
      openModal({
        title: "⚠️ ยังไม่ได้ตั้งค่า API Key",
        bodyHtml: `<div class="box" style="border-color:rgba(251,191,36,0.4);background:rgba(251,191,36,0.06)">
          <b>แอดมินต้องใส่ inwcloud API Key ก่อนใช้งานช่องทางนี้</b>
          <div class="hr"></div>
          <div class="muted small">ไปที่ แอดมิน → ระบบ → inwcloud API Key<br>รับ key ได้จาก <a href="https://inwcloud.shop" target="_blank" rel="noopener" style="color:var(--accent)">inwcloud.shop</a> → Payment Gateway</div>
        </div>`,
        footHtml: `<button class="btn primary" data-close="1">รับทราบ</button>`
      });
      return;
    }

    openModal({
      title: "📱 เติมเงินผ่านพร้อมเพย์",
      titleSub: "PromptPay QR — เติมอัตโนมัติทันที",
      bodyHtml: `
        <div class="box" style="margin-bottom:14px">
          <div style="font-weight:700;margin-bottom:12px">เลือกจำนวนเงิน</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
            ${[20,50,100,200,500,1000].map(v=>`<button type="button" class="btn ghost btn-sm qr-preset" data-val="${v}">${v}฿</button>`).join("")}
          </div>
          <input type="number" id="qrAmount" min="1" step="1" placeholder="หรือพิมพ์จำนวนเอง (บาท)..." />
          <div class="muted small" style="margin-top:6px">อัตราแลก: 1 บาท = 1 🪙 เหรียญ</div>
        </div>
        <div id="qrArea"></div>
      `,
      footHtml: `
        <button type="button" class="btn primary" id="genQrBtn">⚡ สร้าง QR Code</button>
        <button type="button" class="btn ghost" data-close="1">ยกเลิก</button>
      `
    });

    // preset amount buttons
    document.querySelectorAll(".qr-preset").forEach(btn=>{
      btn.addEventListener("click", ()=>{
        const inp = $("#qrAmount");
        if (inp) inp.value = btn.dataset.val;
        document.querySelectorAll(".qr-preset").forEach(b=>{ b.classList.remove("primary"); b.style.boxShadow=""; });
        btn.classList.add("primary");
      });
    });

    let pollInterval = null;
    function stopPoll(){ if (pollInterval){ clearInterval(pollInterval); pollInterval=null; } }
    $("#modalClose")?.addEventListener("click", stopPoll, {once:true});
    document.querySelector(".modal-backdrop")?.addEventListener("click", stopPoll, {once:true});

    async function generateQR(){
      const amount = parseFloat($("#qrAmount")?.value);
      if (!amount || amount < 1){ showToast("warn","กรุณาใส่จำนวนเงินที่ต้องการเติม"); return; }

      const btn = $("#genQrBtn");
      const qrArea = $("#qrArea");
      if (btn){ btn.disabled=true; btn.textContent="⏳ กำลังสร้าง QR..."; }
      if (qrArea) qrArea.innerHTML = `<div style="text-align:center;padding:32px;color:var(--muted)">
        <div style="font-size:36px;margin-bottom:8px">⏳</div>กำลังเชื่อมต่อ inwcloud API...</div>`;

      try {
        const res = await fetch("https://api.inwcloud.shop/v1/promptpay/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${inwApiKey}`
          },
          body: JSON.stringify({ amount })
        });

        const data = await res.json();

        if (!res.ok || data.status !== "success"){
          if (qrArea) qrArea.innerHTML = `<div class="box" style="border-color:rgba(244,63,94,0.3);background:rgba(244,63,94,0.06);color:var(--red2)">
            ❌ ${esc(data.message || "เกิดข้อผิดพลาด กรุณาลองใหม่")}</div>`;
          if (btn){ btn.disabled=false; btn.textContent="⚡ สร้าง QR Code"; }
          return;
        }

        const { transactionId, qr_url, expires_at, amount: paidAmt } = data.data;
        const expireStr = new Date(expires_at * 1000).toLocaleTimeString("th-TH");

        stopPoll();

        if (qrArea) qrArea.innerHTML = `
          <div style="text-align:center;padding:8px 0">
            <div style="background:#fff;display:inline-block;border-radius:16px;padding:10px;margin-bottom:12px;box-shadow:0 0 40px rgba(244,63,94,0.15)">
              <img src="${esc(qr_url)}" alt="PromptPay QR"
                style="width:200px;height:200px;display:block;border-radius:8px" />
            </div>
            <div style="font-size:28px;font-weight:900;color:var(--red2);margin:4px 0">฿${Number(paidAmt).toLocaleString("th-TH")}</div>
            <div style="font-size:13px;color:var(--muted);margin-bottom:12px">= ${Math.floor(Number(paidAmt))} 🪙 เหรียญ</div>
            <div id="payStatusBadge" style="display:inline-flex;align-items:center;gap:8px;padding:8px 20px;border-radius:999px;background:rgba(251,191,36,0.12);color:#fde68a;font-weight:700;font-size:13px;border:1px solid rgba(251,191,36,0.2)">
              <span style="width:8px;height:8px;border-radius:50%;background:#fde68a;display:inline-block;animation:pulse 1s infinite"></span>
              รอการชำระเงิน...
            </div>
            <div style="font-size:11px;color:var(--muted);margin-top:10px">⏱️ หมดอายุ ${expireStr}</div>
            <div style="font-size:11px;color:var(--muted);margin-top:3px">🔄 ตรวจสอบอัตโนมัติทุก 5 วินาที</div>
            <div style="font-size:11px;color:var(--muted);margin-top:3px">ID: ${esc(transactionId)}</div>
          </div>
        `;

        if (btn){ btn.textContent="🔄 สร้าง QR ใหม่"; btn.disabled=false; }

        // Auto-poll ทุก 5 วินาที
        pollInterval = setInterval(async ()=>{
          try {
            const chkRes = await fetch("https://api.inwcloud.shop/v1/promptpay/check", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${inwApiKey}`
              },
              body: JSON.stringify({ transactionId })
            });
            const chk = await chkRes.json();
            const badge = $("#payStatusBadge");

            if (chk.status === "success"){
              stopPoll();
              const coins = Math.floor(Number(chk.data?.amount || paidAmt));

              // เติมเหรียญให้ user อัตโนมัติ
              saveUserPatch(u.id, (me)=>{ me.balance = Number(me.balance||0) + coins; });
              updateTopbar();

              if (badge){
                badge.innerHTML = `✅ ชำระเงินสำเร็จ! +${coins} 🪙`;
                badge.style.background = "rgba(34,197,94,0.15)";
                badge.style.color = "#86efac";
                badge.style.borderColor = "rgba(34,197,94,0.3)";
              }

              // บันทึก log
              try {
                const orders = JSON.parse(localStorage.getItem(LS.orders)||"[]");
                orders.push({
                  id: "QR"+Date.now(), userId: u.id, username: u.username,
                  itemId: "topup", itemName: `เติมเงิน PromptPay ฿${coins}`,
                  itemImage: "", price: -coins, paidItemId: "topup",
                  paidItemName: "PromptPay", status: "completed", at: Date.now()
                });
                localStorage.setItem(LS.orders, JSON.stringify(orders.slice(-500)));
              } catch(_){}

              showToast("ok", `🎉 เติมเงินสำเร็จ! +${coins} 🪙 เข้าบัญชีแล้ว`);
              setTimeout(()=>closeModal(), 3500);

            } else if (chk.status !== "pending" && chk.status !== "success"){
              stopPoll();
              const badge = $("#payStatusBadge");
              if (badge){
                badge.innerHTML = "❌ การชำระเงินล้มเหลว";
                badge.style.background = "rgba(244,63,94,0.12)";
                badge.style.color = "var(--red2)";
                badge.style.borderColor = "rgba(244,63,94,0.25)";
              }
            }
          } catch(_){}
        }, 5000);

      } catch(err){
        if (qrArea) qrArea.innerHTML = `<div class="box" style="border-color:rgba(244,63,94,0.3);background:rgba(244,63,94,0.06);color:var(--red2)">
          ❌ ไม่สามารถเชื่อมต่อ inwcloud API ได้<br><span style="font-size:12px;opacity:.7">ตรวจสอบ API Key และการเชื่อมต่ออินเทอร์เน็ต</span></div>`;
        if (btn){ btn.disabled=false; btn.textContent="⚡ สร้าง QR Code"; }
      }
    }

    $("#genQrBtn")?.addEventListener("click", ()=>{ stopPoll(); generateQR(); });
  }

  function showChannelModal(channel){
    if (channel === "promptpay"){
      showPromptPayModal();
    } else if (channel === "slip") {
      if (!pay.enabled || !pay.bank){
        openModal({ title:"โอนเงิน", bodyHtml:`<div class="box"><div class="muted">ยังไม่ได้ตั้งค่าบัญชีรับเงิน — แอดมินไปตั้งที่ แอดมิน → ช่องทางรับเงิน</div></div>`, footHtml:`<button class="btn primary" data-close="1">ปิด</button>` });
        return;
      }
      const body = `
        <div class="box" style="margin-bottom:12px">
          <div style="font-size:13px;color:var(--muted);margin-bottom:6px">ข้อมูลบัญชีรับโอน</div>
          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
            <div>ธนาคาร: <b>${esc(pay.bank||"-")}</b><br/>ชื่อบัญชี: <b>${esc(pay.accountName||"-")}</b><br/>เลขบัญชี: <b style="font-size:18px;letter-spacing:1px">${esc(pay.accountNo||"-")}</b></div>
            ${pay.qrImage?`<img src="${esc(pay.qrImage)}" alt="QR" style="height:90px;border-radius:8px;border:1px solid var(--border)" />`:""}
          </div>
          ${pay.note?`<div class="hr"></div><div class="muted small">${esc(pay.note)}</div>`:""}
        </div>
        <div class="box slip-upload-box">
          <div style="font-weight:700;margin-bottom:10px">📎 แนบสลิปการโอนเงิน</div>
          <label>จำนวนเงินที่โอน (บาท) *</label>
          <input type="number" id="slipAmount" min="1" step="0.01" placeholder="เช่น 100" />
          <label style="margin-top:10px">อัปโหลดสลิป *</label>
          <input type="file" id="slipFile" accept="image/*" />
          <div id="slipPreview" style="margin-top:10px;display:none"><img id="slipPreviewImg" style="max-width:100%;max-height:220px;border-radius:10px;border:2px solid var(--border)" /></div>
          <div class="muted small" style="margin-top:8px">รองรับ JPG, PNG, WEBP</div>
        </div>`;
      openModal({ title:"โอนเงิน + แนบสลิป", titleSub:"Bank Transfer", bodyHtml:body, footHtml:`<button type="button" class="btn primary" id="submitSlipBtn">📤 ส่งสลิปให้แอดมิน</button><button type="button" class="btn ghost" data-close="1">ยกเลิก</button>` });
      let slipDataUrl = "";
      $("#slipFile")?.addEventListener("change", async (e)=>{
        const f = e.target.files?.[0]; if(!f) return;
        slipDataUrl = await fileToDataURL(f);
        const pr=$("#slipPreview"), img=$("#slipPreviewImg");
        if(pr&&img){ img.src=slipDataUrl; pr.style.display="block"; }
      });
      $("#submitSlipBtn")?.addEventListener("click", ()=>{
        const amount = parseFloat($("#slipAmount")?.value);
        if(!amount||amount<=0){ showToast("warn","กรุณาใส่จำนวนเงินที่โอน"); return; }
        if(!slipDataUrl){ showToast("warn","กรุณาอัปโหลดสลิปก่อน"); return; }
        try {
          const slips = JSON.parse(localStorage.getItem("gs2_slips")||"[]");
          slips.push({ id:"SLP"+Date.now(), userId:u.id, username:u.username, amount, slipImage:slipDataUrl, type:"bank", status:"pending", at:Date.now() });
          localStorage.setItem("gs2_slips", JSON.stringify(slips.slice(-100)));
        } catch(_){}
        openModal({ title:"✅ ส่งสลิปสำเร็จ", bodyHtml:`<div class="box"><b>ส่งสลิปให้แอดมินแล้ว</b><div class="hr"></div><div class="muted">รอแอดมินอนุมัติ แล้วเหรียญจะถูกเติมเข้าบัญชี</div></div>`, footHtml:`<button class="btn primary" data-close="1">โอเค</button>` });
      });

    } else if (channel === "angpao") {
      const content = pay.enabled && pay.angpaoReceiveNumber ? `
        <div class="box" style="margin-bottom:12px">
          <div style="font-size:13px;color:var(--muted);margin-bottom:6px">ส่งซองอั่งเปามาที่</div>
          <div style="font-size:22px;font-weight:800;letter-spacing:1px">${esc(pay.angpaoReceiveNumber)}</div>
          ${pay.angpaoNote?`<div class="hr"></div><div class="muted small">${esc(pay.angpaoNote)}</div>`:""}
          ${pay.angpaoImage?`<div style="margin-top:10px"><img src="${esc(pay.angpaoImage)}" alt="angpao" style="max-height:140px;border-radius:10px;border:2px solid var(--border)" /></div>`:""}
        </div>
        <div class="box">
          <div style="font-weight:700;margin-bottom:10px">🔗 วางลิงก์ซองอั่งเปา</div>
          <label>จำนวนเงินในซอง (บาท) *</label>
          <input type="number" id="angpaoAmount" min="1" step="0.01" placeholder="เช่น 50" />
          <label style="margin-top:10px">ลิงก์ซองอั่งเปา *</label>
          <input id="modalAngpaoLink" placeholder="วางลิงก์ซองที่นี่..." />
        </div>` : `<div class="muted">ยังไม่ได้ตั้งค่าซองอั่งเปา</div>`;
      const foot = pay.enabled && pay.angpaoReceiveNumber
        ? `<button class="btn primary" id="modalSubmitAngpao">📤 ส่งให้แอดมิน</button><button class="btn ghost" data-close="1">ปิด</button>`
        : `<button class="btn primary" data-close="1">ปิด</button>`;
      openModal({ title:"ซองอั่งเปา", titleSub:"True Money Wallet", bodyHtml:content, footHtml:foot });
      $("#modalSubmitAngpao")?.addEventListener("click", ()=>{
        const link = $("#modalAngpaoLink")?.value?.trim();
        const amount = parseFloat($("#angpaoAmount")?.value);
        if(!amount||amount<=0){ showToast("warn","กรุณาใส่จำนวนเงินในซอง"); return; }
        if(!link){ showToast("warn","กรุณาวางลิงก์ซองก่อน"); return; }
        try {
          const slips = JSON.parse(localStorage.getItem("gs2_slips")||"[]");
          slips.push({ id:"ANG"+Date.now(), userId:u.id, username:u.username, amount, angpaoLink:link, type:"angpao", status:"pending", at:Date.now() });
          localStorage.setItem("gs2_slips", JSON.stringify(slips.slice(-100)));
        } catch(_){}
        openModal({ title:"✅ ส่งซองสำเร็จ", bodyHtml:`<div class="box"><b>ส่งซองอั่งเปาให้แอดมินแล้ว</b><div class="hr"></div><div class="muted">รอแอดมินอนุมัติ แล้วเหรียญจะถูกเติมเข้าบัญชี</div></div>`, footHtml:`<button class="btn primary" data-close="1">โอเค</button>` });
      });
    }
  }

  document.querySelectorAll(".topup-card__btn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const card = btn.closest(".topup-card");
      const channel = card?.dataset?.channel;
      if (channel) showChannelModal(channel);
    });
  });
}

/* ---------- Store ---------- */
function goStore(){
  setPage("ร้านค้า","สินค้า + รูปสินค้า ปรับได้ในแอดมิน");
  const items = getItems();
  const u = currentUser();
  const settings = getSettings();
  const categories = (settings.categories || []).filter(c => c && (c.name || c.id)).sort((a,b)=> (a.order ?? 999) - (b.order ?? 999));
  const contactChannels = (settings.contactChannels || []).filter(c => c && c.enabled !== false).sort((a,b)=> (a.order ?? 999) - (b.order ?? 999));

  const cats = Array.from(new Set(items.map(i => i.category || "ทั่วไป")));
  const catOptions = [`<option value="all">ทั้งหมด</option>`, ...cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`)].join("");

  render(`
    <div class="row">
      <div style="flex:1;min-width:240px"><input id="q" placeholder="ค้นหาไอเทม เช่น ดาบ/โพชั่น" /></div>
      <div style="min-width:200px"><select id="cat">${catOptions}</select></div>
      <div style="min-width:220px">
        <select id="sort">
          <option value="default">เรียง: ค่าเริ่มต้น</option>
          <option value="price-asc">ราคาถูก → แพง</option>
          <option value="price-desc">ราคาแพง → ถูก</option>
          <option value="name-asc">ชื่อ A → Z</option>
        </select>
      </div>
    </div>

    <div class="hr"></div>
    <div id="list" class="grid"></div>

    <div class="hr"></div>
    ${categories.length ? `
    <section class="store-section" id="storeCategoriesSection">
      <h2 class="store-section__title">🛒 หมวดหมู่พิเศษ</h2>
      <p class="store-section__sub">หมวดหมู่แนะนำสำหรับคุณ</p>
      <div class="category-cards" id="categoryCards">
        ${categories.map(c => {
          const productCount = items.filter(i => (i.category || "ทั่วไป") === (c.name || "")).length;
          const isExternal = (c.link || "").startsWith("http");
          const href = isExternal ? c.link : "#/store";
          const dataCat = !isExternal && c.name ? ` data-cat="${esc(c.name)}"` : "";
          const imgHtml = c.image ? `<img class="category-card__img" src="${esc(c.image)}" alt="${esc(c.name)}" />` : `<div class="category-card__placeholder">รูปหมวดหมู่</div>`;
          return `
            <a href="${href}" class="category-card"${dataCat}>
              <div class="category-card__image">${imgHtml}</div>
              <div class="category-card__body">
                <div class="category-card__title">${esc(c.name || "หมวดหมู่")}</div>
                <div class="category-card__desc">${esc(c.description || "Category for " + (c.name || ""))}</div>
                <div class="category-card__meta">${productCount} สินค้า</div>
              </div>
            </a>`;
        }).join("")}
      </div>
    </section>
    ` : ""}

    <div class="hr"></div>
    ${contactChannels.length ? `
    <section class="store-section" id="storeContactSection">
      <h2 class="store-section__title">📞 ติดต่อเรา</h2>
      <div class="contact-channels" id="contactChannels">
        ${contactChannels.map(cc => `
          <a href="${esc(cc.link || "#")}" target="_blank" rel="noopener" class="contact-channel" title="${esc(cc.name)}">
            ${cc.imageUrl ? `<img class="contact-channel__img" src="${esc(cc.imageUrl)}" alt="${esc(cc.name)}" />` : `<span class="contact-channel__icon">${esc((cc.name || "").charAt(0))}</span>`}
            <span class="contact-channel__name">${esc(cc.name)}</span>
          </a>
        `).join("")}
      </div>
    </section>
    ` : ""}

    <div class="hr"></div>
    <div class="box">
      ${u
        ? `ผู้เล่น: <b>${esc(u.username)}</b> | Balance: <b>${Number(u.balance).toLocaleString("th-TH")}</b> 🪙 |
           ไปหมุนวงล้อ: <a href="#/wheel">#/wheel</a>`
        : `มึงยังไม่ล็อกอิน — ถ้าจะซื้อของให้ไป <a href="#/login">เข้าสู่ระบบ</a>`
      }
    </div>
  `);

  const list = $("#list");
  const q = $("#q");
  const cat = $("#cat");
  const sort = $("#sort");

  function filtered(){
    let arr = [...getItems()];
    const qq = q.value.trim().toLowerCase();
    if (qq) arr = arr.filter(i => (i.name||"").toLowerCase().includes(qq));
    if (cat.value !== "all") arr = arr.filter(i => (i.category||"ทั่วไป") === cat.value);

    if (sort.value === "price-asc") arr.sort((a,b)=>Number(a.price)-Number(b.price));
    if (sort.value === "price-desc") arr.sort((a,b)=>Number(b.price)-Number(a.price));
    if (sort.value === "name-asc") arr.sort((a,b)=>String(a.name).localeCompare(String(b.name),"th"));
    return arr;
  }

  function renderList(){
    const arr = filtered();
    if (arr.length === 0){
      list.innerHTML = `<div class="box" style="grid-column:1/-1">ไม่พบสินค้า</div>`;
      return;
    }
    const allReviews = JSON.parse(localStorage.getItem(LS.reviews)||"[]");

    list.innerHTML = arr.map((it, i) => {
      const itemReviews = allReviews.filter(r => r.itemId === it.id);
      const avgStar = itemReviews.length ? (itemReviews.reduce((s,r)=>s+r.star,0)/itemReviews.length).toFixed(1) : null;
      const stars = avgStar ? "⭐".repeat(Math.round(Number(avgStar))) : "";
      return `
      <div class="item" style="animation-delay: ${i * 0.06}s">
        ${it.image ? `<img class="prodimg" src="${esc(it.image)}" alt="${esc(it.name)}" />` : imgPlaceholderHtml()}
        <div class="title">${esc(it.name)}</div>
        <div class="meta">
          <span class="badge">${esc(it.category||"ทั่วไป")}</span>
          <span class="badge">Stock: ${Number(it.stock??0)}</span>
        </div>
        ${avgStar ? `<div style="padding:0 14px;font-size:13px">${stars} <span style="color:var(--muted)">${avgStar} (${itemReviews.length} รีวิว)</span></div>` : `<div style="padding:0 14px;font-size:12px;color:var(--muted)">ยังไม่มีรีวิว</div>`}
        <div class="small">${esc(it.desc||"")}</div>
        <div class="actions">
          <div>ราคา: <span class="price">${Number(it.price).toLocaleString("th-TH")}</span> 🪙</div>
          <div style="display:flex;gap:6px">
            <button class="btn ghost btn-sm" data-review="${esc(it.id)}" data-rname="${esc(it.name)}">⭐ รีวิว</button>
            <button class="btn primary" data-buy="${esc(it.id)}">ซื้อ</button>
          </div>
        </div>
      </div>`; }).join("");
  }

  list.addEventListener("click", (e)=>{
    const btn = e.target.closest("[data-buy]");
    const revBtn = e.target.closest("[data-review]");
    if (btn) buyItem(btn.dataset.buy);
    if (revBtn) openReviewModal(revBtn.dataset.review, revBtn.dataset.rname);
  });

  q.addEventListener("input", renderList);
  cat.addEventListener("change", renderList);
  sort.addEventListener("change", renderList);

  document.querySelectorAll(".category-card[data-cat]").forEach(el => {
    el.addEventListener("click", (e) => {
      const catName = el.getAttribute("data-cat");
      if (catName && cat) {
        cat.value = catName;
        if (cat.options.length && !Array.from(cat.options).some(o => o.value === catName)) cat.value = "all";
        renderList();
        document.getElementById("list")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  renderList();
}

function buyItem(itemId){
  const u = requireAuth();
  if (!u) return;

  const items = getItems();
  const it = items.find(x => x.id === itemId);
  if (!it) return showToast("err", "ไม่เจอไอเทมนี้");
  if (Number(it.stock??0) <= 0) return showToast("warn", "ของหมดแล้ว");

  const price = Number(it.price)||0;
  if (Number(u.balance||0) < price) return showToast("warn", "เงินไม่พอ — ไปหมุนวงล้อหาเหรียญก่อน");

  let got = it;
  if ((it.category||"").includes("กาชา") || (it.name||"").includes("สุ่ม")){
    const pool = items.filter(x => x.id !== it.id && Number(x.stock??0)>0);
    if (pool.length) got = pool[Math.floor(Math.random()*pool.length)];
  }

  const updated = saveUserPatch(u.id, (me)=>{
    me.balance = Number(me.balance||0) - price;
    me.inventory = Array.isArray(me.inventory) ? me.inventory : [];
    me.inventory.push({ itemId: got.id, name: got.name, at: now() });
  });
  if (!updated) return;

  it.stock = Number(it.stock??0) - 1;
  setItems(items);

  // บันทึก order
  try {
    const orders = JSON.parse(localStorage.getItem(LS.orders)||"[]");
    orders.push({
      id: "ORD"+ Date.now(),
      userId: u.id, username: u.username,
      itemId: got.id, itemName: got.name, itemImage: got.image||"",
      price, paidItemId: it.id, paidItemName: it.name,
      status: "completed", at: now()
    });
    localStorage.setItem(LS.orders, JSON.stringify(orders.slice(-500)));
  } catch(_){}

  updateTopbar();
  showToast("ok", `ซื้อสำเร็จ: ได้ <b>${esc(got.name)}</b> (-${price} 🪙)`);
}

/* ---------- Inventory ---------- */
function goInventory(){
  const u = requireAuth();
  if (!u) return;

  setPage("คลังของฉัน","ของที่มึงซื้อไว้");
  const inv = Array.isArray(u.inventory) ? u.inventory : [];

  render(`
    <div class="row" style="justify-content:space-between">
      <div class="box" style="flex:1">
        ผู้ใช้: <b>${esc(u.username)}</b><br/>
        Balance: <b>${Number(u.balance||0).toLocaleString("th-TH")}</b> 🪙
      </div>
      <div class="box">
        ไปหมุนวงล้อ: <a href="#/wheel">#/wheel</a><br/>
        ไปซื้อของ: <a href="#/store">#/store</a>
      </div>
    </div>

    <div class="hr"></div>

    ${inv.length === 0 ? `<div class="box">ยังไม่มีของในคลัง</div>` : `
      <table class="table">
        <thead><tr><th>ไอเทม</th><th>เวลา</th></tr></thead>
        <tbody>
          ${inv.slice().reverse().map(x => `
            <tr>
              <td><b>${esc(x.name)}</b></td>
              <td class="muted">${new Date(x.at).toLocaleString("th-TH")}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `}
  `);
}

/* ---------- Profile (avatar editable) ---------- */
function goProfile(){
  const u = requireAuth();
  if (!u) return;

  setPage("โปรไฟล์","เปลี่ยนรูปโปรไฟล์ได้ (URL หรืออัปโหลด) + ช่องทางรับเงิน");

  const spins = Number(u.stats?.spins||0);
  const earned = Number(u.stats?.earned||0);
  const settings = getSettings();
  const pay = settings.payment || {};

  render(`
    <div class="split">
      <div class="box">
        <h3 style="margin:0 0 10px">ข้อมูลบัญชี</h3>
        <div class="row" style="align-items:flex-start">
          <div style="width:120px">
            <img class="prodimg" style="height:120px;border-radius:999px" src="${esc(u.avatar || defaultAvatarDataURI())}" alt="avatar"/>
          </div>
          <div style="flex:1">
            Username: <b>${esc(u.username)}</b><br/>
            Email: <b>${esc(u.email||"-")}</b><br/>
            Role: <b>${esc(u.role||"user")}</b><br/>
            Balance: <b>${Number(u.balance||0).toLocaleString("th-TH")}</b> 🪙<br/>
            สร้างเมื่อ: <span class="muted">${new Date(u.createdAt||now()).toLocaleString("th-TH")}</span>
          </div>
        </div>

        <div class="hr"></div>
        <h3 style="margin:0 0 10px">เปลี่ยนรูปโปรไฟล์</h3>
        <label>Avatar (URL)</label>
        <input id="avUrl" placeholder="https://... หรือ data:image/..." value="${esc(u.avatar||"")}" />
        <label>หรือ อัปโหลดรูป</label>
        <input id="avFile" type="file" accept="image/*" />
        <div class="hr"></div>
        <div class="row">
          <button class="btn primary" id="saveAvatar">บันทึก</button>
          <button class="btn ghost" id="resetAvatar">รีเซ็ตเป็นค่าเริ่มต้น</button>
        </div>
        <div class="small">ทิป: แนะนำรูป 512x512 ก็ได้</div>
      </div>

      <div class="box">
        <h3 style="margin:0 0 10px">สถิติ</h3>
        หมุนวงล้อ: <b>${spins}</b> ครั้ง<br/>
        เหรียญที่ได้จากมินิเกม: <b>${earned.toLocaleString("th-TH")}</b> 🪙

        <div class="hr"></div>

        <h3 style="margin:0 0 10px">ช่องทางรับเงิน (เดโม่)</h3>
        ${pay.enabled ? `
          ธนาคาร: <b>${esc(pay.bank||"-")}</b><br/>
          ชื่อบัญชี: <b>${esc(pay.accountName||"-")}</b><br/>
          เลขบัญชี: <b>${esc(pay.accountNo||"-")}</b><br/>
          <div class="hr"></div>
          ${pay.qrImage ? `<img class="prodimg" style="height:220px" src="${esc(pay.qrImage)}" alt="QR" />` : `<div class="placeholder" style="height:220px">QR (optional)<small>แนะนำ: 600 x 600</small></div>`}
          <div class="hr"></div>
          <div class="muted">${esc(pay.note||"")}</div>
        ` : `<div class="muted">ปิดการแสดงช่องทางรับเงิน</div>`}
      </div>
    </div>
  `);

  function fileToDataURL(file){
    return new Promise((resolve, reject)=>{
      const reader = new FileReader();
      reader.onload = ()=> resolve(String(reader.result||""));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  let uploaded = "";

  $("#avFile").addEventListener("change", async (e)=>{
    const f = e.target.files?.[0];
    if (!f) return;
    uploaded = await fileToDataURL(f);
    $("#avUrl").value = uploaded;
    showToast("info", "อัปโหลดรูปแล้ว กดบันทึกเพื่อใช้");
  });

  $("#saveAvatar").addEventListener("click", ()=>{
    const url = $("#avUrl").value.trim();
    const me = currentUser();
    if (!me) return;

    saveUserPatch(me.id, (x)=>{ x.avatar = url; });
    updateTopbar();
    showToast("ok", "บันทึกรูปโปรไฟล์แล้ว");
    openModal({
      title:"✅ บันทึกแล้ว",
      bodyHtml:`<div class="box">อัปเดตรูปโปรไฟล์เรียบร้อย</div>`,
      footHtml:`<button class="btn primary" data-close="1">โอเค</button>`
    });
    router();
  });

  $("#resetAvatar").addEventListener("click", ()=>{
    const me = currentUser();
    if (!me) return;
    saveUserPatch(me.id, (x)=>{ x.avatar = ""; });
    updateTopbar();
    showToast("ok", "รีเซ็ตรูปโปรไฟล์แล้ว");
    router();
  });
}

/* ---------- Wheel ---------- */
function goWheel(){
  setPage("วงล้อสุ่ม","โอกาส/รางวัล/คูลดาวน์ ปรับได้ในแอดมิน");
  const settings = getSettings();
  const segments = settings.wheel.segments;
  const u = currentUser();

  render(`
    <div class="box">
      ${u
        ? `ผู้เล่น: <b>${esc(u.username)}</b> | Balance: <b>${Number(u.balance||0).toLocaleString("th-TH")}</b> 🪙`
        : `มึงยังไม่ล็อกอิน — จะรับเหรียญต้อง <a href="#/login">เข้าสู่ระบบ</a>`
      }
      <div class="hr"></div>
      <div class="small">คูลดาวน์: <b>${Number(settings.wheel.cooldownSec)}s</b> • โอกาสออกขึ้นกับ <b>Weight</b></div>
    </div>

    <div class="hr"></div>

    <div class="wheelWrap">
      <div class="wheelStage">
        <div style="position:relative">
          <div class="pointer"></div>
          <div id="wheel" class="wheel"></div>
          <div class="wheelCenter">SPIN</div>
        </div>
        <div class="row" style="justify-content:center">
          <span class="badge" id="cdText">—</span>
          <button class="btn primary" id="spinBtn">หมุนวงล้อ</button>
          <button class="btn ghost" id="dailyBtn">Daily +${Number(settings.dailyBonus)} 🪙</button>
        </div>
        <div class="box" style="width:100%" id="resultBox">ผลล่าสุด: —</div>
      </div>

      <div class="box">
        <h3 style="margin:0 0 10px">รายการช่องวงล้อ</h3>
        <div class="small">แสดงเพื่อดูรางวัล/weight (แอดมินปรับได้)</div>
        <div class="hr"></div>
        <table class="table">
          <thead><tr><th>Label</th><th>Reward</th><th>Weight</th></tr></thead>
          <tbody>
            ${segments.map(s=>`
              <tr>
                <td><b>${esc(s.label)}</b></td>
                <td>${Number(s.reward).toLocaleString("th-TH")} 🪙</td>
                <td>${Number(s.weight)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `);

  const wheelEl = $("#wheel");
  const spinBtn = $("#spinBtn");
  const cdText = $("#cdText");
  const resultBox = $("#resultBox");
  const dailyBtn = $("#dailyBtn");

  wheelEl.style.background = wheelGradient(segments);

  let spinning = false;
  let rotation = 0;

  function freshMe(){ return currentUser(); }

  function updateCd(){
    const me = freshMe();
    if (!me){
      cdText.textContent = "ต้องล็อกอิน";
      spinBtn.disabled = true;
      dailyBtn.disabled = true;
      return;
    }
    const cdMs = Number(getSettings().wheel.cooldownSec) * 1000;
    const last = Number(me.wheel?.lastSpinAt || 0);
    const remain = Math.max(0, cdMs - (now() - last));
    if (spinning){
      cdText.textContent = "กำลังหมุน…";
      spinBtn.disabled = true;
    } else if (remain > 0){
      cdText.textContent = `คูลดาวน์ ${Math.ceil(remain/1000)}s`;
      spinBtn.disabled = true;
    } else {
      cdText.textContent = "พร้อมหมุน";
      spinBtn.disabled = false;
    }

    const dayMs = 24*60*60*1000;
    const lastDaily = Number(me.wheel?.lastDailyAt || 0);
    const remainDaily = Math.max(0, dayMs - (now() - lastDaily));
    if (remainDaily > 0){
      dailyBtn.disabled = true;
      dailyBtn.textContent = `Daily (รอ ${Math.ceil(remainDaily/1000/60)} นาที)`;
    } else {
      dailyBtn.disabled = false;
      dailyBtn.textContent = `Daily +${Number(getSettings().dailyBonus)} 🪙`;
    }
  }

  function addEarn(userId, earn){
    const users = getUsers();
    const idx = users.findIndex(x=>x.id===userId);
    if (idx === -1) return null;

    users[idx].balance = Number(users[idx].balance||0) + earn;
    users[idx].stats = users[idx].stats || { spins:0, earned:0 };
    users[idx].stats.spins += 1;
    users[idx].stats.earned += earn;
    users[idx].wheel = users[idx].wheel || { lastSpinAt:0, lastDailyAt:0 };
    users[idx].wheel.lastSpinAt = now();
    setUsers(users);
    return users[idx];
  }

  spinBtn.addEventListener("click", ()=>{
    const me = requireAuth();
    if (!me) return;
    if (spinning) return;

    const segs = getSettings().wheel.segments;
    const picked = weightedPick(segs);

    const n = segs.length;
    const idx = segmentIndex(segs, picked.id);
    const slice = 360 / n;
    const randIn = Math.random() * (slice * 0.75) + (slice * 0.12);
    const targetAngle = (idx * slice) + randIn;

    const extra = 360 * (6 + Math.floor(Math.random()*3));
    rotation = rotation + extra + (360 - targetAngle);

    spinning = true;
    updateCd();

    wheelEl.style.transition = "transform 4.2s cubic-bezier(.12,.8,.12,1)";
    wheelEl.style.transform = `rotate(${rotation}deg)`;

    setTimeout(()=>{
      const earn = Number(picked.reward)||0;
      addEarn(me.id, earn);
      updateTopbar();

      resultBox.innerHTML = `ผลล่าสุด: <b>${esc(picked.label)}</b> → ได้เหรียญ <b>+${earn.toLocaleString("th-TH")}</b> 🪙`;
      showToast("ok", `ยินดีด้วย! มึงได้ <b>${esc(picked.label)}</b> (+${earn.toLocaleString("th-TH")} 🪙)`);

      openModal({
        title: "🎉 ยินดีด้วย!",
        bodyHtml: `
          <div class="box">
            <div style="font-size:16px;font-weight:900;margin-bottom:6px">${esc(picked.label)}</div>
            <div class="muted">มึงได้รับเหรียญ</div>
            <div style="font-size:34px;font-weight:900;color:#dc2626;margin-top:6px">+${earn.toLocaleString("th-TH")} 🪙</div>
          </div>
          <div class="hr"></div>
          <div class="box">Balance ตอนนี้: <b>${Number(currentUser()?.balance||0).toLocaleString("th-TH")}</b> 🪙</div>
        `,
        footHtml: `
          <button class="btn ghost" data-close="1">ปิด</button>
          <a class="btn primary" href="#/store" data-close="1">ไปซื้อของ</a>
        `
      });

      spinning = false;
      updateCd();
    }, 4300);
  });

  dailyBtn.addEventListener("click", ()=>{
    const me = requireAuth();
    if (!me) return;

    const bonus = Number(getSettings().dailyBonus)||100;
    const users = getUsers();
    const idx = users.findIndex(x=>x.id===me.id);
    if (idx === -1) return;

    users[idx].balance = Number(users[idx].balance||0) + bonus;
    users[idx].wheel = users[idx].wheel || { lastSpinAt:0, lastDailyAt:0 };
    users[idx].wheel.lastDailyAt = now();
    setUsers(users);

    updateTopbar();
    showToast("ok", `Daily สำเร็จ ได้ <b>+${bonus}</b> 🪙`);
    openModal({
      title:"✅ รับ Daily แล้ว",
      bodyHtml:`<div class="box">ได้เหรียญ <b>+${bonus}</b> 🪙</div>`,
      footHtml:`<button class="btn primary" data-close="1">โอเค</button>`
    });
    updateCd();
  });

  updateCd();
  const tick = setInterval(updateCd, 500);
  const stop = ()=>{ clearInterval(tick); window.removeEventListener("hashchange", stop); };
  window.addEventListener("hashchange", stop);
}

/* ---------- Auth ---------- */
function goLogin(){
  setPage("เข้าสู่ระบบ","ล็อกอินเพื่อซื้อของ/หมุนวงล้อ/ใช้ Balance");
  render(`
    <div class="split">
      <div class="box">
        <h3 style="margin:0 0 10px">ล็อกอิน</h3>
        <label>ชื่อผู้ใช้</label>
        <input id="username" placeholder="เช่น gamer01" />
        <label>รหัสผ่าน</label>
        <input id="password" type="password" placeholder="••••••••" />
        <div class="hr"></div>
        <button class="btn primary" id="doLogin">เข้าสู่ระบบ</button>
        <a class="btn ghost" href="#/register">สมัครสมาชิก</a>
        <a class="btn ghost" href="#/forgot">ลืมรหัสผ่าน</a>
        <div class="hr"></div>
        <div class="small">แอดมินเดโม่: <b>admin / admin1234</b></div>
      </div>
      <div class="box">
        <h3 style="margin:0 0 10px">ทิป</h3>
        <div class="small">จะให้เหมือนระบบจริง ต้องมี backend/database</div>
      </div>
    </div>
  `);

  $("#doLogin").addEventListener("click", async ()=>{
    const username = $("#username").value.trim();
    const password = $("#password").value;
    if (!username || !password) return showToast("warn","ใส่ชื่อผู้ใช้/รหัสผ่านด้วยมึง");

    const users = getUsers();
    const u = users.find(x => x.username.toLowerCase() === username.toLowerCase());
    if (!u) return showToast("err","ชื่อผู้ใช้ไม่ถูก");

    const hash = await sha256(password);
    if (hash !== u.passHash) return showToast("err","รหัสผ่านไม่ถูก");

    setSession({ userId: u.id, at: now() });
    updateTopbar();
    showToast("ok", `เข้าสู่ระบบสำเร็จ ยินดีต้อนรับ <b>${esc(u.username)}</b>`);
    openModal({
      title:"✅ เข้าสู่ระบบแล้ว",
      bodyHtml:`<div class="box">ยินดีต้อนรับ <b>${esc(u.username)}</b></div>`,
      footHtml:`<a class="btn primary" href="#/store" data-close="1">ไปหน้าร้าน</a>`
    });
  });
}

function goRegister(){
  const settings = getSettings();
  setPage("สมัครสมาชิก", `สมัครแล้วได้โบนัส ${Number(settings.signupBonus)} 🪙`);
  render(`
    <div class="split">
      <div class="box">
        <h3 style="margin:0 0 10px">สมัคร</h3>
        <label>ชื่อผู้ใช้ *</label>
        <input id="username" placeholder="เช่น gamer01" />
        <label>อีเมล (เดโม่) *</label>
        <input id="email" placeholder="you@example.com" />
        <label>รหัสผ่าน *</label>
        <input id="password" type="password" placeholder="อย่างน้อย 6 ตัว" />
        <label>ยืนยันรหัสผ่าน *</label>
        <input id="password2" type="password" />
        <div class="hr"></div>
        <button class="btn primary" id="doRegister">สมัคร</button>
        <a class="btn ghost" href="#/login">กลับไปล็อกอิน</a>
      </div>

      <div class="box">
        <h3 style="margin:0 0 10px">โบนัสเริ่มต้น</h3>
        <div class="small">สมัครเสร็จได้ <b>${Number(settings.signupBonus)} 🪙</b> ทันที</div>
      </div>
    </div>
  `);

  $("#doRegister").addEventListener("click", async ()=>{
    const username = $("#username").value.trim();
    const email = $("#email").value.trim();
    const password = $("#password").value;
    const password2 = $("#password2").value;

    if (!username || !email || !password || !password2) return showToast("warn","กรอกให้ครบก่อน");
    if (password.length < 6) return showToast("warn","รหัสผ่านอย่างน้อย 6 ตัว");
    if (password !== password2) return showToast("err","รหัสยืนยันไม่ตรง");

    const users = getUsers();
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return showToast("err","ชื่อผู้ใช้นี้มีคนใช้แล้ว");
    }

    const passHash = await sha256(password);
    const bonus = Number(getSettings().signupBonus)||0;

    const u = {
      id: uid(),
      username,
      email,
      passHash,
      role: "user",
      balance: bonus,
      inventory: [],
      avatar: "",
      stats: { spins:0, earned:0 },
      wheel: { lastSpinAt:0, lastDailyAt:0 },
      createdAt: now(),
    };

    users.push(u);
    setUsers(users);
    setSession({ userId: u.id, at: now() });

    updateTopbar();
    showToast("ok", `สมัครสำเร็จ! ได้โบนัส <b>+${bonus}</b> 🪙`);
    openModal({
      title:"🎉 สมัครสำเร็จ",
      bodyHtml:`<div class="box">ยินดีต้อนรับ <b>${esc(username)}</b><div class="hr"></div>รับโบนัสเริ่มต้น <b>+${bonus} 🪙</b></div>`,
      footHtml:`<a class="btn primary" href="#/store" data-close="1">ไปหน้าร้าน</a>`
    });
  });
}

function goForgot(){
  setPage("ลืมรหัสผ่าน","เดโม่: สร้าง reset code แล้วใช้เปลี่ยนรหัส");
  render(`
    <div class="split">
      <div class="box">
        <h3 style="margin:0 0 10px">ขอ Reset Code</h3>
        <label>ชื่อผู้ใช้</label>
        <input id="username" placeholder="username ที่สมัครไว้" />
        <div class="hr"></div>
        <button class="btn soft" id="genCode">สร้าง Reset Code</button>
        <div id="codeBox" class="toast info" style="display:none"></div>
        <div class="hr"></div>
        <div class="small">ระบบจริงจะส่งไปอีเมล แต่เดโม่นี้โชว์บนหน้านี้</div>
      </div>

      <div class="box">
        <h3 style="margin:0 0 10px">ตั้งรหัสใหม่</h3>
        <label>ชื่อผู้ใช้</label>
        <input id="username2" />
        <label>Reset Code</label>
        <input id="code" placeholder="เช่น A1B2C3" />
        <label>รหัสผ่านใหม่</label>
        <input id="newpass" type="password" />
        <div class="hr"></div>
        <button class="btn primary" id="resetPass">ตั้งรหัสใหม่</button>
        <a class="btn ghost" href="#/login">กลับไปล็อกอิน</a>
      </div>
    </div>
  `);

  const codeBox = $("#codeBox");

  $("#genCode").addEventListener("click", ()=>{
    const username = $("#username").value.trim();
    if (!username) return showToast("warn","ใส่ username ด้วย");

    const users = getUsers();
    const u = users.find(x => x.username.toLowerCase() === username.toLowerCase());
    if (!u) return showToast("err","ไม่มี user นี้");

    const code = Math.random().toString(36).slice(2,8).toUpperCase();
    const resetMap = loadJSON(LS.reset, {});
    resetMap[u.id] = { code, exp: now() + 15*60*1000 };
    saveJSON(LS.reset, resetMap);

    codeBox.style.display = "block";
    codeBox.innerHTML = `<div class="row"><span class="badge">RESET</span><div><b>${esc(code)}</b> (หมดอายุ 15 นาที)</div></div>`;
    $("#username2").value = username;
    showToast("ok","สร้างโค้ดแล้ว เอาไปใส่ฝั่งขวาได้เลย");
  });

  $("#resetPass").addEventListener("click", async ()=>{
    const username = $("#username2").value.trim();
    const code = $("#code").value.trim().toUpperCase();
    const newpass = $("#newpass").value;

    if (!username || !code || !newpass) return showToast("warn","กรอกให้ครบก่อน");
    if (newpass.length < 6) return showToast("warn","รหัสผ่านอย่างน้อย 6 ตัว");

    const users = getUsers();
    const u = users.find(x => x.username.toLowerCase() === username.toLowerCase());
    if (!u) return showToast("err","ไม่มี user นี้");

    const resetMap = loadJSON(LS.reset, {});
    const rec = resetMap[u.id];
    if (!rec) return showToast("err","ยังไม่ได้สร้าง reset code");
    if (now() > rec.exp) return showToast("warn","โค้ดหมดอายุแล้ว สร้างใหม่");
    if (rec.code !== code) return showToast("err","โค้ดไม่ถูก");

    const idx = users.findIndex(x=>x.id===u.id);
    users[idx].passHash = await sha256(newpass);
    setUsers(users);

    delete resetMap[u.id];
    saveJSON(LS.reset, resetMap);

    showToast("ok","ตั้งรหัสใหม่แล้ว ไปล็อกอินได้เลย");
    openModal({
      title:"✅ เปลี่ยนรหัสผ่านสำเร็จ",
      bodyHtml:`<div class="box">ไปล็อกอินด้วยรหัสใหม่ได้เลย</div>`,
      footHtml:`<a class="btn primary" href="#/login" data-close="1">ไปล็อกอิน</a>`
    });
  });
}

/* ---------- Admin ---------- */
function goAdmin(){
  const u = requireAuth();
  if (!u) return;
  if (!isAdmin(u)){
    setPage("ห้ามเข้า","เฉพาะแอดมิน");
    return render(`<div class="box">มึงไม่ใช่แอดมิน</div>`);
  }

  setPage("Admin Panel","จัดการทุกอย่าง: สินค้า/ผู้ใช้/วงล้อ/ประกาศ/ช่องทางรับเงิน/ระบบ");
  render(`
    <div class="row">
      <button class="btn ghost" id="tabDashboard">📊 Dashboard</button>
      <button class="btn ghost" id="tabProducts">สินค้า</button>
      <button class="btn ghost" id="tabUsers">ผู้ใช้</button>
      <button class="btn ghost" id="tabWheel">วงล้อ</button>
      <button class="btn ghost" id="tabAnn">ประกาศ</button>
      <button class="btn ghost" id="tabPay">ช่องทางรับเงิน</button>
      <button class="btn ghost" id="tabSlips">🧾 สลิปรอตรวจ</button>
      <button class="btn ghost" id="tabCategories">หมวดหมู่</button>
      <button class="btn ghost" id="tabContact">ติดต่อเรา</button>
      <button class="btn ghost" id="tabSystem">ระบบ</button>
      <button class="btn danger" id="wipeAll">ล้างข้อมูลเดโม่ทั้งหมด</button>
      <span class="badge">admin: ${esc(u.username)}</span>
    </div>
    <div class="hr"></div>
    <div id="adminBody"></div>
  `);

  const body = $("#adminBody");

  function fileToDataURL(file){
    return new Promise((resolve, reject)=>{
      const reader = new FileReader();
      reader.onload = ()=> resolve(String(reader.result||""));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Dashboard tab
  function renderDashboardTab(){
    const users = getUsers();
    const items = getItems();
    const orders = JSON.parse(localStorage.getItem(LS.orders)||"[]");
    const reviews = JSON.parse(localStorage.getItem(LS.reviews)||"[]");
    const slips = JSON.parse(localStorage.getItem("gs2_slips")||"[]");

    const totalRevenue = orders.filter(o=>o.status==="completed").reduce((s,o)=>s+Number(o.price),0);
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);
    const todayOrders = orders.filter(o=>o.at >= todayStart.getTime());
    const todayRevenue = todayOrders.filter(o=>o.status==="completed").reduce((s,o)=>s+Number(o.price),0);
    const pendingSlips = slips.filter(s=>s.status==="pending").length;

    // สินค้าขายดี
    const salesMap = {};
    orders.filter(o=>o.status==="completed").forEach(o=>{ salesMap[o.itemName]=(salesMap[o.itemName]||0)+1; });
    const topItems = Object.entries(salesMap).sort((a,b)=>b[1]-a[1]).slice(0,5);

    // ลูกค้าใหม่ 7 วัน
    const week = Date.now() - 7*24*60*60*1000;
    const newUsers = users.filter(u2=>u2.createdAt >= week && u2.role!=="admin");

    // ออเดอร์รายวัน 7 วัน
    const days = Array.from({length:7},(_,i)=>{
      const d = new Date(); d.setDate(d.getDate()-i); d.setHours(0,0,0,0);
      const label = `${d.getDate()}/${d.getMonth()+1}`;
      const dayEnd = d.getTime()+86400000;
      const cnt = orders.filter(o=>o.at>=d.getTime()&&o.at<dayEnd&&o.status==="completed").length;
      const rev = orders.filter(o=>o.at>=d.getTime()&&o.at<dayEnd&&o.status==="completed").reduce((s,o)=>s+Number(o.price),0);
      return {label,cnt,rev};
    }).reverse();

    const maxRev = Math.max(...days.map(d=>d.rev), 1);

    // สินค้ารีวิวดีที่สุด
    const reviewMap = {};
    reviews.forEach(r=>{ if(!reviewMap[r.itemId]) reviewMap[r.itemId]={name:"",stars:[],itemId:r.itemId}; reviewMap[r.itemId].stars.push(r.star); });
    items.forEach(it=>{ if(reviewMap[it.id]) reviewMap[it.id].name=it.name; });
    const topReviewed = Object.values(reviewMap).map(x=>({...x,avg:x.stars.reduce((a,b)=>a+b,0)/x.stars.length,count:x.stars.length})).sort((a,b)=>b.avg-a.avg||b.count-a.count).slice(0,5);

    body.innerHTML = `
      <!-- Stats Row -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:18px">
        ${[
          {icon:"🪙",label:"รายได้รวม",val:totalRevenue.toLocaleString("th-TH")+" 🪙",color:"var(--red2)"},
          {icon:"📅",label:"วันนี้",val:todayRevenue.toLocaleString("th-TH")+" 🪙",color:"#a5b4fc"},
          {icon:"🛒",label:"ออเดอร์ทั้งหมด",val:orders.length.toLocaleString("th-TH"),color:"#86efac"},
          {icon:"👥",label:"สมาชิกทั้งหมด",val:users.filter(x=>x.role!=="admin").length,color:"#fde68a"},
          {icon:"🆕",label:"ใหม่ 7 วัน",val:newUsers.length,color:"#7dd3fc"},
          {icon:"📦",label:"สินค้าในร้าน",val:items.length,color:"#f9a8d4"},
          {icon:"⭐",label:"รีวิวทั้งหมด",val:reviews.length,color:"#fbbf24"},
          {icon:"⏳",label:"สลิปรอตรวจ",val:pendingSlips,color:pendingSlips>0?"var(--red2)":"var(--muted)"},
        ].map(s=>`
          <div class="box" style="text-align:center;padding:18px 12px">
            <div style="font-size:26px;margin-bottom:6px">${s.icon}</div>
            <div style="font-size:20px;font-weight:900;color:${s.color};margin-bottom:3px">${s.val}</div>
            <div style="font-size:11px;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:0.5px">${s.label}</div>
          </div>`).join("")}
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px">
        <!-- Chart รายได้ 7 วัน -->
        <div class="box">
          <h4 style="margin:0 0 16px">📈 รายได้ 7 วันล่าสุด</h4>
          <div style="display:flex;align-items:flex-end;gap:8px;height:100px">
            ${days.map(d=>{
              const h = maxRev > 0 ? Math.max(4, Math.round((d.rev/maxRev)*100)) : 4;
              return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">
                <div style="font-size:10px;color:var(--muted)">${d.rev>0?d.rev:""}</div>
                <div style="width:100%;height:${h}px;background:linear-gradient(180deg,var(--red),var(--red2));border-radius:4px 4px 0 0;transition:height .3s"></div>
                <div style="font-size:10px;color:var(--muted)">${d.label}</div>
              </div>`;
            }).join("")}
          </div>
          <div style="margin-top:10px;font-size:12px;color:var(--muted);text-align:center">หน่วย: เหรียญ 🪙</div>
        </div>

        <!-- สินค้าขายดี -->
        <div class="box">
          <h4 style="margin:0 0 12px">🏆 สินค้าขายดี Top 5</h4>
          ${topItems.length === 0 ? `<div style="color:var(--muted);font-size:13px">ยังไม่มีข้อมูลการขาย</div>` :
          topItems.map(([name,cnt],i)=>`
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)">
              <div style="display:flex;align-items:center;gap:8px">
                <span style="font-size:14px;font-weight:900;color:${["#fbbf24","#d1d5db","#a16207","#94a3b8","#94a3b8"][i]}">
                  ${["🥇","🥈","🥉","4️⃣","5️⃣"][i]}
                </span>
                <span style="font-size:13px;font-weight:600">${esc(name)}</span>
              </div>
              <span style="font-size:12px;background:var(--redSoft);color:var(--red2);padding:2px 10px;border-radius:999px;font-weight:700">${cnt} ชิ้น</span>
            </div>`).join("")}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <!-- ลูกค้าใหม่ -->
        <div class="box">
          <h4 style="margin:0 0 12px">🆕 สมาชิกใหม่ 7 วัน (${newUsers.length} คน)</h4>
          ${newUsers.length === 0 ? `<div style="color:var(--muted);font-size:13px">ไม่มีสมาชิกใหม่ในช่วงนี้</div>` :
          `<table class="table"><thead><tr><th>ชื่อ</th><th>Balance</th><th>วันที่สมัคร</th></tr></thead><tbody>
            ${newUsers.slice(0,8).map(u2=>`<tr>
              <td><b>${esc(u2.username)}</b></td>
              <td style="color:var(--red2);font-weight:700">${Number(u2.balance||0).toLocaleString("th-TH")} 🪙</td>
              <td style="color:var(--muted);font-size:12px">${new Date(u2.createdAt).toLocaleDateString("th-TH")}</td>
            </tr>`).join("")}
          </tbody></table>`}
        </div>

        <!-- รีวิวดีที่สุด -->
        <div class="box">
          <h4 style="margin:0 0 12px">⭐ สินค้าที่ได้รีวิวดีสุด</h4>
          ${topReviewed.length === 0 ? `<div style="color:var(--muted);font-size:13px">ยังไม่มีรีวิว</div>` :
          topReviewed.map(x=>`
            <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--border)">
              <span style="font-size:13px;font-weight:600">${esc(x.name||x.itemId)}</span>
              <div style="display:flex;align-items:center;gap:6px">
                <span style="color:#fbbf24;font-size:13px">${"⭐".repeat(Math.round(x.avg))}</span>
                <span style="font-size:12px;color:var(--muted)">${x.avg.toFixed(1)} (${x.count})</span>
              </div>
            </div>`).join("")}
        </div>
      </div>
    `;
  }

  // Products tab
  function renderProductsTab(){
    const items = getItems();
    body.innerHTML = `
      <div class="split">
        <div class="box">
          <h3 style="margin:0 0 10px">เพิ่ม/แก้สินค้า + รูป</h3>

          <label>ID (ปล่อยว่าง = สร้างใหม่)</label>
          <input id="pid" placeholder="เช่น I9" />

          <label>ชื่อสินค้า</label>
          <input id="pname" />

          <div class="split">
            <div>
              <label>หมวด</label>
              <input id="pcat" placeholder="อาวุธ/เกราะ/ไอเทม/กาชา" />
            </div>
            <div>
              <label>ราคา (🪙)</label>
              <input id="pprice" type="number" min="0" />
            </div>
          </div>

          <div class="split">
            <div>
              <label>สต็อก</label>
              <input id="pstock" type="number" min="0" />
            </div>
            <div>
              <label>รูปสินค้า (URL)</label>
              <input id="pimgurl" placeholder="https://..." />
            </div>
          </div>

          <label>หรือ อัปโหลดรูป (เก็บเป็น base64)</label>
          <input id="pimgfile" type="file" accept="image/*" />

          <label>คำอธิบาย</label>
          <input id="pdesc" />

          <div class="hr"></div>
          <div class="row">
            <button class="btn primary" id="saveProduct">บันทึก</button>
            <button class="btn danger" id="deleteProduct">ลบ</button>
            <button class="btn soft" id="clearProduct">ล้างฟอร์ม</button>
          </div>

          <div class="hr"></div>
          <div class="small">ถ้าไม่มีรูป จะแนะนำขนาด: <b>${getSettings().imageRecommend.w} x ${getSettings().imageRecommend.h}</b></div>
        </div>

        <div class="box">
          <h3 style="margin:0 0 10px">รายการสินค้า (${items.length})</h3>
          <div class="grid" id="prodGrid"></div>
        </div>
      </div>
    `;

    const grid = $("#prodGrid");
    grid.innerHTML = items.map((it, i) => `
      <div class="item" style="animation-delay: ${i * 0.06}s">
        ${it.image ? `<img class="prodimg" src="${esc(it.image)}" />` : imgPlaceholderHtml()}
        <div class="title">${esc(it.name)}</div>
        <div class="meta">
          <span class="badge">ID: ${esc(it.id)}</span>
          <span class="badge">${esc(it.category||"ทั่วไป")}</span>
          <span class="badge">Stock: ${Number(it.stock??0)}</span>
        </div>
        <div class="small">${esc(it.desc||"")}</div>
        <div class="actions">
          <div>ราคา: <span class="price">${Number(it.price).toLocaleString("th-TH")}</span> 🪙</div>
          <button class="btn ghost" data-edit="${esc(it.id)}">แก้</button>
        </div>
      </div>
    `).join("");

    let uploadedDataUrl = "";

    $("#pimgfile").addEventListener("change", async (e)=>{
      const f = e.target.files?.[0];
      if (!f) return;
      uploadedDataUrl = await fileToDataURL(f);
      showToast("info", "อัปโหลดรูปแล้ว กดบันทึกเพื่อเก็บรูป");
    });

    function clearForm(){
      uploadedDataUrl = "";
      $("#pid").value="";
      $("#pname").value="";
      $("#pcat").value="";
      $("#pprice").value="";
      $("#pstock").value="";
      $("#pimgurl").value="";
      $("#pimgfile").value="";
      $("#pdesc").value="";
    }

    function fillForm(it){
      uploadedDataUrl = "";
      $("#pid").value = it.id;
      $("#pname").value = it.name ?? "";
      $("#pcat").value = it.category ?? "";
      $("#pprice").value = Number(it.price ?? 0);
      $("#pstock").value = Number(it.stock ?? 0);
      $("#pimgurl").value = it.image ?? "";
      $("#pimgfile").value = "";
      $("#pdesc").value = it.desc ?? "";
    }

    grid.addEventListener("click", (e)=>{
      const b = e.target.closest("[data-edit]");
      if (!b) return;
      const it = getItems().find(x=>x.id===b.dataset.edit);
      if (it) fillForm(it);
    });

    $("#clearProduct").addEventListener("click", clearForm);

    $("#saveProduct").addEventListener("click", ()=>{
      const id = $("#pid").value.trim();
      const name = $("#pname").value.trim();
      const category = $("#pcat").value.trim() || "ทั่วไป";
      const price = Number($("#pprice").value);
      const stock = Number($("#pstock").value);
      const desc = $("#pdesc").value.trim();
      const imgUrl = $("#pimgurl").value.trim();

      if (!name) return showToast("err","ใส่ชื่อสินค้า");
      if (!Number.isFinite(price) || price < 0) return showToast("err","ราคาเป็นเลข >= 0");
      if (!Number.isFinite(stock) || stock < 0) return showToast("err","สต็อกเป็นเลข >= 0");

      const image = uploadedDataUrl || imgUrl || "";

      let items = getItems();
      if (id){
        const idx = items.findIndex(x=>x.id===id);
        if (idx === -1) return showToast("err","ID นี้ไม่มีในระบบ");
        items[idx] = { ...items[idx], name, category, price, stock, desc, image };
      } else {
        const newId = "I" + (Math.floor(Math.random()*9000)+1000);
        items.unshift({ id:newId, name, category, price, stock, desc, image });
      }
      setItems(items);
      showToast("ok","บันทึกสินค้าเรียบร้อย");
      openModal({
        title:"✅ บันทึกสินค้า",
        bodyHtml:`<div class="box">บันทึก/อัปเดตสินค้า <b>${esc(name)}</b> แล้ว</div>`,
        footHtml:`<button class="btn primary" data-close="1">โอเค</button>`
      });
      renderProductsTab();
    });

    $("#deleteProduct").addEventListener("click", ()=>{
      const id = $("#pid").value.trim();
      if (!id) return showToast("warn","กดแก้จากรายการก่อนแล้วค่อยลบ");
      let items = getItems();
      if (!items.some(x=>x.id===id)) return showToast("err","ID นี้ไม่มี");
      items = items.filter(x=>x.id!==id);
      setItems(items);
      showToast("ok", `ลบสินค้า ${esc(id)} แล้ว`);
      renderProductsTab();
    });
  }

  // Users tab
  function renderUsersTab(){
    const users = getUsers();
    body.innerHTML = `
      <div class="box">
        <h3 style="margin:0 0 10px">ผู้ใช้ (${users.length})</h3>
        <div class="small">ปรับ balance / role ได้</div>
        <div class="hr"></div>
        <table class="table">
          <thead><tr><th>Username</th><th>Role</th><th>Balance</th><th>ปรับ</th></tr></thead>
          <tbody>
            ${users.map(us=>`
              <tr>
                <td><b>${esc(us.username)}</b><div class="muted">${esc(us.email||"")}</div></td>
                <td>
                  <select data-role="${esc(us.id)}">
                    <option value="user" ${us.role==="user"?"selected":""}>user</option>
                    <option value="admin" ${us.role==="admin"?"selected":""}>admin</option>
                  </select>
                </td>
                <td>${Number(us.balance||0).toLocaleString("th-TH")} 🪙</td>
                <td>
                  <div class="row" style="gap:8px">
                    <input data-amt="${esc(us.id)}" type="number" placeholder="จำนวน" style="max-width:140px" />
                    <button class="btn primary" data-add="${esc(us.id)}">+ เติม</button>
                    <button class="btn danger" data-sub="${esc(us.id)}">- หัก</button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    body.addEventListener("click", (e)=>{
      const add = e.target.closest("[data-add]");
      const sub = e.target.closest("[data-sub]");
      if (!add && !sub) return;

      const userId = add ? add.dataset.add : sub.dataset.sub;
      const amtEl = body.querySelector(`[data-amt="${CSS.escape(userId)}"]`);
      const amt = Number(amtEl?.value);

      if (!Number.isFinite(amt) || amt <= 0) return showToast("err","จำนวนต้องเป็นเลข > 0");

      const users = getUsers();
      const idx = users.findIndex(x=>x.id===userId);
      if (idx === -1) return;

      const cur = Number(users[idx].balance||0);
      users[idx].balance = add ? cur + amt : Math.max(0, cur - amt);
      setUsers(users);

      updateTopbar();
      showToast("ok", `ปรับ Balance ของ <b>${esc(users[idx].username)}</b> แล้ว`);
      renderUsersTab();
    });

    body.addEventListener("change", (e)=>{
      const sel = e.target.closest("[data-role]");
      if (!sel) return;
      const userId = sel.dataset.role;
      const role = sel.value;

      const users = getUsers();
      const idx = users.findIndex(x=>x.id===userId);
      if (idx === -1) return;
      users[idx].role = role;
      setUsers(users);

      updateTopbar();
      showToast("ok", `ตั้ง role ของ <b>${esc(users[idx].username)}</b> เป็น <b>${esc(role)}</b>`);
    });
  }

  // Wheel tab (same logic as before)
  function renderWheelTab(){
    const settings = getSettings();
    const seg = settings.wheel.segments;

    body.innerHTML = `
      <div class="split">
        <div class="box">
          <h3 style="margin:0 0 10px">ตั้งค่าวงล้อ</h3>
          <label>คูลดาวน์ (วินาที)</label>
          <input id="cd" type="number" min="0" value="${Number(settings.wheel.cooldownSec)}" />
          <div class="hr"></div>
          <button class="btn primary" id="saveWheel">บันทึกคูลดาวน์</button>
          <div class="hr"></div>
          <div class="small">โอกาสออก = Weight (ยิ่งมากยิ่งออกบ่อย) | weight=0 ไม่ออก</div>
        </div>

        <div class="box">
          <h3 style="margin:0 0 10px">แก้ช่องวงล้อ</h3>
          <div class="row">
            <button class="btn soft" id="addSeg">+ เพิ่มช่อง</button>
            <button class="btn danger" id="resetSeg">รีเซ็ตค่าเริ่มต้น</button>
          </div>
          <div class="hr"></div>
          <table class="table">
            <thead><tr><th>Label</th><th>Reward</th><th>Weight</th><th>Color</th><th></th></tr></thead>
            <tbody id="segBody">
              ${seg.map(s=>segRow(s)).join("")}
            </tbody>
          </table>
          <div class="hr"></div>
          <button class="btn primary" id="saveSeg">บันทึกช่องวงล้อ</button>
        </div>
      </div>
    `;

    $("#saveWheel").addEventListener("click", ()=>{
      const cd = Number($("#cd").value);
      if (!Number.isFinite(cd) || cd < 0) return showToast("err","คูลดาวน์ต้องเป็นเลข >= 0");
      const settings = getSettings();
      settings.wheel.cooldownSec = cd;
      setSettings(settings);
      showToast("ok","บันทึกคูลดาวน์วงล้อแล้ว");
    });

    $("#addSeg").addEventListener("click", ()=>{
      const tbody = $("#segBody");
      const id = "S" + Math.floor(Math.random()*90000+10000);
      tbody.insertAdjacentHTML("beforeend", segRow({id,label:"+?",reward:10,weight:1,color:"#fee2e2"}));
    });

    $("#resetSeg").addEventListener("click", ()=>{
      const settings = getSettings();
      settings.wheel.segments = [
        { id:"S1", label:"+5", reward:5,  weight:30, color:"#fee2e2" },
        { id:"S2", label:"+10", reward:10, weight:24, color:"#fecaca" },
        { id:"S3", label:"+20", reward:20, weight:18, color:"#fca5a5" },
        { id:"S4", label:"+35", reward:35, weight:12, color:"#fb7185" },
        { id:"S5", label:"+60", reward:60, weight:8,  color:"#f87171" },
        { id:"S6", label:"+120", reward:120, weight:4, color:"#ef4444" },
        { id:"S7", label:"+300", reward:300, weight:2, color:"#dc2626" },
        { id:"S8", label:"JACKPOT +1000", reward:1000, weight:0.6, color:"#991b1b" },
      ];
      setSettings(settings);
      showToast("ok","รีเซ็ตช่องวงล้อแล้ว");
      renderWheelTab();
    });

    body.addEventListener("click", (e)=>{
      const del = e.target.closest("[data-del]");
      if (del) del.closest("tr")?.remove();
    });

    $("#saveSeg").addEventListener("click", ()=>{
      const rows = Array.from(document.querySelectorAll("#segBody tr"));
      const segs = rows.map(r => {
        const id = r.dataset.id;
        const label = r.querySelector("[data-label]")?.value?.trim() || "+?";
        const reward = Number(r.querySelector("[data-reward]")?.value);
        const weight = Number(r.querySelector("[data-weight]")?.value);
        const color = r.querySelector("[data-color]")?.value?.trim() || "#fee2e2";
        return { id, label, reward, weight, color };
      });

      if (segs.length < 2) return showToast("err","วงล้อต้องมีอย่างน้อย 2 ช่อง");
      if (segs.some(s => !Number.isFinite(s.reward))) return showToast("err","Reward ต้องเป็นตัวเลข");
      if (segs.some(s => !Number.isFinite(s.weight) || s.weight < 0)) return showToast("err","Weight ต้องเป็นเลข >= 0");

      const settings = getSettings();
      settings.wheel.segments = segs;
      setSettings(settings);

      showToast("ok","บันทึกช่องวงล้อแล้ว");
      openModal({
        title:"✅ บันทึกวงล้อ",
        bodyHtml:`<div class="box">อัปเดตวงล้อเรียบร้อย</div>`,
        footHtml:`<button class="btn primary" data-close="1">โอเค</button>`
      });
    });
  }

  function segRow(s){
    return `
      <tr data-id="${esc(s.id)}">
        <td><input data-label value="${esc(s.label)}" /></td>
        <td><input data-reward type="number" value="${Number(s.reward)}" /></td>
        <td><input data-weight type="number" step="0.1" value="${Number(s.weight)}" /></td>
        <td><input data-color type="text" value="${esc(s.color||"#fee2e2")}" /></td>
        <td><button class="btn danger" data-del="${esc(s.id)}">ลบ</button></td>
      </tr>
    `;
  }

  // Ann tab (same as before, with kicker field)
  function renderAnnTab(){
    const s = getSettings();
    const a = s.announcements;

    body.innerHTML = `
      <div class="split">
        <div class="box">
          <h3 style="margin:0 0 10px">ตั้งค่าประกาศ (Hero Slider)</h3>

          <label>เปิดใช้งาน</label>
          <select id="annEnabled">
            <option value="1" ${a.enabled ? "selected":""}>เปิด</option>
            <option value="0" ${!a.enabled ? "selected":""}>ปิด</option>
          </select>

          <label>เวลาเลื่อนอัตโนมัติ (ms)</label>
          <input id="annAuto" type="number" min="1000" value="${Number(a.autoMs||3500)}" />

          <div class="hr"></div>
          <button class="btn primary" id="saveAnnSetting">บันทึก</button>

          <div class="hr"></div>
          <div class="small">รูปประกาศแนะนำ: <b>2000 x 500</b></div>
        </div>

        <div class="box">
          <h3 style="margin:0 0 10px">จัดการสไลด์</h3>
          <div class="row">
            <button class="btn soft" id="addSlide">+ เพิ่มสไลด์</button>
            <button class="btn danger" id="resetSlides">รีเซ็ตตัวอย่าง</button>
          </div>

          <div class="hr"></div>

          <table class="table">
            <thead><tr><th>Text</th><th>Image (URL/base64)</th><th>Link</th><th>On</th><th></th></tr></thead>
            <tbody id="slideBody">
              ${(a.slides||[]).map(sl=>slideRow(sl)).join("")}
            </tbody>
          </table>

          <label>หรืออัปโหลดรูปให้สไลด์ (เลือกแถวก่อน)</label>
          <input id="slideFile" type="file" accept="image/*" />
          <div class="small">ทิป: กด “เลือก” ในแถวก่อน แล้วค่อยอัปโหลด</div>

          <div class="hr"></div>
          <button class="btn primary" id="saveSlides">บันทึกสไลด์</button>
        </div>
      </div>
    `;

    let selectedSlideId = "";

    body.addEventListener("click", (e)=>{
      const pick = e.target.closest("[data-pick]");
      const del = e.target.closest("[data-sdel]");
      if (pick){
        selectedSlideId = pick.dataset.pick;
        showToast("info", `เลือกสไลด์ <b>${esc(selectedSlideId)}</b> แล้ว`);
      }
      if (del){
        del.closest("tr")?.remove();
      }
    });

    $("#slideFile").addEventListener("change", async (e)=>{
      const f = e.target.files?.[0];
      if (!f) return;
      if (!selectedSlideId) return showToast("warn","ต้องกดเลือกสไลด์ก่อน");
      const img = await fileToDataURL(f);
      const row = document.querySelector(`#slideBody tr[data-id="${CSS.escape(selectedSlideId)}"]`);
      if (row){
        row.querySelector("[data-img]").value = img;
        showToast("ok","อัปโหลดรูปสไลด์แล้ว กดบันทึกสไลด์");
      }
    });

    $("#saveAnnSetting").addEventListener("click", ()=>{
      const enabled = $("#annEnabled").value === "1";
      const autoMs = Number($("#annAuto").value);
      if (!Number.isFinite(autoMs) || autoMs < 1000) return showToast("err","autoMs ต้อง >= 1000");
      const s = getSettings();
      s.announcements.enabled = enabled;
      s.announcements.autoMs = autoMs;
      setSettings(s);
      showToast("ok","บันทึกตั้งค่าประกาศแล้ว");
      renderAnnouncements();
    });

    $("#addSlide").addEventListener("click", ()=>{
      const id = "A" + Math.floor(Math.random()*90000+10000);
      $("#slideBody").insertAdjacentHTML("beforeend", slideRow({
        id, kicker:"ประกาศ", title:"TITLE", subtitle:"SUBTITLE", image:"", link:"#/store", enabled:true
      }));
    });

    $("#resetSlides").addEventListener("click", ()=>{
      const s = getSettings();
      s.announcements.slides = [
        { id:"A1", kicker:"VHOUSE STYLE", title:"MODEL V", subtitle:"ขนาดแนะนำ 2000 x 500 px", image:"", link:"#/store", enabled:true },
        { id:"A2", kicker:"PROMOTION", title:"หมุนวงล้อ", subtitle:"รับเหรียญแล้วไปซื้อของ", image:"", link:"#/wheel", enabled:true },
      ];
      setSettings(s);
      showToast("ok","รีเซ็ตสไลด์แล้ว");
      renderAnnTab();
      renderAnnouncements();
    });

    $("#saveSlides").addEventListener("click", ()=>{
      const rows = Array.from(document.querySelectorAll("#slideBody tr"));
      const slides = rows.map(r=>{
        return {
          id: r.dataset.id,
          kicker: r.querySelector("[data-kicker]")?.value?.trim() || "ประกาศ",
          title: r.querySelector("[data-title]")?.value?.trim() || "TITLE",
          subtitle: r.querySelector("[data-sub]")?.value?.trim() || "",
          image: r.querySelector("[data-img]")?.value?.trim() || "",
          link: r.querySelector("[data-link]")?.value?.trim() || "",
          enabled: r.querySelector("[data-on]")?.value === "1",
        };
      });

      const s = getSettings();
      s.announcements.slides = slides;
      setSettings(s);

      showToast("ok","บันทึกสไลด์แล้ว");
      openModal({
        title:"✅ บันทึกประกาศแล้ว",
        bodyHtml:`<div class="box">อัปเดตประกาศหน้าเว็บเรียบร้อย</div>`,
        footHtml:`<button class="btn primary" data-close="1">โอเค</button>`
      });
      renderAnnouncements();
    });

    function slideRow(sl){
      return `
        <tr data-id="${esc(sl.id)}">
          <td>
            <input data-kicker value="${esc(sl.kicker||"")}" placeholder="Kicker (บรรทัดเล็ก)" />
            <input data-title value="${esc(sl.title||"")}" placeholder="Title (ใหญ่)" />
            <input data-sub value="${esc(sl.subtitle||"")}" placeholder="Subtitle" />
            <button class="btn soft" data-pick="${esc(sl.id)}" style="margin-top:6px">เลือก</button>
          </td>
          <td><input data-img value="${esc(sl.image||"")}" placeholder="URL หรือ base64" /></td>
          <td><input data-link value="${esc(sl.link||"")}" placeholder="#/store" /></td>
          <td>
            <select data-on>
              <option value="1" ${sl.enabled!==false ? "selected":""}>ON</option>
              <option value="0" ${sl.enabled===false ? "selected":""}>OFF</option>
            </select>
          </td>
          <td><button class="btn danger" data-sdel="${esc(sl.id)}">ลบ</button></td>
        </tr>
      `;
    }
  }

  // Pay tab (same)
  function renderPayTab(){
    const s = getSettings();
    const p = s.payment || {};
    body.innerHTML = `
      <div class="split">
        <div class="box">
          <h3 style="margin:0 0 10px">ช่องทางรับเงิน (บันทึกในระบบ)</h3>

          <label>เปิดใช้งาน</label>
          <select id="payEnabled">
            <option value="1" ${p.enabled ? "selected":""}>เปิด</option>
            <option value="0" ${!p.enabled ? "selected":""}>ปิด</option>
          </select>

          <label>ธนาคาร</label>
          <input id="bank" value="${esc(p.bank||"")}" placeholder="เช่น กสิกรไทย" />

          <label>ชื่อบัญชี</label>
          <input id="accName" value="${esc(p.accountName||"")}" placeholder="ชื่อบัญชี" />

          <label>เลขบัญชี</label>
          <input id="accNo" value="${esc(p.accountNo||"")}" placeholder="xxx-x-xxxxx-x" />

          <label>หมายเหตุ</label>
          <textarea id="payNote" placeholder="ข้อความบอกลูกค้า">${esc(p.note||"")}</textarea>

          <label>QR (URL/base64)</label>
          <input id="qrUrl" value="${esc(p.qrImage||"")}" placeholder="https://... หรือ base64" />

          <label>หรืออัปโหลด QR</label>
          <input id="qrFile" type="file" accept="image/*" />

          <div class="hr"></div>
          <h3 style="margin:0 0 10px">🧧 ซองอั่งเปา (ทางเลือกที่ 2 ในหน้าเติมเงิน)</h3>
          <label>เบอร์รับเงิน (ซองอั่งเปา) *</label>
          <input id="angpaoReceiveNumber" value="${esc(p.angpaoReceiveNumber||"")}" placeholder="เช่น 0825204562" />
          <div class="small">ลูกค้าจะเห็นเบอร์นี้แล้วส่งซองมาที่เบอร์นี้ หลังจากนั้นลูกค้าจะวางลิงก์ซองในหน้าเติมเงิน</div>

          <label>รูปซองอั่งเปา / QR ซอง (ไม่บังคับ)</label>
          <input id="angpaoUrl" value="${esc(p.angpaoImage||"")}" placeholder="https://... หรือ base64" />

          <label>หรืออัปโหลดรูปซองอั่งเปา</label>
          <input id="angpaoFile" type="file" accept="image/*" />

          <label>หมายเหตุซองอั่งเปา</label>
          <textarea id="angpaoNote" placeholder="ข้อความบอกลูกค้า">${esc(p.angpaoNote||"")}</textarea>

          <div class="hr"></div>
          <button class="btn primary" id="savePay">บันทึก</button>
        </div>

        <div class="box">
          <h3 style="margin:0 0 10px">พรีวิว</h3>
          <div class="small">QR Code (หน้าเติมเงิน)</div>
          <div class="hr"></div>
          ${p.qrImage ? `<img class="prodimg" style="height:180px" src="${esc(p.qrImage)}" />` : `<div class="placeholder" style="height:180px">QR Code</div>`}
          <div class="hr"></div>
          <div class="small">ซองอั่งเปา (หน้าเติมเงิน)</div>
          <div class="hr"></div>
          ${p.angpaoImage ? `<img class="prodimg" style="height:180px" src="${esc(p.angpaoImage)}" />` : `<div class="placeholder" style="height:180px">ซองอั่งเปา</div>`}
        </div>
      </div>
    `;

    $("#qrFile").addEventListener("change", async (e)=>{
      const f = e.target.files?.[0];
      if (!f) return;
      const uploadedQR = await fileToDataURL(f);
      $("#qrUrl").value = uploadedQR;
      showToast("ok","อัปโหลด QR แล้ว กดบันทึกเพื่อเก็บ");
    });

    $("#angpaoFile").addEventListener("change", async (e)=>{
      const f = e.target.files?.[0];
      if (!f) return;
      const img = await fileToDataURL(f);
      $("#angpaoUrl").value = img;
      showToast("ok","อัปโหลดรูปซองอั่งเปาแล้ว กดบันทึกเพื่อเก็บ");
    });

    $("#savePay").addEventListener("click", ()=>{
      const enabled = $("#payEnabled").value === "1";
      const bank = $("#bank").value.trim();
      const accountName = $("#accName").value.trim();
      const accountNo = $("#accNo").value.trim();
      const note = $("#payNote").value.trim();
      const qrImage = $("#qrUrl").value.trim();
      const angpaoImage = $("#angpaoUrl").value.trim();
      const angpaoNote = $("#angpaoNote").value.trim();
      const angpaoReceiveNumber = $("#angpaoReceiveNumber").value.trim();

      const s = getSettings();
      s.payment = { enabled, bank, accountName, accountNo, note, qrImage, angpaoImage, angpaoNote, angpaoReceiveNumber };
      setSettings(s);

      showToast("ok","บันทึกช่องทางรับเงินแล้ว");
      openModal({
        title:"✅ บันทึกช่องทางรับเงิน",
        bodyHtml:`<div class="box">อัปเดตข้อมูลธนาคาร/เลขบัญชีเรียบร้อย</div>`,
        footHtml:`<button class="btn primary" data-close="1">โอเค</button>`
      });
    });
  }

  // Slips tab (สลิปรอตรวจสอบ)
  function renderSlipsTab(){
    const slips = JSON.parse(localStorage.getItem("gs2_slips") || "[]");
    const pending = slips.filter(s => s.status === "pending");
    const done = slips.filter(s => s.status !== "pending");

    function saveSlips(arr){ localStorage.setItem("gs2_slips", JSON.stringify(arr)); }

    function approveSlip(id){
      const all = JSON.parse(localStorage.getItem("gs2_slips") || "[]");
      const slip = all.find(s => s.id === id);
      if (!slip) return;

      // เติมเหรียญให้ผู้ใช้ (อัตราแลก: 1 บาท = 1 เหรียญ)
      const coins = Number(slip.amount) || 0;
      saveUserPatch(slip.userId, (me) => {
        me.balance = Number(me.balance || 0) + coins;
      });

      const idx = all.findIndex(s => s.id === id);
      all[idx].status = "approved";
      all[idx].approvedAt = Date.now();
      saveSlips(all);
      showToast("ok", `อนุมัติสลิป +${coins} 🪙 ให้ <b>${esc(slip.username)}</b> แล้ว`);
      updateTopbar();
      renderSlipsTab();
    }

    function rejectSlip(id){
      const all = JSON.parse(localStorage.getItem("gs2_slips") || "[]");
      const idx = all.findIndex(s => s.id === id);
      if (idx === -1) return;
      all[idx].status = "rejected";
      all[idx].rejectedAt = Date.now();
      saveSlips(all);
      showToast("warn", "ปฏิเสธสลิปแล้ว");
      renderSlipsTab();
    }

    function viewSlipImage(slip){
      const imgHtml = slip.slipImage
        ? `<img src="${esc(slip.slipImage)}" alt="slip" style="max-width:100%;max-height:400px;border-radius:12px;border:2px solid var(--border)" />`
        : `<div class="muted">ไม่มีรูปสลิป</div>`;
      const linkHtml = slip.angpaoLink
        ? `<div style="margin-top:10px"><b>ลิงก์ซอง:</b> <a href="${esc(slip.angpaoLink)}" target="_blank" rel="noopener">${esc(slip.angpaoLink)}</a></div>`
        : "";
      openModal({
        title: `สลิปจาก ${esc(slip.username)}`,
        titleSub: slip.type === "angpao" ? "ซองอั่งเปา" : "โอนเงิน",
        bodyHtml: `
          <div class="box" style="margin-bottom:10px">
            ผู้ส่ง: <b>${esc(slip.username)}</b><br/>
            จำนวน: <b style="font-size:20px;color:var(--red2)">${Number(slip.amount).toLocaleString("th-TH")} บาท</b><br/>
            ประเภท: <b>${slip.type === "angpao" ? "🧧 ซองอั่งเปา" : "🏦 โอนเงิน"}</b><br/>
            เวลา: <span class="muted">${new Date(slip.at).toLocaleString("th-TH")}</span>
            ${linkHtml}
          </div>
          ${imgHtml}
        `,
        footHtml: slip.status === "pending" ? `
          <button class="btn primary" id="approveSlipModal">✅ อนุมัติ +${Number(slip.amount)} 🪙</button>
          <button class="btn danger" id="rejectSlipModal">❌ ปฏิเสธ</button>
          <button class="btn ghost" data-close="1">ปิด</button>
        ` : `<button class="btn primary" data-close="1">ปิด</button>`
      });
      $("#approveSlipModal")?.addEventListener("click", ()=>{ closeModal(); approveSlip(slip.id); });
      $("#rejectSlipModal")?.addEventListener("click", ()=>{ closeModal(); rejectSlip(slip.id); });
    }

    body.innerHTML = `
      <div class="box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <h3 style="margin:0">🧾 สลิปรอตรวจสอบ</h3>
          <div>
            <span class="badge" style="background:var(--red);color:#fff;font-size:14px">${pending.length} รายการรอ</span>
            <span class="badge" style="margin-left:6px">${done.length} เสร็จแล้ว</span>
          </div>
        </div>
        <div class="small muted" style="margin-bottom:14px">อนุมัติ = เติมเหรียญตามจำนวนบาท (1 บาท = 1 🪙) ให้ผู้ใช้อัตโนมัติ</div>
        <div class="hr"></div>

        ${pending.length === 0 ? `<div class="box muted" style="text-align:center;padding:28px">ไม่มีสลิปรอตรวจสอบ 🎉</div>` : `
          <h4 style="margin:0 0 10px;color:var(--red2)">⏳ รอตรวจสอบ (${pending.length})</h4>
          <table class="table" style="width:100%">
            <thead><tr><th>ผู้ส่ง</th><th>ประเภท</th><th>จำนวน</th><th>เวลา</th><th>สลิป</th><th>จัดการ</th></tr></thead>
            <tbody>
              ${pending.map(sl => `
                <tr>
                  <td><b>${esc(sl.username)}</b></td>
                  <td>${sl.type === "angpao" ? "🧧 ซองอั่งเปา" : "🏦 โอนเงิน"}</td>
                  <td><b style="color:var(--red2)">${Number(sl.amount).toLocaleString("th-TH")} บาท</b></td>
                  <td class="muted small">${new Date(sl.at).toLocaleString("th-TH")}</td>
                  <td>
                    <button class="btn ghost btn-sm" data-view-slip="${esc(sl.id)}">🔍 ดูสลิป</button>
                  </td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                      <button class="btn primary btn-sm" data-approve="${esc(sl.id)}">✅ อนุมัติ</button>
                      <button class="btn danger btn-sm" data-reject="${esc(sl.id)}">❌ ปฏิเสธ</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `}

        ${done.length > 0 ? `
          <div class="hr"></div>
          <h4 style="margin:0 0 10px">ประวัติ (${done.length})</h4>
          <table class="table" style="width:100%">
            <thead><tr><th>ผู้ส่ง</th><th>ประเภท</th><th>จำนวน</th><th>สถานะ</th><th>เวลา</th><th></th></tr></thead>
            <tbody>
              ${done.slice().reverse().map(sl => `
                <tr>
                  <td><b>${esc(sl.username)}</b></td>
                  <td>${sl.type === "angpao" ? "🧧 ซอง" : "🏦 โอน"}</td>
                  <td>${Number(sl.amount).toLocaleString("th-TH")} บาท</td>
                  <td><span class="badge" style="${sl.status === "approved" ? "background:#16a34a;color:#fff" : "background:#dc2626;color:#fff"}">${sl.status === "approved" ? "✅ อนุมัติ" : "❌ ปฏิเสธ"}</span></td>
                  <td class="muted small">${new Date(sl.at).toLocaleString("th-TH")}</td>
                  <td><button class="btn ghost btn-sm" data-view-slip="${esc(sl.id)}">ดู</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        ` : ""}
      </div>
    `;

    const allSlips = [...pending, ...done];
    body.addEventListener("click", (e)=>{
      const viewBtn = e.target.closest("[data-view-slip]");
      const approveBtn = e.target.closest("[data-approve]");
      const rejectBtn = e.target.closest("[data-reject]");
      if (viewBtn) { const sl = allSlips.find(s => s.id === viewBtn.dataset.viewSlip); if (sl) viewSlipImage(sl); }
      if (approveBtn) approveSlip(approveBtn.dataset.approve);
      if (rejectBtn) rejectSlip(rejectBtn.dataset.reject);
    });
  }

  // Categories tab (หมวดหมู่พิเศษในหน้าแรก)
  function renderCategoriesTab(){
    const s = getSettings();
    const categories = s.categories || [];
    body.innerHTML = `
      <div class="box">
        <h3 style="margin:0 0 10px">หมวดหมู่พิเศษ (แสดงในหน้าแรก)</h3>
        <p class="small muted">เพิ่ม/แก้ไขหมวดหมู่ที่แสดงในหน้าร้าน ชื่อควรตรงกับหมวดสินค้าถ้าต้องการนับจำนวน</p>
        <div class="hr"></div>
        <button type="button" class="btn primary" id="addCategory">+ เพิ่มหมวดหมู่</button>
        <div class="hr"></div>
        <table class="table" style="width:100%">
          <thead><tr><th>รูป</th><th>ชื่อ</th><th>คำอธิบาย</th><th>ลิงก์</th><th>ลำดับ</th><th></th></tr></thead>
          <tbody id="categoryList"></tbody>
        </table>
      </div>
    `;
    const tbody = $("#categoryList");
    tbody.innerHTML = categories.length === 0
      ? `<tr><td colspan="6" class="muted">ยังไม่มีหมวดหมู่ กด + เพิ่มหมวดหมู่</td></tr>`
      : categories.sort((a,b)=>(a.order??999)-(b.order??999)).map(c => `
          <tr data-id="${esc(c.id)}">
            <td>${c.image ? `<img src="${esc(c.image)}" alt="" style="height:40px;width:40px;object-fit:cover;border-radius:8px" />` : "<span class=\"muted\">—</span>"}</td>
            <td><b>${esc(c.name||"")}</b></td>
            <td><span class="small">${esc(c.description||"")}</span></td>
            <td><span class="small">${esc((c.link||"").slice(0,30))}${(c.link||"").length>30?"…":""}</span></td>
            <td>${Number(c.order??0)}</td>
            <td><button type="button" class="btn ghost btn-sm" data-edit-cat="${esc(c.id)}">แก้</button> <button type="button" class="btn danger btn-sm" data-del-cat="${esc(c.id)}">ลบ</button></td>
          </tr>
        `).join("");

    $("#addCategory").addEventListener("click", ()=> openCategoryModal(null));
    tbody.addEventListener("click", (e)=>{
      const edit = e.target.closest("[data-edit-cat]");
      const del = e.target.closest("[data-del-cat]");
      if (edit) openCategoryModal(categories.find(c => c.id === edit.dataset.editCat));
      if (del) {
        const s2 = getSettings();
        s2.categories = (s2.categories||[]).filter(c => c.id !== del.dataset.delCat);
        setSettings(s2);
        showToast("ok","ลบหมวดหมู่แล้ว");
        renderCategoriesTab();
      }
    });

    function openCategoryModal(edit){
      const c = edit || { id: "C"+Date.now(), name: "", description: "", image: "", link: "#/store", order: (categories.length) };
      openModal({
        title: edit ? "แก้ไขหมวดหมู่" : "เพิ่มหมวดหมู่",
        bodyHtml: `
          <div class="box">
            <label>ชื่อหมวดหมู่ *</label>
            <input id="catName" value="${esc(c.name||"")}" placeholder="เช่น อาวุธ, Valorant" />
            <label>คำอธิบาย</label>
            <input id="catDesc" value="${esc(c.description||"")}" placeholder="หมวดหมู่แนะนำสำหรับคุณ" />
            <label>รูปภาพ (URL หรือ base64)</label>
            <input id="catImage" value="${esc(c.image||"")}" placeholder="https://..." />
            <label>ลิงก์ (เว้นว่าง = #/store)</label>
            <input id="catLink" value="${esc(c.link||"#/store")}" placeholder="#/store หรือ https://..." />
            <label>ลำดับ (ยิ่งน้อยยิ่งแสดงก่อน)</label>
            <input id="catOrder" type="number" value="${Number(c.order??0)}" />
          </div>
        `,
        footHtml: `<button type="button" class="btn primary" id="saveCategoryModal">${edit ? "บันทึก" : "สร้าง"}</button><button type="button" class="btn ghost" data-close="1">ยกเลิก</button>`
      });
      $("#saveCategoryModal").addEventListener("click", ()=>{
        const name = $("#catName").value.trim();
        if (!name) return showToast("warn","กรอกชื่อหมวดหมู่");
        const s2 = getSettings();
        const list = s2.categories || [];
        const rec = { id: c.id, name, description: $("#catDesc").value.trim(), image: $("#catImage").value.trim(), link: $("#catLink").value.trim() || "#/store", order: Number($("#catOrder").value) || 0 };
        const idx = list.findIndex(x => x.id === c.id);
        if (idx >= 0) list[idx] = rec; else list.push(rec);
        s2.categories = list;
        setSettings(s2);
        closeModal();
        showToast("ok", edit ? "บันทึกหมวดหมู่แล้ว" : "เพิ่มหมวดหมู่แล้ว");
        renderCategoriesTab();
      });
    }
  }

  // Contact tab (ติดต่อเรา)
  function renderContactTab(){
    const s = getSettings();
    const channels = s.contactChannels || [];
    body.innerHTML = `
      <div class="box">
        <h3 style="margin:0 0 10px">ช่องทางติดต่อ (ติดต่อเรา)</h3>
        <p class="small muted">เพิ่มช่องทางติดต่อ จะแสดงในหน้าร้านด้านล่าง</p>
        <div class="hr"></div>
        <button type="button" class="btn primary" id="addContact">+ เพิ่มช่องทางติดต่อ</button>
        <div class="hr"></div>
        <table class="table" style="width:100%">
          <thead><tr><th>รูป</th><th>ชื่อช่องทาง</th><th>ลิงก์</th><th>ลำดับ</th><th>เปิด</th><th></th></tr></thead>
          <tbody id="contactList"></tbody>
        </table>
      </div>
    `;
    const tbody = $("#contactList");
    tbody.innerHTML = channels.length === 0
      ? `<tr><td colspan="6" class="muted">ยังไม่มีช่องทางติดต่อ</td></tr>`
      : channels.sort((a,b)=>(a.order??999)-(b.order??999)).map(cc => `
          <tr data-id="${esc(cc.id)}">
            <td>${cc.imageUrl ? `<img src="${esc(cc.imageUrl)}" alt="" style="height:32px;width:32px;object-fit:cover;border-radius:999px" />` : "<span class=\"muted\">—</span>"}</td>
            <td><b>${esc(cc.name||"")}</b></td>
            <td><span class="small">${esc((cc.link||"").slice(0,40))}${(cc.link||"").length>40?"…":""}</span></td>
            <td>${Number(cc.order??0)}</td>
            <td>${cc.enabled !== false ? "✓" : "—"}</td>
            <td><button type="button" class="btn ghost btn-sm" data-edit-cc="${esc(cc.id)}">แก้</button> <button type="button" class="btn danger btn-sm" data-del-cc="${esc(cc.id)}">ลบ</button></td>
          </tr>
        `).join("");

    $("#addContact").addEventListener("click", ()=> openContactModal(null));
    tbody.addEventListener("click", (e)=>{
      const edit = e.target.closest("[data-edit-cc]");
      const del = e.target.closest("[data-del-cc]");
      if (edit) openContactModal(channels.find(cc => cc.id === edit.dataset.editCc));
      if (del) {
        const s2 = getSettings();
        s2.contactChannels = (s2.contactChannels||[]).filter(cc => cc.id !== del.dataset.delCc);
        setSettings(s2);
        showToast("ok","ลบช่องทางติดต่อแล้ว");
        renderContactTab();
      }
    });

    function openContactModal(edit){
      const cc = edit || { id: "CC"+Date.now(), name: "", link: "", imageUrl: "", order: (channels.length), enabled: true };
      openModal({
        title: edit ? "แก้ไขช่องทางติดต่อ" : "เพิ่มช่องทางติดต่อ",
        bodyHtml: `
          <div class="box">
            <label>ชื่อช่องทาง *</label>
            <input id="ccName" value="${esc(cc.name||"")}" placeholder="เช่น Discord, LINE, Facebook" />
            <label>ลิงก์/ข้อมูลติดต่อ *</label>
            <input id="ccLink" value="${esc(cc.link||"")}" placeholder="https://..." />
            <label>URL รูปภาพ</label>
            <input id="ccImage" value="${esc(cc.imageUrl||"")}" placeholder="https://..." />
            <div id="ccImagePreview" style="margin-top:8px">${cc.imageUrl ? `<img src="${esc(cc.imageUrl)}" alt="" style="height:48px;width:48px;object-fit:cover;border-radius:999px" />` : ""}</div>
            <label>ลำดับความสำคัญ (ยิ่งน้อยยิ่งแสดงก่อน)</label>
            <input id="ccOrder" type="number" value="${Number(cc.order??0)}" />
            <label><input type="checkbox" id="ccEnabled" ${cc.enabled !== false ? "checked" : ""} /> เปิดใช้งาน</label>
          </div>
        `,
        footHtml: `<button type="button" class="btn primary" id="saveContactModal">${edit ? "บันทึก" : "สร้าง"}</button><button type="button" class="btn ghost" data-close="1">ยกเลิก</button>`
      });
      $("#ccImage").addEventListener("input", ()=>{
        const v = $("#ccImage").value.trim();
        $("#ccImagePreview").innerHTML = v ? `<img src="${esc(v)}" alt="" style="height:48px;width:48px;object-fit:cover;border-radius:999px" onerror="this.parentElement.innerHTML=''" />` : "";
      });
      $("#saveContactModal").addEventListener("click", ()=>{
        const name = $("#ccName").value.trim();
        const link = $("#ccLink").value.trim();
        if (!name || !link) return showToast("warn","กรอกชื่อช่องทางและลิงก์");
        const s2 = getSettings();
        const list = s2.contactChannels || [];
        const rec = { id: cc.id, name, link, imageUrl: $("#ccImage").value.trim(), order: Number($("#ccOrder").value) || 0, enabled: $("#ccEnabled").checked };
        const idx = list.findIndex(x => x.id === cc.id);
        if (idx >= 0) list[idx] = rec; else list.push(rec);
        s2.contactChannels = list;
        setSettings(s2);
        closeModal();
        showToast("ok", edit ? "บันทึกช่องทางติดต่อแล้ว" : "สร้างช่องทางติดต่อแล้ว");
        renderContactTab();
      });
    }
  }

  // System tab (site name/tagline/logo + bonuses + recommend size)
  function renderSystemTab(){
    const s = getSettings();
    body.innerHTML = `
      <div class="split">
        <div class="box">
          <h3 style="margin:0 0 10px">ตั้งค่าเว็บ (Brand)</h3>

          <label>ชื่อเว็บ</label>
          <input id="adminSiteName" value="${esc(s.site?.name||"")}" placeholder="เช่น MODEL V" />

          <label>Tagline</label>
          <input id="adminSiteTagline" value="${esc(s.site?.tagline||"")}" placeholder="ข้อความใต้ชื่อเว็บ" />

          <label>โลโก้ (URL/base64)</label>
          <input id="adminSiteLogo" value="${esc(s.site?.logo||"")}" placeholder="https://... หรือ base64" />

          <label>หรืออัปโหลดโลโก้</label>
          <input id="adminSiteLogoFile" type="file" accept="image/*" />

          <div class="hr"></div>

          <h3 style="margin:0 0 10px">ธีมร้าน (สี + ฟอนต์)</h3>
          <label>สีหลัก (ธีม)</label>
          <div class="row" style="gap:10px;align-items:center">
            <input id="adminThemeColor" type="color" value="${esc((s.theme && s.theme.primaryColor) || "#f43f5e")}" style="width:60px;height:38px;padding:2px;cursor:pointer" />
            <input id="adminThemeColorHex" value="${esc((s.theme && s.theme.primaryColor) || "#f43f5e")}" placeholder="#f43f5e" style="max-width:120px" />
          </div>
          <label>ฟอนต์</label>
          <select id="adminThemeFont">
            <option value="Plus Jakarta Sans" ${(s.theme && s.theme.fontFamily)==="Plus Jakarta Sans" ? "selected" : ""}>Plus Jakarta Sans</option>
            <option value="Sarabun" ${(s.theme && s.theme.fontFamily)==="Sarabun" ? "selected" : ""}>Sarabun</option>
            <option value="Prompt" ${(s.theme && s.theme.fontFamily)==="Prompt" ? "selected" : ""}>Prompt</option>
            <option value="IBM Plex Sans Thai" ${(s.theme && s.theme.fontFamily)==="IBM Plex Sans Thai" ? "selected" : ""}>IBM Plex Sans Thai</option>
          </select>

          <div class="hr"></div>

          <h3 style="margin:0 0 10px">ค่าระบบ</h3>

          <label>โบนัสสมัคร (🪙)</label>
          <input id="adminSignupBonus" type="number" min="0" value="${Number(s.signupBonus)}" />

          <label>Daily Bonus (🪙)</label>
          <input id="adminDailyBonus" type="number" min="0" value="${Number(s.dailyBonus)}" />

          <label>ขนาดรูปสินค้าแนะนำ</label>
          <div class="row" style="gap:10px">
            <input id="adminImgW" type="number" min="1" value="${Number(s.imageRecommend.w)}" style="max-width:160px" />
            <input id="adminImgH" type="number" min="1" value="${Number(s.imageRecommend.h)}" style="max-width:160px" />
          </div>

          <div class="hr"></div>

          <h3 style="margin:0 0 6px">🔑 inwcloud Payment API</h3>
          <div class="muted small" style="margin-bottom:10px">API Key สำหรับ PromptPay QR อัตโนมัติ — รับได้จาก <a href="https://inwcloud.shop/payment-gateway" target="_blank" rel="noopener" style="color:var(--accent)">inwcloud.shop → Payment Gateway</a></div>
          <label>inwcloud API Key</label>
          <input id="adminInwApiKey" type="password" value="${esc(s.inwApiKey||"")}" placeholder="Bearer key จาก inwcloud dashboard..." />
          <div style="margin-top:6px;display:flex;gap:8px">
            <button type="button" class="btn ghost btn-sm" id="toggleInwKey">👁️ แสดง/ซ่อน Key</button>
            <button type="button" class="btn ghost btn-sm" id="testInwKey">🔌 ทดสอบ API Key</button>
          </div>

          <div class="hr"></div>
          <button class="btn primary" id="saveSystem">บันทึกทั้งหมด</button>
          <button class="btn ghost" id="previewBrand">พรีวิวแถบบน</button>
        </div>

        <div class="box">
          <h3 style="margin:0 0 10px">เครื่องมือเดโม่</h3>
          <div class="small">ถ้าข้อมูลมั่ว ให้ล้างทั้งหมดแล้วเริ่มใหม่</div>
          <div class="hr"></div>
          <button class="btn danger" id="wipeBtn">ล้างข้อมูลทั้งหมด</button>
        </div>
      </div>
    `;

    $("#adminSiteLogoFile").addEventListener("change", async (e)=>{
      const f = e.target.files?.[0];
      if (!f) return;
      const img = await fileToDataURL(f);
      $("#adminSiteLogo").value = img;
      showToast("info","อัปโหลดโลโก้แล้ว กดบันทึกเพื่อใช้");
    });

    $("#adminThemeColor").addEventListener("input", ()=>{
      $("#adminThemeColorHex").value = $("#adminThemeColor").value;
      const cur = getSettings();
      cur.theme = cur.theme || {};
      cur.theme.primaryColor = $("#adminThemeColor").value;
      setSettings(cur);
      applyTheme();
    });
    $("#adminThemeColorHex").addEventListener("input", ()=>{
      const v = $("#adminThemeColorHex").value.trim();
      if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
        $("#adminThemeColor").value = v;
        const cur = getSettings();
        cur.theme = cur.theme || {};
        cur.theme.primaryColor = v;
        setSettings(cur);
        applyTheme();
      }
    });
    $("#adminThemeFont").addEventListener("change", ()=>{
      const cur = getSettings();
      cur.theme = cur.theme || {};
      cur.theme.fontFamily = $("#adminThemeFont").value;
      setSettings(cur);
      applyTheme();
    });

    $("#previewBrand").addEventListener("click", ()=>{
      const temp = {
        name: $("#adminSiteName").value.trim(),
        tagline: $("#adminSiteTagline").value.trim(),
        logo: $("#adminSiteLogo").value.trim()
      };
      // temporarily apply to UI without saving
      const cur = getSettings();
      cur.site = temp;
      setSettings(cur);
      updateBrand();
      renderAnnouncements();
      showToast("info","พรีวิวแล้ว (กดบันทึกเพื่อเก็บถาวร)");
    });

    $("#saveSystem").addEventListener("click", ()=>{
      const siteName = $("#adminSiteName").value.trim() || "GameShop";
      const siteTagline = $("#adminSiteTagline").value.trim();
      const siteLogo = $("#adminSiteLogo").value.trim();

      const signupBonus = Number($("#adminSignupBonus").value);
      const dailyBonus = Number($("#adminDailyBonus").value);
      const w = Number($("#adminImgW").value);
      const h = Number($("#adminImgH").value);

      const themeColor = $("#adminThemeColorHex").value.trim() || $("#adminThemeColor").value;
      const themeFont = $("#adminThemeFont").value;
      const inwApiKey = $("#adminInwApiKey").value.trim();

      if (!Number.isFinite(signupBonus) || signupBonus < 0) return showToast("err","โบนัสสมัครต้อง >=0");
      if (!Number.isFinite(dailyBonus) || dailyBonus < 0) return showToast("err","Daily ต้อง >=0");
      if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) return showToast("err","ขนาดรูปต้อง > 0");

      const s = getSettings();
      s.site = { name: siteName, tagline: siteTagline, logo: siteLogo };
      s.signupBonus = signupBonus;
      s.dailyBonus = dailyBonus;
      s.imageRecommend = { w, h };
      s.theme = s.theme || {};
      s.theme.primaryColor = /^#[0-9A-Fa-f]{6}$/.test(themeColor) ? themeColor : "#f43f5e";
      s.theme.fontFamily = themeFont;
      s.inwApiKey = inwApiKey;
      setSettings(s);

      updateBrand();
      showToast("ok","บันทึกค่าระบบ + brand แล้ว");
      openModal({
        title:"✅ บันทึกแล้ว",
        bodyHtml:`<div class="box">อัปเดตชื่อเว็บ/โลโก้/ค่าโบนัส/inwcloud API Key เรียบร้อย</div>`,
        footHtml:`<button class="btn primary" data-close="1">โอเค</button>`
      });
    });

    // toggle show/hide inwcloud key
    $("#toggleInwKey")?.addEventListener("click", ()=>{
      const inp = $("#adminInwApiKey");
      if (!inp) return;
      inp.type = inp.type === "password" ? "text" : "password";
    });

    // test inwcloud API key
    $("#testInwKey")?.addEventListener("click", async ()=>{
      const key = $("#adminInwApiKey")?.value?.trim();
      if (!key){ showToast("warn","กรุณาใส่ API Key ก่อน"); return; }
      const btn = $("#testInwKey");
      if (btn){ btn.disabled=true; btn.textContent="⏳ กำลังทดสอบ..."; }
      try {
        const res = await fetch("https://api.inwcloud.shop/v1/promptpay/generate", {
          method:"POST",
          headers:{ "Content-Type":"application/json", "Authorization":`Bearer ${key}` },
          body: JSON.stringify({ amount: 1 })
        });
        const data = await res.json();
        if (data.status === "success"){
          showToast("ok", `✅ API Key ใช้งานได้! (tier: ${data.rate_limit?.tier||"?"}, remaining: ${data.rate_limit?.remaining||"?"})`);
        } else {
          showToast("err", `❌ API Key ผิดหรือหมดอายุ: ${data.message||""}`);
        }
      } catch(_){
        showToast("err","❌ ไม่สามารถเชื่อมต่อ inwcloud API ได้");
      }
      if (btn){ btn.disabled=false; btn.textContent="🔌 ทดสอบ API Key"; }
    });

    $("#wipeBtn").addEventListener("click", ()=>{
      wipeAllData();
      showToast("ok","ล้างข้อมูลทั้งหมดแล้ว");
      seedIfEmpty();
      setTimeout(()=>{ location.hash="#/store"; router(); }, 120);
    });
  }

  function wipeAllData(){
    localStorage.removeItem(LS.users);
    localStorage.removeItem(LS.items);
    localStorage.removeItem(LS.session);
    localStorage.removeItem(LS.reset);
    localStorage.removeItem(LS.settings);
  }

  $("#tabDashboard").addEventListener("click", renderDashboardTab);
  $("#tabProducts").addEventListener("click", renderProductsTab);
  $("#tabUsers").addEventListener("click", renderUsersTab);
  $("#tabWheel").addEventListener("click", renderWheelTab);
  $("#tabAnn").addEventListener("click", renderAnnTab);
  $("#tabPay").addEventListener("click", renderPayTab);
  $("#tabSlips").addEventListener("click", renderSlipsTab);
  $("#tabCategories").addEventListener("click", renderCategoriesTab);
  $("#tabContact").addEventListener("click", renderContactTab);
  $("#tabSystem").addEventListener("click", renderSystemTab);

  $("#wipeAll").addEventListener("click", ()=>{
    localStorage.removeItem(LS.users);
    localStorage.removeItem(LS.items);
    localStorage.removeItem(LS.session);
    localStorage.removeItem(LS.reset);
    localStorage.removeItem(LS.settings);
    showToast("ok","ล้างข้อมูลเดโม่ทั้งหมดแล้ว");
    seedIfEmpty();
    setTimeout(()=>{ location.hash="#/store"; router(); }, 120);
  });

  renderDashboardTab();

  // แสดงจำนวนสลิปรอตรวจบนปุ่ม tab
  (function updateSlipBadge(){
    try {
      const slips = JSON.parse(localStorage.getItem("gs2_slips") || "[]");
      const pendingCount = slips.filter(s => s.status === "pending").length;
      const tabSlipsBtn = $("#tabSlips");
      if (tabSlipsBtn && pendingCount > 0) {
        tabSlipsBtn.innerHTML = `🧾 สลิปรอตรวจ <span style="background:var(--red);color:#fff;border-radius:999px;padding:0 7px;font-size:12px;margin-left:4px">${pendingCount}</span>`;
      }
    } catch(_){}
  })();
}

/* ---------- Review Modal ---------- */
function openReviewModal(itemId, itemName){
  const u = currentUser();
  if (!u){ showToast("warn","ต้องเข้าสู่ระบบก่อนรีวิว"); return; }

  const allReviews = JSON.parse(localStorage.getItem(LS.reviews)||"[]");
  const itemReviews = allReviews.filter(r => r.itemId === itemId);
  const myReview = itemReviews.find(r => r.userId === u.id);

  const reviewsHtml = itemReviews.length === 0
    ? `<div style="color:var(--muted);font-size:13px;padding:10px 0">ยังไม่มีรีวิว เป็นคนแรกเลย!</div>`
    : itemReviews.slice().reverse().slice(0,8).map(r=>`
        <div style="padding:10px 0;border-bottom:1px solid var(--border)">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <b style="font-size:13px">${esc(r.username)}</b>
            <span style="font-size:14px">${"⭐".repeat(r.star)}</span>
          </div>
          ${r.comment ? `<div style="font-size:13px;color:var(--text2);margin-top:4px">${esc(r.comment)}</div>` : ""}
          <div style="font-size:11px;color:var(--muted);margin-top:3px">${new Date(r.at).toLocaleDateString("th-TH")}</div>
        </div>`).join("");

  const alreadyReviewed = !!myReview;

  openModal({
    title: `⭐ รีวิว: ${esc(itemName)}`,
    bodyHtml:`
      <div class="box" style="margin-bottom:14px;max-height:220px;overflow-y:auto">
        ${reviewsHtml}
      </div>
      ${alreadyReviewed ? `<div class="box" style="border-color:rgba(34,197,94,0.3);background:rgba(34,197,94,0.06)">คุณรีวิวสินค้านี้แล้ว (${myReview.star}⭐)</div>` : `
      <div class="box" style="border-color:rgba(244,63,94,0.2)">
        <div style="font-weight:700;margin-bottom:10px">ให้คะแนนสินค้า</div>
        <div style="display:flex;gap:8px;margin-bottom:12px" id="starPicker">
          ${[1,2,3,4,5].map(n=>`<button type="button" class="star-btn" data-star="${n}" style="font-size:28px;background:none;border:none;cursor:pointer;opacity:0.35;transition:opacity .15s,transform .15s">⭐</button>`).join("")}
        </div>
        <label>ความคิดเห็น (ไม่บังคับ)</label>
        <textarea id="reviewComment" placeholder="บอกเพื่อนๆ ว่าสินค้านี้เป็นยังไง..." style="min-height:70px"></textarea>
      </div>`}
    `,
    footHtml: alreadyReviewed
      ? `<button class="btn primary" data-close="1">ปิด</button>`
      : `<button class="btn primary" id="submitReviewBtn">ส่งรีวิว</button><button class="btn ghost" data-close="1">ยกเลิก</button>`
  });

  if (!alreadyReviewed){
    let selectedStar = 0;
    document.querySelectorAll(".star-btn").forEach(btn => {
      btn.addEventListener("mouseenter", ()=>{
        const s = Number(btn.dataset.star);
        document.querySelectorAll(".star-btn").forEach((b,i)=>{ b.style.opacity = i<s?"1":"0.35"; b.style.transform = i<s?"scale(1.2)":"scale(1)"; });
      });
      btn.addEventListener("mouseleave", ()=>{
        document.querySelectorAll(".star-btn").forEach((b,i)=>{ b.style.opacity = i<selectedStar?"1":"0.35"; b.style.transform = i<selectedStar?"scale(1.15)":"scale(1)"; });
      });
      btn.addEventListener("click", ()=>{
        selectedStar = Number(btn.dataset.star);
        document.querySelectorAll(".star-btn").forEach((b,i)=>{ b.style.opacity = i<selectedStar?"1":"0.35"; b.style.transform = i<selectedStar?"scale(1.15)":"scale(1)"; });
      });
    });

    $("#submitReviewBtn")?.addEventListener("click", ()=>{
      if (!selectedStar){ showToast("warn","เลือกดาวก่อนนะ"); return; }
      const comment = $("#reviewComment")?.value?.trim()||"";
      const reviews = JSON.parse(localStorage.getItem(LS.reviews)||"[]");
      reviews.push({ id:"R"+Date.now(), itemId, userId:u.id, username:u.username, star:selectedStar, comment, at:now() });
      localStorage.setItem(LS.reviews, JSON.stringify(reviews));
      showToast("ok","ขอบคุณสำหรับรีวิว! ⭐");
      closeModal();
    });
  }
}

/* ---------- Orders (ประวัติออเดอร์) ---------- */
function goOrders(){
  const u = requireAuth();
  if (!u) return;
  setPage("ประวัติออเดอร์","ออเดอร์ทั้งหมดของคุณ");

  const allOrders = JSON.parse(localStorage.getItem(LS.orders)||"[]");
  const myOrders = allOrders.filter(o=>o.userId===u.id).slice().reverse();

  const statusBadge = (s) => {
    const map = { completed:`<span style="background:rgba(34,197,94,0.15);color:#86efac;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700">✅ สำเร็จ</span>`,
                  pending:`<span style="background:rgba(251,191,36,0.15);color:#fde68a;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700">⏳ รอดำเนินการ</span>`,
                  cancelled:`<span style="background:rgba(244,63,94,0.15);color:var(--red2);padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700">❌ ยกเลิก</span>` };
    return map[s] || s;
  };

  render(`
    <div class="box" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <div>
        <b style="font-size:18px">${myOrders.length}</b> <span style="color:var(--muted)">รายการทั้งหมด</span>
      </div>
      <div style="display:flex;gap:8px">
        <span style="background:rgba(34,197,94,0.12);color:#86efac;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700">${myOrders.filter(o=>o.status==="completed").length} สำเร็จ</span>
      </div>
    </div>

    ${myOrders.length === 0 ? `
      <div class="box" style="text-align:center;padding:48px 20px">
        <div style="font-size:48px;margin-bottom:12px">📦</div>
        <div style="font-weight:700;font-size:16px;margin-bottom:6px">ยังไม่มีออเดอร์</div>
        <div style="color:var(--muted);font-size:13px;margin-bottom:16px">ไปเลือกซื้อสินค้าในร้านได้เลย</div>
        <a class="btn primary" href="#/store">ไปร้านค้า</a>
      </div>
    ` : `
      <div style="display:flex;flex-direction:column;gap:10px">
        ${myOrders.map(o=>`
          <div class="box order-card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
            ${o.itemImage ? `<img src="${esc(o.itemImage)}" style="width:60px;height:60px;border-radius:10px;object-fit:cover;border:1px solid var(--border);flex-shrink:0" />` : `<div style="width:60px;height:60px;border-radius:10px;background:var(--redSoft);display:grid;place-items:center;font-size:22px;flex-shrink:0">🎮</div>`}
            <div style="flex:1;min-width:0">
              <div style="font-weight:800;font-size:15px;margin-bottom:3px">${esc(o.itemName)}</div>
              <div style="font-size:12px;color:var(--muted)">ID: ${esc(o.id)} • ${new Date(o.at).toLocaleString("th-TH")}</div>
              ${o.paidItemId !== o.itemId ? `<div style="font-size:11px;color:var(--accent);margin-top:2px">🎲 กาชา: จ่ายสินค้า "${esc(o.paidItemName)}"</div>` : ""}
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div style="font-weight:900;color:var(--red2);font-size:16px;margin-bottom:4px">-${Number(o.price).toLocaleString("th-TH")} 🪙</div>
              ${statusBadge(o.status)}
            </div>
          </div>
        `).join("")}
      </div>
    `}
  `);
}

/* ---------- Logout ---------- */
logoutBtn.addEventListener("click", ()=>{
  setSession(null);
  updateTopbar();
  showToast("info","ออกจากระบบแล้ว");
  location.hash="#/store";
});

/* ---------- Start ---------- */
seedIfEmpty();
setTimeout(()=>{
  initTheme();
  updateTopbar();
  window.addEventListener("hashchange", router);
  if (!location.hash) location.hash="#/store";
  router();
  showToast("info", "พร้อมใช้งาน: ไปที่ <b>ร้าน</b> หรือ <b>วงล้อสุ่ม</b> แล้วลองเล่นได้เลย");
}, 80);