require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const Brand = require('./models/Brand');
const Product = require('./models/Product');
const DeliveryArea = require('./models/DeliveryArea');
const Coupon = require('./models/Coupon');
const Banner = require('./models/Banner');
const WebsiteSettings = require('./models/WebsiteSettings');

/* Catalogue exactly matches the SRS categories/subcategories */
const CATEGORIES = [
  {
    name: 'PC Components',
    icon: 'cpu',
    subs: [
      'Motherboards', 'Monitors', 'PC Cases', 'Power Supplies',
      'Keyboards and Mice', 'RAM and SSDs', 'Pen Drives and Memory Cards', 'Document Scanners',
    ],
  },
  { name: 'UPS', icon: 'battery', subs: ['Online UPS', 'Offline UPS'] },
  { name: 'IPS', icon: 'zap', subs: ['Square-wave Home UPS', 'Sine-wave Home UPS'] },
  { name: 'Batteries', icon: 'battery-charging', subs: ['VRLA Batteries', 'Lithium Batteries'] },
  {
    name: 'Renewable Energy',
    icon: 'sun',
    subs: ['Solar Panels', 'Solar Inverters', 'Hybrid Inverters', 'On-grid Inverters', 'Energy Storage Systems'],
  },
  { name: 'Audio Visual', icon: 'monitor', subs: ['Projectors', 'Projection Screens', 'Interactive Displays', 'Webcams'] },
  { name: 'Telecom Equipment', icon: 'phone', subs: [] },
  { name: 'Office Equipment', icon: 'printer', subs: [] },
];

const BRANDS = [
  'Orient', 'Orient Power', 'Asus', 'MSI', 'Gigabyte', 'ASRock', 'Intel', 'AMD',
  'Kingston', 'Corsair', 'Seagate', 'WD', 'Samsung', 'LG', 'Dell', 'HP',
  'Epson', 'BenQ', 'Logitech', 'Longevity', 'Rimo',
];

const PLACEHOLDER = (label, bg = '0c1219', fg = '22d3b5') =>
  `https://placehold.co/800x600/${bg}/${fg}?text=${encodeURIComponent(label)}`;

const PRODUCT_IMAGES = {
  'ORT-MB-B760M': 'motherboard.jpg',
  'ORT-MON-24IPS': 'monitor.jpg',
  'ORT-SSD-NV21TB': 'ssd.jpg',
  'ORT-RAM-CVL16': 'ram.svg',
  'ORT-KM-MK270': 'keyboard.jpg',
  'ORT-CASE-SLM1': 'case.jpg',
  'ORT-PSU-750B': 'real-sp-ssd.png',
  'ORT-UPS-3KVA-ON': 'real-wd-4tb.png',
  'ORT-UPS-1200': 'real-wd-2tb.png',
  'ORT-IPS-800S': 'real-homepod.webp',
  'ORT-BAT-VRLA100': 'real-magsafe.webp',
  'ORT-SOL-400M': 'solar.jpg',
  'ORT-INV-10KW': 'inverter.svg',
  'ORT-PRJ-MW550': 'real-samsung-mon.png',
  'ORT-WC-C270': 'webcam.svg',
  'ORT-PRT-M15W': 'printer.jpg',
  'ORT-IPP-820': 'real-echo.webp',
};

function productImagePath(sku) {
  const file = PRODUCT_IMAGES[sku];
  return file ? `/uploads/products/${file}` : null;
}

function makeProduct({ name, sku, model, category, subcategory, brand, regularPrice, salePrice, stock, callForPrice, highlights, description, specifications, warranty, featured, newArrival, offer, popular }) {
  const img = productImagePath(sku) || PLACEHOLDER(name);
  return {
    name,
    sku,
    model,
    category,
    subcategory,
    brand,
    regularPrice: regularPrice || 0,
    salePrice: salePrice || null,
    callForPrice: !!callForPrice,
    stock: stock ?? 25,
    warranty: warranty || '1 Year Warranty',
    shortDescription: highlights?.[0] || description?.slice(0, 140),
    description,
    highlights: highlights || [],
    specifications: specifications || [],
    thumbnail: img,
    images: [img],
    isActive: true,
    isFeatured: !!featured,
    isNewArrival: !!newArrival,
    isSpecialOffer: !!offer,
    isPopular: !!popular,
  };
}

async function run() {
  await connectDB();
  const email = (process.env.ADMIN_EMAIL || 'admin@orientcomputer.local').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';

  console.log('[seed] wiping existing collections...');
  await Promise.all([
    User.deleteMany({
      email: { $in: [email, 'customer@orientcomputer.local'] },
    }),
    Category.deleteMany({}),
    Brand.deleteMany({}),
    Product.deleteMany({}),
    DeliveryArea.deleteMany({}),
    Coupon.deleteMany({}),
    Banner.deleteMany({}),
    WebsiteSettings.deleteMany({}),
  ]);

  console.log('[seed] creating admin user...');
  const admin = await User.create({
    name: 'Orient Admin',
    email,
    password,
    phone: '+8801700000000',
    role: 'admin',
  });

  console.log('[seed] creating demo customer...');
  await User.create({
    name: 'Demo Customer',
    email: 'customer@orientcomputer.local',
    password: 'Customer@12345',
    phone: '+8801711111111',
    role: 'customer',
  });

  console.log('[seed] creating categories & subcategories...');
  const catMap = {};
  for (const c of CATEGORIES) {
    const parent = await Category.create({ name: c.name, icon: c.icon, isFeatured: true, isActive: true });
    catMap[c.name] = parent;
    for (const s of c.subs) {
      const sub = await Category.create({ name: s, parent: parent._id, isActive: true });
      catMap[`${c.name}/${s}`] = sub;
    }
  }

  console.log('[seed] creating brands...');
  const brandMap = {};
  for (const b of BRANDS) {
    const brand = await Brand.create({ name: b });
    brandMap[b] = brand;
  }

  console.log('[seed] creating delivery areas...');
  await DeliveryArea.insertMany([
    { name: 'Dhanmondi', region: 'inside_dhaka', charge: 70, estimatedDays: '1-2 business days' },
    { name: 'Gulshan', region: 'inside_dhaka', charge: 70, estimatedDays: '1-2 business days' },
    { name: 'Mirpur', region: 'inside_dhaka', charge: 80, estimatedDays: '1-2 business days' },
    { name: 'Uttara', region: 'inside_dhaka', charge: 90, estimatedDays: '1-2 business days' },
    { name: 'Motijheel', region: 'inside_dhaka', charge: 70, estimatedDays: '1-2 business days' },
    { name: 'Chittagong', region: 'outside_dhaka', charge: 150, estimatedDays: '3-4 business days' },
    { name: 'Sylhet', region: 'outside_dhaka', charge: 150, estimatedDays: '3-4 business days' },
    { name: 'Rajshahi', region: 'outside_dhaka', charge: 170, estimatedDays: '3-5 business days' },
    { name: 'Khulna', region: 'outside_dhaka', charge: 170, estimatedDays: '3-5 business days' },
    { name: 'Barisal', region: 'outside_dhaka', charge: 180, estimatedDays: '4-5 business days' },
    { name: 'Rangpur', region: 'outside_dhaka', charge: 190, estimatedDays: '4-6 business days' },
    { name: 'Mymensingh', region: 'outside_dhaka', charge: 150, estimatedDays: '3-4 business days' },
    { name: 'Orient Computer Head Office (Pickup)', region: 'pickup', charge: 0, estimatedDays: 'Same day' },
  ]);

  console.log('[seed] creating banners...');
  await Banner.insertMany([
    {
      title: 'Reliable Power. Uninterrupted Business.',
      subtitle: 'Explore Orient UPS, IPS and Solar Solutions built for Bangladesh.',
      image: 'https://images.unsplash.com/photo-1558494949-ef526b0042a4?auto=format&fit=crop&w=1600&q=80',
      link: '/products?category=' + catMap['UPS']._id,
      position: 'hero',
      sortOrder: 1,
    },
    {
      title: 'New Arrivals — PC Components',
      subtitle: 'Motherboards, monitors, SSDs & more, in stock now.',
      image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&q=80',
      link: '/products?category=' + catMap['PC Components']._id,
      position: 'hero',
      sortOrder: 2,
    },
    {
      title: 'Solar Solutions for Homes and Offices',
      subtitle: 'Panels, inverters and energy storage systems.',
      image: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1600&q=80',
      link: '/products?category=' + catMap['Renewable Energy']._id,
      position: 'hero',
      sortOrder: 3,
    },
  ]);

  console.log('[seed] creating coupon...');
  const now = new Date();
  const oneYear = new Date(now.getTime() + 365 * 24 * 3600 * 1000);
  await Coupon.create({
    code: 'ORIENT100',
    description: '৳100 off orders over ৳2,000',
    discountType: 'fixed',
    discountValue: 100,
    minimumPurchase: 2000,
    usageLimit: 500,
    validFrom: new Date(now.getTime() - 24 * 3600 * 1000),
    validUntil: oneYear,
    isActive: true,
  });
  await Coupon.create({
    code: 'WELCOME5',
    description: '5% off, minimum ৳3,000',
    discountType: 'percent',
    discountValue: 5,
    minimumPurchase: 3000,
    maxDiscount: 500,
    usageLimit: 1000,
    validFrom: new Date(now.getTime() - 24 * 3600 * 1000),
    validUntil: oneYear,
    isActive: true,
  });

  console.log('[seed] creating website settings...');
  await WebsiteSettings.create({
    siteName: 'Orient Computer',
    tagline: 'Reliable Computing, Powered for Bangladesh',
    supportEmail: 'support@orientcomputer.local',
    supportPhone: '+880 1700-000000',
    address: 'Head Office, Motijheel, Dhaka, Bangladesh',
    social: {
      facebook: 'https://facebook.com/orientcomputer',
      instagram: '',
      youtube: '',
      linkedin: '',
    },
    bkashNumber: '01700-000000',
    nagadNumber: '01700-000000',
    freeDeliveryOver: 15000,
  });

  console.log('[seed] creating products...');
  const products = [
    // PC Components / Motherboards
    makeProduct({
      name: 'Asus PRIME B760M-A WIFI D4 Motherboard',
      sku: 'ORT-MB-B760M',
      model: 'PRIME B760M-A WIFI D4',
      category: catMap['PC Components']._id,
      subcategory: catMap['PC Components/Motherboards']._id,
      brand: brandMap['Asus']._id,
      regularPrice: 18500, salePrice: 17500, stock: 22,
      highlights: ['LGA 1700 socket for Intel 12/13/14th gen', 'DDR4 dual-channel up to 5333 MHz (OC)', 'PCIe 4.0 M.2, Wi-Fi 6, DisplayPort + HDMI'],
      description: 'A reliable business-ready micro-ATX motherboard with modern connectivity and enterprise-grade stability.',
      specifications: [
        { group: 'CPU', key: 'Socket', value: 'LGA 1700' },
        { group: 'Memory', key: 'RAM Type', value: 'DDR4' },
        { group: 'Memory', key: 'Max Memory', value: '128GB' },
        { group: 'Expansion', key: 'PCIe', value: 'PCIe 4.0 x16' },
        { group: 'Network', key: 'Wi-Fi', value: 'Wi-Fi 6' },
      ],
      featured: true, newArrival: true, warranty: '3 Years',
    }),
    // Monitors
    makeProduct({
      name: 'Orient 24" IPS Full HD Monitor',
      sku: 'ORT-MON-24IPS', model: 'OR-M24F',
      category: catMap['PC Components']._id, subcategory: catMap['PC Components/Monitors']._id,
      brand: brandMap['Orient']._id,
      regularPrice: 17500, salePrice: 15900, stock: 40,
      highlights: ['24-inch 1080p IPS', '75Hz refresh rate', 'HDMI + VGA input', 'VESA mount 100x100'],
      description: 'Sharp, color-accurate 24-inch IPS monitor ideal for office and productivity work.',
      specifications: [
        { key: 'Size', value: '24-inch' },
        { key: 'Resolution', value: '1920x1080' },
        { key: 'Refresh Rate', value: '75Hz' },
        { key: 'Panel', value: 'IPS' },
      ],
      featured: true, popular: true, warranty: '2 Years',
    }),
    // SSD
    makeProduct({
      name: 'Kingston NV2 1TB NVMe PCIe 4.0 SSD',
      sku: 'ORT-SSD-NV21TB', model: 'SNV2S/1000G',
      category: catMap['PC Components']._id, subcategory: catMap['PC Components/RAM and SSDs']._id,
      brand: brandMap['Kingston']._id,
      regularPrice: 8500, salePrice: 7999, stock: 60,
      highlights: ['PCIe Gen 4.0 x4 NVMe', 'Up to 3,500MB/s read', 'M.2 2280 form factor'],
      description: 'Fast, reliable NVMe SSD for gaming, content creation and everyday computing.',
      specifications: [
        { key: 'Capacity', value: '1TB' },
        { key: 'Interface', value: 'PCIe 4.0 x4 NVMe' },
        { key: 'Form Factor', value: 'M.2 2280' },
      ],
      newArrival: true, popular: true,
    }),
    // RAM
    makeProduct({
      name: 'Corsair Vengeance LPX 16GB DDR4-3200',
      sku: 'ORT-RAM-CVL16', model: 'CMK16GX4M2B3200C16',
      category: catMap['PC Components']._id, subcategory: catMap['PC Components/RAM and SSDs']._id,
      brand: brandMap['Corsair']._id,
      regularPrice: 5900, stock: 45,
      highlights: ['16GB (2x8GB) DDR4 3200MHz', 'Aluminum heat spreader', 'Intel XMP 2.0'],
      description: 'Reliable low-profile DDR4 memory kit engineered for stable overclocked performance.',
      specifications: [
        { key: 'Capacity', value: '16GB (2x8GB)' },
        { key: 'Speed', value: '3200 MHz' },
        { key: 'Type', value: 'DDR4' },
      ],
      popular: true,
    }),
    // Keyboards/Mice
    makeProduct({
      name: 'Logitech MK270 Wireless Keyboard & Mouse Combo',
      sku: 'ORT-KM-MK270', model: 'MK270',
      category: catMap['PC Components']._id, subcategory: catMap['PC Components/Keyboards and Mice']._id,
      brand: brandMap['Logitech']._id,
      regularPrice: 2400, stock: 80,
      highlights: ['Reliable wireless connection', 'Long battery life', 'Compact layout'],
      description: 'A dependable wireless keyboard & mouse combo for home and office use.',
      specifications: [{ key: 'Connectivity', value: '2.4GHz USB Receiver' }, { key: 'Battery', value: 'AA (included)' }],
      featured: true,
    }),
    // Case
    makeProduct({
      name: 'Orient Slim ATX Mid-Tower Case',
      sku: 'ORT-CASE-SLM1', model: 'OR-CASE-Slim',
      category: catMap['PC Components']._id, subcategory: catMap['PC Components/PC Cases']._id,
      brand: brandMap['Orient']._id,
      regularPrice: 3800, salePrice: 3450, stock: 35,
      highlights: ['ATX / mATX / ITX support', 'Tempered glass side panel', 'Front USB 3.0'],
      description: 'Sleek mid-tower chassis with strong airflow and modern I/O.',
      specifications: [{ key: 'Form Factor', value: 'ATX Mid-Tower' }, { key: 'Side Panel', value: 'Tempered Glass' }],
    }),
    // PSU
    makeProduct({
      name: 'Orient 750W 80+ Bronze Modular PSU',
      sku: 'ORT-PSU-750B', model: 'OR-750B',
      category: catMap['PC Components']._id, subcategory: catMap['PC Components/Power Supplies']._id,
      brand: brandMap['Orient Power']._id,
      regularPrice: 8500, stock: 20,
      highlights: ['750W continuous power', '80+ Bronze efficiency', 'Semi-modular cables'],
      description: 'Efficient and quiet power supply for demanding builds.',
      specifications: [{ key: 'Wattage', value: '750W' }, { key: 'Efficiency', value: '80+ Bronze' }],
      offer: true, warranty: '3 Years',
    }),
    // UPS - Online
    makeProduct({
      name: 'Orient Online UPS 3KVA Long Backup',
      sku: 'ORT-UPS-3KVA-ON', model: 'OR-ON-3KVA',
      category: catMap['UPS']._id, subcategory: catMap['UPS/Online UPS']._id,
      brand: brandMap['Orient Power']._id,
      regularPrice: 62000, stock: 8,
      highlights: ['True online double conversion', 'External battery bank compatible', 'LCD status display'],
      description: 'Business-grade online UPS ideal for servers, medical and networking equipment.',
      specifications: [{ key: 'Capacity', value: '3000 VA / 2700 W' }, { key: 'Topology', value: 'Online Double Conversion' }],
      featured: true, warranty: '2 Years',
    }),
    // UPS - Offline
    makeProduct({
      name: 'Orient Offline UPS 1200VA',
      sku: 'ORT-UPS-1200', model: 'OR-OFF-1200',
      category: catMap['UPS']._id, subcategory: catMap['UPS/Offline UPS']._id,
      brand: brandMap['Orient Power']._id,
      regularPrice: 6500, salePrice: 5900, stock: 30,
      highlights: ['1200VA / 720W', 'AVR built-in', 'Short-circuit & overload protection'],
      description: 'Affordable line-interactive UPS for home PCs and small offices.',
      specifications: [{ key: 'Capacity', value: '1200 VA / 720 W' }, { key: 'Topology', value: 'Line Interactive' }],
      popular: true,
    }),
    // IPS
    makeProduct({
      name: 'Orient Sine-wave Home IPS 800VA',
      sku: 'ORT-IPS-800S', model: 'OR-IPS-800S',
      category: catMap['IPS']._id, subcategory: catMap['IPS/Sine-wave Home UPS']._id,
      brand: brandMap['Orient Power']._id,
      regularPrice: 25500, stock: 12,
      highlights: ['Pure sine-wave output', 'Solar compatible', 'Fast intelligent charging'],
      description: 'Whole-home sine-wave IPS for continuous power during load shedding.',
      specifications: [{ key: 'Capacity', value: '800VA' }, { key: 'Wave Form', value: 'Pure Sine Wave' }],
      featured: true, warranty: '2 Years',
    }),
    // Battery
    makeProduct({
      name: 'Longevity VRLA Battery 12V 100Ah',
      sku: 'ORT-BAT-VRLA100', model: 'LG-VRLA-100',
      category: catMap['Batteries']._id, subcategory: catMap['Batteries/VRLA Batteries']._id,
      brand: brandMap['Longevity']._id,
      regularPrice: 15500, stock: 15,
      highlights: ['Sealed maintenance-free', '3-5 year design life', 'Deep discharge tolerance'],
      description: 'High-capacity VRLA battery suitable for UPS/IPS and solar applications.',
      specifications: [{ key: 'Voltage', value: '12V' }, { key: 'Capacity', value: '100Ah' }],
    }),
    // Renewable
    makeProduct({
      name: 'Rimo Mono Solar Panel 400W',
      sku: 'ORT-SOL-400M', model: 'RIMO-400M',
      category: catMap['Renewable Energy']._id, subcategory: catMap['Renewable Energy/Solar Panels']._id,
      brand: brandMap['Rimo']._id,
      regularPrice: 12500, stock: 25,
      highlights: ['Monocrystalline PERC cells', '400W peak', 'Aluminium frame, 25-yr power guarantee'],
      description: 'High-efficiency mono solar panel for rooftop and off-grid installations.',
      specifications: [{ key: 'Wattage', value: '400W' }, { key: 'Cell Type', value: 'Monocrystalline PERC' }],
      newArrival: true, warranty: '25 Years (Power)',
    }),
    // Solar Inverter (Call for Price)
    makeProduct({
      name: 'Orient Hybrid Solar Inverter 10KW (Enterprise)',
      sku: 'ORT-INV-10KW', model: 'OR-HYB-10K',
      category: catMap['Renewable Energy']._id, subcategory: catMap['Renewable Energy/Hybrid Inverters']._id,
      brand: brandMap['Orient Power']._id,
      regularPrice: 0, salePrice: null, callForPrice: true, stock: 5,
      highlights: ['10kW hybrid solar inverter', 'Grid + battery + solar', 'MODBUS / Wi-Fi monitoring'],
      description: 'Enterprise-grade hybrid inverter for commercial rooftop solar systems. Contact sales for pricing and installation.',
      specifications: [{ key: 'Capacity', value: '10 kW' }, { key: 'Type', value: 'Hybrid' }],
      featured: true, warranty: '5 Years',
    }),
    // Projector
    makeProduct({
      name: 'BenQ MW550 WXGA 3600 Lumens Projector',
      sku: 'ORT-PRJ-MW550', model: 'MW550',
      category: catMap['Audio Visual']._id, subcategory: catMap['Audio Visual/Projectors']._id,
      brand: brandMap['BenQ']._id,
      regularPrice: 62500, salePrice: 59900, stock: 6,
      highlights: ['3600 ANSI lumens', 'WXGA (1280x800)', 'HDMI, VGA, USB'],
      description: 'Bright and reliable business projector for meeting rooms and classrooms.',
      specifications: [{ key: 'Brightness', value: '3600 lm' }, { key: 'Resolution', value: 'WXGA' }],
      offer: true,
    }),
    // Webcam
    makeProduct({
      name: 'Logitech C270 HD Webcam',
      sku: 'ORT-WC-C270', model: 'C270',
      category: catMap['Audio Visual']._id, subcategory: catMap['Audio Visual/Webcams']._id,
      brand: brandMap['Logitech']._id,
      regularPrice: 3200, stock: 40,
      highlights: ['720p HD video', 'Built-in mic with noise reduction', 'Universal clip'],
      description: 'Simple, reliable webcam for calls, teaching, and remote work.',
      specifications: [{ key: 'Resolution', value: '720p HD' }, { key: 'Interface', value: 'USB' }],
    }),
    // Office Equipment
    makeProduct({
      name: 'HP LaserJet Pro M15w Wireless Printer',
      sku: 'ORT-PRT-M15W', model: 'M15w',
      category: catMap['Office Equipment']._id, subcategory: null,
      brand: brandMap['HP']._id,
      regularPrice: 18900, stock: 10,
      highlights: ['19 ppm print speed', 'Wireless direct print', 'Compact design'],
      description: 'Compact wireless mono laser printer perfect for small offices.',
      specifications: [{ key: 'Print Speed', value: '19 ppm' }, { key: 'Connectivity', value: 'Wi-Fi / USB' }],
      featured: true,
    }),
    // Telecom
    makeProduct({
      name: 'Orient IP Phone OT-820',
      sku: 'ORT-IPP-820', model: 'OT-820',
      category: catMap['Telecom Equipment']._id, subcategory: null,
      brand: brandMap['Orient']._id,
      regularPrice: 8900, stock: 14,
      highlights: ['SIP-compliant', 'HD voice', 'PoE support'],
      description: 'Enterprise IP phone for reliable office communication.',
      specifications: [{ key: 'Protocol', value: 'SIP' }, { key: 'PoE', value: 'Yes' }],
    }),
  ];

  await Product.insertMany(products);

  console.log(`[seed] complete!
  Admin      : ${email} / ${password}
  Customer   : customer@orientcomputer.local / Customer@12345
  Products   : ${products.length}
  Categories : ${await Category.countDocuments()}
  Brands     : ${await Brand.countDocuments()}
  `);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
