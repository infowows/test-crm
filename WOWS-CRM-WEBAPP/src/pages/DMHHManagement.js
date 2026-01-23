import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    Plus, Edit, Trash, Search, Filter, X, RefreshCw,
    ChevronDown, ChevronLeft, ChevronRight, ChevronUp,
    Package, Tag, Layers, DollarSign, Grid3x3,
    ArrowUpDown, ArrowUp, ArrowDown
} from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import authUtils from '../utils/authUtils';

const DMHHManagement = () => {
    // Danh sách hàng hóa
    const [dmhhList, setDmhhList] = useState([]);
    const [filteredList, setFilteredList] = useState([]);

    // Form
    const emptyItem = {
        Ma_HHDV: '',
        Ten_hang_hoa_Dich_vu: '',
        Thong_tin_chi_tiet: '',
        DVT: '',
        Phan_loai: '',
        Phan_loai_dt: '',
        Gia_ban: ''
    };
    const [currentItem, setCurrentItem] = useState(emptyItem);
    const [isEditMode, setIsEditMode] = useState(false);

    // Phân trang
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // UI state
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Nhóm theo Phân loại
    const [groupByPhanLoai, setGroupByPhanLoai] = useState(false);
    const [collapsedGroups, setCollapsedGroups] = useState({});

    // Bộ lọc
    const [showFilterPanel, setShowFilterPanel] = useState(false);
    const [filters, setFilters] = useState({
        phanLoai: '',
        tuGia: '',
        denGia: ''
    });

    // Sorting
    const [sortColumn, setSortColumn] = useState(null);
    const [sortDirection, setSortDirection] = useState('asc'); // 'asc' or 'desc'

    // Options cho dropdown
    const [phanLoaiOptions, setPhanLoaiOptions] = useState([]);

    // Danh sách PHANLOAI_HH từ bảng cài đặt
    const [phanLoaiHHList, setPhanLoaiHHList] = useState([]);

    // Dropdown phân loại
    const [showPhanLoaiDropdown, setShowPhanLoaiDropdown] = useState(false);
    const [phanLoaiSearch, setPhanLoaiSearch] = useState('');
    const phanLoaiRef = useRef(null);

    // ----------------- Helper -----------------

    const debounce = (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    };

    const formatCurrency = (val) => {
        const num = parseFloat(val);
        if (isNaN(num)) return '0';
        return num.toLocaleString('vi-VN');
    };

    // Sinh mã hàng hóa: Phan_loai_001, 002,...
    const generateMaHHDV = (phanLoai) => {
        if (!phanLoai) return '';

        const existingCodes = dmhhList
            .filter(item => item.Phan_loai === phanLoai && item.Ma_HHDV?.startsWith(`${phanLoai}_`))
            .map(item => {
                const match = item.Ma_HHDV.match(new RegExp(`^${phanLoai}_(\\d+)$`));
                return match ? parseInt(match[1]) : 0;
            });

        const maxNumber = existingCodes.length > 0 ? Math.max(...existingCodes) : 0;
        const nextNumber = maxNumber + 1;
        const formatted = String(nextNumber).padStart(3, '0');
        return `${phanLoai}_${formatted}`;
    };

    // ----------------- Load data -----------------

    // Load danh sách PHANLOAI_HH từ bảng cài đặt
    const loadPhanLoaiHH = async () => {
        try {
            const response = await authUtils.apiRequest('PHANLOAI_HH', 'Find', {
                Properties: {
                    Locale: 'vi-VN',
                    Timezone: 'Asia/Ho_Chi_Minh',
                    Selector: 'Filter(PHANLOAI_HH, true)'
                }
            });

            if (response) {
                setPhanLoaiHHList(response);
                // Extract unique Phan_loai values for dropdown
                const plSet = new Set();
                response.forEach(r => {
                    if (r.Phan_loai) plSet.add(r.Phan_loai);
                });
                setPhanLoaiOptions(Array.from(plSet).sort());
            }
        } catch (err) {
            console.error('Lỗi khi tải PHANLOAI_HH:', err);
            toast.error('Không thể tải danh sách phân loại hàng hóa');
        }
    };


    const loadDMHHList = async () => {
        try {
            setLoading(true);
            const response = await authUtils.apiRequest('DMHH', 'Find', {
                Properties: {
                    Locale: 'vi-VN',
                    Timezone: 'Asia/Ho_Chi_Minh',
                    Selector: 'Filter(DMHH, true)'
                }
            });

            if (response) {
                setDmhhList(response);
                setFilteredList(response);
            }
            setLoading(false);
        } catch (err) {
            console.error('Lỗi khi tải DMHH:', err);
            setLoading(false);
            toast.error('Không thể tải danh mục hàng hóa');
        }
    };

    // ----------------- Search & Filter -----------------

    const applySearchAndFilter = (keyword, filterObj, baseList = dmhhList) => {
        let result = baseList;

        // Search
        if (keyword) {
            const term = keyword.toLowerCase();
            result = result.filter(item =>
                Object.values(item).some(v => String(v || '').toLowerCase().includes(term))
            );
        }

        // Filter theo phân loại
        if (filterObj.phanLoai) {
            result = result.filter(item => item.Phan_loai === filterObj.phanLoai);
        }

        // Filter theo giá
        const tuGia = parseFloat(filterObj.tuGia);
        const denGia = parseFloat(filterObj.denGia);

        if (!isNaN(tuGia)) {
            result = result.filter(item => parseFloat(item.Gia_ban) >= tuGia);
        }
        if (!isNaN(denGia)) {
            result = result.filter(item => parseFloat(item.Gia_ban) <= denGia);
        }

        setFilteredList(result);
    };

    const searchDMHH = (keyword) => {
        applySearchAndFilter(keyword, filters);
    };

    const debouncedSearch = useCallback(
        debounce((value) => {
            searchDMHH(value);
        }, 300),
        [dmhhList, filters]
    );

    const clearFilters = () => {
        const cleared = {
            phanLoai: '',
            tuGia: '',
            denGia: ''
        };
        setFilters(cleared);
        applySearchAndFilter(search, cleared);
    };

    // ----------------- Sorting -----------------

    const handleSort = (column) => {
        if (sortColumn === column) {
            // Toggle direction if same column
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            // New column, default to ascending
            setSortColumn(column);
            setSortDirection('asc');
        }
        setCurrentPage(1); // Reset to first page when sorting
    };

    const getSortedList = () => {
        if (!sortColumn) return filteredList;

        const sorted = [...filteredList].sort((a, b) => {
            let aVal, bVal;

            switch (sortColumn) {
                case 'Ma_HHDV':
                    aVal = String(a.Ma_HHDV || '');
                    bVal = String(b.Ma_HHDV || '');
                    break;
                case 'Ten_hang_hoa_Dich_vu':
                    aVal = String(a.Ten_hang_hoa_Dich_vu || '');
                    bVal = String(b.Ten_hang_hoa_Dich_vu || '');
                    break;
                case 'Phan_loai':
                    aVal = String(a.Phan_loai || '');
                    bVal = String(b.Phan_loai || '');
                    break;
                case 'DVT':
                    aVal = String(a.DVT || '');
                    bVal = String(b.DVT || '');
                    break;
                case 'Gia_ban':
                    aVal = parseFloat(a.Gia_ban) || 0;
                    bVal = parseFloat(b.Gia_ban) || 0;
                    break;
                default:
                    return 0;
            }

            // Compare values
            if (typeof aVal === 'string' && typeof bVal === 'string') {
                return sortDirection === 'asc'
                    ? aVal.localeCompare(bVal, 'vi-VN')
                    : bVal.localeCompare(aVal, 'vi-VN');
            } else {
                return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
            }
        });

        return sorted;
    };

    // ----------------- Pagination -----------------

    const getTotalPages = () => {
        const sortedList = getSortedList();
        return Math.ceil(sortedList.length / itemsPerPage) || 1;
    };

    const getCurrentPageItems = () => {
        const sortedList = getSortedList();
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, sortedList.length);
        return sortedList.slice(startIndex, endIndex);
    };

    // ----------------- Grouping -----------------

    const getGroupedData = () => {
        const sortedList = getSortedList();
        const grouped = {};
        sortedList.forEach(item => {
            const pl = item.Phan_loai || 'Khác';
            if (!grouped[pl]) grouped[pl] = [];
            grouped[pl].push(item);
        });
        return grouped;
    };

    const toggleGroupCollapse = (groupName) => {
        setCollapsedGroups(prev => ({
            ...prev,
            [groupName]: !prev[groupName]
        }));
    };

    // ----------------- CRUD -----------------

    const resetForm = () => {
        setCurrentItem(emptyItem);
    };

    const handleInputChange = (field, value) => {
        setCurrentItem(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleOpenModal = (item = null) => {
        if (item) {
            setIsEditMode(true);
            setCurrentItem({
                Ma_HHDV: item.Ma_HHDV || '',
                Ten_hang_hoa_Dich_vu: item.Ten_hang_hoa_Dich_vu || '',
                Thong_tin_chi_tiet: item.Thong_tin_chi_tiet || '',
                DVT: item.DVT || '',
                Phan_loai: item.Phan_loai || '',
                Phan_loai_dt: item.Phan_loai_dt || '',
                Gia_ban: item.Gia_ban || ''
            });
        } else {
            setIsEditMode(false);
            resetForm();
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setIsEditMode(false);
    };

    const handleOpenDeleteConfirmation = (item) => {
        setItemToDelete(item);
        setShowDeleteConfirmation(true);
    };

    const handleCloseDeleteConfirmation = () => {
        setShowDeleteConfirmation(false);
        setItemToDelete(null);
    };

    const saveDMHH = async (e) => {
        if (e) e.preventDefault();
        if (isSubmitting) return;

        const {
            Ma_HHDV,
            Ten_hang_hoa_Dich_vu,
            Phan_loai,
            DVT
        } = currentItem;

        if (!Ten_hang_hoa_Dich_vu?.trim() || !Phan_loai?.trim() || !DVT?.trim()) {
            toast.error('Vui lòng điền đầy đủ Tên hàng hóa, Phân loại và ĐVT');
            return;
        }

        let itemToSave = { ...currentItem };

        // Tự tạo mã nếu đang thêm mới mà chưa có mã
        if (!isEditMode && !Ma_HHDV) {
            itemToSave.Ma_HHDV = generateMaHHDV(Phan_loai);
        }

        try {
            setIsSubmitting(true);
            setLoading(true);

            if (isEditMode) {
                await authUtils.apiRequest('DMHH', 'Edit', {
                    Properties: {
                        Locale: 'vi-VN',
                        Timezone: 'Asia/Ho_Chi_Minh'
                    },
                    Rows: [itemToSave]
                });
                toast.success('Cập nhật hàng hóa thành công!');
            } else {
                await authUtils.apiRequest('DMHH', 'Add', {
                    Properties: {
                        Locale: 'vi-VN',
                        Timezone: 'Asia/Ho_Chi_Minh'
                    },
                    Rows: [itemToSave]
                });
                toast.success('Thêm mới hàng hóa thành công!');
            }

            await loadDMHHList();
            setShowModal(false);
            if (!isEditMode) resetForm();
        } catch (err) {
            console.error('Lỗi lưu DMHH:', err);
            toast.error('Không thể lưu thông tin hàng hóa');
        } finally {
            setIsSubmitting(false);
            setLoading(false);
        }
    };

    const deleteDMHH = async () => {
        if (!itemToDelete) return;

        try {
            setLoading(true);
            await authUtils.apiRequest('DMHH', 'Delete', {
                Properties: {
                    Locale: 'vi-VN',
                    Timezone: 'Asia/Ho_Chi_Minh'
                },
                Rows: [{ Ma_HHDV: itemToDelete.Ma_HHDV }]
            });

            setLoading(false);
            setShowDeleteConfirmation(false);
            setItemToDelete(null);
            toast.success('Đã xóa hàng hóa thành công');
            await loadDMHHList();
        } catch (error) {
            console.error('Lỗi khi xóa DMHH:', error);
            setLoading(false);
            toast.error('Không thể xóa hàng hóa');
        }
    };

    // ----------------- Effects -----------------

    useEffect(() => {
        loadPhanLoaiHH();  // Load PHANLOAI_HH trước
        loadDMHHList();
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [filteredList, itemsPerPage, sortColumn, sortDirection]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (phanLoaiRef.current && !phanLoaiRef.current.contains(e.target)) {
                setShowPhanLoaiDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Tự áp dụng filters khi filters thay đổi
    useEffect(() => {
        applySearchAndFilter(search, filters);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters]);

    // ----------------- JSX -----------------

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
            {/* Page Container */}
            <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 max-w-[1600px]">
                {/* Header */}
                <header className="bg-white dark:bg-gray-800 shadow-lg rounded-xl px-4 sm:px-5 py-3 sm:py-4 mb-3 sm:mb-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                        <div className="flex items-center space-x-3">
                            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white p-2 rounded-xl shadow-lg">
                                <Package className="h-5 w-5" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                                    Danh mục Hàng hóa / Dịch vụ
                                </h1>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Tổng số: <span className="font-semibold text-blue-600">{filteredList.length}</span> mặt hàng
                                </p>
                            </div>
                        </div>
                        <button
                            className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all duration-200 shadow-sm hover:shadow-md"
                            onClick={loadDMHHList}
                            title="Làm mới dữ liệu"
                        >
                            <RefreshCw className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </button>
                    </div>
                </header>

                {/* Toolbar: Search + Filter + Group + Add */}
                <div className="mb-3 sm:mb-4 flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm hàng hóa / dịch vụ..."
                            className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-800 dark:text-white text-sm shadow-sm"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                debouncedSearch(e.target.value);
                            }}
                        />
                    </div>
                    <div className="flex gap-2">
                        <button
                            className="px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg flex items-center justify-center transition-all duration-200 shadow-sm hover:shadow-md text-sm font-medium"
                            onClick={() => setShowFilterPanel(!showFilterPanel)}
                        >
                            <Filter className="h-4 w-4 mr-1.5" />
                            Lọc
                        </button>
                        <button
                            className="px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg flex items-center justify-center transition-all duration-200 shadow-sm hover:shadow-md text-sm font-medium"
                            onClick={() => setGroupByPhanLoai(!groupByPhanLoai)}
                        >
                            <Grid3x3 className="h-4 w-4 mr-1.5" />
                            {groupByPhanLoai ? 'Bỏ nhóm' : 'Nhóm theo phân loại'}
                        </button>
                        <button
                            className="px-3 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg flex items-center justify-center transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium"
                            onClick={() => handleOpenModal()}
                        >
                            <Plus className="h-4 w-4 mr-1.5" />
                            Thêm
                        </button>
                    </div>
                </div>

                {/* Filter Panel */}
                {showFilterPanel && (
                    <div className="mb-3 sm:mb-4 bg-white dark:bg-gray-800 p-3 sm:p-4 rounded-xl shadow-md">
                        <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                            <Filter className="h-4 w-4 mr-2 text-blue-600" />
                            Bộ lọc nâng cao
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                            <div>
                                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                    Phân loại
                                </label>
                                <select
                                    value={filters.phanLoai}
                                    onChange={(e) => setFilters({ ...filters, phanLoai: e.target.value })}
                                    className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="">Tất cả</option>
                                    {phanLoaiOptions.map(pl => (
                                        <option key={pl} value={pl}>{pl}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                    Giá bán từ
                                </label>
                                <input
                                    type="number"
                                    value={filters.tuGia}
                                    onChange={(e) => setFilters({ ...filters, tuGia: e.target.value })}
                                    className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    placeholder="0"
                                />
                            </div>

                            <div>
                                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                    Giá bán đến
                                </label>
                                <input
                                    type="number"
                                    value={filters.denGia}
                                    onChange={(e) => setFilters({ ...filters, denGia: e.target.value })}
                                    className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    placeholder="..."
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 mt-3">
                            <button
                                onClick={clearFilters}
                                className="px-3 py-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition text-sm font-medium"
                            >
                                Xóa bộ lọc
                            </button>
                        </div>
                    </div>
                )}

                {/* Danh sách hàng hóa */}
                <div className="bg-white dark:bg-gray-800 p-3 sm:p-4 rounded-xl shadow-md">
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
                        <div className="flex items-center">
                            <div className="bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 p-1.5 rounded-lg mr-2">
                                <Package className="h-4 w-4" />
                            </div>
                            <h2 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
                                Danh sách Hàng hóa / Dịch vụ
                            </h2>
                        </div>
                    </div>

                    {loading ? (
                        <div className="animate-pulse space-y-2">
                            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-t-lg"></div>
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="h-14 bg-gray-100 dark:bg-gray-800"></div>
                            ))}
                        </div>
                    ) : groupByPhanLoai ? (
                        // View nhóm theo phân loại
                        <div className="space-y-4">
                            {Object.entries(getGroupedData()).map(([pl, items]) => (
                                <div key={pl}>
                                    <div
                                        className="flex items-center justify-between bg-gray-50 dark:bg-gray-700 p-2.5 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                                        onClick={() => toggleGroupCollapse(pl)}
                                    >
                                        <h3 className="text-base font-semibold text-gray-800 dark:text-white flex items-center">
                                            <span className="px-2.5 py-1 rounded-full text-xs mr-2 bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 flex items-center">
                                                <Layers className="h-3.5 w-3.5 mr-1" />
                                                {pl} {items[0]?.Phan_loai_dt && `- ${items[0].Phan_loai_dt}`}
                                            </span>
                                            <span className="text-gray-500 dark:text-gray-400 text-sm">
                                                ({items.length} mặt hàng)
                                            </span>
                                        </h3>
                                        {collapsedGroups[pl] ? (
                                            <ChevronDown className="h-5 w-5 text-gray-500" />
                                        ) : (
                                            <ChevronUp className="h-5 w-5 text-gray-500" />
                                        )}
                                    </div>

                                    {!collapsedGroups[pl] && (
                                        <div className="overflow-x-auto mt-2">
                                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600">
                                                    <tr>
                                                        <th
                                                            className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                                            onClick={() => handleSort('Ma_HHDV')}
                                                        >
                                                            <div className="flex items-center gap-1">
                                                                <span>Mã</span>
                                                                {sortColumn === 'Ma_HHDV' ? (
                                                                    sortDirection === 'asc' ? (
                                                                        <ArrowUp className="h-3 w-3" />
                                                                    ) : (
                                                                        <ArrowDown className="h-3 w-3" />
                                                                    )
                                                                ) : (
                                                                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                                )}
                                                            </div>
                                                        </th>
                                                        <th
                                                            className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                                            onClick={() => handleSort('Ten_hang_hoa_Dich_vu')}
                                                        >
                                                            <div className="flex items-center gap-1">
                                                                <span>Tên hàng hóa</span>
                                                                {sortColumn === 'Ten_hang_hoa_Dich_vu' ? (
                                                                    sortDirection === 'asc' ? (
                                                                        <ArrowUp className="h-3 w-3" />
                                                                    ) : (
                                                                        <ArrowDown className="h-3 w-3" />
                                                                    )
                                                                ) : (
                                                                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                                )}
                                                            </div>
                                                        </th>
                                                        <th
                                                            className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                                            onClick={() => handleSort('DVT')}
                                                        >
                                                            <div className="flex items-center gap-1">
                                                                <span>DVT</span>
                                                                {sortColumn === 'DVT' ? (
                                                                    sortDirection === 'asc' ? (
                                                                        <ArrowUp className="h-3 w-3" />
                                                                    ) : (
                                                                        <ArrowDown className="h-3 w-3" />
                                                                    )
                                                                ) : (
                                                                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                                )}
                                                            </div>
                                                        </th>
                                                        <th
                                                            className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                                            onClick={() => handleSort('Gia_ban')}
                                                        >
                                                            <div className="flex items-center justify-end gap-1">
                                                                <span>Giá bán</span>
                                                                {sortColumn === 'Gia_ban' ? (
                                                                    sortDirection === 'asc' ? (
                                                                        <ArrowUp className="h-3 w-3" />
                                                                    ) : (
                                                                        <ArrowDown className="h-3 w-3" />
                                                                    )
                                                                ) : (
                                                                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                                )}
                                                            </div>
                                                        </th>
                                                        <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Thao tác</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                                    {loading ? (
                                                        <tr>
                                                            <td colSpan="5" className="px-6 py-12 text-center">
                                                                <div className="flex flex-col items-center justify-center">
                                                                    <div className="animate-spin text-blue-600 dark:text-blue-400 mb-3">
                                                                        <RefreshCw className="h-8 w-8" />
                                                                    </div>
                                                                    <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">Đang tải dữ liệu...</p>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ) : items.length > 0 ? (
                                                        items.map((item) => (
                                                            <tr key={item.Ma_HHDV} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                                                <td className="px-3 py-2.5 whitespace-nowrap text-xs font-medium text-gray-900 dark:text-white">
                                                                    {item.Ma_HHDV}
                                                                </td>
                                                                <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-300">
                                                                    <div className="flex flex-col">
                                                                        <div className="flex items-center">
                                                                            <Tag className="h-3.5 w-3.5 mr-1.5 text-purple-500" />
                                                                            <span className="font-medium">
                                                                                {item.Ten_hang_hoa_Dich_vu}
                                                                            </span>
                                                                        </div>
                                                                        {item.Thong_tin_chi_tiet && (
                                                                            <span className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1">
                                                                                {item.Thong_tin_chi_tiet}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                                <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-600 dark:text-gray-300">
                                                                    {item.DVT}
                                                                </td>
                                                                <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right font-semibold text-green-600 dark:text-green-400">
                                                                    {formatCurrency(item.Gia_ban)}
                                                                </td>
                                                                <td className="px-3 py-2.5 whitespace-nowrap text-right text-sm font-medium">
                                                                    <div className="flex justify-end gap-1.5">
                                                                        <button
                                                                            onClick={() => handleOpenModal(item)}
                                                                            className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                                                            title="Chỉnh sửa"
                                                                        >
                                                                            <Edit className="h-3.5 w-3.5" />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleOpenDeleteConfirmation(item)}
                                                                            className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                                                                            title="Xóa"
                                                                        >
                                                                            <Trash className="h-3.5 w-3.5" />
                                                                        </button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))
                                                    ) : (
                                                        <tr>
                                                            <td colSpan="5" className="px-6 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                                                Không có mặt hàng nào
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        // View thường với phân trang
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600">
                                    <tr>
                                        <th
                                            className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                            onClick={() => handleSort('Ma_HHDV')}
                                        >
                                            <div className="flex items-center gap-1">
                                                <span>Mã</span>
                                                {sortColumn === 'Ma_HHDV' ? (
                                                    sortDirection === 'asc' ? (
                                                        <ArrowUp className="h-3 w-3" />
                                                    ) : (
                                                        <ArrowDown className="h-3 w-3" />
                                                    )
                                                ) : (
                                                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                )}
                                            </div>
                                        </th>
                                        <th
                                            className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                            onClick={() => handleSort('Ten_hang_hoa_Dich_vu')}
                                        >
                                            <div className="flex items-center gap-1">
                                                <span>Tên hàng hóa</span>
                                                {sortColumn === 'Ten_hang_hoa_Dich_vu' ? (
                                                    sortDirection === 'asc' ? (
                                                        <ArrowUp className="h-3 w-3" />
                                                    ) : (
                                                        <ArrowDown className="h-3 w-3" />
                                                    )
                                                ) : (
                                                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                )}
                                            </div>
                                        </th>
                                        <th
                                            className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                            onClick={() => handleSort('Phan_loai')}
                                        >
                                            <div className="flex items-center gap-1">
                                                <span>Phân loại</span>
                                                {sortColumn === 'Phan_loai' ? (
                                                    sortDirection === 'asc' ? (
                                                        <ArrowUp className="h-3 w-3" />
                                                    ) : (
                                                        <ArrowDown className="h-3 w-3" />
                                                    )
                                                ) : (
                                                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                )}
                                            </div>
                                        </th>
                                        <th
                                            className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                            onClick={() => handleSort('DVT')}
                                        >
                                            <div className="flex items-center gap-1">
                                                <span>DVT</span>
                                                {sortColumn === 'DVT' ? (
                                                    sortDirection === 'asc' ? (
                                                        <ArrowUp className="h-3 w-3" />
                                                    ) : (
                                                        <ArrowDown className="h-3 w-3" />
                                                    )
                                                ) : (
                                                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                )}
                                            </div>
                                        </th>
                                        <th
                                            className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                            onClick={() => handleSort('Gia_ban')}
                                        >
                                            <div className="flex items-center justify-end gap-1">
                                                <span>Giá bán</span>
                                                {sortColumn === 'Gia_ban' ? (
                                                    sortDirection === 'asc' ? (
                                                        <ArrowUp className="h-3 w-3" />
                                                    ) : (
                                                        <ArrowDown className="h-3 w-3" />
                                                    )
                                                ) : (
                                                    <ArrowUpDown className="h-3 w-3 opacity-40" />
                                                )}
                                            </div>
                                        </th>
                                        <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {loading ? (
                                        <tr>
                                            <td colSpan="6" className="px-6 py-12 text-center">
                                                <div className="flex flex-col items-center justify-center">
                                                    <div className="animate-spin text-blue-600 dark:text-blue-400 mb-3">
                                                        <RefreshCw className="h-8 w-8" />
                                                    </div>
                                                    <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">Đang tải dữ liệu...</p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : getCurrentPageItems().length > 0 ? (
                                        getCurrentPageItems().map((item) => (
                                            <tr key={item.Ma_HHDV} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                                <td className="px-3 py-2.5 whitespace-nowrap text-xs font-medium text-gray-900 dark:text-white">
                                                    {item.Ma_HHDV}
                                                </td>
                                                <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-300">
                                                    <div className="flex flex-col">
                                                        <div className="flex items-center">
                                                            <Tag className="h-3.5 w-3.5 mr-1.5 text-purple-500" />
                                                            <span className="font-medium">
                                                                {item.Ten_hang_hoa_Dich_vu}
                                                            </span>
                                                        </div>
                                                        {item.Thong_tin_chi_tiet && (
                                                            <span className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1">
                                                                {item.Thong_tin_chi_tiet}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-600 dark:text-gray-300">
                                                    {item.Phan_loai}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-600 dark:text-gray-300">
                                                    {item.DVT}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right font-semibold text-green-600 dark:text-green-400">
                                                    {formatCurrency(item.Gia_ban)}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap text-right text-sm font-medium">
                                                    <div className="flex justify-end gap-1.5">
                                                        <button
                                                            onClick={() => handleOpenModal(item)}
                                                            className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                                            title="Chỉnh sửa"
                                                        >
                                                            <Edit className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleOpenDeleteConfirmation(item)}
                                                            className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                                                            title="Xóa"
                                                        >
                                                            <Trash className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="6" className="px-6 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                                Không có dữ liệu hàng hóa / dịch vụ
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Pagination */}
                    {filteredList.length > 0 && !loading && !groupByPhanLoai && (
                        <div className="flex flex-col sm:flex-row justify-between items-center border-t border-gray-200 dark:border-gray-700 pt-3 mt-3 gap-2">
                            <div className="flex items-center">
                                <span className="text-xs text-gray-700 dark:text-gray-300 mr-2">Hiển thị</span>
                                <select
                                    className="border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1 text-xs bg-white dark:bg-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    value={itemsPerPage}
                                    onChange={(e) => setItemsPerPage(parseInt(e.target.value))}
                                >
                                    <option value={10}>10</option>
                                    <option value={20}>20</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                                <span className="text-xs text-gray-700 dark:text-gray-300 ml-2">mặt hàng</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-700 dark:text-gray-300 mr-1">
                                    Trang {currentPage} / {getTotalPages() || 1}
                                </span>
                                <nav className="flex gap-1">
                                    <button
                                        onClick={() => setCurrentPage(1)}
                                        disabled={currentPage === 1}
                                        className={`px-2 py-1 rounded-lg text-xs font-medium transition-all ${currentPage === 1
                                            ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 shadow-sm'
                                            }`}
                                    >
                                        Đầu
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className={`p-1 rounded-lg transition-all ${currentPage === 1
                                            ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 shadow-sm'
                                            }`}
                                    >
                                        <ChevronLeft className="h-3.5 w-3.5" />
                                    </button>

                                    {Array.from({ length: Math.min(5, getTotalPages()) }, (_, i) => {
                                        let pageNumber;
                                        if (getTotalPages() <= 5) {
                                            pageNumber = i + 1;
                                        } else if (currentPage <= 3) {
                                            pageNumber = i + 1;
                                        } else if (currentPage >= getTotalPages() - 2) {
                                            pageNumber = getTotalPages() - 4 + i;
                                        } else {
                                            pageNumber = currentPage - 2 + i;
                                        }

                                        if (pageNumber > 0 && pageNumber <= getTotalPages()) {
                                            return (
                                                <button
                                                    key={pageNumber}
                                                    onClick={() => setCurrentPage(pageNumber)}
                                                    className={`px-2 py-1 rounded-lg text-xs font-medium transition-all ${currentPage === pageNumber
                                                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                                                        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 shadow-sm'
                                                        }`}
                                                >
                                                    {pageNumber}
                                                </button>
                                            );
                                        }
                                        return null;
                                    })}

                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, getTotalPages()))}
                                        disabled={currentPage === getTotalPages()}
                                        className={`p-1 rounded-lg transition-all ${currentPage === getTotalPages()
                                            ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 shadow-sm'
                                            }`}
                                    >
                                        <ChevronRight className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(getTotalPages())}
                                        disabled={currentPage === getTotalPages()}
                                        className={`px-2 py-1 rounded-lg text-xs font-medium transition-all ${currentPage === getTotalPages()
                                            ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 shadow-sm'
                                            }`}
                                    >
                                        Cuối
                                    </button>
                                </nav>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal thêm/sửa hàng hóa */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[95vh]">
                        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
                            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
                                <Package className="h-5 w-5 mr-2 text-purple-600" />
                                {isEditMode ? 'Cập nhật hàng hóa / dịch vụ' : 'Thêm hàng hóa / dịch vụ mới'}
                            </h2>
                            <button
                                onClick={handleCloseModal}
                                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            <form onSubmit={(e) => { e.preventDefault(); saveDMHH(); }}>
                                {/* Thông tin chính */}
                                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                        <Package className="h-4 w-4 mr-2 text-purple-600 dark:text-purple-400" />
                                        Thông tin hàng hóa / dịch vụ
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Mã HHDV
                                            </label>
                                            <input
                                                type="text"
                                                value={
                                                    isEditMode
                                                        ? currentItem.Ma_HHDV
                                                        : (currentItem.Phan_loai
                                                            ? generateMaHHDV(currentItem.Phan_loai)
                                                            : 'Tự động tạo')
                                                }
                                                readOnly
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
                                            />
                                        </div>

                                        <div className="sm:col-span-2 lg:col-span-2">
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Tên hàng hóa / dịch vụ <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={currentItem.Ten_hang_hoa_Dich_vu}
                                                onChange={(e) => handleInputChange('Ten_hang_hoa_Dich_vu', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Nhập tên hàng hóa / dịch vụ"
                                                required
                                            />
                                        </div>

                                        <div className="sm:col-span-2 lg:col-span-3">
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Thông tin chi tiết
                                            </label>
                                            <textarea
                                                value={currentItem.Thong_tin_chi_tiet}
                                                onChange={(e) => handleInputChange('Thong_tin_chi_tiet', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg resize-y bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                rows="3"
                                                placeholder="Mô tả chi tiết, thông số, quy cách..."
                                            ></textarea>

                                        </div>
                                    </div>
                                </div>

                                {/* Phân loại */}
                                <div className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                        <Layers className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" />
                                        Phân loại
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        {/* Phân loại */}
                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Phân loại <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative" ref={phanLoaiRef}>
                                                <div
                                                    className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white flex justify-between items-center cursor-pointer hover:border-blue-500 transition-colors"
                                                    onClick={() => setShowPhanLoaiDropdown(!showPhanLoaiDropdown)}
                                                >
                                                    <span className={currentItem.Phan_loai ? '' : 'text-gray-500 dark:text-gray-400'}>
                                                        {currentItem.Phan_loai || 'Chọn phân loại'}
                                                    </span>
                                                    <ChevronDown className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
                                                </div>

                                                {showPhanLoaiDropdown && (
                                                    <div className="absolute z-20 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg max-h-64 overflow-hidden">
                                                        <div className="p-2 border-b border-gray-200 dark:border-gray-600">
                                                            <input
                                                                type="text"
                                                                value={phanLoaiSearch}
                                                                onChange={(e) => setPhanLoaiSearch(e.target.value)}
                                                                placeholder="Tìm hoặc thêm phân loại..."
                                                                className="w-full text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white focus:ring-1 focus:ring-blue-500"
                                                            />
                                                        </div>

                                                        <div className="max-h-48 overflow-y-auto">
                                                            {phanLoaiOptions
                                                                .filter(pl =>
                                                                    !phanLoaiSearch ||
                                                                    pl.toLowerCase().includes(phanLoaiSearch.toLowerCase())
                                                                )
                                                                .map(pl => (
                                                                    <div
                                                                        key={pl}
                                                                        className="px-2 py-1.5 hover:bg-blue-50 dark:hover:bg-gray-600 cursor-pointer text-gray-800 dark:text-white text-sm"
                                                                        onClick={() => {
                                                                            // Tìm thông tin phân loại từ PHANLOAI_HH
                                                                            const phanLoaiInfo = phanLoaiHHList.find(item => item.Phan_loai === pl);

                                                                            setCurrentItem(prev => ({
                                                                                ...prev,
                                                                                Phan_loai: pl,
                                                                                Phan_loai_dt: phanLoaiInfo?.Phan_loai_dt || prev.Phan_loai_dt,
                                                                                DVT: phanLoaiInfo?.DVT || prev.DVT,
                                                                                Ma_HHDV: !isEditMode ? generateMaHHDV(pl) : prev.Ma_HHDV
                                                                            }));
                                                                            setShowPhanLoaiDropdown(false);
                                                                        }}
                                                                    >
                                                                        {pl}
                                                                    </div>
                                                                ))
                                                            }

                                                            {phanLoaiSearch && !phanLoaiOptions.includes(phanLoaiSearch.trim()) && (
                                                                <div
                                                                    className="px-2 py-1.5 bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 cursor-pointer text-sm flex items-center"
                                                                    onClick={() => {
                                                                        const newPL = phanLoaiSearch.trim();
                                                                        if (!newPL) return;
                                                                        toast.warning('Vui lòng vào Cài đặt Phân loại Hàng hóa để thêm phân loại mới!');
                                                                        setPhanLoaiSearch('');
                                                                        setShowPhanLoaiDropdown(false);
                                                                    }}
                                                                >
                                                                    <Plus className="h-3.5 w-3.5 mr-1" />
                                                                    "{phanLoaiSearch}" chưa có trong cài đặt
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Phân loại chi tiết */}
                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Phân loại chi tiết
                                            </label>
                                            <input
                                                type="text"
                                                value={currentItem.Phan_loai_dt}
                                                readOnly
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
                                                placeholder="Tự động điền khi chọn Phân loại"
                                            />
                                        </div>

                                        {/* ĐVT */}
                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Đơn vị tính (ĐVT) <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={currentItem.DVT}
                                                readOnly
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
                                                placeholder="Tự động điền khi chọn Phân loại"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Giá */}
                                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                        <DollarSign className="h-4 w-4 mr-2 text-yellow-600 dark:text-yellow-400" />
                                        Giá bán
                                    </h3>
                                    <div>
                                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                            Giá bán
                                        </label>
                                        <div className="relative">
                                            <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                            <input
                                                type="number"
                                                value={currentItem.Gia_ban}
                                                onChange={(e) => handleInputChange('Gia_ban', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Nhập giá bán"
                                                min="0"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>

                        {/* Fixed footer */}
                        <div className="border-t border-gray-200 dark:border-gray-700 p-4 sticky bottom-0 bg-white dark:bg-gray-800 rounded-b-2xl z-10 shadow-lg">
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={handleCloseModal}
                                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 shadow-sm text-sm font-medium"
                                    disabled={isSubmitting}
                                >
                                    Hủy
                                </button>
                                <button
                                    type="button"
                                    onClick={saveDMHH}
                                    disabled={isSubmitting}
                                    className={`px-5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-md hover:shadow-lg flex items-center text-sm font-medium ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
                                        }`}
                                >
                                    {isSubmitting ? (
                                        <>
                                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                            Đang lưu...
                                        </>
                                    ) : (
                                        <>Lưu thông tin</>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal xác nhận xóa */}
            {showDeleteConfirmation && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-5">
                        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
                            <h2 className="text-lg font-bold text-gray-800 dark:text-white">Xác nhận xóa</h2>
                            <button
                                onClick={handleCloseDeleteConfirmation}
                                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-3">
                                <p className="text-red-700 dark:text-red-200 text-sm">
                                    Bạn có chắc chắn muốn xóa hàng hóa / dịch vụ{' '}
                                    <strong className="font-semibold">
                                        {itemToDelete?.Ten_hang_hoa_Dich_vu}
                                    </strong>{' '}
                                    (Mã: {itemToDelete?.Ma_HHDV})?
                                </p>
                                <p className="text-xs text-red-600 dark:text-red-300 mt-2">
                                    ⚠️ Hành động này không thể hoàn tác.
                                </p>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    onClick={handleCloseDeleteConfirmation}
                                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 shadow-sm text-sm font-medium"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={deleteDMHH}
                                    className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 transition-all duration-200 shadow-md hover:shadow-lg flex items-center text-sm font-medium"
                                >
                                    <Trash className="h-4 w-4 mr-2" />
                                    Xóa
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Notifications */}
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
                theme="colored"
            />
        </div>
    );
};

export default DMHHManagement;
