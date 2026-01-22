# Cách Khắc Phục: No Data Issue

## Vấn Đề

Frontend gọi API thành công (200) nhưng data trả về là empty array `[]`

## Nguyên Nhân

MongoDB chưa có dữ liệu trong các collection

## Giải Pháp

### 1. Chạy Seed Script (Cách nhanh nhất)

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

✨ ✨ ✨ Database seeded successfully! ✨ ✨ ✨

📊 Summary:
   - Users: 3
   - Customers: 3
   - Departments: 4
   - Positions: 4
   - Menu Items: 6
```

### 2. Sau khi seed, khởi động backend

```bash
npm run dev
```

### 3. Reload frontend (F5)

Giờ sẽ thấy dữ liệu:

```
✅ [FE API] 200 http://localhost:5000/api/MENU_ICONS/Action
   Response: {success: true, message: 'Success', data: Array(6)}
```

## Chi Tiết Dữ Liệu Được Seed

### Users (3 người)

- **admin** / admin123 (Manager - IT)
- **sales1** / sales123 (Staff - Sales)
- **marketing1** / marketing123 (Manager - Marketing)

### Customers (3 công ty)

- Company A (Corporation)
- Company B (SME)
- Company C (Startup)

### Menu Items (6 item)

- Dashboard
- Customers
- Quotations
- Contracts
- Invoices
- Reports

### Departments (4)

- Sales
- Marketing
- IT
- HR

### Positions (4)

- Manager
- Staff
- Director
- Executive

## Lần Sau Nếu Muốn Reset Dữ Liệu

Chỉ cần chạy lại:

```bash
npm run seed
```

Script sẽ xóa toàn bộ dữ liệu cũ và insert dữ liệu mới.

## Debug Console Logs

Backend sẽ log chi tiết:

```
📥 [BE API] POST /api/MENU_ICONS/Action
   Action: Find
   📊 Table: MENU_ICONS, Action: Find
   🔍 Finding records...
      📋 Query: {}
      📊 Result count: 6
   ✨ Found 6 records
✅ [BE API] 200 POST /api/MENU_ICONS/Action (12ms)
```

Nếu vẫn không có dữ liệu, check:

1. MongoDB Atlas connection (kiểm tra IP whitelist)
2. DB_URI trong .env file
3. Terminal logs khi chạy seed script
