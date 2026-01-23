import React, { useState, useEffect, useCallback } from 'react';
import {
    Plus, Edit, Trash, Search, RefreshCw,
    ChevronLeft, ChevronRight, Layers, X, Settings
} from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import authUtils from '../utils/authUtils';

const PHANLOAIHHManagement = () => {
    // Danh sách phân loại
    const [phanLoaiList, setPhanLoaiList] = useState([]);
    const [filteredList, setFilteredList] = useState([]);

    // Form
    const emptyItem = {
        Phan_loai: '',
        Phan_loai_dt: '',
        DVT: ''
    };
    const [currentItem, setCurrentItem] = useState(emptyItem);
    const [isEditMode, setIsEditMode] = useState(false);

    // Phân trang
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [totalPages, setTotalPages] = useState(1);

    // UI state
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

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

    // ----------------- Load data -----------------

    const loadPhanLoaiList = async () => {
        try {
            setLoading(true);
            const response = await authUtils.apiRequest('PHANLOAI_HH', 'Find', {
                Properties: {
                    Locale: 'vi-VN',
                    Timezone: 'Asia/Ho_Chi_Minh',
                    Selector: 'Filter(PHANLOAI_HH, true)'
                }
            });

            if (response) {
                setPhanLoaiList(response);
                setFilteredList(response);
            }
            setLoading(false);
        } catch (err) {
            console.error('Lỗi khi tải PHANLOAI_HH:', err);
            setLoading(false);
            toast.error('Không thể tải danh sách phân loại hàng hóa');
        }
    };

    // ----------------- Search -----------------

    const searchPhanLoai = (keyword) => {
        if (!keyword) {
            setFilteredList(phanLoaiList);
            return;
        }

        const term = keyword.toLowerCase();
        const result = phanLoaiList.filter(item =>
            Object.values(item).some(v => String(v || '').toLowerCase().includes(term))
        );
        setFilteredList(result);
    };

    const debouncedSearch = useCallback(
        debounce((value) => {
            searchPhanLoai(value);
        }, 300),
        [phanLoaiList]
    );

    // ----------------- Pagination -----------------

    const getCurrentPageItems = () => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, filteredList.length);
        return filteredList.slice(startIndex, endIndex);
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
                Phan_loai: item.Phan_loai || '',
                Phan_loai_dt: item.Phan_loai_dt || '',
                DVT: item.DVT || ''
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

    const savePhanLoai = async (e) => {
        if (e) e.preventDefault();
        if (isSubmitting) return;

        const { Phan_loai, Phan_loai_dt, DVT } = currentItem;

        if (!Phan_loai?.trim() || !Phan_loai_dt?.trim() || !DVT?.trim()) {
            toast.error('Vui lòng điền đầy đủ Phân loại, Phân loại chi tiết và ĐVT');
            return;
        }

        // Kiểm tra trùng Phan_loai khi thêm mới
        if (!isEditMode) {
            const exists = phanLoaiList.some(item => item.Phan_loai === Phan_loai.trim());
            if (exists) {
                toast.error('Phân loại này đã tồn tại!');
                return;
            }
        }

        let itemToSave = { ...currentItem };

        try {
            setIsSubmitting(true);
            setLoading(true);

            if (isEditMode) {
                await authUtils.apiRequest('PHANLOAI_HH', 'Edit', {
                    Properties: {
                        Locale: 'vi-VN',
                        Timezone: 'Asia/Ho_Chi_Minh'
                    },
                    Rows: [itemToSave]
                });
                toast.success('Cập nhật phân loại thành công!');
            } else {
                await authUtils.apiRequest('PHANLOAI_HH', 'Add', {
                    Properties: {
                        Locale: 'vi-VN',
                        Timezone: 'Asia/Ho_Chi_Minh'
                    },
                    Rows: [itemToSave]
                });
                toast.success('Thêm mới phân loại thành công!');
            }

            await loadPhanLoaiList();
            setShowModal(false);
            if (!isEditMode) resetForm();
        } catch (err) {
            console.error('Lỗi lưu PHANLOAI_HH:', err);
            toast.error('Không thể lưu thông tin phân loại');
        } finally {
            setIsSubmitting(false);
            setLoading(false);
        }
    };

    const deletePhanLoai = async () => {
        if (!itemToDelete) return;

        try {
            setLoading(true);
            await authUtils.apiRequest('PHANLOAI_HH', 'Delete', {
                Properties: {
                    Locale: 'vi-VN',
                    Timezone: 'Asia/Ho_Chi_Minh'
                },
                Rows: [{ Phan_loai: itemToDelete.Phan_loai }]
            });

            setLoading(false);
            setShowDeleteConfirmation(false);
            setItemToDelete(null);
            toast.success('Đã xóa phân loại thành công');
            await loadPhanLoaiList();
        } catch (error) {
            console.error('Lỗi khi xóa PHANLOAI_HH:', error);
            setLoading(false);
            toast.error('Không thể xóa phân loại');
        }
    };

    // ----------------- Effects -----------------

    useEffect(() => {
        loadPhanLoaiList();
    }, []);

    useEffect(() => {
        setTotalPages(Math.ceil(filteredList.length / itemsPerPage) || 1);
        setCurrentPage(1);
    }, [filteredList, itemsPerPage]);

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
                                <Settings className="h-5 w-5" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                                    Cài đặt Phân loại Hàng hóa
                                </h1>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Tổng số: <span className="font-semibold text-blue-600">{filteredList.length}</span> phân loại
                                </p>
                            </div>
                        </div>
                        <button
                            className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all duration-200 shadow-sm hover:shadow-md"
                            onClick={loadPhanLoaiList}
                            title="Làm mới dữ liệu"
                        >
                            <RefreshCw className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </button>
                    </div>
                </header>

                {/* Toolbar: Search + Add */}
                <div className="mb-3 sm:mb-4 flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm phân loại..."
                            className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-800 dark:text-white text-sm shadow-sm"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                debouncedSearch(e.target.value);
                            }}
                        />
                    </div>
                    <button
                        className="px-3 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg flex items-center justify-center transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium"
                        onClick={() => handleOpenModal()}
                    >
                        <Plus className="h-4 w-4 mr-1.5" />
                        Thêm phân loại
                    </button>
                </div>

                {/* Danh sách phân loại */}
                <div className="bg-white dark:bg-gray-800 p-3 sm:p-4 rounded-xl shadow-md">
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
                        <div className="flex items-center">
                            <div className="bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 p-1.5 rounded-lg mr-2">
                                <Layers className="h-4 w-4" />
                            </div>
                            <h2 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
                                Danh sách Phân loại Hàng hóa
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
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600">
                                    <tr>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Phân loại</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Phân loại chi tiết</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">ĐVT</th>
                                        <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {loading ? (
                                        <tr>
                                            <td colSpan="4" className="px-6 py-12 text-center">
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
                                            <tr key={item.Phan_loai} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                                <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-300">
                                                    <div className="flex items-center">
                                                        <Layers className="h-3.5 w-3.5 mr-1.5 text-blue-500" />
                                                        <span className="font-medium">{item.Phan_loai}</span>
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-600 dark:text-gray-300">
                                                    {item.Phan_loai_dt}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-600 dark:text-gray-300">
                                                    {item.DVT}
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
                                            <td colSpan="4" className="px-6 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                                Không có dữ liệu phân loại hàng hóa
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Pagination */}
                    {filteredList.length > 0 && !loading && (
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
                                <span className="text-xs text-gray-700 dark:text-gray-300 ml-2">phân loại</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-700 dark:text-gray-300 mr-1">
                                    Trang {currentPage} / {totalPages || 1}
                                </span>
                                <nav className="flex gap-1">
                                    <button
                                        onClick={() => setCurrentPage(1)}
                                        disabled={currentPage === 1}
                                        className={`px-2 py-1 rounded-lg text-xs font-medium transition-all ${
                                            currentPage === 1
                                                ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 shadow-sm'
                                        }`}
                                    >
                                        Đầu
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className={`p-1 rounded-lg transition-all ${
                                            currentPage === 1
                                                ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 shadow-sm'
                                        }`}
                                    >
                                        <ChevronLeft className="h-3.5 w-3.5" />
                                    </button>

                                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                        let pageNumber;
                                        if (totalPages <= 5) {
                                            pageNumber = i + 1;
                                        } else if (currentPage <= 3) {
                                            pageNumber = i + 1;
                                        } else if (currentPage >= totalPages - 2) {
                                            pageNumber = totalPages - 4 + i;
                                        } else {
                                            pageNumber = currentPage - 2 + i;
                                        }

                                        if (pageNumber > 0 && pageNumber <= totalPages) {
                                            return (
                                                <button
                                                    key={pageNumber}
                                                    onClick={() => setCurrentPage(pageNumber)}
                                                    className={`px-2 py-1 rounded-lg text-xs font-medium transition-all ${
                                                        currentPage === pageNumber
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
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className={`p-1 rounded-lg transition-all ${
                                            currentPage === totalPages
                                                ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-600 shadow-sm'
                                        }`}
                                    >
                                        <ChevronRight className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(totalPages)}
                                        disabled={currentPage === totalPages}
                                        className={`px-2 py-1 rounded-lg text-xs font-medium transition-all ${
                                            currentPage === totalPages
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

            {/* Modal thêm/sửa phân loại */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl">
                        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
                            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
                                <Layers className="h-5 w-5 mr-2 text-purple-600" />
                                {isEditMode ? 'Cập nhật phân loại' : 'Thêm phân loại mới'}
                            </h2>
                            <button
                                onClick={handleCloseModal}
                                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={savePhanLoai} className="p-4 space-y-4">
                            <div>
                                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                    Phân loại <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={currentItem.Phan_loai}
                                    onChange={(e) => handleInputChange('Phan_loai', e.target.value)}
                                    readOnly={isEditMode}
                                    className={`w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg ${
                                        isEditMode ? 'bg-gray-50 dark:bg-gray-700' : 'bg-white dark:bg-gray-700'
                                    } text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
                                    placeholder="Nhập phân loại"
                                    required
                                />
                                {isEditMode && (
                                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                                        Không thể sửa Phân loại vì đây là khóa chính
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                    Phân loại chi tiết <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={currentItem.Phan_loai_dt}
                                    onChange={(e) => handleInputChange('Phan_loai_dt', e.target.value)}
                                    className="w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="Nhập phân loại chi tiết"
                                    required
                                />
                            </div>

                            <div>
                                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                    Đơn vị tính (ĐVT) <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={currentItem.DVT}
                                    onChange={(e) => handleInputChange('DVT', e.target.value)}
                                    className="w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="VD: cái, bộ, gói..."
                                    required
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
                                <button
                                    type="button"
                                    onClick={handleCloseModal}
                                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 shadow-sm text-sm font-medium"
                                    disabled={isSubmitting}
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className={`px-5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-md hover:shadow-lg flex items-center text-sm font-medium ${
                                        isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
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
                        </form>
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
                                    Bạn có chắc chắn muốn xóa phân loại{' '}
                                    <strong className="font-semibold">
                                        {itemToDelete?.Phan_loai}
                                    </strong>?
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
                                    onClick={deletePhanLoai}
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

export default PHANLOAIHHManagement;
