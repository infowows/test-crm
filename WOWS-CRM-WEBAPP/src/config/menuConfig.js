import {
    Home,
    Users,
    FileText,
    Award,
    Clipboard,
    Calendar,
    GraduationCap,
    DollarSign,
    BarChart2,
    Clock,
    ClipboardCheck,
    Settings,
    User as UserIcon,
    Briefcase,
    FileCheck,
    Book,
    CheckSquare,
    Star,
    Handshake,
    Building,
    FileSearch,
    List,
    Link,
    Calculator,
    BarChart,
    // Thêm các icon mới
    CalendarDays,
    TrendingUp,
    FileBarChart,
    ListChecks,
    Target,
    FolderKanban,
    Map,
    Receipt
} from 'lucide-react';

// Hàm helper để lấy danh sách tất cả menu IDs cho phân quyền
export const getAllMenuIds = () => {
    return menuItems.map(item => ({
        id: item.id,
        text: item.text,
        description: item.description,
        groupName: item.groupName
    }));
};

// Cấu trúc menu items thống nhất với ID và phân quyền (LOGIC MỚI)
export const menuItems = [
    // === NHÓM 1: TRANG CHỦ ===
    {
        id: 'trang_chu',
        text: 'Trang chủ',
        icon: Home,
        imageUrl: '/icons/home.png',
        path: '/dashboard',
        description: 'Tổng quan hệ thống',
        showInTaskbar: true,
        showInDashboard: false,
        groupId: 1,
        groupName: "Trang chủ",
        permissions: { all: true }
    },

    // === NHÓM 2: QUẢN LÝ NGƯỜI DÙNG ===
    {
        id: 'quan_ly_nguoi_dung',
        text: 'Quản lý người dùng',
        icon: Users,
        imageUrl: '/icons/users.png',
        path: '/nguoidung',
        description: 'Quản lý người dùng hệ thống',
        showInTaskbar: true,
        showInDashboard: true,
        groupId: 9,
        groupName: "6. Danh mục",
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },

    // {
    //     id: 'quan_ly_khach_hang',
    //     text: 'Quản lý khách hàng',
    //     icon: Users,
    //     imageUrl: '/icons/users.png',
    //     path: '/khachhang',
    //     description: 'Quản lý khách hàng',
    //     showInTaskbar: true,
    //     showInDashboard: true,
    //     groupId: 9,
    //     groupName: "6. Danh mục",
    //     permissions: {
    //         phan_quyen: ["Admin", "All"]
    //     }
    // },

    // === NHÓM 3: DANH MỤC ===
    {
        id: 'danh_muc_phong_ban',
        text: 'Phòng ban',
        icon: Building,
        imageUrl: '/icons/device-category.png',
        path: '/phongban',
        description: 'Quản lý phòng ban',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 9,
        groupName: "6. Danh mục",
        groupIcon: FolderKanban,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },
    {
        id: 'danh_muc_chuc_vu',
        text: 'Chức vụ',
        icon: Briefcase,
        imageUrl: '/icons/device-category.png',
        path: '/chucvu',
        description: 'Quản lý chức vụ',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 9,
        groupName: "6. Danh mục",
        groupIcon: FolderKanban,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },
    {
        id: 'danh_muc_huong_dan',
        text: 'Hướng dẫn sử dụng',
        icon: Book,
        imageUrl: '/icons/device-category.png',
        path: '/huongdan',
        description: 'Hướng dẫn sử dụng hệ thống',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 9,
        groupName: "6. Danh mục",
        groupIcon: FolderKanban,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },


    // === NHÓM 4: KHÁCH HÀNG ===
    {
        id: 'khtn',
        text: 'Khách hàng tiềm năng',
        icon: ClipboardCheck,
        imageUrl: '/icons/device-category.png',
        path: '/khtn',
        description: 'Quản lý khách hàng tiềm năng',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 4,
        groupName: "1. QUẢN LÝ KHÁCH HÀNG",
        groupIcon: Clipboard,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },
    {
        id: 'ke_hoach_cskh',
        text: 'Kế hoạch chăm sóc',
        icon: TrendingUp,
        imageUrl: '/icons/device-category.png',
        path: '/kehoachcskh',
        description: 'Quản lý Kế hoạch chăm sóc khách hàng',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 4,
        groupName: "1. QUẢN LÝ KHÁCH HÀNG",
        groupIcon: Clipboard,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },
    {
        id: 'khtn_map',
        text: 'Bản đồ khách hàng',
        icon: Map,
        imageUrl: '/icons/map.png',
        path: '/customer-map',
        description: 'Xem khách hàng trên bản đồ',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 4,
        groupName: "1. QUẢN LÝ KHÁCH HÀNG",
        groupIcon: Clipboard,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },
    // {
    //     id: 'bao_cao_cong_viec',
    //     text: 'Báo cáo công việc',
    //     icon: FileBarChart,
    //     imageUrl: '/icons/device-category.png',
    //     path: '/baocaocongviec',
    //     description: 'Quản lý báo cáo công việc',
    //     showInTaskbar: false,
    //     showInDashboard: true,
    //     groupId: 4,
    //     groupName: "1. QUẢN LÝ CÔNG VIỆC",
    //     groupIcon: Clipboard,
    //     groupImageUrl: '/icons/category-group.png',
    //     permissions: {
    //         phan_quyen: ["Admin", "All"]
    //     }
    // },

    // === NHÓM 5: BÁO GIÁ ===
    {
        id: 'danh_muc_bao_gia',
        text: 'Báo giá',
        icon: Briefcase,
        imageUrl: '/icons/device-category.png',
        path: '/baogia',
        description: 'Quản lý báo giá',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 5,
        groupName: "2. BÁO GIÁ - HỢP ĐỒNG",
        groupIcon: FolderKanban,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },
    {
        id: 'hop_dong',
        text: 'Hợp đồng',
        icon: ClipboardCheck,
        imageUrl: '/icons/device-category.png',
        path: '/hopdong',
        description: 'Quản lý hợp đồng',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 5,
        groupName: "2. BÁO GIÁ - HỢP ĐỒNG",
        groupIcon: Clipboard,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },
    {
        id: 'phu_luc_hop_dong',
        text: 'Phụ lục hợp đồng',
        icon: ClipboardCheck,
        imageUrl: '/icons/device-category.png',
        path: '/phuluchopdong',
        description: 'Quản lý phụ lục hợp đồng',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 5,
        groupName: "2. BÁO GIÁ - HỢP ĐỒNG",
        groupIcon: Clipboard,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },

    // === NHÓM 6: THANH TOÁN ===
    {
        id: 'de_nghi_thanh_toan',
        text: 'Đề nghị thanh toán',
        icon: DollarSign,
        imageUrl: '/icons/device-category.png',
        path: '/denghithanhtoan',
        description: 'Quản lý đề nghị thanh toán',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 6,
        groupName: "3. THANH TOÁN",
        groupIcon: Clipboard,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },
    {
        id: 'lich_su_thanh_toan',
        text: 'Lịch sử thanh toán',
        icon: Clock,
        imageUrl: '/icons/device-category.png',
        path: '/lichsuthanhtoan',
        description: 'Quản lý lịch sử thanh toán',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 6,
        groupName: "3. THANH TOÁN",
        groupIcon: Clipboard,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },
    {
        id: 'hoa_don_vat',
        text: 'Hóa đơn VAT',
        icon: Receipt,
        imageUrl: '/icons/device-category.png',
        path: '/hoadonvat',
        description: 'Quản lý hóa đơn VAT',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 6,
        groupName: "3. THANH TOÁN",
        groupIcon: Clipboard,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },

    // === NHÓM 3: Hàng hóa - Dịch vụ ===
    {
        id: 'phanloai_hang_hoa',
        text: 'Phân loại hàng hóa',
        icon: ClipboardCheck,
        imageUrl: '/icons/device-category.png',
        path: '/phanloaihanghoa',
        description: 'Quản lý phân loại hàng hóa',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 7,
        groupName: "4. Hàng hóa - Dịch vụ",
        groupIcon: Clipboard,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    },
    {
        id: 'dmhh',
        text: 'Danh mục hàng hóa',
        icon: ClipboardCheck,
        imageUrl: '/icons/device-category.png',
        path: '/dmhh',
        description: 'Quản lý danh mục hàng hóa',
        showInTaskbar: false,
        showInDashboard: true,
        groupId: 7,
        groupName: "4. Hàng hóa - Dịch vụ",
        groupIcon: Clipboard,
        groupImageUrl: '/icons/category-group.png',
        permissions: {
            phan_quyen: ["Admin", "All"]
        }
    }
];

// GIAO DIỆN KIỂU CŨ - Tạo ra taskbarMenuItems và dashboardMenuItems từ menuItems
export const getTaskbarMenuItems = () => {
    return menuItems.filter(item => item.showInTaskbar);
};

export const getDashboardMenuItems = () => {
    const dashboardItems = menuItems.filter(item => item.showInDashboard);

    // Nhóm theo groupId - GIAO DIỆN KIỂU CŨ
    const groups = {};
    dashboardItems.forEach(item => {
        if (!groups[item.groupId]) {
            groups[item.groupId] = {
                groupId: item.groupId,
                groupName: item.groupName,
                icon: item.groupIcon,
                imageUrl: item.groupImageUrl,
                permissions: item.permissions,
                items: []
            };
        }
        groups[item.groupId].items.push(item);
    });

    return Object.values(groups);
};

// Hàm helper để lấy title của page dựa trên path
export const getPageTitleByPath = (path) => {
    // Kiểm tra các path cố định
    if (path === '/profile') return 'Thông tin cá nhân';
    if (path === '/notifications') return 'Thông báo';
    if (path === '/support') return 'Hỗ trợ';
    if (path === '/settings') return 'Cài đặt';

    // Tìm trong menu items
    const menuItem = menuItems.find(item => item.path === path);
    if (menuItem) return menuItem.text;

    return 'Trang khác';
};

// Hàm kiểm tra quyền truy cập - LOGIC MỚI
export const checkPermission = (item, user) => {
    if (!user) return false;

    // Admin có quyền truy cập tất cả
    if (user['phan_quyen'] === 'Admin') {
        return true;
    }

    // Nếu có permissions.all = true, cho phép tất cả
    if (item.permissions?.all === true) {
        return true;
    }

    // Kiểm tra quyền dựa trên field 'view'
    const userPermissions = user['view'] || '';
    const allowedMenus = userPermissions.split(',').map(menu => menu.trim()).filter(Boolean);

    if (allowedMenus.includes(item.id)) {
        return true;
    }

    // Fallback: kiểm tra theo role cũ
    if (item.permissions?.phan_quyen && user['phan_quyen']) {
        return item.permissions.phan_quyen.includes(user['phan_quyen']);
    }

    return false;
};

// ALIASES CHO GIAO DIỆN KIỂU CŨ - backward compatibility
export const taskbarMenuItems = getTaskbarMenuItems();
export const dashboardMenuItems = getDashboardMenuItems();
export const checkTaskbarPermission = checkPermission;
export const checkDashboardPermission = checkPermission;

// ==================== DYNAMIC ICON LOADING ====================

// State để lưu custom icons
let customIcons = {};

// Cache key và thời gian expire (5 phút)
const CACHE_KEY = 'custom_menu_icons_cache';
const CACHE_EXPIRY = 5 * 60 * 1000; // 5 minutes

/**
 * Get cached icons from localStorage
 * @returns {Object|null} - Cached icons or null if expired/not found
 */
const getCachedIcons = () => {
    try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (!cached) return null;

        const { data, timestamp } = JSON.parse(cached);
        const now = Date.now();

        // Check if cache is expired
        if (now - timestamp > CACHE_EXPIRY) {
            localStorage.removeItem(CACHE_KEY);
            return null;
        }

        return data;
    } catch (error) {
        console.error('Error reading cached icons:', error);
        return null;
    }
};

/**
 * Save icons to localStorage cache
 * @param {Object} icons - Icons data to cache
 */
const setCachedIcons = (icons) => {
    try {
        const cacheData = {
            data: icons,
            timestamp: Date.now()
        };
        localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
    } catch (error) {
        console.error('Error saving icons to cache:', error);
    }
};

/**
 * Clear icons cache
 */
export const clearIconsCache = () => {
    try {
        localStorage.removeItem(CACHE_KEY);
    } catch (error) {
        console.error('Error clearing icons cache:', error);
    }
};

/**
 * Load custom icons từ database với caching
 * @param {boolean} forceRefresh - Force fetch from API (skip cache)
 * @returns {Promise<Object>} - Object mapping menu_id to icon_url
 */
export const loadCustomIcons = async (forceRefresh = false) => {
    try {
        // Load from cache first (instant)
        if (!forceRefresh) {
            const cached = getCachedIcons();
            if (cached) {
                customIcons = cached;

                // Fetch from API in background to update cache
                setTimeout(async () => {
                    try {
                        const authUtils = require('../utils/authUtils').default;
                        const freshData = await authUtils.loadCustomIcons();

                        // Only update if data changed
                        if (JSON.stringify(freshData) !== JSON.stringify(cached)) {
                            customIcons = freshData;
                            setCachedIcons(freshData);
                        }
                    } catch (error) {
                        console.error('Error updating icons in background:', error);
                    }
                }, 0);

                return cached;
            }
        }

        // Fetch from API (first time or force refresh)
        const authUtils = require('../utils/authUtils').default;
        customIcons = await authUtils.loadCustomIcons();

        // Save to cache
        setCachedIcons(customIcons);

        return customIcons;
    } catch (error) {
        console.error('Error loading custom icons:', error);
        return {};
    }
};

/**
 * Get menu items with custom icons
 * @returns {Array} - Menu items array with customIconUrl field
 */
export const getMenuItemsWithCustomIcons = () => {
    return menuItems.map(item => ({
        ...item,
        customIconUrl: customIcons[item.id] || null
    }));
};

/**
 * Check if menu has custom icon
 * @param {string} menuId - Menu ID
 * @returns {boolean}
 */
export const hasCustomIcon = (menuId) => {
    return !!customIcons[menuId];
};

/**
 * Get custom icon URL
 * @param {string} menuId - Menu ID
 * @returns {string|null} - Icon URL or null
 */
export const getCustomIconUrl = (menuId) => {
    return customIcons[menuId] || null;
};