const Table = require('../models/Table');
const Order = require('../models/Order');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');
const { matches } = require('../utils/text');

/** GET /api/tables */
exports.list = asyncHandler(async (req, res) => {
  const { search, area } = req.query;
  let tables = await Table.find().sort({ area: 1, name: 1 });

  if (search) {
    const kw = String(search).trim();
    tables = tables.filter((t) => matches(t.name, kw) || matches(t.area, kw));
  }
  if (area && area !== 'all') {
    tables = tables.filter((t) => t.area === area);
  }

  // Lấy các đơn chưa huỷ (ưu tiên đơn chưa thanh toán pending, sau đó đến đơn paid mới nhất trong phiên ngồi)
  const activeOrders = await Order.find({ status: { $ne: 'cancelled' } })
    .select('orderNo table tableName status total type items paymentMethod paidAt createdAt')
    .sort({ createdAt: 1 });

  const pendingMap = new Map();
  const latestMap = new Map();

  activeOrders.forEach((o) => {
    if (!o.table) return;
    const key = String(o.table);
    if (o.status === 'pending') {
      pendingMap.set(key, o);
    }
    latestMap.set(key, o);
  });

  const data = tables.map((t) => {
    const key = String(t._id);
    // Chỉ gắn đơn hiện tại nếu bàn đang Có khách (occupied); khi Cần dọn hoặc Trống thì reset hiển thị đơn
    let currentOrder = null;
    if (t.status === 'occupied') {
      currentOrder = pendingMap.get(key) || latestMap.get(key) || null;
    }

    return {
      ...t.toObject(),
      activeOrder: currentOrder,
      hasUnpaidOrder: Boolean(pendingMap.get(key)),
    };
  });

  res.status(200).json({ success: true, count: data.length, data });
});

/** POST /api/tables */
exports.create = asyncHandler(async (req, res) => {
  const { name, area, capacity, x, y, shape } = req.body;
  if (!name) throw new ApiError(400, 'Tên bàn là bắt buộc');
  const exists = await Table.findOne({ name });
  if (exists) throw new ApiError(409, 'Tên bàn đã tồn tại');

  const table = await Table.create({
    name,
    area: area || 'Khu vực chính',
    capacity: capacity || 2,
    x: x || 0,
    y: y || 0,
    shape: shape || 'square',
  });
  res.status(201).json({ success: true, data: table });
});

/** PUT /api/tables/:id */
exports.update = asyncHandler(async (req, res) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Không tìm thấy bàn');

  if (req.body.status === 'cleaning' || req.body.status === 'available') {
    const unpaidCount = await Order.countDocuments({ table: table._id, status: 'pending' });
    if (unpaidCount > 0) {
      throw new ApiError(400, 'Bàn chưa thanh toán! Vui lòng thanh toán trước khi trả bàn.');
    }
  }

  ['name', 'area', 'capacity', 'status', 'x', 'y', 'shape', 'isActive'].forEach((f) => {
    if (req.body[f] !== undefined) table[f] = req.body[f];
  });

  if (table.status === 'available') {
    table.occupiedAt = null;
  } else if (table.status === 'occupied' && !table.occupiedAt) {
    table.occupiedAt = new Date();
  }

  await table.save();
  res.status(200).json({ success: true, data: table });
});

/** POST /api/tables/:id/leave - Khách rời bàn -> chuyển sang Cần dọn (cleaning) */
exports.leaveTable = asyncHandler(async (req, res) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Không tìm thấy bàn');

  if (table.status !== 'occupied') {
    throw new ApiError(400, 'Bàn hiện không ở trạng thái Có khách');
  }

  // Kiểm tra đơn hàng của bàn đã thanh toán hết chưa
  const unpaidOrders = await Order.countDocuments({
    table: table._id,
    status: 'pending',
  });

  if (unpaidOrders > 0) {
    throw new ApiError(
      400,
      `Bàn ${table.name} chưa thanh toán (${unpaidOrders} đơn chưa thu tiền). Vui lòng thanh toán trước khi xác nhận khách rời bàn!`
    );
  }

  table.status = 'cleaning';
  await table.save();

  res.status(200).json({
    success: true,
    message: `Bàn ${table.name} đã chuyển sang trạng thái Cần dọn`,
    data: table,
  });
});

/** POST /api/tables/:id/clean - Đã dọn xong -> reset về Trống (available) */
exports.cleanTable = asyncHandler(async (req, res) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Không tìm thấy bàn');

  table.status = 'available';
  table.occupiedAt = null;
  await table.save();

  res.status(200).json({
    success: true,
    message: `Bàn ${table.name} đã dọn xong và sẵn sàng đón khách`,
    data: table,
  });
});

/** DELETE /api/tables/:id */
exports.remove = asyncHandler(async (req, res) => {
  const table = await Table.findById(req.params.id);
  if (!table) throw new ApiError(404, 'Không tìm thấy bàn');
  const active = await Order.countDocuments({ table: table._id, status: 'pending' });
  if (active > 0) throw new ApiError(400, 'Bàn đang có đơn chưa thanh toán, không thể xoá');
  await table.deleteOne();
  res.status(200).json({ success: true, message: 'Đã xoá bàn' });
});