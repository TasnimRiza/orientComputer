/**
 * Replace SVG placeholder products with real-photo catalogue items.
 * Run: node replaceWithRealPhotos.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Product = require('./models/Product');
const Brand = require('./models/Brand');
const Category = require('./models/Category');

async function ensureBrand(name) {
  let b = await Brand.findOne({ name });
  if (!b) b = await Brand.create({ name, isActive: true });
  return b;
}

async function cat(name) {
  const c = await Category.findOne({ name, parent: null });
  if (!c) throw new Error(`Category not found: ${name}`);
  return c;
}

async function sub(parentName, subName) {
  const parent = await cat(parentName);
  const s = await Category.findOne({ name: subName, parent: parent._id });
  return s || null;
}

const updates = [
  {
    sku: 'ORT-UPS-1200',
    name: 'WD 2TB Elements Portable Hard Drive',
    model: 'WDBU6Y0020BBK',
    brand: 'WD',
    category: 'PC Components',
    subcategory: 'Pen Drives and Memory Cards',
    image: '/uploads/products/real-wd-2tb.png',
    regularPrice: 8500,
    salePrice: 7900,
    stock: 30,
    highlights: ['2TB portable storage', 'USB 3.0', 'Plug and play'],
    description: 'Reliable WD Elements portable hard drive for backups and file transfer.',
    warranty: '2 Years Warranty',
    isSpecialOffer: true,
    isPopular: true,
  },
  {
    sku: 'ORT-UPS-3KVA-ON',
    name: 'WD 4TB Gaming Drive for PlayStation',
    model: 'WDBAZG0040BBK',
    brand: 'WD',
    category: 'PC Components',
    subcategory: 'Pen Drives and Memory Cards',
    image: '/uploads/products/real-wd-4tb.png',
    regularPrice: 14500,
    salePrice: null,
    stock: 12,
    highlights: ['4TB capacity', 'Works with PlayStation 4', 'USB powered'],
    description: 'High-capacity WD gaming drive for console and PC storage expansion.',
    warranty: '2 Years Warranty',
    isFeatured: true,
  },
  {
    sku: 'ORT-IPP-820',
    name: 'Amazon Echo Plus Smart Speaker',
    model: 'Echo Plus',
    brand: 'Amazon',
    category: 'Audio Visual',
    subcategory: 'Webcams',
    image: '/uploads/products/real-echo.webp',
    regularPrice: 12900,
    salePrice: null,
    stock: 18,
    highlights: ['Alexa built-in', 'Premium sound', 'Smart home hub'],
    description: 'Amazon Echo Plus smart speaker with rich audio and smart-home control.',
    warranty: '1 Year Warranty',
  },
  {
    sku: 'ORT-PRJ-MW550',
    name: 'Samsung 49" CHG90 QLED Curved Gaming Monitor',
    model: 'LC49HG90DMNXZA',
    brand: 'Samsung',
    category: 'PC Components',
    subcategory: 'Monitors',
    image: '/uploads/products/real-samsung-mon.png',
    regularPrice: 125000,
    salePrice: 118000,
    stock: 4,
    highlights: ['49-inch super ultrawide', '144Hz QLED', 'Curved immersive display'],
    description: 'Samsung CHG90 curved QLED gaming monitor for immersive productivity and play.',
    warranty: '3 Years Warranty',
    isSpecialOffer: true,
  },
  {
    sku: 'ORT-BAT-VRLA100',
    name: 'Apple MagSafe Battery Pack',
    model: 'MagSafe Battery Pack',
    brand: 'Apple',
    category: 'Batteries',
    subcategory: 'Lithium Batteries',
    image: '/uploads/products/real-magsafe.webp',
    regularPrice: 11500,
    salePrice: null,
    stock: 25,
    highlights: ['MagSafe snap-on charge', 'Wireless portable power', 'Compact design'],
    description: 'Official Apple MagSafe Battery Pack for on-the-go iPhone charging.',
    warranty: '1 Year Warranty',
  },
  {
    sku: 'ORT-IPS-800S',
    name: 'Apple HomePod Mini Cosmic Grey',
    model: 'HomePod Mini',
    brand: 'Apple',
    category: 'Audio Visual',
    subcategory: 'Webcams',
    image: '/uploads/products/real-homepod.webp',
    regularPrice: 14900,
    salePrice: null,
    stock: 15,
    highlights: ['360° audio', 'Siri built-in', 'Smart home hub'],
    description: 'Apple HomePod Mini in Cosmic Grey — compact smart speaker with rich sound.',
    warranty: '1 Year Warranty',
    isFeatured: true,
  },
  {
    sku: 'ORT-PSU-750B',
    name: 'Silicon Power 256GB SSD 3D NAND',
    model: 'A55 256GB',
    brand: 'Silicon Power',
    category: 'PC Components',
    subcategory: 'RAM and SSDs',
    image: '/uploads/products/real-sp-ssd.png',
    regularPrice: 3200,
    salePrice: 2890,
    stock: 40,
    highlights: ['256GB SATA III', '3D NAND', 'SLC cache boost'],
    description: 'Silicon Power A55 256GB SSD for faster boot and application load times.',
    warranty: '3 Years Warranty',
    isSpecialOffer: true,
  },
];

async function run() {
  await connectDB();

  for (const u of updates) {
    const brand = await ensureBrand(u.brand);
    const category = await cat(u.category);
    const subcategory = u.subcategory ? await sub(u.category, u.subcategory) : null;

    const product = await Product.findOne({ sku: u.sku });
    if (!product) {
      console.log('[miss]', u.sku);
      continue;
    }

    product.name = u.name;
    product.model = u.model;
    product.brand = brand._id;
    product.category = category._id;
    product.subcategory = subcategory?._id || null;
    product.thumbnail = u.image + '?v=5';
    product.images = [u.image + '?v=5'];
    product.regularPrice = u.regularPrice;
    product.salePrice = u.salePrice;
    product.callForPrice = false;
    product.stock = u.stock;
    product.highlights = u.highlights;
    product.shortDescription = u.highlights[0];
    product.description = u.description;
    product.warranty = u.warranty;
    if (u.isSpecialOffer != null) product.isSpecialOffer = u.isSpecialOffer;
    if (u.isFeatured != null) product.isFeatured = u.isFeatured;
    if (u.isPopular != null) product.isPopular = u.isPopular;
    // Force slug regenerate
    product.slug = undefined;
    await product.save();
    console.log('[ok]', u.sku, '->', u.name);
  }

  await mongoose.disconnect();
  console.log('[done]');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
