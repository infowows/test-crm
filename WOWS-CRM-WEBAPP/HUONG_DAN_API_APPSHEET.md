# 📡 Hướng dẫn Cấu hình Kết nối API AppSheet

## 📋 Mục lục
1. [Giới thiệu về AppSheet API](#1-giới-thiệu)
2. [Cấu trúc API trong dự án](#2-cấu-trúc-api)
3. [Cấu hình môi trường (.env)](#3-cấu-hình-môi-trường)
4. [Cách sử dụng API trong Code](#4-cách-sử-dụng-api)
5. [Các thao tác CRUD cơ bản](#5-các-thao-tác-crud)
6. [Xử lý lỗi và Debug](#6-xử-lý-lỗi)
7. [Best Practices](#7-best-practices)

---

## 1. Giới thiệu về AppSheet API

**AppSheet** là nền tảng no-code/low-code của Google cho phép tạo ứng dụng từ Google Sheets, Excel, SQL databases. Dự án này sử dụng **AppSheet API v2** để:

- ✅ Đọc dữ liệu từ các bảng (Tables)
- ✅ Thêm/Sửa/Xóa dữ liệu (CRUD operations)
- ✅ Thực hiện các Action tùy chỉnh
- ✅ Lọc và tìm kiếm dữ liệu

### Cấu trúc URL API:
```
https://www.appsheet.com/api/v2/apps/{APP_ID}/tables/{TABLE_NAME}/Action
```

---

## 2. Cấu trúc API trong Dự án

### 2.1. File cấu hình chính

#### `src/config/config.js`
File này chứa toàn bộ cấu hình API:

```javascript
const config = {
    APP_ID: process.env.REACT_APP_APP_ID,
    ACCESS_KEY: process.env.REACT_APP_ACCESS_KEY,
    REGION: process.env.REACT_APP_REGION,
    
    // API URL được tạo động
    get API_URL() {
        return `https://${this.REGION}.appsheet.com/api/v2/apps/${this.APP_ID}/tables`;
    }
};
```

#### `src/utils/authUtils.js`
File này chứa các hàm gọi API:

```javascript
class AuthUtils {
    // Hàm gọi API chính
    async apiRequest(tableName, action, data, select = {}) {
        const response = await fetch(`${config.API_URL}/${tableName}/Action`, {
            method: 'POST',
            headers: {
                'ApplicationAccessKey': config.ACCESS_KEY,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                Action: action,
                select,
                ...data
            })
        });
        return await response.json();
    }
}
```

---

## 3. Cấu hình Môi trường (.env)

### 3.1. Tạo file `.env` (nếu chưa có)

Tạo file `.env` trong thư mục gốc của dự án:

```bash
# App Configuration
REACT_APP_APP_ID=....
REACT_APP_ACCESS_KEY=.....
REACT_APP_REGION=www

# Auth Configuration
REACT_APP_TOKEN_DURATION=....

# Upload Configuration (Cloudinary)
REACT_APP_CLOUD_NAME=....
REACT_APP_UPLOAD_PRESET=....

# Upload Configuration (ImgBB)
REACT_APP_MAX_UPLOAD_SIZE=5242880
REACT_APP_IMGBB_URL=https://api.imgbb.com/1/upload
REACT_APP_IMGBB_API_KEY=....

# Google Maps
REACT_APP_GOOGLE_MAPS_API_KEY=....

# Disable ESLint
DISABLE_ESLINT_PLUGIN=true
GENERATE_SOURCEMAP=false
```

### 3.2. Lấy thông tin AppSheet

#### **Bước 1: Lấy APP_ID**
1. Đăng nhập vào [AppSheet](https://www.appsheet.com/)
2. Mở ứng dụng của bạn
3. Vào **Settings** → **Security** → **App Properties**
4. Copy **App ID** (dạng UUID: `c669812e-0e61-4d57-80fd-d1d6548d6208`)

#### **Bước 2: Tạo Access Key**
1. Trong AppSheet, vào **Settings** → **Integrations** → **API**
2. Click **Enable API for this app**
3. Click **Create Application Access Key**
4. Copy key (dạng: `V2-xxxxx-xxxxx-xxxxx`)
5. Lưu ý: Key này chỉ hiển thị 1 lần, hãy lưu lại ngay!

#### **Bước 3: Xác định Region**
- Thường là `www` (mặc định)
- Một số trường hợp có thể là `eu`, `au` (tùy vùng)

---

## 4. Cách Sử dụng API trong Code

### 4.1. Import authUtils

```javascript
import authUtils from '../utils/authUtils';
```

### 4.2. Các Action cơ bản

AppSheet API hỗ trợ các Action sau:

| Action | Mô tả | Ví dụ |
|--------|-------|-------|
| `Find` | Lấy tất cả hoặc lọc dữ liệu | Lấy danh sách khách hàng |
| `Add` | Thêm bản ghi mới | Thêm khách hàng mới |
| `Edit` | Sửa bản ghi | Cập nhật thông tin KH |
| `Delete` | Xóa bản ghi | Xóa khách hàng |

---

## 5. Các Thao tác CRUD Cơ bản

### 5.1. **READ (Find)** - Lấy dữ liệu

#### Lấy tất cả dữ liệu:
```javascript
const loadCustomers = async () => {
    try {
        const result = await authUtils.apiRequest('KHTN', 'Find', {});
        console.log('Danh sách khách hàng:', result);
        return result;
    } catch (error) {
        console.error('Lỗi khi lấy dữ liệu:', error);
    }
};
```

#### Lọc dữ liệu với điều kiện:
```javascript
const findActiveCustomers = async () => {
    try {
        const result = await authUtils.apiRequest('KHTN', 'Find', {
            Properties: {
                Selector: `Filter(KHTN, [TRANG_THAI] = "Đang hoạt động")`
            }
        });
        return result;
    } catch (error) {
        console.error('Lỗi:', error);
    }
};
```

#### Tìm kiếm theo nhiều điều kiện:
```javascript
const searchCustomer = async (keyword) => {
    try {
        const result = await authUtils.apiRequest('KHTN', 'Find', {
            Properties: {
                Selector: `Filter(KHTN, OR(
                    CONTAINS([TEN_KHACHHANG], "${keyword}"),
                    CONTAINS([MA_KH], "${keyword}"),
                    CONTAINS([SO_DIEN_THOAI], "${keyword}")
                ))`
            }
        });
        return result;
    } catch (error) {
        console.error('Lỗi tìm kiếm:', error);
    }
};
```

### 5.2. **CREATE (Add)** - Thêm dữ liệu

```javascript
const addCustomer = async (customerData) => {
    try {
        const result = await authUtils.apiRequest('KHTN', 'Add', {
            Rows: [{
                MA_KH: customerData.maKH,
                TEN_KHACHHANG: customerData.tenKH,
                SO_DIEN_THOAI: customerData.soDienThoai,
                EMAIL: customerData.email,
                DIA_CHI: customerData.diaChi,
                TRANG_THAI: 'Đang hoạt động',
                NGAY_TAO: new Date().toISOString()
            }]
        });
        
        console.log('Thêm thành công:', result);
        return result;
    } catch (error) {
        console.error('Lỗi khi thêm:', error);
        throw error;
    }
};
```

### 5.3. **UPDATE (Edit)** - Sửa dữ liệu

```javascript
const updateCustomer = async (maKH, updatedData) => {
    try {
        const result = await authUtils.apiRequest('KHTN', 'Edit', {
            Rows: [{
                MA_KH: maKH,  // Key để xác định bản ghi
                TEN_KHACHHANG: updatedData.tenKH,
                SO_DIEN_THOAI: updatedData.soDienThoai,
                EMAIL: updatedData.email,
                // Chỉ cần truyền các field cần update
            }]
        });
        
        console.log('Cập nhật thành công:', result);
        return result;
    } catch (error) {
        console.error('Lỗi khi cập nhật:', error);
        throw error;
    }
};
```

### 5.4. **DELETE** - Xóa dữ liệu

```javascript
const deleteCustomer = async (maKH) => {
    try {
        const result = await authUtils.apiRequest('KHTN', 'Delete', {
            Rows: [{
                MA_KH: maKH  // Key để xác định bản ghi cần xóa
            }]
        });
        
        console.log('Xóa thành công:', result);
        return result;
    } catch (error) {
        console.error('Lỗi khi xóa:', error);
        throw error;
    }
};
```

---

## 6. Xử lý Lỗi và Debug

### 6.1. Các lỗi thường gặp

#### ❌ **Lỗi 401 Unauthorized**
```
Error: Network response was not ok
Status: 401
```

**Nguyên nhân:**
- Access Key sai hoặc hết hạn
- App ID không đúng

**Giải pháp:**
1. Kiểm tra lại `REACT_APP_ACCESS_KEY` trong file `.env`
2. Tạo lại Access Key mới từ AppSheet
3. Restart server: `npm start`

#### ❌ **Lỗi 404 Not Found**
```
Error: Table not found
```

**Nguyên nhân:**
- Tên bảng (Table Name) không tồn tại
- Viết sai tên bảng (phân biệt HOA/thường)

**Giải pháp:**
```javascript
// ❌ SAI
await authUtils.apiRequest('khtn', 'Find', {});

// ✅ ĐÚNG (tên bảng phải chính xác)
await authUtils.apiRequest('KHTN', 'Find', {});
```

#### ❌ **Lỗi CORS**
```
Access to fetch has been blocked by CORS policy
```

**Nguyên nhân:**
- AppSheet API không cho phép CORS từ localhost

**Giải pháp:**
- Sử dụng proxy hoặc deploy lên server thực
- Hoặc cấu hình CORS trong AppSheet Settings

### 6.2. Debug Tips

#### Bật Console Log:
```javascript
const result = await authUtils.apiRequest('KHTN', 'Find', {});
console.log('📊 API Response:', result);
console.log('📊 Total records:', result?.length);
```

#### Kiểm tra Request Body:
```javascript
const requestBody = {
    Action: 'Find',
    Properties: {
        Selector: `Filter(KHTN, [TRANG_THAI] = "Active")`
    }
};
console.log('📤 Request:', JSON.stringify(requestBody, null, 2));
```

---

## 7. Best Practices

### 7.1. ✅ Sử dụng try-catch
```javascript
const loadData = async () => {
    try {
        const result = await authUtils.apiRequest('KHTN', 'Find', {});
        setData(result);
    } catch (error) {
        console.error('Lỗi:', error);
        toast.error('Không thể tải dữ liệu');
    }
};
```

### 7.2. ✅ Loading State
```javascript
const [loading, setLoading] = useState(false);

const loadData = async () => {
    setLoading(true);
    try {
        const result = await authUtils.apiRequest('KHTN', 'Find', {});
        setData(result);
    } catch (error) {
        console.error(error);
    } finally {
        setLoading(false);
    }
};
```

### 7.3. ✅ Validate dữ liệu trước khi gửi
```javascript
const addCustomer = async (data) => {
    // Validate
    if (!data.tenKH || !data.soDienThoai) {
        toast.error('Vui lòng nhập đầy đủ thông tin');
        return;
    }
    
    // Gọi API
    try {
        await authUtils.apiRequest('KHTN', 'Add', { Rows: [data] });
        toast.success('Thêm thành công');
    } catch (error) {
        toast.error('Lỗi khi thêm');
    }
};
```

### 7.4. ✅ Tránh gọi API liên tục
```javascript
// ❌ SAI - Gọi API mỗi khi render
function Component() {
    loadData(); // Infinite loop!
    return <div>...</div>;
}

// ✅ ĐÚNG - Chỉ gọi 1 lần khi mount
function Component() {
    useEffect(() => {
        loadData();
    }, []); // Empty dependency array
    
    return <div>...</div>;
}
```

---

## 8. Ví dụ Thực tế: Component Quản lý Khách hàng

```javascript
import React, { useState, useEffect } from 'react';
import authUtils from '../utils/authUtils';
import { toast } from 'react-toastify';

function CustomerManagement() {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchKeyword, setSearchKeyword] = useState('');

    // Load danh sách khách hàng
    const loadCustomers = async () => {
        setLoading(true);
        try {
            const result = await authUtils.apiRequest('KHTN', 'Find', {});
            setCustomers(result || []);
        } catch (error) {
            console.error('Lỗi khi tải dữ liệu:', error);
            toast.error('Không thể tải danh sách khách hàng');
        } finally {
            setLoading(false);
        }
    };

    // Tìm kiếm khách hàng
    const searchCustomers = async (keyword) => {
        if (!keyword.trim()) {
            loadCustomers();
            return;
        }

        setLoading(true);
        try {
            const result = await authUtils.apiRequest('KHTN', 'Find', {
                Properties: {
                    Selector: `Filter(KHTN, OR(
                        CONTAINS([TEN_KHACHHANG], "${keyword}"),
                        CONTAINS([MA_KH], "${keyword}")
                    ))`
                }
            });
            setCustomers(result || []);
        } catch (error) {
            console.error('Lỗi tìm kiếm:', error);
            toast.error('Lỗi khi tìm kiếm');
        } finally {
            setLoading(false);
        }
    };

    // Thêm khách hàng mới
    const addCustomer = async (customerData) => {
        try {
            await authUtils.apiRequest('KHTN', 'Add', {
                Rows: [{
                    MA_KH: customerData.maKH,
                    TEN_KHACHHANG: customerData.tenKH,
                    SO_DIEN_THOAI: customerData.soDienThoai,
                    EMAIL: customerData.email,
                    NGAY_TAO: new Date().toISOString()
                }]
            });
            
            toast.success('Thêm khách hàng thành công');
            loadCustomers(); // Reload danh sách
        } catch (error) {
            console.error('Lỗi khi thêm:', error);
            toast.error('Không thể thêm khách hàng');
        }
    };

    // Xóa khách hàng
    const deleteCustomer = async (maKH) => {
        if (!window.confirm('Bạn có chắc muốn xóa?')) return;

        try {
            await authUtils.apiRequest('KHTN', 'Delete', {
                Rows: [{ MA_KH: maKH }]
            });
            
            toast.success('Xóa thành công');
            loadCustomers();
        } catch (error) {
            console.error('Lỗi khi xóa:', error);
            toast.error('Không thể xóa khách hàng');
        }
    };

    // Load dữ liệu khi component mount
    useEffect(() => {
        loadCustomers();
    }, []);

    return (
        <div>
            <h1>Quản lý Khách hàng</h1>
            
            {/* Search */}
            <input
                type="text"
                placeholder="Tìm kiếm..."
                value={searchKeyword}
                onChange={(e) => {
                    setSearchKeyword(e.target.value);
                    searchCustomers(e.target.value);
                }}
            />

            {/* Loading */}
            {loading && <p>Đang tải...</p>}

            {/* Table */}
            <table>
                <thead>
                    <tr>
                        <th>Mã KH</th>
                        <th>Tên khách hàng</th>
                        <th>Số điện thoại</th>
                        <th>Thao tác</th>
                    </tr>
                </thead>
                <tbody>
                    {customers.map(customer => (
                        <tr key={customer.MA_KH}>
                            <td>{customer.MA_KH}</td>
                            <td>{customer.TEN_KHACHHANG}</td>
                            <td>{customer.SO_DIEN_THOAI}</td>
                            <td>
                                <button onClick={() => deleteCustomer(customer.MA_KH)}>
                                    Xóa
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default CustomerManagement;
```

---

## 9. Tài liệu Tham khảo

- [AppSheet API Documentation](https://support.google.com/appsheet/answer/10105769)
- [AppSheet Expression Reference](https://help.appsheet.com/en/articles/961569-expressions)
- [React Documentation](https://react.dev/)

---

## 10. Checklist cho Người mới

- [ ] Đã tạo file `.env` với đầy đủ thông tin
- [ ] Đã lấy được `APP_ID` và `ACCESS_KEY` từ AppSheet
- [ ] Đã test API bằng cách gọi `Find` một bảng đơn giản
- [ ] Hiểu cách sử dụng `authUtils.apiRequest()`
- [ ] Biết cách xử lý lỗi với try-catch
- [ ] Biết cách debug bằng console.log
- [ ] Đã đọc qua ví dụ Component thực tế

---

**🎉 Chúc bạn thành công!**

Nếu gặp vấn đề, hãy kiểm tra lại:
1. File `.env` có đúng không?
2. Đã restart server chưa? (`npm start`)
3. Tên bảng có chính xác không?
4. Access Key còn hiệu lực không?
