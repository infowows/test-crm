import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Edit, Trash, Search, Filter, Image, X, Upload, Eye, EyeOff, Shield, Calendar, Phone, User, Mail, Building, ChevronLeft, ChevronRight } from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import authUtils from '../utils/authUtils';
import { getAllMenuIds, menuItems } from '../config/menuConfig';

const NguoiDungManagement = () => {
    // State Management
    const [users, setUsers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [positions, setPositions] = useState([]);
    const [currentUser, setCurrentUser] = useState({
        username: '',
        ma_nhan_vien: '',
        ten_nguoi_dung: '',
        ten_rut_gon: '',
        password: '123456',
        phan_quyen: 'User',
        chuc_vu: '',
        phong: '',
        view: '',
        so_dien_thoai: '',
        ZALO_ID: '',
        email: '',
        image: '',
        ngay_tao: new Date().toISOString().split('T')[0]
    });
    const [showModal, setShowModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [search, setSearch] = useState('');
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'ascending' });
    const [isEditMode, setIsEditMode] = useState(false);
    const [filterRole, setFilterRole] = useState('TẤT CẢ');
    const [filterDepartment, setFilterDepartment] = useState('TẤT CẢ');
    const [filterPosition, setFilterPosition] = useState('TẤT CẢ');
    const [selectedImage, setSelectedImage] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const dropZoneRef = useRef(null);
    const [availableMenus, setAvailableMenus] = useState([]);
    const [selectedMenus, setSelectedMenus] = useState([]);
    const [isDragging, setIsDragging] = useState(false);

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // Responsive states
    const [isMobile, setIsMobile] = useState(false);
    const [isTablet, setIsTablet] = useState(false);

    // Collapsed groups
    const [collapsedMenuGroups, setCollapsedMenuGroups] = useState(new Set());

    // Detect screen size
    useEffect(() => {
        const checkScreenSize = () => {
            setIsMobile(window.innerWidth < 768);
            setIsTablet(window.innerWidth >= 768 && window.innerWidth < 1024);
        };

        checkScreenSize();
        window.addEventListener('resize', checkScreenSize);
        return () => window.removeEventListener('resize', checkScreenSize);
    }, []);

    // Load menu IDs from config
    useEffect(() => {
        try {
            const menus = getAllMenuIds();
            setAvailableMenus(Array.isArray(menus) ? menus : []);
        } catch (error) {
            console.error('Error loading menus:', error);
            setAvailableMenus([]);
        }
    }, []);

    // Fetch functions
    const fetchUsers = async () => {
        try {
            const response = await authUtils.apiRequest('DSNV', 'Find', {});
            setUsers(Array.isArray(response) ? response : []);
        } catch (error) {
            console.error('Error fetching users:', error);
            toast.error('Lỗi khi tải danh sách người dùng');
            setUsers([]);
        }
    };

    const fetchDepartments = async () => {
        try {
            const response = await authUtils.apiRequest('CD_PHONGBAN', 'Find', {});
            setDepartments(Array.isArray(response) ? response : []);
        } catch (error) {
            console.error('Error fetching departments:', error);
            toast.error('Lỗi khi tải danh sách phòng ban');
            setDepartments([]);
        }
    };

    const fetchPositions = async () => {
        try {
            const response = await authUtils.apiRequest('CD_CHUCVU', 'Find', {});
            setPositions(Array.isArray(response) ? response : []);
        } catch (error) {
            console.error('Error fetching positions:', error);
            toast.error('Lỗi khi tải danh sách chức vụ');
            setPositions([]);
        }
    };

    // Initial data fetch
    useEffect(() => {
        const initializeData = async () => {
            setIsLoading(true);
            try {
                const userData = authUtils.getUserData();
                const isAdminUser = userData && userData.phan_quyen === 'Admin';
                setIsAdmin(isAdminUser);

                await Promise.all([
                    fetchUsers(),
                    fetchDepartments(),
                    fetchPositions()
                ]);
            } catch (error) {
                console.error('Error initializing data:', error);
                toast.error('Lỗi khi khởi tạo dữ liệu');
            } finally {
                setIsLoading(false);
            }
        };

        initializeData();
    }, []);

    // Event handlers
    const handleInputChange = (field, value) => {
        try {
            setCurrentUser(prev => ({
                ...prev,
                [field]: value
            }));
        } catch (error) {
            console.error('Error in handleInputChange:', error);
            toast.error('Lỗi khi cập nhật thông tin');
        }
    };

    const handleMenuPermissionChange = (menuId, isChecked) => {
        try {
            let newSelectedMenus;
            if (isChecked) {
                newSelectedMenus = [...selectedMenus, menuId];
            } else {
                newSelectedMenus = selectedMenus.filter(id => id !== menuId);
            }
            setSelectedMenus(newSelectedMenus);

            const menuString = newSelectedMenus.join(', ');
            handleInputChange('view', menuString);
        } catch (error) {
            console.error('Error in handleMenuPermissionChange:', error);
            toast.error('Lỗi khi cập nhật quyền menu');
        }
    };

    const handleToggleAllMenus = (isChecked) => {
        try {
            if (isChecked) {
                const allMenuIds = availableMenus.map(menu => menu.id);
                setSelectedMenus(allMenuIds);
                handleInputChange('view', allMenuIds.join(', '));
            } else {
                setSelectedMenus([]);
                handleInputChange('view', '');
            }
        } catch (error) {
            console.error('Error in handleToggleAllMenus:', error);
            toast.error('Lỗi khi cập nhật tất cả quyền menu');
        }
    };

    const toggleMenuGroup = (groupKey) => {
        const newCollapsed = new Set(collapsedMenuGroups);
        if (newCollapsed.has(groupKey)) {
            newCollapsed.delete(groupKey);
        } else {
            newCollapsed.add(groupKey);
        }
        setCollapsedMenuGroups(newCollapsed);
    };

    // Image upload handlers
    const handleImageUpload = async (file) => {
        if (!file) return;

        try {
            const reader = new FileReader();
            reader.onloadend = () => {
                setSelectedImage(reader.result);
            };
            reader.readAsDataURL(file);

            const toastId = toast.loading("Đang tải ảnh lên...");

            const result = await authUtils.uploadImage(file);

            if (result && result.success && result.url) {
                handleInputChange('image', result.url);
                setSelectedImage(result.url);
                toast.update(toastId, {
                    render: "Tải ảnh thành công",
                    type: "success",
                    isLoading: false,
                    autoClose: 2000
                });
            } else {
                throw new Error("Không thể lấy URL ảnh");
            }
        } catch (error) {
            console.error('Error uploading image:', error);
            toast.error('Lỗi khi tải ảnh: ' + error.message);
            setSelectedImage(null);
        }
    };

    const handleDragEnter = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const file = e.dataTransfer.files[0];

            if (!authUtils.validateImage || typeof authUtils.validateImage !== 'function') {
                toast.error('Chức năng validate ảnh chưa được cấu hình');
                return;
            }

            const validation = authUtils.validateImage(file);

            if (!validation.isValid) {
                toast.error(validation.errors.join('\n'));
                return;
            }

            setCurrentUser(prev => ({
                ...prev,
                FILE_IMAGE: file
            }));

            const reader = new FileReader();
            reader.onloadend = () => {
                setSelectedImage(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleImageChange = (event) => {
        if (event.target.files && event.target.files[0]) {
            const file = event.target.files[0];

            if (!authUtils.validateImage || typeof authUtils.validateImage !== 'function') {
                toast.error('Chức năng validate ảnh chưa được cấu hình');
                return;
            }

            const validation = authUtils.validateImage(file);

            if (!validation.isValid) {
                toast.error(validation.errors.join('\n'));
                return;
            }

            setCurrentUser(prev => ({
                ...prev,
                FILE_IMAGE: file
            }));

            const reader = new FileReader();
            reader.onloadend = () => {
                setSelectedImage(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    // Modal handlers
    const handleOpenModal = (user = null) => {
        if (!isAdmin) {
            toast.error('Bạn không có quyền thực hiện chức năng này!');
            return;
        }

        try {
            if (user) {
                setIsEditMode(true);
                setCurrentUser({
                    username: user.username || '',
                    ma_nhan_vien: user.ma_nhan_vien || '',
                    ten_nguoi_dung: user.ten_nguoi_dung || '',
                    ten_rut_gon: user.ten_rut_gon || '',
                    password: user.password || '',
                    phan_quyen: user.phan_quyen || 'User',
                    chuc_vu: user.chuc_vu || '',
                    phong: user.phong || '',
                    view: user.view || '',
                    so_dien_thoai: user.so_dien_thoai || '',
                    ZALO_ID: user.ZALO_ID || '',
                    email: user.email || '',
                    image: user.image || '',
                    ngay_tao: user.ngay_tao || ''
                });

                setSelectedImage(user.image || null);

                // Sync selectedMenus from user.view
                const userMenus = user.view ? user.view.split(',').map(m => m.trim()).filter(Boolean) : [];
                setSelectedMenus(userMenus);
            } else {
                setIsEditMode(false);
                setCurrentUser({
                    username: '',
                    ma_nhan_vien: '',
                    ten_nguoi_dung: '',
                    ten_rut_gon: '',
                    password: '123456',
                    phan_quyen: 'User',
                    chuc_vu: '',
                    phong: '',
                    view: '',
                    so_dien_thoai: '',
                    ZALO_ID: '',
                    email: '',
                    image: '',
                    ngay_tao: new Date().toISOString().split('T')[0]
                });
                setSelectedImage(null);
                setSelectedMenus([]);
            }
            setShowPassword(false);
            setShowModal(true);
        } catch (error) {
            console.error('Error opening modal:', error);
            toast.error('Lỗi khi mở form');
        }
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setIsEditMode(false);
        setSelectedImage(null);
        setSelectedMenus([]);
        setCollapsedMenuGroups(new Set());
        setCurrentUser({
            username: '',
            ma_nhan_vien: '',
            ten_nguoi_dung: '',
            ten_rut_gon: '',
            password: '123456',
            phan_quyen: 'User',
            chuc_vu: '',
            phong: '',
            view: '',
            so_dien_thoai: '',
            ZALO_ID: '',
            email: '',
            image: '',
            ngay_tao: new Date().toISOString().split('T')[0]
        });
    };

    // Validation
    const validateUser = (user) => {
        const errors = [];
        if (!user.ten_nguoi_dung) errors.push('Tên người dùng không được để trống');
        if (!user.username) errors.push('Tên đăng nhập không được để trống');
        if (!isEditMode && !user.password) errors.push('Mật khẩu không được để trống');
        if (!user.email) errors.push('Email không được để trống');

        if (user.email && !/\S+@\S+\.\S+/.test(user.email)) {
            errors.push('Email không hợp lệ');
        }

        if (!isEditMode && user.password && user.password.length < 6) {
            errors.push('Mật khẩu phải có ít nhất 6 ký tự');
        }

        if (user.so_dien_thoai && !/^\d{10,11}$/.test(user.so_dien_thoai)) {
            errors.push('Số điện thoại không hợp lệ (10-11 chữ số)');
        }

        return errors;
    };

    // Save user
    const handleSaveUser = async () => {
        if (isSubmitting || !isAdmin) {
            if (!isAdmin) {
                toast.error('Bạn không có quyền thực hiện chức năng này!');
            }
            return;
        }

        try {
            setIsSubmitting(true);
            const errors = validateUser(currentUser);
            if (errors.length > 0) {
                toast.error(errors.join('\n'));
                setIsSubmitting(false);
                return;
            }

            let userToSave = { ...currentUser };

            if (userToSave.FILE_IMAGE) {
                try {
                    const uploadResult = await authUtils.uploadImage(userToSave.FILE_IMAGE);
                    if (uploadResult && uploadResult.success && uploadResult.url) {
                        userToSave.image = uploadResult.url;
                    } else {
                        throw new Error("Không thể lấy URL ảnh");
                    }
                } catch (error) {
                    toast.error('Lỗi khi tải ảnh: ' + error.message);
                    setIsSubmitting(false);
                    return;
                }
            }

            delete userToSave.FILE_IMAGE;

            if (isEditMode) {
                await authUtils.apiRequest('DSNV', 'Edit', {
                    "Rows": [userToSave]
                });
                toast.success('Cập nhật thông tin người dùng thành công!');
            } else {
                const existingUsers = await authUtils.apiRequest('DSNV', 'Find', {});

                const exists = existingUsers.some(user =>
                    user.username.toLowerCase() === userToSave.username.toLowerCase()
                );

                if (exists) {
                    toast.error('Tên đăng nhập này đã tồn tại!');
                    setIsSubmitting(false);
                    return;
                }

                await authUtils.apiRequest('DSNV', 'Add', {
                    "Rows": [userToSave]
                });
                toast.success('Thêm người dùng mới thành công!');
            }

            await fetchUsers();
            handleCloseModal();
        } catch (error) {
            console.error('Error saving user:', error);
            toast.error('Có lỗi xảy ra: ' + (error.message || 'Không thể lưu thông tin người dùng'));
        } finally {
            setIsSubmitting(false);
        }
    };

    // Delete handlers
    const handleOpenDeleteConfirmation = (user) => {
        if (!isAdmin) {
            toast.error('Bạn không có quyền xóa người dùng!');
            return;
        }
        setUserToDelete(user);
        setShowDeleteConfirmation(true);
    };

    const handleCloseDeleteConfirmation = () => {
        setShowDeleteConfirmation(false);
        setUserToDelete(null);
    };

    const handleDeleteUser = async () => {
        if (!userToDelete) return;

        try {
            setIsDeleting(true);
            await authUtils.apiRequest('DSNV', 'Delete', {
                "Rows": [{ "username": userToDelete.username }]
            });
            toast.success('Xóa người dùng thành công!');
            await fetchUsers();
            handleCloseDeleteConfirmation();
        } catch (error) {
            console.error('Error deleting user:', error);
            toast.error('Có lỗi xảy ra khi xóa người dùng');
        } finally {
            setIsDeleting(false);
        }
    };

    // Sorting and filtering
    const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const getSortedItems = useCallback(() => {
        if (!Array.isArray(users)) return [];

        const sortableItems = [...users];
        if (sortConfig.key) {
            sortableItems.sort((a, b) => {
                const keyA = a[sortConfig.key] || '';
                const keyB = b[sortConfig.key] || '';

                if (keyA < keyB) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (keyA > keyB) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [users, sortConfig]);

    // Filter options
    const departmentOptions = ['TẤT CẢ', ...(departments && departments.length > 0 ? departments.map(d => d.PHONGBAN).filter(Boolean) : [])];
    const positionOptions = ['TẤT CẢ', ...(positions && positions.length > 0 ? positions.map(p => p.CHUCVU).filter(Boolean) : [])];
    const roleOptions = ['TẤT CẢ', 'Admin', 'Quản lý', 'User'];

    // Filtering
    const filteredItems = getSortedItems().filter(user => {
        const matchesSearch =
            (user.ten_nguoi_dung?.toLowerCase().includes(search.toLowerCase()) ||
                user.username?.toLowerCase().includes(search.toLowerCase()) ||
                user.ma_nhan_vien?.toLowerCase().includes(search.toLowerCase()) ||
                user.email?.toLowerCase().includes(search.toLowerCase()) ||
                user.so_dien_thoai?.toLowerCase().includes(search.toLowerCase()) ||
                user.ZALO_ID?.toLowerCase().includes(search.toLowerCase()));

        const matchesDepartment = filterDepartment === 'TẤT CẢ' ||
            user.phong === filterDepartment;

        const matchesPosition = filterPosition === 'TẤT CẢ' ||
            user.chuc_vu === filterPosition;

        const matchesRole = filterRole === 'TẤT CẢ' || user.phan_quyen === filterRole;

        return matchesSearch && matchesDepartment && matchesPosition && matchesRole;
    });

    // Pagination
    const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentItems = filteredItems.slice(startIndex, endIndex);

    useEffect(() => {
        setCurrentPage(1);
    }, [search, filterRole, filterDepartment, filterPosition]);

    const getSortIcon = (key) => {
        if (sortConfig.key !== key) {
            return null;
        }
        return sortConfig.direction === 'ascending' ? '↑' : '↓';
    };

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const formatDate = (dateString) => {
        if (!dateString) return '—';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('vi-VN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            });
        } catch (error) {
            return '—';
        }
    };

    // Loading screen
    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Đang tải dữ liệu...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
            <div className="mx-auto p-3 lg:p-4">
                <div className="bg-white rounded-xl shadow-lg p-3 lg:p-5 mb-4 border border-gray-100">
                    {/* Header Section */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3">
                        <div className="flex items-center gap-2">
                            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-2 rounded-lg">
                                <User className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl lg:text-2xl font-bold text-gray-800">Quản Lý Người Dùng</h1>
                                <p className="text-gray-600 text-xs">Quản lý thông tin và phân quyền người dùng</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`flex-1 sm:flex-none px-3 py-2 rounded-lg border transition-all duration-200 flex items-center justify-center gap-2 text-xs font-medium ${showFilters
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                    }`}
                            >
                                <Filter className="w-4 h-4" />
                                {showFilters ? "Ẩn bộ lọc" : "Bộ lọc"}
                            </button>
                            {isAdmin && (
                                <button
                                    onClick={() => handleOpenModal()}
                                    className="flex-1 sm:flex-none bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white px-3 py-2 rounded-lg flex items-center justify-center gap-2 transition-all duration-200 shadow-md hover:shadow-lg text-xs font-medium"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span className="hidden sm:inline">Thêm mới</span>
                                    <span className="sm:hidden">Thêm</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Search & Filters Section */}
                    <div className="mb-4 space-y-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm theo tên, mã NV, username, email, SĐT..."
                                className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm bg-gray-50 hover:bg-white"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        {showFilters && (
                            <div className="bg-gradient-to-r from-gray-50 to-blue-50 p-3 rounded-lg border border-gray-200">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                                            <Building className="w-3.5 h-3.5" />
                                            Phòng ban
                                        </label>
                                        <select
                                            value={filterDepartment}
                                            onChange={(e) => setFilterDepartment(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm bg-white"
                                        >
                                            {departmentOptions.map((dept, index) => (
                                                <option key={`filter-dept-${index}`} value={dept}>
                                                    {dept}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                                            <User className="w-3.5 h-3.5" />
                                            Chức vụ
                                        </label>
                                        <select
                                            value={filterPosition}
                                            onChange={(e) => setFilterPosition(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all text-sm bg-white"
                                        >
                                            {positionOptions.map((pos, index) => (
                                                <option key={`filter-pos-${index}`} value={pos}>
                                                    {pos}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                                            <Shield className="w-3.5 h-3.5" />
                                            Phân quyền
                                        </label>
                                        <select
                                            value={filterRole}
                                            onChange={(e) => setFilterRole(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all text-sm bg-white"
                                        >
                                            {roleOptions.map((role, index) => (
                                                <option key={`filter-role-${index}`} value={role}>
                                                    {role}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Statistics cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 lg:gap-3 mb-4">
                        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-3 text-white">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xs opacity-90 mb-0.5">Tổng số</h3>
                                    <p className="text-xl font-bold">{users.length}</p>
                                </div>
                                <User className="w-7 h-7 opacity-80" />
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-3 text-white">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xs opacity-90 mb-0.5">Admin</h3>
                                    <p className="text-xl font-bold">
                                        {users.filter(user => user.phan_quyen === 'Admin').length}
                                    </p>
                                </div>
                                <Shield className="w-7 h-7 opacity-80" />
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-3 text-white">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xs opacity-90 mb-0.5">Quản lý</h3>
                                    <p className="text-xl font-bold">
                                        {users.filter(user => user.phan_quyen === 'Quản lý').length}
                                    </p>
                                </div>
                                <User className="w-7 h-7 opacity-80" />
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-3 text-white">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xs opacity-90 mb-0.5">User</h3>
                                    <p className="text-xl font-bold">
                                        {users.filter(user => user.phan_quyen === 'User').length}
                                    </p>
                                </div>
                                <User className="w-7 h-7 opacity-80" />
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-gray-500 to-gray-600 rounded-lg p-3 text-white">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xs opacity-90 mb-0.5">Phòng ban</h3>
                                    <p className="text-xl font-bold">{departments.length}</p>
                                </div>
                                <Building className="w-7 h-7 opacity-80" />
                            </div>
                        </div>
                    </div>

                    {/* Table Section */}
                    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Ảnh
                                        </th>
                                        <th
                                            className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                                            onClick={() => requestSort('ma_nhan_vien')}
                                        >
                                            <div className="flex items-center gap-1">
                                                Mã NV {getSortIcon('ma_nhan_vien')}
                                            </div>
                                        </th>
                                        <th
                                            className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                                            onClick={() => requestSort('ten_nguoi_dung')}
                                        >
                                            <div className="flex items-center gap-1">
                                                Họ tên {getSortIcon('ten_nguoi_dung')}
                                            </div>
                                        </th>
                                        <th
                                            className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                                            onClick={() => requestSort('username')}
                                        >
                                            <div className="flex items-center gap-1">
                                                Username {getSortIcon('username')}
                                            </div>
                                        </th>
                                        <th
                                            className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                                            onClick={() => requestSort('phan_quyen')}
                                        >
                                            <div className="flex items-center gap-1">
                                                Quyền {getSortIcon('phan_quyen')}
                                            </div>
                                        </th>
                                        {!isMobile && (
                                            <>
                                                <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Chức vụ
                                                </th>
                                                <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Phòng ban
                                                </th>
                                                <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Liên hệ
                                                </th>
                                            </>
                                        )}
                                        <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Thao tác
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {currentItems.length > 0 ? (
                                        currentItems.map((user, index) => (
                                            <tr key={`user-row-${user.username || index}`} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-3 py-2.5 whitespace-nowrap">
                                                    {user.image ? (
                                                        <div className="w-9 h-9 relative">
                                                            <img
                                                                src={user.image}
                                                                alt={user.ten_nguoi_dung}
                                                                className="w-full h-full object-cover rounded-full border-2 border-gray-200"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="w-9 h-9 flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 rounded-full border-2 border-gray-200">
                                                            <User className="w-4 h-4 text-gray-400" />
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap">
                                                    <div className="text-sm font-medium text-gray-900">
                                                        {user.ma_nhan_vien || '—'}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap">
                                                    <div className="text-sm font-medium text-gray-900">
                                                        {user.ten_nguoi_dung}
                                                    </div>
                                                    {user.ten_rut_gon && (
                                                        <div className="text-xs text-gray-500">
                                                            {user.ten_rut_gon}
                                                        </div>
                                                    )}
                                                    {isMobile && (
                                                        <div className="text-xs text-gray-500 mt-0.5">
                                                            {user.phan_quyen} • {user.email}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap text-sm text-gray-700">
                                                    <div className="font-mono bg-gray-100 px-2 py-0.5 rounded text-xs">
                                                        {user.username}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.phan_quyen === 'Admin'
                                                        ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                                        : user.phan_quyen === 'Quản lý'
                                                            ? 'bg-orange-100 text-orange-800 border border-orange-200'
                                                            : 'bg-blue-100 text-blue-800 border border-blue-200'
                                                        }`}>
                                                        {user.phan_quyen === 'Admin' && <Shield className="w-3 h-3 mr-1" />}
                                                        {user.phan_quyen === 'Quản lý' && <User className="w-3 h-3 mr-1" />}
                                                        {user.phan_quyen === 'User' && <User className="w-3 h-3 mr-1" />}
                                                        {user.phan_quyen}
                                                    </span>
                                                </td>
                                                {!isMobile && (
                                                    <>
                                                        <td className="px-3 py-2.5 whitespace-nowrap text-sm text-gray-700">
                                                            {user.chuc_vu || '—'}
                                                        </td>
                                                        <td className="px-3 py-2.5 whitespace-nowrap text-sm text-gray-700">
                                                            {user.phong || '—'}
                                                        </td>
                                                        <td className="px-3 py-2.5 whitespace-nowrap text-sm text-gray-700">
                                                            <div className="space-y-0.5 text-xs">
                                                                {user.email && (
                                                                    <div className="flex items-center gap-1.5">
                                                                        <Mail className="w-3 h-3 text-gray-400 flex-shrink-0" />
                                                                        <span className="truncate max-w-[150px]">{user.email}</span>
                                                                    </div>
                                                                )}
                                                                {user.so_dien_thoai && (
                                                                    <div className="flex items-center gap-1.5">
                                                                        <Phone className="w-3 h-3 text-gray-400 flex-shrink-0" />
                                                                        <span>{user.so_dien_thoai}</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </>
                                                )}
                                                <td className="px-3 py-2.5 whitespace-nowrap text-center">
                                                    <div className="flex justify-center space-x-1">
                                                        {isAdmin && (
                                                            <>
                                                                <button
                                                                    onClick={() => handleOpenModal(user)}
                                                                    className="text-indigo-600 hover:text-indigo-900 p-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
                                                                    title="Sửa"
                                                                >
                                                                    <Edit className="h-4 w-4" />
                                                                </button>
                                                                <button
                                                                    onClick={() => handleOpenDeleteConfirmation(user)}
                                                                    className="text-red-600 hover:text-red-900 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                                                                    title="Xóa"
                                                                >
                                                                    <Trash className="h-4 w-4" />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr key="no-data-row">
                                            <td colSpan={isMobile ? "6" : "9"} className="px-3 py-8 text-center">
                                                <div className="flex flex-col items-center gap-2">
                                                    <User className="w-10 h-10 text-gray-300" />
                                                    <p className="text-gray-500 text-sm">Không tìm thấy dữ liệu</p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {filteredItems.length > 0 && (
                            <div className="flex flex-col sm:flex-row justify-between items-center px-4 py-3 bg-gray-50 border-t border-gray-200 gap-3">
                                <div className="flex items-center gap-2 text-sm text-gray-700">
                                    <span>Hiển thị</span>
                                    <select
                                        value={itemsPerPage}
                                        onChange={(e) => {
                                            setItemsPerPage(Number(e.target.value));
                                            setCurrentPage(1);
                                        }}
                                        className="border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value={5}>5</option>
                                        <option value={10}>10</option>
                                        <option value={20}>20</option>
                                        <option value={50}>50</option>
                                        <option value={100}>100</option>
                                    </select>
                                    <span>/ {filteredItems.length} bản ghi</span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className={`p-2 rounded-lg border transition-all ${currentPage === 1
                                            ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                                            : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                                            }`}
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                    </button>

                                    <div className="flex items-center gap-1">
                                        {[...Array(totalPages)].map((_, index) => {
                                            const pageNumber = index + 1;
                                            if (
                                                pageNumber === 1 ||
                                                pageNumber === totalPages ||
                                                (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                                            ) {
                                                return (
                                                    <button
                                                        key={pageNumber}
                                                        onClick={() => setCurrentPage(pageNumber)}
                                                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${currentPage === pageNumber
                                                            ? 'bg-indigo-600 text-white'
                                                            : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                                                            }`}
                                                    >
                                                        {pageNumber}
                                                    </button>
                                                );
                                            } else if (
                                                pageNumber === currentPage - 2 ||
                                                pageNumber === currentPage + 2
                                            ) {
                                                return <span key={pageNumber} className="px-1 text-gray-500">...</span>;
                                            }
                                            return null;
                                        })}
                                    </div>

                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className={`p-2 rounded-lg border transition-all ${currentPage === totalPages
                                            ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                                            : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                                            }`}
                                    >
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Add/Edit User Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className={`bg-white rounded-xl shadow-2xl w-full ${isMobile ? 'h-full' : 'max-w-6xl max-h-[95vh]'} overflow-hidden flex flex-col`}>
                        {/* Modal Header */}
                        <div className="flex justify-between items-center border-b border-gray-200 p-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
                            <div className="flex items-center gap-2">
                                <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                                    <User className="w-5 h-5" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold">
                                        {isEditMode ? 'Cập nhật người dùng' : 'Thêm người dùng mới'}
                                    </h2>
                                    <p className="text-indigo-100 text-xs">
                                        {isEditMode ? 'Chỉnh sửa thông tin và phân quyền' : 'Tạo tài khoản mới'}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={handleCloseModal}
                                className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="flex-1 overflow-y-auto p-4">
                            <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : isTablet ? 'grid-cols-2' : 'grid-cols-3'}`}>
                                {/* Basic Information */}
                                <div className="space-y-4">
                                    <div className="border-l-4 border-indigo-500 pl-3">
                                        <h3 className="text-base font-semibold text-gray-800">Thông tin cơ bản</h3>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Mã nhân viên
                                        </label>
                                        <input
                                            type="text"
                                            value={currentUser.ma_nhan_vien}
                                            onChange={(e) => handleInputChange('ma_nhan_vien', e.target.value)}
                                            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm"
                                            placeholder="Nhập mã nhân viên"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Họ và tên <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={currentUser.ten_nguoi_dung}
                                            onChange={(e) => handleInputChange('ten_nguoi_dung', e.target.value)}
                                            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm"
                                            placeholder="Nhập họ và tên"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Tên rút gọn
                                        </label>
                                        <input
                                            type="text"
                                            value={currentUser.ten_rut_gon}
                                            onChange={(e) => handleInputChange('ten_rut_gon', e.target.value)}
                                            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm"
                                            placeholder="Nhập tên rút gọn"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Username <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={currentUser.username}
                                            onChange={(e) => handleInputChange('username', e.target.value)}
                                            className={`w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm ${isEditMode ? 'bg-gray-100' : ''}`}
                                            placeholder="Nhập username"
                                            readOnly={isEditMode}
                                        />
                                        {isEditMode && (
                                            <p className="text-xs text-gray-500 mt-1">
                                                Username không thể thay đổi
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Mật khẩu {!isEditMode && <span className="text-red-500">*</span>}
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                value={currentUser.password}
                                                onChange={(e) => handleInputChange('password', e.target.value)}
                                                className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 pr-10 transition-all text-sm"
                                                placeholder={isEditMode ? "Để trống nếu không đổi" : "Nhập mật khẩu"}
                                            />
                                            <button
                                                type="button"
                                                onClick={togglePasswordVisibility}
                                                className="absolute inset-y-0 right-0 flex items-center pr-3"
                                            >
                                                {showPassword ? (
                                                    <EyeOff className="h-4 w-4 text-gray-400" />
                                                ) : (
                                                    <Eye className="h-4 w-4 text-gray-400" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Email <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="email"
                                            value={currentUser.email}
                                            onChange={(e) => handleInputChange('email', e.target.value)}
                                            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm"
                                            placeholder="Nhập email"
                                        />
                                    </div>
                                </div>

                                {/* Job Information & Contact */}
                                <div className="space-y-4">
                                    <div className="border-l-4 border-green-500 pl-3">
                                        <h3 className="text-base font-semibold text-gray-800">Công việc & Liên hệ</h3>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Chức vụ
                                        </label>
                                        <select
                                            value={currentUser.chuc_vu}
                                            onChange={(e) => handleInputChange('chuc_vu', e.target.value)}
                                            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white text-sm"
                                        >
                                            <option value="">Chọn chức vụ</option>
                                            {positions && positions.length > 0 && positions.map((pos, index) => (
                                                <option key={`position-option-${index}-${pos.STT}`} value={pos.CHUCVU}>
                                                    {pos.CHUCVU}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Phòng ban
                                        </label>
                                        <select
                                            value={currentUser.phong}
                                            onChange={(e) => handleInputChange('phong', e.target.value)}
                                            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white text-sm"
                                        >
                                            <option value="">Chọn phòng ban</option>
                                            {departments && departments.length > 0 && departments.map((dept, index) => (
                                                <option key={`department-option-${index}-${dept.STT}`} value={dept.PHONGBAN}>
                                                    {dept.PHONGBAN}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Số điện thoại
                                        </label>
                                        <input
                                            type="tel"
                                            value={currentUser.so_dien_thoai}
                                            onChange={(e) => handleInputChange('so_dien_thoai', e.target.value)}
                                            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm"
                                            placeholder="Nhập số điện thoại"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Zalo ID
                                        </label>
                                        <input
                                            type="text"
                                            value={currentUser.ZALO_ID}
                                            onChange={(e) => handleInputChange('ZALO_ID', e.target.value)}
                                            className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm"
                                            placeholder="Nhập Zalo ID"
                                        />
                                    </div>

                                    {/* Role Selection */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Phân quyền <span className="text-red-500">*</span>
                                        </label>
                                        <div className="grid grid-cols-3 gap-2">
                                            <label className="flex items-center p-2.5 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                                                <input
                                                    type="radio"
                                                    name="role"
                                                    value="Admin"
                                                    checked={currentUser.phan_quyen === 'Admin'}
                                                    onChange={(e) => handleInputChange('phan_quyen', e.target.value)}
                                                    className="mr-2 h-4 w-4 text-indigo-600"
                                                />
                                                <div className="flex items-center gap-1.5">
                                                    <Shield className="w-3.5 h-3.5 text-purple-600" />
                                                    <span className="font-medium text-xs">Admin</span>
                                                </div>
                                            </label>
                                            <label className="flex items-center p-2.5 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                                                <input
                                                    type="radio"
                                                    name="role"
                                                    value="Quản lý"
                                                    checked={currentUser.phan_quyen === 'Quản lý'}
                                                    onChange={(e) => handleInputChange('phan_quyen', e.target.value)}
                                                    className="mr-2 h-4 w-4 text-indigo-600"
                                                />
                                                <div className="flex items-center gap-1.5">
                                                    <User className="w-3.5 h-3.5 text-orange-600" />
                                                    <span className="font-medium text-xs">QL</span>
                                                </div>
                                            </label>
                                            <label className="flex items-center p-2.5 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                                                <input
                                                    type="radio"
                                                    name="role"
                                                    value="User"
                                                    checked={currentUser.phan_quyen === 'User'}
                                                    onChange={(e) => handleInputChange('phan_quyen', e.target.value)}
                                                    className="mr-2 h-4 w-4 text-indigo-600"
                                                />
                                                <div className="flex items-center gap-1.5">
                                                    <User className="w-3.5 h-3.5 text-blue-600" />
                                                    <span className="font-medium text-xs">User</span>
                                                </div>
                                            </label>
                                        </div>
                                    </div>
                                </div>

                                {/* Permissions & Image */}
                                <div className="space-y-4">
                                    <div className="border-l-4 border-purple-500 pl-3">
                                        <h3 className="text-base font-semibold text-gray-800">Quyền & Hình ảnh</h3>
                                    </div>

                                    {/* Menu Permissions */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Quyền truy cập menu
                                        </label>
                                        {currentUser.phan_quyen !== 'Admin' ? (
                                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 max-h-64 overflow-y-auto">
                                                <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200">
                                                    <label className="flex items-center font-medium cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedMenus.length === availableMenus.length && availableMenus.length > 0}
                                                            onChange={(e) => handleToggleAllMenus(e.target.checked)}
                                                            className="mr-2 h-4 w-4 text-indigo-600 focus:ring-indigo-500 rounded"
                                                        />
                                                        <span className="text-xs text-gray-800">Chọn tất cả</span>
                                                    </label>
                                                    <span className="text-xs text-gray-500 bg-white px-2 py-0.5 rounded-full">
                                                        {selectedMenus.length}/{availableMenus.length}
                                                    </span>
                                                </div>

                                                <div className="space-y-3">
                                                    {availableMenus && availableMenus.length > 0 && Object.entries(
                                                        availableMenus.reduce((groups, menu) => {
                                                            const menuItem = menuItems.find(item => item.id === menu.id);
                                                            const type = menuItem?.showInTaskbar ? 'Taskbar' : 'Dashboard';
                                                            const groupKey = `${type} - ${menu.groupName}`;
                                                            if (!groups[groupKey]) groups[groupKey] = [];
                                                            groups[groupKey].push(menu);
                                                            return groups;
                                                        }, {})
                                                    ).map(([groupKey, menus], groupIndex) => {
                                                        const isCollapsed = collapsedMenuGroups.has(groupKey);

                                                        return (
                                                            <div key={`menu-group-${groupIndex}-${groupKey.replace(/\s+/g, '-')}`} className="border border-gray-200 rounded-lg overflow-hidden">
                                                                <div
                                                                    className="flex items-center justify-between p-2 bg-white cursor-pointer hover:bg-gray-50 transition-colors"
                                                                    onClick={() => toggleMenuGroup(groupKey)}
                                                                >
                                                                    <div className="flex items-center gap-2">
                                                                        <div className={`w-2 h-2 rounded-full ${groupKey.startsWith('Taskbar') ? 'bg-blue-500' : 'bg-green-500'}`}></div>
                                                                        <span className="text-xs font-medium text-gray-700">{groupKey}</span>
                                                                    </div>
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded-full">
                                                                            {menus.length}
                                                                        </span>
                                                                        <svg
                                                                            className={`w-3.5 h-3.5 text-gray-500 transition-transform ${isCollapsed ? 'rotate-180' : ''}`}
                                                                            fill="none"
                                                                            stroke="currentColor"
                                                                            viewBox="0 0 24 24"
                                                                        >
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                                        </svg>
                                                                    </div>
                                                                </div>

                                                                {!isCollapsed && (
                                                                    <div className="p-2 bg-gray-50 border-t border-gray-200">
                                                                        <div className="space-y-1">
                                                                            {menus.map((menu, menuIndex) => (
                                                                                <label key={`menu-${groupIndex}-${menuIndex}-${menu.id}`} className="flex items-center p-1.5 hover:bg-white rounded-lg cursor-pointer transition-colors">
                                                                                    <input
                                                                                        type="checkbox"
                                                                                        checked={selectedMenus.includes(menu.id)}
                                                                                        onChange={(e) => handleMenuPermissionChange(menu.id, e.target.checked)}
                                                                                        className="mr-2 h-3 w-3 text-indigo-600 focus:ring-indigo-500 rounded"
                                                                                    />
                                                                                    <span className="text-xs text-gray-700">{menu.text}</span>
                                                                                </label>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-3 rounded-lg border border-green-200">
                                                <div className="flex items-center gap-2">
                                                    <div className="bg-green-100 p-1.5 rounded-lg">
                                                        <Shield className="h-4 w-4 text-green-600" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-medium text-green-800">Quyền Admin</p>
                                                        <p className="text-xs text-green-600">Truy cập tất cả menu</p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Image Upload */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Ảnh đại diện
                                        </label>
                                        <div
                                            ref={dropZoneRef}
                                            onDragEnter={handleDragEnter}
                                            onDragOver={handleDragOver}
                                            onDragLeave={handleDragLeave}
                                            onDrop={handleDrop}
                                            className={`relative border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all ${isDragging
                                                ? 'border-indigo-500 bg-indigo-50'
                                                : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
                                                }`}
                                        >
                                            <div className="flex flex-col items-center">
                                                <div className="w-16 h-16 mb-2 relative">
                                                    {selectedImage ? (
                                                        <img
                                                            src={selectedImage}
                                                            alt="Preview"
                                                            className="w-full h-full object-cover rounded-full border-4 border-white shadow-lg"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300 rounded-full border-4 border-white shadow-lg">
                                                            <Image className="h-6 w-6 text-gray-500" />
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="text-center">
                                                    <Upload className="h-6 w-6 mx-auto text-gray-400 mb-1" />
                                                    <p className="text-xs text-gray-600 mb-1.5">
                                                        {isDragging ? 'Thả ảnh vào đây' : 'Kéo thả hoặc'}
                                                    </p>
                                                    <label className="cursor-pointer inline-flex items-center px-3 py-1.5 bg-white border-2 border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm">
                                                        <Upload className="h-3.5 w-3.5 mr-1.5" />
                                                        Chọn ảnh
                                                        <input
                                                            type="file"
                                                            className="hidden"
                                                            accept="image/*"
                                                            onChange={handleImageChange}
                                                        />
                                                    </label>
                                                </div>

                                                <p className="text-xs text-gray-500 mt-2">
                                                    Tối đa 5MB
                                                </p>
                                            </div>

                                            {selectedImage && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedImage(null);
                                                        handleInputChange('image', '');
                                                    }}
                                                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex flex-col sm:flex-row justify-end gap-2 p-4 border-t border-gray-200 bg-gray-50">
                            <button
                                onClick={handleCloseModal}
                                className="w-full sm:w-auto px-4 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-all duration-200 flex items-center justify-center gap-2 font-medium text-sm"
                                disabled={isSubmitting}
                            >
                                <X className="h-4 w-4" />
                                Hủy
                            </button>
                            <button
                                onClick={handleSaveUser}
                                disabled={isSubmitting}
                                className={`w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-medium flex items-center justify-center gap-2 transition-all duration-200 text-sm ${isSubmitting
                                    ? 'opacity-50 cursor-not-allowed'
                                    : 'hover:from-indigo-700 hover:to-purple-700 hover:shadow-lg'
                                    }`}
                            >
                                {isSubmitting ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Đang lưu...
                                    </>
                                ) : (
                                    <>
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        {isEditMode ? 'Cập nhật' : 'Tạo mới'}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteConfirmation && userToDelete && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
                        <div className="bg-gradient-to-r from-red-500 to-pink-600 text-white p-4">
                            <div className="flex items-center gap-2">
                                <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                                    <Trash className="w-5 h-5" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold">Xác nhận xóa</h2>
                                    <p className="text-red-100 text-xs">Không thể hoàn tác</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 space-y-3">
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                <p className="text-red-800 text-sm">
                                    Xóa người dùng <strong>{userToDelete.ten_nguoi_dung}</strong>?
                                </p>
                                <p className="text-red-600 text-xs mt-1">
                                    Tất cả dữ liệu sẽ bị xóa vĩnh viễn.
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
                                <button
                                    onClick={handleCloseDeleteConfirmation}
                                    className="w-full sm:w-auto px-4 py-2 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-all font-medium text-sm"
                                    disabled={isDeleting}
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleDeleteUser}
                                    disabled={isDeleting}
                                    className={`w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg font-medium flex items-center justify-center gap-2 transition-all text-sm ${isDeleting ? 'opacity-50 cursor-not-allowed' : 'hover:from-red-700 hover:to-pink-700 hover:shadow-lg'
                                        }`}
                                >
                                    {isDeleting ? (
                                        <>
                                            <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Đang xóa...
                                        </>
                                    ) : (
                                        <>
                                            <Trash className="h-4 w-4" />
                                            Xóa
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Container */}
            <ToastContainer
                position="top-right"
                autoClose={4000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="light"
                className="mt-16 lg:mt-0"
                toastClassName="rounded-lg shadow-lg"
            />
        </div>
    );
};

export default NguoiDungManagement;