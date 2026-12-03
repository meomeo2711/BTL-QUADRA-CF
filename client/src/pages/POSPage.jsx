import { useState, useEffect, useMemo } from 'react';
import {
  Search, ShoppingCart, Trash2, Plus, Minus, CreditCard, Banknote,
  QrCode, Truck, ShoppingBag, Utensils, X, Percent, Ticket, CheckCircle2,
} from 'lucide-react';
import { productApi, orderApi, tableApi, settingsApi, voucherApi } from '../api';
import { useCartStore } from '../store/cartStore';
import { useToast } from '../context/ToastContext';
import { formatCurrency, searchList } from '../utils/text';
import ProductOptionModal from '../components/ProductOptionModal';
import PrintBill from '../components/PrintBill';
import EmptyState from '../components/EmptyState';
import { useLanguage } from '../context/LanguageContext';

const ORDER_TYPES = [
  { key: 'dine-in', labelKey: 'dineIn', icon: Utensils },
  { key: 'takeaway', labelKey: 'takeaway', icon: ShoppingBag },
  { key: 'delivery', labelKey: 'delivery', icon: Truck },
];

const PAYMENT_METHODS = [
  { key: 'cash', label: 'Tiền mặt', icon: Banknote },
  { key: 'transfer', label: 'Chuyển khoản', icon: CreditCard },
  { key: 'vietqr', label: 'VietQR', icon: QrCode },
];

export default function POSPage() {
  const toast = useToast();
  const { t } = useLanguage();
  const cart = useCartStore();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tables, setTables] = useState([]);
  const [shop, setShop] = useState(null);
  const [activeCat, setActiveCat] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const [payOpen, setPayOpen] = useState(false);
  const [payMethod, setPayMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [tableOpen, setTableOpen] = useState(false);
  const [bill, setBill] = useState(null);
  const [qrData, setQrData] = useState('');
  const [qrError, setQrError] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherLoading, setVoucherLoading] = useState(false);

  // ===== Load dữ liệu =====
  const loadProducts = async () => {
    try {
      const res = await productApi.list({});
      setProducts(res.data || []);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await productApi.list({});
      const unique = [];
      (res.data || []).forEach((p) => {
        if (p.category && !unique.some((c) => c._id === p.category._id)) {
          unique.push(p.category);
        }
      });
      setCategories(unique);
    } catch {
      /* ignore */
    }
  };

  const loadTables = async () => {
    try {
      const res = await tableApi.list({});
      setTables(res.data || []);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([loadProducts(), loadCategories(), loadTables()]);
      try {
        const res = await settingsApi.get();
        setShop(res.data);
      } catch {
        /* ignore */
      }
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===== Lọc sản phẩm =====
  const filtered = useMemo(() => {
    let list = products;
    if (activeCat !== 'all') {
      list = list.filter((p) => p.category?._id === activeCat);
    }
    list = searchList(list, keyword, ['description']);
    return list;
  }, [products, activeCat, keyword]);

  const handleSelectProduct = (product) => {
    const hasOptions =
      product.sizes?.length > 0 ||
      product.toppings?.length > 0 ||
      product.options?.ice?.length > 0;
    if (hasOptions) {
      setSelected(product);
    } else {
      cart.addItem(product, {});
      toast.success(`Đã thêm ${product.name}`);
    }
  };

  const confirmOptions = (options) => {
    cart.addItem(selected, options);
    toast.success(`Đã thêm ${selected.name}`);
    setSelected(null);
  };

  // ===== Tạo đơn tại bàn (chưa thu tiền ngay) =====
  const handleCreateDineInOrder = async () => {
    if (!cart.items.length) {
      toast.error('Giỏ hàng đang trống');
      return;
    }
    if (cart.orderType === 'dine-in' && !cart.table?._id) {
      toast.error('Vui lòng chọn bàn trước khi tạo đơn');
      setTableOpen(true);
      return;
    }

    try {
      const payload = {
        type: cart.orderType,
        table: cart.table._id,
        items: cart.items.map((i) => ({
          product: i.product,
          quantity: i.quantity,
          size: i.size,
          toppings: i.toppings,
          ice: i.ice,
          sugar: i.sugar,
          note: i.note,
        })),
        customer: cart.customer,
        discount: cart.discount,
        discountType: cart.discountType,
        voucherCode: appliedVoucher?.code || '',
        shippingFee: 0,
        note: cart.note,
      };

      const res = await orderApi.create(payload);
      toast.success(res.message || `Đã tạo đơn cho bàn ${cart.table.name}`);
      cart.clear();
      setAppliedVoucher(null);
      setVoucherCode('');
      await loadTables();
    } catch (err) {
      toast.error(err.message);
    }
  };

  // ===== Thanh toán =====
  const openPayment = () => {
    if (!cart.items.length) {
      toast.error('Giỏ hàng đang trống');
      return;
    }
    if (cart.orderType === 'dine-in' && !cart.table?._id) {
      toast.error('Vui lòng chọn bàn cho đơn Ăn tại bàn');
      setTableOpen(true);
      return;
    }
    setAmountPaid(String(cart.total()));
    setPayMethod('cash');
    setQrData('');
    setQrError('');
    setPayOpen(true);
  };

  /** Sinh mã QR VietQR theo số tiền hiện tại */
  const fetchQR = async () => {
    setQrError('');
    setQrData('');
    try {
      const res = await settingsApi.generateQR({
        amount: cart.total(),
        addInfo: `QUADRA ${cart.orderType === 'dine-in' ? cart.table?.name || '' : cart.customer?.name || ''}`.trim(),
      });
      setQrData(res.data?.qrDataUrl || '');
    } catch (err) {
      setQrError(err.message);
    }
  };

  const applyVoucher = async () => {
    if (!voucherCode.trim()) return toast.error(t('enterCode'));
    setVoucherLoading(true);
    try {
      const result = await voucherApi.validate({ code: voucherCode.trim(), subtotal: cart.subtotal() });
      const v = result.data.voucher;
      setAppliedVoucher(v);
      cart.setDiscount(v.value);
      cart.setDiscountType(v.type === 'PERCENT' ? 'percent' : 'amount');
      toast.success(t('voucherApplied'));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setVoucherLoading(false);
    }
  };

  const removeVoucher = () => {
    setAppliedVoucher(null);
    setVoucherCode('');
    cart.setDiscount(0);
    cart.setDiscountType('amount');
  };

  const handlePay = async () => {
    if (cart.orderType === 'dine-in' && !cart.table?._id) {
      toast.error('Vui lòng chọn bàn cho đơn Ăn tại bàn');
      setPayOpen(false);
      setTableOpen(true);
      return;
    }

    try {
      const payload = {
        type: cart.orderType,
        table: cart.orderType === 'dine-in' ? cart.table?._id : null,
        items: cart.items.map((i) => ({
          product: i.product,
          quantity: i.quantity,
          size: i.size,
          toppings: i.toppings,
          ice: i.ice,
          sugar: i.sugar,
          note: i.note,
        })),
        customer: cart.customer,
        discount: cart.discount,
        discountType: cart.discountType,
        voucherCode: appliedVoucher?.code || '',
        shippingFee: cart.orderType === 'delivery' ? cart.shippingFee : 0,
        note: cart.note,
      };

      const created = await orderApi.create(payload);
      const paid = await orderApi.pay(created.data._id, {
        paymentMethod: payMethod,
        amountPaid: Number(amountPaid) || created.data.total,
      });

      setBill(paid.data);
      setPayOpen(false);
      cart.clear();
      setAppliedVoucher(null);
      setVoucherCode('');
      await loadTables();
      toast.success(`Thanh toán thành công • ${formatCurrency(paid.data.total)}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const selectTable = (table) => {
    if (table.status === 'cleaning') {
      toast.error(`Bàn ${table.name} đang cần dọn dẹp, vui lòng chọn bàn khác`);
      return;
    }
    cart.setTable({ _id: table._id, name: table.name, status: table.status });
    setTableOpen(false);
    if (table.status === 'occupied') {
      toast.success(`Đã chọn bàn ${table.name} (Gọi thêm món)`);
    } else {
      toast.success(`Đã chọn bàn ${table.name}`);
    }
  };

  const changeAmount = (value) => {
    setAmountPaid(String(value).replace(/[^0-9]/g, ''));
  };

  const quickCash = (v) => setAmountPaid(String(v));

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
      </div>
    );
  }

  const paid = Number(amountPaid) || 0;
  const change = Math.max(0, paid - cart.total());
  const selectableTables = tables.filter((tb) => tb.status === 'available' || tb.status === 'occupied');

  return (
    <div className="pos-layout">
      {/* ============ CỘT TRÁI: MENU ============ */}
      <div className="pos-menu">
        <div className="toolbar">
          <div className="search-box" style={{ maxWidth: 'none' }}>
            <Search size={16} />
            <input
              className="input"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm kiếm món ăn, đồ uống..."
            />
          </div>
        </div>

        <div className="chip-row" style={{ marginBottom: 16 }}>
          <button
            className={`chip ${activeCat === 'all' ? 'active' : ''}`}
            onClick={() => setActiveCat('all')}
          >
            Tất cả
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              className={`chip ${activeCat === c._id ? 'active' : ''}`}
              onClick={() => setActiveCat(c._id)}
            >
              <span>{c.icon}</span> {c.name}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Không tìm thấy món nào"
            message={`Không có món nào khớp với từ khóa "${keyword}".`}
          />
        ) : (
          <div className="grid-cards">
            {filtered.map((p) => (
              <button
                key={p._id}
                className="product-card"
                onClick={() => handleSelectProduct(p)}
                disabled={!p.isAvailable}
              >
                <div className="pc-img">
                  {p.image ? (
                    <img src={p.image} alt={p.name} loading="lazy" />
                  ) : (
                    <div className="pc-img-ph">☕</div>
                  )}
                  {!p.isAvailable && <span className="pc-hide">{t('outOfStock')}</span>}
                  {p.isFeatured && <span className="pc-featured">★</span>}
                </div>
                <div className="pc-body">
                  <div className="pc-name">{p.name}</div>
                  <div className="pc-price">{formatCurrency(p.price)}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ============ CỘT PHẢI: GIỎ HÀNG ============ */}
      <aside className="pos-cart">
        <div className="cart-head">
          <div className="chip-row" style={{ marginBottom: 10 }}>
            {ORDER_TYPES.map((typeOption) => {
              const Icon = typeOption.icon;
              return (
                <button
                  key={typeOption.key}
                  className={`chip ${cart.orderType === typeOption.key ? 'active' : ''}`}
                  onClick={() => cart.setOrderType(typeOption.key)}
                >
                  <Icon size={14} /> {t(typeOption.labelKey)}
                </button>
              );
            })}
          </div>

          {cart.orderType === 'dine-in' && (
            <button
              className={`btn ${cart.table ? 'btn-sky' : 'btn-ghost'} btn-block`}
              onClick={() => {
                loadTables();
                setTableOpen(true);
              }}
            >
              {cart.table
                ? `🪑 Bàn: ${cart.table.name}${cart.table.status === 'occupied' ? ' (Gọi thêm món)' : ''}`
                : '🪑 Chọn bàn phục vụ (Bắt buộc)'}
            </button>
          )}

          {(cart.orderType === 'delivery' || cart.orderType === 'takeaway') && (
            <div className="cart-customer">
              <input
                className="input"
                placeholder="Tên khách"
                value={cart.customer.name}
                onChange={(e) => cart.setCustomer({ ...cart.customer, name: e.target.value })}
              />
              {cart.orderType === 'delivery' && (
                <>
                  <input
                    className="input"
                    placeholder="SĐT"
                    value={cart.customer.phone}
                    onChange={(e) => cart.setCustomer({ ...cart.customer, phone: e.target.value })}
                  />
                  <input
                    className="input"
                    placeholder="Địa chỉ giao hàng"
                    value={cart.customer.address}
                    onChange={(e) => cart.setCustomer({ ...cart.customer, address: e.target.value })}
                  />
                </>
              )}
            </div>
          )}
        </div>

        <div className="cart-items">
          {cart.items.length === 0 ? (
            <EmptyState title={t('emptyCart')} message={t('selectProduct')} icon={<ShoppingCart size={26} />} />
          ) : (
            cart.items.map((i) => (
              <div className="cart-item" key={i.key}>
                {i.image && <img src={i.image} alt={i.name} />}
                <div className="ci-info">
                  <div className="ci-name">{i.name}</div>
                  <div className="ci-meta">
                    {i.size && <span>{i.size}</span>}
                    {i.ice !== '100' && <span>Đá {i.ice}%</span>}
                    {i.sugar !== '100' && <span>Đường {i.sugar}%</span>}
                    {i.toppings?.length > 0 && <span>+{i.toppings.map((tp) => tp.name).join(', ')}</span>}
                  </div>
                  <div className="ci-qty">
                    <button className="btn btn-ghost btn-sm" onClick={() => cart.updateQuantity(i.key, i.quantity - 1)}>
                      <Minus size={12} />
                    </button>
                    <b>{i.quantity}</b>
                    <button className="btn btn-ghost btn-sm" onClick={() => cart.updateQuantity(i.key, i.quantity + 1)}>
                      <Plus size={12} />
                    </button>
                    <span className="ci-price">{formatCurrency(i.total)}</span>
                  </div>
                </div>
                <button className="btn btn-danger btn-sm ci-del" onClick={() => cart.removeItem(i.key)}>
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="cart-foot">
          <div className="cart-sum">
            <div><span>{t('subtotal')}</span><span>{formatCurrency(cart.subtotal())}</span></div>
            {cart.discount > 0 && (
              <div style={{ color: 'var(--danger)' }}>
                <span>{t('discount')}</span>
                <span>-{formatCurrency(cart.discountAmount())}</span>
              </div>
            )}
            {cart.orderType === 'delivery' && (
              <div>
                <span>Phí giao hàng</span>
                <span>
                  <input
                    className="input input-inline"
                    type="number"
                    value={cart.shippingFee}
                    onChange={(e) => cart.setShippingFee(Number(e.target.value))}
                  />
                </span>
              </div>
            )}
            <div className="cart-total">
              <span>{t('total').toUpperCase()}</span>
              <span>{formatCurrency(cart.total())}</span>
            </div>
          </div>

          <div className="cart-actions">
            <div className="field" style={{ marginBottom: 10 }}>
              <label>{t('vouchers')}</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder={t('enterCode')}
                  disabled={Boolean(appliedVoucher)}
                />
                {appliedVoucher ? (
                  <button className="btn btn-ghost btn-sm" onClick={removeVoucher}>{t('remove')}</button>
                ) : (
                  <button className="btn btn-sm" onClick={applyVoucher} disabled={voucherLoading}>{t('apply')}</button>
                )}
              </div>
              {appliedVoucher && (
                <small style={{ color: 'var(--success)', display: 'block', marginTop: 5 }}>
                  {appliedVoucher.code} · {appliedVoucher.type === 'PERCENT' ? `${appliedVoucher.value}%` : formatCurrency(appliedVoucher.value)}
                </small>
              )}
            </div>
            <div className="discount-row">
              <div className="chip-row">
                <button
                  className={`chip ${cart.discountType === 'amount' ? 'active' : ''}`}
                  onClick={() => cart.setDiscountType('amount')}
                >
                  <Ticket size={13} /> Số tiền
                </button>
                <button
                  className={`chip ${cart.discountType === 'percent' ? 'active' : ''}`}
                  onClick={() => cart.setDiscountType('percent')}
                >
                  <Percent size={13} /> %
                </button>
              </div>
              <input
                className="input input-inline"
                type="number"
                value={cart.discount}
                onChange={(e) => cart.setDiscount(Number(e.target.value))}
                placeholder="Chiết khấu"
              />
            </div>

            {cart.orderType === 'dine-in' && (
              <button className="btn btn-sky btn-block" onClick={handleCreateDineInOrder}>
                <CheckCircle2 size={16} /> Tạo đơn tại bàn (Thanh toán sau)
              </button>
            )}

            <button className="btn btn-lg btn-block" onClick={openPayment}>
              <CreditCard size={17} /> Thanh toán ngay ({cart.itemCount()} món)
            </button>
            <button
              className="btn btn-ghost btn-block btn-sm"
              onClick={() => {
                cart.clear();
                removeVoucher();
              }}
            >
              <X size={14} /> Xoá giỏ
            </button>
          </div>
        </div>
      </aside>

      {/* ===== Modal tuỳ chọn món ===== */}
      <ProductOptionModal
        open={Boolean(selected)}
        product={selected}
        onClose={() => setSelected(null)}
        onConfirm={confirmOptions}
      />

      {/* ===== Modal chọn bàn (Chỉ cho chọn Trống hoặc Có khách để gọi thêm) ===== */}
      {tableOpen && (
        <div className="modal-backdrop" onClick={() => setTableOpen(false)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Chọn bàn phục vụ</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setTableOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: 14, marginBottom: 14, fontSize: 12.5 }}>
                <span>🟢 <b>Trống:</b> Nhận khách mới</span>
                <span>🔵 <b>Có khách:</b> Gọi thêm món</span>
                <span>🟡 <b>Cần dọn:</b> Tạm khóa</span>
              </div>
              <div className="table-grid">
                {tables.map((tb) => {
                  const isCleaning = tb.status === 'cleaning';
                  const isOccupied = tb.status === 'occupied';
                  return (
                    <button
                      key={tb._id}
                      className="table-chip"
                      disabled={isCleaning}
                      onClick={() => selectTable(tb)}
                      style={{
                        opacity: isCleaning ? 0.55 : 1,
                        cursor: isCleaning ? 'not-allowed' : 'pointer',
                        borderColor: isOccupied ? '#3b82f6' : isCleaning ? '#f59e0b' : undefined,
                        backgroundColor: isOccupied ? '#eff6ff' : isCleaning ? '#fffbeb' : undefined,
                      }}
                    >
                      <b>{tb.name}</b>
                      <span>{tb.area}</span>
                      <small
                        style={{
                          marginTop: 4,
                          fontWeight: 600,
                          color: isOccupied ? '#2563eb' : isCleaning ? '#d97706' : '#16a34a',
                        }}
                      >
                        {isOccupied ? 'Có khách (Gọi thêm)' : isCleaning ? 'Cần dọn' : 'Trống'}
                      </small>
                    </button>
                  );
                })}
              </div>
              {selectableTables.length === 0 && (
                <EmptyState title="Không có bàn khả dụng" message="Tất cả các bàn đều đang cần dọn dẹp" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal thanh toán ===== */}
      {payOpen && (
        <div className="modal-backdrop" onClick={() => setPayOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{t('payment')}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setPayOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="pay-summary">
                {cart.orderType === 'dine-in' && cart.table && (
                  <div><span>Bàn phục vụ</span><span><b>{cart.table.name}</b></span></div>
                )}
                <div><span>{t('subtotal')}</span><span>{formatCurrency(cart.subtotal())}</span></div>
                {cart.discount > 0 && (
                  <div><span>{t('discount')}</span><span>-{formatCurrency(cart.discountAmount())}</span></div>
                )}
                {cart.orderType === 'delivery' && cart.shippingFee > 0 && (
                  <div><span>Phí giao hàng</span><span>{formatCurrency(cart.shippingFee)}</span></div>
                )}
                <div className="pay-total"><span>{t('collect')}</span><span>{formatCurrency(cart.total())}</span></div>
              </div>

              <div className="field" style={{ marginTop: 16 }}>
                <label>{t('paymentMethod')}</label>
                <div className="chip-row">
                  {PAYMENT_METHODS.map((p) => {
                    const Icon = p.icon;
                    return (
                      <button
                        key={p.key}
                        className={`chip ${payMethod === p.key ? 'active' : ''}`}
                        onClick={() => {
                          setPayMethod(p.key);
                          if (p.key === 'vietqr') fetchQR();
                        }}
                      >
                        <Icon size={14} /> {t(p.key)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {payMethod === 'vietqr' && (
                <div className="vietqr-box">
                  {qrData ? (
                    <>
                      <div className="vietqr-img">
                        <img src={qrData} alt="QR VietQR" />
                      </div>
                      <div className="vietqr-name">{shop?.shopName}</div>
                      <div>Số tài khoản: <b>{shop?.vietqr?.accountNumber}</b></div>
                      <div>Chủ tài khoản: <b>{shop?.vietqr?.accountName}</b></div>
                      <div style={{ marginTop: 6, fontSize: 11.5, color: 'var(--ink-500)' }}>
                        Số tiền: <b>{formatCurrency(cart.total())}</b>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="vietqr-name">{shop?.shopName}</div>
                      <div>Số tài khoản: <b>{shop?.vietqr?.accountNumber || 'Chưa cấu hình'}</b></div>
                      <div>Chủ tài khoản: <b>{shop?.vietqr?.accountName}</b></div>
                      {qrError && (
                        <div style={{ marginTop: 8, color: 'var(--danger)', fontSize: 12 }}>{qrError}</div>
                      )}
                    </>
                  )}
                </div>
              )}

              {payMethod === 'cash' && (
                <div className="field" style={{ marginTop: 16 }}>
                  <label>Tiền khách trả</label>
                  <input
                    className="input"
                    type="number"
                    value={amountPaid}
                    onChange={(e) => changeAmount(e.target.value)}
                  />
                  <div className="chip-row" style={{ marginTop: 8 }}>
                    {[cart.total(), 50000, 100000, 200000, 500000].map((v, idx) => (
                      <button key={idx} className="chip" onClick={() => quickCash(v)}>
                        {formatCurrency(v)}
                      </button>
                    ))}
                  </div>
                  {change > 0 && (
                    <div className="pay-change">
                      Tiền thừa: <b>{formatCurrency(change)}</b>
                    </div>
                  )}
                </div>
              )}

              {payMethod === 'transfer' && (
                <div className="field" style={{ marginTop: 16 }}>
                  <label>Số tiền chuyển khoản</label>
                  <input
                    className="input"
                    type="number"
                    value={amountPaid}
                    onChange={(e) => changeAmount(e.target.value)}
                  />
                  {change > 0 && (
                    <div className="pay-change">
                      Tiền thừa: <b>{formatCurrency(change)}</b>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="modal-foot">
              <button className="btn btn-ghost" onClick={() => setPayOpen(false)}>
                Huỷ
              </button>
              <button className="btn btn-lg" onClick={handlePay}>
                Xác nhận thanh toán
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal hoá đơn ===== */}
      {bill && (
        <div className="modal-backdrop" onClick={() => setBill(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Hoá đơn {bill.orderNo}</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setBill(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="pay-summary">
                <div className="pay-total"><span>TỔNG CỘNG</span><span>{formatCurrency(bill.total)}</span></div>
              </div>
              <div className="bill-items">
                {bill.items.map((it, idx) => (
                  <div key={idx} className="bill-row">
                    <span>
                      {it.quantity}× {it.name}
                      {it.size ? ` (${it.size})` : ''}
                    </span>
                    <b>{formatCurrency(it.total)}</b>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-foot">
              <PrintBill order={bill} shop={shop} />
              <button className="btn" onClick={() => setBill(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}