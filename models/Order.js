const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: { type: String, required: true },
    sku: { type: String, required: true },
    image: { type: String },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const shippingSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String },
    addressLine: { type: String, required: true },
    area: { type: String },
    city: { type: String, required: true },
    district: { type: String, required: true },
    postalCode: { type: String },
    deliveryArea: { type: mongoose.Schema.Types.ObjectId, ref: 'DeliveryArea' },
    deliveryAreaName: { type: String },
    deliveryRegion: { type: String, enum: ['inside_dhaka', 'outside_dhaka', 'pickup'] },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    method: { type: String, enum: ['cod', 'bkash', 'nagad'], required: true },
    status: {
      type: String,
      enum: ['pending', 'submitted', 'verified', 'rejected', 'refunded'],
      default: 'pending',
    },
    senderPhone: { type: String },
    transactionId: { type: String },
    screenshot: { type: String },
    verifiedAt: { type: Date },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String },
  },
  { _id: false }
);

const timelineEntrySchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    status: { type: String, required: true },
    note: { type: String },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    guest: {
      name: { type: String },
      email: { type: String },
      phone: { type: String },
    },

    items: { type: [orderItemSchema], validate: (v) => v.length > 0 },
    shipping: { type: shippingSchema, required: true },
    payment: { type: paymentSchema, required: true },

    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String },
    couponId: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
    deliveryCharge: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },

    status: {
      type: String,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'],
      default: 'pending',
      index: true,
    },
    deliveryStatus: {
      type: String,
      enum: ['not_shipped', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'returned'],
      default: 'not_shipped',
    },

    note: { type: String, trim: true },
    internalNote: { type: String, trim: true },
    timeline: [timelineEntrySchema],
    stockDeducted: { type: Boolean, default: false },
    cancelledAt: { type: Date },
    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
