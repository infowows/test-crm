import React, { useState, useEffect, useCallback, memo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    User,
    Briefcase,
    ChevronLeft,
    LogOut,
    Menu as MenuIcon,
    Bell,
    ChevronDown,
    Calendar,
    Clock,
    Shield,
    AlertCircle,
    Home,
    Building,
    Users,
    FileText,
    GraduationCap,
    CheckSquare,
    Award,
    DollarSign,
    BarChart2
} from 'lucide-react';
import authUtils from '../utils/authUtils';
import { taskbarMenuItems, getPageTitleByPath, loadCustomIcons } from '../config/menuConfig';
import IconUploadModal from '../components/IconUploadModal';

const isMobileDevice = () => {
    return window.innerWidth <= 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

// Thay thế hàm hasPermission hiện tại bằng hàm này
export const hasPermission = (item, userData) => {
    // Nếu không có thông tin phân quyền, từ chối truy cập
    if (!item.permissions) return false;

    // Nếu có permissions.all = true, cho phép tất cả
    if (item.permissions.all === true) {
        return true;
    }

    // Nếu là ADMIN, luôn được quyền truy cập (tùy chọn)
    if (userData?.phan_quyen === 'Admin') {
        return true;
    }

    // Kiểm tra quyền dựa trên phân quyền (phan_quyen)
    if (item.permissions.phan_quyen && userData?.phan_quyen) {
        return item.permissions.phan_quyen.includes(userData.phan_quyen);
    }

    return false;
};

// Memoize the Sidebar component
const Sidebar = memo(({
    isSidebarOpen,
    isMobile,
    userData,
    userInitial,
    menuItems,
    location,
    navigate,
    handleLogout,
    setIsSidebarOpen,
    customIcons,
    isAdmin,
    onIconUploadClick
}) => {
    return (
        <div className={`flex flex-col h-full bg-white shadow-xl transition-all duration-300 ${isSidebarOpen ? 'w-[280px]' : 'w-[68px]'}`}>
            {/* Logo & Brand */}
            <div className={`px-6 py-2 border-b bg-gradient-to-r from-amber-50 to-white transition-all duration-300 ${isSidebarOpen ? 'px-2' : 'flex justify-center'}`}>
                <div className="flex items-center">
                    <img
                        src="/logo1.png"
                        alt="WOWS CRM"
                        className="w-auto object-contain drop-shadow-md"
                        style={{ height: '2.95rem', maxWidth: '50px', aspectRatio: '1/1' }}
                    />
                    {isSidebarOpen && (
                        <div className="ml-1 transition-opacity duration-300">
                            <h1 className="text-[18px] font-bold text-amber-700">WOWS CRM</h1>
                        </div>
                    )}
                </div>
            </div>

            {isSidebarOpen && (
                <div className="px-6 py-3 border-b bg-gradient-to-r from-amber-50 to-white">
                    <div
                        className="flex items-center space-x-3 cursor-pointer hover:bg-white/90 p-2 rounded-lg transition-all duration-200"
                        onClick={() => {
                            navigate('/profile');
                            isMobile && setIsSidebarOpen(false);
                        }}
                    >
                        {userData?.image ? (
                            <img
                                src={userData?.image}
                                alt="Profile Picture"
                                className="w-11 h-11 rounded-full object-cover shadow-md border-2 border-white"
                            />
                        ) : (
                            <div className="w-11 h-11 rounded-full bg-gradient-to-r from-amber-600 to-orange-600 flex items-center justify-center text-white font-semibold shadow-md">
                                {userInitial}
                            </div>
                        )}
                        <div>
                            <p className="font-medium text-gray-800">
                                {userData?.ten_nguoi_dung || userData?.username}
                            </p>
                            <p className="text-sm text-amber-700">
                                {userData?.phan_quyen || 'Không xác định'}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Mini user profile for collapsed sidebar */}
            {!isSidebarOpen && (
                <div className="py-3 border-b flex justify-center">
                    <div
                        className="cursor-pointer p-2 hover:scale-110 transition-all duration-200"
                        onClick={() => {
                            navigate('/profile');
                            isMobile && setIsSidebarOpen(false);
                        }}
                    >
                        {userData?.image ? (
                            <img
                                src={userData?.image}
                                alt="Profile Picture"
                                className="w-11 h-11 rounded-full object-cover shadow-md border-2 border-white"
                                title={`${userData?.ten_nguoi_dung || userData?.username} - ${userData?.phan_quyen || 'Người dùng'}`}
                            />
                        ) : (
                            <div
                                className="w-11 h-11 rounded-full bg-gradient-to-r from-amber-600 to-orange-600 flex items-center justify-center text-white font-semibold shadow-md"
                                title={`${userData?.ten_nguoi_dung || userData?.username} - ${userData?.phan_quyen || 'Người dùng'}`}
                            >
                                {userInitial}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Navigation */}
            <nav className={`flex-1 py-3 space-y-1 overflow-y-auto ${isSidebarOpen ? 'px-3' : 'px-2'}`}>
                {/* Render all menu items in a flat structure */}
                {menuItems
                    .filter(item => hasPermission(item, userData))
                    .map((item, index) => {
                        const Icon = item.icon;
                        const isItemActive = location.pathname === item.path;
                        return (
                            <button
                                key={index}
                                onClick={() => {
                                    if (item.isLogout) {
                                        handleLogout();
                                    }
                                    else if (item.isExternal) {
                                        if (item.requiresUserParam && userData) {
                                            const finalUrl = `${item.path}`;
                                            window.location.href = finalUrl;
                                        } else {
                                            window.open(item.path, '_blank');
                                        }
                                    } else {
                                        navigate(item.path);
                                    }
                                    isMobile && setIsSidebarOpen(false);
                                }}
                                className={`w-full flex ${!isSidebarOpen ? 'justify-center' : 'items-center space-x-3'} px-3 py-3 rounded-lg transition-all duration-200 group mb-1
                                    ${isItemActive
                                        ? 'bg-gradient-to-r from-amber-500/10 to-orange-500/10 text-amber-700 shadow-sm' +
                                        (isSidebarOpen ? ' border-l-3 border-amber-600' : '')
                                        : 'text-gray-600 hover:bg-amber-50'
                                    }
                                `}
                                title={item.description || item.text}
                            >
                                <div className={`relative flex items-center justify-center w-8 h-8 rounded-lg ${isItemActive ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white' : 'bg-amber-50 text-gray-700 group-hover:text-amber-700 group-hover:bg-amber-100'} transition-colors`}>
                                    {customIcons[item.id] ? (
                                        <img
                                            src={customIcons[item.id]}
                                            alt={item.text}
                                            className="h-4.5 w-4.5 object-contain"
                                        />
                                    ) : (
                                        <Icon className="h-4.5 w-4.5" />
                                    )}
                                    {isAdmin && (
                                        <button
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                onIconUploadClick({ ...item, customIconUrl: customIcons[item.id] });
                                            }}
                                            className="absolute -top-1 -right-1 bg-blue-500 text-white rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[10px] z-10"
                                            title={customIcons[item.id] ? "Thay đổi icon" : "Upload icon"}
                                        >
                                            {customIcons[item.id] ? '✎' : '+'}
                                        </button>
                                    )}
                                </div>
                                {isSidebarOpen && (
                                    <div className="flex flex-col items-start">
                                        <span className={`font-medium ${isItemActive ? 'text-amber-700' : 'text-gray-800'}`}>
                                            {item.text}
                                        </span>
                                        {isItemActive && item.description && (
                                            <span className="text-xs text-gray-600/60 mt-0.5">{item.description}</span>
                                        )}
                                    </div>
                                )}
                            </button>
                        );
                    })}
            </nav>

            {/* Footer */}
            {isSidebarOpen ? (
                <div className="px-6 py-3 border-t bg-gradient-to-r from-amber-50 to-white">
                    <div className="flex flex-col items-center text-center">
                        <p className="text-xs text-gray-600/70">© WOWS CRM System</p>
                    </div>
                </div>
            ) : (
                <div className="px-2 py-3 border-t bg-gradient-to-r from-amber-50 to-white flex justify-center">
                    <button
                        onClick={handleLogout}
                        className="p-2 rounded-full hover:bg-red-50 text-red-500 transition-colors"
                        title="Đăng xuất"
                    >
                        <LogOut className="h-4 w-4" />
                    </button>
                </div>
            )}
        </div>
    );
});

// Memoize the Header component
const Header = memo(({
    isSidebarOpen,
    isMobile,
    toggleSidebar,
    location,
    navigate,
    userData,
    userInitial,
    isProfileMenuOpen,
    setIsProfileMenuOpen,
    isNotificationsOpen,
    setIsNotificationsOpen,
    notifications,
    handleLogout,
    pageActions,
    setIsSidebarOpen,
    renderNotificationContent
}) => {
    const renderNotifications = () => {
        if (notifications.length === 0) {
            return (
                <div className="px-4 py-3 text-center text-gray-500">
                    Không có thông báo
                </div>
            );
        }

        return notifications.map(notification => renderNotificationContent(notification));
    };

    return (
        <header className={`fixed top-0 right-0 left-0 ${isMobile ? '' : (isSidebarOpen ? 'lg:left-[280px]' : 'lg:left-[68px]')} z-20 transition-all duration-300`}>
            <div className="h-16 bg-white border-b px-4 flex items-center justify-between shadow-sm">
                {/* Sidebar Toggle & Page Title */}
                <div className="flex items-center space-x-3">
                    <button
                        className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-500/10 hover:text-amber-700 transition-colors"
                        onClick={toggleSidebar}
                        aria-label={isSidebarOpen ? "Đóng menu" : "Mở menu"}
                    >
                        {isSidebarOpen ? <ChevronLeft className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
                    </button>

                    {/* Breadcrumb & Page title */}
                    <div className="flex items-center space-x-2">
                        <a onClick={() => {
                            navigate('/dashboard');
                            setIsProfileMenuOpen(false);
                        }} className="text-sm text-gray-700/70 hover:text-amber-700 transition-colors cursor-pointer">Trang chủ</a>
                        {location.pathname !== '/dashboard' && (
                            <>
                                <span className="text-gray-500/40">/</span>
                                <h2 className="text-base font-medium text-gray-800">
                                    {getPageTitleByPath(location.pathname)}
                                </h2>
                            </>
                        )}
                    </div>
                </div>

                {/* Right - Notifications & User Menu */}
                <div className="flex items-center space-x-1">
                    {/* Current time */}
                    <div className="hidden md:flex items-center text-sm text-gray-700/70 bg-amber-50 px-3 py-1.5 rounded-full mr-1">
                        <Calendar className="h-3.5 w-3.5 mr-1.5" />
                        <span>
                            {`${new Date().toLocaleDateString('vi-VN', { weekday: 'long' })}, ${new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`}
                        </span>
                        <span className="mx-1.5 text-gray-500/30">|</span>
                        <Clock className="h-3.5 w-3.5 mr-1.5" />
                        <span>
                            {new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    </div>

                    {/* Notifications */}
                    <div className="relative notifications-container">
                        {/* Notification Bell */}
                        <button
                            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                            className="relative p-2 text-gray-600 hover:text-amber-700 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <Bell className="h-5 w-5" />

                            {/* ✅ Tính tổng số công việc từ tất cả notifications */}
                            {(() => {
                                const totalTasks = notifications.reduce((sum, notif) => {
                                    return sum + (notif.totalCount || 0);
                                }, 0);

                                return totalTasks > 0 && (
                                    <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                                        {totalTasks > 99 ? '99+' : totalTasks}
                                    </span>
                                );
                            })()}
                        </button>


                        {/* Notifications Dropdown */}
                        {isNotificationsOpen && (
                            <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border py-1 z-50">
                                <div className="px-4 py-2 border-b">
                                    <div className="flex justify-between items-center">
                                        <h3 className="font-medium text-gray-800">Thông báo</h3>
                                        <button className="text-xs text-amber-700 hover:underline">
                                            Đánh dấu tất cả đã đọc
                                        </button>
                                    </div>
                                </div>
                                <div className="max-h-80 overflow-y-auto">
                                    {renderNotifications()}
                                </div>
                                <div className="px-4 py-2 border-t">
                                    <button
                                        className="w-full text-center text-sm text-amber-700 hover:underline"
                                        onClick={() => {
                                            navigate('/giaoviec');
                                            setIsNotificationsOpen(false);
                                        }}
                                    >
                                        Xem tất cả công việc
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* User Menu */}
                    <div className="relative profile-menu-container">
                        <button
                            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                            className="flex items-center space-x-2 hover:bg-amber-500/5 rounded-lg py-1.5 pl-2 pr-3 ml-1"
                            aria-label="Menu người dùng"
                        >
                            {userData?.image ? (
                                <img
                                    src={userData?.image}
                                    alt="Profile Picture"
                                    className="w-8 h-8 rounded-full object-cover shadow-sm border border-gray-200"
                                />
                            ) : (
                                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-amber-600 to-orange-600 flex items-center justify-center text-white font-semibold shadow-sm">
                                    {userInitial}
                                </div>
                            )}
                            <div className="hidden md:block text-left">
                                <p className="text-sm font-medium text-gray-800 leading-tight">
                                    {userData?.ten_nguoi_dung?.split(' ').pop() || userData?.username || 'Người dùng'}
                                </p>
                                <p className="text-xs text-gray-600/70 leading-tight">
                                    {userData?.phan_quyen || 'Người dùng'}
                                </p>
                            </div>
                            <ChevronDown className="h-4 w-4 text-gray-500/50 hidden md:block" />
                        </button>

                        {/* User Dropdown Menu */}
                        {isProfileMenuOpen && (
                            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border py-1 z-50">
                                <div className="px-4 py-3 border-b bg-gradient-to-r from-amber-50 to-white">
                                    <div className="flex items-center space-x-3">
                                        {userData?.image ? (
                                            <img
                                                src={userData?.image}
                                                alt="Profile Picture"
                                                className="w-12 h-12 rounded-full object-cover shadow-md border-2 border-white"
                                            />
                                        ) : (
                                            <div className="w-12 h-12 rounded-full bg-gradient-to-r from-amber-600 to-orange-600 flex items-center justify-center text-white text-lg font-semibold shadow-md">
                                                {userInitial}
                                            </div>
                                        )}
                                        <div>
                                            <p className="font-medium text-gray-800">
                                                {userData?.ten_nguoi_dung || userData?.username}
                                            </p>
                                            <p className="text-sm text-gray-600/70">
                                                {userData?.email || 'Không xác định'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-2 pt-2 border-t border-gray-100 grid grid-cols-2 gap-1">
                                        <div className="text-xs text-gray-600/70 flex items-center">
                                            <Shield className="h-3 w-3 mr-1 text-gray-500/50" />
                                            <span>{userData?.phan_quyen || 'User'}</span>
                                        </div>
                                        <div className="text-xs text-gray-600/70 flex items-center">
                                            <User className="h-3 w-3 mr-1 text-gray-500/50" />
                                            <span>{userData?.so_dien_thoai || 'Chưa có'}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="py-1">
                                    <button
                                        onClick={() => {
                                            navigate('/profile');
                                            setIsProfileMenuOpen(false);
                                        }}
                                        className="w-full px-4 py-2 text-left text-sm text-gray-800 hover:bg-amber-500/5 flex items-center space-x-2"
                                    >
                                        <User className="h-4 w-4 text-gray-600/70" />
                                        <span>Thông tin cá nhân</span>
                                    </button>
                                </div>

                                <div className="border-t my-1"></div>
                                <button
                                    onClick={handleLogout}
                                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2"
                                >
                                    <LogOut className="h-4 w-4 text-red-500" />
                                    <span>Đăng xuất</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Page actions bar - only show when actions are available */}
            {pageActions.length > 0 && (
                <div className="h-12 bg-white border-b shadow-sm px-4 flex items-center space-x-2 overflow-x-auto">
                    {pageActions.map((action, index) => (
                        action.component ? (
                            <div key={index} className="flex-shrink-0">
                                {action.component}
                            </div>
                        ) : (
                            <button
                                key={index}
                                onClick={action.onClick}
                                className={`${action.className || 'px-3 py-1.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white rounded-lg text-sm font-medium shadow-sm hover:shadow transition-all'} 
                                flex items-center space-x-2 flex-shrink-0`}
                                title={action.title || action.text}
                                disabled={action.disabled}
                            >
                                {action.icon && action.icon}
                                <span className={isMobile && action.text && action.icon ? 'hidden sm:inline' : ''}>
                                    {action.text}
                                </span>
                            </button>
                        )
                    ))}
                </div>
            )}
        </header>
    );
});

const MainLayout = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();

    // Initialize sidebar state based on device type
    const [isMobile, setIsMobile] = useState(isMobileDevice());
    const [isSidebarOpen, setIsSidebarOpen] = useState(!isMobileDevice());
    const [isTransitioning, setIsTransitioning] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
    const [pageActions, setPageActions] = useState([]);
    const [activeBottomNav, setActiveBottomNav] = useState('home');
    const [notifications, setNotifications] = useState([]);

    const userData = authUtils.getUserData();
    const menuItems = taskbarMenuItems;

    // ✅ THÊM DÒNG NÀY - KIỂM TRA ADMIN
    const isAdmin = userData?.phan_quyen === 'Admin';

    // Custom icons state
    const [customIcons, setCustomIcons] = useState({});
    const [iconUploadModal, setIconUploadModal] = useState({ isOpen: false, menuItem: null });

    // ==================== FETCH NOTIFICATIONS ====================
    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                console.log('🔄 Fetching all notifications...');

                const [tasksResponse, usersResponse, projectsResponse] = await Promise.all([
                    // authUtils.apiRequest('GIAOVIEC', 'Find', {}),
                    authUtils.apiRequest('DSNV', 'Find', {}),
                    // authUtils.apiRequestDA('KHAIBAO_DUAN', 'Find', {})
                ]);

                const allTasks = Array.isArray(tasksResponse) ? tasksResponse : [];
                const allUsers = Array.isArray(usersResponse) ? usersResponse : [];
                const allProjects = Array.isArray(projectsResponse) ? projectsResponse : [];

                console.log('📋 Total tasks:', allTasks.length);
                console.log('👥 Total users:', allUsers.length);
                console.log('🏗️ Total projects:', allProjects.length);

                // Tạo map để lookup user nhanh
                const userMap = {};
                allUsers.forEach(user => {
                    userMap[user.username] = {
                        fullName: user.ten_nguoi_dung,
                        shortName: user.ten_rut_gon,
                        phone: user.so_dien_thoai,
                        email: user.email
                    };
                });

                const now = new Date();
                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                const tomorrow = new Date(today);
                tomorrow.setDate(tomorrow.getDate() + 1);

                // ===== PHẦN 1: THÔNG BÁO CHO NHÂN VIÊN ĐƯỢC GIAO VIỆC =====

                // Lọc công việc của user (chưa hoàn thành)
                const userTasks = allTasks.filter(task => {
                    const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
                    return taskUsers.includes(userData?.username) &&
                        task.TINHTRANG !== 'Đã hoàn thành' &&
                        task.TINHTRANG !== 'Hoàn thành trễ' &&
                        task.TINHTRANG !== 'Huỷ';
                });

                // 1. Công việc mới (Chưa thực hiện + Chưa bắt đầu)
                const newTasks = userTasks.filter(task => {
                    const isChuaThucHien = task.TINHTRANG === 'Chưa thực hiện';
                    const dabatdauValue = String(task.DABATDAU || '').toUpperCase().trim();
                    const isChuaBatDau = dabatdauValue === 'FALSE' ||
                        dabatdauValue === '' ||
                        dabatdauValue === 'NULL';

                    return isChuaThucHien && isChuaBatDau;
                });

                // 2. Công việc trễ hạn (Chưa thực hiện HOẶC Đang thực hiện + Quá hạn)
                const overdueTasks = userTasks.filter(task => {
                    if (!task.NGAYMONGMUON_HOANTHANH) return false;

                    // Chỉ báo trễ khi còn đang làm
                    const isInProgress = task.TINHTRANG === 'Chưa thực hiện' ||
                        task.TINHTRANG === 'Đang thực hiện';

                    if (!isInProgress) return false;

                    const deadline = new Date(task.NGAYMONGMUON_HOANTHANH);
                    return deadline < today;
                });

                // 3. Công việc sắp đến hạn hôm nay
                const dueTodayTasks = userTasks.filter(task => {
                    if (!task.NGAYMONGMUON_HOANTHANH) return false;
                    const deadline = new Date(task.NGAYMONGMUON_HOANTHANH);
                    return deadline >= today && deadline < tomorrow;
                });

                // ===== PHẦN 2: THÔNG BÁO CHO NGƯỜI GIAO VIỆC (CHỜ DUYỆT) =====

                const pendingApprovalTasks = allTasks.filter(task => {
                    // Người giao việc là user hiện tại
                    const isAssigner = task.NGUOIGIAOVIEC === userData?.username;

                    // Tình trạng đã hoàn thành
                    const isCompleted = task.TINHTRANG === 'Đã hoàn thành' ||
                        task.TINHTRANG === 'Hoàn thành trễ';

                    // Trạng thái chờ duyệt
                    const isPendingApproval = task.TRANGTHAIDUYET === 'Chờ duyệt';

                    return isAssigner && isCompleted && isPendingApproval;
                });

                // ===== PHẦN 3: THÔNG BÁO DỰ ÁN MỚI =====
                const oneDayAgo = new Date(now);
                oneDayAgo.setDate(oneDayAgo.getDate() - 1);

                const newProjects = allProjects.filter(project => {
                    if (!project.NGAYTAO_DUAN) return false;

                    try {
                        const createdDate = new Date(project.NGAYTAO_DUAN);
                        return createdDate >= oneDayAgo && createdDate <= now;
                    } catch (e) {
                        console.error('Error parsing NGAYTAO_DUAN:', e);
                        return false;
                    }
                });

                console.log('🆕 NEW PROJECTS (24h):', newProjects.length);
                console.log('✅ PENDING APPROVAL TASKS:', pendingApprovalTasks.length);

                // ===== TẠO THÔNG BÁO =====
                const newNotifications = [];

                // 1. Thông báo dự án mới
                if (newProjects.length > 0) {
                    const newProjectDetails = newProjects.slice(0, 5).map(project => {
                        const assignerInfo = userMap[project.NHANVIEN_PHUTRACH];
                        const assignerName = assignerInfo?.fullName ||
                            assignerInfo?.shortName ||
                            project.NHANVIEN_PHUTRACH ||
                            'Không rõ';

                        let createdDate = 'Chưa xác định';
                        if (project.NGAYTAO_DUAN) {
                            try {
                                const createDate = new Date(project.NGAYTAO_DUAN);
                                if (!isNaN(createDate.getTime())) {
                                    createdDate = createDate.toLocaleString('vi-VN', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    });
                                }
                            } catch (e) {
                                console.error('Error parsing NGAYTAO_DUAN:', e);
                            }
                        }

                        let deadline = 'Chưa xác định';
                        if (project.NGAY_DK_HOANTHANH) {
                            try {
                                const deadlineDate = new Date(project.NGAY_DK_HOANTHANH);
                                if (!isNaN(deadlineDate.getTime())) {
                                    deadline = deadlineDate.toLocaleString('vi-VN', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric'
                                    });
                                }
                            } catch (e) {
                                console.error('Error parsing NGAY_DK_HOANTHANH:', e);
                            }
                        }

                        return {
                            projectId: project.ID_DUAN,
                            projectName: project.TEN_DUAN,
                            projectType: project.LOAI_DUAN,
                            createdBy: assignerName,
                            createdDate: createdDate,
                            deadline: deadline,
                            complexity: project.DO_PHUC_TAP || 'Trung bình',
                            note: project.GHICHU || ''
                        };
                    });

                    newNotifications.push({
                        id: 'new-projects',
                        type: 'new-project',
                        title: `🏗️ Có ${newProjects.length} dự án mới`,
                        message: `${newProjects.length} dự án mới được tạo trong 24 giờ qua`,
                        time: 'Cập nhật vừa xong',
                        unread: true,
                        details: newProjectDetails,
                        totalCount: newProjects.length
                    });
                }

                // 2. Thông báo chờ duyệt (Ưu tiên cao cho người giao việc)
                if (pendingApprovalTasks.length > 0) {
                    const pendingApprovalDetails = pendingApprovalTasks.slice(0, 5).map(task => {
                        const assignedUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
                        const assignedNames = assignedUsers.map(username => {
                            const userInfo = userMap[username];
                            return userInfo?.fullName || userInfo?.shortName || username;
                        }).join(', ');

                        let completedDate = 'Chưa xác định';
                        if (task.THOIGIANHOANTHANH) {
                            try {
                                const completeDate = new Date(task.THOIGIANHOANTHANH);
                                if (!isNaN(completeDate.getTime())) {
                                    completedDate = completeDate.toLocaleString('vi-VN', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    });
                                }
                            } catch (e) {
                                console.error('Error parsing THOIGIANHOANTHANH:', e);
                            }
                        }

                        return {
                            taskId: task.IDCV,
                            name: task.CONGVIEC,
                            assignedTo: assignedNames,
                            completedDate: completedDate,
                            status: task.TINHTRANG,
                            progress: task.TIENDO_HOANTHANH || '0%'
                        };
                    });

                    newNotifications.push({
                        id: 'pending-approval',
                        type: 'pending-approval',
                        title: `⏳ Có ${pendingApprovalTasks.length} công việc chờ duyệt`,
                        message: `${pendingApprovalTasks.length} công việc đã hoàn thành đang chờ bạn duyệt`,
                        time: 'Cập nhật vừa xong',
                        unread: true,
                        details: pendingApprovalDetails,
                        totalCount: pendingApprovalTasks.length
                    });
                }

                // 3. Công việc mới
                if (newTasks.length > 0) {
                    const newTaskDetails = newTasks.slice(0, 5).map(task => {
                        const assignerInfo = userMap[task.NGUOIGIAOVIEC];
                        const assignerName = assignerInfo?.fullName ||
                            assignerInfo?.shortName ||
                            task.NGUOIGIAOVIEC ||
                            'Không rõ';

                        let assignedDate = 'Chưa xác định';
                        if (task.THOIGIANGIAOVIEC) {
                            try {
                                const assignDate = new Date(task.THOIGIANGIAOVIEC);
                                if (!isNaN(assignDate.getTime())) {
                                    assignedDate = assignDate.toLocaleString('vi-VN', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    });
                                }
                            } catch (e) {
                                console.error('Error parsing THOIGIANGIAOVIEC:', e);
                            }
                        }

                        let deadline = 'Chưa xác định';
                        if (task.NGAYMONGMUON_HOANTHANH) {
                            try {
                                const deadlineDate = new Date(task.NGAYMONGMUON_HOANTHANH);
                                if (!isNaN(deadlineDate.getTime())) {
                                    deadline = deadlineDate.toLocaleString('vi-VN', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    });
                                }
                            } catch (e) {
                                console.error('Error parsing NGAYMONGMUON_HOANTHANH:', e);
                            }
                        }

                        return {
                            name: task.CONGVIEC,
                            assignedDate: assignedDate,
                            deadline: deadline,
                            taskId: task.IDCV,
                            assignedBy: assignerName,
                            priority: task.DO_PHUC_TAP || 'Trung bình'
                        };
                    });

                    newNotifications.push({
                        id: 'new-tasks',
                        type: 'new-task',
                        title: `🆕 Có ${newTasks.length} công việc mới`,
                        message: `Bạn có ${newTasks.length} công việc mới chưa bắt đầu thực hiện`,
                        time: 'Cập nhật vừa xong',
                        unread: true,
                        details: newTaskDetails,
                        totalCount: newTasks.length
                    });
                }

                // 4. Công việc trễ hạn
                if (overdueTasks.length > 0) {
                    const overdueDetails = overdueTasks.slice(0, 5).map(task => {
                        const assignerInfo = userMap[task.NGUOIGIAOVIEC];
                        const assignerName = assignerInfo?.fullName ||
                            assignerInfo?.shortName ||
                            task.NGUOIGIAOVIEC ||
                            'Không rõ';

                        const deadline = new Date(task.NGAYMONGMUON_HOANTHANH);
                        const daysLate = Math.floor((now - deadline) / (1000 * 60 * 60 * 24));

                        return {
                            name: task.CONGVIEC,
                            deadline: deadline.toLocaleString('vi-VN', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            }),
                            daysLate: daysLate,
                            taskId: task.IDCV,
                            assignedBy: assignerName,
                            status: task.TINHTRANG
                        };
                    });

                    newNotifications.push({
                        id: 'overdue-tasks',
                        type: 'overdue',
                        title: `⚠️ Có ${overdueTasks.length} công việc trễ hạn`,
                        message: `Bạn có ${overdueTasks.length} công việc chưa hoàn thành đã quá hạn`,
                        time: 'Cập nhật vừa xong',
                        unread: true,
                        details: overdueDetails,
                        totalCount: overdueTasks.length
                    });
                }

                // 5. Công việc đến hạn hôm nay
                if (dueTodayTasks.length > 0) {
                    const dueTodayDetails = dueTodayTasks.slice(0, 5).map(task => {
                        const assignerInfo = userMap[task.NGUOIGIAOVIEC];
                        const assignerName = assignerInfo?.fullName ||
                            assignerInfo?.shortName ||
                            task.NGUOIGIAOVIEC ||
                            'Không rõ';

                        const deadline = new Date(task.NGAYMONGMUON_HOANTHANH);

                        return {
                            name: task.CONGVIEC,
                            deadline: deadline.toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit'
                            }),
                            taskId: task.IDCV,
                            assignedBy: assignerName
                        };
                    });

                    newNotifications.push({
                        id: 'due-today-tasks',
                        type: 'due-today',
                        title: `🔔 Có ${dueTodayTasks.length} công việc đến hạn hôm nay`,
                        message: `Bạn có ${dueTodayTasks.length} công việc cần hoàn thành trong ngày hôm nay`,
                        time: 'Cập nhật vừa xong',
                        unread: true,
                        details: dueTodayDetails,
                        totalCount: dueTodayTasks.length
                    });
                }

                console.log('📢 Total notifications:', newNotifications.length);
                setNotifications(newNotifications);

            } catch (error) {
                console.error('❌ Error fetching notifications:', error);
            }
        };

        const username = userData?.username;
        if (!username) return;

        fetchNotifications();
        const interval = setInterval(fetchNotifications, 1 * 60 * 1000);

        return () => {
            clearInterval(interval);
        };
    }, [userData?.username]);

    // Load custom icons
    useEffect(() => {
        const fetchCustomIcons = async () => {
            const icons = await loadCustomIcons();
            setCustomIcons(icons);
        };
        fetchCustomIcons();
    }, []);

    // ===== HẾT PHẦN SỬA =====

    // ===== HẾT PHẦN THÊM =====

    // Smooth toggle for sidebar with transition handling
    const toggleSidebar = useCallback(() => {
        setIsTransitioning(true);
        setIsSidebarOpen(prev => !prev);
        // Allow transition to complete before setting transitioning to false
        setTimeout(() => setIsTransitioning(false), 300);
    }, []);

    // Handle window resize with proper transition
    useEffect(() => {
        const handleResize = () => {
            const mobile = isMobileDevice();
            if (mobile !== isMobile) {
                setIsTransitioning(true);
                setIsMobile(mobile);
                setIsSidebarOpen(!mobile);
                setTimeout(() => setIsTransitioning(false), 300);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [isMobile]);

    // Register page actions API
    useEffect(() => {
        window.registerPageActions = (actions) => {
            setPageActions(actions);
        };

        window.clearPageActions = () => {
            setPageActions([]);
        };

        return () => {
            delete window.registerPageActions;
            delete window.clearPageActions;
        };
    }, []);

    // Handle clicks outside menus
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isProfileMenuOpen && !event.target.closest('.profile-menu-container')) {
                setIsProfileMenuOpen(false);
            }
            if (isNotificationsOpen && !event.target.closest('.notifications-container')) {
                setIsNotificationsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isProfileMenuOpen, isNotificationsOpen]);

    const handleLogout = useCallback(() => {
        authUtils.logout();
        navigate('/');
    }, [navigate]);

    const userInitial = userData?.username?.[0]?.toUpperCase() || '?';

    // ===== ⭐ RENDER NOTIFICATION CONTENT =====
    const renderNotificationContent = (notification) => {
        // ✅ THÔNG BÁO CHỜ DUYỆT - MỚI THÊM
        if (notification.type === 'pending-approval') {
            return (
                <div key={notification.id} className="px-4 py-3 hover:bg-purple-50 border-b last:border-b-0 bg-purple-25">
                    <div className="flex items-start">
                        <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center mr-2 flex-shrink-0">
                            <Award className="h-4 w-4 text-purple-600" />
                        </div>
                        <div className="flex-1">
                            <h4 className="text-sm font-medium text-purple-800">{notification.title}</h4>
                            <p className="text-xs text-purple-700 mt-1">{notification.message}</p>
                            <div className="mt-2 space-y-1">
                                {notification.details.map((item, index) => (
                                    <div
                                        key={index}
                                        className="text-xs bg-purple-100 p-2 rounded border-l-2 border-purple-400 cursor-pointer hover:bg-purple-200 transition-colors"
                                        onClick={() => {
                                            navigate('/giaoviec', {
                                                state: {
                                                    taskId: item.taskId,
                                                    openDetail: true,
                                                    autoOpenApproval: true
                                                }
                                            });
                                            setIsNotificationsOpen(false);
                                        }}
                                    >
                                        <p className="font-medium text-purple-900">{item.name}</p>
                                        <p className="text-purple-800 mt-1">
                                            👤 Người thực hiện: <span className="font-medium">{item.assignedTo}</span>
                                        </p>
                                        <p className="text-purple-800">
                                            ✅ Hoàn thành lúc: {item.completedDate}
                                        </p>
                                        <p className="text-purple-800">
                                            📊 Trạng thái: <span className="font-medium">{item.status}</span>
                                        </p>
                                        <p className="text-purple-800">
                                            📈 Tiến độ: {item.progress}
                                        </p>
                                    </div>
                                ))}
                                {notification.totalCount > 5 && (
                                    <div className="text-xs text-purple-700 italic text-center py-1">
                                        và {notification.totalCount - 5} công việc khác...
                                    </div>
                                )}
                            </div>
                            <div className="mt-2 flex justify-between items-center">
                                <p className="text-xs text-purple-600">{notification.time}</p>
                                <button
                                    onClick={() => {
                                        navigate('/giaoviec');
                                        setIsNotificationsOpen(false);
                                    }}
                                    className="text-xs text-purple-700 hover:text-purple-900 underline font-medium"
                                >
                                    Xem tất cả →
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // ✅ THÔNG BÁO DỰ ÁN MỚI - MỚI THÊM
        if (notification.type === 'new-project') {
            return (
                <div key={notification.id} className="px-4 py-3 hover:bg-green-50 border-b last:border-b-0 bg-green-25">
                    <div className="flex items-start">
                        <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center mr-2 flex-shrink-0">
                            <Briefcase className="h-4 w-4 text-green-600" />
                        </div>
                        <div className="flex-1">
                            <h4 className="text-sm font-medium text-green-800">{notification.title}</h4>
                            <p className="text-xs text-green-700 mt-1">{notification.message}</p>
                            <div className="mt-2 space-y-1">
                                {notification.details.map((item, index) => (
                                    <div
                                        key={index}
                                        className={`text-xs bg-green-100 p-2 rounded border-l-2 border-green-400 transition-colors ${isAdmin
                                            ? 'cursor-pointer hover:bg-green-200'
                                            : 'cursor-default'
                                            }`}
                                        onClick={() => {
                                            if (isAdmin) {
                                                navigate('/duan', {
                                                    state: {
                                                        projectId: item.projectId,
                                                        openDetail: true
                                                    }
                                                });
                                                setIsNotificationsOpen(false);
                                            }
                                        }}
                                    >
                                        <p className="font-medium text-green-900 flex items-center gap-1">
                                            🏗️ {item.projectName}
                                            {!isAdmin && (
                                                <span className="text-[9px] bg-gray-500 text-white px-1.5 py-0.5 rounded ml-auto">
                                                    Chỉ xem
                                                </span>
                                            )}
                                        </p>
                                        <p className="text-green-800 mt-1">
                                            👤 Người tạo: <span className="font-medium">{item.createdBy}</span>
                                        </p>
                                        <p className="text-green-800">
                                            📅 Ngày tạo: {item.createdDate}
                                        </p>
                                        <p className="text-green-800">
                                            ⏰ Hạn: {item.deadline}
                                        </p>
                                        <p className="text-green-800">
                                            🎯 Độ phức tạp: {item.complexity}
                                        </p>
                                        {item.note && (
                                            <p className="text-green-800 mt-1 text-[10px] italic">
                                                📝 {item.note}
                                            </p>
                                        )}
                                    </div>
                                ))}
                                {notification.totalCount > 5 && (
                                    <div className="text-xs text-green-700 italic text-center py-1">
                                        và {notification.totalCount - 5} dự án khác...
                                    </div>
                                )}
                            </div>
                            <div className="mt-2 flex justify-between items-center">
                                <p className="text-xs text-green-600">{notification.time}</p>
                                {isAdmin && (
                                    <button
                                        onClick={() => {
                                            navigate('/duan');
                                            setIsNotificationsOpen(false);
                                        }}
                                        className="text-xs text-green-700 hover:text-green-900 underline font-medium"
                                    >
                                        Xem tất cả →
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // ✅ Thông báo công việc mới
        if (notification.type === 'new-task') {
            return (
                <div key={notification.id} className="px-4 py-3 hover:bg-blue-50 border-b last:border-b-0 bg-blue-25">
                    <div className="flex items-start">
                        <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center mr-2 flex-shrink-0">
                            <CheckSquare className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="flex-1">
                            <h4 className="text-sm font-medium text-blue-800">{notification.title}</h4>
                            <p className="text-xs text-blue-700 mt-1">{notification.message}</p>
                            <div className="mt-2 space-y-1">
                                {notification.details.map((item, index) => (
                                    <div
                                        key={index}
                                        className="text-xs bg-blue-100 p-2 rounded border-l-2 border-blue-400 cursor-pointer hover:bg-blue-200 transition-colors"
                                        onClick={() => {
                                            navigate('/giaoviec', {
                                                state: {
                                                    taskId: item.taskId,
                                                    openDetail: true
                                                }
                                            });
                                            setIsNotificationsOpen(false);
                                        }}
                                    >
                                        <p className="font-medium text-blue-900">{item.name}</p>
                                        <p className="text-blue-800 mt-1">
                                            👤 Người giao: <span className="font-medium">{item.assignedBy}</span>
                                        </p>
                                        <p className="text-blue-800">
                                            📅 Ngày giao: {item.assignedDate}
                                        </p>
                                        <p className="text-blue-800">
                                            ⏰ Hạn: {item.deadline}
                                        </p>
                                        <p className="text-blue-800">
                                            🎯 Độ ưu tiên: {item.priority}
                                        </p>
                                    </div>
                                ))}
                                {notification.totalCount > 5 && (
                                    <div className="text-xs text-blue-700 italic text-center py-1">
                                        và {notification.totalCount - 5} công việc khác...
                                    </div>
                                )}
                            </div>
                            <div className="mt-2 flex justify-between items-center">
                                <p className="text-xs text-blue-600">{notification.time}</p>
                                <button
                                    onClick={() => {
                                        navigate('/giaoviec');
                                        setIsNotificationsOpen(false);
                                    }}
                                    className="text-xs text-blue-700 hover:text-blue-900 underline font-medium"
                                >
                                    Xem tất cả →
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // ✅ Thông báo công việc trễ hạn
        if (notification.type === 'overdue') {
            return (
                <div key={notification.id} className="px-4 py-3 hover:bg-red-50 border-b last:border-b-0 bg-red-25">
                    <div className="flex items-start">
                        <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center mr-2 flex-shrink-0">
                            <AlertCircle className="h-4 w-4 text-red-600" />
                        </div>
                        <div className="flex-1">
                            <h4 className="text-sm font-medium text-red-800">{notification.title}</h4>
                            <p className="text-xs text-red-700 mt-1">{notification.message}</p>
                            <div className="mt-2 space-y-1">
                                {notification.details.map((item, index) => (
                                    <div
                                        key={index}
                                        className="text-xs bg-red-100 p-2 rounded border-l-2 border-red-400 cursor-pointer hover:bg-red-200 transition-colors"
                                        onClick={() => {
                                            navigate('/giaoviec', {
                                                state: {
                                                    taskId: item.taskId,
                                                    openDetail: true
                                                }
                                            });
                                            setIsNotificationsOpen(false);
                                        }}
                                    >
                                        <p className="font-medium text-red-900">{item.name}</p>
                                        <p className="text-red-800 mt-1">
                                            👤 Người giao: <span className="font-medium">{item.assignedBy}</span>
                                        </p>
                                        <p className="text-red-800">
                                            ⏰ Hạn: {item.deadline}
                                        </p>
                                        <p className="text-red-900 font-medium">
                                            ⚠️ Trễ {item.daysLate} ngày
                                        </p>
                                    </div>
                                ))}
                                {notification.totalCount > 5 && (
                                    <div className="text-xs text-red-700 italic text-center py-1">
                                        và {notification.totalCount - 5} công việc khác...
                                    </div>
                                )}
                            </div>
                            <div className="mt-2 flex justify-between items-center">
                                <p className="text-xs text-red-600">{notification.time}</p>
                                <button
                                    onClick={() => {
                                        navigate('/giaoviec');
                                        setIsNotificationsOpen(false);
                                    }}
                                    className="text-xs text-red-700 hover:text-red-900 underline font-medium"
                                >
                                    Xem tất cả →
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // ✅ Thông báo công việc đến hạn hôm nay
        if (notification.type === 'due-today') {
            return (
                <div key={notification.id} className="px-4 py-3 hover:bg-orange-50 border-b last:border-b-0 bg-orange-25">
                    <div className="flex items-start">
                        <div className="h-8 w-8 rounded-full bg-orange-100 flex items-center justify-center mr-2 flex-shrink-0">
                            <Clock className="h-4 w-4 text-orange-600" />
                        </div>
                        <div className="flex-1">
                            <h4 className="text-sm font-medium text-orange-800">{notification.title}</h4>
                            <p className="text-xs text-orange-700 mt-1">{notification.message}</p>
                            <div className="mt-2 space-y-1">
                                {notification.details.map((item, index) => (
                                    <div
                                        key={index}
                                        className="text-xs bg-orange-100 p-2 rounded border-l-2 border-orange-400 cursor-pointer hover:bg-orange-200 transition-colors"
                                        onClick={() => {
                                            navigate('/giaoviec', {
                                                state: {
                                                    taskId: item.taskId,
                                                    openDetail: true
                                                }
                                            });
                                            setIsNotificationsOpen(false);
                                        }}
                                    >
                                        <p className="font-medium text-orange-900">{item.name}</p>
                                        <p className="text-orange-800 mt-1">
                                            👤 Người giao: <span className="font-medium">{item.assignedBy}</span>
                                        </p>
                                        <p className="text-orange-800">
                                            ⏰ Hạn: {item.deadline}
                                        </p>
                                    </div>
                                ))}
                                {notification.totalCount > 5 && (
                                    <div className="text-xs text-orange-700 italic text-center py-1">
                                        và {notification.totalCount - 5} công việc khác...
                                    </div>
                                )}
                            </div>
                            <div className="mt-2 flex justify-between items-center">
                                <p className="text-xs text-orange-600">{notification.time}</p>
                                <button
                                    onClick={() => {
                                        navigate('/giaoviec');
                                        setIsNotificationsOpen(false);
                                    }}
                                    className="text-xs text-orange-700 hover:text-orange-900 underline font-medium"
                                >
                                    Xem tất cả →
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // Default notification
        return null;
    };


    return (
        <div className="min-h-screen">
            {/* Mobile Sidebar Backdrop with improved animation */}
            {isSidebarOpen && isMobile && (
                <div
                    className="fixed inset-0 bg-gray-800/60 z-40 backdrop-blur-sm transition-opacity duration-300"
                    onClick={toggleSidebar}
                />
            )}

            {/* Sidebar with improved transition */}
            <aside
                className={`fixed top-0 left-0 h-full transform transition-all duration-300 ease-in-out z-50 shadow-xl overflow-hidden
                ${isMobile
                        ? (isSidebarOpen ? 'translate-x-0' : '-translate-x-full')
                        : (isSidebarOpen ? 'w-[280px]' : 'w-[68px]')}`}
                style={{
                    transitionProperty: 'transform, width',
                    willChange: isTransitioning ? 'transform, width' : 'auto'
                }}
            >
                <Sidebar
                    isSidebarOpen={isSidebarOpen}
                    isMobile={isMobile}
                    userData={userData}
                    userInitial={userInitial}
                    menuItems={menuItems}
                    location={location}
                    navigate={navigate}
                    handleLogout={handleLogout}
                    setIsSidebarOpen={setIsSidebarOpen}
                    customIcons={customIcons}
                    isAdmin={isAdmin}
                    onIconUploadClick={(menuItem) => setIconUploadModal({ isOpen: true, menuItem })}
                />
            </aside>

            {/* Main Content with improved transition */}
            <div
                className={`transition-all duration-300 ${isMobile ? '' : (isSidebarOpen ? 'lg:pl-[280px]' : 'lg:pl-[68px]')}`}
                style={{ willChange: isTransitioning ? 'padding' : 'auto' }}
            >
                <Header
                    isSidebarOpen={isSidebarOpen}
                    isMobile={isMobile}
                    toggleSidebar={toggleSidebar}
                    location={location}
                    navigate={navigate}
                    userData={userData}
                    userInitial={userInitial}
                    isProfileMenuOpen={isProfileMenuOpen}
                    setIsProfileMenuOpen={setIsProfileMenuOpen}
                    isNotificationsOpen={isNotificationsOpen}
                    setIsNotificationsOpen={setIsNotificationsOpen}
                    notifications={notifications}
                    handleLogout={handleLogout}
                    pageActions={pageActions}
                    setIsSidebarOpen={setIsSidebarOpen}
                    renderNotificationContent={renderNotificationContent}
                />

                {/* Main Content */}
                <main className={`mt-16 ${pageActions.length > 0 ? 'pt-12' : 'pt-0'} h-[calc(100vh-4rem)] overflow-hidden transition-all duration-300`}>
                    <div className="h-full overflow-auto">
                        {children}
                    </div>
                </main>
            </div>

            {/* Icon Upload Modal */}
            <IconUploadModal
                isOpen={iconUploadModal.isOpen}
                onClose={() => setIconUploadModal({ isOpen: false, menuItem: null })}
                menuItem={iconUploadModal.menuItem}
                onUploadSuccess={(menuId, iconUrl) => {
                    setCustomIcons(prev => ({
                        ...prev,
                        [menuId]: iconUrl
                    }));
                }}
            />
        </div>
    );
};

export default memo(MainLayout);