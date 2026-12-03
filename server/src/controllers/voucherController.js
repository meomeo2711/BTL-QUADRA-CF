const Voucher = require('../models/Voucher');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');

exports.list = asyncHandler(async (req, res) => {
  const data = await Voucher.find().sort({ createdAt: -1 });
  res.json({ success: true, count: data.length, data });
});

exports.create = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const type = req.body.type;
  const value = Number(req.body.value);
  const minOrder = Number(req.body.minOrder || 0);
  if (!code || !['PERCENT', 'FIXED'].includes(type) || !Number.isFinite(value) || value <= 0 || minOrder < 0) {
    throw new ApiError(400, 'Thông tin voucher không hợp lệ');
  }
  if (type === 'PERCENT' && value > 100) throw new ApiError(400, 'Phần trăm giảm không được vượt quá 100');
  if (await Voucher.exists({ code })) throw new ApiError(409, 'Mã voucher đã tồn tại');
  const data = await Voucher.create({ code, type, value, minOrder });
  res.status(201).json({ success: true, data });
});

exports.update = asyncHandler(async (req, res) => {
  const voucher = await Voucher.findById(req.params.id);
  if (!voucher) throw new ApiError(404, 'Không tìm thấy voucher');
  ['active', 'value', 'minOrder', 'type'].forEach((key) => {
    if (req.body[key] !== undefined) voucher[key] = req.body[key];
  });
  if (voucher.type === 'PERCENT' && voucher.value > 100) throw new ApiError(400, 'Phần trăm giảm không được vượt quá 100');
  await voucher.save();
  res.json({ success: true, data: voucher });
});

exports.remove = asyncHandler(async (req, res) => {
  const voucher = await Voucher.findByIdAndDelete(req.params.id);
  if (!voucher) throw new ApiError(404, 'Không tìm thấy voucher');
  res.json({ success: true, message: 'Đã xóa voucher' });
});

exports.validate = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Number(req.body.subtotal || 0);
  const voucher = await Voucher.findOne({ code, active: true });
  if (!voucher) throw new ApiError(404, 'Voucher không hợp lệ hoặc đã bị tắt');
  if (subtotal < voucher.minOrder) throw new ApiError(400, `Đơn tối thiểu ${voucher.minOrder.toLocaleString('vi-VN')} ₫`);
  const discount = Math.min(subtotal, voucher.type === 'PERCENT' ? Math.round(subtotal * voucher.value / 100) : voucher.value);
  res.json({ success: true, data: { voucher, discount } });
});
