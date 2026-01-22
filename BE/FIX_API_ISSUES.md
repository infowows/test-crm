# 🔧 Fix Backend API Issues

## ✅ Những gì đã được sửa

### 1. **Thêm Models Thiếu**

Tạo các model cho tables frontend gọi:

- ✅ `KHTN` (Knowledge/Field)
- ✅ `NGUON_KH` (Customer Source)
- ✅ `GIAOVIEC` (Tasks)
- ✅ `PHANLOAI_KH` (Customer Classification)
- ✅ `PHANLOAI_HH` (Product Classification)

### 2. **Update tableController.js**

Thêm các models vào `modelMap` để backend có thể xử lý requests cho các tables này.

### 3. **Update Seed Script**

Seed dữ liệu cho tất cả tables:

- Users: 3
- Customers: 3
- Departments: 4
- Positions: 4
- Menu Items: 6
- **KHTN: 3** ✨ NEW
- **NGUON_KH: 4** ✨ NEW
- **PHANLOAI_KH: 3** ✨ NEW
- **PHANLOAI_HH: 3** ✨ NEW
- **GIAOVIEC: 3** ✨ NEW
- **KEHOACH_CSKH: 1** ✨ NEW

---

## 🚀 Hướng Dẫn Thực Hiện

### Step 1: Chạy Seed Script

```bash
cd D:\WOWS\BE
npm run seed
```

**Output dự kiến:**

```
✅ Connected to MongoDB
🗑️ Cleared existing collections
✅ Seeded 4 departments
✅ Seeded 4 positions
✅ Seeded 3 users
✅ Seeded 3 customers
✅ Seeded 6 menu items
✅ Seeded 3 KHTN
✅ Seeded 4 NGUON_KH
✅ Seeded 3 PHANLOAI_KH
✅ Seeded 3 PHANLOAI_HH
✅ Seeded 3 tasks (GIAOVIEC)
✅ Seeded 1 care plan

✨ ✨ ✨ Database seeded successfully! ✨ ✨ ✨
```

### Step 2: Khởi Động Backend

```bash
npm run dev
```

Backend sẽ chạy tại `http://localhost:5000`

### Step 3: Reload Frontend

Mở browser console (F12) và reload (F5) frontend `http://localhost:3000`

---

## 🔍 Kiểm Tra Kết Quả

Trong browser console, bạn sẽ thấy:

```
✅ [FE API] 200 http://localhost:5000/api/KHTN/Action
   Response: {success: true, message: 'Success', data: Array(3)}

✅ [FE API] 200 http://localhost:5000/api/NGUON_KH/Action
   Response: {success: true, message: 'Success', data: Array(4)}

✅ [FE API] 200 http://localhost:5000/api/MENU_ICONS/Action
   Response: {success: true, message: 'Success', data: Array(6)}

✅ [FE API] 200 http://localhost:5000/api/DSNV/Action
   Response: {success: true, message: 'Success', data: Array(3)}
```

---

## ⚠️ Nếu Vẫn Có Lỗi

### 1. 404 Error Vẫn Xuất Hiện

```bash
# Restart backend
npm run dev
```

### 2. Empty Data (Array(0))

```bash
# Chạy lại seed script
npm run seed

# Sau đó restart backend
npm run dev
```

### 3. MongoDB Connection Error

Kiểm tra:

- `.env` file có `DB_URI` đúng
- IP whitelist trong MongoDB Atlas
- Terminal logs khi chạy seed

---

## 📋 API Endpoints Được Support

| Table        | Status | Notes                         |
| ------------ | ------ | ----------------------------- |
| DSNV         | ✅     | Users/Employees               |
| DSKH         | ✅     | Customers                     |
| MENU_ICONS   | ✅     | Menu Items                    |
| KEHOACH_CSKH | ✅     | Care Plans                    |
| KHTN         | ✅     | NEW - Knowledge/Field         |
| NGUON_KH     | ✅     | NEW - Customer Source         |
| GIAOVIEC     | ✅     | NEW - Tasks                   |
| PHANLOAI_KH  | ✅     | NEW - Customer Classification |
| PHANLOAI_HH  | ✅     | NEW - Product Classification  |

---

## 🧹 Lưu Ý

**Về Button Nesting Error:**
Lỗi này là do HTML structure ở MainLayout.js có `<button>` nằm bên trong `<button>`. Cần fix ở frontend component (không phải backend).

```html
<!-- ❌ SAI -->
<button>
  <button>Click me</button>
</button>

<!-- ✅ ĐÚNG -->
<button>Click me</button>
```

Nếu muốn fix, hãy check file [src/layouts/MainLayout.js](WOWS-CRM-WEBAPP/src/layouts/MainLayout.js) dòng 58.

---

**Giờ chạy `npm run seed` để nhập dữ liệu vào MongoDB!** 🚀
