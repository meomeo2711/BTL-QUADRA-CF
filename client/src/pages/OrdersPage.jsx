import { useState, useEffect, useMemo } from 'react';
import {
  Search, Printer, XCircle, ArrowRightLeft, Trash2, ReceiptText, Filter,
} from 'lucide-react';
import { orderApi, settingsApi, tableApi } from '../api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, searchList } from '../utils/text';
import Modal from '../components/Modal';
import PrintBill, { PAYMENT_LABELS, TYPE_LABELS, STATUS_LABELS } from '../components/PrintBill';
import EmptyState from '../components/EmptyState';

export default function OrdersPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();

  const [orders, setOrders] = useState([]);
  const [shop, setShop] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [selected, setSelected] = useState([]);
  const [moveOpen, setMoveOpen] = useState(false);
  const [moveTarget, setMoveTarget] = useState(null);
  const [tables, setTables] = useState([]);

  const load = async () => {
    try {
      const res = await orderApi.list({});
      setOrders(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    settingsApi
      .get()
      .then((res) => setShop(res.data))
      .catch(() => {});
    tableApi
      .list({})
      .then((res) => setTables(res.data || []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    let list = orders.filter((o) => (status === 'all' || o.status === status) && (type === 'all' || o.type === type));
    return searchList(list, keyword, ['orderNo', 'tableName', 'customer']);
  }, [orders, status, type, keyword]);

  const toggleSelect = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleCancel = async (order) => {
    if (!window.confirm(`Huỷ đơn ${order.orderNo}?`)) return;
    try {
      await orderApi.cancel(order._id);
      toast.success('Đã huỷ đơn');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (order) => {
    if (!window.confirm(`Xoá vĩnh viễn đơn ${order.orderNo}?`)) return;
    try {
      await orderApi.remove(order._id);
      toast.success('Đã xoá đơn');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMerge = async () => {
    if (selected.length < 2) return toast.error('Chọn ít nhất 2 đơn để gộp');
    try {
      const res = await orderApi.merge({ orderIds: selected });
      toast.success(res.message);
      setMergeOpen(false);
      setSelected([]);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMove = async () => {
    if (!moveTarget) return toast.error('Chọn bàn muốn chuyển tới');
    try {
      const res = await orderApi.move(moveTarget._id, moveTarget.tableId);
      toast.success(res.message);
      setMoveOpen(false);
      setMoveTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm đơn theo mã, bàn, tên khách..."
          />
        </div>
        <div className="chip-row">
          {[
            { k: 'all', label: 'Tất cả' },
            { k: 'pending', label: 'Chờ thanh toán' },
            { k: 'paid', label: 'Đã thanh toán' },
            { k: 'cancelled', label: 'Đã huỷ' },
          ].map((s) => (
            <button key={s.k} className={`chip ${status === s.k ? 'active' : ''}`} onClick={() => setStatus(s.k)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="chip-row">
          {[
            { k: 'all', label: 'Mọi loại' },
            { k: 'dine-in', label: 'Ăn tại bàn' },
            { k: 'takeaway', label: 'Mang đi' },
            { k: 'delivery', label: 'Giao hàng' },
          ].map((s) => (
            <button key={s.k} className={`chip ${type === s.k ? 'active' : ''}`} onClick={() => setType(s.k)}>
              {s.label}
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        {selected.length >= 2 && (
          <button className="btn btn-sky" onClick={() => setMergeOpen(true)}>
            <Filter size={15} /> Gộp {selected.length} hoá đơn
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Không có đơn hàng" message="Chưa có đơn nào khớp bộ lọc" icon={<ReceiptText size={26} />} />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input type="checkbox" readOnly />
                  </th>
                  <th>Mã đơn</th>
                  <th>Thời gian</th>
                  <th>Loại</th>
                  <th>Bàn</th>
                  <th>Món</th>
                  <th>Thu ngân</th>
                  <th>Thanh toán</th>
                  <th>Tổng</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o._id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selected.includes(o._id)}
                        onChange={() => toggleSelect(o._id)}
                      />
                    </td>
                    <td style={{ fontWeight: 700, fontSize: 12.5 }}>{o.orderNo}</td>
                    <td style={{ fontSize: 12.5, color: 'var(--ink-500)' }}>{formatDate(o.createdAt)}</td>
                    <td>
                      <span className="badge badge-muted">{TYPE_LABELS[o.type]}</span>
                    </td>
                    <td>{o.tableName || <span style={{ color: 'var(--ink-300)' }}>—</span>}</td>
                    <td style={{ fontSize: 12.5, maxWidth: 190 }}>
                      {o.items?.slice(0, 2).map((i) => i.name).join(', ')}
                      {o.items?.length > 2 && ` +${o.items.length - 2}`}
                    </td>
                    <td style={{ fontSize: 12.5 }}>{o.staffName}</td>
                    <td>
                      <span className="badge badge-sky">{PAYMENT_LABELS[o.paymentMethod] || '—'}</span>
                    </td>
                    <td style={{ fontWeight: 800, color: 'var(--pink-600)' }}>{formatCurrency(o.total)}</td>
                    <td>
                      <span
                        className={`badge ${
                          o.status === 'paid' ? 'badge-mint' : o.status === 'cancelled' ? 'badge-danger' : 'badge-warning'
                        }`}
                      >
                        {STATUS_LABELS[o.status]}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn btn-ghost btn-sm btn-icon"
                          title="Chi tiết"
                          onClick={() => setDetail(o)}
                        >
                          <ReceiptText size={14} />
                        </button>
                        {o.status === 'paid' && <PrintBill order={o} shop={shop} />}
                        {o.status !== 'cancelled' && (
                          <button
                            className="btn btn-ghost btn-sm btn-icon"
                            title="Chuyển bàn"
                            onClick={() => {
                              setMoveTarget({ ...o, tableId: '' });
                              setMoveOpen(true);
                            }}
                          >
                            <ArrowRightLeft size={14} />
                          </button>
                        )}
                        {o.status !== 'cancelled' && (
                          <button className="btn btn-ghost btn-sm btn-icon" title="Huỷ đơn" onClick={() => handleCancel(o)}>
                            <XCircle size={14} />
                          </button>
                        )}
                        {isAdmin && (
                          <button className="btn btn-danger btn-sm btn-icon" title="Xoá đơn" onClick={() => handleDelete(o)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Chi tiết đơn */}
      <Modal open={Boolean(detail)} title={`Đơn ${detail?.orderNo || ''}`} onClose={() => setDetail(null)}>
        {detail && (
          <>
            <div className="pay-summary">
              <div><span>Loại</span><span>{TYPE_LABELS[detail.type]}</span></div>
              <div><span>Bàn</span><span>{detail.tableName || '—'}</span></div>
              <div><span>Thu ngân</span><span>{detail.staffName}</span></div>
              <div><span>Thanh toán</span><span>{PAYMENT_LABELS[detail.paymentMethod]}</span></div>
              <div className="pay-total"><span>TỔNG</span><span>{formatCurrency(detail.total)}</span></div>
            </div>
            <div className="bill-items">
              {detail.items.map((it, idx) => (
                <div key={idx} className="bill-row">
                  <span>
                    {it.quantity}× {it.name}
                    {it.size ? ` (${it.size})` : ''}
                    {it.toppings?.length ? ` + ${it.toppings.map((t) => t.name).join(', ')}` : ''}
                  </span>
                  <b>{formatCurrency(it.total)}</b>
                </div>
              ))}
            </div>
          </>
        )}
      </Modal>

      {/* Gộp hoá đơn */}
      <Modal
        open={mergeOpen}
        title="Gộp hoá đơn"
        onClose={() => setMergeOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setMergeOpen(false)}>
              Huỷ
            </button>
            <button className="btn btn-sky" onClick={handleMerge}>
              Gộp {selected.length} đơn
            </button>
          </>
        }
      >
        <p style={{ color: 'var(--ink-500)', marginBottom: 12 }}>
          Toàn bộ món của các đơn đã chọn sẽ được gộp vào một hoá đơn. Các đơn còn lại được huỷ.
        </p>
        {orders
          .filter((o) => selected.includes(o._id))
          .map((o) => (
            <div key={o._id} className="bill-row">
              <span>{o.orderNo} • {o.tableName || TYPE_LABELS[o.type]}</span>
              <b>{formatCurrency(o.total)}</b>
            </div>
          ))}
      </Modal>

      {/* Chuyển bàn */}
      <Modal
        open={moveOpen}
        title={`Chuyển bàn cho đơn ${moveTarget?.orderNo || ''}`}
        onClose={() => setMoveOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setMoveOpen(false)}>
              Huỷ
            </button>
            <button className="btn" onClick={handleMove}>
              Chuyển bàn
            </button>
          </>
        }
      >
        <div className="field">
          <label>Bàn mới</label>
          <select
            className="select"
            value={moveTarget?.tableId || ''}
            onChange={(e) => setMoveTarget((t) => ({ ...t, tableId: e.target.value }))}
          >
            <option value="">-- Chọn bàn --</option>
            {tables
              .filter((t) => t.status === 'available' || t._id === moveTarget?.table?._id)
              .map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name} - {t.area}
                </option>
              ))}
          </select>
        </div>
      </Modal>
    </div>
  );
}