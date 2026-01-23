import React, { useState, useEffect, useRef } from 'react';
import {
    X, Calendar, MapPin, Search, Clock, User, Building2, FileText
} from 'lucide-react';
import authUtils from '../utils/authUtils';
import { toast } from 'react-toastify';

const PlanCareModal = ({ customer, onClose, onSuccess }) => {
    const [formData, setFormData] = useState({
        'ID_KH_REF': customer?.['ID_KH'] || '',
        'IDLH_REF': '',
        'PHÂN LOẠI KH': '',
        'LOẠI CHĂM SÓC': '',
        'NGÀY DỰ KIẾN': '',
        'DỰ KIẾN HOÀN THÀNH': '',
        'HÌNH THỨC': 'Trực tiếp',
        'ĐỊA ĐIỂM': '',
        'NGƯỜI CHĂM SÓC': '',
        'DỊCH VỤ QUAN TÂM': [],
        'GHI CHÚ NHU CẦU': '',
        'TRẠNG THÁI KH': 'Chờ báo cáo'
    });

    const [khachHangList, setKhachHangList] = useState([]);
    const [nguoiLienHeList, setNguoiLienHeList] = useState([]);
    const [filteredNguoiLienHe, setFilteredNguoiLienHe] = useState([]);
    const [phanLoaiKHList, setPhanLoaiKHList] = useState([]);
    const [loaiChamSocList, setLoaiChamSocList] = useState([]);
    const [dmhhList, setDmhhList] = useState([]);
    const [filteredDmhh, setFilteredDmhh] = useState([]);

    const [showKHDropdown, setShowKHDropdown] = useState(false);
    const [showNLHDropdown, setShowNLHDropdown] = useState(false);
    const [showDmhhDropdown, setShowDmhhDropdown] = useState(false);
    const [dmhhSearch, setDmhhSearch] = useState('');
    const [khSearch, setKhSearch] = useState(customer?.['TÊN CÔNG TY'] || '');

    const [loading, setLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Refs cho dropdowns
    const dmhhDropdownRef = useRef(null);
    const khDropdownRef = useRef(null);

    // Detect click outside để đóng dropdown
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dmhhDropdownRef.current && !dmhhDropdownRef.current.contains(event.target)) {
                setShowDmhhDropdown(false);
            }
            if (khDropdownRef.current && !khDropdownRef.current.contains(event.target)) {
                setShowKHDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Load dữ liệu khi component mount
    useEffect(() => {
        loadInitialData();
        // Lấy thông tin người dùng hiện tại
        const userData = authUtils.getUserData();
        if (userData) {
            setFormData(prev => ({
                ...prev,
                'NGƯỜI CHĂM SÓC': userData.ten_nguoi_dung || ''
            }));
        }
    }, []);

    // Filter người liên hệ khi chọn khách hàng
    useEffect(() => {
        if (formData['ID_KH_REF']) {
            const filtered = nguoiLienHeList.filter(
                nlh => nlh['ID_KH_REF'] === formData['ID_KH_REF']
            );
            setFilteredNguoiLienHe(filtered);
        } else {
            setFilteredNguoiLienHe([]);
        }
    }, [formData['ID_KH_REF'], nguoiLienHeList]);

    // Filter DMHH theo search
    useEffect(() => {
        if (dmhhSearch.trim()) {
            const filtered = dmhhList.filter(item =>
                item['Ten_hang_hoa_Dich_vu']?.toLowerCase().includes(dmhhSearch.toLowerCase()) ||
                item['Ma_HHDV']?.toLowerCase().includes(dmhhSearch.toLowerCase())
            );
            setFilteredDmhh(filtered);
        } else {
            setFilteredDmhh(dmhhList);
        }
    }, [dmhhSearch, dmhhList]);

    // Thêm useEffect này vào sau các useEffect hiện có
    useEffect(() => {
        if (formData['NGÀY DỰ KIẾN']) {
            // Tạo đối tượng Date từ giá trị ngày dự kiến
            const startDate = new Date(formData['NGÀY DỰ KIẾN']);

            // Thêm 3 giờ (3 * 60 * 60 * 1000 milliseconds)
            const endDate = new Date(startDate.getTime() + (3 * 60 * 60 * 1000));

            // Format lại thành datetime-local format (YYYY-MM-DDTHH:mm)
            const year = endDate.getFullYear();
            const month = String(endDate.getMonth() + 1).padStart(2, '0');
            const day = String(endDate.getDate()).padStart(2, '0');
            const hours = String(endDate.getHours()).padStart(2, '0');
            const minutes = String(endDate.getMinutes()).padStart(2, '0');

            const formattedEndDate = `${year}-${month}-${day}T${hours}:${minutes}`;

            // Cập nhật giá trị "DỰ KIẾN HOÀN THÀNH"
            setFormData(prev => ({
                ...prev,
                'DỰ KIẾN HOÀN THÀNH': formattedEndDate
            }));
        }
    }, [formData['NGÀY DỰ KIẾN']]);

    const loadInitialData = async () => {
        setLoading(true);
        try {
            // Load tất cả dữ liệu cần thiết
            const [khachHang, nguoiLienHe, phanLoaiKH, loaiChamSoc, dmhh] = await Promise.all([
                authUtils.apiRequest('KHTN', 'Find', {}),
                authUtils.apiRequest('NGUOI_LIENHE', 'Find', {}),
                authUtils.apiRequest('PHANLOAI_KH', 'Find', {}),
                authUtils.apiRequest('LOAI_CHAM_SOC', 'Find', {}),
                authUtils.apiRequest('DMHH', 'Find', {})
            ]);

            setKhachHangList(Array.isArray(khachHang) ? khachHang : []);
            setNguoiLienHeList(Array.isArray(nguoiLienHe) ? nguoiLienHe : []);
            setPhanLoaiKHList(Array.isArray(phanLoaiKH) ? phanLoaiKH : []);
            setLoaiChamSocList(Array.isArray(loaiChamSoc) ? loaiChamSoc : []);
            setDmhhList(Array.isArray(dmhh) ? dmhh : []);
            setFilteredDmhh(Array.isArray(dmhh) ? dmhh : []);
        } catch (error) {
            console.error('Lỗi khi tải dữ liệu:', error);
            toast.error('Không thể tải dữ liệu. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSelectKhachHang = (kh) => {
        setFormData(prev => ({
            ...prev,
            'ID_KH_REF': kh['ID_KH'],
            'IDLH_REF': '' // Reset người liên hệ khi đổi khách hàng
        }));
        setKhSearch(kh['TÊN CÔNG TY']);
        setShowKHDropdown(false);
    };

    const toggleDmhh = (item) => {
        const maHHDV = item['Ma_HHDV'];
        const currentList = formData['DỊCH VỤ QUAN TÂM'];

        if (currentList.includes(maHHDV)) {
            handleInputChange('DỊCH VỤ QUAN TÂM', currentList.filter(ma => ma !== maHHDV));
        } else {
            handleInputChange('DỊCH VỤ QUAN TÂM', [...currentList, maHHDV]);
        }
    };

    const getSelectedDmhhNames = () => {
        return formData['DỊCH VỤ QUAN TÂM']
            .map(ma => {
                const item = dmhhList.find(d => d['Ma_HHDV'] === ma);
                return item ? item['Ten_hang_hoa_Dich_vu'] : ma;
            })
            .join(', ');
    };

    // Hàm tạo ID_CSKH tự động
    const generateIDCSKH = async (idKH) => {
        try {
            // Lấy thông tin khách hàng để lấy tên viết tắt
            const selectedCustomer = khachHangList.find(kh => kh['ID_KH'] === idKH);
            const acronym = selectedCustomer?.['TÊN VIẾT TẮT'] || 'KH';

            // Lấy tất cả kế hoạch CSKH của khách hàng này
            const allPlans = await authUtils.apiRequest('KEHOACH_CSKH', 'Find', {
                Properties: {
                    Locale: 'vi-VN',
                    Timezone: 'Asia/Ho_Chi_Minh',
                    Selector: `Filter(KEHOACH_CSKH, [ID_KH_REF] = '${idKH}')`
                }
            });

            const plansList = Array.isArray(allPlans) ? allPlans : [];

            // Tìm số thứ tự lớn nhất hiện có
            let maxNumber = 0;
            const prefix = `CSKH-${acronym}-`;

            plansList.forEach(plan => {
                const idCSKH = plan['ID_CSKH'] || '';
                if (idCSKH.startsWith(prefix)) {
                    const numPart = idCSKH.replace(prefix, '');
                    const num = parseInt(numPart);
                    if (!isNaN(num) && num > maxNumber) {
                        maxNumber = num;
                    }
                }
            });

            // Tạo số thứ tự mới (số tiếp theo)
            const nextNumber = maxNumber + 1;
            const paddedNumber = String(nextNumber).padStart(3, '0'); // 001, 002, 003...

            return `${prefix}${paddedNumber}`;
        } catch (error) {
            console.error('Lỗi khi tạo ID_CSKH:', error);
            // Fallback: tạo ID ngẫu nhiên
            return `CSKH-${Date.now()}`;
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validation
        if (!formData['ID_KH_REF']) {
            toast.error('Vui lòng chọn khách hàng');
            return;
        }
        if (!formData['NGÀY DỰ KIẾN']) {
            toast.error('Vui lòng chọn ngày dự kiến');
            return;
        }
        if (!formData['DỰ KIẾN HOÀN THÀNH']) {
            toast.error('Vui lòng chọn ngày dự kiến hoàn thành');
            return;
        }

        setIsSubmitting(true);
        try {
            // Tạo ID_CSKH tự động
            const generatedID = await generateIDCSKH(formData['ID_KH_REF']);

            const dataToSave = {
                ...formData,
                'ID_CSKH': generatedID,
                'DỊCH VỤ QUAN TÂM': formData['DỊCH VỤ QUAN TÂM'].join(', ')
            };

            await authUtils.apiRequest('KEHOACH_CSKH', 'Add', {
                Rows: [dataToSave]
            });

            toast.success('Lên kế hoạch chăm sóc thành công!');
            onSuccess && onSuccess();
            onClose();
        } catch (error) {
            console.error('Lỗi khi lưu kế hoạch:', error);
            toast.error('Không thể lưu kế hoạch. Vui lòng thử lại.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const formatDateTimeLocal = (dateTimeStr) => {
        if (!dateTimeStr) return '';
        const date = new Date(dateTimeStr);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
                    <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
                        <Calendar className="h-5 w-5 mr-2 text-blue-600" />
                        Lên kế hoạch chăm sóc khách hàng
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-4">
                    {loading ? (
                        <div className="flex items-center justify-center h-64">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Khách hàng */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="relative" ref={khDropdownRef}>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Khách hàng <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={khSearch}
                                            onChange={(e) => {
                                                setKhSearch(e.target.value);
                                                setShowKHDropdown(true);
                                            }}
                                            onFocus={() => setShowKHDropdown(true)}
                                            placeholder="Tìm và chọn khách hàng..."
                                            className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                                            readOnly={!!customer}
                                        />
                                    </div>
                                    {showKHDropdown && !customer && (
                                        <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                            {khachHangList
                                                .filter(kh => kh['TÊN CÔNG TY']?.toLowerCase().includes(khSearch.toLowerCase()))
                                                .map((kh) => (
                                                    <div
                                                        key={kh['ID_KH']}
                                                        onClick={() => handleSelectKhachHang(kh)}
                                                        className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer text-sm"
                                                    >
                                                        <div className="font-medium text-gray-900 dark:text-white">
                                                            {kh['TÊN CÔNG TY']}
                                                        </div>
                                                        <div className="text-xs text-gray-500 dark:text-gray-400">
                                                            ID: {kh['ID_KH']}
                                                        </div>
                                                    </div>
                                                ))}
                                        </div>
                                    )}
                                </div>

                                {/* Người liên hệ */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Người liên hệ
                                    </label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <select
                                            value={formData['IDLH_REF']}
                                            onChange={(e) => handleInputChange('IDLH_REF', e.target.value)}
                                            className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm appearance-none"
                                            disabled={!formData['ID_KH_REF']}
                                        >
                                            <option value="">-- Chọn người liên hệ --</option>
                                            {filteredNguoiLienHe.map((nlh) => (
                                                <option key={nlh['ID_LH']} value={nlh['ID_LH']}>
                                                    {nlh['TENNGUOI_LIENHE']} - {nlh['CHUCVU']}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Phân loại KH và Loại chăm sóc */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Phân loại khách hàng
                                    </label>
                                    <select
                                        value={formData['PHÂN LOẠI KH']}
                                        onChange={(e) => handleInputChange('PHÂN LOẠI KH', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                                    >
                                        <option value="">-- Chọn phân loại --</option>
                                        {phanLoaiKHList.map((item, index) => (
                                            <option key={index} value={item['PHÂN LOẠI KH']}>
                                                {item['PHÂN LOẠI KH']}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Loại chăm sóc
                                    </label>
                                    <select
                                        value={formData['LOẠI CHĂM SÓC']}
                                        onChange={(e) => handleInputChange('LOẠI CHĂM SÓC', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                                    >
                                        <option value="">-- Chọn loại chăm sóc --</option>
                                        {loaiChamSocList.map((item, index) => (
                                            <option key={index} value={item['LOẠI CHĂM SÓC']}>
                                                {item['LOẠI CHĂM SÓC']}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Ngày dự kiến và Ngày hoàn thành */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Ngày dự kiến <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="datetime-local"
                                            value={formData['NGÀY DỰ KIẾN']}
                                            onChange={(e) => handleInputChange('NGÀY DỰ KIẾN', e.target.value)}
                                            className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Dự kiến hoàn thành <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="datetime-local"
                                            value={formData['DỰ KIẾN HOÀN THÀNH']}
                                            onChange={(e) => handleInputChange('DỰ KIẾN HOÀN THÀNH', e.target.value)}
                                            className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Hình thức và Địa điểm */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Hình thức
                                    </label>
                                    <select
                                        value={formData['HÌNH THỨC']}
                                        onChange={(e) => handleInputChange('HÌNH THỨC', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                                    >
                                        <option value="Trực tiếp">Trực tiếp</option>
                                        <option value="Online">Online</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Địa điểm
                                    </label>
                                    <div className="relative">
                                        <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={formData['ĐỊA ĐIỂM']}
                                            onChange={(e) => handleInputChange('ĐỊA ĐIỂM', e.target.value)}
                                            placeholder="Nhập địa điểm..."
                                            className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Dịch vụ quan tâm */}
                            <div ref={dmhhDropdownRef}>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Dịch vụ quan tâm
                                </label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                    <input
                                        type="text"
                                        value={dmhhSearch}
                                        onChange={(e) => setDmhhSearch(e.target.value)}
                                        onFocus={() => setShowDmhhDropdown(true)}
                                        placeholder="Tìm kiếm dịch vụ..."
                                        className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                                    />
                                </div>
                                {showDmhhDropdown && (
                                    <div className="relative mt-1">
                                        <div className="absolute z-10 w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                            {filteredDmhh.length > 0 ? (
                                                filteredDmhh.map((item, index) => (
                                                    <div
                                                        key={index}
                                                        onClick={() => toggleDmhh(item)}
                                                        className={`px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer text-sm flex items-center ${formData['DỊCH VỤ QUAN TÂM'].includes(item['Ma_HHDV'])
                                                                ? 'bg-blue-50 dark:bg-blue-900/30'
                                                                : ''
                                                            }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={formData['DỊCH VỤ QUAN TÂM'].includes(item['Ma_HHDV'])}
                                                            onChange={() => { }}
                                                            className="mr-2"
                                                        />
                                                        <div className="flex-1">
                                                            <div className="font-medium text-gray-900 dark:text-white">
                                                                {item['Ten_hang_hoa_Dich_vu']}
                                                            </div>
                                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                                Mã: {item['Ma_HHDV']}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
                                                    Không tìm thấy dịch vụ
                                                </div>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setShowDmhhDropdown(false)}
                                            className="mt-2 text-xs text-blue-600 dark:text-blue-400 hover:underline"
                                        >
                                            Đóng danh sách
                                        </button>
                                    </div>
                                )}
                                {formData['DỊCH VỤ QUAN TÂM'].length > 0 && (
                                    <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                        <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Đã chọn:</div>
                                        <div className="text-sm text-gray-800 dark:text-white">
                                            {getSelectedDmhhNames()}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Ghi chú nhu cầu */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Ghi chú nhu cầu
                                </label>
                                <div className="relative">
                                    <FileText className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                    <textarea
                                        value={formData['GHI CHÚ NHU CẦU']}
                                        onChange={(e) => handleInputChange('GHI CHÚ NHU CẦU', e.target.value)}
                                        placeholder="Nhập ghi chú về nhu cầu của khách hàng..."
                                        rows={3}
                                        className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm resize-none"
                                    />
                                </div>
                            </div>

                            {/* Người chăm sóc (readonly) */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Người chăm sóc
                                </label>
                                <input
                                    type="text"
                                    value={formData['NGƯỜI CHĂM SÓC']}
                                    readOnly
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300 text-sm"
                                />
                            </div>

                            {/* Trạng thái (readonly) */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Trạng thái
                                </label>
                                <input
                                    type="text"
                                    value={formData['TRẠNG THÁI KH']}
                                    readOnly
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300 text-sm"
                                />
                            </div>
                        </form>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-gray-200 dark:border-gray-700 p-4">
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition text-sm font-medium"
                            disabled={isSubmitting}
                        >
                            Hủy
                        </button>
                        <button
                            onClick={handleSubmit}
                            disabled={isSubmitting || loading}
                            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition text-sm font-medium shadow-md flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                    Đang lưu...
                                </>
                            ) : (
                                <>
                                    <Calendar className="h-4 w-4 mr-2" />
                                    Lưu kế hoạch
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PlanCareModal;
