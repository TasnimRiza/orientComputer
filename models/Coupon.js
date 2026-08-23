const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    description: { type: String, trim: true },
    discountType: { type: String, enum: ['percent', 'fixed'], required: true },
    discountValue: { type: Number, required: true, min: 0 },
    minimumPurchase: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, default: null, min: 0 },
    usageLimit: { type: Number, default: null, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    validFrom: { type: Date, required: true },
    validUntil: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

couponSchema.methods.isCurrentlyValid = function () {
  const now = new Date();
  if (!this.isActive) return false;
  if (this.validFrom > now || this.validUntil < now) return false;
  if (this.usageLimit && this.usedCount >= this.usageLimit) return false;
  return true;
};

couponSchema.methods.computeDiscount = function (subtotal) {
  if (subtotal < this.minimumPurchase) return 0;
  let discount = this.discountType === 'percent'
    ? (subtotal * this.discountValue) / 100
    : this.discountValue;
  if (this.maxDiscount) discount = Math.min(discount, this.maxDiscount);
  discount = Math.min(discount, subtotal);
  return Math.round(discount);
};

module.exports = mongoose.model('Coupon', couponSchema);
