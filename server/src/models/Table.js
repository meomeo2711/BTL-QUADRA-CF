const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Tên bàn là bắt buộc'], unique: true, trim: true },
    area: { type: String, default: 'Khu vực chính', trim: true },
    capacity: { type: Number, default: 2 },
    status: {
      type: String,
      enum: ['available', 'occupied', 'cleaning'],
      default: 'available',
    },
    occupiedAt: { type: Date, default: null },
    x: { type: Number, default: 0 }, // toạ độ trên sơ đồ
    y: { type: Number, default: 0 },
    shape: { type: String, enum: ['square', 'round'], default: 'square' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Table', tableSchema);