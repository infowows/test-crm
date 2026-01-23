# 🚀 WOWS-CRM-WEBAPP

Hệ thống quản lý quan hệ khách hàng (CRM) toàn diện, được xây dựng bằng React và AppSheet API.

---

## 📖 Tài liệu Hướng dẫn

### Dành cho Người mới:
- 📘 **[HƯỚNG DẪN BẮT ĐẦU](./HUONG_DAN_BAT_DAU.md)** - Hướng dẫn cài đặt và làm quen với dự án
- 📡 **[HƯỚNG DẪN API APPSHEET](./HUONG_DAN_API_APPSHEET.md)** - Hướng dẫn chi tiết về cấu hình và sử dụng API

### Nội dung nhanh:
- [Giới thiệu](#giới-thiệu)
- [Cài đặt nhanh](#cài-đặt-nhanh)
- [Công nghệ](#công-nghệ-sử-dụng)
- [Tính năng](#tính-năng-chính)
- [Scripts](#available-scripts)

---

## 🎯 Giới thiệu

**WOWS-CRM-WEBAPP** là hệ thống CRM giúp doanh nghiệp quản lý:

- 👥 **Khách hàng**: Theo dõi khách hàng tiềm năng, lịch sử chăm sóc
- 📝 **Hợp đồng**: Quản lý báo giá, hợp đồng, phụ lục
- 💰 **Tài chính**: Thanh toán, công nợ, hóa đơn VAT
- 📦 **Hàng hóa**: Danh mục sản phẩm, dịch vụ
- 🗺️ **Bản đồ**: Hiển thị vị trí khách hàng

---

## ⚡ Cài đặt Nhanh

### 1. Cài đặt Dependencies

```bash
npm install
# hoặc nếu gặp lỗi:
npm install --legacy-peer-deps
```

### 2. Cấu hình môi trường

Tạo file `.env` trong thư mục gốc:

```env
REACT_APP_APP_ID=your-appsheet-app-id
REACT_APP_ACCESS_KEY=your-appsheet-access-key
REACT_APP_REGION=www
```

> 📖 Xem hướng dẫn chi tiết tại [HUONG_DAN_API_APPSHEET.md](./HUONG_DAN_API_APPSHEET.md)

### 3. Chạy ứng dụng

```bash
npm start
```

Mở [http://localhost:3000](http://localhost:3000) để xem ứng dụng.

---

## 🛠️ Công nghệ Sử dụng

### Core:
- **React 18** - UI Library
- **React Router v6** - Routing
- **Tailwind CSS** - Styling
- **Shadcn UI** - Component Library

### Backend & Data:
- **AppSheet API** - Backend chính
- **Firebase** - File storage
- **React Query** - Data fetching

### Maps & Charts:
- **Leaflet** - Interactive maps
- **Recharts** - Charts & analytics
- **Chart.js** - Data visualization

### Utilities:
- **xlsx** - Excel processing
- **jspdf** - PDF export
- **react-toastify** - Notifications
- **date-fns** - Date utilities

---

## 🎨 Tính năng Chính

### 1. Quản lý Khách hàng
- Khách hàng tiềm năng (KHTN)
- Bản đồ khách hàng với Leaflet
- Kế hoạch chăm sóc khách hàng
- Lịch sử tương tác

### 2. Báo giá & Hợp đồng
- Tạo và quản lý báo giá
- Quản lý hợp đồng
- Phụ lục hợp đồng
- In ấn và xuất PDF

### 3. Tài chính
- Đề nghị thanh toán
- Lịch sử thanh toán
- Hóa đơn VAT
- Theo dõi công nợ

### 4. Hàng hóa - Dịch vụ
- Phân loại hàng hóa
- Danh mục sản phẩm
- Quản lý giá

### 5. Quản trị Hệ thống
- Quản lý người dùng
- Phân quyền chi tiết
- Phòng ban & chức vụ
- Hướng dẫn sử dụng

---

## 📜 Available Scripts

### `npm start`
Chạy ứng dụng ở chế độ development.
- Mở [http://localhost:3000](http://localhost:3000)
- Hot reload khi có thay đổi

### `npm test`
Chạy test suite.

### `npm run build`
Build ứng dụng production vào thư mục `build/`.
- Tối ưu hóa performance
- Minify code
- Hash filenames

### `npm run eject`
⚠️ **Cảnh báo**: Thao tác một chiều, không thể hoàn tác!

Eject để có toàn quyền kiểm soát cấu hình webpack, Babel, ESLint.

---

## 📁 Cấu trúc Dự án

```
WOWS-CRM-WEBAPP/
├── public/              # Static files
├── src/
│   ├── components/      # Reusable components
│   ├── config/          # Configuration files
│   ├── pages/           # Page components
│   ├── routes/          # Route definitions
│   ├── utils/           # Utility functions
│   ├── App.js           # Root component
│   └── index.js         # Entry point
├── .env                 # Environment variables
├── package.json         # Dependencies
└── tailwind.config.js   # Tailwind config
```

---

## 🔧 Cấu hình

### Biến môi trường (.env)

| Biến | Mô tả | Bắt buộc |
|------|-------|----------|
| `REACT_APP_APP_ID` | AppSheet App ID | ✅ |
| `REACT_APP_ACCESS_KEY` | AppSheet Access Key | ✅ |
| `REACT_APP_REGION` | AppSheet Region | ✅ |
| `REACT_APP_CLOUD_NAME` | Cloudinary Cloud Name | ⚠️ |
| `REACT_APP_GOOGLE_MAPS_API_KEY` | Google Maps API Key | ⚠️ |

> 📖 Chi tiết tại [HUONG_DAN_API_APPSHEET.md](./HUONG_DAN_API_APPSHEET.md)

---

## 🚀 Deployment

### Build Production:

```bash
npm run build
```

### Deploy lên hosting:

Build folder có thể deploy lên:
- **Vercel** (khuyến nghị)
- **Netlify**
- **Firebase Hosting**
- **GitHub Pages**

Xem thêm: [Create React App Deployment](https://facebook.github.io/create-react-app/docs/deployment)

---

## 🐛 Troubleshooting

### Lỗi thường gặp:

#### 1. Module not found
```bash
npm install --legacy-peer-deps
```

#### 2. Port 3000 đã được sử dụng
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

#### 3. API 401 Unauthorized
- Kiểm tra `REACT_APP_ACCESS_KEY` trong `.env`
- Tạo lại Access Key từ AppSheet

> 📖 Xem thêm tại [HUONG_DAN_BAT_DAU.md](./HUONG_DAN_BAT_DAU.md#10-troubleshooting)

---

## 📚 Tài liệu Tham khảo

### Tài liệu Dự án:
- [Hướng dẫn Bắt đầu](./HUONG_DAN_BAT_DAU.md)
- [Hướng dẫn API AppSheet](./HUONG_DAN_API_APPSHEET.md)

### Tài liệu Bên ngoài:
- [React Documentation](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [AppSheet API](https://support.google.com/appsheet/answer/10105769)
- [Shadcn UI](https://ui.shadcn.com/)

---

## 👥 Đóng góp

Để đóng góp vào dự án:

1. Fork repository
2. Tạo branch mới (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Tạo Pull Request

---

## 📄 License

Dự án này thuộc quyền sở hữu của **WOWS Team**.

---

## 📞 Liên hệ & Hỗ trợ

Nếu gặp vấn đề hoặc cần hỗ trợ:

1. Đọc tài liệu hướng dẫn
2. Kiểm tra phần Troubleshooting
3. Liên hệ team leader
4. Tạo issue trong repository

---

**🎉 Chúc bạn làm việc hiệu quả với WOWS-CRM-WEBAPP!**

*Cập nhật lần cuối: 21/01/2026*
