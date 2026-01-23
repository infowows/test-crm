import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    Plus, Edit, Trash, Search, Filter, X, Upload, ChevronDown,
    ChevronLeft, ChevronRight, RefreshCw, MapPin, FileText, Building2,
    User, Phone, Mail, Calendar, Star, Users, DollarSign, Eye,
    TrendingUp, UserCheck, Clock, AlertCircle, Download, Grid3x3, ChevronUp,
    Image as ImageIcon, ArrowUpDown, ArrowUp, ArrowDown
} from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import * as XLSX from 'xlsx';
import authUtils from '../utils/authUtils';
import KHTNDetailModal from './KHTNDetailModal';
import NguoiLienHeManagement from './NguoiLienHeManagement';
import PlanCareModal from './PlanCareModal';
import CreateQuickHopDongModal from './CreateQuickHopDongModal';

const KHTNManagement = () => {
    // State cho danh sách khách hàng
    const [khtnList, setKhtnList] = useState([]);
    const [filteredList, setFilteredList] = useState([]);
    const [nguonKHList, setNguonKHList] = useState([]);
    const [nhanVienList, setNhanVienList] = useState([]);
    const [keHoachCSKHList, setKeHoachCSKHList] = useState([]);

    // State cho quản lý người liên hệ
    const [showContactManagement, setShowContactManagement] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState(null);

    // State cho form
    const [currentItem, setCurrentItem] = useState({
        'ID_KH': '',
        'NGÀY GHI NHẬN': '',
        'TÊN CÔNG TY': '',
        'TÊN VIẾT TẮT': '',
        'HÌNH ẢNH': '',
        'EMAIL CÔNG TY': '',
        'MST': '',
        'NGÀY THÀNH LẬP CTY': '',
        'ĐỊA CHỈ CTY': '',
        'NGƯỜI ĐẠI DIỆN': '',
        'CHỨC VỤ': '',
        'SDT NGƯỜI ĐẠI DIỆN': '',
        'EMAIL NGƯỜI ĐẠI DIỆN': '',
        'SINH NHẬT NGƯỜI ĐẠI DIỆN': '',
        'NGUỒN': '',
        'TÊN NGƯỜI GIỚI THIỆU': '',
        'SỐ ĐT NGƯỜI GIỚI THIỆU': '',
        'SALES PHỤ TRÁCH': '',
        'CHỐT THÀNH KH': '',
        'NGÀY CHỐT THÀNH KH': '',
        'NHU CẦU': '',
        'GHI CHÚ NHU CẦU': '',
        'ĐÁNH GIÁ TIỂM NĂNG': '',
        'NHÂN VIÊN CHĂM SÓC': '',
        'SỐ CHỨNG TỪ': '',
        'SỐ TIỀN': '',
        'LỊCH SỬ': '',
        'LAT': '',
        'LONG': ''
    });

    // State cho phân trang
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [isEditMode, setIsEditMode] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // State cho view detail
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [detailItem, setDetailItem] = useState(null);
    const [detailActiveTab, setDetailActiveTab] = useState('company');

    // State cho plan care modal
    const [showPlanCareModal, setShowPlanCareModal] = useState(false);
    const [planCareCustomer, setPlanCareCustomer] = useState(null);

    // State cho quick hop dong modal
    const [showQuickHopDongModal, setShowQuickHopDongModal] = useState(false);
    const [quickHopDongKhachHang, setQuickHopDongKhachHang] = useState(null);

    // State cho dropdown
    const [showNguonDropdown, setShowNguonDropdown] = useState(false);
    const [showTrangThaiDropdown, setShowTrangThaiDropdown] = useState(false);
    const [showDanhGiaDropdown, setShowDanhGiaDropdown] = useState(false);
    const [showNhuCauDropdown, setShowNhuCauDropdown] = useState(false);

    // State cho Excel import
    const [showExcelModal, setShowExcelModal] = useState(false);
    const [excelData, setExcelData] = useState(null);

    // State cho bộ lọc
    const [showFilterPanel, setShowFilterPanel] = useState(false);
    const [filters, setFilters] = useState({
        trangThai: '',
        nguon: '',
        danhGia: '',
        nhuCau: '',
        salesPhuTrach: '',
        tuNgay: '',
        denNgay: ''
    });

    // State cho sorting
    const [sortColumn, setSortColumn] = useState(null);
    const [sortDirection, setSortDirection] = useState('asc'); // 'asc' or 'desc'

    // State cho nhóm theo trạng thái
    const [groupByStatus, setGroupByStatus] = useState(false);
    const [collapsedGroups, setCollapsedGroups] = useState({});

    // State cho statistics
    const [statistics, setStatistics] = useState({
        total: 0,
        khachHangTiemNang: 0,
        daThanhKhachHang: 0,
        tongTien: 0
    });

    // Refs
    const nguonDropdownRef = useRef(null);
    const trangThaiDropdownRef = useRef(null);
    const danhGiaDropdownRef = useRef(null);
    const nhuCauDropdownRef = useRef(null);
    const fileInputRef = useRef(null);
    const dropZoneRef = useRef(null);
    const imageInputRef = useRef(null);

    // State cho image upload
    const [selectedImage, setSelectedImage] = useState(null);
    const [isDragging, setIsDragging] = useState(false);

    // Options
    const trangThaiOptions = ['Tiềm năng', 'Khách hàng'];
    const danhGiaOptions = ['⭐', '⭐⭐', '⭐⭐⭐', '⭐⭐⭐⭐', '⭐⭐⭐⭐⭐'];
    const nhuCauOptions = [
        'TCC', '1. Ý tưởng sơ bộ', '2. Đã tìm hiểu một số thông tin',
        '3. Đã có nhiều kiến thức về SP/DV', 'Khác'
    ];
    const nhanVienOptions = Array.from(new Set(
        (nhanVienList || []).map(user => user.ten_nguoi_dung).filter(Boolean)
    ));

    // Effect hooks
    useEffect(() => {
        loadKHTNList();
        loadNguonKH();
        loadNhanVienList();
        loadKeHoachCSKH();
        resetForm();
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [filteredList, itemsPerPage, sortColumn, sortDirection]);

    useEffect(() => {
        calculateStatistics();
    }, [filteredList]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (nguonDropdownRef.current && !nguonDropdownRef.current.contains(event.target)) {
                setShowNguonDropdown(false);
            }
            if (trangThaiDropdownRef.current && !trangThaiDropdownRef.current.contains(event.target)) {
                setShowTrangThaiDropdown(false);
            }
            if (danhGiaDropdownRef.current && !danhGiaDropdownRef.current.contains(event.target)) {
                setShowDanhGiaDropdown(false);
            }
            if (nhuCauDropdownRef.current && !nhuCauDropdownRef.current.contains(event.target)) {
                setShowNhuCauDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Auto apply filters when changed
    useEffect(() => {
        searchKHTN(search);
    }, [filters]);

    // Helper functions
    const formatDate = (date) => {
        if (!date) return '';
        if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;

        try {
            const d = new Date(date);
            if (isNaN(d.getTime())) return '';

            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        } catch (e) {
            return '';
        }
    };

    const formatDisplayDate = (date) => {
        if (!date) return '-';

        try {
            const d = new Date(date);
            if (isNaN(d.getTime())) return typeof date === 'string' ? date : '-';

            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const year = d.getFullYear();
            return `${day}/${month}/${year}`;
        } catch (e) {
            return typeof date === 'string' ? date : '-';
        }
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0 đ';
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    const generateIdKH = (tenVietTat) => {
        if (!tenVietTat) {
            tenVietTat = 'Khách hàng';
        }

        const existingIds = khtnList
            .filter(item => item['ID_KH'] && item['ID_KH'].startsWith(`KHTN-${tenVietTat}-`))
            .map(item => {
                const match = item['ID_KH'].match(/KHTN-.*-(\d+)$/);
                return match ? parseInt(match[1]) : 0;
            });

        const maxNumber = existingIds.length > 0 ? Math.max(...existingIds) : 0;
        const nextNumber = maxNumber + 1;
        const formattedNumber = String(nextNumber).padStart(4, '0');

        return `KHTN-${tenVietTat}-${formattedNumber}`;
    };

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

    const addToHistory = (action) => {
        const now = new Date();
        const timestamp = `${formatDate(now)} ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
        const historyEntry = `[${timestamp}] ${action}`;

        const currentHistory = currentItem['LỊCH SỬ'] || '';
        const newHistory = currentHistory ? `${currentHistory}\n${historyEntry}` : historyEntry;

        return newHistory;
    };

    // Calculate statistics
    const calculateStatistics = () => {
        const total = filteredList.length;
        const khachHangTiemNang = filteredList.filter(item => item['CHỐT THÀNH KH'] !== 'Khách hàng').length;
        const daThanhKhachHang = filteredList.filter(item => item['CHỐT THÀNH KH'] === 'Khách hàng').length;
        const tongTien = filteredList.reduce((sum, item) => sum + (parseFloat(item['SỐ TIỀN']) || 0), 0);

        setStatistics({
            total,
            khachHangTiemNang,
            daThanhKhachHang,
            tongTien
        });
    };

    // Count care plans for a customer
    const countCareHistory = (idKH) => {
        if (!idKH || !keHoachCSKHList) return 0;
        return keHoachCSKHList.filter(plan => plan['ID_KH_REF'] === idKH).length;
    };

    // Load NGUON_KH list
    const loadNguonKH = async () => {
        try {
            const response = await authUtils.apiRequest('NGUON_KH', 'Find', {
                Properties: {
                    Locale: "vi-VN",
                    Timezone: "Asia/Ho_Chi_Minh",
                    Selector: "Filter(NGUON_KH, true)"
                }
            });

            if (response) {
                setNguonKHList(response);
            }
        } catch (error) {
            console.error('Lỗi khi tải danh sách nguồn khách hàng:', error);
            toast.error('Không thể tải danh sách nguồn khách hàng');
        }
    };

    // Load KE HOACH CSKH list
    const loadKeHoachCSKH = async () => {
        try {
            const response = await authUtils.apiRequest('KEHOACH_CSKH', 'Find', {
                Properties: {
                    Locale: "vi-VN",
                    Timezone: "Asia/Ho_Chi_Minh",
                    Selector: "Filter(KEHOACH_CSKH, true)"
                }
            });

            if (response) {
                setKeHoachCSKHList(response);
            }
        } catch (error) {
            console.error('Lỗi khi tải danh sách kế hoạch chăm sóc:', error);
        }
    };

    // Load DSNV list
    const loadNhanVienList = async () => {
        try {
            const response = await authUtils.apiRequest('DSNV', 'Find', {});
            if (Array.isArray(response)) {
                setNhanVienList(response);
            } else {
                setNhanVienList([]);
            }
        } catch (error) {
            console.error('Lỗi khi tải danh sách nhân viên:', error);
            toast.error('Không thể tải danh sách nhân viên');
            setNhanVienList([]);
        }
    };

    // Load KHTN list
    const loadKHTNList = async (forceRefresh = false) => {
        try {
            setLoading(true);
            const response = await authUtils.apiRequest('KHTN', 'Find', {
                Properties: {
                    Locale: "vi-VN",
                    Timezone: "Asia/Ho_Chi_Minh",
                    Selector: "Filter(KHTN, true)"
                }
            });

            if (response) {
                setKhtnList(response);
                setFilteredList(response);
            }
            setLoading(false);
        } catch (error) {
            console.error('Lỗi khi tải danh sách KHTN:', error);
            setLoading(false);
            toast.error('Không thể tải danh sách khách hàng tiềm năng');
        }
    };

    // Search function
    const searchKHTN = (keyword) => {
        let filtered = khtnList;

        // Apply search
        if (keyword) {
            const searchTerm = keyword.toLowerCase();
            filtered = filtered.filter(khtn => {
                return Object.values(khtn).some(value =>
                    String(value).toLowerCase().includes(searchTerm)
                );
            });
        }

        // Apply filters
        if (filters.trangThai) {
            filtered = filtered.filter(item => item['CHỐT THÀNH KH'] === filters.trangThai);
        }
        if (filters.nguon) {
            filtered = filtered.filter(item => item['NGUỒN'] === filters.nguon);
        }
        if (filters.danhGia) {
            filtered = filtered.filter(item => item['ĐÁNH GIÁ TIỂM NĂNG'] === filters.danhGia);
        }
        if (filters.nhuCau) {
            filtered = filtered.filter(item => item['NHU CẦU'] === filters.nhuCau);
        }
        if (filters.salesPhuTrach) {
            filtered = filtered.filter(item =>
                item['SALES PHỤ TRÁCH']?.toLowerCase().includes(filters.salesPhuTrach.toLowerCase())
            );
        }
        if (filters.tuNgay) {
            filtered = filtered.filter(item =>
                new Date(item['NGÀY GHI NHẬN']) >= new Date(filters.tuNgay)
            );
        }
        if (filters.denNgay) {
            filtered = filtered.filter(item =>
                new Date(item['NGÀY GHI NHẬN']) <= new Date(filters.denNgay)
            );
        }

        setFilteredList(filtered);
    };

    const debouncedSearch = useCallback(debounce((value) => {
        searchKHTN(value);
    }, 300), [khtnList, filters]);

    // Clear filters
    const clearFilters = () => {
        setFilters({
            trangThai: '',
            nguon: '',
            danhGia: '',
            nhuCau: '',
            salesPhuTrach: '',
            tuNgay: '',
            denNgay: ''
        });
    };

    // Reset form
    const resetForm = () => {
        setCurrentItem({
            'ID_KH': '',
            'NGÀY GHI NHẬN': formatDate(new Date()),
            'TÊN CÔNG TY': '',
            'TÊN VIẾT TẮT': '',
            'HÌNH ẢNH': '',
            'EMAIL CÔNG TY': '',
            'MST': '',
            'NGÀY THÀNH LẬP CTY': '',
            'ĐỊA CHỈ CTY': '',
            'NGƯỜI ĐẠI DIỆN': '',
            'CHỨC VỤ': '',
            'SDT NGƯỜI ĐẠI DIỆN': '',
            'EMAIL NGƯỜI ĐẠI DIỆN': '',
            'SINH NHẬT NGƯỜI ĐẠI DIỆN': '',
            'NGUỒN': '',
            'TÊN NGƯỜI GIỚI THIỆU': '',
            'SỐ ĐT NGƯỜI GIỚI THIỆU': '',
            'SALES PHỤ TRÁCH': '',
            'CHỐT THÀNH KH': 'Tiềm năng',
            'NGÀY CHỐT THÀNH KH': '',
            'NHU CẦU': '',
            'GHI CHÚ NHU CẦU': '',
            'ĐÁNH GIÁ TIỂM NĂNG': '',
            'NHÂN VIÊN CHĂM SÓC': '',
            'SỐ CHỨNG TỪ': '',
            'SỐ TIỀN': '',
            'LỊCH SỬ': '',
            'LAT': '',
            'LONG': ''
        });
        setSelectedImage(null);
    };

    // View detail
    const viewDetail = (idKH, activeTab = 'company') => {
        const khtn = khtnList.find(k => k['ID_KH'] === idKH);
        if (!khtn) {
            toast.error('Không tìm thấy thông tin khách hàng tiềm năng');
            return;
        }
        setDetailItem(khtn);
        setDetailActiveTab(activeTab);
        setShowDetailModal(true);
    };

    // Filter by status from statistics cards
    const filterByStatus = (status) => {
        if (status === 'all') {
            setFilters(prev => ({ ...prev, trangThai: '' }));
        } else {
            setFilters(prev => ({ ...prev, trangThai: status }));
        }
        setShowFilterPanel(false);
        setCurrentPage(1);
    };

    // Quản lý người liên hệ
    const handleManageContacts = (item) => {
        setSelectedCustomer({
            id: item['ID_KH'],
            name: item['TÊN CÔNG TY']
        });
        setShowContactManagement(true);
    };

    const handleOpenPlanCareModal = (item) => {
        setPlanCareCustomer(item);
        setShowPlanCareModal(true);
    };

    const handleClosePlanCareModal = () => {
        setShowPlanCareModal(false);
        setPlanCareCustomer(null);
    };

    const handleOpenQuickHopDongModal = (item) => {
        setQuickHopDongKhachHang(item);
        setShowQuickHopDongModal(true);
    };

    const handleCloseQuickHopDongModal = () => {
        setShowQuickHopDongModal(false);
        setQuickHopDongKhachHang(null);
    };

    const handleQuickHopDongSuccess = () => {
        loadKHTNList();
    };

    const handlePlanCareSuccess = () => {
        loadKHTNList();
        loadKeHoachCSKH();
    };

    // Edit KHTN
    const editKHTN = (idKH) => {
        const khtn = khtnList.find(k => k['ID_KH'] === idKH);
        if (!khtn) {
            toast.error('Không tìm thấy thông tin khách hàng tiềm năng');
            return;
        }

        setIsEditMode(true);
        setCurrentItem({
            'ID_KH': khtn['ID_KH'] || '',
            'NGÀY GHI NHẬN': formatDate(khtn['NGÀY GHI NHẬN']),
            'TÊN CÔNG TY': khtn['TÊN CÔNG TY'] || '',
            'TÊN VIẾT TẮT': khtn['TÊN VIẾT TẮT'] || '',
            'HÌNH ẢNH': khtn['HÌNH ẢNH'] || '',
            'EMAIL CÔNG TY': khtn['EMAIL CÔNG TY'] || '',
            'MST': khtn['MST'] || '',
            'NGÀY THÀNH LẬP CTY': formatDate(khtn['NGÀY THÀNH LẬP CTY']),
            'ĐỊA CHỈ CTY': khtn['ĐỊA CHỈ CTY'] || '',
            'NGƯỜI ĐẠI DIỆN': khtn['NGƯỜI ĐẠI DIỆN'] || '',
            'CHỨC VỤ': khtn['CHỨC VỤ'] || '',
            'SDT NGƯỜI ĐẠI DIỆN': khtn['SDT NGƯỜI ĐẠI DIỆN'] || '',
            'EMAIL NGƯỜI ĐẠI DIỆN': khtn['EMAIL NGƯỜI ĐẠI DIỆN'] || '',
            'SINH NHẬT NGƯỜI ĐẠI DIỆN': formatDate(khtn['SINH NHẬT NGƯỜI ĐẠI DIỆN']),
            'NGUỒN': khtn['NGUỒN'] || '',
            'TÊN NGƯỜI GIỚI THIỆU': khtn['TÊN NGƯỜI GIỚI THIỆU'] || '',
            'SỐ ĐT NGƯỜI GIỚI THIỆU': khtn['SỐ ĐT NGƯỜI GIỚI THIỆU'] || '',
            'SALES PHỤ TRÁCH': khtn['SALES PHỤ TRÁCH'] || '',
            'CHỐT THÀNH KH': khtn['CHỐT THÀNH KH'] || 'Tiềm năng',
            'NGÀY CHỐT THÀNH KH': formatDate(khtn['NGÀY CHỐT THÀNH KH']),
            'NHU CẦU': khtn['NHU CẦU'] || '',
            'GHI CHÚ NHU CẦU': khtn['GHI CHÚ NHU CẦU'] || '',
            'ĐÁNH GIÁ TIỂM NĂNG': khtn['ĐÁNH GIÁ TIỂM NĂNG'] || '',
            'NHÂN VIÊN CHĂM SÓC': khtn['NHÂN VIÊN CHĂM SÓC'] || '',
            'SỐ CHỨNG TỪ': khtn['SỐ CHỨNG TỪ'] || '',
            'SỐ TIỀN': khtn['SỐ TIỀN'] || '',
            'LỊCH SỬ': khtn['LỊCH SỬ'] || '',
            'LAT': khtn['LAT'] || '',
            'LONG': khtn['LONG'] || ''
        });
        setSelectedImage(khtn['HÌNH ẢNH'] || null);
        setShowModal(true);
    };

    // Delete KHTN
    const deleteKHTN = async () => {
        if (!itemToDelete) return;

        if (itemToDelete['CHỐT THÀNH KH'] === 'Khách hàng') {
            toast.error('Không thể xóa khách hàng đã thành khách hàng!');
            setShowDeleteConfirmation(false);
            setItemToDelete(null);
            return;
        }

        try {
            setLoading(true);
            await authUtils.apiRequest('KHTN', 'Delete', {
                Properties: {
                    Locale: "vi-VN",
                    Timezone: "Asia/Ho_Chi_Minh"
                },
                Rows: [{ 'ID_KH': itemToDelete['ID_KH'] }]
            });

            setLoading(false);
            setShowDeleteConfirmation(false);
            setItemToDelete(null);
            toast.success('Khách hàng tiềm năng đã được xóa thành công');
            await loadKHTNList(true);
        } catch (error) {
            console.error('Lỗi khi xóa KHTN:', error);
            setLoading(false);
            toast.error('Không thể xóa khách hàng tiềm năng');
        }
    };

    // Save KHTN
    const saveKHTN = async (e) => {
        if (e) e.preventDefault();
        if (isSubmitting) return;

        const tenCongTy = currentItem['TÊN CÔNG TY'].trim();
        const nguoiDaiDien = currentItem['NGƯỜI ĐẠI DIỆN'].trim();
        const sdtNguoiDaiDien = currentItem['SDT NGƯỜI ĐẠI DIỆN'].trim();
        const tenVietTat = currentItem['TÊN VIẾT TẮT'].trim();

        if (!tenCongTy || !nguoiDaiDien || !sdtNguoiDaiDien) {
            toast.error('Vui lòng điền đầy đủ tên công ty, người đại diện và số điện thoại');
            return;
        }

        if (!tenVietTat) {
            toast.error('Vui lòng điền tên viết tắt để tạo mã khách hàng');
            return;
        }

        // Kiểm tra trùng TÊN VIẾT TẮT
        const duplicateTenVietTat = khtnList.find(item => {
            // Nếu đang edit, bỏ qua bản ghi hiện tại
            if (isEditMode && item['ID_KH'] === currentItem['ID_KH']) {
                return false;
            }
            return item['TÊN VIẾT TẮT'] && item['TÊN VIẾT TẮT'].trim().toUpperCase() === tenVietTat.toUpperCase();
        });

        if (duplicateTenVietTat) {
            toast.error(`Tên viết tắt "${tenVietTat}" đã tồn tại cho khách hàng "${duplicateTenVietTat['TÊN CÔNG TY']}". Vui lòng chọn tên viết tắt khác.`);
            return;
        }

        try {
            setIsSubmitting(true);
            setLoading(true);

            let historyAction = '';
            if (!isEditMode) {
                currentItem['ID_KH'] = generateIdKH(tenVietTat);
                historyAction = `Tạo mới khách hàng tiềm năng`;
            } else {
                historyAction = `Cập nhật thông tin khách hàng`;
            }

            currentItem['LỊCH SỬ'] = addToHistory(historyAction);

            if (isEditMode) {
                await authUtils.apiRequest('KHTN', 'Edit', {
                    Properties: {
                        Locale: "vi-VN",
                        Timezone: "Asia/Ho_Chi_Minh"
                    },
                    Rows: [currentItem]
                });
                toast.success('Cập nhật thành công!');
            } else {
                await authUtils.apiRequest('KHTN', 'Add', {
                    Properties: {
                        Locale: "vi-VN",
                        Timezone: "Asia/Ho_Chi_Minh"
                    },
                    Rows: [currentItem]
                });
                toast.success('Thêm mới thành công!');
            }

            await loadKHTNList(true);
            setIsSubmitting(false);
            setLoading(false);
            setShowModal(false);

            if (!isEditMode) {
                resetForm();
            }
        } catch (error) {
            console.error('Lỗi khi lưu KHTN:', error);
            setIsSubmitting(false);
            setLoading(false);
            toast.error('Có lỗi xảy ra khi lưu thông tin');
        }
    };

    // Fetch company info
    const fetchCompanyInfo = async (taxCode) => {
        if (!taxCode || taxCode.trim() === '') {
            toast.warning('Vui lòng nhập mã số thuế trước khi tra cứu');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`https://api.vietqr.io/v2/business/${taxCode}`);
            const data = await response.json();

            if (data && data.code === '00' && data.data) {
                const companyData = data.data;
                setCurrentItem(prev => ({
                    ...prev,
                    'TÊN CÔNG TY': companyData.name || prev['TÊN CÔNG TY'],
                    'TÊN VIẾT TẮT': companyData.shortName || prev['TÊN VIẾT TẮT'],
                    'ĐỊA CHỈ CTY': companyData.address || prev['ĐỊA CHỈ CTY']
                }));
                setLoading(false);
                toast.success('Đã cập nhật thông tin công ty từ mã số thuế');
            } else {
                throw new Error('Không tìm thấy thông tin doanh nghiệp');
            }
        } catch (error) {
            console.error('Lỗi khi tra cứu MST:', error);
            setLoading(false);
            toast.error('Không thể tìm thấy thông tin doanh nghiệp với mã số thuế này');
        }
    };

    // Get coordinates from address
    const getCoordinatesFromAddress = async () => {
        const address = currentItem['ĐỊA CHỈ CTY'];

        if (!address || address.trim() === '') {
            toast.warning('Vui lòng nhập địa chỉ trước khi lấy tọa độ');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`
            );
            const data = await response.json();

            if (data && data.length > 0) {
                const { lat, lon } = data[0];
                setCurrentItem(prev => ({
                    ...prev,
                    'LAT': lat,
                    'LONG': lon
                }));
                setLoading(false);
                toast.success('Đã lấy tọa độ thành công!');
            } else {
                throw new Error('Không tìm thấy tọa độ');
            }
        } catch (error) {
            console.error('Lỗi khi lấy tọa độ:', error);
            setLoading(false);
            toast.error('Không thể lấy tọa độ từ địa chỉ này');
        }
    };

    // ==================== IMAGE UPLOAD FUNCTIONS ====================

    // Handle image upload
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
                handleInputChange('HÌNH ẢNH', result.url);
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

    // Drag and drop handlers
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

            handleImageUpload(file);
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

            handleImageUpload(file);
        }
    };

    // Excel functions
    const handleExcelFileChange = async (e) => {
        if (e.target.files.length === 0) return;

        const file = e.target.files[0];
        setLoading(true);

        try {
            const data = await readExcelFile(file);
            if (!data || data.length <= 1) {
                throw new Error('File không chứa dữ liệu hợp lệ');
            }

            const headers = data[0];
            const requiredColumns = ['TÊN CÔNG TY', 'TÊN VIẾT TẮT', 'NGƯỜI ĐẠI DIỆN', 'SDT NGƯỜI ĐẠI DIỆN'];
            let missingColumns = requiredColumns.filter(col => !headers.includes(col));

            if (missingColumns.length > 0) {
                throw new Error(`File thiếu các cột bắt buộc: ${missingColumns.join(', ')}`);
            }

            setExcelData({
                headers: headers,
                rows: data.slice(1)
            });
            setLoading(false);
        } catch (error) {
            console.error('Error reading Excel file:', error);
            setLoading(false);
            toast.error(error.message || 'Không thể đọc file Excel');
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const readExcelFile = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = function (e) {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = function (error) {
                reject(error);
            };
            reader.readAsArrayBuffer(file);
        });
    };

    const importExcelData = async () => {
        if (!excelData || !excelData.rows || excelData.rows.length === 0) {
            toast.error('Không có dữ liệu để nhập');
            return;
        }

        try {
            setLoading(true);
            const headers = excelData.headers;
            const rows = excelData.rows;

            const khtnItems = rows.map(row => {
                const khtn = {};
                headers.forEach((header, index) => {
                    if (index < row.length) {
                        khtn[header] = row[index] || '';
                    }
                });

                const tenVietTat = khtn['TÊN VIẾT TẮT'] || 'Khách hàng';
                khtn['ID_KH'] = generateIdKH(tenVietTat);
                khtn['LỊCH SỬ'] = addToHistory('Nhập từ Excel');

                return khtn;
            });

            const validItems = khtnItems.filter(item =>
                item['TÊN CÔNG TY'] &&
                item['TÊN VIẾT TẮT'] &&
                item['NGƯỜI ĐẠI DIỆN'] &&
                item['SDT NGƯỜI ĐẠI DIỆN']
            );

            if (validItems.length === 0) {
                throw new Error('Không có dữ liệu khách hàng tiềm năng hợp lệ để nhập');
            }

            await authUtils.apiRequest('KHTN', 'Add', {
                Properties: {
                    Locale: "vi-VN",
                    Timezone: "Asia/Ho_Chi_Minh"
                },
                Rows: validItems
            });

            setShowExcelModal(false);
            setExcelData(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            await loadKHTNList(true);
            setLoading(false);
            toast.success(`Đã nhập ${validItems.length} khách hàng tiềm năng từ file Excel`);
        } catch (error) {
            console.error('Lỗi khi nhập dữ liệu:', error);
            setLoading(false);
            toast.error(error.message || 'Không thể nhập dữ liệu khách hàng tiềm năng');
        }
    };

    const exportToExcel = () => {
        if (khtnList.length === 0) {
            toast.warning('Không có dữ liệu khách hàng tiềm năng để xuất');
            return;
        }

        setLoading(true);
        setTimeout(() => {
            try {
                const exportData = [
                    Object.keys(currentItem)
                ];

                khtnList.forEach(khtn => {
                    exportData.push(Object.keys(currentItem).map(key => khtn[key] || ''));
                });

                const ws = XLSX.utils.aoa_to_sheet(exportData);
                const colWidths = Object.keys(currentItem).map(() => ({ wch: 20 }));
                ws['!cols'] = colWidths;

                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Danh sách KHTN");

                const now = new Date();
                const fileName = `Danh_sach_KHTN_${formatDate(now)}.xlsx`;
                XLSX.writeFile(wb, fileName);

                setLoading(false);
                toast.success(`Đã xuất ${khtnList.length} khách hàng tiềm năng ra file Excel`);
            } catch (error) {
                console.error('Lỗi khi xuất dữ liệu:', error);
                setLoading(false);
                toast.error('Không thể xuất dữ liệu ra file Excel');
            }
        }, 500);
    };

    const createExcelTemplate = () => {
        const templateData = [
            Object.keys(currentItem).filter(key => key !== 'ID_KH' && key !== 'LỊCH SỬ'),
            [formatDate(new Date()), 'Công ty TNHH ABC', 'ABC', 'contact@abc.com', '0123456789',
                '2020-01-01', 'Số 123 Đường XYZ, Quận 1, TP. HCM', 'Nguyễn Văn A', 'Giám đốc',
                '0912345678', 'nguyenvana@abc.com', '1985-05-15', '', '', '', 'Nguyễn Thị B',
                'Tiềm năng', '', 'TCC', 'Khách hàng quan tâm đến sản phẩm X, Y, Z', '⭐⭐',
                '', '', '', '', '']
        ];

        const ws = XLSX.utils.aoa_to_sheet(templateData);
        const colWidths = templateData[0].map(() => ({ wch: 20 }));
        ws['!cols'] = colWidths;

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Mẫu KHTN");
        XLSX.writeFile(wb, "Mau_Nhap_Khach_Hang_Tiem_Nang.xlsx");
        toast.success('Mẫu nhập khách hàng tiềm năng đã được tải xuống');
    };

    // ===== SORTING =====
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
                case 'TEN_CONG_TY':
                    aVal = String(a['TÊN CÔNG TY'] || '');
                    bVal = String(b['TÊN CÔNG TY'] || '');
                    break;
                case 'NGUOI_DAI_DIEN':
                    aVal = String(a['NGƯỜI ĐẠI DIỆN'] || '');
                    bVal = String(b['NGƯỜI ĐẠI DIỆN'] || '');
                    break;
                case 'SO_DIEN_THOAI':
                    aVal = String(a['SDT NGƯỜI ĐẠI DIỆN'] || '');
                    bVal = String(b['SDT NGƯỜI ĐẠI DIỆN'] || '');
                    break;
                case 'TRANG_THAI':
                    aVal = String(a['CHỐT THÀNH KH'] || 'Tiềm năng');
                    bVal = String(b['CHỐT THÀNH KH'] || 'Tiềm năng');
                    break;
                case 'DANH_GIA':
                    aVal = String(a['ĐÁNH GIÁ TIỂM NĂNG'] || '');
                    bVal = String(b['ĐÁNH GIÁ TIỂM NĂNG'] || '');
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

    // Get total pages
    const getTotalPages = () => {
        const sortedList = getSortedList();
        return Math.ceil(sortedList.length / itemsPerPage) || 1;
    };

    // Get current page items
    const getCurrentPageItems = () => {
        const sortedList = getSortedList();
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, sortedList.length);
        return sortedList.slice(startIndex, endIndex);
    };

    // Get grouped data by status
    const getGroupedData = () => {
        const sortedList = getSortedList();
        const grouped = {
            'Tiềm năng': [],
            'Khách hàng': []
        };

        sortedList.forEach(item => {
            const status = item['CHỐT THÀNH KH'] || 'Tiềm năng';
            if (grouped[status]) {
                grouped[status].push(item);
            }
        });

        return grouped;
    };

    // Toggle group collapse
    const toggleGroupCollapse = (groupName) => {
        setCollapsedGroups(prev => ({
            ...prev,
            [groupName]: !prev[groupName]
        }));
    };

    // Handle input change
    const handleInputChange = (field, value) => {
        setCurrentItem(prev => ({
            ...prev,
            [field]: value
        }));
    };

    // Modal handlers
    const handleOpenModal = (item = null) => {
        if (item) {
            editKHTN(item['ID_KH']);
        } else {
            setIsEditMode(false);
            resetForm();
            setShowModal(true);
        }
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setIsEditMode(false);
        setSelectedImage(null);
    };

    // Delete confirmation
    const handleOpenDeleteConfirmation = (item) => {
        setItemToDelete(item);
        setShowDeleteConfirmation(true);
    };

    const handleCloseDeleteConfirmation = () => {
        setShowDeleteConfirmation(false);
        setItemToDelete(null);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
            {/* Page Container */}
            <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 max-w-[1600px]">
                {/* Header */}
                <header className="bg-white dark:bg-gray-800 shadow-lg rounded-xl px-4 sm:px-5 py-3 sm:py-4 mb-3 sm:mb-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                        <div className="flex items-center space-x-3">
                            <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-2 rounded-xl shadow-lg">
                                <Building2 className="h-5 w-5" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                                    Quản lý Khách Hàng Tiềm Năng
                                </h1>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Tổng số: <span className="font-semibold text-blue-600">{filteredList.length}</span> khách hàng
                                </p>
                            </div>
                        </div>
                        <button
                            className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all duration-200 shadow-sm hover:shadow-md"
                            onClick={() => loadKHTNList(true)}
                            title="Làm mới dữ liệu"
                        >
                            <RefreshCw className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </button>
                    </div>
                </header>

                {/* Statistics Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-3 sm:mb-4">
                    <div
                        onClick={() => filterByStatus('all')}
                        className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-3 sm:p-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer hover:scale-105"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs opacity-90 mb-0.5">Tổng số khách hàng</p>
                                <p className="text-2xl font-bold">{statistics.total}</p>
                            </div>
                            <div className="bg-white/20 p-2 rounded-lg">
                                <Users className="h-6 w-6" />
                            </div>
                        </div>
                    </div>

                    <div
                        onClick={() => filterByStatus('Tiềm năng')}
                        className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white p-3 sm:p-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer hover:scale-105"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs opacity-90 mb-0.5">Khách hàng tiềm năng</p>
                                <p className="text-2xl font-bold">{statistics.khachHangTiemNang}</p>
                            </div>
                            <div className="bg-white/20 p-2 rounded-lg">
                                <Clock className="h-6 w-6" />
                            </div>
                        </div>
                    </div>

                    <div
                        onClick={() => filterByStatus('Khách hàng')}
                        className="bg-gradient-to-br from-green-500 to-green-600 text-white p-3 sm:p-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer hover:scale-105"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs opacity-90 mb-0.5">Đã thành khách hàng</p>
                                <p className="text-2xl font-bold">{statistics.daThanhKhachHang}</p>
                            </div>
                            <div className="bg-white/20 p-2 rounded-lg">
                                <UserCheck className="h-6 w-6" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-3 sm:p-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs opacity-90 mb-0.5">Tổng giá trị</p>
                                <p className="text-lg font-bold">{formatCurrency(statistics.tongTien)}</p>
                            </div>
                            <div className="bg-white/20 p-2 rounded-lg">
                                <TrendingUp className="h-6 w-6" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <main>
                    {/* Search Bar, Filter and Add Button */}
                    <div className="mb-3 sm:mb-4 flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm khách hàng tiềm năng..."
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
                                onClick={() => setGroupByStatus(!groupByStatus)}
                            >
                                <Grid3x3 className="h-4 w-4 mr-1.5" />
                                {groupByStatus ? 'Bỏ nhóm' : 'Nhóm'}
                            </button>
                            <button
                                className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center justify-center transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium"
                                onClick={() => setShowExcelModal(true)}
                            >
                                <Upload className="h-4 w-4 mr-1.5" />
                                Nhập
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
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                                <div>
                                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                        Trạng thái
                                    </label>
                                    <select
                                        value={filters.trangThai}
                                        onChange={(e) => setFilters({ ...filters, trangThai: e.target.value })}
                                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="">Tất cả</option>
                                        {trangThaiOptions.map(opt => (
                                            <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                        Nguồn
                                    </label>
                                    <select
                                        value={filters.nguon}
                                        onChange={(e) => setFilters({ ...filters, nguon: e.target.value })}
                                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="">Tất cả</option>
                                        {nguonKHList.map(nguon => (
                                            <option key={nguon['ID_NGUON']} value={nguon['NGUỒN']}>{nguon['NGUỒN']}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                        Đánh giá
                                    </label>
                                    <select
                                        value={filters.danhGia}
                                        onChange={(e) => setFilters({ ...filters, danhGia: e.target.value })}
                                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="">Tất cả</option>
                                        {danhGiaOptions.map(opt => (
                                            <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                        Nhu cầu
                                    </label>
                                    <select
                                        value={filters.nhuCau}
                                        onChange={(e) => setFilters({ ...filters, nhuCau: e.target.value })}
                                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="">Tất cả</option>
                                        {nhuCauOptions.map(opt => (
                                            <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                        Sales phụ trách
                                    </label>
                                    <input
                                        type="text"
                                        list="sales-phu-trach-options"
                                        value={filters.salesPhuTrach}
                                        onChange={(e) => setFilters({ ...filters, salesPhuTrach: e.target.value })}
                                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
                                        placeholder="Chọn sales phụ trách"
                                    />
                                    <datalist id="sales-phu-trach-options">
                                        {nhanVienOptions.map((name, idx) => (
                                            <option key={`sales-filter-${idx}`} value={name} />
                                        ))}
                                    </datalist>
                                </div>

                                <div>
                                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                        Từ ngày
                                    </label>
                                    <input
                                        type="date"
                                        value={filters.tuNgay}
                                        onChange={(e) => setFilters({ ...filters, tuNgay: e.target.value })}
                                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                        Đến ngày
                                    </label>
                                    <input
                                        type="date"
                                        value={filters.denNgay}
                                        onChange={(e) => setFilters({ ...filters, denNgay: e.target.value })}
                                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500"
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

                    {/* Danh sách khách hàng tiềm năng */}
                    <div className="bg-white dark:bg-gray-800 p-3 sm:p-4 rounded-xl shadow-md">
                        <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
                            <div className="flex items-center">
                                <div className="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 p-1.5 rounded-lg mr-2">
                                    <Filter className="h-4 w-4" />
                                </div>
                                <h2 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
                                    Danh Sách Khách Hàng Tiềm Năng
                                </h2>
                            </div>
                            <button
                                onClick={exportToExcel}
                                className="px-2.5 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center text-xs shadow-sm"
                            >
                                <Download className="h-3.5 w-3.5 mr-1" />
                                Xuất Excel
                            </button>
                        </div>

                        {loading ? (
                            <div className="animate-pulse space-y-2">
                                <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-t-lg"></div>
                                {[...Array(5)].map((_, i) => (
                                    <div key={i} className="h-14 bg-gray-100 dark:bg-gray-800"></div>
                                ))}
                            </div>
                        ) : groupByStatus ? (
                            // Grouped view
                            <div className="space-y-4">
                                {Object.entries(getGroupedData()).map(([status, items]) => (
                                    <div key={status}>
                                        <div
                                            className="flex items-center justify-between bg-gray-50 dark:bg-gray-700 p-2.5 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                                            onClick={() => toggleGroupCollapse(status)}
                                        >
                                            <h3 className="text-base font-semibold text-gray-800 dark:text-white flex items-center">
                                                <span className={`px-2.5 py-1 rounded-full text-xs mr-2 ${status === 'Khách hàng'
                                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                    : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                                                    }`}>
                                                    {status}
                                                </span>
                                                <span className="text-gray-500 dark:text-gray-400 text-sm">({items.length} khách hàng)</span>
                                            </h3>
                                            {collapsedGroups[status] ? (
                                                <ChevronDown className="h-5 w-5 text-gray-500" />
                                            ) : (
                                                <ChevronUp className="h-5 w-5 text-gray-500" />
                                            )}
                                        </div>

                                        {!collapsedGroups[status] && (
                                            <div className="overflow-x-auto mt-2">
                                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600">
                                                        <tr>
                                                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Ảnh</th>
                                                            <th
                                                                className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                                                onClick={() => handleSort('TEN_CONG_TY')}
                                                            >
                                                                <div className="flex items-center gap-1">
                                                                    <span>Tên công ty</span>
                                                                    {sortColumn === 'TEN_CONG_TY' ? (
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
                                                                onClick={() => handleSort('NGUOI_DAI_DIEN')}
                                                            >
                                                                <div className="flex items-center gap-1">
                                                                    <span>Người đại diện</span>
                                                                    {sortColumn === 'NGUOI_DAI_DIEN' ? (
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
                                                                onClick={() => handleSort('SO_DIEN_THOAI')}
                                                            >
                                                                <div className="flex items-center gap-1">
                                                                    <span>Số điện thoại</span>
                                                                    {sortColumn === 'SO_DIEN_THOAI' ? (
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
                                                                onClick={() => handleSort('DANH_GIA')}
                                                            >
                                                                <div className="flex items-center gap-1">
                                                                    <span>Đánh giá</span>
                                                                    {sortColumn === 'DANH_GIA' ? (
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
                                                            <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Số lần CS</th>
                                                            <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Thao tác</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                                        {loading ? (
                                                            <tr>
                                                                <td colSpan="7" className="px-6 py-12 text-center">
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
                                                                <tr key={item['ID_KH']} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                                                        {item['HÌNH ẢNH'] ? (
                                                                            <img
                                                                                src={item['HÌNH ẢNH']}
                                                                                alt={item['TÊN CÔNG TY']}
                                                                                className="w-10 h-10 rounded-lg object-cover border border-gray-200 dark:border-gray-600"
                                                                            />
                                                                        ) : (
                                                                            <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center border border-gray-200 dark:border-gray-600">
                                                                                <ImageIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                                                                            </div>
                                                                        )}
                                                                    </td>
                                                                    <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-300">
                                                                        <div className="flex items-center">
                                                                            <Building2 className="h-3.5 w-3.5 mr-1.5 text-blue-500" />
                                                                            <span className="font-medium">{item['TÊN CÔNG TY']}</span>
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                                                        <div className="flex items-center">
                                                                            <User className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                                                                            {item['NGƯỜI ĐẠI DIỆN']}
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                                                        <div className="flex items-center">
                                                                            <Phone className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                                                                            {item['SDT NGƯỜI ĐẠI DIỆN']}
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                                                        <span className="px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300">
                                                                            {item['ĐÁNH GIÁ TIỂM NĂNG'] || 'Chưa đánh giá'}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-3 py-2.5 whitespace-nowrap text-center">
                                                                        <button
                                                                            onClick={() => viewDetail(item['ID_KH'], 'careHistory')}
                                                                            className="px-3 py-1 inline-flex items-center justify-center text-xs font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors cursor-pointer"
                                                                            title="Xem lịch sử chăm sóc"
                                                                        >
                                                                            {countCareHistory(item['ID_KH'])}
                                                                        </button>
                                                                    </td>
                                                                    <td className="px-3 py-2.5 whitespace-nowrap text-right text-sm font-medium">
                                                                        <div className="flex justify-end gap-1.5">
                                                                            <button
                                                                                onClick={() => viewDetail(item['ID_KH'])}
                                                                                className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg transition-colors"
                                                                                title="Xem chi tiết"
                                                                            >
                                                                                <Eye className="h-3.5 w-3.5" />
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleManageContacts(item)}
                                                                                className="p-1.5 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg transition-colors"
                                                                                title="Quản lý người liên hệ"
                                                                            >
                                                                                <Users className="h-3.5 w-3.5" />
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleOpenPlanCareModal(item)}
                                                                                className="p-1.5 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/30 rounded-lg transition-colors"
                                                                                title="Lên kế hoạch chăm sóc"
                                                                            >
                                                                                <Calendar className="h-3.5 w-3.5" />
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleOpenQuickHopDongModal(item)}
                                                                                className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors"
                                                                                title="Tạo hợp đồng"
                                                                            >
                                                                                <FileText className="h-3.5 w-3.5" />
                                                                            </button>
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
                                                                <td colSpan="7" className="px-6 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                                                    Không có khách hàng nào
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
                            // Normal view
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600">
                                        <tr>
                                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Ảnh</th>
                                            <th
                                                className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                                                onClick={() => handleSort('TEN_CONG_TY')}
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Tên công ty</span>
                                                    {sortColumn === 'TEN_CONG_TY' ? (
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
                                                onClick={() => handleSort('NGUOI_DAI_DIEN')}
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Người đại diện</span>
                                                    {sortColumn === 'NGUOI_DAI_DIEN' ? (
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
                                                onClick={() => handleSort('SO_DIEN_THOAI')}
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Số điện thoại</span>
                                                    {sortColumn === 'SO_DIEN_THOAI' ? (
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
                                                onClick={() => handleSort('TRANG_THAI')}
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Trạng thái</span>
                                                    {sortColumn === 'TRANG_THAI' ? (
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
                                                onClick={() => handleSort('DANH_GIA')}
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span>Đánh giá</span>
                                                    {sortColumn === 'DANH_GIA' ? (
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
                                            <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Số lần CS</th>
                                            <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                        {loading ? (
                                            <tr>
                                                <td colSpan="8" className="px-6 py-12 text-center">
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
                                                <tr key={item['ID_KH']} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                                        {item['HÌNH ẢNH'] ? (
                                                            <img
                                                                src={item['HÌNH ẢNH']}
                                                                alt={item['TÊN CÔNG TY']}
                                                                className="w-10 h-10 rounded-lg object-cover border border-gray-200 dark:border-gray-600"
                                                            />
                                                        ) : (
                                                            <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center border border-gray-200 dark:border-gray-600">
                                                                <ImageIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-300">
                                                        <div className="flex items-center">
                                                            <Building2 className="h-3.5 w-3.5 mr-1.5 text-blue-500" />
                                                            <span className="font-medium">{item['TÊN CÔNG TY']}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                                        <div className="flex items-center">
                                                            <User className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                                                            {item['NGƯỜI ĐẠI DIỆN']}
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                                        <div className="flex items-center">
                                                            <Phone className="h-3.5 w-3.5 mr-1.5 text-green-500" />
                                                            {item['SDT NGƯỜI ĐẠI DIỆN']}
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                                        <span className={`px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full ${item['CHỐT THÀNH KH'] === 'Khách hàng'
                                                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                                            }`}>
                                                            {item['CHỐT THÀNH KH'] || 'Tiềm năng'}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                                        <span className="px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300">
                                                            {item['ĐÁNH GIÁ TIỂM NĂNG'] || 'Chưa đánh giá'}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-2.5 whitespace-nowrap text-center">
                                                        <button
                                                            onClick={() => viewDetail(item['ID_KH'], 'careHistory')}
                                                            className="px-3 py-1 inline-flex items-center justify-center text-xs font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors cursor-pointer"
                                                            title="Xem lịch sử chăm sóc"
                                                        >
                                                            {countCareHistory(item['ID_KH'])}
                                                        </button>
                                                    </td>
                                                    <td className="px-3 py-2.5 whitespace-nowrap text-right text-sm font-medium">
                                                        <div className="flex justify-end gap-1.5">
                                                            <button
                                                                onClick={() => viewDetail(item['ID_KH'])}
                                                                className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg transition-colors"
                                                                title="Xem chi tiết"
                                                            >
                                                                <Eye className="h-3.5 w-3.5" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleManageContacts(item)}
                                                                className="p-1.5 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg transition-colors"
                                                                title="Quản lý người liên hệ"
                                                            >
                                                                <Users className="h-3.5 w-3.5" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleOpenPlanCareModal(item)}
                                                                className="p-1.5 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/30 rounded-lg transition-colors"
                                                                title="Lên kế hoạch chăm sóc"
                                                            >
                                                                <Calendar className="h-3.5 w-3.5" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleOpenQuickHopDongModal(item)}
                                                                className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors"
                                                                title="Tạo hợp đồng"
                                                            >
                                                                <FileText className="h-3.5 w-3.5" />
                                                            </button>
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
                                                <td colSpan="8" className="px-6 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                                    <div className="flex flex-col items-center">
                                                        <Building2 className="h-10 w-10 text-gray-300 dark:text-gray-600 mb-2" />
                                                        <p className="font-medium">Không có dữ liệu khách hàng tiềm năng</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Pagination */}
                        {filteredList.length > 0 && !loading && !groupByStatus && (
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
                                    <span className="text-xs text-gray-700 dark:text-gray-300 ml-2">mục</span>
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
                </main>
            </div>

            {/* Modal Excel Import */}
            {showExcelModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
                            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
                                <Upload className="h-5 w-5 mr-2 text-blue-600" />
                                Nhập dữ liệu từ Excel
                            </h2>
                            <button
                                onClick={() => {
                                    setShowExcelModal(false);
                                    setExcelData(null);
                                    if (fileInputRef.current) fileInputRef.current.value = '';
                                }}
                                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4">
                            {!excelData ? (
                                <div className="space-y-4">
                                    <button
                                        onClick={createExcelTemplate}
                                        className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition flex items-center justify-center text-sm"
                                    >
                                        <FileText className="h-4 w-4 mr-2" />
                                        Tải file mẫu
                                    </button>

                                    <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-8 text-center">
                                        <Upload className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                                        <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                                            Chọn file Excel để nhập dữ liệu khách hàng tiềm năng
                                        </p>
                                        <input
                                            type="file"
                                            className="hidden"
                                            ref={fileInputRef}
                                            accept=".xlsx, .xls, .csv"
                                            onChange={handleExcelFileChange}
                                        />
                                        <button
                                            onClick={() => fileInputRef.current?.click()}
                                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition flex items-center mx-auto text-sm"
                                        >
                                            <Upload className="h-4 w-4 mr-2" />
                                            Chọn file Excel
                                        </button>
                                    </div>

                                    <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                                        <h3 className="text-sm font-semibold text-blue-800 dark:text-blue-200 mb-2">
                                            Lưu ý:
                                        </h3>
                                        <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1 list-disc list-inside">
                                            <li>File phải có các cột bắt buộc: TÊN CÔNG TY, TÊN VIẾT TẮT, NGƯỜI ĐẠI DIỆN, SDT NGƯỜI ĐẠI DIỆN</li>
                                            <li>Dữ liệu bắt đầu từ dòng thứ 2 (dòng 1 là tiêu đề)</li>
                                            <li>Định dạng file: .xlsx, .xls, .csv</li>
                                        </ul>
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                                        Tổng số: <span className="font-semibold text-blue-600">{excelData.rows.length}</span> dòng dữ liệu
                                    </p>
                                    <div className="overflow-x-auto border rounded-lg dark:border-gray-700">
                                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                            <thead className="bg-gray-50 dark:bg-gray-700">
                                                <tr>
                                                    {excelData.headers.map((header, index) => (
                                                        <th key={index} className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                                                            {header}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                                {excelData.rows.slice(0, 10).map((row, rowIndex) => (
                                                    <tr key={rowIndex} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                                        {excelData.headers.map((_, colIndex) => (
                                                            <td key={colIndex} className="px-3 py-2 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                                                {row[colIndex] || ''}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    {excelData.rows.length > 10 && (
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
                                            ... và {excelData.rows.length - 10} dòng khác
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {excelData && (
                            <div className="border-t border-gray-200 dark:border-gray-700 p-4">
                                <div className="flex justify-end gap-2">
                                    <button
                                        onClick={() => {
                                            setExcelData(null);
                                            if (fileInputRef.current) fileInputRef.current.value = '';
                                        }}
                                        className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition text-sm font-medium"
                                    >
                                        Chọn lại file
                                    </button>
                                    <button
                                        onClick={importExcelData}
                                        className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition text-sm font-medium shadow-md"
                                    >
                                        Nhập dữ liệu
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Modal Detail - Component riêng */}
            {showDetailModal && detailItem && (
                <KHTNDetailModal
                    item={detailItem}
                    onClose={() => setShowDetailModal(false)}
                    onEdit={(item) => {
                        setShowDetailModal(false);
                        handleOpenModal(item);
                    }}
                    formatDate={formatDisplayDate}
                    formatCurrency={formatCurrency}
                    initialActiveTab={detailActiveTab}
                    keHoachCSKHList={keHoachCSKHList}
                />
            )}

            {/* Modal lên kế hoạch chăm sóc */}
            {showPlanCareModal && (
                <PlanCareModal
                    customer={planCareCustomer}
                    onClose={handleClosePlanCareModal}
                    onSuccess={handlePlanCareSuccess}
                />
            )}

            {/* Modal tạo hợp đồng nhanh */}
            {showQuickHopDongModal && quickHopDongKhachHang && (
                <CreateQuickHopDongModal
                    khachHang={quickHopDongKhachHang}
                    onClose={handleCloseQuickHopDongModal}
                    onSuccess={handleQuickHopDongSuccess}
                />
            )}

            {/* Modal thêm/sửa khách hàng */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-5xl flex flex-col max-h-[95vh]">
                        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
                            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
                                <Building2 className="h-5 w-5 mr-2 text-blue-600" />
                                {isEditMode ? 'Cập nhật khách hàng tiềm năng' : 'Thêm khách hàng tiềm năng mới'}
                            </h2>
                            <button
                                onClick={handleCloseModal}
                                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            <form onSubmit={(e) => { e.preventDefault(); saveKHTN(); }}>
                                {/* Phần 1: Thông tin công ty */}
                                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                        <Building2 className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" />
                                        Thông tin công ty
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                ID Khách hàng
                                            </label>
                                            <input
                                                type="text"
                                                value={isEditMode ? currentItem['ID_KH'] : (currentItem['TÊN VIẾT TẮT'] ? generateIdKH(currentItem['TÊN VIẾT TẮT']) : 'Tự động tạo')}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
                                                readOnly
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Ngày ghi nhận <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <Calendar className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                                <input
                                                    type="date"
                                                    value={currentItem['NGÀY GHI NHẬN']}
                                                    onChange={(e) => handleInputChange('NGÀY GHI NHẬN', e.target.value)}
                                                    className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Tên công ty <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={currentItem['TÊN CÔNG TY']}
                                                onChange={(e) => handleInputChange('TÊN CÔNG TY', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Nhập tên công ty"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Tên viết tắt <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={currentItem['TÊN VIẾT TẮT']}
                                                onChange={(e) => handleInputChange('TÊN VIẾT TẮT', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Nhập tên viết tắt"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Email công ty
                                            </label>
                                            <div className="relative">
                                                <Mail className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                                <input
                                                    type="email"
                                                    value={currentItem['EMAIL CÔNG TY']}
                                                    onChange={(e) => handleInputChange('EMAIL CÔNG TY', e.target.value)}
                                                    className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                    placeholder="Nhập email công ty"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Mã số thuế
                                            </label>
                                            <div className="flex gap-1.5">
                                                <input
                                                    type="text"
                                                    value={currentItem['MST']}
                                                    onChange={(e) => handleInputChange('MST', e.target.value)}
                                                    className="flex-1 text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                    placeholder="Nhập mã số thuế"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => fetchCompanyInfo(currentItem['MST'])}
                                                    className="px-2 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center shadow-sm"
                                                    title="Tra cứu thông tin công ty"
                                                >
                                                    <Search className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Ngày thành lập
                                            </label>
                                            <div className="relative">
                                                <Calendar className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                                <input
                                                    type="date"
                                                    value={currentItem['NGÀY THÀNH LẬP CTY']}
                                                    onChange={(e) => handleInputChange('NGÀY THÀNH LẬP CTY', e.target.value)}
                                                    className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                />
                                            </div>
                                        </div>

                                        <div className="sm:col-span-2 lg:col-span-3">
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Địa chỉ công ty
                                            </label>
                                            <div className="flex gap-1.5">
                                                <div className="relative flex-1">
                                                    <MapPin className="absolute left-2 top-2 h-3.5 w-3.5 text-gray-400" />
                                                    <textarea
                                                        value={currentItem['ĐỊA CHỈ CTY']}
                                                        onChange={(e) => handleInputChange('ĐỊA CHỈ CTY', e.target.value)}
                                                        className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg resize-none bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                        rows="2"
                                                        placeholder="Nhập địa chỉ công ty"
                                                    ></textarea>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={getCoordinatesFromAddress}
                                                    className="px-2 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center shadow-sm self-start"
                                                    title="Lấy tọa độ từ địa chỉ"
                                                >
                                                    <MapPin className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Phần hình ảnh */}
                                <div className="bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                        <ImageIcon className="h-4 w-4 mr-2 text-cyan-600 dark:text-cyan-400" />
                                        Hình ảnh
                                    </h3>
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                        {/* Upload Zone */}
                                        <div>
                                            <div
                                                ref={dropZoneRef}
                                                onDragEnter={handleDragEnter}
                                                onDragOver={handleDragOver}
                                                onDragLeave={handleDragLeave}
                                                onDrop={handleDrop}
                                                className={`border-2 border-dashed rounded-lg p-4 text-center transition-all ${isDragging
                                                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                                                    : 'border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500'
                                                    }`}
                                            >
                                                <input
                                                    ref={imageInputRef}
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleImageChange}
                                                    className="hidden"
                                                />
                                                <div className="flex flex-col items-center">
                                                    <ImageIcon className="h-10 w-10 text-gray-400 dark:text-gray-500 mb-2" />
                                                    <p className="text-xs text-gray-600 dark:text-gray-300 mb-2">
                                                        Kéo thả ảnh vào đây hoặc
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={() => imageInputRef.current?.click()}
                                                        className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-xs flex items-center"
                                                    >
                                                        <Upload className="h-3.5 w-3.5 mr-1.5" />
                                                        Chọn ảnh
                                                    </button>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                                        PNG, JPG, GIF (tối đa 5MB)
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Preview */}
                                        <div>
                                            {selectedImage || currentItem['HÌNH ẢNH'] ? (
                                                <div className="relative border-2 border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
                                                    <img
                                                        src={selectedImage || currentItem['HÌNH ẢNH']}
                                                        alt="Preview"
                                                        className="w-full h-48 object-contain bg-gray-50 dark:bg-gray-800"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedImage(null);
                                                            handleInputChange('HÌNH ẢNH', '');
                                                        }}
                                                        className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-lg"
                                                        title="Xóa ảnh"
                                                    >
                                                        <X className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg h-48 flex items-center justify-center">
                                                    <div className="text-center">
                                                        <ImageIcon className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">Chưa có ảnh</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Phần 2: Thông tin người đại diện */}
                                <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                        <User className="h-4 w-4 mr-2 text-green-600 dark:text-green-400" />
                                        Thông tin người đại diện
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Người đại diện <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <User className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                                <input
                                                    type="text"
                                                    value={currentItem['NGƯỜI ĐẠI DIỆN']}
                                                    onChange={(e) => handleInputChange('NGƯỜI ĐẠI DIỆN', e.target.value)}
                                                    className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                    placeholder="Nhập tên người đại diện"
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Chức vụ
                                            </label>
                                            <input
                                                type="text"
                                                value={currentItem['CHỨC VỤ']}
                                                onChange={(e) => handleInputChange('CHỨC VỤ', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Nhập chức vụ"
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                SĐT người đại diện <span className="text-red-500">*</span>
                                            </label>
                                            <div className="relative">
                                                <Phone className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                                <input
                                                    type="tel"
                                                    value={currentItem['SDT NGƯỜI ĐẠI DIỆN']}
                                                    onChange={(e) => handleInputChange('SDT NGƯỜI ĐẠI DIỆN', e.target.value)}
                                                    className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                    placeholder="Nhập số điện thoại"
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Email người đại diện
                                            </label>
                                            <div className="relative">
                                                <Mail className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                                <input
                                                    type="email"
                                                    value={currentItem['EMAIL NGƯỜI ĐẠI DIỆN']}
                                                    onChange={(e) => handleInputChange('EMAIL NGƯỜI ĐẠI DIỆN', e.target.value)}
                                                    className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                    placeholder="Nhập email người đại diện"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Sinh nhật người đại diện
                                            </label>
                                            <div className="relative">
                                                <Calendar className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                                <input
                                                    type="date"
                                                    value={currentItem['SINH NHẬT NGƯỜI ĐẠI DIỆN']}
                                                    onChange={(e) => handleInputChange('SINH NHẬT NGƯỜI ĐẠI DIỆN', e.target.value)}
                                                    className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Phần 3: Thông tin tiếp cận */}
                                <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                        <Users className="h-4 w-4 mr-2 text-purple-600 dark:text-purple-400" />
                                        Thông tin tiếp cận
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Nguồn
                                            </label>
                                            <div className="relative" ref={nguonDropdownRef}>
                                                <div
                                                    className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white flex justify-between items-center cursor-pointer hover:border-blue-500 transition-colors"
                                                    onClick={() => setShowNguonDropdown(!showNguonDropdown)}
                                                >
                                                    <span className={currentItem['NGUỒN'] ? '' : 'text-gray-500 dark:text-gray-400'}>
                                                        {currentItem['NGUỒN'] || 'Chọn nguồn'}
                                                    </span>
                                                    <ChevronDown className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
                                                </div>
                                                {showNguonDropdown && (
                                                    <div className="absolute z-20 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                                        {nguonKHList.map((nguon) => (
                                                            <div
                                                                key={nguon['ID_NGUON']}
                                                                className="px-2 py-1.5 hover:bg-blue-50 dark:hover:bg-gray-600 cursor-pointer text-gray-800 dark:text-white text-sm transition-colors"
                                                                onClick={() => {
                                                                    handleInputChange('NGUỒN', nguon['NGUỒN']);
                                                                    setShowNguonDropdown(false);
                                                                }}
                                                            >
                                                                {nguon['NGUỒN']}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Tên người giới thiệu
                                            </label>
                                            <input
                                                type="text"
                                                value={currentItem['TÊN NGƯỜI GIỚI THIỆU']}
                                                onChange={(e) => handleInputChange('TÊN NGƯỜI GIỚI THIỆU', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Nhập tên người giới thiệu"
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                SĐT người giới thiệu
                                            </label>
                                            <div className="relative">
                                                <Phone className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                                <input
                                                    type="tel"
                                                    value={currentItem['SỐ ĐT NGƯỜI GIỚI THIỆU']}
                                                    onChange={(e) => handleInputChange('SỐ ĐT NGƯỜI GIỚI THIỆU', e.target.value)}
                                                    className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                    placeholder="Nhập số điện thoại người giới thiệu"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Sales phụ trách
                                            </label>
                                            <input
                                                type="text"
                                                list="sales-phu-trach-form-options"
                                                value={currentItem['SALES PHỤ TRÁCH']}
                                                onChange={(e) => handleInputChange('SALES PHỤ TRÁCH', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Chọn sales phụ trách"
                                            />
                                            <datalist id="sales-phu-trach-form-options">
                                                {nhanVienOptions.map((name, idx) => (
                                                    <option key={`sales-form-${idx}`} value={name} />
                                                ))}
                                            </datalist>
                                        </div>
                                    </div>
                                </div>

                                {/* Phần 4: Nhu cầu và đánh giá */}
                                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                        <Star className="h-4 w-4 mr-2 text-yellow-600 dark:text-yellow-400" />
                                        Nhu cầu và đánh giá
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Nhu cầu
                                            </label>
                                            <div className="relative" ref={nhuCauDropdownRef}>
                                                <div
                                                    className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white flex justify-between items-center cursor-pointer hover:border-blue-500 transition-colors"
                                                    onClick={() => setShowNhuCauDropdown(!showNhuCauDropdown)}
                                                >
                                                    <span className={currentItem['NHU CẦU'] ? '' : 'text-gray-500 dark:text-gray-400'}>
                                                        {currentItem['NHU CẦU'] || 'Chọn nhu cầu'}
                                                    </span>
                                                    <ChevronDown className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
                                                </div>
                                                {showNhuCauDropdown && (
                                                    <div className="absolute z-20 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                                        {nhuCauOptions.map((option) => (
                                                            <div
                                                                key={option}
                                                                className="px-2 py-1.5 hover:bg-blue-50 dark:hover:bg-gray-600 cursor-pointer text-gray-800 dark:text-white text-sm transition-colors"
                                                                onClick={() => {
                                                                    handleInputChange('NHU CẦU', option);
                                                                    setShowNhuCauDropdown(false);
                                                                }}
                                                            >
                                                                {option}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Đánh giá tiềm năng
                                            </label>
                                            <div className="relative" ref={danhGiaDropdownRef}>
                                                <div
                                                    className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white flex justify-between items-center cursor-pointer hover:border-blue-500 transition-colors"
                                                    onClick={() => setShowDanhGiaDropdown(!showDanhGiaDropdown)}
                                                >
                                                    <span className={currentItem['ĐÁNH GIÁ TIỂM NĂNG'] ? '' : 'text-gray-500 dark:text-gray-400'}>
                                                        {currentItem['ĐÁNH GIÁ TIỂM NĂNG'] || 'Chọn đánh giá'}
                                                    </span>
                                                    <ChevronDown className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
                                                </div>
                                                {showDanhGiaDropdown && (
                                                    <div className="absolute z-20 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                                        {danhGiaOptions.map((option) => (
                                                            <div
                                                                key={option}
                                                                className="px-2 py-1.5 hover:bg-blue-50 dark:hover:bg-gray-600 cursor-pointer text-gray-800 dark:text-white text-sm transition-colors"
                                                                onClick={() => {
                                                                    handleInputChange('ĐÁNH GIÁ TIỂM NĂNG', option);
                                                                    setShowDanhGiaDropdown(false);
                                                                }}
                                                            >
                                                                {option}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Nhân viên chăm sóc
                                            </label>
                                            <input
                                                type="text"
                                                list="nhan-vien-cham-soc-options"
                                                value={currentItem['NHÂN VIÊN CHĂM SÓC']}
                                                onChange={(e) => handleInputChange('NHÂN VIÊN CHĂM SÓC', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Chọn nhân viên chăm sóc"
                                            />
                                            <datalist id="nhan-vien-cham-soc-options">
                                                {nhanVienOptions.map((name, idx) => (
                                                    <option key={`nhan-vien-${idx}`} value={name} />
                                                ))}
                                            </datalist>
                                        </div>

                                        <div className="sm:col-span-2 lg:col-span-3">
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Ghi chú nhu cầu
                                            </label>
                                            <textarea
                                                value={currentItem['GHI CHÚ NHU CẦU']}
                                                onChange={(e) => handleInputChange('GHI CHÚ NHU CẦU', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg resize-none bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                rows="2"
                                                placeholder="Nhập ghi chú về nhu cầu của khách hàng"
                                            ></textarea>
                                        </div>
                                    </div>
                                </div>

                                {/* Phần 5: Chuyển thành KH */}
                                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                        <UserCheck className="h-4 w-4 mr-2 text-emerald-600 dark:text-emerald-400" />
                                        Chuyển thành KH
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Chốt thành KH
                                            </label>
                                            <div className="relative" ref={trangThaiDropdownRef}>
                                                <div
                                                    className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white flex justify-between items-center cursor-pointer hover:border-emerald-500 transition-colors"
                                                    onClick={() => setShowTrangThaiDropdown(!showTrangThaiDropdown)}
                                                >
                                                    <span>
                                                        {currentItem['CHỐT THÀNH KH'] || 'Tiềm năng'}
                                                    </span>
                                                    <ChevronDown className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
                                                </div>
                                                {showTrangThaiDropdown && (
                                                    <div className="absolute z-20 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                                        {trangThaiOptions.map((option) => (
                                                            <div
                                                                key={option}
                                                                className="px-2 py-1.5 hover:bg-emerald-50 dark:hover:bg-gray-600 cursor-pointer text-gray-800 dark:text-white text-sm transition-colors"
                                                                onClick={() => {
                                                                    handleInputChange('CHỐT THÀNH KH', option);
                                                                    setShowTrangThaiDropdown(false);
                                                                }}
                                                            >
                                                                {option}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Ngày chốt thành KH
                                            </label>
                                            <div className="relative">
                                                <Calendar className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                                <input
                                                    type="date"
                                                    value={currentItem['NGÀY CHỐT THÀNH KH']}
                                                    onChange={(e) => handleInputChange('NGÀY CHỐT THÀNH KH', e.target.value)}
                                                    className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Số chứng từ
                                            </label>
                                            <input
                                                type="text"
                                                value={currentItem['SỐ CHỨNG TỪ']}
                                                onChange={(e) => handleInputChange('SỐ CHỨNG TỪ', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                                                placeholder="Nhập số chứng từ"
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Số tiền
                                            </label>
                                            <div className="relative">
                                                <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                                <input
                                                    type="number"
                                                    value={currentItem['SỐ TIỀN']}
                                                    onChange={(e) => handleInputChange('SỐ TIỀN', e.target.value)}
                                                    className="w-full text-sm px-2 py-1.5 pl-8 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                                                    placeholder="Nhập số tiền"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Phần 6: Vị trí địa lý */}
                                <div className="bg-gradient-to-r from-red-50 to-pink-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                        <MapPin className="h-4 w-4 mr-2 text-red-600 dark:text-red-400" />
                                        Vị trí địa lý
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Latitude (LAT)
                                            </label>
                                            <input
                                                type="text"
                                                value={currentItem['LAT']}
                                                onChange={(e) => handleInputChange('LAT', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Nhập vĩ độ"
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                                                Longitude (LONG)
                                            </label>
                                            <input
                                                type="text"
                                                value={currentItem['LONG']}
                                                onChange={(e) => handleInputChange('LONG', e.target.value)}
                                                className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                placeholder="Nhập kinh độ"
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
                                    onClick={saveKHTN}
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
                            {itemToDelete?.['CHỐT THÀNH KH'] === 'Khách hàng' ? (
                                <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                                    <div className="flex items-start">
                                        <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mr-2 mt-0.5 flex-shrink-0" />
                                        <div>
                                            <p className="text-yellow-800 dark:text-yellow-200 text-sm font-semibold mb-1">
                                                Không thể xóa khách hàng này!
                                            </p>
                                            <p className="text-xs text-yellow-700 dark:text-yellow-300">
                                                Khách hàng <strong>{itemToDelete?.['TÊN CÔNG TY']}</strong> đã thành khách hàng. Không thể xóa khách hàng đã thành khách hàng.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-3">
                                    <p className="text-red-700 dark:text-red-200 text-sm">
                                        Bạn có chắc chắn muốn xóa khách hàng tiềm năng <strong className="font-semibold">{itemToDelete?.['TÊN CÔNG TY']}</strong>?
                                    </p>
                                    <p className="text-xs text-red-600 dark:text-red-300 mt-2">
                                        ⚠️ Hành động này không thể hoàn tác.
                                    </p>
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    onClick={handleCloseDeleteConfirmation}
                                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 shadow-sm text-sm font-medium"
                                >
                                    {itemToDelete?.['CHỐT THÀNH KH'] === 'Khách hàng' ? 'Đóng' : 'Hủy'}
                                </button>
                                {itemToDelete?.['CHỐT THÀNH KH'] !== 'Khách hàng' && (
                                    <button
                                        onClick={deleteKHTN}
                                        className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 transition-all duration-200 shadow-md hover:shadow-lg flex items-center text-sm font-medium"
                                    >
                                        <Trash className="h-4 w-4 mr-2" />
                                        Xóa
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Quản lý Người liên hệ */}
            {showContactManagement && selectedCustomer && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col">
                        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
                            <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center">
                                <Users className="h-6 w-6 mr-2 text-purple-600" />
                                Quản lý Người liên hệ
                            </h2>
                            <button
                                onClick={() => setShowContactManagement(false)}
                                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4">
                            <NguoiLienHeManagement
                                customerId={selectedCustomer.id}
                                customerName={selectedCustomer.name}
                            />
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

export default KHTNManagement;
