const mongoose = require('mongoose');

const websiteSettingsSchema = new mongoose.Schema(
  {
    siteName: { type: String, default: 'Orient Computer' },
    tagline: { type: String, default: 'Reliable Computing, Powered for Bangladesh' },
    supportEmail: { type: String, default: 'support@orientcomputer.local' },
    supportPhone: { type: String, default: '+880 1700-000000' },
    address: { type: String, default: 'Dhaka, Bangladesh' },
    social: {
      facebook: { type: String, default: '' },
      instagram: { type: String, default: '' },
      youtube: { type: String, default: '' },
      linkedin: { type: String, default: '' },
    },
    bkashNumber: { type: String, default: '01700-000000' },
    nagadNumber: { type: String, default: '01700-000000' },
    freeDeliveryOver: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WebsiteSettings', websiteSettingsSchema);
