/**
 * Adds more products with real catalogue photos.
 * Run: node addMoreProducts.js
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Product = require('./models/Product');
const Brand = require('./models/Brand');
const Category = require('./models/Category');

const DIR = path.join(__dirname, 'uploads', 'products');
fs.mkdirSync(DIR, { recursive: true });

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const lib = url.startsWith('https') ? https : http;
    lib
      .get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          file.close();
          fs.unlink(dest, () => {});
          return download(res.headers.location, dest).then(resolve).catch(reject);
        }
        if (res.statusCode !== 200) {
          file.close();
          fs.unlink(dest, () => {});
          return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        }
        res.pipe(file);
        file.on('finish', () => file.close(() => resolve(dest)));
      })
      .on('error', (err) => {
        fs.unlink(dest, () => {});
        reject(err);
      });
  });
}

async function ensureBrand(name) {
  let b = await Brand.findOne({ name });
  if (!b) b = await Brand.create({ name, isActive: true });
  return b;
}

async function cat(name) {
  const c = await Category.findOne({ name, parent: null });
  if (!c) throw new Error(`Missing category: ${name}`);
  return c;
}

async function sub(parentName, subName) {
  if (!subName) return null;
  const parent = await cat(parentName);
  return Category.findOne({ name: subName, parent: parent._id });
}

const NEW_PRODUCTS = [
  {
    sku: 'ORT-LAP-MBP14',
    name: 'Apple MacBook Pro 14" Space Grey',
    model: 'MacBook Pro 14',
    brand: 'Apple',
    category: 'PC Components',
    subcategory: null,
    file: 'new-macbook-pro.webp',
    url: 'https://cdn.dummyjson.com/product-images/laptops/apple-macbook-pro-14-inch-space-grey/1.webp',
    regularPrice: 285000,
    salePrice: 275000,
    stock: 6,
    highlights: ['M-series performance', '14-inch Liquid Retina XDR', 'All-day battery'],
    description: 'Apple MacBook Pro 14-inch in Space Grey — pro performance for creative and business work.',
    warranty: '1 Year Warranty',
    featured: true,
    newArrival: true,
  },
  {
    sku: 'ORT-LAP-ASUS-ZB',
    name: 'Asus Zenbook Pro Dual Screen Laptop',
    model: 'Zenbook Pro Duo',
    brand: 'Asus',
    category: 'PC Components',
    subcategory: null,
    file: 'new-asus-zenbook.webp',
    url: 'https://cdn.dummyjson.com/product-images/laptops/asus-zenbook-pro-dual-screen-laptop/1.webp',
    regularPrice: 195000,
    salePrice: null,
    stock: 5,
    highlights: ['Dual-screen productivity', 'Premium aluminum chassis', 'Creator-ready GPU'],
    description: 'Asus Zenbook Pro dual-screen laptop for multitasking and creative workflows.',
    warranty: '2 Years Warranty',
    featured: true,
  },
  {
    sku: 'ORT-LAP-DELL-XPS',
    name: 'Dell XPS 13 9300 Laptop',
    model: 'XPS 13 9300',
    brand: 'Dell',
    category: 'PC Components',
    subcategory: null,
    file: 'new-dell-xps.webp',
    url: 'https://cdn.dummyjson.com/product-images/laptops/new-dell-xps-13-9300-laptop/1.webp',
    regularPrice: 165000,
    salePrice: 158000,
    stock: 8,
    highlights: ['InfinityEdge display', 'Ultraportable design', 'Premium build'],
    description: 'Dell XPS 13 ultraportable laptop for professionals on the move.',
    warranty: '1 Year Warranty',
    offer: true,
  },
  {
    sku: 'ORT-LAP-LEN-YOGA',
    name: 'Lenovo Yoga 920 Convertible Laptop',
    model: 'Yoga 920',
    brand: 'Lenovo',
    category: 'PC Components',
    subcategory: null,
    file: 'new-lenovo-yoga.webp',
    url: 'https://cdn.dummyjson.com/product-images/laptops/lenovo-yoga-920/1.webp',
    regularPrice: 112000,
    salePrice: null,
    stock: 10,
    highlights: ['360° convertible hinge', 'Touch display', 'Premium metal body'],
    description: 'Lenovo Yoga 920 2-in-1 convertible for work, study, and entertainment.',
    warranty: '1 Year Warranty',
    newArrival: true,
  },
  {
    sku: 'ORT-TAB-IPAD-MINI',
    name: 'iPad Mini 2021 Starlight',
    model: 'iPad Mini 6',
    brand: 'Apple',
    category: 'Audio Visual',
    subcategory: 'Interactive Displays',
    file: 'new-ipad-mini.webp',
    url: 'https://cdn.dummyjson.com/product-images/tablets/ipad-mini-2021-starlight/1.webp',
    regularPrice: 72000,
    salePrice: 69500,
    stock: 12,
    highlights: ['A15 Bionic', 'Liquid Retina display', 'USB-C'],
    description: 'Compact iPad Mini in Starlight — powerful tablet for reading, notes, and media.',
    warranty: '1 Year Warranty',
    featured: true,
  },
  {
    sku: 'ORT-TAB-S8',
    name: 'Samsung Galaxy Tab S8 Plus Grey',
    model: 'Galaxy Tab S8+',
    brand: 'Samsung',
    category: 'Audio Visual',
    subcategory: 'Interactive Displays',
    file: 'new-tab-s8.webp',
    url: 'https://cdn.dummyjson.com/product-images/tablets/samsung-galaxy-tab-s8-plus-grey/1.webp',
    regularPrice: 98000,
    salePrice: null,
    stock: 7,
    highlights: ['Large AMOLED display', 'S Pen support', 'DeX productivity'],
    description: 'Samsung Galaxy Tab S8+ Grey — flagship Android tablet for work and entertainment.',
    warranty: '1 Year Warranty',
    newArrival: true,
  },
  {
    sku: 'ORT-PH-IP13',
    name: 'Apple iPhone 13 Pro',
    model: 'iPhone 13 Pro',
    brand: 'Apple',
    category: 'Telecom Equipment',
    subcategory: null,
    file: 'new-iphone13.webp',
    url: 'https://cdn.dummyjson.com/product-images/smartphones/iphone-13-pro/1.webp',
    regularPrice: 145000,
    salePrice: 139000,
    stock: 9,
    highlights: ['Pro camera system', 'Super Retina XDR', 'A15 Bionic'],
    description: 'Apple iPhone 13 Pro with ProMotion display and advanced camera system.',
    warranty: '1 Year Warranty',
    offer: true,
    popular: true,
  },
  {
    sku: 'ORT-PH-IPX',
    name: 'Apple iPhone X',
    model: 'iPhone X',
    brand: 'Apple',
    category: 'Telecom Equipment',
    subcategory: null,
    file: 'new-iphonex.webp',
    url: 'https://cdn.dummyjson.com/product-images/smartphones/iphone-x/1.webp',
    regularPrice: 52000,
    salePrice: 48900,
    stock: 14,
    highlights: ['OLED Super Retina', 'Face ID', 'Dual camera'],
    description: 'Apple iPhone X — premium smartphone experience at a value price.',
    warranty: '1 Year Warranty',
    popular: true,
  },
  {
    sku: 'ORT-ACC-AIRPODS',
    name: 'Apple AirPods (2nd Generation)',
    model: 'AirPods',
    brand: 'Apple',
    category: 'Audio Visual',
    subcategory: 'Webcams',
    file: 'new-airpods.webp',
    url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-airpods/1.webp',
    regularPrice: 18500,
    salePrice: 16900,
    stock: 35,
    highlights: ['Wireless charging case', 'Quick setup with Apple devices', 'Rich bass'],
    description: 'Apple AirPods with charging case for seamless wireless listening.',
    warranty: '1 Year Warranty',
    offer: true,
  },
  {
    sku: 'ORT-ACC-WATCH4',
    name: 'Apple Watch Series 4 Gold',
    model: 'Watch Series 4',
    brand: 'Apple',
    category: 'Telecom Equipment',
    subcategory: null,
    file: 'new-watch4.webp',
    url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-watch-series-4-gold/1.webp',
    regularPrice: 42000,
    salePrice: null,
    stock: 11,
    highlights: ['Larger display', 'Heart rate & ECG', 'Gold aluminum finish'],
    description: 'Apple Watch Series 4 in Gold — fitness, notifications, and style on your wrist.',
    warranty: '1 Year Warranty',
    featured: true,
  },
  {
    sku: 'ORT-ACC-CHARGER',
    name: 'Apple iPhone Charger',
    model: 'USB-C Charger',
    brand: 'Apple',
    category: 'Telecom Equipment',
    subcategory: null,
    file: 'new-iphone-charger.webp',
    url: 'https://cdn.dummyjson.com/product-images/mobile-accessories/apple-iphone-charger/1.webp',
    regularPrice: 2500,
    salePrice: 1990,
    stock: 60,
    highlights: ['Official Apple charger', 'Fast charging compatible', 'Durable build'],
    description: 'Genuine Apple iPhone charger for reliable everyday charging.',
    warranty: '1 Year Warranty',
    popular: true,
  },
  {
    sku: 'ORT-MON-ACER21',
    name: 'Acer SB220Q 21.5" Full HD IPS Monitor',
    model: 'SB220Q bi',
    brand: 'Acer',
    category: 'PC Components',
    subcategory: 'Monitors',
    file: 'new-acer-monitor.png',
    url: 'https://fakestoreapi.com/img/81QpkIctqPL._AC_SX679_t.png',
    regularPrice: 16500,
    salePrice: 14900,
    stock: 20,
    highlights: ['21.5-inch Full HD IPS', 'Ultra-thin design', 'Vibrant colors'],
    description: 'Acer SB220Q Full HD IPS monitor — sharp display for office and home use.',
    warranty: '3 Years Warranty',
    offer: true,
    popular: true,
  },
];

async function run() {
  await connectDB();
  let created = 0;

  for (const p of NEW_PRODUCTS) {
    const existing = await Product.findOne({ sku: p.sku });
    if (existing) {
      console.log('[skip]', p.sku, '(already exists)');
      continue;
    }

    const dest = path.join(DIR, p.file);
    if (!fs.existsSync(dest) || fs.statSync(dest).size < 5000) {
      console.log('[dl]', p.file);
      await download(p.url, dest);
    }

    const brand = await ensureBrand(p.brand);
    const category = await cat(p.category);
    const subcategory = await sub(p.category, p.subcategory);
    const img = `/uploads/products/${p.file}?v=1`;

    await Product.create({
      name: p.name,
      sku: p.sku,
      model: p.model,
      brand: brand._id,
      category: category._id,
      subcategory: subcategory?._id || null,
      thumbnail: img,
      images: [img],
      regularPrice: p.regularPrice,
      salePrice: p.salePrice,
      callForPrice: false,
      stock: p.stock,
      highlights: p.highlights,
      shortDescription: p.highlights[0],
      description: p.description,
      warranty: p.warranty,
      isActive: true,
      isFeatured: !!p.featured,
      isNewArrival: !!p.newArrival,
      isSpecialOffer: !!p.offer,
      isPopular: !!p.popular,
      specifications: [
        { group: 'General', key: 'Model', value: p.model },
        { group: 'General', key: 'Brand', value: p.brand },
      ],
    });

    created += 1;
    console.log('[ok]', p.sku, '->', p.name);
  }

  const total = await Product.countDocuments();
  console.log(`[done] created ${created}; catalogue now has ${total} products`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
