# ☕ QUADRA Coffee — Hệ thống Quản lý Quán Cà Phê & Trà Sữa

Ứng dụng web fullstack quản lý toàn bộ hoạt động của quán cà phê: bán hàng (POS),
thực đơn, kho nguyên liệu, thống kê doanh thu và phân quyền tài khoản.

---

## ✨ Tính năng

| Nhóm | Mô tả |
|------|-------|
| **Bán hàng (POS)** | Chọn món trực quan, chọn size S/M/L, topping, % đá/% đường, 3 loại phục vụ (Ăn tại bàn / Mang đi / Giao hàng), chiết khấu tiền hoặc %, thanh toán Tiền mặt / Chuyển khoản / VietQR, in hoá đơn |
| **Sơ đồ bàn** | Trạng thái Trống / Có khách / Đã đặt / Cần dọn, chuyển bàn, gộp hoá đơn |
| **Thực đơn** | CRUD món theo 7 nhóm, quản lý size/topping, khai báo định lượng nguyên liệu, ẩn/hiện (tạm hết hàng) |
| **Kho & Nguyên liệu** | Tự động trừ kho khi thanh toán, hoàn kho khi huỷ, nhập/xuất kho, cảnh báo dưới mức tối thiểu |
| **Thống kê** | Doanh thu theo ngày/tháng, top món bán chạy, thu–chi & lợi nhuận ròng (biểu đồ Recharts) |
| **Phân quyền** | Admin toàn quyền; Staff chỉ order, tính tiền, in bill — không xoá/sửa món, kho, đơn đã thanh toán |

### 🔎 Tìm kiếm không dấu
Tìm món bằng tiếng Việt **có dấu hoặc không dấu** đều ra kết quả:
`"ca phe"` ≡ `"cà phê"` ≡ `"CÀ PHÊ"` → đều tìm thấy *Cà phê Sữa đá*, *Cappuccino*…

---

## 🛠 Công nghệ

**Frontend** — React 18 + Vite + React Router DOM 6
- Zustand (giỏ hàng / POS state)
- Context API (đăng nhập / người dùng / toast)
- Axios (REST client + interceptor)
- Recharts (biểu đồ), lucide-react (icon)

**Backend** — Node.js + Express 4
- Mongoose 8 (MongoDB ODM)
- JWT (jsonwebtoken) + bcryptjs
- Middleware tập trung: `protect` / `authorize` / `validate` / `errorHandler`

**Database** — MongoDB, 8 collection có quan hệ:
`User` · `Category` · `Product` (ref Category, Ingredient) · `Ingredient` ·
`Order` (ref Product, Table, User) · `Table` · `Transaction` (ref Order, User) · `Settings`

---

## 📁 Cấu trúc thư mục

```
QUADRA Coffee/
├── client/                     # Frontend (Vite + React)
│   ├── public/images/          # 42 ảnh món ăn (tải về local)
│   └── src/
│       ├── api/                # axios client + endpoint modules
│       ├── components/         # Layout, Modal, ProductOptionModal, PrintBill...
│       ├── context/            # AuthContext, ToastContext
│       ├── pages/              # Login, POS, Tables, Orders, Menu, Inventory, Stats, Settings
│       ├── store/              # cartStore.js (Zustand)
│       ├── styles/             # global.css, pos.css, pages.css
│       ├── utils/              # text.js (bỏ dấu), validate helpers
│       ├── App.jsx             # định tuyến
│       └── main.jsx
│
├── server/                     # Backend (Express)
│   ├── .env.example            # file mẫu, KHÔNG commit .env thật
│   └── src/
│       ├── config/db.js        # kết nối MongoDB
│       ├── models/             # 8 Mongoose schema
│       ├── controllers/        # xử lý nghiệp vụ
│       ├── routes/             # định tuyến RESTful
│       ├── middleware/         # auth, validate, asyncHandler, errorHandler
│       ├── utils/              # text.js (bỏ dấu), validate.js
│       ├── seed/seed.js        # nạp dữ liệu mẫu
│       └── index.js
│
├── scripts/fetch-images.js     # tải ảnh món ăn về client/public/images
└── README.md
```

---

## ⚡ Cài đặt & Chạy

### 1. Yêu cầu
- Node.js ≥ 18
- MongoDB ≥ 6.0 (bản cài đặt tại [mongodb.com](https://www.mongodb.com/try/download/community))

### 2. Cài đặt dependencies

```bash
# Backend
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env

# Frontend
cd ../client
npm install
```

### 3. Cấu hình biến môi trường (`server/.env`)

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/quadra_coffee
JWT_SECRET=your_long_random_secret_here
JWT_EXPIRES_IN=7d
```

> 🔒 `.env` đã nằm trong `.gitignore` — **không bao giờ** commit file này.
> Trên production hãy đặt `JWT_SECRET` thành chuỗi ngẫu nhiên dài.

### 4. Nạp dữ liệu mẫu

```bash
cd server
npm run seed
```

Tạo: 42 món ăn · 7 danh mục · 32 nguyên liệu · 16 bàn · 3 tài khoản.

### 5. Chạy trên VS Code

**Cách nhanh nhất (1 thao tác):**

Nhấn <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> → gõ `Tasks: Run Task` →
chọn **QUADRA: Chạy TẤT CẢ (Mongo + API + Web)**.

Lệnh này sẽ:
1. Kiểm tra & khởi động MongoDB (portable trong `.mongo/`) nếu chưa chạy
2. Khởi động API Express (`http://localhost:5000`)
3. Khởi động Vite web (`http://localhost:5173`)
4. Tự mở trình duyệt vào trang đăng nhập

> 💡 Script tương đương nếu bạn muốn chạy ngoài VS Code: **double-click `scripts\start-all.bat`**

**Cách dùng Debug (F5) — có breakpoint, hot-reload, code server:**

<kbd>F5</kbd> → chọn **QUADRA Coffee: Server + Client**.

Cấu hình nằm ở `.vscode/launch.json`:
- `Server (nodemon)` — chạy `server/src/index.js` qua nodemon (tự restart khi sửa code)
- `Client (Vite)` — chạy Vite dev server
- `QUADRA Coffee: Server + Client` — compound, chạy cả hai cùng lúc, dừng cả hai khi stop

> ⚠️ Nhớ chạy MongoDB trước. Nếu chưa, dùng Task
> **QUADRA: Chạy MongoDB** hoặc chạy `scripts\start-mongo.bat` trong Terminal.
>
> 💡 Với `F5`, MongoDB **đã được tự động bật** qua `preLaunchTask` trong `.vscode/launch.json`.

**Chạy thủ công (3 terminal):**

```bash
# Terminal 1 — MongoDB
scripts\start-mongo.bat

# Terminal 2 — API (http://localhost:5000)
cd server && npm run dev

# Terminal 3 — Web (http://localhost:5173)
cd client && npm run dev
```

Mở trình duyệt → `http://localhost:5173`

> ⚠️ **Đừng đóng Terminal** đang chạy `npm run dev` — đóng là service tắt và trình duyệt
> báo *"Network connection is abnormal / server has lost response"*. Khi đó chạy lại
> `scripts\start-all.bat` là xong.

> 💡 `scripts/start-mongo.bat` chạy MongoDB 8.0 portable nằm trong thư mục `.mongo/`
> (đã git-ignore). Nếu bạn dùng MongoDB cài sẵn trên máy hoặc Atlas thì bỏ qua bước này
> và chỉnh `MONGO_URI` trong `server/.env`.

### 🐞 Gặp lỗi "Network connection is abnormal"

Trình duyệt báo lỗi này nghĩa là **một trong 3 tiến trình đã tắt**. Kiểm tra nhanh:

```powershell
netstat -ano | findstr "27017 5000 5173"
```

| Port | Dịch vụ | Nếu trống → chạy lại |
|------|----------|----------------------|
| `27017` | MongoDB | `scripts\start-mongo.bat` |
| `5000` | API Express | `cd server; npm run dev` |
| `5173` | Web Vite | `cd client; npm run dev` |

Hoặc chạy `scripts\start-all.bat` để bật lại tất cả.

> 🔁 **Mẹo:** `scripts\start-all.bat` có thể chạy lại bất cứ lúc nào — nó tự kiểm tra
> port nào đã chạy và chỉ khởi động phần còn thiếu. Không sợ "chạy trùng".

### 🔑 Tài khoản mẫu

| Vai trò | Username | Mật khẩu | Quyền |
|---------|----------|----------|-------|
| Admin (Chủ quán) | `admin` | `admin123` | Toàn quyền |
| Staff (Nhân viên) | `staff` | `staff123` | Order, tính tiền, in bill |

---

## 🌐 REST API

| Method | Endpoint | Mô tả | Quyền |
|--------|----------|-------|-------|
| POST | `/api/auth/login` | Đăng nhập (JWT) | Công khai |
| GET | `/api/auth/me` | Thông tin user hiện tại | Đăng nhập |
| PUT | `/api/auth/password` | Đổi mật khẩu | Đăng nhập |
| GET | `/api/products?search=&category=` | Danh sách món (tìm kiếm không dấu) | Đăng nhập |
| POST/PUT/DELETE | `/api/products[/:id]` | CRUD món | **Admin** |
| PATCH | `/api/products/:id/toggle` | Ẩn/hiện món | **Admin** |
| GET/POST/PUT/DELETE | `/api/categories[/:id]` | Nhóm món | Ghi: **Admin** |
| GET | `/api/orders?status=&type=&search=` | Danh sách đơn | Đăng nhập |
| POST | `/api/orders` | Tạo đơn (POS) | Đăng nhập |
| POST | `/api/orders/:id/pay` | Thanh toán + trừ kho + ghi doanh thu | Đăng nhập |
| POST | `/api/orders/:id/cancel` | Huỷ đơn + hoàn kho | Đăng nhập |
| POST | `/api/orders/:id/move` | Chuyển bàn | Đăng nhập |
| POST | `/api/orders/merge` | Gộp hoá đơn | Đăng nhập |
| DELETE | `/api/orders/:id` | Xoá đơn | **Admin** |
| GET/POST/PUT/DELETE | `/api/ingredients[/:id]` | Nguyên liệu | Ghi: **Admin** |
| POST | `/api/ingredients/:id/adjust` | Nhập/xuất kho | **Admin** |
| GET | `/api/ingredients/alerts/low-stock` | Cảnh báo tồn kho thấp | Đăng nhập |
| GET/POST/PUT/DELETE | `/api/tables[/:id]` | Bàn | Ghi: **Admin** |
| GET | `/api/stats/dashboard` | Tổng quan | Đăng nhập |
| GET | `/api/stats/revenue?from=&to=` | Doanh thu theo ngày/tháng | Đăng nhập |
| GET | `/api/stats/top-products` | Top món bán chạy | Đăng nhập |
| GET | `/api/stats/finance` | Thu – chi & lợi nhuận | Đăng nhập |
| GET/POST/PUT/DELETE | `/api/transactions[/:id]` | Giao dịch thu chi | **Admin** |
| GET/POST/PUT/DELETE | `/api/users[/:id]` | Tài khoản | **Admin** |
| GET/PUT | `/api/settings` | Cài đặt quán | Ghi: **Admin** |

**Status code chuẩn:** `200` thành công · `201` tạo mới · `400` dữ liệu sai ·
`401` chưa xác thực · `403` không đủ quyền · `404` không tìm thấy · `409` trùng lặp · `500` lỗi server.

---

## 🎨 Giao diện

Tông pastel nhẹ (hồng pastel / trắng / xanh pastel) — hiện đại, tối giản,
bố cục khoa học, thao tác nhanh dành cho POS. Responsive đầy đủ desktop / tablet / mobile.

---

## 📸 Ảnh món ăn

42 ảnh được tải về `client/public/images/` để hoạt động offline.
Chạy lại `node scripts/fetch-images.js` nếu cần làm mới.

---

## 🔐 Bảo mật

- Mật khẩu hash bằng **bcrypt** (salt 10 rounds)
- **JWT** xác thực + phân quyền theo role ở tầng middleware
- Validation tập trung, error handler trả về JSON thống nhất
- `.env` bị git-ignore; dùng `.env.example` cho repo
- Kiểm tra "tài khoản admin cuối cùng" trước khi xoá/khoá

---

## 📝 Ghi chú Git

```bash
git init
git add .
git commit -m "feat(setup): khởi tạo dự án QUADRA Coffee fullstack"
```

Quy ước commit: `feat|fix|refactor|docs|style(scope): mô tả ngắn`.


## Bổ sung tính năng (02/12/2026)

- Đa ngôn ngữ giao diện: Tiếng Việt, English, 中文, 한국어, 日本語. Ngôn ngữ được lưu trong trình duyệt (`localStorage`).
- Quản lý Voucher: tạo mã giảm theo phần trăm hoặc số tiền, đặt giá trị đơn tối thiểu, bật/tắt và xóa mã.
- POS: kiểm tra mã voucher trước khi áp dụng; máy chủ kiểm tra lại điều kiện khi tạo đơn và ghi nhận lượt sử dụng khi thanh toán thành công.
- API mới: `/api/vouchers` (danh sách, tạo, cập nhật trạng thái, xóa, kiểm tra voucher).
#   B T L - W E B -  
 