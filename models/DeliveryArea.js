const mongoose = require('mongoose');

const deliveryAreaSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    region: { type: String, enum: ['inside_dhaka', 'outside_dhaka', 'pickup'], required: true },
    charge: { type: Number, required: true, min: 0 },
    estimatedDays: { type: String, default: '2-4 business days' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

deliveryAreaSchema.index({ name: 1, region: 1 }, { unique: true });

module.exports = mongoose.model('DeliveryArea', deliveryAreaSchema);
