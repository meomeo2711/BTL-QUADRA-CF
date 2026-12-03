const Order = require('../models/Order');
const Product = require('../models/Product');
const Table = require('../models/Table');
const Ingredient = require('../models/Ingredient');
const Transaction = require('../models/Transaction');
const Voucher = require('../models/Voucher');
const asyncHandler = require('../middleware/asyncHandler');
const { ApiError } = require('../middleware/errorHandler');
const { matches } = require('../utils/text');

/** Tính tổng tiền đơn hàng */
const calcTotal = (items, discount, discountType, shippingFee) => {
  const subtotal = items.reduce((sum, it) => sum + it.total, 0);
  let discountAmount = 0;
  if (discountType === 'percent') {
    discountAmount = Math.round((subtotal * Number(discount || 0)) / 100);
  } else {
    discountAmount = Number(discount || 0);
  }
  if (discountAmount > subtotal) discountAmount = subtotal;
  const total = Math.max(0, subtotal - discountAmount + Number(shippingFee || 0));
  return { subtotal, discountAmount, total };
};

/** Gom lượng nguyên liệu cần trừ theo định lượng khai báo của món */
const calcStockImpact = async (items) => {
  const productIds = items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const impact = new Map();
  for (const item of items) {
    const product = productMap.get(String(item.product));
    if (!product) continue;
    for (const ing of product.ingredients || []) {
      if (!ing.ingredient) continue;
      const key = String(ing.ingredient);
      const used = Number(ing.quantity || 0) * Number(item.quantity || 0);
      impact.set(key, (impact.get(key) || 0) + used);
    }
  }
  return impact;
};

/** Trừ kho khi đơn hoàn tất */
const deductStock = async (items) => {
  const impact = await calcStockImpact(items);
  for (const [ingId, qty] of impact.entries()) {
    await Ingredient.updateOne({ _id: ingId }, { $inc: { stock: -qty } });
  }
};

/** Hoàn trả kho khi huỷ đơn */
const restoreStock = async (items) => {
  const impact = await calcStockImpact(items);
  for (const [ingId, qty] of impact.entries()) {
    await Ingredient.updateOne({ _id: ingId }, { $inc: { stock: qty } });
  }
};

/** GET /api/orders?status=&type=&from=&to=&search= */
exports.listOrders = asyncHandler(async (req, res) => {
  const { status, type, from, to, search, limit } = req.query;
  const query = {};
  if (status && status !== 'all') query.status = status;
  if (type && type !== 'all') query.type = type;
  if (from || to) {
    query.createdAt = {};
    if (from) query.createdAt.$gte = new Date(from);
    if (to) query.createdAt.$lte = new Date(to);
  }

  let orders = await Order.find(query)
    .populate('table', 'name area status occupiedAt')
    .populate('staff', 'fullName username')
    .sort({ createdAt: -1 })
    .limit(Number(limit) || 200);

  if (search) {
    const kw = String(search).trim();
    orders = orders.filter(
      (o) =>
        matches(o.orderNo, kw) ||
        matches(o.tableName, kw) ||
        matches(o.customer && o.customer.name, kw) ||
        matches(o.customer && o.customer.phone, kw) ||
        o.items.some((it) => matches(it.name, kw))
    );
  }

  res.status(200).json({ success: true, count: orders.length, data: orders });
});

/** GET /api/orders/:id */
exports.getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('table')
    .populate('staff', 'fullName username');
  if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng');
  res.status(200).json({ success: true, data: order });
});

/** POST /api/orders - tạo đơn (POS) hoặc gọi thêm món cho bàn đang có khách */
exports.createOrder = asyncHandler(async (req, res) => {
  const {
    table,
    type = 'dine-in',
    items = [],
    customer = {},
    discount = 0,
    discountType = 'amount',
    shippingFee = 0,
    note = '',
    voucherCode = '',
  } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Đơn hàng phải có ít nhất 1 món');
  }

  if (type === 'dine-in' && !table) {
    throw new ApiError(400, 'Vui lòng chọn bàn cho hình thức Ăn tại bàn');
  }

  const productIds = items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const orderItems = items.map((item) => {
    const product = productMap.get(String(item.product));
    if (!product) throw new ApiError(400, `Món không tồn tại: ${item.product}`);
    if (!product.isAvailable) throw new ApiError(400, `Món "${product.name}" đang tạm hết hàng`);

    const sizeAdj = product.sizes?.find((s) => s.name === item.size)?.priceAdjust || 0;
    const toppingTotal = (item.toppings || []).reduce((s, t) => s + Number(t.price || 0), 0);
    const unitPrice = Number(product.price) + Number(sizeAdj) + toppingTotal;
    const qty = Number(item.quantity || 1);

    return {
      product: product._id,
      name: product.name,
      image: product.image,
      quantity: qty,
      price: product.price,
      size: item.size || '',
      toppings: item.toppings || [],
      ice: item.ice ?? '100',
      sugar: item.sugar ?? '100',
      note: item.note || '',
      unitPrice,
      total: unitPrice * qty,
    };
  });

  let tableDoc = null;
  if (table && type === 'dine-in') {
    tableDoc = await Table.findById(table);
    if (!tableDoc) throw new ApiError(404, 'Không tìm thấy bàn');
    if (tableDoc.status === 'cleaning') {
      throw new ApiError(400, `Bàn ${tableDoc.name} đang cần dọn dẹp, vui lòng chọn bàn khác hoặc xác nhận đã dọn xong`);
    }

    // Nếu bàn đang có khách và có đơn pending (chưa thanh toán) -> gọi thêm món vào đơn hiện tại
    if (tableDoc.status === 'occupied') {
      const existingPendingOrder = await Order.findOne({
        table: tableDoc._id,
        status: 'pending',
      }).sort({ createdAt: -1 });

      if (existingPendingOrder) {
        existingPendingOrder.items.push(...orderItems);
        if (note) {
          existingPendingOrder.note = existingPendingOrder.note
            ? `${existingPendingOrder.note} | ${note}`
            : note;
        }
        const calc = calcTotal(
          existingPendingOrder.items,
          existingPendingOrder.discount,
          existingPendingOrder.discountType,
          existingPendingOrder.shippingFee
        );
        existingPendingOrder.subtotal = calc.subtotal;
        existingPendingOrder.total = calc.total;
        await existingPendingOrder.save();

        return res.status(200).json({
          success: true,
          message: `Đã thêm món vào đơn bàn ${tableDoc.name}`,
          data: existingPendingOrder,
        });
      }
    }

    // Cập nhật bàn sang Có khách (occupied)
    if (tableDoc.status !== 'occupied') {
      tableDoc.status = 'occupied';
      tableDoc.occupiedAt = new Date();
      await tableDoc.save();
    }
  }

  let finalDiscount = discount;
  let finalDiscountType = discountType;
  let voucherDoc = null;
  if (voucherCode) {
    voucherDoc = await Voucher.findOne({ code: String(voucherCode).trim().toUpperCase(), active: true });
    if (!voucherDoc) throw new ApiError(400, 'Voucher không hợp lệ hoặc đã bị tắt');
    const rawSubtotal = orderItems.reduce((sum, it) => sum + it.total, 0);
    if (rawSubtotal < voucherDoc.minOrder) {
      throw new ApiError(400, `Đơn tối thiểu ${voucherDoc.minOrder.toLocaleString('vi-VN')} ₫`);
    }
    finalDiscount = voucherDoc.value;
    finalDiscountType = voucherDoc.type === 'PERCENT' ? 'percent' : 'amount';
  }
  const { subtotal, discountAmount, total } = calcTotal(orderItems, finalDiscount, finalDiscountType, shippingFee);

  const order = await Order.create({
    table: tableDoc ? tableDoc._id : null,
    tableName: tableDoc ? tableDoc.name : '',
    type,
    items: orderItems,
    customer,
    staff: req.user._id,
    staffName: req.user.fullName,
    status: 'pending',
    subtotal,
    discount: discountAmount,
    discountType: 'amount',
    voucherCode: voucherDoc ? voucherDoc.code : '',
    shippingFee: Number(shippingFee || 0),
    total,
    note,
  });

  res.status(201).json({ success: true, data: order });
});

/** PUT /api/orders/:id - cập nhật đơn */
exports.updateOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng');
  if (order.status === 'paid') throw new ApiError(400, 'Đơn đã thanh toán, không thể sửa');

  const { items, discount, discountType, shippingFee, customer, note, table } = req.body;

  if (Array.isArray(items) && items.length > 0) {
    const products = await Product.find({ _id: { $in: items.map((i) => i.product) } });
    const productMap = new Map(products.map((p) => [String(p._id), p]));
    order.items = items.map((item) => {
      const product = productMap.get(String(item.product));
      if (!product) throw new ApiError(400, `Món không tồn tại: ${item.product}`);
      const sizeAdj = product.sizes?.find((s) => s.name === item.size)?.priceAdjust || 0;
      const toppingTotal = (item.toppings || []).reduce((s, t) => s + Number(t.price || 0), 0);
      const unitPrice = Number(product.price) + Number(sizeAdj) + toppingTotal;
      const qty = Number(item.quantity || 1);
      return {
        product: product._id,
        name: product.name,
        image: product.image,
        quantity: qty,
        price: product.price,
        size: item.size || '',
        toppings: item.toppings || [],
        ice: item.ice ?? '100',
        sugar: item.sugar ?? '100',
        note: item.note || '',
        unitPrice,
        total: unitPrice * qty,
      };
    });
  }

  if (discount !== undefined) order.discount = Number(discount);
  if (discountType !== undefined) order.discountType = discountType;
  if (shippingFee !== undefined) order.shippingFee = Number(shippingFee);
  if (customer !== undefined) order.customer = customer;
  if (note !== undefined) order.note = note;

  if (table !== undefined) {
    const t = await Table.findById(table);
    if (t) {
      order.table = t._id;
      order.tableName = t.name;
      if (t.status === 'available') {
        t.status = 'occupied';
        t.occupiedAt = new Date();
        await t.save();
      }
    }
  }

  const calc = calcTotal(order.items, order.discount, order.discountType, order.shippingFee);
  order.subtotal = calc.subtotal;
  order.total = calc.total;

  await order.save();
  res.status(200).json({ success: true, data: order });
});

/** POST /api/orders/:id/pay - thanh toán + trừ kho + ghi doanh thu (Giữ bàn ở trạng thái occupied cho tới khi khách rời bàn) */
exports.payOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng');
  if (order.status === 'paid') throw new ApiError(400, 'Đơn hàng đã được thanh toán');
  if (order.status === 'cancelled') throw new ApiError(400, 'Đơn hàng đã bị huỷ');

  const { paymentMethod = 'cash', amountPaid } = req.body;

  await deductStock(order.items);

  order.status = 'paid';
  order.paymentMethod = paymentMethod;
  order.paidAt = new Date();
  const paid = amountPaid !== undefined ? Number(amountPaid) : order.total;
  order.amountPaid = paid;
  order.change = Math.max(0, paid - order.total);
  await order.save();
  if (order.voucherCode) await Voucher.updateOne({ code: order.voucherCode }, { $inc: { used: 1 } });

  // Đảm bảo bàn đang có khách (occupied) nếu trước đó chưa cập nhật
  if (order.table) {
    const tableDoc = await Table.findById(order.table);
    if (tableDoc && tableDoc.status === 'available') {
      tableDoc.status = 'occupied';
      tableDoc.occupiedAt = tableDoc.occupiedAt || new Date();
      await tableDoc.save();
    }
  }

  await Transaction.create({
    type: 'income',
    category: 'Bán hàng',
    amount: order.total,
    description: `Đơn ${order.orderNo}${order.tableName ? ` - Bàn ${order.tableName}` : ''}`,
    order: order._id,
    createdBy: req.user._id,
    performedBy: req.user.fullName,
  });

  res.status(200).json({ success: true, message: 'Thanh toán thành công', data: order });
});

/** POST /api/orders/:id/cancel */
exports.cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng');
  if (order.status === 'paid') {
    await restoreStock(order.items);
  }
  order.status = 'cancelled';
  await order.save();

  if (order.table) {
    const tableDoc = await Table.findById(order.table);
    if (tableDoc) {
      // Kiểm tra xem bàn còn đơn nào đang hoạt động trong phiên ngồi hiện tại không
      const sessionQuery = {
        table: tableDoc._id,
        status: { $ne: 'cancelled' },
        _id: { $ne: order._id },
      };
      if (tableDoc.occupiedAt) {
        sessionQuery.createdAt = { $gte: new Date(new Date(tableDoc.occupiedAt).getTime() - 5000) };
      }
      const remainingOrders = await Order.countDocuments(sessionQuery);
      if (remainingOrders === 0) {
        tableDoc.status = 'available';
        tableDoc.occupiedAt = null;
        await tableDoc.save();
      }
    }
  }

  res.status(200).json({ success: true, message: 'Đã huỷ đơn', data: order });
});

/** POST /api/orders/:id/move - chuyển bàn */
exports.moveTable = asyncHandler(async (req, res) => {
  const { tableId } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Không tìm thấy đơn hàng');
  if (order.status === 'cancelled') throw new ApiError(400, 'Không thể chuyển bàn cho đơn đã huỷ');

  const newTable = await Table.findById(tableId);
  if (!newTable) throw new ApiError(404, 'Không tìm thấy bàn mới');
  if (newTable.status !== 'available') {
    throw new ApiError(400, 'Chỉ có thể chuyển sang bàn đang Trống');
  }

  let inheritedOccupiedAt = new Date();
  if (order.table) {
    const oldTable = await Table.findById(order.table);
    if (oldTable) {
      inheritedOccupiedAt = oldTable.occupiedAt || inheritedOccupiedAt;
      const otherOrders = await Order.countDocuments({
        table: oldTable._id,
        status: { $ne: 'cancelled' },
        _id: { $ne: order._id },
        ...(oldTable.occupiedAt ? { createdAt: { $gte: new Date(new Date(oldTable.occupiedAt).getTime() - 5000) } } : {}),
      });
      if (otherOrders === 0) {
        oldTable.status = 'available';
        oldTable.occupiedAt = null;
        await oldTable.save();
      }
    }
  }

  order.table = newTable._id;
  order.tableName = newTable.name;
  newTable.status = 'occupied';
  newTable.occupiedAt = inheritedOccupiedAt;
  await newTable.save();
  await order.save();

  res.status(200).json({ success: true, message: `Đã chuyển sang bàn ${newTable.name}`, data: order });
});

/** POST /api/orders/merge - gộp hoá đơn */
exports.mergeOrders = asyncHandler(async (req, res) => {
  const { orderIds, targetTableId } = req.body;
  if (!Array.isArray(orderIds) || orderIds.length < 2) {
    throw new ApiError(400, 'Cần ít nhất 2 đơn để gộp');
  }

  const orders = await Order.find({ _id: { $in: orderIds }, status: { $ne: 'cancelled' } });
  if (orders.length < 2) throw new ApiError(404, 'Không đủ đơn hàng hợp lệ để gộp');

  const [main, ...others] = orders;
  others.forEach((o) => {
    main.items.push(...o.items);
    if (o.table) main.table = o.table;
  });
  if (targetTableId) main.table = targetTableId;

  const calc = calcTotal(main.items, main.discount, main.discountType, main.shippingFee);
  main.subtotal = calc.subtotal;
  main.total = calc.total;
  if (main.table) {
    const t = await Table.findById(main.table);
    if (t) {
      main.tableName = t.name;
      t.status = 'occupied';
      t.occupiedAt = t.occupiedAt || new Date();
      await t.save();
    }
  }
  await main.save();

  await Order.updateMany({ _id: { $in: others.map((o) => o._id) } }, { status: 'cancelled' });

  res.status(200).json({ success: true, message: 'Đã gộp hoá đơn', data: main });
});