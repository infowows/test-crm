import React, { useState, useEffect } from 'react';
import {
    X, Edit, Building2, User, Users, Star, MapPin, Calendar, TrendingUp, Phone, Mail, FileText
} from 'lucide-react';
import authUtils from '../utils/authUtils';

const KHTNDetailModal = ({ item, onClose, onEdit, formatDate, formatCurrency, initialActiveTab = 'company', keHoachCSKHList = [] }) => {
    const [activeTab, setActiveTab] = useState(initialActiveTab);
    const [hopDongList, setHopDongList] = useState([]);
    const [loadingHopDong, setLoadingHopDong] = useState(false);
    const [phuLucMap, setPhuLucMap] = useState({});
    const [lichSuThanhToanList, setLichSuThanhToanList] = useState([]);

    // Update activeTab when initialActiveTab changes
    useEffect(() => {
        setActiveTab(initialActiveTab);
    }, [initialActiveTab]);

    const parseNumber = (value) => {
        if (value === null || value === undefined || value === '') return 0;
        if (typeof value === 'number') return isNaN(value) ? 0 : value;
        const cleaned = String(value).replace(/[^\d.-]/g, '');
        const n = parseFloat(cleaned);
        return isNaN(n) ? 0 : n;
    };

    const loadHopDong = async () => {
        setLoadingHopDong(true);
        try {
            // Load hợp đồng, phụ lục và lịch sử thanh toán song song
            const [hopDong, phuLuc, lichSuTT] = await Promise.all([
                authUtils.apiRequest('HOPDONG', 'Find', {
                    Properties: {
                        Locale: 'vi-VN',
                        Timezone: 'Asia/Ho_Chi_Minh',
                        Selector: `Filter(HOPDONG, [ID_KH_REF] = "${item['ID_KH']}")`
                    }
                }),
                authUtils.apiRequest('PHULUC_HOPDONG', 'Find', {
                    Properties: {
                        Locale: 'vi-VN',
                        Timezone: 'Asia/Ho_Chi_Minh'
                    }
                }),
                authUtils.apiRequest('LICHSU_THANHTOAN', 'Find', {
                    Properties: {
                        Locale: 'vi-VN',
                        Timezone: 'Asia/Ho_Chi_Minh'
                    }
                })
            ]);

            setHopDongList(hopDong || []);
            setLichSuThanhToanList(lichSuTT || []);

            // Tạo map phụ lục theo SO_HD
            const plMap = {};
            (phuLuc || []).forEach(pl => {
                const soHD = pl['SO_HD_REF'];
                if (!soHD) return;
                if (!plMap[soHD]) plMap[soHD] = [];
                plMap[soHD].push(pl);
            });
            setPhuLucMap(plMap);
        } catch (error) {
            console.error('Lỗi khi tải hợp đồng:', error);
            setHopDongList([]);
            setLichSuThanhToanList([]);
            setPhuLucMap({});
        } finally {
            setLoadingHopDong(false);
        }
    };

    // Load hợp đồng khi mở tab contracts
    useEffect(() => {
        if (activeTab === 'contracts') {
            loadHopDong();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab]);

    // Filter care plans for this customer
    const customerCarePlans = keHoachCSKHList.filter(plan => plan['ID_KH_REF'] === item['ID_KH']);

    const tabs = [
        { id: 'company', label: 'Thông tin công ty', icon: Building2 },
        { id: 'representative', label: 'Người đại diện', icon: User },
        { id: 'approach', label: 'Tiếp cận & Sales', icon: Users },
        { id: 'demand', label: 'Nhu cầu & Đánh giá', icon: Star },
        { id: 'contracts', label: 'Hợp đồng', icon: FileText },
        { id: 'careHistory', label: 'Lịch sử chăm sóc', icon: Calendar },
        { id: 'history', label: 'Lịch sử & Vị trí', icon: MapPin }
    ];

    // Component để hiển thị một field với label và value ngang hàng
    const Field = ({ label, value, highlight = false }) => (
        <div className="flex flex-row items-start gap-2 sm:gap-3 lg:gap-4 py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
            <span className={`text-[11px] sm:text-xs font-medium ${highlight ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'} w-32 sm:w-40 lg:w-48 flex-shrink-0 leading-tight`}>
                {label}:
            </span>
            <span className={`text-xs sm:text-sm font-medium ${highlight ? 'text-gray-900 dark:text-white' : 'text-gray-800 dark:text-gray-200'} break-words flex-1 leading-relaxed`}>
                {value || '-'}
            </span>
        </div>
    );

    const renderTabContent = () => {
        switch (activeTab) {
            case 'company':
                return (
                    <div className="space-y-1">
                        <Field label="ID Khách hàng" value={item['ID_KH']} highlight />
                        <Field label="Ngày ghi nhận" value={formatDate(item['NGÀY GHI NHẬN'])} highlight />
                        <Field label="Tên công ty" value={item['TÊN CÔNG TY']} highlight />
                        <Field label="Tên viết tắt" value={item['TÊN VIẾT TẮT']} />
                        <Field label="Email công ty" value={item['EMAIL CÔNG TY']} />
                        <Field label="Mã số thuế" value={item['MST']} />
                        <Field label="Ngày thành lập" value={formatDate(item['NGÀY THÀNH LẬP CTY'])} />
                        <Field label="Địa chỉ công ty" value={item['ĐỊA CHỈ CTY']} />
                    </div>
                );

            case 'representative':
                return (
                    <div className="space-y-1">
                        <Field label="Người đại diện" value={item['NGƯỜI ĐẠI DIỆN']} highlight />
                        <Field label="Chức vụ" value={item['CHỨC VỤ']} />
                        <Field label="Số điện thoại" value={item['SDT NGƯỜI ĐẠI DIỆN']} />
                        <Field label="Email" value={item['EMAIL NGƯỜI ĐẠI DIỆN']} />
                        <Field label="Sinh nhật" value={formatDate(item['SINH NHẬT NGƯỜI ĐẠI DIỆN'])} />
                    </div>
                );

            case 'approach':
                return (
                    <div className="space-y-1">
                        <Field label="Nguồn" value={item['NGUỒN']} highlight />
                        <Field label="Người giới thiệu" value={item['TÊN NGƯỜI GIỚI THIỆU']} />
                        <Field label="SĐT người giới thiệu" value={item['SỐ ĐT NGƯỜI GIỚI THIỆU']} />
                        <Field label="Sales phụ trách" value={item['SALES PHỤ TRÁCH']} highlight />
                        <Field label="Nhân viên chăm sóc" value={item['NHÂN VIÊN CHĂM SÓC']} />
                        <div className="flex flex-row items-start gap-2 sm:gap-3 lg:gap-4 py-2 border-b border-gray-100 dark:border-gray-700">
                            <span className="text-[11px] sm:text-xs font-medium text-gray-500 dark:text-gray-400 w-32 sm:w-40 lg:w-48 flex-shrink-0 leading-tight">
                                Trạng thái:
                            </span>
                            <span className={`px-2 sm:px-3 py-0.5 sm:py-1 inline-flex text-[10px] sm:text-xs leading-tight sm:leading-5 font-semibold rounded-full ${item['CHỐT THÀNH KH'] === 'Đã thành khách hàng'
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                }`}>
                                {item['CHỐT THÀNH KH'] || 'TN'}
                            </span>
                        </div>
                        <Field label="Ngày chốt" value={formatDate(item['NGÀY CHỐT THÀNH KH'])} />
                    </div>
                );

            case 'demand':
                return (
                    <div className="space-y-1">
                        <Field label="Nhu cầu" value={item['NHU CẦU']} highlight />
                        <Field label="Đánh giá tiềm năng" value={item['ĐÁNH GIÁ TIỂM NĂNG']} highlight />
                        <Field label="Số chứng từ" value={item['SỐ CHỨNG TỪ']} />
                        <Field label="Số tiền" value={formatCurrency(item['SỐ TIỀN'])} />
                        <Field label="Ghi chú nhu cầu" value={item['GHI CHÚ NHU CẦU']} />
                    </div>
                );

            case 'careHistory':
                return (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between mb-4">
                            <h4 className="text-sm font-semibold text-gray-800 dark:text-white flex items-center">
                                <Calendar className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" />
                                Lịch sử chăm sóc khách hàng ({customerCarePlans.length} lần)
                            </h4>
                        </div>

                        {customerCarePlans.length > 0 ? (
                            <div className="space-y-3 max-h-96 overflow-y-auto">
                                {customerCarePlans.map((plan, index) => (
                                    <div key={index} className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Loại chăm sóc</p>
                                                <p className="text-sm font-medium text-gray-900 dark:text-white">{plan['LOẠI CHĂM SÓC'] || '-'}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Hình thức</p>
                                                <p className="text-sm font-medium text-gray-900 dark:text-white">{plan['HÌNH THỨC'] || '-'}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Ngày dự kiến</p>
                                                <p className="text-sm font-medium text-gray-900 dark:text-white">{formatDate(plan['NGÀY DỰ KIẾN'])}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Dự kiến hoàn thành</p>
                                                <p className="text-sm font-medium text-gray-900 dark:text-white">{formatDate(plan['DỰ KIẾN HOÀN THÀNH'])}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Người chăm sóc</p>
                                                <p className="text-sm font-medium text-gray-900 dark:text-white">{plan['NGƯỜI CHĂM SÓC'] || '-'}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Trạng thái</p>
                                                <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                    plan['TRẠNG THÁI KH'] === 'Đã hoàn thành'
                                                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                        : plan['TRẠNG THÁI KH'] === 'Đang thực hiện'
                                                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                                                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                                                }`}>
                                                    {plan['TRẠNG THÁI KH'] || 'Chờ báo cáo'}
                                                </span>
                                            </div>
                                            {plan['ĐỊA ĐIỂM'] && (
                                                <div className="col-span-1 sm:col-span-2">
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Địa điểm</p>
                                                    <p className="text-sm text-gray-700 dark:text-gray-300">{plan['ĐỊA ĐIỂM']}</p>
                                                </div>
                                            )}
                                            {plan['DỊCH VỤ QUAN TÂM'] && (
                                                <div className="col-span-1 sm:col-span-2">
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Dịch vụ quan tâm</p>
                                                    <p className="text-sm text-gray-700 dark:text-gray-300">{plan['DỊCH VỤ QUAN TÂM']}</p>
                                                </div>
                                            )}
                                            {plan['GHI CHÚ NHU CẦU'] && (
                                                <div className="col-span-1 sm:col-span-2">
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Ghi chú</p>
                                                    <p className="text-sm text-gray-700 dark:text-gray-300">{plan['GHI CHÚ NHU CẦU']}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                                <Calendar className="h-16 w-16 mx-auto mb-3 opacity-50" />
                                <p className="text-sm font-medium">Chưa có lịch sử chăm sóc</p>
                                <p className="text-xs mt-1">Chưa có kế hoạch chăm sóc nào được tạo cho khách hàng này</p>
                            </div>
                        )}
                    </div>
                );

            case 'contracts':
                return (
                    <div className="space-y-3">
                        <div className="flex items-center justify-between mb-4">
                            <h4 className="text-sm font-semibold text-gray-800 dark:text-white flex items-center">
                                <FileText className="h-4 w-4 mr-2 text-purple-600 dark:text-purple-400" />
                                Danh sách hợp đồng ({hopDongList.length})
                            </h4>
                        </div>

                        {loadingHopDong ? (
                            <div className="flex items-center justify-center py-12">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                            </div>
                        ) : hopDongList.length > 0 ? (
                            <div className="space-y-3 max-h-96 overflow-y-auto">
                                {hopDongList.map((hopDong, index) => {
                                    const soHD = hopDong['SO_HD'];

                                    // Tính tổng tiền từ phụ lục
                                    const phuLucs = phuLucMap[soHD] || [];
                                    const tongTien = phuLucs.reduce((sum, pl) => {
                                        return sum + parseNumber(pl['TT SAU VAT'] || pl['TỔNG TIỀN'] || 0);
                                    }, 0);

                                    // Tính đã thanh toán từ lịch sử (trừ hoàn tiền)
                                    const daTT = lichSuThanhToanList
                                        .filter(ls => ls['SO_HD_REF'] === soHD)
                                        .reduce((sum, ls) => {
                                            const amount = parseNumber(ls['SỐ TIỀN THANH TOÁN'] || 0);
                                            if (ls['LOẠI THANH TOÁN'] === 'Hoàn tiền') {
                                                return sum - amount;
                                            }
                                            return sum + amount;
                                        }, 0);

                                    const conNo = tongTien - daTT;

                                    return (
                                        <div key={index} className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Số hợp đồng</p>
                                                    <p className="text-sm font-semibold text-purple-600 dark:text-purple-400">{hopDong['SO_HD'] || '-'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Ngày hợp đồng</p>
                                                    <p className="text-sm font-medium text-gray-900 dark:text-white">{formatDate(hopDong['NGÀY HỢP ĐỒNG'])}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Người đại diện</p>
                                                    <p className="text-sm font-medium text-gray-900 dark:text-white">{hopDong['NGƯỜI ĐẠI DIỆN'] || '-'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Trạng thái</p>
                                                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                        hopDong['TRẠNG THÁI'] === 'Hoàn thành'
                                                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                                            : hopDong['TRẠNG THÁI'] === 'Đang thực hiện'
                                                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                                                            : hopDong['TRẠNG THÁI'] === 'Hủy'
                                                            ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                                    }`}>
                                                        {hopDong['TRẠNG THÁI'] || 'Mới'}
                                                    </span>
                                                </div>

                                                {/* Thông tin tài chính */}
                                                <div className="col-span-1 sm:col-span-2 mt-2 pt-3 border-t border-gray-200 dark:border-gray-600">
                                                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">Thông tin tài chính</p>
                                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                        <div className="bg-purple-50 dark:bg-purple-900/20 p-2 rounded-lg">
                                                            <p className="text-xs text-purple-600 dark:text-purple-400 mb-1">Tổng tiền HĐ</p>
                                                            <p className="text-sm font-bold text-purple-700 dark:text-purple-300">
                                                                {formatCurrency(tongTien)}
                                                            </p>
                                                        </div>
                                                        <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded-lg">
                                                            <p className="text-xs text-green-600 dark:text-green-400 mb-1">Đã thanh toán</p>
                                                            <p className="text-sm font-bold text-green-700 dark:text-green-300">
                                                                {formatCurrency(daTT)}
                                                            </p>
                                                        </div>
                                                        <div className={`p-2 rounded-lg ${
                                                            conNo > 0
                                                                ? 'bg-red-50 dark:bg-red-900/20'
                                                                : 'bg-gray-50 dark:bg-gray-700/20'
                                                        }`}>
                                                            <p className={`text-xs mb-1 ${
                                                                conNo > 0
                                                                    ? 'text-red-600 dark:text-red-400'
                                                                    : 'text-gray-600 dark:text-gray-400'
                                                            }`}>Còn nợ</p>
                                                            <p className={`text-sm font-bold ${
                                                                conNo > 0
                                                                    ? 'text-red-700 dark:text-red-300'
                                                                    : 'text-gray-700 dark:text-gray-300'
                                                            }`}>
                                                                {formatCurrency(conNo)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {(hopDong['TỪ NGÀY'] || hopDong['ĐẾN NGÀY']) && (
                                                    <div className="col-span-1 sm:col-span-2">
                                                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Thời gian thực hiện</p>
                                                        <p className="text-sm text-gray-700 dark:text-gray-300">
                                                            {formatDate(hopDong['TỪ NGÀY'])} - {formatDate(hopDong['ĐẾN NGÀY'])}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                                <FileText className="h-16 w-16 mx-auto mb-3 opacity-50" />
                                <p className="text-sm font-medium">Chưa có hợp đồng</p>
                                <p className="text-xs mt-1">Chưa có hợp đồng nào được tạo cho khách hàng này</p>
                            </div>
                        )}
                    </div>
                );

            case 'history':
                return (
                    <div className="space-y-4">
                        {(item['LAT'] || item['LONG']) && (
                            <div className="bg-gradient-to-r from-red-50 to-pink-50 dark:from-gray-700/50 dark:to-gray-600/50 p-4 rounded-xl">
                                <h4 className="text-sm font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                    <MapPin className="h-4 w-4 mr-2 text-red-600 dark:text-red-400" />
                                    Vị trí địa lý
                                </h4>
                                <div className="space-y-1">
                                    <Field label="Latitude" value={item['LAT']} />
                                    <Field label="Longitude" value={item['LONG']} />
                                </div>
                            </div>
                        )}

                        {item['LỊCH SỬ'] && (
                            <div className="bg-gradient-to-r from-gray-50 to-slate-50 dark:from-gray-700/50 dark:to-gray-600/50 p-4 rounded-xl">
                                <h4 className="text-sm font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                    <Calendar className="h-4 w-4 mr-2 text-gray-600 dark:text-gray-400" />
                                    Lịch sử hoạt động
                                </h4>
                                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 max-h-60 overflow-y-auto">
                                    <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-mono">
                                        {item['LỊCH SỬ']}
                                    </pre>
                                </div>
                            </div>
                        )}

                        {!item['LỊCH SỬ'] && !item['LAT'] && !item['LONG'] && (
                            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                                <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">Chưa có dữ liệu lịch sử hoặc vị trí</p>
                            </div>
                        )}
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4 overflow-hidden">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-5xl min-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-gray-200 dark:border-gray-700 p-4 gap-3">
                    <div>
                        <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
                            <Building2 className="h-5 w-5 mr-2 text-green-600" />
                            {item['TÊN CÔNG TY']}
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="border-b border-gray-200 dark:border-gray-700 px-2 sm:px-4">
                    <div className="flex overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600">
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center gap-2 px-3 sm:px-4 py-3 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${activeTab === tab.id
                                        ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                                        }`}
                                >
                                    <Icon className="h-4 w-4" />
                                    <span className="hidden sm:inline">{tab.label}</span>
                                    <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Tab Content */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700/30 dark:to-gray-600/30 rounded-xl p-4 sm:p-6">
                        <div className="max-w-4xl mx-auto">
                            {renderTabContent()}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="border-t border-gray-200 dark:border-gray-700 p-4">
                    <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-2">
                        <div className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">
                            ID: {item['ID_KH']} | Ghi nhận: {formatDate(item['NGÀY GHI NHẬN'])}
                        </div>
                        <div className="flex gap-2 justify-end">
                            <button
                                onClick={onClose}
                                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition text-sm font-medium"
                            >
                                Đóng
                            </button>
                            <button
                                onClick={() => onEdit(item)}
                                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition text-sm font-medium shadow-md flex items-center gap-2"
                            >
                                <Edit className="h-4 w-4" />
                                Chỉnh sửa
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default KHTNDetailModal;
