const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 }, // đơn giá gốc
    size: { type: String, default: '' },
    toppings: [{ _id: false, name: String, price: { type: Number, default: 0 } }],
    ice: { type: String, default: '100' },
    sugar: { type: String, default: '100' },
    note: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 }, // giá sau size + topping
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNo: { type: String, unique: true, index: true },
    table: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', default: null },
    tableName: { type: String, default: '' },
    type: {
      type: String,
      enum: ['dine-in', 'takeaway', 'delivery'],
      default: 'dine-in',
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Đơn hàng phải có ít nhất 1 món',
      },
    },
    customer: {
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
      address: { type: String, default: '' },
    },
    staff: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    staffName: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'paid', 'cancelled'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'transfer', 'vietqr', 'card'],
      default: 'cash',
    },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    discountType: { type: String, enum: ['amount', 'percent'], default: 'amount' },
    voucherCode: { type: String, default: '' },
    shippingFee: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    amountPaid: { type: Number, default: 0 },
    change: { type: Number, default: 0 },
    note: { type: String, default: '' },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

orderSchema.pre('save', function nextOrderNo(next) {
  if (!this.orderNo) {
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    this.orderNo = `QD${stamp}-${Date.now().toString().slice(-6)}`;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
