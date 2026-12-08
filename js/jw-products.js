/**
 * J&W PRODUCT CATALOG
 * ===================
 * How to replace test images with your own photos later:
 * 1. Put your new photos inside the `images/` folder.
 * 2. Either give them the exact same filenames listed below (e.g. `jw-jacket-1.jpg`),
 *    OR update the `image:` path for each product below.
 * 3. You can also edit `name`, `price`, `subtitle`, `description`, `variants`, and `highlights`.
 */

window.JW_PRODUCTS = [
  {
    id: 'jacket-moto-black',
    category: 'jackets',
    categoryLabel: 'Jacket',
    badge: 'Bestseller',
    name: 'Noir Atelier Moto Jacket',
    subtitle: 'Full-Grain Calfskin · Brushed Hardware',
    price: 420,
    image: 'images/jw-jacket-1.jpg',
    variants: ['S', 'M', 'L', 'XL'],
    variantLabel: 'Select Size',
    description:
      'Cut from supple 1.2mm full-grain calfskin leather with asymmetrical brushed-steel zip hardware, articulated sleeves, and a breathable cupro lining.',
    highlights: [
      '100% Italian full-grain calfskin leather',
      'Heavy-duty YKK Excella brushed metal zippers',
      '2 interior pockets + 3 exterior zip pockets',
      'Complimentary garment bag included',
    ],
  },
  {
    id: 'watch-chrono-steel',
    category: 'watches',
    categoryLabel: 'Watch',
    badge: 'Signature',
    name: 'Chrono-01 Steel Black',
    subtitle: '40mm · Sapphire Crystal · Automatic',
    price: 540,
    image: 'images/jw-watch-1.jpg',
    variants: ['40mm · Steel', '42mm · Steel'],
    variantLabel: 'Select Case Size',
    description:
      'A precision 3-register chronograph housed in 316L brushed stainless steel with a matte obsidian dial, anti-reflective sapphire crystal, and 100m water resistance.',
    highlights: [
      '316L surgical-grade brushed stainless steel',
      'Domed sapphire crystal with AR coating',
      '100m / 10 ATM water resistance',
      '2-year J&W mechanical warranty',
    ],
  },
  {
    id: 'jacket-overcoat-camel',
    category: 'jackets',
    categoryLabel: 'Jacket',
    badge: 'New Arrival',
    name: 'Savile Camel Wool Overcoat',
    subtitle: 'Virgin Wool & Cashmere · Tailored Fit',
    price: 385,
    image: 'images/jw-jacket-2.jpg',
    variants: ['S', 'M', 'L', 'XL'],
    variantLabel: 'Select Size',
    description:
      'Double-faced virgin wool blended with soft cashmere for effortless warmth without bulk. Clean notch lapels and horn buttons pair effortlessly over knitwear or tailoring.',
    highlights: [
      '85% Virgin Wool, 15% Cashmere blend',
      'Natural corozo & horn button closure',
      'Structured shoulder with clean drape',
      'Breathable Bemberg satin half-lining',
    ],
  },
  {
    id: 'watch-dress-rose',
    category: 'watches',
    categoryLabel: 'Watch',
    badge: 'Limited',
    name: 'Aurelia Sunburst Dress Watch',
    subtitle: '38mm · Warm Bronze · Cognac Leather',
    price: 460,
    image: 'images/jw-watch-2.jpg',
    variants: ['Cognac Strap', 'Espresso Strap'],
    variantLabel: 'Select Strap',
    description:
      'Ultra-slim 7.8mm profile with a warm brushed bronze-gold PVD case, radial silver sunburst dial, and vegetable-tanned Italian calfskin strap with quick-release pins.',
    highlights: [
      'Slim 7.8mm dress case profile',
      'Swiss-grade precision movement',
      'Quick-release Italian leather strap',
      'Scratch-resistant sapphire crystal',
    ],
  },
  {
    id: 'jacket-field-olive',
    category: 'jackets',
    categoryLabel: 'Jacket',
    badge: 'All-Weather',
    name: 'Highland Waxed Field Jacket',
    subtitle: 'Water-Resistant Waxed Cotton · 4-Pocket',
    price: 295,
    image: 'images/jw-jacket-3.jpg',
    variants: ['S', 'M', 'L', 'XL'],
    variantLabel: 'Select Size',
    description:
      'Weather-sealed Scottish waxed cotton with a stand-up storm collar, four gusseted utility pockets, and an internal drawcord waist engineered for wind and rain.',
    highlights: [
      '8oz dry-waxed weatherproof cotton',
      'Storm-flap front with concealed zip',
      'Soft brushed cotton flannel lining',
      'Internal security pocket',
    ],
  },
  {
    id: 'watch-field-gmt',
    category: 'watches',
    categoryLabel: 'Watch',
    badge: 'Explorer',
    name: 'Meridian Field GMT',
    subtitle: '40mm · Brushed Titanium · Olive Dial',
    price: 495,
    image: 'images/jw-watch-3.jpg',
    variants: ['Espresso Leather', 'Olive Canvas'],
    variantLabel: 'Select Strap',
    description:
      'Built for travel and daily durability. Grade-2 brushed titanium keeps the watch featherlight on the wrist while Super-LumiNova hands keep time legible after dark.',
    highlights: [
      'Lightweight brushed titanium case',
      'Swiss Super-LumiNova markers',
      'Screw-down crown · 150m water resistance',
      'Independent GMT dual-time hand',
    ],
  },
  {
    id: 'jacket-bomber-espresso',
    category: 'jackets',
    categoryLabel: 'Jacket',
    badge: 'Soft Touch',
    name: 'Verona Espresso Suede Bomber',
    subtitle: 'Velvet Goat Suede · Ribbed Knit Trim',
    price: 360,
    image: 'images/jw-jacket-4.jpg',
    variants: ['S', 'M', 'L', 'XL'],
    variantLabel: 'Select Size',
    description:
      'Velvety split goat suede treated with a subtle water-repellent finish, tailored with tonal wool-blend ribbed cuffs, hem, and collar for clean everyday layering.',
    highlights: [
      'Supple Italian goat suede',
      'Water & stain repellent treatment',
      'Two-way antique brass front zipper',
      'Satin-smooth interior lining',
    ],
  },
  {
    id: 'watch-skeleton-gunmetal',
    category: 'watches',
    categoryLabel: 'Watch',
    badge: 'Mechanical',
    name: 'Eclipse Gunmetal Automatic',
    subtitle: '41mm · Smoked Dial · 48h Power Reserve',
    price: 590,
    image: 'images/jw-watch-4.jpg',
    variants: ['Black Calfskin', 'Gunmetal Link'],
    variantLabel: 'Select Strap',
    description:
      'A dark PVD gunmetal case framing a subtle smoked dial that reveals the beating balance wheel underneath, powered by a self-winding 24-jewel mechanical caliber.',
    highlights: [
      '24-jewel automatic mechanical movement',
      'Exhibition sapphire caseback',
      '48-hour power reserve',
      'Matte gunmetal PVD steel finish',
    ],
  },
];

window.JW_PAIRINGS = [
  {
    id: 'pairing-midnight',
    tag: 'Urban Duo',
    title: 'The Noir Moto & Chrono-01',
    description:
      'Sharp full-grain black calfskin paired with brushed 316L steel for an effortless monochrome silhouette.',
    productIds: ['jacket-moto-black', 'watch-chrono-steel'],
    bundlePrice: 890,
    originalPrice: 960,
  },
  {
    id: 'pairing-heritage',
    tag: 'Warm Tailoring',
    title: 'The Camel Coat & Aurelia Dress',
    description:
      'Cashmere-blend camel tailoring complemented by warm bronze tones and a hand-stitched cognac strap.',
    productIds: ['jacket-overcoat-camel', 'watch-dress-rose'],
    bundlePrice: 785,
    originalPrice: 845,
  },
];
