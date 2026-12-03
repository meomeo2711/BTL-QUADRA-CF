
import { useEffect, useState } from 'react';
import { Plus, Ticket, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import { voucherApi } from '../api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency } from '../utils/text';

const EMPTY = { code: '', type: 'PERCENT', value: 10, minOrder: 50000 };

export default function VouchersPage() {
  const toast = useToast();
  const { isAdmin } = useAuth();
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try { const res = await voucherApi.list(); setItems(res.data || []); }
    catch (err) { toast.error(err.message); }
  };
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await voucherApi.create({ ...form, code: form.code.trim().toUpperCase() });
      toast.success('Đã tạo voucher');
      setForm(EMPTY); setOpen(false); load();
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };

  const toggle = async (v) => {
    try { await voucherApi.update(v._id, { active: !v.active }); load(); }
    catch (err) { toast.error(err.message); }
  };
  const remove = async (v) => {
    if (!window.confirm(t('deleteConfirm'))) return;
    try { await voucherApi.remove(v._id); toast.success('Đã xóa voucher'); load(); }
    catch (err) { toast.error(err.message); }
  };

  return <div>
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-head">
        <div className="card-title"><Ticket size={17} /> {t('vouchers')} ({items.length})</div>
        {isAdmin && <button className="btn" onClick={() => setOpen(true)}><Plus size={15}/>{t('createVoucher')}</button>}
      </div>
      <div className="card-body">
        {items.length === 0 ? <div className="empty">{t('noVoucher')}</div> : (
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>{t('voucherCode')}</th><th>{t('discountType')}</th><th>{t('discountValue')}</th><th>{t('minOrder')}</th><th>{t('used')}</th><th>{t('active')}</th>{isAdmin && <th>{t('action')}</th>}</tr></thead>
            <tbody>{items.map(v => <tr key={v._id}>
              <td><b>{v.code}</b></td>
              <td>{v.type === 'PERCENT' ? t('percent') : t('fixed')}</td>
              <td>{v.type === 'PERCENT' ? `${v.value}%` : formatCurrency(v.value)}</td>
              <td>{formatCurrency(v.minOrder)}</td><td>{v.used || 0}</td>
              <td><span className={`badge ${v.active ? 'badge-mint' : 'badge-muted'}`}>{v.active ? t('active') : t('inactive')}</span></td>
              {isAdmin && <td><div style={{ display:'flex', gap:6 }}>
                <button className="btn btn-ghost btn-sm" title={t('active')} onClick={() => toggle(v)}>{v.active ? <ToggleRight size={16}/> : <ToggleLeft size={16}/>}</button>
                <button className="btn btn-danger btn-sm" onClick={() => remove(v)}><Trash2 size={14}/></button>
              </div></td>}
            </tr>)}</tbody>
          </table></div>
        )}
      </div>
    </div>
    {open && <div className="modal-backdrop" onClick={() => setOpen(false)}>
      <form className="modal" onClick={e => e.stopPropagation()} onSubmit={save}>
        <div className="modal-head"><h3>{t('createVoucher')}</h3><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>×</button></div>
        <div className="modal-body">
          <div className="field"><label>{t('voucherCode')}</label><input className="input" required value={form.code} onChange={e => setForm({...form,code:e.target.value.toUpperCase()})} placeholder="SUMMER25"/></div>
          <div className="form-grid">
            <div className="field"><label>{t('discountType')}</label><select className="input" value={form.type} onChange={e => setForm({...form,type:e.target.value})}><option value="PERCENT">{t('percent')}</option><option value="FIXED">{t('fixed')}</option></select></div>
            <div className="field"><label>{t('discountValue')}</label><input className="input" type="number" min="1" max={form.type==='PERCENT'?100:undefined} required value={form.value} onChange={e => setForm({...form,value:Number(e.target.value)})}/></div>
          </div>
          <div className="field"><label>{t('minOrder')}</label><input className="input" type="number" min="0" value={form.minOrder} onChange={e => setForm({...form,minOrder:Number(e.target.value)})}/></div>
        </div>
        <div className="modal-foot"><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>{t('cancel')}</button><button className="btn" disabled={busy}>{t('save')}</button></div>
      </form>
    </div>}
  </div>;
}
