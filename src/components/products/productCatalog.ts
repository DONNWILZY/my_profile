//src\productCatalog.ts

import {CURRENCY, type TrackItem} from './shopTypes';

export type ProductKind = 'digital' | 'gadget' | 'solar';

export const kindLabels: Record<ProductKind, string> = {digital: 'Digital products', gadget: 'Gadgets', solar: 'Solar'};
export const kindSingular: Record<ProductKind, string> = {digital: 'Digital product', gadget: 'Gadget', solar: 'Solar'};

export type VariantOption = {label: string; /** Overrides the base price when set. */ price?: number; inStock?: boolean};
export type Variant = {name: string; options: VariantOption[]};

export type Product = {
  slug: string;
  kind: ProductKind;
  title: string;
  brand?: string;
  category: string;
  summary: string;
  description: string[];
  /** Base price. For `quote` products this is the "from" price. */
  price: number;
  compareAtPrice?: number;
  /** `quote` products (e.g. full solar systems) show a quote request instead of add-to-cart. */
  purchase: 'cart' | 'quote';
  /** Image URLs. Without any, a branded cover is drawn. */
  images: string[];
  highlights: string[];
  /** What you get / in the box / included components. */
  included: string[];
  specs: [label: string, value: string][];
  variants?: Variant;
  /** Physical stock. Leave undefined for unlimited. */
  stock?: number;
  sku?: string;
  warranty?: string;
  delivery: string;
  faqs: [question: string, answer: string][];
  /** Digital products. */
  format?: string;
  /** Solar: what the product can run, and whether installation is offered. */
  powers?: string[];
  installation?: boolean;
};

const money = new Intl.NumberFormat('en-NG', {style: 'currency', currency: CURRENCY, maximumFractionDigits: 0});
export const formatPrice = (amount: number) => money.format(amount);

export const productPath = (product: Pick<Product, 'slug'>) => `/shop/${product.slug}`;
export const quotePath = (product: Product) =>
  `/contact?${new URLSearchParams({topic: product.kind === 'solar' ? 'Solar quote' : 'Product enquiry', item: product.title})}`;
export const questionPath = (product: Product) =>
  `/contact?${new URLSearchParams({topic: 'Product question', item: product.title})}`;

export function unitPrice(product: Product, variant?: string) {
  return product.variants?.options.find(option => option.label === variant)?.price ?? product.price;
}

export function toTrackItem(product: Product, variant?: string, quantity = 1): TrackItem {
  return {
    id: product.slug,
    name: product.title,
    category: product.category,
    brand: product.brand,
    variant,
    price: unitPrice(product, variant),
    quantity,
  };
}

/* ------------------------------------------------------------------ */
/* SAMPLE DATA: replace names, prices, stock, specs and images with   */
/* your real products. Image URLs go in `images`.                     */
/* ------------------------------------------------------------------ */

export const products: Product[] = [
  {
    slug: 'web-developer-starter-kit',
    kind: 'digital',
    title: 'Web Developer Starter Kit',
    category: 'Templates & kits',
    summary: 'Responsive templates, UI components and a launch checklist for shipping client sites faster.',
    description: [
      'A practical toolkit for freelancers and small teams who want to move from idea to a live site without starting from a blank page.',
      'Every template is responsive, accessible and easy to customise, with a launch checklist covering performance, SEO and handover.',
    ],
    price: 15000,
    purchase: 'cart',
    images: [],
    highlights: ['Instant download', 'Lifetime access to your copy', 'Works with React and plain HTML'],
    included: ['6 responsive page templates', 'Reusable UI component library', 'Launch and handover checklist', 'Quick-start video guide'],
    specs: [['Format', 'ZIP archive'], ['Stack', 'HTML, React, Tailwind CSS'], ['Delivery', 'Instant download'], ['License', 'Single user, unlimited personal and client projects']],
    format: 'ZIP · HTML / React',
    delivery: 'Your download link appears right after payment and is also sent to your email.',
    faqs: [
      ['Can I use it for client projects?', 'Yes. One license covers unlimited client projects, but you may not resell the kit itself.'],
      ['Will I get updates?', 'Yes. Updated versions are available from the same download link.'],
    ],
  },
  {
    slug: 'cybersecurity-essentials-handbook',
    kind: 'digital',
    title: 'Cybersecurity Essentials Handbook',
    category: 'Guides & ebooks',
    summary: 'A plain-language guide to protecting accounts, devices and small-business data.',
    description: [
      'Clear explanations and checklists you can apply the same day: passwords, multi-factor authentication, phishing, backups and incident response.',
      'Written for non-specialists, with exercises for teams.',
    ],
    price: 8500,
    compareAtPrice: 12000,
    purchase: 'cart',
    images: [],
    highlights: ['Plain language, no jargon', 'Team exercises included', 'Printable checklists'],
    included: ['Handbook (PDF)', 'Printable security checklists', 'Team exercise sheet'],
    specs: [['Format', 'PDF'], ['Pages', '60'], ['Delivery', 'Instant download'], ['License', 'Single user']],
    format: 'PDF · 60 pages',
    delivery: 'Instant download after payment, with a copy sent to your email.',
    faqs: [['Is this suitable for beginners?', 'Yes. It starts with the basics and builds up to practical team routines.']],
  },
  {
    slug: 'anc-wireless-earbuds',
    kind: 'gadget',
    title: 'ANC Wireless Earbuds',
    category: 'Audio',
    summary: 'Active noise cancelling, 30-hour battery life and a pocket-sized charging case.',
    description: [
      'Comfortable all-day earbuds with active noise cancelling, clear call quality and quick pairing.',
      'The charging case adds up to 30 hours of listening on the go.',
    ],
    price: 28500,
    compareAtPrice: 34000,
    purchase: 'cart',
    images: [],
    highlights: ['Active noise cancelling', 'Up to 30 hours with case', 'Bluetooth 5.3'],
    included: ['Earbuds (pair)', 'Charging case', 'USB-C charging cable', '3 sizes of ear tips', 'User guide'],
    specs: [['Connectivity', 'Bluetooth 5.3'], ['Battery', 'Up to 30 hours with case'], ['Charging', 'USB-C'], ['Water resistance', 'IPX4']],
    variants: {name: 'Colour', options: [{label: 'Black'}, {label: 'White'}, {label: 'Blue', inStock: false}]},
    stock: 24,
    sku: 'GD-EB-001',
    warranty: '12 months',
    delivery: 'Ships within 1 to 2 working days. Delivery time and fee are shown at checkout.',
    faqs: [
      ['What does the warranty cover?', 'Manufacturing defects for 12 months from delivery. Keep your order confirmation as proof of purchase.'],
      ['Can I return them?', 'Unused items in original packaging can be returned within 7 days.'],
    ],
  },
  {
    slug: '65w-gan-fast-charger',
    kind: 'gadget',
    title: '65W GaN Fast Charger',
    category: 'Chargers & power',
    summary: 'One compact charger for your laptop, phone and tablet.',
    description: [
      'A small GaN charger that delivers up to 65W, enough for most laptops, with extra ports for your phone and earbuds.',
      'Built-in protection against over-current, over-voltage and overheating.',
    ],
    price: 18000,
    purchase: 'cart',
    images: [],
    highlights: ['65W USB-C Power Delivery', '2 USB-C + 1 USB-A ports', 'Over-heat and surge protection'],
    included: ['65W GaN charger', 'User guide'],
    specs: [['Output', '65W max'], ['Ports', '2× USB-C, 1× USB-A'], ['Plug', 'UK 3-pin'], ['Protection', 'OCP, OVP, OTP']],
    variants: {
      name: 'Bundle',
      options: [{label: 'Charger only'}, {label: 'With 1m USB-C cable', price: 20500}],
    },
    stock: 3,
    sku: 'GD-CH-065',
    warranty: '6 months',
    delivery: 'Ships within 1 to 2 working days. Delivery time and fee are shown at checkout.',
    faqs: [['Will it charge my laptop?', 'Most USB-C laptops that accept up to 65W charge at full speed. Check your laptop’s power rating.']],
  },
  {
    slug: '5kva-home-solar-system',
    kind: 'solar',
    title: '5kVA Home Solar System',
    category: 'Solar systems',
    summary: 'A complete hybrid system sized for a 3 to 4 bedroom home, installed and commissioned.',
    description: [
      'A complete package built around a 5kVA hybrid inverter, lithium storage and high-efficiency panels, sized after a free assessment of your home’s load.',
      'Our team handles design, supply, installation and commissioning, so you get dependable power without managing separate suppliers.',
    ],
    price: 4800000,
    purchase: 'quote',
    images: [],
    highlights: ['Free site assessment', 'Installation and commissioning included', 'Expandable as your needs grow'],
    included: ['5kVA hybrid inverter', '5kWh lithium battery', '8 × 550W mono panels', 'Mounting structure and cabling', 'Breakers and surge protection', 'Installation and commissioning'],
    specs: [['Inverter', '5kVA hybrid'], ['Storage', '5kWh lithium'], ['Panels', '8 × 550W mono'], ['Warranty', 'Per component, see quote']],
    powers: ['Lighting and fans', 'Television, decoder and Wi-Fi', 'Refrigerator and freezer', 'Laptops and phone charging', 'Washing machine and pumping machine (not at the same time)'],
    installation: true,
    warranty: 'Per component, confirmed in your quote',
    delivery: 'Installation is scheduled after your quote is accepted. Typical lead time is confirmed in the quote.',
    faqs: [
      ['Why is this a quote and not a fixed price?', 'The right system depends on your appliances, roof and location. The “from” price is a guide; your quote is final.'],
      ['Do you offer a site visit?', 'Yes. A free assessment is part of every quote request.'],
    ],
  },
  {
    slug: '550w-mono-solar-panel',
    kind: 'solar',
    title: '550W Monocrystalline Solar Panel',
    category: 'Panels',
    summary: 'A high-efficiency panel for home, shop and farm installations.',
    description: [
      'A 550W monocrystalline panel with strong low-light performance and a tough frame for outdoor use.',
      'Suitable for new systems or for expanding an existing array.',
    ],
    price: 145000,
    purchase: 'cart',
    images: [],
    highlights: ['550W rated power', 'Monocrystalline cells', 'Weather-resistant frame'],
    included: ['1 × 550W solar panel', 'Datasheet'],
    specs: [['Rated power', '550W'], ['Cell type', 'Monocrystalline'], ['Dimensions', '2279 × 1134 × 35 mm'], ['Weight', '28 kg']],
    stock: 40,
    sku: 'SP-PN-550',
    warranty: '12-year product warranty',
    installation: true,
    powers: ['Pairs with 24V and 48V inverter setups'],
    delivery: 'Delivery is quoted at checkout based on your location. Installation can be arranged separately.',
    faqs: [['Can you install it for me?', 'Yes. Send a quote request and we will arrange a site assessment.']],
  },
  {
    slug: '5kwh-lithium-battery',
    kind: 'solar',
    title: '5kWh Lithium Battery',
    category: 'Batteries',
    summary: 'Wall-mounted LiFePO4 storage with built-in battery management.',
    description: [
      'A 5kWh LiFePO4 battery with built-in battery management, designed for daily cycling in home solar systems.',
      'Compatible with most 48V hybrid inverters.',
    ],
    price: 1350000,
    purchase: 'cart',
    images: [],
    highlights: ['5kWh usable storage', 'LiFePO4 chemistry', 'Built-in battery management'],
    included: ['5kWh battery module', 'Communication cable', 'Mounting bracket'],
    specs: [['Capacity', '5kWh'], ['Voltage', '48V'], ['Chemistry', 'LiFePO4'], ['Cycle life', '6,000 cycles']],
    stock: 6,
    sku: 'SB-LI-5K',
    warranty: '5 years',
    installation: true,
    delivery: 'Delivery is quoted at checkout based on your location. Installation can be arranged separately.',
    faqs: [['Is it compatible with my inverter?', 'It works with most 48V hybrid inverters. Send us your inverter model and we will confirm.']],
  },
];
