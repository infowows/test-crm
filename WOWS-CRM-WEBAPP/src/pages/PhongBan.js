import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    Plus, Edit, Trash, Search, Filter, Home, X, CheckCircle,
    Layers, MoreHorizontal, ChevronDown, ArrowUpDown, Eye,
    FileText, Package, AlertTriangle, TrendingUp, Building
} from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import authUtils from '../utils/authUtils';
import { useNavigate } from 'react-router-dom';

const PhongBan = () => {
    // State Management
    const navigate = useNavigate();

    const [departments, setDepartments] = useState([]);
    const [currentDepartment, setCurrentDepartment] = useState({
        'STT': '',
        'PHONGBAN': ''
    });

    const [showModal, setShowModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [search, setSearch] = useState('');
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [departmentToDelete, setDepartmentToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'ascending' });
    const [isEditMode, setIsEditMode] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [isManager, setIsManager] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [showSearch, setShowSearch] = useState(false);

    // Detail Modal States
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedDepartmentDetail, setSelectedDepartmentDetail] = useState(null);

    const tableRef = useRef(null);

    // Handle view department detail
    const handleViewDepartmentDetail = (departmentSTT) => {
        const department = departments.find(d => d['STT'] === departmentSTT);
        if (department) {
            setSelectedDepartmentDetail(department);
            setShowDetailModal(true);
        } else {
            toast.error('Không tìm thấy thông tin phòng ban');
        }
    };

    // Close detail modal
    const handleCloseDetailModal = () => {
        setShowDetailModal(false);
        setSelectedDepartmentDetail(null);
    };

    // Fetch data
    const fetchDepartments = async () => {
        try {
            const response = await authUtils.apiRequest('CD_PHONGBAN', 'Find', {});
            setDepartments(response || []);
        } catch (error) {
            console.error('Error fetching departments list:', error);
            toast.error('Lỗi khi tải danh sách phòng ban');
        }
    };

    useEffect(() => {
        const checkUserPermission = () => {
            const userData = authUtils.getUserData();
            const isAdminUser = userData && userData['phan_quyen'] === 'Admin';
            const isManagerUser = userData && userData['phan_quyen'] === 'Giáo viên';
            setIsAdmin(isAdminUser);
            setIsManager(isManagerUser);
        };

        checkUserPermission();
        fetchDepartments();
    }, []);

    // Modal handlers
    const handleOpenModal = (department = null) => {
        if (!isAdmin && !isManager) {
            toast.error('Chỉ Admin và Giáo viên mới có quyền thực hiện chức năng này!');
            return;
        }

        if (department) {
            setIsEditMode(true);
            setCurrentDepartment({
                'STT': department['STT'] || '',
                'PHONGBAN': department['PHONGBAN'] || ''
            });
        } else {
            setIsEditMode(false);
            setCurrentDepartment({
                'STT': generateNextSTT(),
                'PHONGBAN': ''
            });
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setIsEditMode(false);
    };

    // Generate next STT
    const generateNextSTT = () => {
        if (departments.length === 0) return 1;
        const maxSTT = Math.max(...departments.map(d => parseInt(d['STT']) || 0));
        return maxSTT + 1;
    };

    // Form handlers
    const handleInputChange = (field, value) => {
        setCurrentDepartment(prev => ({
            ...prev,
            [field]: field === 'STT' ? parseInt(value) || 0 : value
        }));
    };

    const validateDepartment = (department) => {
        const errors = [];
        if (!department['STT']) errors.push('STT không được để trống');
        if (!department['PHONGBAN']) errors.push('Tên phòng ban không được để trống');

        // Check duplicate STT (only for new departments)
        if (!isEditMode && departments.some(d => d['STT'] === department['STT'])) {
            errors.push('STT đã tồn tại');
        }

        return errors;
    };

    // Save department
    const handleSaveDepartment = async () => {
        if (isSubmitting || (!isAdmin && !isManager)) {
            if (!isAdmin && !isManager) {
                toast.error('Chỉ Admin và Giáo viên mới có quyền thực hiện chức năng này!');
            }
            return;
        }

        try {
            setIsSubmitting(true);
            const errors = validateDepartment(currentDepartment);
            if (errors.length > 0) {
                toast.error(errors.join('\n'));
                setIsSubmitting(false);
                return;
            }

            if (isEditMode) {
                await authUtils.apiRequest('CD_PHONGBAN', 'Edit', {
                    "Rows": [currentDepartment]
                });
                toast.success('Cập nhật phòng ban thành công!');
            } else {
                await authUtils.apiRequest('CD_PHONGBAN', 'Add', {
                    "Rows": [currentDepartment]
                });
                toast.success('Thêm phòng ban mới thành công!');
            }

            await fetchDepartments();
            handleCloseModal();
        } catch (error) {
            console.error('Error saving department:', error);
            toast.error('Có lỗi xảy ra: ' + (error.message || 'Không thể lưu thông tin phòng ban'));
        } finally {
            setIsSubmitting(false);
        }
    };

    // Delete handlers
    const handleOpenDeleteConfirmation = (department) => {
        if (!isAdmin && !isManager) {
            toast.error('Chỉ Admin và Giáo viên mới có quyền xóa phòng ban!');
            return;
        }

        setDepartmentToDelete(department);
        setShowDeleteConfirmation(true);
    };

    const handleCloseDeleteConfirmation = () => {
        setShowDeleteConfirmation(false);
        setDepartmentToDelete(null);
    };

    const handleDeleteDepartment = async () => {
        if (!departmentToDelete) return;

        try {
            setIsDeleting(true);
            await authUtils.apiRequest('CD_PHONGBAN', 'Delete', {
                "Rows": [{ "STT": departmentToDelete['STT'] }]
            });
            toast.success('Xóa phòng ban thành công!');
            await fetchDepartments();
            handleCloseDeleteConfirmation();
        } catch (error) {
            console.error('Error deleting department:', error);
            toast.error('Có lỗi xảy ra khi xóa phòng ban');
        } finally {
            setIsDeleting(false);
        }
    };

    // Sorting
    const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const getSortedItems = useCallback(() => {
        const sortableItems = [...departments];

        sortableItems.sort((a, b) => {
            if (sortConfig.key) {
                const keyA = a[sortConfig.key] || '';
                const keyB = b[sortConfig.key] || '';

                // Special handling for STT (numeric sort)
                if (sortConfig.key === 'STT') {
                    const numA = parseInt(keyA) || 0;
                    const numB = parseInt(keyB) || 0;
                    return sortConfig.direction === 'ascending' ? numA - numB : numB - numA;
                }

                // String sort for other fields
                if (keyA < keyB) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (keyA > keyB) return sortConfig.direction === 'ascending' ? 1 : -1;
            }
            return 0;
        });
        return sortableItems;
    }, [departments, sortConfig]);

    // Filtering
    const filteredItems = getSortedItems().filter(department => {
        const matchesSearch =
            (department['PHONGBAN']?.toLowerCase().includes(search.toLowerCase()) ||
                department['STT']?.toString().includes(search));

        return matchesSearch;
    });

    // Pagination
    const paginatedItems = filteredItems.slice(
        (currentPage - 1) * rowsPerPage,
        currentPage * rowsPerPage
    );

    const totalPages = Math.ceil(filteredItems.length / rowsPerPage);

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const handleRowsPerPageChange = (e) => {
        setRowsPerPage(parseInt(e.target.value));
        setCurrentPage(1);
    };

    // Get sort direction icon
    const getSortIcon = (key) => {
        if (sortConfig.key !== key) {
            return <ArrowUpDown className="w-4 h-4 text-gray-400" />;
        }
        return sortConfig.direction === 'ascending' ? '↑' : '↓';
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header with white background */}
            <div className="bg-white border-b border-gray-200 shadow-sm">
                <div className="mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-4 space-y-4 sm:space-y-0">
                        {/* Page Title */}
                        <div className="flex items-center space-x-3">
                            <div className="bg-blue-100 rounded-lg p-2">
                                <Building className="h-6 w-6 text-blue-600" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900">Quản lý phòng ban</h1>
                                <p className="text-sm text-gray-500">Quản lý danh sách các phòng ban trong tổ chức</p>
                            </div>
                        </div>

                        {/* Search and Filter sections */}
                        <div className="flex-1 max-w-md">
                            {showSearch && (
                                <div className="bg-gray-50 rounded-xl border border-gray-200 mr-1">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="text"
                                            placeholder="Tìm kiếm theo STT, tên phòng ban..."
                                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                            value={search}
                                            onChange={(e) => {
                                                setSearch(e.target.value);
                                                setCurrentPage(1);
                                            }}
                                            autoFocus
                                        />
                                    </div>
                                    {search && (
                                        <div className="mt-3 text-sm text-blue-600 bg-blue-50 rounded-lg px-3 py-2">
                                            Tìm thấy <span className="font-semibold">{filteredItems.length}</span> kết quả
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Right side buttons */}
                        <div className="flex items-center space-x-2">
                            <button
                                onClick={() => setShowSearch(!showSearch)}
                                className={`inline-flex items-center px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium transition-colors ${showSearch
                                    ? 'bg-blue-50 text-blue-700 border-blue-300'
                                    : 'text-gray-700 bg-white hover:bg-gray-50'
                                    }`}
                            >
                                <Search className="w-4 h-4 mr-2" />
                                <span className="hidden sm:inline">Tìm kiếm</span>
                            </button>

                            {(isAdmin || isManager) && (
                                <button
                                    onClick={() => handleOpenModal()}
                                    className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-lg"
                                >
                                    <Plus className="w-4 h-4 mr-2" />
                                    Thêm phòng ban
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {/* Statistics Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    {/* Tổng số phòng ban */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                        <div className="p-6">
                            <div className="flex items-center">
                                <div className="p-3 rounded-xl bg-blue-100">
                                    <Building className="h-6 w-6 text-blue-600" />
                                </div>
                                <div className="ml-4 flex-1">
                                    <p className="text-sm font-medium text-gray-600">Tổng phòng ban</p>
                                    <p className="text-2xl font-bold text-gray-900">{departments.length}</p>
                                    <p className="text-xs text-gray-500">Đơn vị tổ chức</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Kết quả tìm kiếm */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                        <div className="p-6">
                            <div className="flex items-center">
                                <div className="p-3 rounded-xl bg-green-100">
                                    <Search className="h-6 w-6 text-green-600" />
                                </div>
                                <div className="ml-4 flex-1">
                                    <p className="text-sm font-medium text-gray-600">Kết quả tìm kiếm</p>
                                    <p className="text-2xl font-bold text-gray-900">{filteredItems.length}</p>
                                    <p className="text-xs text-gray-500">Phòng ban hiển thị</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Trang hiện tại */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                        <div className="p-6">
                            <div className="flex items-center">
                                <div className="p-3 rounded-xl bg-purple-100">
                                    <FileText className="h-6 w-6 text-purple-600" />
                                </div>
                                <div className="ml-4 flex-1">
                                    <p className="text-sm font-medium text-gray-600">Trang hiện tại</p>
                                    <p className="text-2xl font-bold text-gray-900">{currentPage}/{totalPages}</p>
                                    <p className="text-xs text-gray-500">{rowsPerPage} mục/trang</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Trạng thái hoạt động */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                        <div className="p-6">
                            <div className="flex items-center">
                                <div className="p-3 rounded-xl bg-orange-100">
                                    <CheckCircle className="h-6 w-6 text-orange-600" />
                                </div>
                                <div className="ml-4 flex-1">
                                    <p className="text-sm font-medium text-gray-600">Hoạt động</p>
                                    <p className="text-2xl font-bold text-gray-900">{departments.length}</p>
                                    <p className="text-xs text-gray-500">Phòng ban đang hoạt động</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Table Section */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {/* Desktop Table */}
                    <div className="hidden lg:block overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                <tr>
                                    <th
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors"
                                        onClick={() => requestSort('STT')}
                                    >
                                        <div className="flex items-center space-x-1">
                                            <span>STT</span>
                                            {getSortIcon('STT')}
                                        </div>
                                    </th>
                                    <th
                                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors"
                                        onClick={() => requestSort('PHONGBAN')}
                                    >
                                        <div className="flex items-center space-x-1">
                                            <span>Tên phòng ban</span>
                                            {getSortIcon('PHONGBAN')}
                                        </div>
                                    </th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Thao tác
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {paginatedItems.length > 0 ? (
                                    paginatedItems.map((department, index) => (
                                        <tr
                                            key={index}
                                            className="hover:bg-blue-50 cursor-pointer transition-colors group"
                                            onClick={e => {
                                                if (!e.target.closest('.action-btn')) {
                                                    handleViewDepartmentDetail(department['STT']);
                                                }
                                            }}
                                        >
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                                                        <span className="text-sm font-bold text-blue-600">
                                                            {department['STT']}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-semibold text-gray-900 group-hover:text-blue-600">
                                                    {department['PHONGBAN'] || (
                                                        <span className="text-gray-400 italic">Chưa có tên phòng ban</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-center" onClick={e => e.stopPropagation()}>
                                                <div className="flex justify-center space-x-1">
                                                    <button
                                                        onClick={() => handleViewDepartmentDetail(department['STT'])}
                                                        className="action-btn text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-all"
                                                        title="Xem chi tiết"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    {(isAdmin || isManager) && (
                                                        <>
                                                            <button
                                                                onClick={() => handleOpenModal(department)}
                                                                className="action-btn text-emerald-600 hover:text-emerald-900 p-2 rounded-lg hover:bg-emerald-50 transition-all"
                                                                title="Chỉnh sửa"
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleOpenDeleteConfirmation(department)}
                                                                className="action-btn text-red-600 hover:text-red-900 p-2 rounded-lg hover:bg-red-50 transition-all"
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
                                    <tr>
                                        <td colSpan="3" className="px-6 py-12 text-center">
                                            <div className="flex flex-col items-center justify-center space-y-3">
                                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                                                    <Building className="w-8 h-8 text-gray-400" />
                                                </div>
                                                <div className="text-gray-500">
                                                    <p className="text-lg font-medium text-gray-900">Không có dữ liệu</p>
                                                    <p className="text-sm">Không tìm thấy phòng ban nào phù hợp</p>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile List View */}
                    <div className="lg:hidden">
                        {paginatedItems.length > 0 ? (
                            <div className="divide-y divide-gray-200">
                                {paginatedItems.map((department, index) => (
                                    <div
                                        key={index}
                                        className="p-4 hover:bg-blue-50 cursor-pointer transition-colors"
                                        onClick={e => {
                                            if (!e.target.closest('.action-btn')) {
                                                handleViewDepartmentDetail(department['STT']);
                                            }
                                        }}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center space-x-3 mb-2">
                                                    <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                                        <span className="text-sm font-bold text-blue-600">
                                                            {department['STT']}
                                                        </span>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="text-sm font-semibold text-gray-900">
                                                            {department['PHONGBAN'] || 'Chưa có tên phòng ban'}
                                                        </h3>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="ml-4 flex-shrink-0" onClick={e => e.stopPropagation()}>
                                                <div className="flex space-x-1">
                                                    <button
                                                        onClick={() => handleViewDepartmentDetail(department['STT'])}
                                                        className="action-btn p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Xem chi tiết"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    {(isAdmin || isManager) && (
                                                        <>
                                                            <button
                                                                onClick={() => handleOpenModal(department)}
                                                                className="action-btn p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                                                title="Chỉnh sửa"
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleOpenDeleteConfirmation(department)}
                                                                className="action-btn p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                                title="Xóa"
                                                            >
                                                                <Trash className="h-4 w-4" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-12 text-center">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Building className="w-8 h-8 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 mb-1">Không có dữ liệu</h3>
                                <p className="text-sm text-gray-500">Không tìm thấy phòng ban nào.</p>
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {filteredItems.length > 0 && (
                        <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-3 border-t border-gray-200 sm:px-6">
                            <div className="flex flex-col sm:flex-row items-center justify-between space-y-3 sm:space-y-0">
                                <div className="flex items-center space-x-2 text-sm text-gray-700">
                                    <span>
                                        Hiển thị <span className="font-semibold">{(currentPage - 1) * rowsPerPage + 1}</span> đến{' '}
                                        <span className="font-semibold">
                                            {Math.min(currentPage * rowsPerPage, filteredItems.length)}
                                        </span>{' '}
                                        trong <span className="font-semibold">{filteredItems.length}</span> kết quả
                                    </span>
                                    <select
                                        value={rowsPerPage}
                                        onChange={handleRowsPerPageChange}
                                        className="ml-2 border border-gray-300 rounded-lg px-2 py-1 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value={5}>5/trang</option>
                                        <option value={10}>10/trang</option>
                                        <option value={20}>20/trang</option>
                                        <option value={50}>50/trang</option>
                                    </select>
                                </div>

                                <div className="flex space-x-1">
                                    <button
                                        onClick={() => handlePageChange(currentPage - 1)}
                                        disabled={currentPage === 1}
                                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${currentPage === 1
                                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                            : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300 hover:border-gray-400'
                                            }`}
                                    >
                                        Trước
                                    </button>

                                    {[...Array(totalPages)].map((_, index) => {
                                        const pageNumber = index + 1;
                                        if (totalPages <= 7 || pageNumber <= 3 || pageNumber > totalPages - 3 ||
                                            (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)) {
                                            return (
                                                <button
                                                    key={index}
                                                    onClick={() => handlePageChange(pageNumber)}
                                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${currentPage === pageNumber
                                                        ? 'bg-blue-600 text-white shadow-lg'
                                                        : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300 hover:border-gray-400'
                                                        }`}
                                                >
                                                    {pageNumber}
                                                </button>
                                            );
                                        } else if (pageNumber === 4 && currentPage > 5) {
                                            return <span key={index} className="px-2 py-2 text-gray-500">...</span>;
                                        } else if (pageNumber === totalPages - 3 && currentPage < totalPages - 4) {
                                            return <span key={index} className="px-2 py-2 text-gray-500">...</span>;
                                        }
                                        return null;
                                    })}

                                    <button
                                        onClick={() => handlePageChange(currentPage + 1)}
                                        disabled={currentPage === totalPages}
                                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${currentPage === totalPages
                                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                            : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300 hover:border-gray-400'
                                            }`}
                                    >
                                        Sau
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-4 text-center sm:block sm:p-0">
                        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity backdrop-blur-sm"></div>

                        <div className="inline-block w-full max-w-lg mx-auto bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle">
                            {/* Modal Header */}
                            <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-2">
                                            <Building className="h-5 w-5 text-white" />
                                        </div>
                                        <h3 className="text-lg font-semibold text-white">
                                            {isEditMode ? 'Cập nhật phòng ban' : 'Thêm phòng ban mới'}
                                        </h3>
                                    </div>
                                    <button
                                        onClick={handleCloseModal}
                                        className="bg-white/10 hover:bg-white/20 text-white p-1.5 rounded-lg transition-colors"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>

                            {/* Modal Body */}
                            <div className="px-6 py-6 space-y-4">
                                {/* STT */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        STT <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={currentDepartment['STT']}
                                        onChange={(e) => handleInputChange('STT', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                        placeholder="1"
                                        readOnly={isEditMode}
                                    />
                                    {isEditMode && (
                                        <p className="text-xs text-gray-500 mt-1">
                                            STT không thể thay đổi sau khi đã tạo
                                        </p>
                                    )}
                                </div>

                                {/* Tên phòng ban */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Tên phòng ban <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={currentDepartment['PHONGBAN']}
                                        onChange={(e) => handleInputChange('PHONGBAN', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                        placeholder="Nhập tên phòng ban..."
                                        required
                                    />
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="bg-gray-50 px-6 py-4 flex justify-end space-x-3">
                                <button
                                    onClick={handleCloseModal}
                                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors font-medium"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleSaveDepartment}
                                    disabled={isSubmitting}
                                    className={`px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center space-x-2 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
                                        }`}
                                >
                                    {isSubmitting ? (
                                        <>
                                            <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            <span>Đang lưu...</span>
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle className="h-4 w-4" />
                                            <span>Lưu thông tin</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteConfirmation && departmentToDelete && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity backdrop-blur-sm"></div>

                        <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                            <div className="bg-white px-6 pt-6 pb-4">
                                <div className="flex items-center">
                                    <div className="flex-shrink-0 w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                                        <Trash className="h-6 w-6 text-red-600" />
                                    </div>
                                    <div className="ml-4">
                                        <h3 className="text-lg font-semibold text-gray-900">
                                            Xác nhận xóa phòng ban
                                        </h3>
                                        <p className="text-sm text-gray-500 mt-1">
                                            Bạn có chắc chắn muốn xóa phòng ban{' '}
                                            <span className="font-semibold text-gray-900">
                                                "{departmentToDelete['PHONGBAN']}"
                                            </span>
                                            ? Hành động này không thể hoàn tác.
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-gray-50 px-6 py-4 flex justify-end space-x-3">
                                <button
                                    onClick={handleCloseDeleteConfirmation}
                                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                                    disabled={isDeleting}
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleDeleteDepartment}
                                    disabled={isDeleting}
                                    className={`px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center space-x-2 ${isDeleting ? 'opacity-50 cursor-not-allowed' : ''
                                        }`}
                                >
                                    {isDeleting ? (
                                        <>
                                            <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            <span>Đang xóa...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Trash className="h-4 w-4" />
                                            <span>Xóa</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Detail Modal */}
            {showDetailModal && selectedDepartmentDetail && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-4 text-center sm:block sm:p-0">
                        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity backdrop-blur-sm"></div>

                        <div className="inline-block w-full max-w-2xl mx-auto bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle">
                            {/* Header */}
                            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-2">
                                            <Building className="h-6 w-6 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-semibold text-white">
                                                Chi tiết phòng ban
                                            </h3>
                                            <p className="text-blue-100 text-sm">
                                                STT: {selectedDepartmentDetail['STT']}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        {(isAdmin || isManager) && (
                                            <button
                                                onClick={() => {
                                                    handleCloseDetailModal();
                                                    handleOpenModal(selectedDepartmentDetail);
                                                }}
                                                className="bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-lg transition-colors flex items-center space-x-2"
                                            >
                                                <Edit className="h-4 w-4" />
                                                <span className="hidden sm:inline">Chỉnh sửa</span>
                                            </button>
                                        )}
                                        <button
                                            onClick={handleCloseDetailModal}
                                            className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-lg transition-colors"
                                        >
                                            <X className="h-5 w-5" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Body */}
                            <div className="px-6 py-6">
                                <div className="grid grid-cols-1 gap-6">
                                    <div className="space-y-6">
                                        <div className="bg-gray-50 rounded-xl p-4">
                                            <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                                <FileText className="h-5 w-5 mr-2 text-blue-600" />
                                                Thông tin phòng ban
                                            </h4>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-500">STT</label>
                                                    <p className="text-lg font-semibold bg-gray-100 px-3 py-2 rounded-lg mt-1">
                                                        {selectedDepartmentDetail['STT']}
                                                    </p>
                                                </div>

                                                <div className="md:col-span-2">
                                                    <label className="block text-sm font-medium text-gray-500">Tên phòng ban</label>
                                                    <p className="text-xl font-semibold text-gray-900 bg-blue-50 px-3 py-2 rounded-lg mt-1">
                                                        {selectedDepartmentDetail['PHONGBAN'] || (
                                                            <span className="text-gray-400 italic">Chưa có tên phòng ban</span>
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="bg-gray-50 px-6 py-4 flex flex-col sm:flex-row justify-between items-center space-y-3 sm:space-y-0">
                                <div className="flex space-x-3">
                                    {(isAdmin || isManager) && (
                                        <button
                                            onClick={() => {
                                                handleCloseDetailModal();
                                                handleOpenModal(selectedDepartmentDetail);
                                            }}
                                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center space-x-2"
                                        >
                                            <Edit className="h-4 w-4" />
                                            <span>Chỉnh sửa</span>
                                        </button>
                                    )}
                                    <button
                                        onClick={handleCloseDetailModal}
                                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors font-medium"
                                    >
                                        Đóng
                                    </button>
                                </div>

                                <div className="text-sm text-gray-500">
                                    STT: <span className="font-semibold">{selectedDepartmentDetail['STT']}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ToastContainer
                position="top-right"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="light"
            />
        </div>
    );
};

export default PhongBan;
