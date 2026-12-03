import { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon, Users, Plus, Pencil, Trash2, Store, KeyRound,
  QrCode, ShieldCheck, UserCircle, Save,
} from 'lucide-react';
import { userApi, settingsApi, authApi } from '../api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/text';
import Modal from '../components/Modal';

const EMPTY_USER = { username: '', password: '', fullName: '', email: '', phone: '', role: 'staff', isActive: true };
const DEFAULT_ADDRESS = '36 Hoàng Quốc Việt, Nghĩa Đô, Hà Nội';
const DEFAULT_PHONE = '0909 000 555';

export default function SettingsPage() {
  const toast = useToast();
  const { user, isAdmin } = useAuth();

  const [tab, setTab] = useState('shop');
  const [settings, setSettings] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [userModal, setUserModal] = useState(false);
  const [userForm, setUserForm] = useState(EMPTY_USER);
  const [editingId, setEditingId] = useState(null);

  const [pwdOpen, setPwdOpen] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });

  const load = async () => {
    setLoading(true);
    try {
      const s = await settingsApi.get();
      const loadedSettings = s.data || {};
      setSettings({
        ...loadedSettings,
        address: loadedSettings.address || DEFAULT_ADDRESS,
        phone: loadedSettings.phone || DEFAULT_PHONE,
      });
      if (isAdmin) {
        const u = await userApi.list();
        setUsers(u.data || []);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveSettings = async () => {
    try {
      const res = await settingsApi.update(settings);
      setSettings(res.data);
      toast.success('Đã lưu cài đặt');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveUser = async () => {
    if (!userForm.username.trim() || !userForm.fullName.trim()) {
      return toast.error('Vui lòng nhập username và họ tên');
    }
    if (!editingId && (!userForm.password || userForm.password.length < 6)) {
      return toast.error('Mật khẩu phải có ít nhất 6 ký tự');
    }
    try {
      if (editingId) {
        const payload = { ...userForm };
        if (!payload.password) delete payload.password;
        await userApi.update(editingId, payload);
        toast.success('Đã cập nhật tài khoản');
      } else {
        await userApi.create(userForm);
        toast.success('Đã tạo tài khoản');
      }
      setUserModal(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Xoá tài khoản "${u.username}"?`)) return;
    try {
      await userApi.remove(u._id);
      toast.success('Đã xoá tài khoản');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const changePassword = async () => {
    if (pwdForm.newPassword.length < 6) return toast.error('Mật khẩu mới phải có ít nhất 6 ký tự');
    if (pwdForm.newPassword !== pwdForm.confirm) return toast.error('Xác nhận mật khẩu không khớp');
    try {
      await authApi.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      toast.success('Đổi mật khẩu thành công');
      setPwdOpen(false);
      setPwdForm({ currentPassword: '', newPassword: '', confirm: '' });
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
      <div className="tabs">
        <button className={`tab ${tab === 'shop' ? 'active' : ''}`} onClick={() => setTab('shop')}>
          <Store size={14} /> Thông tin quán
        </button>
        <button className={`tab ${tab === 'account' ? 'active' : ''}`} onClick={() => setTab('account')}>
          <UserCircle size={14} /> Tài khoản của tôi
        </button>
        {isAdmin && (
          <button className={`tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
            <ShieldCheck size={14} /> Phân quyền tài khoản
          </button>
        )}
      </div>

      {/* ===== THÔNG TIN QUÁN ===== */}
      {tab === 'shop' && settings && (
        <div className="card" style={{ maxWidth: 860 }}>
          <div className="card-head">
            <div className="card-title">
              <SettingsIcon size={17} /> Cài đặt hệ thống
            </div>
            {isAdmin && (
              <button className="btn" onClick={saveSettings}>
                <Save size={15} /> Lưu cài đặt
              </button>
            )}
          </div>
          <div className="card-body">
            <div className="form-grid">
              <div className="field">
                <label>Tên quán</label>
                <input
                  className="input"
                  value={settings.shopName}
                  disabled={!isAdmin}
                  onChange={(e) => setSettings({ ...settings, shopName: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Khẩu hiệu</label>
                <input
                  className="input"
                  value={settings.tagline}
                  disabled={!isAdmin}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                />
              </div>
              <div className="field span-2">
                <label>Địa chỉ</label>
                <input
                  className="input"
                  value={settings.address}
                  placeholder="36 Hoàng Quốc Việt, Nghĩa Đô, Hà Nội"
                  disabled={!isAdmin}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Số điện thoại</label>
                <input
                  className="input"
                  value={settings.phone}
                  placeholder="0909 000 555"
                  disabled={!isAdmin}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Email</label>
                <input
                  className="input"
                  value={settings.email}
                  disabled={!isAdmin}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Thuế suất (%)</label>
                <input
                  className="input"
                  type="number"
                  value={settings.taxRate}
                  disabled={!isAdmin}
                  onChange={(e) => setSettings({ ...settings, taxRate: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label>Chiết khấu mặc định</label>
                <input
                  className="input"
                  type="number"
                  value={settings.defaultDiscount}
                  disabled={!isAdmin}
                  onChange={(e) => setSettings({ ...settings, defaultDiscount: Number(e.target.value) })}
                />
              </div>
            </div>

            <h4 style={{ margin: '22px 0 12px', fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 7 }}>
              <QrCode size={16} /> Cấu hình VietQR
            </h4>
            <div className="form-grid">
              <div className="field">
                <label>Mã ngân hàng (NAPAS)</label>
                <input
                  className="input"
                  value={settings.vietqr?.bankCode || ''}
                  disabled={!isAdmin}
                  onChange={(e) =>
                    setSettings({ ...settings, vietqr: { ...settings.vietqr, bankCode: e.target.value } })
                  }
                />
              </div>
              <div className="field">
                <label>Số tài khoản</label>
                <input
                  className="input"
                  value={settings.vietqr?.accountNumber || ''}
                  disabled={!isAdmin}
                  onChange={(e) =>
                    setSettings({ ...settings, vietqr: { ...settings.vietqr, accountNumber: e.target.value } })
                  }
                />
              </div>
              <div className="field">
                <label>Chủ tài khoản</label>
                <input
                  className="input"
                  value={settings.vietqr?.accountName || ''}
                  disabled={!isAdmin}
                  onChange={(e) =>
                    setSettings({ ...settings, vietqr: { ...settings.vietqr, accountName: e.target.value } })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== TÀI KHOẢN CỦA TÔI ===== */}
      {tab === 'account' && (
        <div className="card" style={{ maxWidth: 700 }}>
          <div className="card-head">
            <div className="card-title">
              <UserCircle size={17} /> Thông tin tài khoản
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 20 }}>
              <div className="avatar" style={{ width: 60, height: 60, fontSize: 22 }}>
                {user?.fullName?.charAt(0)}
              </div>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>{user?.fullName}</div>
                <span className={`badge ${isAdmin ? 'badge-pink' : 'badge-sky'}`}>
                  {isAdmin ? 'Chủ quán (Admin)' : 'Nhân viên (Staff)'}
                </span>
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Username</label>
                <input className="input" value={user?.username || ''} disabled />
              </div>
              <div className="field">
                <label>Email</label>
                <input className="input" value={user?.email || ''} disabled />
              </div>
              <div className="field span-2">
                <label>Đổi mật khẩu</label>
                <button className="btn btn-ghost" onClick={() => setPwdOpen(true)}>
                  <KeyRound size={15} /> Đổi mật khẩu
                </button>
              </div>
            </div>

            <div className="info-box" style={{ marginTop: 18 }}>
              <ShieldCheck size={17} />
              <div>
                <b>Quyền của bạn</b>
                <div style={{ fontSize: 12.5, color: 'var(--ink-500)', marginTop: 3 }}>
                  {isAdmin
                    ? 'Chủ quán: toàn quyền — quản lý thực đơn, kho, xoá/sửa đơn, phân quyền tài khoản, xem báo cáo.'
                    : 'Nhân viên: tạo đơn, tính tiền, in hoá đơn. Không được xoá/sửa thực đơn, kho hay đơn hàng đã thanh toán.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== PHÂN QUYỀN ===== */}
      {tab === 'users' && (
        <div className="card">
          <div className="card-head">
            <div className="card-title">
              <Users size={17} /> Danh sách tài khoản ({users.length})
            </div>
            <button
              className="btn"
              onClick={() => {
                setUserForm(EMPTY_USER);
                setEditingId(null);
                setUserModal(true);
              }}
            >
              <Plus size={15} /> Thêm tài khoản
            </button>
          </div>
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Tài khoản</th>
                  <th>Username</th>
                  <th>Liên hệ</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th>Đăng nhập cuối</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
                        <div className="avatar" style={{ width: 34, height: 34, fontSize: 13 }}>
                          {u.fullName?.charAt(0)}
                        </div>
                        <b>{u.fullName}</b>
                      </div>
                    </td>
                    <td>{u.username}</td>
                    <td style={{ fontSize: 12.5 }}>
                      {u.email || '—'}
                      <div style={{ color: 'var(--ink-500)' }}>{u.phone || ''}</div>
                    </td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-pink' : 'badge-sky'}`}>
                        {u.role === 'admin' ? 'Admin' : 'Staff'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${u.isActive ? 'badge-mint' : 'badge-danger'}`}>
                        {u.isActive ? 'Hoạt động' : 'Đã khoá'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--ink-500)' }}>
                      {u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Chưa đăng nhập'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => {
                            setUserForm({
                              username: u.username,
                              password: '',
                              fullName: u.fullName,
                              email: u.email,
                              phone: u.phone,
                              role: u.role,
                              isActive: u.isActive,
                            });
                            setEditingId(u._id);
                            setUserModal(true);
                          }}
                        >
                          <Pencil size={13} />
                        </button>
                        <button className="btn btn-danger btn-sm btn-icon" onClick={() => deleteUser(u)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal tài khoản */}
      <Modal
        open={userModal}
        title={editingId ? 'Cập nhật tài khoản' : 'Thêm tài khoản'}
        onClose={() => setUserModal(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setUserModal(false)}>
              Huỷ
            </button>
            <button className="btn" onClick={saveUser}>
              💾 Lưu
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="field">
            <label>Username *</label>
            <input
              className="input"
              value={userForm.username}
              disabled={Boolean(editingId)}
              onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Họ tên *</label>
            <input
              className="input"
              value={userForm.fullName}
              onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
            />
          </div>
          <div className="field span-2">
            <label>{editingId ? 'Mật khẩu mới (để trống = giữ nguyên)' : 'Mật khẩu *'}</label>
            <input
              className="input"
              type="password"
              value={userForm.password}
              onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              placeholder="Tối thiểu 6 ký tự"
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input
              className="input"
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Số điện thoại</label>
            <input
              className="input"
              value={userForm.phone}
              onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Vai trò</label>
            <select
              className="select"
              value={userForm.role}
              onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
            >
              <option value="staff">Staff - Nhân viên</option>
              <option value="admin">Admin - Chủ quán</option>
            </select>
          </div>
          <div className="field">
            <label>Trạng thái</label>
            <select
              className="select"
              value={String(userForm.isActive)}
              onChange={(e) => setUserForm({ ...userForm, isActive: e.target.value === 'true' })}
            >
              <option value="true">Hoạt động</option>
              <option value="false">Khoá tài khoản</option>
            </select>
          </div>
        </div>
      </Modal>

      {/* Modal đổi mật khẩu */}
      <Modal
        open={pwdOpen}
        title="Đổi mật khẩu"
        onClose={() => setPwdOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setPwdOpen(false)}>
              Huỷ
            </button>
            <button className="btn" onClick={changePassword}>
              Đổi mật khẩu
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label>Mật khẩu hiện tại</label>
            <input
              className="input"
              type="password"
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Mật khẩu mới</label>
            <input
              className="input"
              type="password"
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Xác nhận mật khẩu mới</label>
            <input
              className="input"
              type="password"
              value={pwdForm.confirm}
              onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}