// Main app — shop UI + 3D room navigation.
import { CATEGORIES, PRODUCTS, formatPrice } from './products.js';
import { RoomViewer, ThumbnailRenderer } from './scene.js';

// ─── State ────────────────────────────────────────────────────────────────────
const state = {
  category:   'all',
  search:     '',
  maxPrice:   100000,
  minRating:  0,
  sort:       'popularity',
  cart:       0,
  thumbs:     {},
  current:    null,
};

let viewer = null;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);

// ─── Sidebar: category list ───────────────────────────────────────────────────
function renderCategoryList() {
  const ul = $('category-list');
  ul.innerHTML = '';
  for (const c of CATEGORIES) {
    const li = document.createElement('li');
    li.textContent = c.name;
    li.dataset.id = c.id;
    if (c.id === state.category) li.classList.add('active');
    li.addEventListener('click', () => {
      state.category = c.id;
      renderCategoryList();
      renderGrid();
    });
    ul.appendChild(li);
  }
}

// ─── Filter + sort ────────────────────────────────────────────────────────────
function getFilteredProducts() {
  let list = [...PRODUCTS];
  if (state.category !== 'all') list = list.filter(p => p.category === state.category);
  if (state.search) {
    const q = state.search.toLowerCase();
    list = list.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }
  list = list.filter(p => p.price <= state.maxPrice && p.rating >= state.minRating);

  switch (state.sort) {
    case 'priceAsc':  list.sort((a, b) => a.price  - b.price);  break;
    case 'priceDesc': list.sort((a, b) => b.price  - a.price);  break;
    case 'rating':    list.sort((a, b) => b.rating - a.rating); break;
    default:          list.sort((a, b) => b.ratingCount - a.ratingCount);
  }
  return list;
}

// ─── Product grid ─────────────────────────────────────────────────────────────
function renderGrid() {
  const grid  = $('product-grid');
  const empty = $('empty-state');
  const list  = getFilteredProducts();

  const cat = CATEGORIES.find(c => c.id === state.category);
  $('catalog-title').textContent = `${cat ? cat.name : 'All Furniture'} (${list.length})`;

  if (!list.length) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  grid.innerHTML = list.map(productCardHTML).join('');

  for (const p of list) {
    const card = grid.querySelector(`[data-pid="${p.id}"]`);
    if (!card) continue;
    card.querySelector('.btn-3d').addEventListener('click', (e) => {
      e.stopPropagation();
      open3DView(p);
    });
    card.querySelector('.btn-cart').addEventListener('click', (e) => {
      e.stopPropagation();
      addToCart(p);
    });
    card.addEventListener('click', () => open3DView(p));
  }
}

function productCardHTML(p) {
  const off    = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const thumb  = state.thumbs[p.id];
  const imgEl  = thumb
    ? `<img src="${thumb}" alt="${p.name}" />`
    : `<div class="thumb-placeholder" style="background:linear-gradient(135deg, ${p.color}33, ${p.color}88)">
         <span class="thumb-loading">Rendering 3D…</span>
       </div>`;

  return `
    <div class="card" data-pid="${p.id}">
      <div class="card-img">
        ${imgEl}
        ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
        <button class="btn-3d" title="View in 3D Room">View in 3D</button>
      </div>
      <div class="card-body">
        <div class="brand">${p.brand}</div>
        <div class="name">${p.name}</div>
        <div class="rating">
          <span class="rating-pill">${p.rating.toFixed(1)} \u2605</span>
          <span class="rating-count">(${p.ratingCount.toLocaleString('en-IN')})</span>
        </div>
        <div class="price-row">
          <span class="price">${formatPrice(p.price)}</span>
          ${p.oldPrice ? `<span class="oldprice">${formatPrice(p.oldPrice)}</span>` : ''}
          ${off ? `<span class="off">${off}% off</span>` : ''}
        </div>
        <button class="btn-cart">Add to Cart</button>
      </div>
    </div>
  `;
}

// ─── Cart ─────────────────────────────────────────────────────────────────────
function addToCart(p) {
  state.cart++;
  $('cart-count').textContent = state.cart;
  showToast('Added to cart: ' + p.name);
}

function showToast(msg) {
  let t = document.querySelector('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ─── 3D view navigation ───────────────────────────────────────────────────────
async function open3DView(p) {
  state.current = p;
  $('shop-view').classList.remove('active');
  $('room-view').classList.add('active');
  $('room-product-name').textContent  = p.name;
  $('room-product-brand').textContent = p.brand;
  $('room-product-price').textContent = formatPrice(p.price);
  $('room-product-desc').textContent  = p.description;

  const cupBtn = $('cupboard-toggle');
  cupBtn.hidden = !p.glb;
  cupBtn.textContent = 'Open Door';
  cupBtn.classList.remove('open');
  cupBtn.disabled = false;

  $('room-loader').classList.remove('hidden');

  if (!viewer) {
    viewer = new RoomViewer($('viewer'));
    viewer.onAnimationToggle((isOpen) => {
      cupBtn.textContent = isOpen ? 'Close Door' : 'Open Door';
      cupBtn.classList.toggle('open', isOpen);
      cupBtn.disabled = false;
    });
  } else {
    // in case window was resized while shop was visible
    setTimeout(() => viewer._handleResize(), 0);
  }

  try {
    await viewer.loadProduct(p);
  } catch (e) {
    console.error('Load failed', e);
    showToast('Failed to load 3D model. Run via a local web server.');
  }

  $('room-loader').classList.add('hidden');
}

function backToShop() {
  $('room-view').classList.remove('active');
  $('shop-view').classList.add('active');
}

// ─── Thumbnails (rendered async after page is interactive) ────────────────────
async function renderThumbnails() {
  const renderer = new ThumbnailRenderer(360);
  for (const p of PRODUCTS) {
    try {
      const url = await renderer.render(p);
      if (!url) continue;
      state.thumbs[p.id] = url;
      const cardImg = document.querySelector(`[data-pid="${p.id}"] .card-img`);
      if (cardImg) {
        const ph = cardImg.querySelector('.thumb-placeholder');
        if (ph) {
          const img = document.createElement('img');
          img.src = url;
          img.alt = p.name;
          ph.replaceWith(img);
        }
      }
    } catch (e) {
      console.warn('Thumbnail failed for', p.id, e);
    }
  }
  renderer.dispose();
}

// ─── Wiring ───────────────────────────────────────────────────────────────────
function init() {
  renderCategoryList();
  renderGrid();

  $('search').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderGrid();
  });

  $('price-range').addEventListener('input', (e) => {
    state.maxPrice = parseInt(e.target.value, 10);
    $('price-display').textContent = state.maxPrice.toLocaleString('en-IN');
    renderGrid();
  });

  document.querySelectorAll('input[name="rating"]').forEach((r) => {
    r.addEventListener('change', (e) => {
      state.minRating = parseFloat(e.target.value);
      renderGrid();
    });
  });

  $('sort').addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderGrid();
  });

  $('back-btn').addEventListener('click', backToShop);

  $('cupboard-toggle').addEventListener('click', () => {
    if (viewer && viewer.toggleAnimation()) {
      $('cupboard-toggle').disabled = true;
    }
  });

  $('add-cart-btn').addEventListener('click', () => {
    if (state.current) addToCart(state.current);
  });

  // kick off thumbnail rendering in the background
  renderThumbnails();
}

init();
