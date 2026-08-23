const mongoose = require('mongoose');
const slugify = require('slugify');

const specSchema = new mongoose.Schema(
  {
    group: { type: String, default: 'General', trim: true },
    key: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200, index: 'text' },
    slug: { type: String, unique: true, lowercase: true, index: true },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true, index: true },
    model: { type: String, trim: true, index: true },

    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    subcategory: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', index: true },
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', index: true },

    shortDescription: { type: String, trim: true, maxlength: 500 },
    description: { type: String, trim: true },
    highlights: [{ type: String, trim: true }],
    specifications: [specSchema],

    images: [{ type: String }],
    thumbnail: { type: String },

    regularPrice: { type: Number, min: 0, default: 0 },
    salePrice: { type: Number, min: 0, default: null },
    callForPrice: { type: Boolean, default: false },

    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },

    warranty: { type: String, trim: true },

    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isSpecialOffer: { type: Boolean, default: false },
    isPopular: { type: Boolean, default: false },

    salesCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.pre('validate', function (next) {
  if (this.name && (!this.slug || this.isModified('name'))) {
    this.slug = `${slugify(this.name, { lower: true, strict: true })}-${(this.sku || '').toLowerCase()}`;
  }
  next();
});

productSchema.virtual('effectivePrice').get(function () {
  if (this.callForPrice) return null;
  if (this.salePrice && this.salePrice > 0 && this.salePrice < this.regularPrice) return this.salePrice;
  return this.regularPrice;
});

productSchema.virtual('inStock').get(function () {
  return this.stock > 0;
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

productSchema.index({ name: 'text', model: 'text', sku: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
