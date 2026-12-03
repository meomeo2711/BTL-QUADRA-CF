const mongoose = require('mongoose');

const voucherSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['PERCENT', 'FIXED'], required: true },
  value: { type: Number, required: true, min: 1 },
  minOrder: { type: Number, default: 0, min: 0 },
  active: { type: Boolean, default: true },
  used: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Voucher', voucherSchema);
