import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Edit, Trash, Search, Filter, X, Users, Info, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RefreshCw, Phone, Mail, Building, User, Calendar, FileText, Loader, History, Package, Briefcase, Clock, AlertCircle, CheckCircle, Image as ImageIcon, UserCheck, Upload, Eye, Download, FileSpreadsheet, UserPlus, Contact } from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import authUtils from '../utils/authUtils';
import * as XLSX from 'xlsx';

const DSKHManagement = () => {
    // State Management
    const [customers, setCustomers] = useState([]);
    const [customerStats, setCustomerStats] = useState({});
    const [users, setUsers] = useState([]);
    const [currentCustomer, setCurrentCustomer] = useState({
        'MAKH': '',
        'NGAY_GHINHAN': '',
        'TENCONGTY': '',
        'TENVIETTAT': '',
        'NGAY_THANHLAP': '',
        'MST': '',
        'DIACHI': '',
        'SDT': '',
        'EMAIL': '',
        'HINHANH': '',
        'NGUOIDAIDIEN': '',
        'CHUCVU': '',
        'NHANVIEN_PHUTRACH': '',
        'GHICHU': ''
    });
    const [showModal, setShowModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [search, setSearch] = useState('');
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [customerToDelete, setCustomerToDelete] = useState(null);
    const [showFilters, setShowFilters] = useState(false);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'ascending' });
    const [isEditMode, setIsEditMode] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [originalMaKH, setOriginalMaKH] = useState('');
    const [isLoadingMST, setIsLoadingMST] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const dropZoneRef = useRef(null);
    const fileInputRef = useRef(null);

    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // History Modal states
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [historyCustomer, setHistoryCustomer] = useState(null);
    const [projectData, setProjectData] = useState([]);
    const [isLoadingProjects, setIsLoadingProjects] = useState(false);

    // Import Modal states
    const [showImportModal, setShowImportModal] = useState(false);
    const [importData, setImportData] = useState([]);
    const [importErrors, setImportErrors] = useState([]);
    const [isImporting, setIsImporting] = useState(false);

    // Contact Modal states
    const [showContactModal, setShowContactModal] = useState(false);
    const [contactCustomer, setContactCustomer] = useState(null);
    const [contactData, setContactData] = useState([]);
    const [isLoadingContacts, setIsLoadingContacts] = useState(false);
    const [showContactFormModal, setShowContactFormModal] = useState(false);
    const [currentContact, setCurrentContact] = useState({
        'IDLH': '',
        'MAKH': '',
        'TENNGUOI_LIENHE': '',
        'CHUCVU': '',
        'SDT': '',
        'EMAIL': '',
        'GHICHU': '',
        'HIEU_LUC': 'Đang hiệu lực'
    });
    const [isEditContactMode, setIsEditContactMode] = useState(false);
    const [showDeleteContactConfirmation, setShowDeleteContactConfirmation] = useState(false);
    const [contactToDelete, setContactToDelete] = useState(null);

    // Responsive states
    const [isMobile, setIsMobile] = useState(false);
    const [isTablet, setIsTablet] = useState(false);

    // Current user state
    const [currentUser, setCurrentUser] = useState(null);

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

    // Format currency
    const formatCurrency = (value) => {
        if (!value) return '0 ₫';
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(value);
    };

    // ==================== DATE FORMATTING FUNCTIONS ====================

    // Convert dd/mm/yyyy to YYYY-MM-DD for API
    const convertDateForAPI = (dateString) => {
        if (!dateString) return null;

        try {
            // Nếu đã là ISO format (YYYY-MM-DD)
            if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
                return dateString;
            }

            // Nếu là dd/mm/yyyy
            if (dateString.includes('/')) {
                const parts = dateString.split('/');
                if (parts.length === 3) {
                    const day = parts[0].padStart(2, '0');
                    const month = parts[1].padStart(2, '0');
                    const year = parts[2];
                    return `${year}-${month}-${day}`;
                }
            }

            return null;
        } catch (error) {
            console.error('Error converting date for API:', error);
            return null;
        }
    };

    // Convert YYYY-MM-DD from API to dd/mm/yyyy for display
    const convertDateFromAPI = (dateString) => {
        if (!dateString) return '';

        try {
            // Nếu là ISO format
            if (dateString.includes('-')) {
                const parts = dateString.split('T')[0].split('-'); // Remove time part if exists
                if (parts.length === 3) {
                    const year = parts[0];
                    const month = parts[1];
                    const day = parts[2];
                    return `${day}/${month}/${year}`;
                }
            }

            // Nếu đã là dd/mm/yyyy
            if (dateString.includes('/')) {
                return dateString;
            }

            return dateString;
        } catch (error) {
            console.error('Error converting date from API:', error);
            return dateString;
        }
    };

    // Format date to dd/mm/yyyy for display
    const formatDate = (dateString) => {
        if (!dateString) return '';
        try {
            let date;

            // Nếu đã là định dạng dd/mm/yyyy
            if (typeof dateString === 'string' && dateString.includes('/')) {
                return dateString;
            }

            // Nếu là ISO string hoặc timestamp
            date = new Date(dateString);

            if (isNaN(date.getTime())) return '';

            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();

            return `${day}/${month}/${year}`;
        } catch (error) {
            console.error('Error formatting date:', error);
            return dateString;
        }
    };

    // Format date for input (YYYY-MM-DD)
    const formatDateForInput = (dateString) => {
        if (!dateString) return '';
        try {
            let date;

            // Nếu là định dạng dd/mm/yyyy
            if (typeof dateString === 'string' && dateString.includes('/')) {
                const parts = dateString.split('/');
                if (parts.length === 3) {
                    const day = parts[0];
                    const month = parts[1];
                    const year = parts[2];
                    return `${year}-${month}-${day}`;
                }
            }

            // Nếu là ISO string hoặc timestamp
            date = new Date(dateString);

            if (isNaN(date.getTime())) return '';

            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');

            return `${year}-${month}-${day}`;
        } catch (error) {
            console.error('Error formatting date for input:', error);
            return '';
        }
    };

    // Convert input date (YYYY-MM-DD) to dd/mm/yyyy for storage
    const convertInputDateToStorage = (inputDate) => {
        if (!inputDate) return '';
        try {
            const parts = inputDate.split('-');
            if (parts.length === 3) {
                const year = parts[0];
                const month = parts[1];
                const day = parts[2];
                return `${day}/${month}/${year}`;
            }
            return inputDate;
        } catch (error) {
            console.error('Error converting date:', error);
            return inputDate;
        }
    };

    // Thêm hàm để format hiển thị lịch sử
    const formatLichSuLV = (maKH) => {
        const stats = customerStats[maKH] || { DA: 0, QLMT: 0, DVVH: 0 };
        const total = stats.DA + stats.QLMT + stats.DVVH;

        if (total === 0) {
            return (
                <span className="text-gray-400 text-xs italic">Chưa có</span>
            );
        }

        return (
            <div className="flex flex-wrap gap-1">
                {stats.DA > 0 && (
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-xs font-semibold">
                        DA: {stats.DA}
                    </span>
                )}
                {stats.QLMT > 0 && (
                    <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded text-xs font-semibold">
                        QLMT: {stats.QLMT}
                    </span>
                )}
                {stats.DVVH > 0 && (
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded text-xs font-semibold">
                        DVVH: {stats.DVVH}
                    </span>
                )}
            </div>
        );
    };

    // Cập nhật phần statistics cards để thêm tổng hợp
    const calculateTotalStats = () => {
        let totalDA = 0;
        let totalQLMT = 0;
        let totalDVVH = 0;

        Object.values(customerStats).forEach(stat => {
            totalDA += stat.DA || 0;
            totalQLMT += stat.QLMT || 0;
            totalDVVH += stat.DVVH || 0;
        });

        return { totalDA, totalQLMT, totalDVVH };
    };

    // Parse date from Excel (handle various formats)
    const parseExcelDate = (excelDate) => {
        if (!excelDate) return '';

        try {
            // Nếu đã là string dd/mm/yyyy
            if (typeof excelDate === 'string' && excelDate.includes('/')) {
                const parts = excelDate.split('/');
                if (parts.length === 3 && parts[0].length <= 2) {
                    return excelDate; // Đã đúng định dạng dd/mm/yyyy
                }
            }

            // Nếu là Excel serial date number
            if (typeof excelDate === 'number') {
                const date = new Date((excelDate - 25569) * 86400 * 1000);
                const day = String(date.getDate()).padStart(2, '0');
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const year = date.getFullYear();
                return `${day}/${month}/${year}`;
            }

            // Nếu là Date object
            if (excelDate instanceof Date) {
                const day = String(excelDate.getDate()).padStart(2, '0');
                const month = String(excelDate.getMonth() + 1).padStart(2, '0');
                const year = excelDate.getFullYear();
                return `${day}/${month}/${year}`;
            }

            // Nếu là ISO string hoặc format khác
            const date = new Date(excelDate);
            if (!isNaN(date.getTime())) {
                const day = String(date.getDate()).padStart(2, '0');
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const year = date.getFullYear();
                return `${day}/${month}/${year}`;
            }

            return '';
        } catch (error) {
            console.error('Error parsing Excel date:', error);
            return '';
        }
    };

    // Validate date format dd/mm/yyyy
    const isValidDateFormat = (dateString) => {
        if (!dateString) return true; // Empty is valid (optional field)

        const regex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
        const match = dateString.match(regex);

        if (!match) return false;

        const day = parseInt(match[1], 10);
        const month = parseInt(match[2], 10);
        const year = parseInt(match[3], 10);

        if (month < 1 || month > 12) return false;
        if (day < 1 || day > 31) return false;
        if (year < 1900 || year > 2100) return false;

        // Check valid day for month
        const daysInMonth = new Date(year, month, 0).getDate();
        if (day > daysInMonth) return false;

        return true;
    };

    // Generate MAKH automatically
    const generateMaKH = (tenVietTat) => {
        if (!tenVietTat) return '';

        const cleanTenVietTat = tenVietTat.toUpperCase().trim();

        const matchingCustomers = customers.filter(c => {
            const maKH = c['MAKH'];
            if (!maKH) return false;
            return maKH.startsWith('KH-');
        });

        const existingNumbers = matchingCustomers
            .map(c => {
                const maKH = c['MAKH'];
                const parts = maKH.split('-');
                if (parts.length !== 3) return 0;

                const numPart = parts[2];
                if (!/^\d+$/.test(numPart)) return 0;

                return parseInt(numPart, 10);
            })
            .filter(num => num > 0);

        let nextNum = 1;
        if (existingNumbers.length > 0) {
            const maxNum = Math.max(...existingNumbers);
            nextNum = maxNum + 1;
        }

        const formattedNum = String(nextNum).padStart(4, '0');
        const newMaKH = `KH-${cleanTenVietTat}-${formattedNum}`;

        return newMaKH;
    };

    // Generate IDLH automatically
    const generateIDLH = () => {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 1000);
        return `LH${timestamp}${random}`;
    };

    // Fetch company info by MST
    const fetchCompanyInfoByMST = async (mst) => {
        if (!mst || mst.length < 10) {
            return null;
        }

        setIsLoadingMST(true);

        try {
            const response = await fetch(`https://api.vietqr.io/v2/business/${mst}`);

            if (response.ok) {
                const data = await response.json();

                if (data.code === '00' && data.data) {
                    const companyData = data.data;

                    const generateAcronym = (name) => {
                        if (!name) return '';

                        const excludeWords = ['công', 'ty', 'tnhh', 'cổ', 'phần', 'trách', 'nhiệm', 'hữu', 'hạn', 'một', 'thành', 'viên'];

                        const words = name
                            .toLowerCase()
                            .normalize("NFD")
                            .replace(/[\u0300-\u036f]/g, "")
                            .replace(/[^a-z0-9\s]/g, '')
                            .split(' ')
                            .filter(word => word && !excludeWords.includes(word));

                        return words.map(word => word[0]).join('').toUpperCase();
                    };

                    return {
                        'TENCONGTY': companyData.name || '',
                        'TENVIETTAT': companyData.shortName || generateAcronym(companyData.name),
                        'DIACHI': companyData.address || '',
                        'NGUOIDAIDIEN': companyData.representative || ''
                    };
                }
            }

            return null;
        } catch (error) {
            console.error('Error fetching company info:', error);
            return null;
        } finally {
            setIsLoadingMST(false);
        }
    };

    // Handle MST input change
    const handleMSTChange = async (value) => {
        handleInputChange('MST', value);

        if (value.length >= 10 && value.length <= 14) {
            toast.info('Đang tra cứu thông tin doanh nghiệp...', { autoClose: 1000 });

            const companyInfo = await fetchCompanyInfoByMST(value);

            if (companyInfo) {
                setCurrentCustomer(prev => ({
                    ...prev,
                    'MST': value,
                    'TENCONGTY': prev['TENCONGTY'] || companyInfo['TENCONGTY'],
                    'TENVIETTAT': prev['TENVIETTAT'] || companyInfo['TENVIETTAT'],
                    'DIACHI': prev['DIACHI'] || companyInfo['DIACHI'],
                    'NGUOIDAIDIEN': prev['NGUOIDAIDIEN'] || companyInfo['NGUOIDAIDIEN']
                }));

                toast.success('Đã tìm thấy thông tin doanh nghiệp!');
            } else {
                toast.warning('Không tìm thấy thông tin doanh nghiệp với MST này');
            }
        }
    };

    // Handle TENVIETTAT change
    const handleTenVietTatChange = (value) => {
        const upperValue = value.toUpperCase().trim();

        setCurrentCustomer(prev => {
            const newCustomer = {
                ...prev,
                'TENVIETTAT': upperValue
            };

            if (!isEditMode && upperValue) {
                const newMaKH = generateMaKH(upperValue);
                newCustomer['MAKH'] = newMaKH;
            } else if (!upperValue) {
                newCustomer['MAKH'] = '';
            }

            return newCustomer;
        });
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
                handleInputChange('HINHANH', result.url);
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

            setCurrentCustomer(prev => ({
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

            setCurrentCustomer(prev => ({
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

    // ==================== CONTACT MANAGEMENT FUNCTIONS ====================

    // Fetch customer contacts
    const fetchCustomerContacts = async (maKH) => {
        try {
            setIsLoadingContacts(true);

            const response = await authUtils.apiRequestDA('LIENHE', 'Find', {});

            if (response && Array.isArray(response)) {
                const activeContacts = response.filter(c =>
                    c['MAKH'] === maKH && c['HIEU_LUC'] === 'Đang hiệu lực'
                );

                console.log('All contacts:', response);
                console.log('Filtered contacts for MAKH:', maKH, activeContacts);

                setContactData(activeContacts);
            } else {
                console.log('No contacts found or invalid response:', response);
                setContactData([]);
            }

        } catch (error) {
            console.error('Error fetching customer contacts:', error);
            toast.error('Lỗi khi tải danh sách liên hệ: ' + error.message);
            setContactData([]);
        } finally {
            setIsLoadingContacts(false);
        }
    };

    // Open contact modal
    const handleOpenContactModal = async (customer) => {
        setContactCustomer(customer);
        setShowContactModal(true);
        await fetchCustomerContacts(customer['MAKH']);
    };

    // Close contact modal
    const handleCloseContactModal = () => {
        setShowContactModal(false);
        setContactCustomer(null);
        setContactData([]);
    };

    // Open contact form modal
    const handleOpenContactFormModal = (contact = null) => {
        if (contact) {
            setIsEditContactMode(true);
            setCurrentContact({
                'IDLH': contact['IDLH'],
                'MAKH': contact['MAKH'],
                'TENNGUOI_LIENHE': contact['TENNGUOI_LIENHE'] || '',
                'CHUCVU': contact['CHUCVU'] || '',
                'SDT': contact['SDT'] || '',
                'EMAIL': contact['EMAIL'] || '',
                'GHICHU': contact['GHICHU'] || '',
                'HIEU_LUC': contact['HIEU_LUC'] || 'Đang hiệu lực'
            });
        } else {
            setIsEditContactMode(false);
            setCurrentContact({
                'IDLH': generateIDLH(),
                'MAKH': contactCustomer['MAKH'],
                'TENNGUOI_LIENHE': '',
                'CHUCVU': '',
                'SDT': '',
                'EMAIL': '',
                'GHICHU': '',
                'HIEU_LUC': 'Đang hiệu lực'
            });
        }
        setShowContactFormModal(true);
    };

    // Close contact form modal
    const handleCloseContactFormModal = () => {
        setShowContactFormModal(false);
        setIsEditContactMode(false);
        setCurrentContact({
            'IDLH': '',
            'MAKH': '',
            'TENNGUOI_LIENHE': '',
            'CHUCVU': '',
            'SDT': '',
            'EMAIL': '',
            'GHICHU': '',
            'HIEU_LUC': 'Đang hiệu lực'
        });
    };

    // Handle contact input change
    const handleContactInputChange = (field, value) => {
        setCurrentContact(prev => ({
            ...prev,
            [field]: value
        }));
    };

    // Validate contact
    const validateContact = (contact) => {
        const errors = [];

        if (!contact['TENNGUOI_LIENHE']) {
            errors.push('Tên người liên hệ không được để trống');
        }

        if (contact['EMAIL'] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact['EMAIL'])) {
            errors.push('Email không hợp lệ');
        }

        if (contact['SDT'] && !/^[0-9]{10,11}$/.test(contact['SDT'].replace(/\s/g, ''))) {
            errors.push('Số điện thoại không hợp lệ (10-11 số)');
        }

        return errors;
    };

    // Save contact
    const handleSaveContact = async () => {
        try {
            const errors = validateContact(currentContact);
            if (errors.length > 0) {
                errors.forEach(error => {
                    toast.error(error, { autoClose: 5000 });
                });
                return;
            }

            const contactToSave = { ...currentContact };

            if (isEditContactMode) {
                await authUtils.apiRequestDA('LIENHE', 'Edit', {
                    "Rows": [contactToSave]
                });
                toast.success('Cập nhật liên hệ thành công!');
            } else {
                await authUtils.apiRequestDA('LIENHE', 'Add', {
                    "Rows": [contactToSave]
                });
                toast.success('Thêm liên hệ mới thành công!');
            }

            await fetchCustomerContacts(contactCustomer['MAKH']);
            handleCloseContactFormModal();
        } catch (error) {
            console.error('Error saving contact:', error);
            toast.error('Có lỗi xảy ra: ' + (error.message || 'Không thể lưu liên hệ'));
        }
    };

    // Open delete contact confirmation
    const handleOpenDeleteContactConfirmation = (contact) => {
        setContactToDelete(contact);
        setShowDeleteContactConfirmation(true);
    };

    // Close delete contact confirmation
    const handleCloseDeleteContactConfirmation = () => {
        setShowDeleteContactConfirmation(false);
        setContactToDelete(null);
    };

    // Delete contact (set HIEU_LUC to inactive)
    const handleDeleteContact = async () => {
        if (!contactToDelete) return;

        try {
            const updatedContact = {
                ...contactToDelete,
                'HIEU_LUC': 'Hết hiệu lực'
            };

            await authUtils.apiRequestDA('LIENHE', 'Edit', {
                "Rows": [updatedContact]
            });

            toast.success('Xóa liên hệ thành công!');
            await fetchCustomerContacts(contactCustomer['MAKH']);
            handleCloseDeleteContactConfirmation();
        } catch (error) {
            console.error('Error deleting contact:', error);
            toast.error('Có lỗi xảy ra khi xóa liên hệ');
        }
    };

    // ==================== EXPORT EXCEL ====================
    const handleExportExcel = () => {
        try {
            const exportData = filteredCustomers.map((customer, index) => ({
                'STT': index + 1,
                'Mã khách hàng': customer['MAKH'] || '',
                'Tên công ty': customer['TENCONGTY'] || '',
                'Tên viết tắt': customer['TENVIETTAT'] || '',
                'Ngày thành lập': customer['NGAY_THANHLAP'] || '',
                'Mã số thuế': customer['MST'] || '',
                'Địa chỉ': customer['DIACHI'] || '',
                'Số điện thoại': customer['SDT'] || '',
                'Email': customer['EMAIL'] || '',
                'Người đại diện': customer['NGUOIDAIDIEN'] || '',
                'Chức vụ': customer['CHUCVU'] || '',
                'Nhân viên phụ trách': customer['NHANVIEN_PHUTRACH'] || '',
                'Ngày ghi nhận': customer['NGAY_GHINHAN'] || '',
                'Ghi chú': customer['GHICHU'] || ''
            }));

            const ws = XLSX.utils.json_to_sheet(exportData);

            const colWidths = [
                { wch: 5 },   // STT
                { wch: 20 },  // Mã KH
                { wch: 40 },  // Tên công ty
                { wch: 15 },  // Tên viết tắt
                { wch: 15 },  // Ngày thành lập
                { wch: 15 },  // MST
                { wch: 50 },  // Địa chỉ
                { wch: 15 },  // SĐT
                { wch: 30 },  // Email
                { wch: 25 },  // Người đại diện
                { wch: 20 },  // Chức vụ
                { wch: 25 },  // NV phụ trách
                { wch: 15 },  // Ngày ghi nhận
                { wch: 40 }   // Ghi chú
            ];
            ws['!cols'] = colWidths;

            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Danh sách khách hàng');

            const now = new Date();
            const day = String(now.getDate()).padStart(2, '0');
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = now.getFullYear();
            const timestamp = `${day}${month}${year}`;
            const fileName = `DanhSachKhachHang_${timestamp}.xlsx`;

            XLSX.writeFile(wb, fileName);

            toast.success(`Đã xuất ${exportData.length} khách hàng ra file Excel!`);
        } catch (error) {
            console.error('Error exporting Excel:', error);
            toast.error('Lỗi khi xuất file Excel: ' + error.message);
        }
    };

    // ==================== DOWNLOAD TEMPLATE ====================
    const handleDownloadTemplate = () => {
        try {
            const templateData = [
                {
                    'Mã khách hàng': 'KH-ABC-0001 (Để trống sẽ tự động tạo)',
                    'Tên công ty': 'Công ty TNHH ABC (*)',
                    'Tên viết tắt': 'ABC (*)',
                    'Ngày thành lập': '01/01/2020 (dd/mm/yyyy)',
                    'Mã số thuế': '0123456789',
                    'Địa chỉ': '123 Đường ABC, Quận 1, TP.HCM',
                    'Số điện thoại': '0901234567',
                    'Email': 'contact@abc.com',
                    'Người đại diện': 'Nguyễn Văn A',
                    'Chức vụ': 'Giám đốc',
                    'Nhân viên phụ trách': 'Nguyễn Văn B',
                    'Ngày ghi nhận': '01/01/2024 (dd/mm/yyyy)',
                    'Ghi chú': 'Ghi chú mẫu'
                }
            ];

            const ws = XLSX.utils.json_to_sheet(templateData);

            const colWidths = [
                { wch: 35 },  // Mã KH
                { wch: 40 },  // Tên công ty
                { wch: 20 },  // Tên viết tắt
                { wch: 25 },  // Ngày thành lập
                { wch: 15 },  // MST
                { wch: 50 },  // Địa chỉ
                { wch: 15 },  // SĐT
                { wch: 30 },  // Email
                { wch: 25 },  // Người đại diện
                { wch: 20 },  // Chức vụ
                { wch: 25 },  // NV phụ trách
                { wch: 25 },  // Ngày ghi nhận
                { wch: 40 }   // Ghi chú
            ];
            ws['!cols'] = colWidths;

            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Template');

            XLSX.writeFile(wb, 'Template_DanhSachKhachHang.xlsx');

            toast.success('Đã tải xuống file mẫu!');
        } catch (error) {
            console.error('Error downloading template:', error);
            toast.error('Lỗi khi tải file mẫu: ' + error.message);
        }
    };

    // ==================== IMPORT EXCEL ====================
    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array', cellDates: true });

                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];

                const jsonData = XLSX.utils.sheet_to_json(worksheet);

                if (jsonData.length === 0) {
                    toast.error('File Excel không có dữ liệu!');
                    return;
                }

                const processedData = jsonData.map((row, index) => {
                    let ngayGhiNhan = '';
                    if (row['Ngày ghi nhận']) {
                        ngayGhiNhan = parseExcelDate(row['Ngày ghi nhận']);
                    } else {
                        const now = new Date();
                        const day = String(now.getDate()).padStart(2, '0');
                        const month = String(now.getMonth() + 1).padStart(2, '0');
                        const year = now.getFullYear();
                        ngayGhiNhan = `${day}/${month}/${year}`;
                    }

                    let ngayThanhLap = '';
                    if (row['Ngày thành lập']) {
                        ngayThanhLap = parseExcelDate(row['Ngày thành lập']);
                    }

                    const customer = {
                        'MAKH': row['Mã khách hàng'] || '',
                        'TENCONGTY': row['Tên công ty'] || '',
                        'TENVIETTAT': row['Tên viết tắt'] ? row['Tên viết tắt'].toUpperCase() : '',
                        'NGAY_THANHLAP': ngayThanhLap,
                        'MST': row['Mã số thuế'] || '',
                        'DIACHI': row['Địa chỉ'] || '',
                        'SDT': row['Số điện thoại'] ? String(row['Số điện thoại']).replace(/\s/g, '') : '',
                        'EMAIL': row['Email'] || '',
                        'NGUOIDAIDIEN': row['Người đại diện'] || '',
                        'CHUCVU': row['Chức vụ'] || '',
                        'NHANVIEN_PHUTRACH': row['Nhân viên phụ trách'] || '',
                        'NGAY_GHINHAN': ngayGhiNhan,
                        'GHICHU': row['Ghi chú'] || '',
                        'HINHANH': '',
                        rowIndex: index + 2
                    };

                    return customer;
                });

                console.log('Processed import data:', processedData);

                const errors = validateImportData(processedData);

                setImportData(processedData);
                setImportErrors(errors);
                setShowImportModal(true);

                if (errors.length === 0) {
                    toast.success(`Đã đọc ${processedData.length} dòng dữ liệu hợp lệ!`);
                } else {
                    toast.warning(`Có ${errors.length} lỗi trong dữ liệu import!`);
                }

            } catch (error) {
                console.error('Error reading Excel file:', error);
                toast.error('Lỗi khi đọc file Excel: ' + error.message);
            }
        };

        reader.readAsArrayBuffer(file);

        event.target.value = '';
    };

    // Validate import data
    const validateImportData = (data) => {
        const errors = [];

        data.forEach((customer, index) => {
            const rowErrors = [];

            if (!customer['TENCONGTY']) {
                rowErrors.push('Tên công ty không được để trống');
            }

            if (!customer['TENVIETTAT']) {
                rowErrors.push('Tên viết tắt không được để trống');
            }

            if (customer['NGAY_GHINHAN'] && !isValidDateFormat(customer['NGAY_GHINHAN'])) {
                rowErrors.push(`Ngày ghi nhận không đúng định dạng dd/mm/yyyy (nhận được: "${customer['NGAY_GHINHAN']}")`);
            }

            if (customer['NGAY_THANHLAP'] && !isValidDateFormat(customer['NGAY_THANHLAP'])) {
                rowErrors.push(`Ngày thành lập không đúng định dạng dd/mm/yyyy (nhận được: "${customer['NGAY_THANHLAP']}")`);
            }

            if (customer['EMAIL'] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer['EMAIL'])) {
                rowErrors.push('Email không hợp lệ');
            }

            if (customer['SDT'] && !/^[0-9]{10,11}$/.test(customer['SDT'])) {
                rowErrors.push('Số điện thoại không hợp lệ (10-11 số)');
            }

            const duplicateInImport = data.filter((c, i) =>
                i !== index && (
                    (customer['MAKH'] && c['MAKH'] === customer['MAKH']) ||
                    (customer['MST'] && c['MST'] === customer['MST']) ||
                    (customer['TENVIETTAT'] && c['TENVIETTAT'] === customer['TENVIETTAT'])
                )
            );

            if (duplicateInImport.length > 0) {
                rowErrors.push('Dữ liệu bị trùng lặp trong file');
            }

            if (customer['MAKH']) {
                const existingByMAKH = customers.find(c => c['MAKH'] === customer['MAKH']);
                if (existingByMAKH) {
                    rowErrors.push(`Mã KH "${customer['MAKH']}" đã tồn tại`);
                }
            }

            if (customer['MST']) {
                const existingByMST = customers.find(c => c['MST'] === customer['MST']);
                if (existingByMST) {
                    rowErrors.push(`MST "${customer['MST']}" đã tồn tại`);
                }
            }

            if (customer['TENVIETTAT']) {
                const existingByTenVietTat = customers.find(c =>
                    c['TENVIETTAT'] && c['TENVIETTAT'].toUpperCase() === customer['TENVIETTAT'].toUpperCase()
                );
                if (existingByTenVietTat) {
                    rowErrors.push(`Tên viết tắt "${customer['TENVIETTAT']}" đã tồn tại`);
                }
            }

            if (rowErrors.length > 0) {
                errors.push({
                    row: customer.rowIndex,
                    customer: customer,
                    errors: rowErrors
                });
            }
        });

        return errors;
    };

    // Handle import confirm
    const handleImportConfirm = async () => {
        if (importErrors.length > 0) {
            toast.error('Vui lòng sửa các lỗi trước khi import!');
            return;
        }

        try {
            setIsImporting(true);

            const validData = importData.filter(customer => {
                const hasError = importErrors.some(error => error.row === customer.rowIndex);
                return !hasError;
            });

            if (validData.length === 0) {
                toast.error('Không có dữ liệu hợp lệ để import!');
                setIsImporting(false);
                return;
            }

            const dataToImport = validData.map(customer => {
                if (!customer['MAKH'] && customer['TENVIETTAT']) {
                    customer['MAKH'] = generateMaKH(customer['TENVIETTAT']);
                }

                if (customer['NGAY_GHINHAN']) {
                    customer['NGAY_GHINHAN'] = convertDateForAPI(customer['NGAY_GHINHAN']);
                }

                if (customer['NGAY_THANHLAP']) {
                    customer['NGAY_THANHLAP'] = convertDateForAPI(customer['NGAY_THANHLAP']);
                }

                delete customer.rowIndex;
                return customer;
            });

            console.log('Data to import:', dataToImport);

            let successCount = 0;
            let failCount = 0;

            for (const customer of dataToImport) {
                try {
                    await authUtils.apiRequestDA('DSKH', 'Add', {
                        "Rows": [customer]
                    });
                    successCount++;
                } catch (error) {
                    console.error('Error importing customer:', customer, error);
                    failCount++;
                }
            }

            await fetchDSKH();

            if (failCount === 0) {
                toast.success(`Import thành công ${successCount} khách hàng!`);
            } else {
                toast.warning(`Import thành công ${successCount} khách hàng, thất bại ${failCount} khách hàng!`);
            }

            setShowImportModal(false);
            setImportData([]);
            setImportErrors([]);

        } catch (error) {
            console.error('Error importing data:', error);
            toast.error('Lỗi khi import dữ liệu: ' + error.message);
        } finally {
            setIsImporting(false);
        }
    };

    // Close import modal
    const handleCloseImportModal = () => {
        setShowImportModal(false);
        setImportData([]);
        setImportErrors([]);
    };

    // Fetch data
    const fetchDSKH = async () => {
        try {
            setIsLoading(true);
            const response = await authUtils.apiRequestDA('DSKH', 'Find', {});

            if (response && response.length > 0) {
                const processedData = response.map(customer => ({
                    ...customer,
                    'NGAY_GHINHAN': convertDateFromAPI(customer['NGAY_GHINHAN']),
                    'NGAY_THANHLAP': convertDateFromAPI(customer['NGAY_THANHLAP'])
                }));

                const sortedData = processedData.sort((a, b) => {
                    const maA = a['MAKH'] || '';
                    const maB = b['MAKH'] || '';
                    return maA.localeCompare(maB);
                });

                setCustomers(sortedData);
            } else {
                setCustomers([]);
            }
        } catch (error) {
            console.error('Error fetching DSKH list:', error);
            toast.error('Lỗi khi tải danh sách khách hàng');
            setCustomers([]);
        } finally {
            setIsLoading(false);
        }
    };

    // Fetch users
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

    // Cập nhật useEffect để gọi fetchCustomerStats
    useEffect(() => {
        const initData = async () => {
            const userData = authUtils.getUserData();
            setCurrentUser(userData);

            await fetchDSKH();
            await fetchUsers();
            await fetchCustomerStats(); // Thêm dòng này
        };

        initData();
    }, []);

    // Fetch customer projects
    const fetchCustomerProjects = async (maKH) => {
        try {
            setIsLoadingProjects(true);

            const projectResponse = await authUtils.apiRequestDA('KHAIBAO_DUAN', 'Find', {});

            const customerProjects = projectResponse.filter(p =>
                p['KHACH_HANG'] === maKH
            );

            customerProjects.sort((a, b) =>
                new Date(b['NGAYTAO_DUAN'] || 0) - new Date(a['NGAYTAO_DUAN'] || 0)
            );

            setProjectData(customerProjects);

        } catch (error) {
            console.error('Error fetching customer projects:', error);
            toast.error('Lỗi khi tải danh sách dự án');
            setProjectData([]);
        } finally {
            setIsLoadingProjects(false);
        }
    };

    // Open history modal
    const handleOpenHistoryModal = async (customer) => {
        setHistoryCustomer(customer);
        setShowHistoryModal(true);
        await fetchCustomerProjects(customer['MAKH']);
    };

    // Close history modal
    const handleCloseHistoryModal = () => {
        setShowHistoryModal(false);
        setHistoryCustomer(null);
        setProjectData([]);
    };

    // Thêm hàm fetch thống kê lịch sử làm việc
    const fetchCustomerStats = async () => {
        try {
            // Fetch dữ liệu từ 3 bảng
            const [duAnData, qlmtData, dvvhData] = await Promise.all([
                authUtils.apiRequestDA('KHAIBAO_DUAN', 'Find', {}),
                authUtils.apiRequestDA('QLMT', 'Find', {}),
                authUtils.apiRequestDA('DVVH', 'Find', {})
            ]);

            // Tạo object thống kê cho mỗi khách hàng
            const stats = {};

            // Đếm số dự án
            if (Array.isArray(duAnData)) {
                duAnData.forEach(item => {
                    const maKH = item['KHACH_HANG'];
                    if (maKH) {
                        if (!stats[maKH]) {
                            stats[maKH] = { DA: 0, QLMT: 0, DVVH: 0 };
                        }
                        stats[maKH].DA += 1;
                    }
                });
            }

            // Đếm số QLMT
            if (Array.isArray(qlmtData)) {
                qlmtData.forEach(item => {
                    const maKH = item['KHACH_HANG'] || item['MAKH']; // Tùy thuộc vào tên field
                    if (maKH) {
                        if (!stats[maKH]) {
                            stats[maKH] = { DA: 0, QLMT: 0, DVVH: 0 };
                        }
                        stats[maKH].QLMT += 1;
                    }
                });
            }

            // Đếm số DVVH
            if (Array.isArray(dvvhData)) {
                dvvhData.forEach(item => {
                    const maKH = item['KHACH_HANG'] || item['MAKH']; // Tùy thuộc vào tên field
                    if (maKH) {
                        if (!stats[maKH]) {
                            stats[maKH] = { DA: 0, QLMT: 0, DVVH: 0 };
                        }
                        stats[maKH].DVVH += 1;
                    }
                });
            }

            setCustomerStats(stats);
        } catch (error) {
            console.error('Error fetching customer stats:', error);
        }
    };

    // Calculate project statistics
    const calculateProjectStats = () => {
        const totalProjects = projectData.length;

        const loaiDuAnCount = {};
        projectData.forEach(p => {
            const loai = p['LOAI_DUAN'] || 'Chưa phân loại';
            loaiDuAnCount[loai] = (loaiDuAnCount[loai] || 0) + 1;
        });

        const doPhucTapCount = {};
        projectData.forEach(p => {
            const doPT = p['DO_PHUC_TAP'] || 'Chưa xác định';
            doPhucTapCount[doPT] = (doPhucTapCount[doPT] || 0) + 1;
        });

        const now = new Date();
        const ongoingProjects = projectData.filter(p => {
            const ngayHoanThanh = p['NGAY_DK_HOANTHANH'];
            if (!ngayHoanThanh) return true;
            return new Date(ngayHoanThanh) >= now;
        }).length;

        const completedProjects = totalProjects - ongoingProjects;

        return {
            total: totalProjects,
            ongoing: ongoingProjects,
            completed: completedProjects,
            byType: loaiDuAnCount,
            byComplexity: doPhucTapCount
        };
    };

    // Get badge for DO_PHUC_TAP
    const getComplexityBadge = (complexity) => {
        const badges = {
            'Thấp': { color: 'green', icon: '🟢' },
            'Trung bình': { color: 'yellow', icon: '🟡' },
            'Cao': { color: 'orange', icon: '🟠' },
            'Rất cao': { color: 'red', icon: '🔴' }
        };

        const badge = badges[complexity] || { color: 'gray', icon: '⚪' };

        return (
            <span className={`px-2 py-1 bg-${badge.color}-100 text-${badge.color}-800 rounded text-xs font-semibold flex items-center gap-1 w-fit`}>
                {badge.icon} {complexity || 'Chưa xác định'}
            </span>
        );
    };

    // Get status badge
    const getProjectStatusBadge = (project) => {
        const now = new Date();
        const ngayBatDau = project['NGAY_DK_BATDAU'] ? new Date(project['NGAY_DK_BATDAU']) : null;
        const ngayHoanThanh = project['NGAY_DK_HOANTHANH'] ? new Date(project['NGAY_DK_HOANTHANH']) : null;

        if (!ngayBatDau) {
            return (
                <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs font-semibold flex items-center gap-1 w-fit">
                    <Clock className="w-3 h-3" />
                    Chưa bắt đầu
                </span>
            );
        }

        if (ngayHoanThanh && now > ngayHoanThanh) {
            return (
                <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-semibold flex items-center gap-1 w-fit">
                    <CheckCircle className="w-3 h-3" />
                    Đã hoàn thành
                </span>
            );
        }

        if (now >= ngayBatDau) {
            return (
                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-semibold flex items-center gap-1 w-fit">
                    <Briefcase className="w-3 h-3" />
                    Đang thực hiện
                </span>
            );
        }

        return (
            <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-semibold flex items-center gap-1 w-fit">
                <AlertCircle className="w-3 h-3" />
                Sắp bắt đầu
            </span>
        );
    };

    const handleOpenModal = (customer = null) => {
        if (customer) {
            setIsEditMode(true);
            setOriginalMaKH(customer['MAKH']);
            setCurrentCustomer({
                'MAKH': customer['MAKH'] || '',
                'NGAY_GHINHAN': customer['NGAY_GHINHAN'] || '',
                'TENCONGTY': customer['TENCONGTY'] || '',
                'TENVIETTAT': customer['TENVIETTAT'] || '',
                'NGAY_THANHLAP': customer['NGAY_THANHLAP'] || '',
                'MST': customer['MST'] || '',
                'DIACHI': customer['DIACHI'] || '',
                'SDT': customer['SDT'] || '',
                'EMAIL': customer['EMAIL'] || '',
                'HINHANH': customer['HINHANH'] || '',
                'NGUOIDAIDIEN': customer['NGUOIDAIDIEN'] || '',
                'CHUCVU': customer['CHUCVU'] || '',
                'NHANVIEN_PHUTRACH': customer['NHANVIEN_PHUTRACH'] || '',
                'GHICHU': customer['GHICHU'] || ''
            });
            setSelectedImage(customer['HINHANH'] || null);
        } else {
            setIsEditMode(false);
            setOriginalMaKH('');

            const now = new Date();
            const day = String(now.getDate()).padStart(2, '0');
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = now.getFullYear();
            const currentDate = `${day}/${month}/${year}`;

            const defaultNhanVien = currentUser?.ten_nguoi_dung || '';

            setCurrentCustomer({
                'MAKH': '',
                'NGAY_GHINHAN': currentDate,
                'TENCONGTY': '',
                'TENVIETTAT': '',
                'NGAY_THANHLAP': '',
                'MST': '',
                'DIACHI': '',
                'SDT': '',
                'EMAIL': '',
                'HINHANH': '',
                'NGUOIDAIDIEN': '',
                'CHUCVU': '',
                'NHANVIEN_PHUTRACH': defaultNhanVien,
                'GHICHU': ''
            });
            setSelectedImage(null);
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setIsEditMode(false);
        setOriginalMaKH('');
        setSelectedImage(null);

        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        const currentDate = `${day}/${month}/${year}`;

        const defaultNhanVien = currentUser?.ten_nguoi_dung || '';

        setCurrentCustomer({
            'MAKH': '',
            'NGAY_GHINHAN': currentDate,
            'TENCONGTY': '',
            'TENVIETTAT': '',
            'NGAY_THANHLAP': '',
            'MST': '',
            'DIACHI': '',
            'SDT': '',
            'EMAIL': '',
            'HINHANH': '',
            'NGUOIDAIDIEN': '',
            'CHUCVU': '',
            'NHANVIEN_PHUTRACH': defaultNhanVien,
            'GHICHU': ''
        });
    };

    // Form handlers
    const handleInputChange = (field, value) => {
        setCurrentCustomer(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const validateCustomer = (customer) => {
        const errors = [];

        if (!customer['MAKH']) {
            errors.push('Mã khách hàng không được để trống');
        }

        if (!customer['TENCONGTY']) {
            errors.push('Tên công ty không được để trống');
        }

        if (!customer['TENVIETTAT']) {
            errors.push('Tên viết tắt không được để trống');
        }

        if (customer['NGAY_GHINHAN'] && !isValidDateFormat(customer['NGAY_GHINHAN'])) {
            errors.push('Ngày ghi nhận không đúng định dạng dd/mm/yyyy');
        }

        if (customer['NGAY_THANHLAP'] && !isValidDateFormat(customer['NGAY_THANHLAP'])) {
            errors.push('Ngày thành lập không đúng định dạng dd/mm/yyyy');
        }

        if (customer['MST']) {
            const duplicateMST = customers.find(c => {
                if (isEditMode && c['MAKH'] === originalMaKH) {
                    return false;
                }
                return c['MST'] && c['MST'].trim() === customer['MST'].trim();
            });

            if (duplicateMST) {
                errors.push(`MST "${customer['MST']}" đã tồn tại cho khách hàng "${duplicateMST['TENCONGTY']}"`);
            }
        }

        const duplicateTenVietTat = customers.find(c => {
            if (isEditMode && c['MAKH'] === originalMaKH) {
                return false;
            }
            return c['TENVIETTAT'] && c['TENVIETTAT'].trim().toUpperCase() === customer['TENVIETTAT'].trim().toUpperCase();
        });

        if (duplicateTenVietTat) {
            errors.push(`Tên viết tắt "${customer['TENVIETTAT']}" đã tồn tại cho khách hàng "${duplicateTenVietTat['TENCONGTY']}"`);
        }

        const duplicateTenCongTy = customers.find(c => {
            if (isEditMode && c['MAKH'] === originalMaKH) {
                return false;
            }
            return c['TENCONGTY'] && c['TENCONGTY'].trim().toLowerCase() === customer['TENCONGTY'].trim().toLowerCase();
        });

        if (duplicateTenCongTy) {
            errors.push(`Tên công ty "${customer['TENCONGTY']}" đã tồn tại với mã khách hàng "${duplicateTenCongTy['MAKH']}"`);
        }

        if (customer['EMAIL'] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer['EMAIL'])) {
            errors.push('Email không hợp lệ');
        }

        if (customer['SDT'] && !/^[0-9]{10,11}$/.test(customer['SDT'].replace(/\s/g, ''))) {
            errors.push('Số điện thoại không hợp lệ (10-11 số)');
        }

        return errors;
    };

    // Save customer
    const handleSaveCustomer = async () => {
        if (isSubmitting) return;

        try {
            setIsSubmitting(true);

            const errors = validateCustomer(currentCustomer);
            if (errors.length > 0) {
                errors.forEach(error => {
                    toast.error(error, { autoClose: 5000 });
                });
                setIsSubmitting(false);
                return;
            }

            let customerToSave = { ...currentCustomer };

            if (customerToSave['NGAY_GHINHAN']) {
                customerToSave['NGAY_GHINHAN'] = convertDateForAPI(customerToSave['NGAY_GHINHAN']);
            }

            if (customerToSave['NGAY_THANHLAP']) {
                customerToSave['NGAY_THANHLAP'] = convertDateForAPI(customerToSave['NGAY_THANHLAP']);
            }

            if (customerToSave.FILE_IMAGE) {
                try {
                    const uploadResult = await authUtils.uploadImage(customerToSave.FILE_IMAGE);
                    if (uploadResult && uploadResult.success && uploadResult.url) {
                        customerToSave.HINHANH = uploadResult.url;
                    } else {
                        throw new Error("Không thể lấy URL ảnh");
                    }
                } catch (error) {
                    toast.error('Lỗi khi tải ảnh: ' + error.message);
                    setIsSubmitting(false);
                    return;
                }
            }

            delete customerToSave.FILE_IMAGE;

            console.log('Saving customer with data:', customerToSave);

            if (isEditMode) {
                if (originalMaKH !== customerToSave['MAKH']) {
                    const existingCustomer = customers.find(
                        c => c['MAKH'] === customerToSave['MAKH']
                    );

                    if (existingCustomer) {
                        toast.error('Mã khách hàng mới này đã tồn tại!');
                        setIsSubmitting(false);
                        return;
                    }

                    await authUtils.apiRequestDA('DSKH', 'Delete', {
                        "Rows": [{ "MAKH": originalMaKH }]
                    });

                    await authUtils.apiRequestDA('DSKH', 'Add', {
                        "Rows": [customerToSave]
                    });
                    toast.success('Cập nhật khách hàng thành công!');
                } else {
                    await authUtils.apiRequestDA('DSKH', 'Edit', {
                        "Rows": [customerToSave]
                    });
                    toast.success('Cập nhật khách hàng thành công!');
                }
            } else {
                const existingCustomer = customers.find(
                    c => c['MAKH'] === customerToSave['MAKH']
                );

                if (existingCustomer) {
                    toast.error('Mã khách hàng này đã tồn tại!');
                    setIsSubmitting(false);
                    return;
                }

                await authUtils.apiRequestDA('DSKH', 'Add', {
                    "Rows": [customerToSave]
                });
                toast.success('Thêm khách hàng mới thành công!');
            }

            await fetchDSKH();
            handleCloseModal();
        } catch (error) {
            console.error('Error saving DSKH:', error);
            toast.error('Có lỗi xảy ra: ' + (error.message || 'Không thể lưu khách hàng'));
        } finally {
            setIsSubmitting(false);
        }
    };

    // Delete handlers
    const handleOpenDeleteConfirmation = (customer) => {
        setCustomerToDelete(customer);
        setShowDeleteConfirmation(true);
    };

    const handleCloseDeleteConfirmation = () => {
        setShowDeleteConfirmation(false);
        setCustomerToDelete(null);
    };

    const handleDeleteCustomer = async () => {
        if (!customerToDelete) return;

        try {
            await authUtils.apiRequestDA('DSKH', 'Delete', {
                "Rows": [{ "MAKH": customerToDelete['MAKH'] }]
            });
            toast.success('Xóa khách hàng thành công!');
            await fetchDSKH();
            handleCloseDeleteConfirmation();
        } catch (error) {
            console.error('Error deleting DSKH:', error);
            toast.error('Có lỗi xảy ra khi xóa khách hàng');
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

    const getSortedCustomers = useCallback(() => {
        const sortableCustomers = [...customers];
        if (sortConfig.key) {
            sortableCustomers.sort((a, b) => {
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
        return sortableCustomers;
    }, [customers, sortConfig]);

    // Filtering
    const filteredCustomers = getSortedCustomers().filter(customer => {
        const searchLower = search.toLowerCase();
        return (
            customer['MAKH']?.toLowerCase().includes(searchLower) ||
            customer['TENCONGTY']?.toLowerCase().includes(searchLower) ||
            customer['TENVIETTAT']?.toLowerCase().includes(searchLower) ||
            customer['MST']?.toLowerCase().includes(searchLower) ||
            customer['DIACHI']?.toLowerCase().includes(searchLower) ||
            customer['SDT']?.includes(search) ||
            customer['EMAIL']?.toLowerCase().includes(searchLower) ||
            customer['NGUOIDAIDIEN']?.toLowerCase().includes(searchLower) ||
            customer['NHANVIEN_PHUTRACH']?.toLowerCase().includes(searchLower)
        );
    });

    // Pagination logic
    const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredCustomers.slice(indexOfFirstItem, indexOfLastItem);

    useEffect(() => {
        setCurrentPage(1);
    }, [search, itemsPerPage]);

    // Pagination handlers
    const goToFirstPage = () => setCurrentPage(1);
    const goToLastPage = () => setCurrentPage(totalPages);
    const goToNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
    const goToPrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));
    const goToPage = (page) => setCurrentPage(page);

    const getPageNumbers = () => {
        const pages = [];
        const maxPagesToShow = 5;

        if (totalPages <= maxPagesToShow) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            if (currentPage <= 3) {
                for (let i = 1; i <= 4; i++) pages.push(i);
                pages.push('...');
                pages.push(totalPages);
            } else if (currentPage >= totalPages - 2) {
                pages.push(1);
                pages.push('...');
                for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
            } else {
                pages.push(1);
                pages.push('...');
                for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
                pages.push('...');
                pages.push(totalPages);
            }
        }

        return pages;
    };

    const getSortIcon = (key) => {
        if (sortConfig.key !== key) {
            return <span className="text-gray-400 ml-1">⇅</span>;
        }
        return sortConfig.direction === 'ascending' ?
            <span className="text-blue-600 ml-1">↑</span> :
            <span className="text-blue-600 ml-1">↓</span>;
    };

    const handleRefresh = async () => {
        toast.info('Đang tải lại dữ liệu...');
        await Promise.all([
            fetchDSKH(),
            fetchCustomerStats()
        ]);
        toast.success('Đã tải lại dữ liệu thành công!');
    };


    const calculateStats = () => {
        const coMSTCount = customers.filter(c => c['MST']).length;
        const coEmailCount = customers.filter(c => c['EMAIL']).length;
        const coSDTCount = customers.filter(c => c['SDT']).length;

        return { coMSTCount, coEmailCount, coSDTCount };
    };

    const { coMSTCount, coEmailCount, coSDTCount } = calculateStats();

    return (
        <div className="p-3 md:p-4 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen">
            <div className="mx-auto">
                <div className="bg-white rounded-xl shadow-lg p-4 md:p-5 mb-4 border border-gray-100">
                    {/* Header Section */}
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-4 gap-3">
                        <div className="flex items-center gap-2">
                            <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md">
                                <Users className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl md:text-2xl font-bold text-gray-800">Danh Sách Khách Hàng</h1>
                                <p className="text-xs md:text-sm text-gray-500 mt-0.5">Quản lý thông tin khách hàng</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {/* Export Excel Button */}
                            <button
                                onClick={handleExportExcel}
                                className="px-3 py-2 text-green-700 bg-green-50 border border-green-300 rounded-lg hover:bg-green-100 hover:border-green-400 flex items-center gap-2 transition-all shadow-sm hover:shadow text-sm"
                                title="Xuất Excel"
                            >
                                <Download className="w-4 h-4" />
                                <span className="hidden sm:inline">Xuất Excel</span>
                            </button>

                            {/* Download Template Button */}
                            <button
                                onClick={handleDownloadTemplate}
                                className="px-3 py-2 text-purple-700 bg-purple-50 border border-purple-300 rounded-lg hover:bg-purple-100 hover:border-purple-400 flex items-center gap-2 transition-all shadow-sm hover:shadow text-sm"
                                title="Tải file mẫu"
                            >
                                <FileSpreadsheet className="w-4 h-4" />
                                <span className="hidden sm:inline">File mẫu</span>
                            </button>

                            {/* Import Excel Button */}
                            <label className="px-3 py-2 text-blue-700 bg-blue-50 border border-blue-300 rounded-lg hover:bg-blue-100 hover:border-blue-400 flex items-center gap-2 transition-all shadow-sm hover:shadow text-sm cursor-pointer">
                                <Upload className="w-4 h-4" />
                                <span className="hidden sm:inline">Import Excel</span>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".xlsx,.xls"
                                    onChange={handleFileSelect}
                                    className="hidden"
                                />
                            </label>

                            <button
                                onClick={handleRefresh}
                                className="px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 flex items-center gap-2 transition-all shadow-sm hover:shadow text-sm"
                                title="Tải lại dữ liệu"
                            >
                                <RefreshCw className="w-4 h-4" />
                                <span className="hidden sm:inline">Làm mới</span>
                            </button>
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`px-3 py-2 rounded-lg flex items-center gap-2 transition-all shadow-sm hover:shadow text-sm ${showFilters
                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                    : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                                    }`}
                            >
                                <Filter className="w-4 h-4" />
                                {showFilters ? "Ẩn tìm kiếm" : "Tìm kiếm"}
                            </button>
                            <button
                                onClick={() => handleOpenModal()}
                                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-3 py-2 rounded-lg flex items-center gap-2 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5 text-sm"
                            >
                                <Plus className="w-4 h-4" />
                                Thêm mới
                            </button>
                        </div>
                    </div>

                    {/* Search Section */}
                    {showFilters && (
                        <div className="mb-4 animate-fadeIn">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm theo mã KH, tên công ty, tên viết tắt, MST, địa chỉ, SĐT, email, người đại diện, nhân viên phụ trách..."
                                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm text-sm"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>
                    )}

                    {/* Statistics cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xs font-medium text-blue-700 mb-1">Tổng số</h3>
                                    <p className="text-2xl font-bold text-blue-900">{customers.length}</p>
                                </div>
                                <div className="p-2 bg-blue-200 rounded-lg">
                                    <Users className="w-5 h-5 text-blue-700" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xs font-medium text-amber-700 mb-1">Có MST</h3>
                                    <p className="text-2xl font-bold text-amber-900">{coMSTCount}</p>
                                </div>
                                <div className="p-2 bg-amber-200 rounded-lg">
                                    <Building className="w-5 h-5 text-amber-700" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xs font-medium text-green-700 mb-1">Có Email</h3>
                                    <p className="text-2xl font-bold text-green-900">{coEmailCount}</p>
                                </div>
                                <div className="p-2 bg-green-200 rounded-lg">
                                    <Mail className="w-5 h-5 text-green-700" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-xs font-medium text-purple-700 mb-1">Có SĐT</h3>
                                    <p className="text-2xl font-bold text-purple-900">{coSDTCount}</p>
                                </div>
                                <div className="p-2 bg-purple-200 rounded-lg">
                                    <Phone className="w-5 h-5 text-purple-700" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Items per page selector */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-3">
                        <div className="flex items-center gap-2">
                            <label className="text-xs text-gray-600 font-medium">Hiển thị:</label>
                            <select
                                value={itemsPerPage}
                                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                                className="px-2 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs bg-white"
                            >
                                <option value={5}>5</option>
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                                <option value={50}>50</option>
                            </select>
                        </div>
                        <div className="text-xs text-gray-600">
                            <span className="font-semibold text-gray-800">{indexOfFirstItem + 1}</span> - <span className="font-semibold text-gray-800">{Math.min(indexOfLastItem, filteredCustomers.length)}</span> / <span className="font-semibold text-gray-800">{filteredCustomers.length}</span>
                        </div>
                    </div>

                    {/* Table Section - Desktop */}
                    <div className="hidden lg:block overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-20">
                                <div className="text-center">
                                    <RefreshCw className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
                                    <p className="text-gray-600">Đang tải dữ liệu...</p>
                                </div>
                            </div>
                        ) : (
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                    <tr>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                                            Ảnh
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors" onClick={() => requestSort('MAKH')}>
                                            <div className="flex items-center gap-1">Mã KH {getSortIcon('MAKH')}</div>
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors" onClick={() => requestSort('TENCONGTY')}>
                                            <div className="flex items-center gap-1">Tên công ty {getSortIcon('TENCONGTY')}</div>
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors" onClick={() => requestSort('TENVIETTAT')}>
                                            <div className="flex items-center gap-1">Viết tắt {getSortIcon('TENVIETTAT')}</div>
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors" onClick={() => requestSort('NGAY_THANHLAP')}>
                                            <div className="flex items-center gap-1">Ngày thành lập {getSortIcon('NGAY_THANHLAP')}</div>
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">MST</th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Liên hệ</th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Người đại diện</th>
                                        {/* THÊM CỘT MỚI */}
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                                            <div className="flex items-center gap-1">
                                                <History className="w-3 h-3" />
                                                Lịch sử LV
                                            </div>
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors" onClick={() => requestSort('NGAY_GHINHAN')}>
                                            <div className="flex items-center gap-1">Ngày ghi nhận {getSortIcon('NGAY_GHINHAN')}</div>
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-xs font-bold text-gray-700 uppercase tracking-wider text-center">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {currentItems.length > 0 ? (
                                        currentItems.map((customer, index) => (
                                            <tr key={customer['MAKH']} className={`hover:bg-blue-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                                                <td className="px-3 py-2 whitespace-nowrap">
                                                    {customer['HINHANH'] ? (
                                                        <div className="w-10 h-10 relative">
                                                            <img
                                                                src={customer['HINHANH']}
                                                                alt={customer['TENCONGTY']}
                                                                className="w-full h-full object-cover rounded-lg border-2 border-gray-200 shadow-sm"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="w-10 h-10 flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg border-2 border-gray-200">
                                                            <Building className="w-5 h-5 text-gray-400" />
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap">
                                                    <span className="px-2 py-1 bg-gradient-to-r from-indigo-100 to-indigo-200 text-indigo-800 rounded text-xs font-semibold">
                                                        {customer['MAKH']}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-2 text-sm font-medium text-gray-900 max-w-[200px] truncate" title={customer['TENCONGTY']}>
                                                    {customer['TENCONGTY']}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">
                                                    {customer['TENVIETTAT'] ? (
                                                        <span className="px-2 py-1 bg-gradient-to-r from-amber-100 to-amber-200 text-amber-800 rounded text-xs font-semibold">
                                                            {customer['TENVIETTAT']}
                                                        </span>
                                                    ) : '—'}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">
                                                    {customer['NGAY_THANHLAP'] ? formatDate(customer['NGAY_THANHLAP']) : '—'}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">
                                                    {customer['MST'] || '—'}
                                                </td>
                                                <td className="px-3 py-2 text-sm text-gray-700">
                                                    <div className="flex flex-col gap-1">
                                                        {customer['SDT'] && (
                                                            <div className="flex items-center gap-1">
                                                                <Phone className="w-3 h-3 text-gray-400" />
                                                                <span>{customer['SDT']}</span>
                                                            </div>
                                                        )}
                                                        {customer['EMAIL'] && (
                                                            <div className="flex items-center gap-1">
                                                                <Mail className="w-3 h-3 text-gray-400" />
                                                                <span className="truncate max-w-[150px]" title={customer['EMAIL']}>{customer['EMAIL']}</span>
                                                            </div>
                                                        )}
                                                        {!customer['SDT'] && !customer['EMAIL'] && '—'}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2 text-sm text-gray-700">
                                                    <div className="flex flex-col gap-0.5">
                                                        {customer['NGUOIDAIDIEN'] && (
                                                            <span className="font-medium">{customer['NGUOIDAIDIEN']}</span>
                                                        )}
                                                        {customer['CHUCVU'] && (
                                                            <span className="text-xs text-gray-500">({customer['CHUCVU']})</span>
                                                        )}
                                                        {!customer['NGUOIDAIDIEN'] && '—'}
                                                    </div>
                                                </td>
                                                {/* HIỂN THỊ LỊCH SỬ LV */}
                                                <td className="px-3 py-2 text-sm">
                                                    {formatLichSuLV(customer['MAKH'])}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">
                                                    {customer['NGAY_GHINHAN'] ? formatDate(customer['NGAY_GHINHAN']) : '—'}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500 text-center">
                                                    <div className="flex justify-center space-x-2">
                                                        <button
                                                            onClick={() => handleOpenContactModal(customer)}
                                                            className="text-teal-600 hover:text-teal-900 p-1.5 rounded-lg hover:bg-teal-100 transition-all transform hover:scale-110"
                                                            title="Quản lý liên hệ"
                                                        >
                                                            <Contact className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleOpenHistoryModal(customer)}
                                                            className="text-purple-600 hover:text-purple-900 p-1.5 rounded-lg hover:bg-purple-100 transition-all transform hover:scale-110"
                                                            title="Xem dự án"
                                                        >
                                                            <Briefcase className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleOpenModal(customer)}
                                                            className="text-indigo-600 hover:text-indigo-900 p-1.5 rounded-lg hover:bg-indigo-100 transition-all transform hover:scale-110"
                                                            title="Sửa"
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleOpenDeleteConfirmation(customer)}
                                                            className="text-red-600 hover:text-red-900 p-1.5 rounded-lg hover:bg-red-100 transition-all transform hover:scale-110"
                                                            title="Xóa"
                                                        >
                                                            <Trash className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="11" className="px-6 py-12 text-center">
                                                <div className="flex flex-col items-center justify-center text-gray-500">
                                                    <Users className="w-16 h-16 text-gray-300 mb-4" />
                                                    <p className="text-lg font-medium">Không tìm thấy dữ liệu nào</p>
                                                    <p className="text-sm mt-1">Thử thay đổi từ khóa tìm kiếm</p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Card View - Mobile */}
                    <div className="lg:hidden space-y-3">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-20">
                                <div className="text-center">
                                    <RefreshCw className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
                                    <p className="text-gray-600">Đang tải dữ liệu...</p>
                                </div>
                            </div>
                        ) : currentItems.length > 0 ? (
                            currentItems.map((customer) => (
                                <div key={customer['MAKH']} className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex gap-2 flex-1">
                                            {customer['HINHANH'] ? (
                                                <div className="w-12 h-12 relative flex-shrink-0">
                                                    <img
                                                        src={customer['HINHANH']}
                                                        alt={customer['TENCONGTY']}
                                                        className="w-full h-full object-cover rounded-lg border-2 border-gray-200"
                                                    />
                                                </div>
                                            ) : (
                                                <div className="w-12 h-12 flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg border-2 border-gray-200 flex-shrink-0">
                                                    <Building className="w-6 h-6 text-gray-400" />
                                                </div>
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                    <span className="px-2 py-0.5 bg-gradient-to-r from-indigo-100 to-indigo-200 text-indigo-800 rounded text-xs font-semibold">
                                                        {customer['MAKH']}
                                                    </span>
                                                    {customer['TENVIETTAT'] && (
                                                        <span className="px-2 py-0.5 bg-gradient-to-r from-amber-100 to-amber-200 text-amber-800 rounded text-xs font-semibold">
                                                            {customer['TENVIETTAT']}
                                                        </span>
                                                    )}
                                                </div>
                                                <h3 className="font-semibold text-gray-900 text-sm truncate">{customer['TENCONGTY']}</h3>
                                            </div>
                                        </div>
                                        <div className="flex gap-1 flex-shrink-0">
                                            <button
                                                onClick={() => handleOpenContactModal(customer)}
                                                className="text-teal-600 hover:text-teal-900 p-1.5 rounded-lg hover:bg-teal-100 transition-all"
                                            >
                                                <Contact className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => handleOpenHistoryModal(customer)}
                                                className="text-purple-600 hover:text-purple-900 p-1.5 rounded-lg hover:bg-purple-100 transition-all"
                                            >
                                                <Briefcase className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => handleOpenModal(customer)}
                                                className="text-indigo-600 hover:text-indigo-900 p-1.5 rounded-lg hover:bg-indigo-100 transition-all"
                                            >
                                                <Edit className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => handleOpenDeleteConfirmation(customer)}
                                                className="text-red-600 hover:text-red-900 p-1.5 rounded-lg hover:bg-red-100 transition-all"
                                            >
                                                <Trash className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5 text-xs text-gray-600">
                                        {customer['MST'] && (
                                            <div className="flex items-center gap-2">
                                                <Building className="w-3.5 h-3.5 text-gray-400" />
                                                <span>MST: {customer['MST']}</span>
                                            </div>
                                        )}
                                        {customer['SDT'] && (
                                            <div className="flex items-center gap-2">
                                                <Phone className="w-3.5 h-3.5 text-gray-400" />
                                                <span>{customer['SDT']}</span>
                                            </div>
                                        )}
                                        {customer['EMAIL'] && (
                                            <div className="flex items-center gap-2">
                                                <Mail className="w-3.5 h-3.5 text-gray-400" />
                                                <span className="truncate">{customer['EMAIL']}</span>
                                            </div>
                                        )}
                                        {customer['NGUOIDAIDIEN'] && (
                                            <div className="flex items-center gap-2">
                                                <User className="w-3.5 h-3.5 text-gray-400" />
                                                <span>{customer['NGUOIDAIDIEN']} {customer['CHUCVU'] && `(${customer['CHUCVU']})`}</span>
                                            </div>
                                        )}
                                        {customer['NGAY_THANHLAP'] && (
                                            <div className="flex items-center gap-2">
                                                <Building className="w-3.5 h-3.5 text-gray-400" />
                                                <span>Thành lập: {formatDate(customer['NGAY_THANHLAP'])}</span>
                                            </div>
                                        )}
                                        {/* THÊM LỊCH SỬ LV CHO MOBILE */}
                                        <div className="flex items-start gap-2 pt-2 border-t border-gray-100">
                                            <History className="w-3.5 h-3.5 text-gray-400 mt-0.5" />
                                            <div className="flex-1">
                                                <span className="text-gray-500 font-medium">Lịch sử LV:</span>
                                                <div className="mt-1">
                                                    {formatLichSuLV(customer['MAKH'])}
                                                </div>
                                            </div>
                                        </div>
                                        {customer['NGAY_GHINHAN'] && (
                                            <div className="flex items-center gap-2">
                                                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                                                <span>Ghi nhận: {formatDate(customer['NGAY_GHINHAN'])}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="flex flex-col items-center justify-center text-gray-500 py-12">
                                <Users className="w-16 h-16 text-gray-300 mb-4" />
                                <p className="text-lg font-medium">Không tìm thấy dữ liệu nào</p>
                                <p className="text-sm mt-1">Thử thay đổi từ khóa tìm kiếm</p>
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex flex-col sm:flex-row justify-between items-center mt-4 gap-3">
                            <div className="text-xs text-gray-600">
                                Trang <span className="font-semibold text-gray-800">{currentPage}</span> / <span className="font-semibold text-gray-800">{totalPages}</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={goToFirstPage}
                                    disabled={currentPage === 1}
                                    className={`p-1.5 rounded-lg border transition-all ${currentPage === 1
                                        ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                                        : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                                        }`}
                                >
                                    <ChevronsLeft className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={goToPrevPage}
                                    disabled={currentPage === 1}
                                    className={`p-1.5 rounded-lg border transition-all ${currentPage === 1
                                        ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                                        : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                                        }`}
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>

                                {getPageNumbers().map((page, index) => (
                                    page === '...' ? (
                                        <span key={`ellipsis-${index}`} className="px-2 text-gray-500">...</span>
                                    ) : (
                                        <button
                                            key={`page-${page}`}
                                            onClick={() => goToPage(page)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${currentPage === page
                                                ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                                                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
                                                }`}
                                        >
                                            {page}
                                        </button>
                                    )
                                ))}

                                <button
                                    onClick={goToNextPage}
                                    disabled={currentPage === totalPages}
                                    className={`p-1.5 rounded-lg border transition-all ${currentPage === totalPages
                                        ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                                        : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                                        }`}
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={goToLastPage}
                                    disabled={currentPage === totalPages}
                                    className={`p-1.5 rounded-lg border transition-all ${currentPage === totalPages
                                        ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                                        : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                                        }`}
                                >
                                    <ChevronsRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Contact Management Modal - Giữ nguyên code cũ */}
            {showContactModal && contactCustomer && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 md:p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden flex flex-col animate-fadeIn">
                        {/* Header */}
                        <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gradient-to-r from-teal-500 to-teal-600">
                            <div className="flex items-center gap-2">
                                <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                                    <Contact className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-lg md:text-xl font-bold text-white">
                                        Danh sách liên hệ
                                    </h2>
                                    <p className="text-teal-100 text-xs">
                                        {contactCustomer['TENCONGTY']}
                                        {contactCustomer['TENVIETTAT'] && (
                                            <span className="ml-2 px-2 py-0.5 bg-white bg-opacity-20 rounded text-xs font-semibold">
                                                {contactCustomer['TENVIETTAT']}
                                            </span>
                                        )}
                                    </p>
                                </div>
                            </div>
                            <button onClick={handleCloseContactModal} className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto p-4">
                            {/* Add Contact Button */}
                            <div className="mb-4">
                                <button
                                    onClick={() => handleOpenContactFormModal()}
                                    className="bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all shadow-md hover:shadow-lg text-sm"
                                >
                                    <UserPlus className="w-4 h-4" />
                                    Thêm liên hệ mới
                                </button>
                            </div>

                            {/* Contact List */}
                            {isLoadingContacts ? (
                                <div className="flex items-center justify-center py-20">
                                    <div className="text-center">
                                        <RefreshCw className="w-12 h-12 text-teal-600 animate-spin mx-auto mb-4" />
                                        <p className="text-gray-600">Đang tải danh sách liên hệ...</p>
                                    </div>
                                </div>
                            ) : contactData.length === 0 ? (
                                <div className="flex flex-col items-center justify-center text-gray-500 py-20">
                                    <Contact className="w-16 h-16 text-gray-300 mb-4" />
                                    <p className="text-lg font-medium">Chưa có liên hệ nào</p>
                                    <p className="text-sm mt-1">Thêm liên hệ mới cho khách hàng này</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {contactData.map((contact) => (
                                        <div key={contact['IDLH']} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                                            <div className="flex justify-between items-start mb-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="p-2 bg-teal-100 rounded-lg">
                                                        <User className="w-5 h-5 text-teal-600" />
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold text-gray-900">{contact['TENNGUOI_LIENHE']}</h3>
                                                        {contact['CHUCVU'] && (
                                                            <p className="text-xs text-gray-500">{contact['CHUCVU']}</p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex gap-1">
                                                    <button
                                                        onClick={() => handleOpenContactFormModal(contact)}
                                                        className="text-indigo-600 hover:text-indigo-900 p-1.5 rounded-lg hover:bg-indigo-100 transition-all"
                                                        title="Sửa"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleOpenDeleteContactConfirmation(contact)}
                                                        className="text-red-600 hover:text-red-900 p-1.5 rounded-lg hover:bg-red-100 transition-all"
                                                        title="Xóa"
                                                    >
                                                        <Trash className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="space-y-2 text-sm">
                                                {contact['SDT'] && (
                                                    <div className="flex items-center gap-2">
                                                        <Phone className="w-4 h-4 text-gray-400" />
                                                        <span className="text-gray-700">{contact['SDT']}</span>
                                                    </div>
                                                )}
                                                {contact['EMAIL'] && (
                                                    <div className="flex items-center gap-2">
                                                        <Mail className="w-4 h-4 text-gray-400" />
                                                        <span className="text-gray-700 truncate">{contact['EMAIL']}</span>
                                                    </div>
                                                )}
                                                {contact['GHICHU'] && (
                                                    <div className="mt-2 p-2 bg-gray-50 rounded-lg border border-gray-200">
                                                        <div className="flex items-start gap-2">
                                                            <Info className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                                                            <p className="text-xs text-gray-600">{contact['GHICHU']}</p>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="mt-3 pt-3 border-t border-gray-200">
                                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-semibold">
                                                    <CheckCircle className="w-3 h-3" />
                                                    {contact['HIEU_LUC']}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="border-t border-gray-200 p-4 bg-gray-50">
                            <button
                                onClick={handleCloseContactModal}
                                className="w-full sm:w-auto px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
                            >
                                <X className="w-4 h-4" />
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Contact Form Modal (Add/Edit) */}
            {showContactFormModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-2 md:p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[95vh] overflow-hidden flex flex-col animate-fadeIn">
                        {/* Header */}
                        <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gradient-to-r from-teal-500 to-teal-600">
                            <div className="flex items-center gap-2">
                                <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                                    {isEditContactMode ? <Edit className="w-5 h-5 text-white" /> : <UserPlus className="w-5 h-5 text-white" />}
                                </div>
                                <h2 className="text-lg md:text-xl font-bold text-white">
                                    {isEditContactMode ? 'Chỉnh sửa liên hệ' : 'Thêm liên hệ mới'}
                                </h2>
                            </div>
                            <button onClick={handleCloseContactFormModal} className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto p-4">
                            <div className="space-y-4">
                                {/* Tên người liên hệ */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Tên người liên hệ <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={currentContact['TENNGUOI_LIENHE']}
                                            onChange={(e) => handleContactInputChange('TENNGUOI_LIENHE', e.target.value)}
                                            className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm"
                                            placeholder="Nhập tên người liên hệ"
                                        />
                                    </div>
                                </div>

                                {/* Chức vụ */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Chức vụ
                                    </label>
                                    <div className="relative">
                                        <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={currentContact['CHUCVU']}
                                            onChange={(e) => handleContactInputChange('CHUCVU', e.target.value)}
                                            className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm"
                                            placeholder="Nhập chức vụ"
                                        />
                                    </div>
                                </div>

                                {/* Số điện thoại */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Số điện thoại
                                    </label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="tel"
                                            value={currentContact['SDT']}
                                            onChange={(e) => handleContactInputChange('SDT', e.target.value)}
                                            className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm"
                                            placeholder="Nhập số điện thoại"
                                        />
                                    </div>
                                </div>

                                {/* Email */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Email
                                    </label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="email"
                                            value={currentContact['EMAIL']}
                                            onChange={(e) => handleContactInputChange('EMAIL', e.target.value)}
                                            className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm"
                                            placeholder="Nhập email"
                                        />
                                    </div>
                                </div>

                                {/* Ghi chú */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Ghi chú
                                    </label>
                                    <textarea
                                        value={currentContact['GHICHU']}
                                        onChange={(e) => handleContactInputChange('GHICHU', e.target.value)}
                                        rows="3"
                                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm resize-none"
                                        placeholder="Nhập ghi chú"
                                    />
                                </div>

                                {/* Hiệu lực */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Trạng thái
                                    </label>
                                    <select
                                        value={currentContact['HIEU_LUC']}
                                        onChange={(e) => handleContactInputChange('HIEU_LUC', e.target.value)}
                                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm bg-white"
                                    >
                                        <option value="Đang hiệu lực">Đang hiệu lực</option>
                                        <option value="Hết hiệu lực">Hết hiệu lực</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="border-t border-gray-200 p-4 bg-gray-50 flex flex-col sm:flex-row justify-end gap-3">
                            <button
                                onClick={handleCloseContactFormModal}
                                className="px-4 py-2.5 text-gray-700 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 font-medium text-sm"
                            >
                                <X className="w-4 h-4" />
                                Hủy
                            </button>
                            <button
                                onClick={handleSaveContact}
                                className="px-4 py-2.5 bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white rounded-lg transition-all flex items-center justify-center gap-2 font-medium shadow-md hover:shadow-lg text-sm"
                            >
                                <CheckCircle className="w-4 h-4" />
                                {isEditContactMode ? 'Cập nhật' : 'Thêm mới'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Contact Confirmation Modal */}
            {showDeleteContactConfirmation && contactToDelete && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70] p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-2xl max-w-md w-full animate-fadeIn">
                        <div className="p-6">
                            <div className="flex items-center justify-center w-16 h-16 mx-auto bg-red-100 rounded-full mb-4">
                                <AlertCircle className="w-8 h-8 text-red-600" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
                                Xác nhận xóa liên hệ
                            </h3>
                            <p className="text-sm text-gray-600 text-center mb-2">
                                Bạn có chắc chắn muốn xóa liên hệ
                            </p>
                            <p className="text-base font-semibold text-gray-900 text-center mb-4">
                                {contactToDelete['TENNGUOI_LIENHE']}?
                            </p>
                            <p className="text-xs text-red-600 text-center mb-6">
                                Liên hệ sẽ được đánh dấu là "Hết hiệu lực"
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={handleCloseDeleteContactConfirmation}
                                    className="flex-1 px-4 py-2.5 text-gray-700 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleDeleteContact}
                                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-lg transition-colors flex items-center justify-center gap-2 font-medium shadow-md hover:shadow-lg"
                                >
                                    <Trash className="w-4 h-4" />
                                    Xóa
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Import Modal */}
            {showImportModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 md:p-4 backdrop-blur-sm overflow-y-auto">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[95vh] overflow-hidden flex flex-col animate-fadeIn my-4">
                        {/* Header */}
                        <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-blue-600">
                            <div className="flex items-center gap-2">
                                <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                                    <Upload className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-lg md:text-xl font-bold text-white">
                                        Xem trước dữ liệu Import
                                    </h2>
                                    <p className="text-blue-100 text-xs">
                                        Kiểm tra dữ liệu trước khi import vào hệ thống
                                    </p>
                                </div>
                            </div>
                            <button onClick={handleCloseImportModal} className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto p-4">
                            {/* Summary */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                                <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-3">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-xs font-medium text-blue-700 mb-1">Tổng số dòng</h3>
                                            <p className="text-2xl font-bold text-blue-900">{importData.length}</p>
                                        </div>
                                        <div className="p-2 bg-blue-200 rounded-lg">
                                            <FileSpreadsheet className="w-5 h-5 text-blue-700" />
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-3">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-xs font-medium text-green-700 mb-1">Hợp lệ</h3>
                                            <p className="text-2xl font-bold text-green-900">{importData.length - importErrors.length}</p>
                                        </div>
                                        <div className="p-2 bg-green-200 rounded-lg">
                                            <CheckCircle className="w-5 h-5 text-green-700" />
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-lg p-3">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-xs font-medium text-red-700 mb-1">Lỗi</h3>
                                            <p className="text-2xl font-bold text-red-900">{importErrors.length}</p>
                                        </div>
                                        <div className="p-2 bg-red-200 rounded-lg">
                                            <AlertCircle className="w-5 h-5 text-red-700" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Error List */}
                            {importErrors.length > 0 && (
                                <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <AlertCircle className="w-5 h-5 text-red-600" />
                                        <h3 className="font-semibold text-red-800">Danh sách lỗi cần sửa</h3>
                                    </div>
                                    <div className="space-y-2 max-h-60 overflow-y-auto">
                                        {importErrors.map((error, index) => (
                                            <div key={index} className="bg-white border border-red-200 rounded p-3">
                                                <div className="flex items-start gap-2">
                                                    <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded text-xs font-semibold">
                                                        Dòng {error.row}
                                                    </span>
                                                    <div className="flex-1">
                                                        <p className="text-sm font-medium text-gray-900 mb-1">
                                                            {error.customer['TENCONGTY'] || 'Chưa có tên công ty'}
                                                        </p>
                                                        <ul className="list-disc list-inside text-xs text-red-600 space-y-0.5">
                                                            {error.errors.map((err, idx) => (
                                                                <li key={idx}>{err}</li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Data Preview Table */}
                            <div className="border border-gray-200 rounded-lg overflow-hidden">
                                <div className="overflow-x-auto max-h-96">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50 sticky top-0">
                                            <tr>
                                                <th className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase">Dòng</th>
                                                <th className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase">Mã KH</th>
                                                <th className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase">Tên công ty</th>
                                                <th className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase">Tên viết tắt</th>
                                                <th className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase">MST</th>
                                                <th className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase">SĐT</th>
                                                <th className="px-3 py-2 text-left text-xs font-bold text-gray-700 uppercase">Email</th>
                                                <th className="px-3 py-2 text-center text-xs font-bold text-gray-700 uppercase">Trạng thái</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {importData.map((customer, index) => {
                                                const hasError = importErrors.some(error => error.row === customer.rowIndex);
                                                return (
                                                    <tr key={index} className={hasError ? 'bg-red-50' : index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                                        <td className="px-3 py-2 text-sm text-gray-700">
                                                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${hasError ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                                                                {customer.rowIndex}
                                                            </span>
                                                        </td>
                                                        <td className="px-3 py-2 text-sm text-gray-700">{customer['MAKH'] || <span className="text-gray-400 italic">Tự động</span>}</td>
                                                        <td className="px-3 py-2 text-sm text-gray-900 font-medium">{customer['TENCONGTY'] || <span className="text-red-500">Thiếu</span>}</td>
                                                        <td className="px-3 py-2 text-sm text-gray-700">{customer['TENVIETTAT'] || <span className="text-red-500">Thiếu</span>}</td>
                                                        <td className="px-3 py-2 text-sm text-gray-700">{customer['MST'] || '—'}</td>
                                                        <td className="px-3 py-2 text-sm text-gray-700">{customer['SDT'] || '—'}</td>
                                                        <td className="px-3 py-2 text-sm text-gray-700">{customer['EMAIL'] || '—'}</td>
                                                        <td className="px-3 py-2 text-center">
                                                            {hasError ? (
                                                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-semibold">
                                                                    <AlertCircle className="w-3 h-3" />
                                                                    Lỗi
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-semibold">
                                                                    <CheckCircle className="w-3 h-3" />
                                                                    OK
                                                                </span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="border-t border-gray-200 p-4 bg-gray-50 flex flex-col sm:flex-row justify-between items-center gap-3">
                            <div className="text-sm text-gray-600">
                                {importErrors.length > 0 ? (
                                    <span className="text-red-600 font-medium">
                                        ⚠️ Vui lòng sửa {importErrors.length} lỗi trước khi import
                                    </span>
                                ) : (
                                    <span className="text-green-600 font-medium">
                                        ✅ Tất cả dữ liệu hợp lệ, sẵn sàng import
                                    </span>
                                )}
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={handleCloseImportModal}
                                    className="px-4 py-2.5 text-gray-700 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 font-medium text-sm"
                                    disabled={isImporting}
                                >
                                    <X className="w-4 h-4" />
                                    Hủy
                                </button>
                                <button
                                    onClick={handleImportConfirm}
                                    disabled={isImporting || importErrors.length > 0}
                                    className={`px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 transition-all text-sm ${isImporting || importErrors.length > 0
                                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-md hover:shadow-lg'
                                        }`}
                                >
                                    {isImporting ? (
                                        <>
                                            <RefreshCw className="w-4 h-4 animate-spin" />
                                            Đang import...
                                        </>
                                    ) : (
                                        <>
                                            <Upload className="w-4 h-4" />
                                            Import {importData.length - importErrors.length} khách hàng
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* History Modal */}
            {showHistoryModal && historyCustomer && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 md:p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[95vh] overflow-hidden flex flex-col animate-fadeIn">
                        <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-purple-100">
                            <div>
                                <h2 className="text-lg md:text-xl font-bold text-gray-800 flex items-center gap-2">
                                    <div className="p-2 bg-purple-500 rounded-lg">
                                        <Briefcase className="w-5 h-5 text-white" />
                                    </div>
                                    Danh sách dự án
                                </h2>
                                <p className="text-sm text-gray-600 mt-1 ml-11">
                                    {historyCustomer['TENCONGTY']}
                                    {historyCustomer['TENVIETTAT'] && (
                                        <span className="ml-2 px-2 py-0.5 bg-amber-100 text-amber-800 rounded text-xs font-semibold">
                                            {historyCustomer['TENVIETTAT']}
                                        </span>
                                    )}
                                </p>
                            </div>
                            <button onClick={handleCloseHistoryModal} className="text-gray-500 hover:text-gray-700 focus:outline-none p-2 hover:bg-gray-100 rounded-lg transition-colors">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4">
                            {isLoadingProjects ? (
                                <div className="flex items-center justify-center py-20">
                                    <div className="text-center">
                                        <RefreshCw className="w-12 h-12 text-purple-600 animate-spin mx-auto mb-4" />
                                        <p className="text-gray-600">Đang tải danh sách dự án...</p>
                                    </div>
                                </div>
                            ) : projectData.length === 0 ? (
                                <div className="flex flex-col items-center justify-center text-gray-500 py-20">
                                    <Package className="w-16 h-16 text-gray-300 mb-4" />
                                    <p className="text-lg font-medium">Chưa có dự án nào</p>
                                    <p className="text-sm mt-1">Khách hàng này chưa có dự án nào được ghi nhận</p>
                                </div>
                            ) : (
                                <>
                                    {(() => {
                                        const stats = calculateProjectStats();
                                        return (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                                                <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-3">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <h3 className="text-xs font-medium text-blue-700 mb-1">Tổng dự án</h3>
                                                            <p className="text-2xl font-bold text-blue-900">{stats.total}</p>
                                                        </div>
                                                        <div className="p-2 bg-blue-200 rounded-lg">
                                                            <Briefcase className="w-5 h-5 text-blue-700" />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-3">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <h3 className="text-xs font-medium text-green-700 mb-1">Đang thực hiện</h3>
                                                            <p className="text-2xl font-bold text-green-900">{stats.ongoing}</p>
                                                        </div>
                                                        <div className="p-2 bg-green-200 rounded-lg">
                                                            <Clock className="w-5 h-5 text-green-700" />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-lg p-3">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <h3 className="text-xs font-medium text-purple-700 mb-1">Đã hoàn thành</h3>
                                                            <p className="text-2xl font-bold text-purple-900">{stats.completed}</p>
                                                        </div>
                                                        <div className="p-2 bg-purple-200 rounded-lg">
                                                            <CheckCircle className="w-5 h-5 text-purple-700" />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200 rounded-lg p-3">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <h3 className="text-xs font-medium text-amber-700 mb-1">Loại dự án</h3>
                                                            <p className="text-2xl font-bold text-amber-900">{Object.keys(stats.byType).length}</p>
                                                        </div>
                                                        <div className="p-2 bg-amber-200 rounded-lg">
                                                            <Package className="w-5 h-5 text-amber-700" />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    <div className="space-y-3">
                                        {projectData.map((project) => (
                                            <div key={project['ID_DUAN']} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                                                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                                                    <div className="flex-1">
                                                        <div className="flex items-start gap-3 mb-3">
                                                            <div className="p-2 bg-purple-100 rounded-lg">
                                                                <Briefcase className="w-5 h-5 text-purple-600" />
                                                            </div>
                                                            <div className="flex-1">
                                                                <div className="flex items-center gap-2 flex-wrap mb-2">
                                                                    <h3 className="text-base font-bold text-gray-900">{project['TEN_DUAN']}</h3>
                                                                    {getProjectStatusBadge(project)}
                                                                </div>

                                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                                                    {project['ID_DUAN'] && (
                                                                        <div className="flex items-center gap-2">
                                                                            <FileText className="w-4 h-4 text-gray-400" />
                                                                            <span className="text-gray-600">ID: <span className="font-semibold text-gray-800">{project['ID_DUAN']}</span></span>
                                                                        </div>
                                                                    )}

                                                                    {project['LOAI_DUAN'] && (
                                                                        <div className="flex items-center gap-2">
                                                                            <Package className="w-4 h-4 text-gray-400" />
                                                                            <span className="text-gray-600">Loại: <span className="font-semibold text-gray-800">{project['LOAI_DUAN']}</span></span>
                                                                        </div>
                                                                    )}

                                                                    {project['NGAYTAO_DUAN'] && (
                                                                        <div className="flex items-center gap-2">
                                                                            <Calendar className="w-4 h-4 text-gray-400" />
                                                                            <span className="text-gray-600">Tạo: <span className="font-semibold text-gray-800">{formatDate(project['NGAYTAO_DUAN'])}</span></span>
                                                                        </div>
                                                                    )}

                                                                    {project['DO_PHUC_TAP'] && (
                                                                        <div className="flex items-center gap-2">
                                                                            <AlertCircle className="w-4 h-4 text-gray-400" />
                                                                            <span className="text-gray-600">Độ phức tạp: </span>
                                                                            {getComplexityBadge(project['DO_PHUC_TAP'])}
                                                                        </div>
                                                                    )}

                                                                    {project['NGAY_DK_BATDAU'] && (
                                                                        <div className="flex items-center gap-2">
                                                                            <Clock className="w-4 h-4 text-green-500" />
                                                                            <span className="text-gray-600">Bắt đầu: <span className="font-semibold text-green-700">{formatDate(project['NGAY_DK_BATDAU'])}</span></span>
                                                                        </div>
                                                                    )}

                                                                    {project['NGAY_DK_HOANTHANH'] && (
                                                                        <div className="flex items-center gap-2">
                                                                            <CheckCircle className="w-4 h-4 text-blue-500" />
                                                                            <span className="text-gray-600">Hoàn thành: <span className="font-semibold text-blue-700">{formatDate(project['NGAY_DK_HOANTHANH'])}</span></span>
                                                                        </div>
                                                                    )}

                                                                    {project['NHANVIEN_PHUTRACH'] && (
                                                                        <div className="flex items-center gap-2">
                                                                            <UserCheck className="w-4 h-4 text-gray-400" />
                                                                            <span className="text-gray-600">NV phụ trách: <span className="font-semibold text-gray-800">{project['NHANVIEN_PHUTRACH']}</span></span>
                                                                        </div>
                                                                    )}

                                                                    {project['NGUOI_HO_TRO'] && (
                                                                        <div className="flex items-center gap-2">
                                                                            <Users className="w-4 h-4 text-gray-400" />
                                                                            <span className="text-gray-600">Hỗ trợ: <span className="font-semibold text-gray-800">{project['NGUOI_HO_TRO']}</span></span>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                {project['GHICHU'] && (
                                                                    <div className="mt-3 p-2 bg-gray-50 rounded-lg border border-gray-200">
                                                                        <div className="flex items-start gap-2">
                                                                            <Info className="w-4 h-4 text-gray-400 mt-0.5" />
                                                                            <div>
                                                                                <span className="text-xs font-semibold text-gray-600">Ghi chú:</span>
                                                                                <p className="text-sm text-gray-700 mt-1">{project['GHICHU']}</p>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="border-t border-gray-200 p-4 bg-gray-50">
                            <button
                                onClick={handleCloseHistoryModal}
                                className="w-full sm:w-auto px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
                            >
                                <X className="w-4 h-4" />
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add/Edit Customer Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 md:p-4 overflow-y-auto backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-hidden flex flex-col animate-fadeIn my-4">
                        {/* Header */}
                        <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-blue-600">
                            <div className="flex items-center gap-2">
                                <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                                    {isEditMode ? <Edit className="w-5 h-5 text-white" /> : <Plus className="w-5 h-5 text-white" />}
                                </div>
                                <div>
                                    <h2 className="text-lg md:text-xl font-bold text-white">
                                        {isEditMode ? 'Chỉnh sửa khách hàng' : 'Thêm khách hàng mới'}
                                    </h2>
                                    <p className="text-blue-100 text-xs">
                                        {isEditMode ? 'Cập nhật thông tin khách hàng' : 'Tạo khách hàng mới trong hệ thống'}
                                    </p>
                                </div>
                            </div>
                            <button onClick={handleCloseModal} className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto p-4">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                {/* Column 1: Basic Information */}
                                <div className="space-y-4">
                                    <div className="border-l-4 border-blue-500 pl-3 mb-4">
                                        <h3 className="text-base font-semibold text-gray-800">Thông tin cơ bản</h3>
                                        <p className="text-xs text-gray-500 mt-0.5">Thông tin định danh khách hàng</p>
                                    </div>

                                    {/* Mã khách hàng */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Mã khách hàng <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={currentCustomer['MAKH']}
                                            onChange={(e) => handleInputChange('MAKH', e.target.value)}
                                            className={`w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm ${!isEditMode ? 'bg-gray-50' : ''}`}
                                            placeholder="VD: KH-ABC-0001"
                                            readOnly={!isEditMode}
                                        />
                                        <p className="text-xs text-gray-500 mt-1">
                                            {isEditMode ? 'Bạn có thể chỉnh sửa mã khách hàng' : 'Mã sẽ tự động tạo khi nhập tên viết tắt'}
                                        </p>
                                    </div>

                                    {/* MST */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Mã số thuế
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                value={currentCustomer['MST']}
                                                onChange={(e) => handleMSTChange(e.target.value)}
                                                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm pr-10"
                                                placeholder="Nhập MST để tự động tra cứu thông tin"
                                            />
                                            {isLoadingMST && (
                                                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                                    <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Nhập MST (10-14 số) để tự động tra cứu thông tin công ty
                                        </p>
                                    </div>

                                    {/* Tên công ty */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Tên công ty <span className="text-red-500">*</span>
                                        </label>
                                        <textarea
                                            value={currentCustomer['TENCONGTY']}
                                            onChange={(e) => handleInputChange('TENCONGTY', e.target.value)}
                                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                            placeholder="Nhập tên công ty đầy đủ"
                                            rows="2"
                                        />
                                    </div>

                                    {/* Tên viết tắt */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Tên viết tắt <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={currentCustomer['TENVIETTAT']}
                                            onChange={(e) => handleTenVietTatChange(e.target.value)}
                                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm uppercase"
                                            placeholder="VD: ABC"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">
                                            Tự động tạo mã khách hàng khi nhập
                                        </p>
                                    </div>

                                    {/* Ngày thành lập */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Ngày thành lập
                                        </label>
                                        <div className="relative">
                                            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                            <input
                                                type="date"
                                                value={formatDateForInput(currentCustomer['NGAY_THANHLAP'])}
                                                onChange={(e) => {
                                                    const inputDate = e.target.value;
                                                    if (inputDate) {
                                                        const [year, month, day] = inputDate.split('-');
                                                        const formattedDate = `${day}/${month}/${year}`;
                                                        handleInputChange('NGAY_THANHLAP', formattedDate);
                                                    } else {
                                                        handleInputChange('NGAY_THANHLAP', '');
                                                    }
                                                }}
                                                className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                            />
                                        </div>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Hiển thị: {currentCustomer['NGAY_THANHLAP'] || 'Chưa chọn'}
                                        </p>
                                    </div>

                                    {/* Ngày ghi nhận */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Ngày ghi nhận
                                        </label>
                                        <div className="relative">
                                            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                            <input
                                                type="date"
                                                value={formatDateForInput(currentCustomer['NGAY_GHINHAN'])}
                                                onChange={(e) => {
                                                    const inputDate = e.target.value;
                                                    if (inputDate) {
                                                        const [year, month, day] = inputDate.split('-');
                                                        const formattedDate = `${day}/${month}/${year}`;
                                                        handleInputChange('NGAY_GHINHAN', formattedDate);
                                                    } else {
                                                        handleInputChange('NGAY_GHINHAN', '');
                                                    }
                                                }}
                                                className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                            />
                                        </div>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Hiển thị: {currentCustomer['NGAY_GHINHAN'] || 'Chưa chọn'}
                                        </p>
                                    </div>
                                </div>

                                {/* Column 2: Contact Information */}
                                <div className="space-y-4">
                                    <div className="border-l-4 border-green-500 pl-3 mb-4">
                                        <h3 className="text-base font-semibold text-gray-800">Thông tin liên hệ</h3>
                                        <p className="text-xs text-gray-500 mt-0.5">Thông tin liên lạc và địa chỉ</p>
                                    </div>

                                    {/* Số điện thoại */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Số điện thoại
                                        </label>
                                        <div className="relative">
                                            <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                                            <input
                                                type="text"
                                                value={currentCustomer['SDT']}
                                                onChange={(e) => handleInputChange('SDT', e.target.value)}
                                                className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                                placeholder="VD: 0123456789"
                                            />
                                        </div>
                                    </div>

                                    {/* Email */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Email
                                        </label>
                                        <div className="relative">
                                            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                                            <input
                                                type="email"
                                                value={currentCustomer['EMAIL']}
                                                onChange={(e) => handleInputChange('EMAIL', e.target.value)}
                                                className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                                placeholder="example@company.com"
                                            />
                                        </div>
                                    </div>

                                    {/* Địa chỉ */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Địa chỉ
                                        </label>
                                        <textarea
                                            value={currentCustomer['DIACHI']}
                                            onChange={(e) => handleInputChange('DIACHI', e.target.value)}
                                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                            rows="3"
                                            placeholder="Nhập địa chỉ công ty"
                                        />
                                    </div>

                                    {/* Người đại diện */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Người đại diện
                                        </label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                                            <input
                                                type="text"
                                                value={currentCustomer['NGUOIDAIDIEN']}
                                                onChange={(e) => handleInputChange('NGUOIDAIDIEN', e.target.value)}
                                                className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                                placeholder="Họ và tên người đại diện"
                                            />
                                        </div>
                                    </div>

                                    {/* Chức vụ */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Chức vụ
                                        </label>
                                        <input
                                            type="text"
                                            value={currentCustomer['CHUCVU']}
                                            onChange={(e) => handleInputChange('CHUCVU', e.target.value)}
                                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                            placeholder="VD: Giám đốc, Trưởng phòng..."
                                        />
                                    </div>

                                    {/* Nhân viên phụ trách */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Nhân viên phụ trách
                                        </label>
                                        <div className="relative">
                                            <UserCheck className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 z-10" />
                                            <select
                                                value={currentCustomer['NHANVIEN_PHUTRACH']}
                                                onChange={(e) => handleInputChange('NHANVIEN_PHUTRACH', e.target.value)}
                                                className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white appearance-none"
                                            >
                                                <option value="">Chọn nhân viên phụ trách</option>
                                                {users.map((user) => (
                                                    <option
                                                        key={user.username}
                                                        value={user.ten_nguoi_dung}
                                                        className={user.username === currentUser?.username ? 'font-bold bg-blue-50' : ''}
                                                    >
                                                        {user.ten_nguoi_dung}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                {/* Column 3: Image & Notes */}
                                <div className="space-y-4">
                                    <div className="border-l-4 border-purple-500 pl-3 mb-4">
                                        <h3 className="text-base font-semibold text-gray-800">Hình ảnh & Ghi chú</h3>
                                        <p className="text-xs text-gray-500 mt-0.5">Logo và thông tin bổ sung</p>
                                    </div>

                                    {/* Image Upload */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Logo/Hình ảnh công ty
                                        </label>
                                        <div
                                            ref={dropZoneRef}
                                            onDragEnter={handleDragEnter}
                                            onDragOver={handleDragOver}
                                            onDragLeave={handleDragLeave}
                                            onDrop={handleDrop}
                                            className={`relative border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all ${isDragging
                                                ? 'border-blue-500 bg-blue-50'
                                                : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
                                                }`}
                                        >
                                            <div className="flex flex-col items-center">
                                                {selectedImage ? (
                                                    <div className="relative w-32 h-32 mb-3">
                                                        <img
                                                            src={selectedImage}
                                                            alt="Preview"
                                                            className="w-full h-full object-cover rounded-lg border-4 border-white shadow-lg"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setSelectedImage(null);
                                                                handleInputChange('HINHANH', '');
                                                            }}
                                                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors shadow-md"
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="w-24 h-24 mb-3 flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300 rounded-lg border-4 border-white shadow-lg">
                                                        <ImageIcon className="h-10 w-10 text-gray-500" />
                                                    </div>
                                                )}

                                                <div className="text-center">
                                                    <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                                                    <p className="text-sm text-gray-600 mb-2">
                                                        {isDragging ? 'Thả ảnh vào đây' : 'Kéo thả ảnh hoặc'}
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

                                                <p className="text-xs text-gray-500 mt-3">
                                                    PNG, JPG, GIF tối đa 5MB
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Ghi chú */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Ghi chú
                                        </label>
                                        <textarea
                                            value={currentCustomer['GHICHU']}
                                            onChange={(e) => handleInputChange('GHICHU', e.target.value)}
                                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                            rows="6"
                                            placeholder="Thông tin bổ sung về khách hàng..."
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="border-t border-gray-200 p-4 bg-gray-50 flex flex-col sm:flex-row justify-end gap-2">
                            <button
                                onClick={handleCloseModal}
                                className="px-4 py-2.5 text-gray-700 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 font-medium text-sm"
                                disabled={isSubmitting}
                            >
                                <X className="w-4 h-4" />
                                Hủy
                            </button>
                            <button
                                onClick={handleSaveCustomer}
                                disabled={isSubmitting}
                                className={`px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-all text-sm ${isSubmitting
                                    ? 'bg-gray-400 cursor-not-allowed'
                                    : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-md hover:shadow-lg'
                                    }`}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader className="w-4 h-4 animate-spin" />
                                        Đang lưu...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle className="w-4 h-4" />
                                        {isEditMode ? 'Cập nhật' : 'Thêm mới'}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteConfirmation && customerToDelete && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-2xl max-w-md w-full animate-fadeIn">
                        <div className="p-6">
                            <div className="flex items-center justify-center w-16 h-16 mx-auto bg-red-100 rounded-full mb-4">
                                <AlertCircle className="w-8 h-8 text-red-600" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
                                Xác nhận xóa khách hàng
                            </h3>
                            <p className="text-sm text-gray-600 text-center mb-2">
                                Bạn có chắc chắn muốn xóa khách hàng
                            </p>
                            <div className="bg-gray-50 rounded-lg p-3 mb-4">
                                <p className="text-base font-semibold text-gray-900 text-center">
                                    {customerToDelete['TENCONGTY']}
                                </p>
                                <p className="text-sm text-gray-600 text-center mt-1">
                                    Mã KH: <span className="font-semibold">{customerToDelete['MAKH']}</span>
                                </p>
                            </div>
                            <p className="text-xs text-red-600 text-center mb-6">
                                ⚠️ Hành động này không thể hoàn tác!
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={handleCloseDeleteConfirmation}
                                    className="flex-1 px-4 py-2.5 text-gray-700 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleDeleteCustomer}
                                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-lg transition-colors flex items-center justify-center gap-2 font-medium shadow-md hover:shadow-lg"
                                >
                                    <Trash className="w-4 h-4" />
                                    Xóa
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Container */}
            <ToastContainer
                position="top-right"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop={true}
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="light"
                style={{ zIndex: 99999 }}
            />
        </div>
    );
};

export default DSKHManagement;