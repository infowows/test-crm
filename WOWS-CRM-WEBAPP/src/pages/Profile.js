import React, { useState, useEffect } from 'react';
import { Save, X, KeyRound, Shield, Camera, User, Phone, Mail, Building, Eye, EyeOff, Upload, Image, Edit, Calendar } from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import authUtils from '../utils/authUtils';

const getImageUrl = (imagePath) => {
    if (!imagePath) return '';
    if (imagePath.startsWith('http') || imagePath.startsWith('data:')) {
        return imagePath;
    }
    if (imagePath.startsWith('DSNV_Images/')) {
        const appName = encodeURIComponent('QUANLYGIAOVIEC-WEBAPP_1-903564153');
        const tableName = encodeURIComponent('DSNV');
        const fileName = encodeURIComponent(imagePath);
        return `https://www.appsheet.com/template/gettablefileurl?appName=${appName}&tableName=${tableName}&fileName=${fileName}`;
    }
    return imagePath;
};

const Profile = () => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [changePassword, setChangePassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [userData, setUserData] = useState(null);
    const [selectedImage, setSelectedImage] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [departments, setDepartments] = useState([]);
    const [positions, setPositions] = useState([]);

    // Responsive states
    const [isMobile, setIsMobile] = useState(false);

    const [formData, setFormData] = useState({
        username: '',
        ten_nguoi_dung: '',
        password: '',
        phan_quyen: '',
        chuc_vu: '',
        phong: '',
        so_dien_thoai: '',
        ZALO_ID: '',
        email: '',
        image: '',
        ngay_tao: ''
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });

    // Detect screen size
    useEffect(() => {
        const checkScreenSize = () => {
            setIsMobile(window.innerWidth < 768);
        };
        checkScreenSize();
        window.addEventListener('resize', checkScreenSize);
        return () => window.removeEventListener('resize', checkScreenSize);
    }, []);

    // Fetch functions
    const fetchDepartments = async () => {
        try {
            const response = await authUtils.apiRequest('CD_PHONGBAN', 'Find', {});
            setDepartments(Array.isArray(response) ? response : []);
        } catch (error) {
            console.error('Error fetching departments:', error);
            setDepartments([]);
        }
    };

    const fetchPositions = async () => {
        try {
            const response = await authUtils.apiRequest('CD_CHUCVU', 'Find', {});
            setPositions(Array.isArray(response) ? response : []);
        } catch (error) {
            console.error('Error fetching positions:', error);
            setPositions([]);
        }
    };

    // Helper functions
    const getDepartmentName = (maphongban) => {
        if (!maphongban || !departments || departments.length === 0) return '—';
        const dept = departments.find(d => d.MAPHONGBAN === maphongban);
        return dept ? dept.PHONGBAN : maphongban;
    };

    const getPositionName = (machucvu) => {
        if (!machucvu || !positions || positions.length === 0) return '—';
        const pos = positions.find(p => p.MACHUCVU === machucvu);
        return pos ? pos.CHUCVU : machucvu;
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

    // Fetch user data
    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const localUser = authUtils.getUserData();
                if (!localUser || !localUser.username) {
                    toast.error('Phiên đăng nhập đã hết hạn');
                    return;
                }

                await Promise.all([
                    fetchDepartments(),
                    fetchPositions()
                ]);

                const response = await authUtils.apiRequest('DSNV', 'Find', {
                    Properties: {
                        Selector: `Filter(DSNV, [username] = "${localUser.username}")`
                    }
                });

                const user = response[0];
                if (!user) {
                    throw new Error('Không tìm thấy thông tin người dùng');
                }

                setUserData(user);
                setFormData({
                    username: user.username || '',
                    ten_nguoi_dung: user.ten_nguoi_dung || '',
                    password: user.password || '',
                    phan_quyen: user.phan_quyen || '',
                    chuc_vu: user.chuc_vu || '',
                    phong: user.phong || '',
                    so_dien_thoai: user.so_dien_thoai || '',
                    ZALO_ID: user.ZALO_ID || '',
                    email: user.email || '',
                    image: user.image || '',
                    ngay_tao: user.ngay_tao || ''
                });

                setSelectedImage(user.image || null);
            } catch (error) {
                console.error('Error fetching user data:', error);
                toast.error('Không thể tải thông tin người dùng');
            } finally {
                setLoading(false);
            }
        };

        fetchUserData();
    }, []);

    // Input change handler
    const handleInputChange = (field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handlePasswordChange = (e) => {
        setPasswordData({
            ...passwordData,
            [e.target.name]: e.target.value
        });
    };

    // Image upload handlers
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

            setFormData(prev => ({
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

            setFormData(prev => ({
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

    // Validation
    const validateUser = (user) => {
        const errors = [];
        if (!user.ten_nguoi_dung) errors.push('Tên người dùng không được để trống');
        if (!user.email) errors.push('Email không được để trống');

        if (user.email && !/\S+@\S+\.\S+/.test(user.email)) {
            errors.push('Email không hợp lệ');
        }

        if (user.so_dien_thoai && !/^\d{10,11}$/.test(user.so_dien_thoai)) {
            errors.push('Số điện thoại không hợp lệ (10-11 chữ số)');
        }

        return errors;
    };

    // Save profile
    const handleSubmit = async () => {
        if (isSubmitting) return;

        try {
            setIsSubmitting(true);
            const errors = validateUser(formData);
            if (errors.length > 0) {
                toast.error(errors.join('\n'));
                setIsSubmitting(false);
                return;
            }

            let userToSave = { ...formData };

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

            await authUtils.apiRequest('DSNV', 'Edit', {
                "Rows": [userToSave]
            });

            authUtils.saveAuthData(userToSave);
            toast.success('Cập nhật thông tin thành công!');
            setEditing(false);
            setUserData(userToSave);
        } catch (error) {
            console.error('Error saving profile:', error);
            toast.error('Có lỗi xảy ra: ' + (error.message || 'Không thể lưu thông tin'));
        } finally {
            setIsSubmitting(false);
        }
    };

    // Password change
    const handlePasswordSubmit = async () => {
        if (isChangingPassword) return;

        if (!passwordData.currentPassword) {
            toast.error('Vui lòng nhập mật khẩu hiện tại');
            return;
        }

        if (!passwordData.newPassword) {
            toast.error('Vui lòng nhập mật khẩu mới');
            return;
        }

        if (passwordData.newPassword.length < 6) {
            toast.error('Mật khẩu mới phải có ít nhất 6 ký tự');
            return;
        }

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error('Mật khẩu mới không khớp');
            return;
        }

        if (passwordData.currentPassword !== userData.password) {
            toast.error('Mật khẩu hiện tại không đúng');
            return;
        }

        try {
            setIsChangingPassword(true);

            const updatedUser = {
                ...userData,
                password: passwordData.newPassword
            };

            await authUtils.apiRequest('DSNV', 'Edit', {
                Rows: [updatedUser]
            });

            authUtils.saveAuthData(updatedUser);
            setUserData(updatedUser);

            toast.success('Đổi mật khẩu thành công');
            setChangePassword(false);
            setPasswordData({
                currentPassword: '',
                newPassword: '',
                confirmPassword: '',
            });
        } catch (error) {
            console.error('Password change error:', error);
            toast.error('Đổi mật khẩu thất bại');
        } finally {
            setIsChangingPassword(false);
        }
    };

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Đang tải thông tin cá nhân...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
            <div className="mx-auto p-4 lg:p-6">
                <div className="bg-white rounded-2xl shadow-lg p-4 lg:p-8 mb-6 border border-gray-100">
                    {/* Header Section */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-3 rounded-xl">
                                <User className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">Thông Tin Cá Nhân</h1>
                                <p className="text-gray-600 text-sm">Quản lý thông tin và cài đặt tài khoản</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                            <button
                                onClick={() => setChangePassword(true)}
                                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-all duration-200 flex items-center justify-center gap-2 text-sm font-medium shadow-sm"
                            >
                                <KeyRound className="w-4 h-4" />
                                Đổi mật khẩu
                            </button>
                            <button
                                onClick={() => editing ? handleSubmit() : setEditing(true)}
                                disabled={isSubmitting}
                                className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium ${editing
                                        ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white'
                                        : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white'
                                    } ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                {editing ? (
                                    isSubmitting ? (
                                        <>
                                            <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Đang lưu...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4" />
                                            Lưu thay đổi
                                        </>
                                    )
                                ) : (
                                    <>
                                        <Edit className="w-4 h-4" />
                                        Chỉnh sửa
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Profile Content */}
                    <div className={`grid gap-8 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                        {/* Basic Information */}
                        <div className="space-y-6">
                            <div className="border-l-4 border-indigo-500 pl-4">
                                <h3 className="text-lg font-semibold text-gray-800 mb-4">Thông tin cơ bản</h3>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Tên đăng nhập
                                </label>
                                <input
                                    type="text"
                                    value={formData.username}
                                    className="w-full p-3 border border-gray-300 rounded-xl bg-gray-100 text-gray-600 transition-all"
                                    placeholder="Tên đăng nhập"
                                    readOnly
                                />
                                <p className="text-xs text-gray-500 mt-1">Tên đăng nhập không thể thay đổi</p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Tên người dùng <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.ten_nguoi_dung}
                                    onChange={(e) => handleInputChange('ten_nguoi_dung', e.target.value)}
                                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all disabled:bg-gray-100"
                                    placeholder="Nhập tên đầy đủ"
                                    disabled={!editing}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Email <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => handleInputChange('email', e.target.value)}
                                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all disabled:bg-gray-100"
                                    placeholder="Nhập địa chỉ email"
                                    disabled={!editing}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Số điện thoại
                                </label>
                                <input
                                    type="tel"
                                    value={formData.so_dien_thoai}
                                    onChange={(e) => handleInputChange('so_dien_thoai', e.target.value)}
                                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all disabled:bg-gray-100"
                                    placeholder="Nhập số điện thoại"
                                    disabled={!editing}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Zalo ID
                                </label>
                                <input
                                    type="text"
                                    value={formData.ZALO_ID}
                                    onChange={(e) => handleInputChange('ZALO_ID', e.target.value)}
                                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all disabled:bg-gray-100"
                                    placeholder="Nhập Zalo ID"
                                    disabled={!editing}
                                />
                            </div>
                        </div>

                        {/* Job Information & Role */}
                        <div className="space-y-6">
                            <div className="border-l-4 border-green-500 pl-4">
                                <h3 className="text-lg font-semibold text-gray-800 mb-4">Thông tin công việc</h3>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Chức vụ
                                </label>
                                <input
                                    type="text"
                                    value={getPositionName(formData.chuc_vu)}
                                    className="w-full p-3 border border-gray-300 rounded-xl bg-gray-100 text-gray-600 transition-all"
                                    readOnly
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Phòng ban
                                </label>
                                <input
                                    type="text"
                                    value={getDepartmentName(formData.phong)}
                                    className="w-full p-3 border border-gray-300 rounded-xl bg-gray-100 text-gray-600 transition-all"
                                    readOnly
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Phân quyền
                                </label>
                                <div className="flex items-center gap-2">
                                    <span className={`inline-flex items-center px-3 py-2 rounded-full text-sm font-medium border-2 ${formData.phan_quyen === 'Admin'
                                            ? 'bg-purple-100 text-purple-800 border-purple-200'
                                            : formData.phan_quyen === 'Quản lý'
                                                ? 'bg-orange-100 text-orange-800 border-orange-200'
                                                : 'bg-blue-100 text-blue-800 border-blue-200'
                                        }`}>
                                        {formData.phan_quyen === 'Admin' && <Shield className="w-4 h-4 mr-2" />}
                                        {formData.phan_quyen === 'Quản lý' && <User className="w-4 h-4 mr-2" />}
                                        {formData.phan_quyen === 'User' && <User className="w-4 h-4 mr-2" />}
                                        {formData.phan_quyen || 'User'}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Ngày tạo tài khoản
                                </label>
                                <div className="flex items-center gap-2 p-3 border border-gray-300 rounded-xl bg-gray-100">
                                    <Calendar className="w-4 h-4 text-gray-400" />
                                    <span className="text-gray-600">{formatDate(formData.ngay_tao)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Image Upload */}
                        <div className="space-y-6">
                            <div className="border-l-4 border-purple-500 pl-4">
                                <h3 className="text-lg font-semibold text-gray-800 mb-4">Ảnh đại diện</h3>
                            </div>

                            <div
                                onDragEnter={handleDragEnter}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${isDragging
                                        ? 'border-indigo-500 bg-indigo-50'
                                        : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
                                    } ${!editing ? 'pointer-events-none opacity-75' : ''}`}
                            >
                                <div className="flex flex-col items-center">
                                    <div className="w-32 h-32 mb-4 relative">
                                        {selectedImage ? (
                                            <img
                                                src={selectedImage.startsWith('data:') ? selectedImage : getImageUrl(selectedImage)}
                                                alt="Profile"
                                                className="w-full h-full object-cover rounded-full border-4 border-white shadow-lg"
                                                onError={(e) => {
                                                    const fallback = document.createElement('div');
                                                    fallback.className = "w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300 rounded-full border-4 border-white shadow-lg text-2xl font-bold text-gray-500";
                                                    fallback.innerText = formData.ten_nguoi_dung?.[0]?.toUpperCase() || formData.username?.[0]?.toUpperCase() || '?';
                                                    e.target.parentNode.replaceChild(fallback, e.target);
                                                }}
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300 rounded-full border-4 border-white shadow-lg">
                                                <span className="text-2xl font-bold text-gray-500">
                                                    {formData.ten_nguoi_dung?.[0]?.toUpperCase() || formData.username?.[0]?.toUpperCase() || '?'}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {editing && (
                                        <div className="text-center">
                                            <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                                            <p className="text-sm text-gray-600 mb-2">
                                                {isDragging ? 'Thả ảnh vào đây' : 'Kéo và thả ảnh hoặc'}
                                            </p>
                                            <label className="cursor-pointer inline-flex items-center px-4 py-2 bg-white border-2 border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm">
                                                <Upload className="h-4 w-4 mr-2" />
                                                Chọn ảnh
                                                <input
                                                    type="file"
                                                    className="hidden"
                                                    accept="image/*"
                                                    onChange={handleImageChange}
                                                />
                                            </label>
                                        </div>
                                    )}

                                    {!editing && (
                                        <p className="text-sm text-gray-500">Chế độ chỉ xem</p>
                                    )}

                                    <p className="text-xs text-gray-500 mt-3">
                                        Hình ảnh nên có kích thước vuông, tối đa 5MB
                                    </p>
                                </div>

                                {selectedImage && editing && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedImage(null);
                                            handleInputChange('image', '');
                                        }}
                                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Change Password Modal */}
            {changePassword && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
                        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white p-6">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                                        <KeyRound className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold">Đổi mật khẩu</h2>
                                        <p className="text-indigo-100 text-sm">Cập nhật mật khẩu để bảo mật tài khoản</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setChangePassword(false)}
                                    disabled={isChangingPassword}
                                    className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors disabled:opacity-50"
                                >
                                    <X className="h-6 w-6" />
                                </button>
                            </div>
                        </div>

                        <div className="p-6 space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Mật khẩu hiện tại <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="currentPassword"
                                        value={passwordData.currentPassword}
                                        onChange={handlePasswordChange}
                                        disabled={isChangingPassword}
                                        className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 pr-12 transition-all disabled:bg-gray-100"
                                        placeholder="Nhập mật khẩu hiện tại"
                                    />
                                    <button
                                        type="button"
                                        onClick={togglePasswordVisibility}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3"
                                        disabled={isChangingPassword}
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-5 w-5 text-gray-400" />
                                        ) : (
                                            <Eye className="h-5 w-5 text-gray-400" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Mật khẩu mới <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    name="newPassword"
                                    value={passwordData.newPassword}
                                    onChange={handlePasswordChange}
                                    disabled={isChangingPassword}
                                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all disabled:bg-gray-100"
                                    placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Xác nhận mật khẩu mới <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    name="confirmPassword"
                                    value={passwordData.confirmPassword}
                                    onChange={handlePasswordChange}
                                    disabled={isChangingPassword}
                                    className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all disabled:bg-gray-100"
                                    placeholder="Nhập lại mật khẩu mới"
                                />
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
                            <button
                                onClick={() => setChangePassword(false)}
                                disabled={isChangingPassword}
                                className="w-full sm:w-auto px-6 py-3 border-2 border-gray-300 rounded-xl text-gray-700 hover:bg-gray-100 transition-all duration-200 flex items-center justify-center gap-2 font-medium disabled:opacity-50"
                            >
                                <X className="h-4 w-4" />
                                Hủy bỏ
                            </button>
                            <button
                                onClick={handlePasswordSubmit}
                                disabled={isChangingPassword}
                                className={`w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-all duration-200 ${isChangingPassword
                                        ? 'opacity-50 cursor-not-allowed'
                                        : 'hover:from-indigo-700 hover:to-purple-700 hover:shadow-lg'
                                    }`}
                            >
                                {isChangingPassword ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Đang cập nhật...
                                    </>
                                ) : (
                                    <>
                                        <KeyRound className="h-4 w-4" />
                                        Cập nhật mật khẩu
                                    </>
                                )}
                            </button>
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
                toastClassName="rounded-xl shadow-lg"
            />
        </div>
    );
};

export default Profile;