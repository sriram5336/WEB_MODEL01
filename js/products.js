// Product catalog. Add/remove items here — the shop UI re-renders automatically.
// Each product either has a `glb` file path OR a `builder` key that maps to
// a procedural Three.js mesh in builders.js.

export const CATEGORIES = [
  { id: 'all',     name: 'All Furniture' },
  { id: 'living',  name: 'Living Room'   },
  { id: 'bedroom', name: 'Bedroom'       },
  { id: 'dining',  name: 'Dining'        },
  { id: 'storage', name: 'Storage'       },
];

export const PRODUCTS = [
  {
    id: 'cupboard-1',
    name: 'Aurora 2-Door Wooden Cupboard',
    brand: 'Kasta Living',
    category: 'storage',
    price: 24999, oldPrice: 39999,
    rating: 4.4, ratingCount: 1283,
    badge: 'Bestseller',
    color: '#3b2a1a',
    glb: 'cupboard.glb',
    description: 'Two-door storage cupboard with stainless handles. Animated doors — open inside the 3D view.',
    dims: { w: 1.0, h: 2.05, d: 0.55 },
  },
  {
    id: 'sofa-1',
    name: 'Marlowe 3-Seater Lounge Sofa',
    brand: 'Urbane',
    category: 'living',
    price: 32499, oldPrice: 49999,
    rating: 4.3, ratingCount: 562,
    color: '#7d8590',
    builder: 'sofa',
    description: 'Plush 3-seater sofa with deep seat cushions and matching armrests.',
    dims: { w: 2.4, h: 0.95, d: 0.95 },
  },
  {
    id: 'bed-1',
    name: 'Nordic Queen Bed with Headboard',
    brand: 'Pinewood Co.',
    category: 'bedroom',
    price: 28999, oldPrice: 41999,
    rating: 4.5, ratingCount: 921,
    badge: 'New',
    color: '#c9a87a',
    builder: 'bed',
    description: 'Queen-size bed with solid wood headboard. Mattress and pillows included in display.',
    dims: { w: 2.05, h: 1.15, d: 1.6 },
  },
  {
    id: 'dining-1',
    name: 'Tuscany 6-Seater Dining Set',
    brand: 'Hearth',
    category: 'dining',
    price: 32499, oldPrice: 47999,
    rating: 4.2, ratingCount: 312,
    badge: 'Combo',
    color: '#7a4f30',
    builder: 'diningSet',
    description: 'Solid wood 6-seater dining table with six matching chairs.',
    dims: { w: 2.6, h: 0.95, d: 1.4 },
  },
  {
    id: 'shelf-1',
    name: 'Library 5-Tier Bookshelf',
    brand: 'Kasta Living',
    category: 'storage',
    price: 11999, oldPrice: 17999,
    rating: 4.3, ratingCount: 678,
    color: '#8b6240',
    builder: 'shelf',
    description: 'Five-tier open bookshelf with sturdy frame. Books for display only.',
    dims: { w: 1.0, h: 1.85, d: 0.32 },
  },
  {
    id: 'coffee-1',
    name: 'Mesa Round Coffee Table',
    brand: 'Hearth',
    category: 'living',
    price: 6299, oldPrice: 9499,
    rating: 4.0, ratingCount: 158,
    color: '#2a2f3a',
    builder: 'coffee',
    description: 'Modern round coffee table with metal frame and walnut top.',
    dims: { w: 0.9, h: 0.45, d: 0.9 },
  },
];

export function getProduct(id) {
  return PRODUCTS.find(p => p.id === id);
}

export function formatPrice(n) {
  return '\u20B9' + n.toLocaleString('en-IN');
}
