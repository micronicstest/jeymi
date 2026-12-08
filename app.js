"use strict";

const CONFIG = {
  whatsapp: "51984027348",
  minimoMayorista: 3,
  // Edita las cifras y etiquetas que aparecen en Nosotros.
  cifras: [
    { valor: 5, etiqueta: "años en el mercado" },
    { valor: 24, etiqueta: "horas para despachar tu pedido" },
    { valor: 3, etiqueta: "unidades para precio mayorista" },
    { valor: 12, etiqueta: "horas de atención al día" }
  ]
};

const categories = ["Todos", "Hogar", "Tecnología", "Cocina", "Cuidado personal", "Novedades"];
const products = new Map(PRODUCTOS.map(product => [product.id, product]));
const storageKey = "jeymi-carrito";
const fallbackImage = "img/hero.svg";
const number = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const select = (selector, root = document) => root.querySelector(selector);
const search = select("#search");
const filters = select("#filters");
const featuredGrid = select("#featured-grid");
const catalogGrid = select("#catalog-grid");
const productDialog = select("#product-dialog");
const productDetail = select("#product-detail");
const cartDialog = select("#cart-dialog");
const cartItems = select("#cart-items");
const openCart = select("#open-cart");
const checkout = select("#checkout");
let cart = loadCart() ?? new Map();
let category = "Todos";

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function button(label, className) {
  const node = element("button", className, label);
  node.type = "button";
  return node;
}

function image(source, label) {
  const node = element("img");
  node.alt = label;
  node.loading = "lazy";
  node.width = 520;
  node.height = 390;
  node.addEventListener("error", () => { node.src = fallbackImage; }, { once: true });
  node.src = source || fallbackImage;
  return node;
}

function soles(cents) {
  return "S/ " + number.format(cents / 100);
}

function cents(price) {
  return Math.round(price * 100);
}

function whatsapp(message) {
  return "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(message);
}

function normalize(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function announce(message) {
  const status = select("#announcement");
  status.textContent = message;
}

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey)) || {};
    return new Map(Object.entries(saved).filter(([id, qty]) =>
      products.has(id) && Number.isSafeInteger(qty) && qty > 0 && qty <= 999
    ));
  } catch {
    return null;
  }
}

function productCard(product) {
  const card = element("article", "product-card");
  const media = element("div", "product-media");
  media.append(image(product.imagen, product.nombre));
  if (product.nuevo) media.append(element("span", "new-badge", "Nuevo"));

  const content = element("div", "product-copy");
  const price = element("p", "product-price", soles(cents(product.precio)));
  const wholesale = element("p", "product-wholesale");
  wholesale.append(element("strong", "", soles(cents(product.precioMayor))),
    " c/u desde " + CONFIG.minimoMayorista + " und.");
  const view = button("Ver", "view-button");
  view.setAttribute("aria-label", "Ver " + product.nombre);
  view.setAttribute("aria-haspopup", "dialog");
  view.addEventListener("click", () => showProduct(product));
  const actions = element("div", "product-actions");
  actions.append(view);
  content.append(element("p", "product-category", product.categoria),
    element("h3", "", product.nombre), price, wholesale, actions);
  card.append(media, content);
  return card;
}

function renderCatalog() {
  const query = normalize(search.value).split(/\s+/).filter(Boolean);
  const results = PRODUCTOS.filter(product => {
    const matchesCategory = category === "Todos" ||
      product.categoria === category || (category === "Novedades" && product.nuevo);
    const info = normalize([product.nombre, product.categoria, product.descripcion].join(" "));
    return matchesCategory && query.every(term => info.includes(term));
  });
  for (const filter of filters.children) {
    filter.setAttribute("aria-pressed", String(filter.textContent === category));
  }
  select("#result-count").textContent = results.length === 1 ? "1 producto" : results.length + " productos";
  catalogGrid.replaceChildren(...results.map(productCard));
  if (!results.length) {
    const empty = element("div", "empty-state");
    const reset = button("Limpiar filtros", "button outline");
    reset.addEventListener("click", () => {
      category = "Todos";
      search.value = "";
      renderCatalog();
      search.focus();
    });
    empty.append(element("p", "", "No encontramos productos con esa búsqueda."), reset);
    catalogGrid.append(empty);
  }
}

function setupCatalog() {
  if (!catalogGrid) return;

  const requestedCategory = new URLSearchParams(window.location.search).get("categoria");
  if (categories.includes(requestedCategory)) category = requestedCategory;

  for (const name of categories) {
    const filter = button(name, "filter-button");
    filter.addEventListener("click", () => {
      category = name;
      renderCatalog();
    });
    filters.append(filter);
  }
  search.addEventListener("input", renderCatalog);
  renderCatalog();
}

function videoPlayer(source, title) {
  if (!source) return null;
  if (/\.(mp4|webm|ogv)(?:[?#].*)?$/i.test(source)) {
    const player = element("video", "product-video");
    player.src = source;
    player.controls = true;
    player.playsInline = true;
    player.preload = "metadata";
    player.setAttribute("aria-label", title);
    return player;
  }
  try {
    const url = new URL(source);
    if (url.protocol !== "https:") return null;
    const player = element("iframe", "product-video");
    player.src = url.href;
    player.title = title;
    player.allowFullscreen = true;
    return player;
  } catch {
    return null;
  }
}

function showProduct(product) {
  const media = element("div", "detail-media");
  media.append(image(product.imagen, product.nombre));
  const video = videoPlayer(product.video, "Video de " + product.nombre);
  if (video) {
    const preview = element("details", "video-preview");
    preview.append(element("summary", "", "Ver video del producto"));
    preview.addEventListener("toggle", () => {
      if (preview.open) preview.append(video);
      else {
        if (video.tagName === "VIDEO") video.pause();
        video.remove();
      }
    });
    media.append(preview);
  }

  const copy = element("div", "detail-copy");
  const title = element("h2", "", product.nombre);
  title.id = "product-title";
  const add = button("Agregar al carrito", "button primary");
  const added = element("p", "detail-status");
  added.setAttribute("role", "status");
  add.addEventListener("click", () => {
    if (updateQuantity(product.id, 1)) added.textContent = "En el carrito: " + cart.get(product.id) + " und.";
    else added.textContent = "Ya alcanzaste el límite de unidades para este producto.";
  });
  const viewCart = button("Ver carrito", "button outline");
  viewCart.addEventListener("click", () => {
    productDialog.close();
    openCart.focus();
    cartDialog.showModal();
  });
  const actions = element("div", "button-row");
  actions.append(add, viewCart);
  copy.append(element("p", "eyebrow", product.categoria), title,
    element("p", "", product.descripcion),
    element("p", "product-price", soles(cents(product.precio))),
    element("p", "product-wholesale", soles(cents(product.precioMayor)) +
      " c/u desde " + CONFIG.minimoMayorista + " und."),
    actions, added);
  productDetail.replaceChildren(media, copy);
  productDialog.showModal();
}

function updateQuantity(id, delta) {
  const qty = (cart.get(id) || 0) + delta;
  if (qty > 999) {
    announce("Ya alcanzaste el límite de unidades para este producto.");
    return false;
  }
  if (qty <= 0) cart.delete(id);
  else cart.set(id, qty);
  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(cart)));
  } catch {
    // El carrito sigue disponible durante la sesión cuando localStorage está bloqueado.
  }
  renderCart();
  return true;
}

function cartItem(product, qty, unit, isWholesale) {
  const item = element("article", "cart-item");
  const details = element("div", "cart-item-details");
  const quantity = element("div", "quantity");
  const controls = [
    { label: "−", name: "Reducir cantidad de ", delta: -1 },
    { label: "+", name: "Aumentar cantidad de ", delta: 1 },
    { label: "Quitar", name: "Quitar ", delta: -qty }
  ];
  controls.forEach(({ label, name, delta }, index) => {
    const control = button(label, index === 2 ? "remove-item" : "quantity-button");
    control.setAttribute("aria-label", name + product.nombre);
    control.addEventListener("click", () => {
      const position = [...cartItems.children].indexOf(item);
      if (!updateQuantity(product.id, delta)) return;
      const row = cartItems.children[Math.min(position, cart.size - 1)];
      const next = row && row.querySelectorAll("button")[index];
      (next || select("[data-close]", cartDialog)).focus();
      announce(cart.has(product.id) ? product.nombre + ": " + cart.get(product.id) + " unidades" :
        product.nombre + " retirado del carrito");
    });
    quantity.append(control);
    if (index === 0) quantity.append(element("span", "", String(qty)));
  });
  details.append(element("h3", "", product.nombre),
    element("p", "", soles(unit) + " c/u" + (isWholesale ? " · Mayorista" : "")), quantity);
  item.append(image(product.imagen, ""), details, element("strong", "cart-line-total", soles(qty * unit)));
  return item;
}

function renderCart() {
  let total = 0;
  let units = 0;
  const lines = [];
  const items = [];
  for (const [id, qty] of cart) {
    const product = products.get(id);
    const wholesale = qty >= CONFIG.minimoMayorista;
    const unit = cents(wholesale ? product.precioMayor : product.precio);
    total += unit * qty;
    units += qty;
    lines.push("• " + qty + " × " + product.nombre + " — " + soles(unit * qty) +
      " (" + soles(unit) + " c/u" + (wholesale ? ", mayorista" : "") + ")");
    items.push(cartItem(product, qty, unit, wholesale));
  }

  select("#cart-count").textContent = units;
  openCart.setAttribute("aria-label", "Abrir carrito, " + units + (units === 1 ? " unidad" : " unidades"));
  select("#cart-total").textContent = soles(total);
  cartItems.replaceChildren(...items);
  if (items.length) {
    const message = ["Hola, Importaciones Jeymi. Quisiera hacer este pedido:", "", ...lines, "",
      "Subtotal de productos: " + soles(total), "", "¿Podemos confirmar disponibilidad, entrega y pago?"].join("\n");
    checkout.href = whatsapp(message);
    checkout.removeAttribute("aria-disabled");
  } else {
    cartItems.append(element("p", "empty-state", "Tu carrito está vacío. Agrega productos del catálogo para hacer un pedido."));
    checkout.removeAttribute("href");
    checkout.setAttribute("aria-disabled", "true");
  }
}

function setupNavigation() {
  const toggle = select("#menu-toggle");
  const nav = select("#main-nav");
  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    select("use", toggle).setAttribute("href", open ? "#i-close" : "#i-menu");
    nav.classList.toggle("is-open", open);
  }
  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav.addEventListener("click", event => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("is-open") && !document.querySelector("dialog[open]")) {
      setMenu(false);
      toggle.focus();
    }
  });
  matchMedia("(min-width: 58rem)").addEventListener("change", () => setMenu(false));
}

function restoreSectionLink() {
  if (!select("#inicio")) return;

  const { hash, search } = window.location;
  // Los enlaces de la antigua portada apuntan a secciones que cambiaron de pagina.
  const pagesBySection = new Map([
    ["#catalogo", "catalogo.html"],
    ["#mayoristas", "catalogo.html"],
    ["#como-comprar", "catalogo.html"],
    ["#garantia", "catalogo.html"],
    ["#nosotros", "nosotros.html"],
    ["#contacto", "contacto.html"],
    ["#preguntas", "contacto.html"]
  ]);
  const page = pagesBySection.get(hash);
  if (page) window.location.replace(page + search + hash);
}

function setupMotion() {
  const stats = select("#stats");
  const counters = (stats ? CONFIG.cifras : []).map(({ valor, etiqueta }) => {
    const group = element("div");
    const value = element("strong", "", String(valor));
    const spoken = element("span", "sr-only", valor + " " + etiqueta);
    value.setAttribute("aria-hidden", "true");
    const label = element("span", "", etiqueta);
    label.setAttribute("aria-hidden", "true");
    group.append(spoken, value, label);
    return { group, value, valor };
  });
  stats?.replaceChildren(...counters.map(counter => counter.group));
  if (reducedMotion || !("IntersectionObserver" in window)) return;

  // Animación de textos: los títulos entran palabra por palabra y el resto en cascada.
  document.documentElement.classList.add("motion");
  const splitWords = node => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = child.textContent.split(/(\s+)/);
        const fragment = document.createDocumentFragment();
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { fragment.append(part); continue; }
          const word = element("span", "word", part);
          fragment.append(word);
        }
        child.replaceWith(fragment);
      } else if (child.nodeType === Node.ELEMENT_NODE && !child.matches("svg")) {
        splitWords(child);
      }
    }
  };
  document.querySelectorAll("[data-reveal] h2").forEach(heading => {
    splitWords(heading);
    heading.querySelectorAll(".word").forEach((word, index) => word.style.setProperty("--w", index));
  });
  document.querySelectorAll("[data-reveal]").forEach(section => {
    section.querySelectorAll(".eyebrow, .section-heading p, .about-layout p, .mission-grid article, .values-title, .values-grid li, .stats > div, .step-grid li, .info-grid article, .benefit-grid li, .wholesale p, .wholesale .button, .contact-layout p, .contact-layout .button, .contact-list li, .accordion details, .search-box, .filters")
      .forEach((item, index) => {
        item.classList.add("fx");
        item.style.setProperty("--d", Math.min(index, 10) * 70 + "ms");
      });
  });

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("reveal-pending");
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
      if (entry.target === stats) {
        const start = performance.now();
        const frame = now => {
          const progress = Math.min(1, (now - start) / 800);
          for (const { value, valor } of counters) {
            value.textContent = Math.round(valor * (1 - (1 - progress) ** 3));
          }
          if (progress < 1) requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }
    }
  });
  document.querySelectorAll("[data-reveal]").forEach(section => observer.observe(section));
  if (stats) observer.observe(stats);
}

// Si el logo no carga, se oculta y queda solo el nombre de la marca.
document.querySelectorAll(".brand-logo").forEach(img => {
  const hide = () => { img.hidden = true; };
  img.addEventListener("error", hide);
  if (img.complete && !img.naturalWidth) hide();
});

document.querySelectorAll("[data-whatsapp]").forEach(link => {
  link.href = whatsapp(link.dataset.whatsapp);
});
const currentPage = select('.main-nav [aria-current="page"]');
const footerCurrentPage = [...document.querySelectorAll(".footer-nav a")]
  .find(link => link.href === currentPage?.href);
footerCurrentPage?.setAttribute("aria-current", "page");
select("#year").textContent = new Date().getFullYear();

if (featuredGrid) {
  featuredGrid.replaceChildren(...PRODUCTOS.filter(product => product.categoria === "Hogar").slice(0, 3).map(productCard));
}

for (const dialog of [productDialog, cartDialog]) {
  select("[data-close]", dialog).addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}
productDialog.addEventListener("close", () => {
  if (!productDialog.open) productDetail.replaceChildren();
});
openCart.addEventListener("click", () => cartDialog.showModal());

window.addEventListener("pageshow", event => {
  if (event.persisted) {
    const savedCart = loadCart();
    if (savedCart) {
      cart = savedCart;
      renderCart();
    }
  }
});

restoreSectionLink();
setupNavigation();
setupCatalog();
renderCart();
setupMotion();
