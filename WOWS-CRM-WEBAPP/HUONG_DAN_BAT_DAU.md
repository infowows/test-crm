# 🚀 Hướng dẫn Bắt đầu - Dự án WOWS-CRM-WEBAPP

Chào mừng bạn đến với dự án **WOWS-CRM-WEBAPP**! Tài liệu này sẽ giúp bạn thiết lập và bắt đầu làm việc với dự án một cách nhanh chóng.

---

## 📋 Mục lục

1. [Giới thiệu Dự án](#1-giới-thiệu-dự-án)
2. [Yêu cầu Hệ thống](#2-yêu-cầu-hệ-thống)
3. [Cài đặt Dự án](#3-cài-đặt-dự-án)
4. [Cấu trúc Thư mục](#4-cấu-trúc-thư-mục)
5. [Công nghệ Sử dụng](#5-công-nghệ-sử-dụng)
6. [Chạy Dự án](#6-chạy-dự-án)
7. [Các Tính năng Chính](#7-các-tính-năng-chính)
8. [Hướng dẫn Phát triển](#8-hướng-dẫn-phát-triển)
9. [Tài liệu Liên quan](#9-tài-liệu-liên-quan)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Giới thiệu Dự án

**WOWS-CRM-WEBAPP** là hệ thống quản lý quan hệ khách hàng (CRM), được xây dựng để:

- 📊 **Quản lý Khách hàng**: Theo dõi khách hàng tiềm năng, lịch sử chăm sóc
- 📝 **Báo giá & Hợp đồng**: Quản lý quy trình từ báo giá đến ký kết hợp đồng
- 💰 **Tài chính**: Theo dõi thanh toán, công nợ, hóa đơn VAT
- 📦 **Hàng hóa**: Quản lý danh mục sản phẩm, dịch vụ
- 👥 **Nhân sự**: Quản lý người dùng, phòng ban, phân quyền
- 🗺️ **Bản đồ**: Hiển thị vị trí khách hàng trên bản đồ

---

## 2. Yêu cầu Hệ thống

### Phần mềm cần thiết:

- **Node.js**: Phiên bản 14.x trở lên ([Tải tại đây](https://nodejs.org/))
- **npm**: Đi kèm với Node.js (hoặc yarn)
- **Git**: Để quản lý source code
- **Code Editor**: Visual Studio Code (khuyến nghị)

### Kiểm tra phiên bản:

```bash
node --version    # Nên >= v14.0.0
npm --version     # Nên >= 6.0.0
```

---

## 3. Cài đặt Dự án

### Bước 1: Clone hoặc mở dự án

Nếu bạn đã có source code, mở terminal tại thư mục dự án:

```bash
cd d:\react\WOWS-CRM-WEBAPP
```

### Bước 2: Cài đặt Dependencies

```bash
npm install
```

**Lưu ý:** Nếu gặp lỗi dependency conflict, sử dụng:

```bash
npm install --legacy-peer-deps
```

### Bước 3: Cấu hình môi trường

Tạo file `.env` trong thư mục gốc (nếu chưa có):

```bash
# App Configuration
REACT_APP_APP_ID=....
REACT_APP_ACCESS_KEY=....
REACT_APP_REGION=www

# Auth Configuration
REACT_APP_TOKEN_DURATION=....

# Upload Configuration
REACT_APP_CLOUD_NAME=....
REACT_APP_UPLOAD_PRESET=....
REACT_APP_MAX_UPLOAD_SIZE=5242880
REACT_APP_IMGBB_URL=https://api.imgbb.com/1/upload
REACT_APP_IMGBB_API_KEY=....

# Google Maps
REACT_APP_GOOGLE_MAPS_API_KEY=....

# Build Configuration
DISABLE_ESLINT_PLUGIN=true
GENERATE_SOURCEMAP=false
```

**⚠️ Quan trọng:** File `.env` chứa thông tin nhạy cảm, không được commit lên Git!

---

## 4. Cấu trúc Thư mục

```
WOWS-CRM-WEBAPP/
├── public/                    # Tài nguyên tĩnh
│   ├── index.html            # HTML template chính
│   ├── icons/                # Icons cho menu
│   └── ...
├── src/                      # Source code chính
│   ├── components/           # Components tái sử dụng
│   │   ├── ui/              # UI components (Button, Input, Modal...)
│   │   └── ...
│   ├── config/              # Cấu hình hệ thống
│   │   ├── config.js        # Cấu hình API, routes
│   │   └── menuConfig.js    # Cấu hình menu và phân quyền
│   ├── pages/               # Các trang màn hình
│   │   ├── Dashboard.js     # Trang chủ
│   │   ├── KHTN.js          # Quản lý khách hàng tiềm năng
│   │   ├── HopDongManagement.js
│   │   └── ...
│   ├── routes/              # Định nghĩa routing
│   │   └── index.js         # Routes chính
│   ├── utils/               # Utilities
│   │   ├── authUtils.js     # Xử lý API, authentication
│   │   ├── mapUtils.js      # Utilities cho bản đồ
│   │   └── ...
│   ├── App.js               # Root component
│   ├── index.js             # Entry point
│   └── index.css            # Global styles
├── .env                     # Biến môi trường (KHÔNG commit)
├── package.json             # Dependencies
├── tailwind.config.js       # Cấu hình Tailwind CSS
└── README.md                # Tài liệu dự án
```

---

## 5. Công nghệ Sử dụng

### Frontend Framework:
- **React 18**: Library UI chính
- **React Router v6**: Điều hướng trang

### Styling:
- **Tailwind CSS**: Utility-first CSS framework
- **Shadcn UI**: Component library (Radix UI)
- **Material UI Icons**: Icons

### State Management & Data:
- **React Query**: Quản lý server state
- **Axios**: HTTP client (nếu cần)

### Backend/Database:
- **AppSheet API**: Backend chính (Google Sheets)
- **Firebase**: Storage cho file upload

### Maps & Charts:
- **Leaflet**: Bản đồ tương tác
- **Recharts**: Biểu đồ báo cáo
- **Chart.js**: Biểu đồ thống kê

### Utilities:
- **xlsx**: Xử lý Excel
- **jspdf**: Xuất PDF
- **react-to-print**: In ấn
- **react-toastify**: Thông báo
- **date-fns**: Xử lý ngày tháng

---

## 6. Chạy Dự án

### Development Mode:

```bash
npm start
```

Ứng dụng sẽ chạy tại: **http://localhost:3000**

### Build Production:

```bash
npm run build
```

Build files sẽ được tạo trong thư mục `build/`

### Run Tests:

```bash
npm test
```

---

## 7. Các Tính năng Chính

### 7.1. Quản lý Khách hàng
- **Khách hàng tiềm năng (KHTN)**: `/khtn`
- **Bản đồ khách hàng**: `/customer-map`
- **Kế hoạch chăm sóc**: `/kehoachcskh`

### 7.2. Báo giá & Hợp đồng
- **Báo giá**: `/baogia`
- **Hợp đồng**: `/hopdong`
- **Phụ lục hợp đồng**: `/phuluchopdong`

### 7.3. Thanh toán
- **Đề nghị thanh toán**: `/denghithanhtoan`
- **Lịch sử thanh toán**: `/lichsuthanhtoan`
- **Hóa đơn VAT**: `/hoadonvat`

### 7.4. Hàng hóa - Dịch vụ
- **Phân loại hàng hóa**: `/phanloaihanghoa`
- **Danh mục hàng hóa**: `/dmhh`

### 7.5. Quản trị
- **Người dùng**: `/nguoidung`
- **Phòng ban**: `/phongban`
- **Chức vụ**: `/chucvu`

---

## 8. Hướng dẫn Phát triển

### 8.1. Thêm một Page mới

**Bước 1:** Tạo file page trong `src/pages/`

```javascript
// src/pages/NewFeature.js
import React from 'react';

function NewFeature() {
    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold">Tính năng mới</h1>
        </div>
    );
}

export default NewFeature;
```

**Bước 2:** Đăng ký route trong `src/routes/index.js`

```javascript
import NewFeature from '../pages/NewFeature';

export const protectedRoutes = [
    // ... các routes khác
    { path: '/new-feature', element: <NewFeature /> },
];
```

**Bước 3:** Thêm vào menu (nếu cần) trong `src/config/menuConfig.js`

```javascript
export const menuItems = [
    // ... các menu khác
    {
        id: 'new_feature',
        text: 'Tính năng mới',
        icon: Star,
        path: '/new-feature',
        description: 'Mô tả tính năng',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 9,
        groupName: "6. Danh mục",
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    }
];
```

### 8.2. Gọi API

```javascript
import authUtils from '../utils/authUtils';

// Lấy dữ liệu
const loadData = async () => {
    try {
        const result = await authUtils.apiRequest('TABLE_NAME', 'Find', {});
        console.log(result);
    } catch (error) {
        console.error('Lỗi:', error);
    }
};

// Thêm dữ liệu
const addData = async (data) => {
    try {
        await authUtils.apiRequest('TABLE_NAME', 'Add', {
            Rows: [data]
        });
    } catch (error) {
        console.error('Lỗi:', error);
    }
};
```

### 8.3. Styling với Tailwind

```jsx
<div className="p-6 bg-white rounded-lg shadow-md">
    <h1 className="text-2xl font-bold text-gray-800 mb-4">
        Tiêu đề
    </h1>
    <button className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">
        Click me
    </button>
</div>
```

### 8.4. Sử dụng Components

```javascript
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

function MyComponent() {
    return (
        <div>
            <Input placeholder="Nhập tên..." />
            <Button variant="primary">Lưu</Button>
        </div>
    );
}
```

---

## 9. Tài liệu Liên quan

### Tài liệu trong dự án:
- 📘 **[HUONG_DAN_API_APPSHEET.md](./HUONG_DAN_API_APPSHEET.md)**: Hướng dẫn chi tiết về API AppSheet
- 📄 **[README.md](./README.md)**: Tài liệu tổng quan dự án

### Tài liệu bên ngoài:
- [React Documentation](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [AppSheet API](https://support.google.com/appsheet/answer/10105769)
- [Shadcn UI](https://ui.shadcn.com/)
- [Leaflet Maps](https://leafletjs.com/)

---

## 10. Troubleshooting

### ❌ Lỗi: "Module not found"

```bash
npm install
# hoặc
npm install --legacy-peer-deps
```

### ❌ Lỗi: "Port 3000 already in use"

```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Hoặc chạy trên port khác
PORT=3001 npm start
```

### ❌ Lỗi: "Cannot read .env variables"

1. Kiểm tra file `.env` có tồn tại không
2. Các biến phải bắt đầu bằng `REACT_APP_`
3. Restart server sau khi sửa `.env`

```bash
# Dừng server (Ctrl+C)
npm start
```

### ❌ Lỗi API 401 Unauthorized

1. Kiểm tra `REACT_APP_ACCESS_KEY` trong `.env`
2. Kiểm tra `REACT_APP_APP_ID`
3. Tạo lại Access Key từ AppSheet nếu cần

### ❌ Lỗi: "Firebase not configured"

Kiểm tra file `src/firebaseConfig.js` có đầy đủ cấu hình Firebase không.

---

## 🎯 Checklist cho Người mới

- [ ] Đã cài đặt Node.js và npm
- [ ] Đã clone/download source code
- [ ] Đã chạy `npm install` thành công
- [ ] Đã tạo file `.env` với đầy đủ thông tin
- [ ] Đã chạy `npm start` và mở được http://localhost:3000
- [ ] Đã đọc qua cấu trúc thư mục
- [ ] Đã đọc hướng dẫn API AppSheet
- [ ] Đã test đăng nhập vào hệ thống
- [ ] Đã hiểu cách thêm page mới
- [ ] Đã biết cách gọi API

---

## 📞 Hỗ trợ

Nếu gặp vấn đề, hãy:

1. Kiểm tra lại các bước trong tài liệu
2. Xem phần Troubleshooting
3. Liên hệ team leader hoặc người hướng dẫn
4. Tạo issue trong Git repository (nếu có)

---

**🎉 Chúc bạn làm việc hiệu quả với dự án WOWS-CRM-WEBAPP!**

*Cập nhật lần cuối: 21/01/2026*
