//src\admin\adminData.ts

import {posts as blogPosts} from '../blogData';
import {products as catalog, type ProductKind} from '../components/products/productCatalog';

export const DAY = 86_400_000;

/* ---------- types ---------- */

export type TrafficSource = 'Google' | 'Meta' | 'Direct' | 'WhatsApp' | 'Referral';
export const trafficSources: TrafficSource[] = ['Google', 'Meta', 'Direct', 'WhatsApp', 'Referral'];

export type OrderStatus = 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
export const orderStatuses: OrderStatus[] = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
/** Order statuses that count as revenue. */
export const revenueStatuses: OrderStatus[] = ['paid', 'processing', 'shipped', 'delivered'];

export type OrderLine = {slug: string; title: string; quantity: number; price: number};
export type Order = {
  id: string; customer: string; email: string; phone: string; city: string;
  items: OrderLine[]; shipping: number; status: OrderStatus; source: TrafficSource; createdAt: string;
};

export type ProductStatus = 'published' | 'draft' | 'archived';
export type AdminProduct = {
  slug: string; title: string; kind: ProductKind; category: string; price: number; compareAtPrice?: number;
  /** null = not tracked (digital products and quote-only systems). */
  stock: number | null; purchase: 'cart' | 'quote'; status: ProductStatus; updatedAt: string;
};

export type LeadStatus = 'new' | 'contacted' | 'quoted' | 'won' | 'lost';
export const leadStatuses: LeadStatus[] = ['new', 'contacted', 'quoted', 'won', 'lost'];
export type Lead = {
  id: string; name: string; email: string; phone: string; topic: string; item: string; message: string;
  value: number; status: LeadStatus; source: TrafficSource; createdAt: string;
};

export type BookingStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled';
export const bookingStatuses: BookingStatus[] = ['requested', 'confirmed', 'completed', 'cancelled'];
export type Booking = {id: string; reference: string; name: string; email: string; type: string; date: string; time: string; status: BookingStatus; notes: string};

export type PostStatus = 'published' | 'draft';
export type AdminPost = {slug: string; title: string; category: string; excerpt: string; status: PostStatus; updatedAt: string};

export type AdminSettings = {storeName: string; supportEmail: string; lowStockThreshold: number; orderAlerts: boolean; leadAlerts: boolean};

export type AdminState = {
  version: 1; products: AdminProduct[]; orders: Order[]; leads: Lead[]; bookings: Booking[]; posts: AdminPost[]; settings: AdminSettings;
};

export const orderValue = (order: Pick<Order, 'items' | 'shipping'>) =>
  order.items.reduce((sum, line) => sum + line.price * line.quantity, 0) + order.shipping;

/* ---------- sample data ---------- */

function rng(seed: number) {
  let state = seed;
  return () => (state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

const people = [
  'Chidinma Okafor', 'Ibrahim Musa', 'Amaka Eze', 'Tunde Bakare', 'Fatima Abdullahi', 'Emeka Nwosu',
  'Blessing Udoh', 'Yusuf Danjuma', 'Ngozi Adeyemi', 'Samuel Ojo', 'Zainab Lawal', 'Peter Okon',
];
const cities = ['Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan', 'Enugu', 'Kaduna', 'Benin City'];
const emailOf = (name: string) => `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`;

export function seedState(now = Date.now()): AdminState {
  const rand = rng(20261216);
  const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)];
  const kindOf = (slug: string) => catalog.find(p => p.slug === slug)?.kind;
  const buyable = catalog.filter(p => p.purchase === 'cart');
  const customers = people.map((name, i) => ({name, email: emailOf(name), phone: `+234 800 000 ${1000 + i}`, city: cities[i % cities.length]}));

  const raw = Array.from({length: 38}, () => {
    const customer = pick(customers);
    const wanted = rand() < 0.3 ? 2 : 1;
    const items: OrderLine[] = [];
    while (items.length < wanted) {
      const product = pick(buyable);
      if (items.some(line => line.slug === product.slug)) continue;
      items.push({slug: product.slug, title: product.title, price: product.price, quantity: product.kind === 'digital' ? 1 : 1 + Math.floor(rand() * 2)});
    }
    const physical = items.some(line => kindOf(line.slug) !== 'digital');
    const solar = items.some(line => kindOf(line.slug) === 'solar');
    const age = rand() * 29.5;
    const r = rand();
    let status: OrderStatus;
    if (age > 10) status = r < 0.84 ? 'delivered' : r < 0.92 ? 'cancelled' : 'refunded';
    else if (age > 3) status = r < 0.5 ? 'delivered' : r < 0.8 ? 'shipped' : 'processing';
    else status = r < 0.25 ? 'pending' : r < 0.5 ? 'paid' : r < 0.8 ? 'processing' : 'shipped';
    if (!physical && (status === 'processing' || status === 'shipped')) status = 'delivered';
    const s = rand();
    const source: TrafficSource = s < 0.34 ? 'Google' : s < 0.6 ? 'Meta' : s < 0.78 ? 'Direct' : s < 0.9 ? 'WhatsApp' : 'Referral';
    return {customer, items, shipping: !physical ? 0 : solar ? 15000 : 3500, status, source, createdAt: new Date(now - age * DAY).toISOString()};
  }).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const orders: Order[] = raw.map((o, i) => ({
    id: `ORD-${1001 + i}`, customer: o.customer.name, email: o.customer.email, phone: o.customer.phone, city: o.customer.city,
    items: o.items, shipping: o.shipping, status: o.status, source: o.source, createdAt: o.createdAt,
  })).reverse();

  const leadRows: [string, string, string, string, number, LeadStatus, TrafficSource, number][] = [
    ['Amaka Eze', 'Solar quote', '5kVA Home Solar System', 'We have a 4-bedroom duplex and run two ACs. Can you visit for an assessment?', 4800000, 'new', 'Google', 0.3],
    ['Tunde Bakare', 'Solar quote', '5kVA Home Solar System', 'Looking to replace our generator at the shop. What backup time can we expect?', 5200000, 'new', 'Meta', 1.1],
    ['Fatima Abdullahi', 'Product enquiry', 'ANC Wireless Earbuds', 'Do you have the blue colour back in stock? I would take 5 units.', 142500, 'contacted', 'WhatsApp', 2],
    ['Samuel Ojo', 'Cohort training', 'Dedicated team cohort', 'We are 12 people and want a web development training in February.', 900000, 'quoted', 'Referral', 3.5],
    ['Blessing Udoh', 'Solar quote', '5kVA Home Solar System', 'Please quote for installation in Port Harcourt including the battery.', 5400000, 'quoted', 'Google', 4],
    ['Yusuf Danjuma', 'Project', 'Business website and shop', 'We sell electronics and need an online store with payments.', 1500000, 'contacted', 'Direct', 5],
    ['Ngozi Adeyemi', 'Solar quote', '5kVA Home Solar System', 'Church building, can the system be expanded later?', 6000000, 'won', 'Referral', 8],
    ['Emeka Nwosu', 'Speaking', 'Conference keynote', 'Invitation to speak on digital adoption in Africa.', 0, 'new', 'Direct', 1.8],
    ['Zainab Lawal', 'Product enquiry', '5kWh Lithium Battery', 'Is it compatible with a 48V Growatt inverter?', 1350000, 'contacted', 'WhatsApp', 6],
    ['Peter Okon', 'Solar quote', '5kVA Home Solar System', 'Quote for a small clinic. Needs 24/7 power for the fridge.', 5000000, 'lost', 'Meta', 12],
    ['Chidinma Okafor', 'Cohort training', 'Cybersecurity essentials for teams', 'We would like a two-day workshop for our finance team.', 600000, 'won', 'Google', 14],
    ['Ibrahim Musa', 'Project', 'Mobile app for deliveries', 'We need a driver app and dashboard for a small logistics company.', 2500000, 'quoted', 'Direct', 9],
  ];
  const leads: Lead[] = leadRows.map(([name, topic, item, message, value, status, source, age], i) => ({
    id: `LD-${201 + i}`, name, email: emailOf(name), phone: `+234 800 000 ${2000 + i}`, topic, item, message, value, status, source,
    createdAt: new Date(now - age * DAY).toISOString(),
  })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const bookingRows: [string, string, number, string, BookingStatus, string][] = [
    ['Samuel Ojo', 'Course discussion', -6, '11:00', 'completed', 'Team cohort scope'],
    ['Ngozi Adeyemi', 'Solar site assessment', -3, '14:00', 'completed', 'Church building, two floors'],
    ['Peter Okon', 'Discovery conversation', -1, '10:00', 'cancelled', 'Rescheduling requested'],
    ['Yusuf Danjuma', 'Discovery conversation', 0, '15:00', 'confirmed', 'Online store requirements'],
    ['Amaka Eze', 'Solar site assessment', 1, '10:00', 'confirmed', 'Duplex, two ACs'],
    ['Blessing Udoh', 'Solar site assessment', 2, '13:00', 'requested', 'Confirm access to roof'],
    ['Emeka Nwosu', 'Speaking enquiry', 4, '16:00', 'confirmed', 'Keynote logistics call'],
    ['Zainab Lawal', 'Discovery conversation', 7, '11:30', 'requested', 'Inverter compatibility'],
    ['Ibrahim Musa', 'Discovery conversation', 9, '09:30', 'requested', 'Driver app features'],
  ];
  const bookings: Booking[] = bookingRows.map(([name, type, offset, time, status, notes], i) => ({
    id: `bk-${i + 1}`, reference: `BK-${3001 + i}`, name, email: emailOf(name), type,
    date: new Date(now + offset * DAY).toISOString().slice(0, 10), time, status, notes,
  }));

  const stamp = new Date(now - 2 * DAY).toISOString();
  const products: AdminProduct[] = [
    ...catalog.map(p => ({
      slug: p.slug, title: p.title, kind: p.kind, category: p.category, price: p.price, compareAtPrice: p.compareAtPrice,
      stock: p.kind === 'digital' || p.purchase === 'quote' ? null : p.stock ?? 20, purchase: p.purchase, status: 'published' as const, updatedAt: stamp,
    })),
    {slug: 'smart-led-bulb-pack', title: 'Smart LED Bulb Pack (4)', kind: 'gadget', category: 'Smart home', price: 22000, stock: 0, purchase: 'cart', status: 'draft', updatedAt: stamp},
    {slug: 'solar-charge-controller-60a', title: '60A MPPT Charge Controller', kind: 'solar', category: 'Controllers', price: 96000, stock: 12, purchase: 'cart', status: 'draft', updatedAt: stamp},
  ];

  const posts: AdminPost[] = blogPosts.map((p, i) => ({
    slug: p.slug, title: p.title, category: p.category, excerpt: p.excerpt, status: i < 4 ? 'published' : 'draft',
    updatedAt: new Date(now - (i + 1) * 3 * DAY).toISOString(),
  }));

  return {
    version: 1, products, orders, leads, bookings, posts,
    settings: {storeName: 'My store', supportEmail: 'support@example.com', lowStockThreshold: 5, orderAlerts: true, leadAlerts: true},
  };
}
