import React, { useState, useEffect, useRef } from 'react';
import { X, Calendar, FileText, User, Building2, Percent } from 'lucide-react';
import authUtils from '../utils/authUtils';
import { toast } from 'react-toastify';

/* ===================== HELPERS ===================== */
const formatDate = (date) => {
  if (!date) return '';
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

const parseNumber = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return isNaN(value) ? 0 : value;
  const cleaned = String(value).replace(/[^\d.-]/g, '');
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(parseNumber(amount));
};

const normalizeShortName = (s) =>
  String(s || 'KH')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');

const yyMmFromDate = (dateStr) => {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const yy = String(d.getFullYear() % 100).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${yy}.${mm}`; // "25.12"
};

/**
 * SO_HD: HDG-{TVT}-{YY.MM}-{NN}
 * NN: tăng dần theo khách hàng mọi thời điểm (không reset theo YY.MM)
 */
const generateSoHD = (hopDongList, tenVietTatKH, ngayHopDong) => {
  const tvt = normalizeShortName(tenVietTatKH);
  const yymm = yyMmFromDate(ngayHopDong);
  if (!tvt || !yymm) return '';

  // lấy NN max của KH đó, match mọi YY.MM
  const re = new RegExp(`^HDG-${tvt}-\\d{2}\\.\\d{2}-(\\d+)$`);

  const nums = (hopDongList || [])
    .map((r) => String(r?.['SO_HD'] || ''))
    .map((so) => {
      const m = so.match(re);
      return m ? parseInt(m[1], 10) : 0;
    })
    .filter((n) => Number.isFinite(n) && n > 0);

  const next = (nums.length ? Math.max(...nums) : 0) + 1;

  // theo yêu cầu ví dụ "-01" => pad 2 số
  const suffix = String(next).padStart(2, '0');

  return `HDG-${tvt}-${yymm}-${suffix}`;
};

/* ===================== COMPONENT ===================== */
const HopDongModal = ({ baoGia, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    'SO_HD': '',
    'ID_KH_REF': baoGia?.['ID_KH_REF'] || '',
    'ID_BG_REF': baoGia?.['ID_BG'] || '',
    'NGÀY HỢP ĐỒNG': formatDate(new Date()),

    'TT TRƯỚC ƯU ĐÃI': 0,
    'PT ƯU ĐÃI': parseNumber(baoGia?.['PT ƯU ĐÃI']) || 0,
    'TT ƯU ĐÃI': 0,
    'TT SAU ƯU ĐÃI': 0,
    'PT VAT': parseNumber(baoGia?.['PT VAT']) || 0,
    'TT VAT': 0,
    'TT SAU VAT': 0,

    'SỐ BUỔI': parseNumber(baoGia?.['SỐ BUỔI']) || 0,
    'THỜI HẠN': baoGia?.['THỜI HẠN'] || '',
    'CHI PHÍ': parseNumber(baoGia?.['CHI PHÍ']) || 0,

    'NGƯỜI ĐẠI DIỆN': '',
    'CHỨC VỤ': '',
    'THỜI GIAN THỰC HIỆN DỰ KIẾN': '',
    'TỪ NGÀY': '',
    'ĐẾN NGÀY': '',

    'TRẠNG THÁI': 'Mới',
    'TT ĐÃ THANH TOÁN': 0,
    'PHÍ DUY TRÌ HÀNG NĂM': parseNumber(baoGia?.['PHÍ DUY TRÌ']) || 0,
    'PHÍ PUBLIC APP': parseNumber(baoGia?.['PHÍ PUBLIC APP']) || 0,

    'TỔNG TOÀN BỘ TIỀN': 0
  });

  const [chiTietBaoGia, setChiTietBaoGia] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [khachHang, setKhachHang] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // để không auto-ghi đè nếu user tự sửa SO_HD
  const soHdTouchedRef = useRef(false);

  /* ---------- LOAD INITIAL ---------- */
  useEffect(() => {
    loadInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- AUTO FILL NGƯỜI ĐẠI DIỆN, CHỨC VỤ TỪ KHTN ---------- */
  useEffect(() => {
    if (khachHang && !formData['NGƯỜI ĐẠI DIỆN']) {
      setFormData((prev) => ({
        ...prev,
        'NGƯỜI ĐẠI DIỆN': khachHang['NGƯỜI ĐẠI DIỆN'] || '',
        'CHỨC VỤ': khachHang['CHỨC VỤ'] || ''
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [khachHang]);

  /* ---------- AUTO CALC ĐẾN NGÀY = TỪ NGÀY + THỜI GIAN THỰC HIỆN (tháng) ---------- */
  useEffect(() => {
    const tuNgay = formData['TỪ NGÀY'];
    const thangThucHien = parseNumber(formData['THỜI GIAN THỰC HIỆN DỰ KIẾN']);
    if (tuNgay && thangThucHien > 0) {
      const d = new Date(tuNgay);
      if (!isNaN(d.getTime())) {
        d.setMonth(d.getMonth() + thangThucHien);
        setFormData((prev) => ({ ...prev, 'ĐẾN NGÀY': formatDate(d) }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData['TỪ NGÀY'], formData['THỜI GIAN THỰC HIỆN DỰ KIẾN']]);

  /* ---------- RECALC TOTALS ---------- */
  useEffect(() => {
    calculateTotals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedItems, formData['PT ƯU ĐÃI'], formData['PT VAT']]);

  /* ---------- AUTO GENERATE SO_HD (khi có KH + ngày HĐ) ---------- */
  useEffect(() => {
    if (!khachHang?.['TÊN VIẾT TẮT']) return;
    if (!formData['NGÀY HỢP ĐỒNG']) return;

    // chỉ auto fill nếu user chưa tự sửa
    if (soHdTouchedRef.current) return;

    generateSoHopDong(khachHang['TÊN VIẾT TẮT'], formData['NGÀY HỢP ĐỒNG']);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [khachHang, formData['NGÀY HỢP ĐỒNG']]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      // Load thông tin khách hàng
      const khachHangData = await authUtils.apiRequest('KHTN', 'Find', {
        Properties: {
          Locale: 'vi-VN',
          Timezone: 'Asia/Ho_Chi_Minh',
          Selector: `Filter(KHTN, [ID_KH] = "${baoGia?.['ID_KH_REF']}")`
        }
      });

      if (khachHangData && khachHangData.length > 0) {
        setKhachHang(khachHangData[0]);
      }

      // Load chi tiết báo giá
      const chiTiet = await authUtils.apiRequest('CHITIET_BAOGIA', 'Find', {
        Properties: {
          Locale: 'vi-VN',
          Timezone: 'Asia/Ho_Chi_Minh',
          Selector: `Filter(CHITIET_BAOGIA, [ID_BG_REF] = "${baoGia?.['ID_BG']}")`
        }
      });

      if (Array.isArray(chiTiet)) {
        setChiTietBaoGia(chiTiet);
        setSelectedItems(chiTiet.map((_, index) => index)); // mặc định chọn tất cả
      }
    } catch (error) {
      console.error('Lỗi khi tải dữ liệu:', error);
      toast.error('Không thể tải dữ liệu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  /* ---------- GENERATE SO_HD: HDG-{TVT}-{YY.MM}-{NN} ---------- */
  const generateSoHopDong = async (tenVietTatKH, ngayHopDong) => {
    try {
      const hopDongList = await authUtils.apiRequest('HOPDONG', 'Find', {});
      const soHD = generateSoHD(hopDongList, tenVietTatKH, ngayHopDong);

      if (!soHD) {
        toast.error('Không thể tạo số hợp đồng (thiếu ngày hợp đồng hoặc tên viết tắt KH)');
        return;
      }

      setFormData((prev) => ({ ...prev, 'SO_HD': soHD }));
    } catch (error) {
      console.error('Lỗi khi tạo số hợp đồng:', error);
      toast.error('Không thể tạo số hợp đồng. Vui lòng thử lại.');
    }
  };

  const calculateTotals = () => {
    const selectedChiTiet = chiTietBaoGia.filter((_, index) => selectedItems.includes(index));

    const tongTruocUuDai = selectedChiTiet.reduce((sum, item) => sum + parseNumber(item['THÀNH TIỀN']), 0);

    const ptUuDai = parseNumber(formData['PT ƯU ĐÃI']);
    const tienUuDai = tongTruocUuDai * ptUuDai / 100;
    const tongSauUuDai = tongTruocUuDai - tienUuDai;

    const ptVat = parseNumber(formData['PT VAT']);
    const tienVat = tongSauUuDai * ptVat / 100;
    const tongSauVat = tongSauUuDai + tienVat;

    setFormData((prev) => ({
      ...prev,
      'TT TRƯỚC ƯU ĐÃI': tongTruocUuDai,
      'TT ƯU ĐÃI': tienUuDai,
      'TT SAU ƯU ĐÃI': tongSauUuDai,
      'TT VAT': tienVat,
      'TT SAU VAT': tongSauVat,
      'TỔNG TOÀN BỘ TIỀN': tongSauVat
    }));
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toggleItemSelection = (index) => {
    setSelectedItems((prev) => (prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData['SO_HD']) return toast.error('Vui lòng nhập số hợp đồng');
    if (!formData['NGÀY HỢP ĐỒNG']) return toast.error('Vui lòng chọn ngày hợp đồng');
    if (selectedItems.length === 0) return toast.error('Vui lòng chọn ít nhất một hàng hóa/dịch vụ');

    setIsSubmitting(true);
    try {
      // 1) Tạo hợp đồng
      await authUtils.apiRequest('HOPDONG', 'Add', { Rows: [formData] });

      // 2) Tạo phụ lục hợp đồng
      const phuLucData = chiTietBaoGia
        .filter((_, index) => selectedItems.includes(index))
        .map((item, idx) => {
          const thanhTien = parseNumber(item['THÀNH TIỀN']);

          const ptUuDai = parseNumber(formData['PT ƯU ĐÃI']);
          const tienUuDai = thanhTien * ptUuDai / 100;
          const tienSauUuDai = thanhTien - tienUuDai;

          const ptVat = parseNumber(formData['PT VAT']);
          const tienVat = tienSauUuDai * ptVat / 100;
          const tienSauVat = tienSauUuDai + tienVat;

          return {
            'ID_PLHD': `${formData['SO_HD']}_${String(idx + 1).padStart(3, '0')}`,
            'SO_HD_REF': formData['SO_HD'],
            'ID_KH_REF': formData['ID_KH_REF'],
            'NGÀY PHỤ LỤC': formData['NGÀY HỢP ĐỒNG'],
            'SỐ PHỤ LỤC': `PL-${String(idx + 1).padStart(2, '0')}`,

            'ID_BBGTH_REF': item['ID_CT_BG'] || '',
            'Ma_HHDV_REF': item['Ma_HHDV_REF'] || '',
            'Ten_hang_hoa_Dich_vu': item['Ten_hang_hoa_Dich_vu'] || '',
            'Thong_tin_chi_tiet': item['Thong_tin_chi_tiet'] || '',
            'DVT': item['DVT'] || '',
            'Gia_ban': parseNumber(item['Gia_ban']),
            'SỐ LƯỢNG': parseNumber(item['SỐ LƯỢNG']),
            'THÀNH TIỀN': thanhTien,

            'PT ƯU ĐÃI': ptUuDai,
            'TIỀN ƯU ĐÃI': tienUuDai,
            'TIỀN SAU ƯU ĐÃI': tienSauUuDai,

            'PT VAT': ptVat,
            'TIỀN VAT': tienVat,
            'TIỀN SAU VAT': tienSauVat,

            'THỜI GIAN THỰC HIỆN': formData['THỜI GIAN THỰC HIỆN DỰ KIẾN'] || '',
            'NGÀY BẮT ĐẦU': formData['TỪ NGÀY'] || '',
            'GHI CHÚ': ''
          };
        });

      await authUtils.apiRequest('PHULUC_HOPDONG', 'Add', { Rows: phuLucData });

      toast.success('Lên hợp đồng thành công!');
      onSuccess && onSuccess();
      onClose();
    } catch (error) {
      console.error('Lỗi khi lưu hợp đồng:', error);
      toast.error('Không thể lưu hợp đồng. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2 text-blue-600" />
            Lên hợp đồng từ báo giá {baoGia?.['ID_BG']}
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
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Thông tin khách hàng */}
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
                  <Building2 className="h-4 w-4 mr-2" />
                  Thông tin khách hàng
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Tên công ty: </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {khachHang?.['TÊN CÔNG TY'] || '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Mã KH: </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formData['ID_KH_REF']}
                    </span>
                  </div>
                </div>
              </div>

              {/* Thông tin hợp đồng */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Số hợp đồng <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData['SO_HD']}
                    onChange={(e) => {
                      soHdTouchedRef.current = true;
                      handleInputChange('SO_HD', e.target.value);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                  {!soHdTouchedRef.current && (
                    <div className="text-xs text-gray-500 mt-1">
                      Mã tự sinh theo: HDG-TVT-YY.MM-NN
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Ngày hợp đồng <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="date"
                      value={formData['NGÀY HỢP ĐỒNG']}
                      onChange={(e) => handleInputChange('NGÀY HỢP ĐỒNG', e.target.value)}
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Trạng thái
                  </label>
                  <select
                    value={formData['TRẠNG THÁI']}
                    onChange={(e) => handleInputChange('TRẠNG THÁI', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  >
                    <option value="Mới">Mới</option>
                    <option value="Đang thực hiện">Đang thực hiện</option>
                    <option value="Hoàn thành">Hoàn thành</option>
                    <option value="Hủy">Hủy</option>
                  </select>
                </div>
              </div>

              {/* Thông tin bổ sung */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Người đại diện
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      value={formData['NGƯỜI ĐẠI DIỆN']}
                      onChange={(e) => handleInputChange('NGƯỜI ĐẠI DIỆN', e.target.value)}
                      placeholder="Nhập tên người đại diện..."
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Chức vụ
                  </label>
                  <input
                    type="text"
                    value={formData['CHỨC VỤ']}
                    onChange={(e) => handleInputChange('CHỨC VỤ', e.target.value)}
                    placeholder="Nhập chức vụ..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                </div>
              </div>

              {/* Thời gian thực hiện */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Thời gian thực hiện (tháng)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={parseNumber(formData['THỜI GIAN THỰC HIỆN DỰ KIẾN'])}
                    onChange={(e) => handleInputChange('THỜI GIAN THỰC HIỆN DỰ KIẾN', parseFloat(e.target.value) || 0)}
                    placeholder="Số tháng"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Từ ngày
                  </label>
                  <input
                    type="date"
                    value={formData['TỪ NGÀY']}
                    onChange={(e) => handleInputChange('TỪ NGÀY', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Đến ngày (tự tính)
                  </label>
                  <input
                    type="date"
                    value={formData['ĐẾN NGÀY']}
                    readOnly
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-600 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Số buổi
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={parseNumber(formData['SỐ BUỔI'])}
                    onChange={(e) => handleInputChange('SỐ BUỔI', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                </div>
              </div>

              {/* Thêm các trường khác */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Thời hạn
                  </label>
                  <input
                    type="text"
                    value={formData['THỜI HẠN']}
                    onChange={(e) => handleInputChange('THỜI HẠN', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Chi phí
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={parseNumber(formData['CHI PHÍ'])}
                    onChange={(e) => handleInputChange('CHI PHÍ', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Phí duy trì hàng năm
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={parseNumber(formData['PHÍ DUY TRÌ HÀNG NĂM'])}
                    onChange={(e) => handleInputChange('PHÍ DUY TRÌ HÀNG NĂM', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Phí Public App
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={parseNumber(formData['PHÍ PUBLIC APP'])}
                    onChange={(e) => handleInputChange('PHÍ PUBLIC APP', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                </div>
              </div>

              {/* Phần tính tiền */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    <Percent className="inline h-4 w-4 mr-1" />
                    Phần trăm ưu đãi (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={formData['PT ƯU ĐÃI']}
                    onChange={(e) => handleInputChange('PT ƯU ĐÃI', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    <Percent className="inline h-4 w-4 mr-1" />
                    Phần trăm VAT (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={formData['PT VAT']}
                    onChange={(e) => handleInputChange('PT VAT', parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                  />
                </div>
              </div>

              {/* Chi tiết hàng hóa dịch vụ */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Chi tiết hàng hóa dịch vụ (Chọn các mục cần đưa vào hợp đồng)
                </h3>
                <div className="border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-12">
                            <input
                              type="checkbox"
                              checked={selectedItems.length === chiTietBaoGia.length && chiTietBaoGia.length > 0}
                              onChange={() => {
                                if (selectedItems.length === chiTietBaoGia.length) setSelectedItems([]);
                                else setSelectedItems(chiTietBaoGia.map((_, idx) => idx));
                              }}
                              className="rounded border-gray-300"
                            />
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Tên hàng hóa/Dịch vụ
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            ĐVT
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Số lượng
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Đơn giá
                          </th>
                          <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Thành tiền
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {chiTietBaoGia.map((item, index) => (
                          <tr
                            key={index}
                            className={selectedItems.includes(index) ? 'bg-blue-50 dark:bg-blue-900/20' : ''}
                          >
                            <td className="px-3 py-2 whitespace-nowrap">
                              <input
                                type="checkbox"
                                checked={selectedItems.includes(index)}
                                onChange={() => toggleItemSelection(index)}
                                className="rounded border-gray-300"
                              />
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-900 dark:text-white">
                              {item['Ten_hang_hoa_Dich_vu']}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-900 dark:text-white">
                              {item['DVT']}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-900 dark:text-white text-right">
                              {parseNumber(item['SỐ LƯỢNG']).toLocaleString('vi-VN')}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-900 dark:text-white text-right">
                              {formatCurrency(item['Gia_ban'])}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-900 dark:text-white text-right font-medium">
                              {formatCurrency(item['THÀNH TIỀN'])}
                            </td>
                          </tr>
                        ))}
                        {!chiTietBaoGia.length && (
                          <tr>
                            <td colSpan={6} className="px-3 py-6 text-center text-sm text-gray-500">
                              Không có chi tiết báo giá
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Tổng tiền */}
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Tổng trước ưu đãi:</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(formData['TT TRƯỚC ƯU ĐÃI'])}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Ưu đãi ({formData['PT ƯU ĐÃI']}%):
                  </span>
                  <span className="font-medium text-red-600 dark:text-red-400">
                    - {formatCurrency(formData['TT ƯU ĐÃI'])}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Tổng sau ưu đãi:</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(formData['TT SAU ƯU ĐÃI'])}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    VAT ({formData['PT VAT']}%):
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(formData['TT VAT'])}
                  </span>
                </div>
                <div className="border-t border-gray-300 dark:border-gray-600 pt-2 mt-2">
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-900 dark:text-white">
                      Tổng cộng:
                    </span>
                    <span className="font-bold text-lg text-blue-600 dark:text-blue-400">
                      {formatCurrency(formData['TỔNG TOÀN BỘ TIỀN'])}
                    </span>
                  </div>
                </div>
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
              disabled={isSubmitting || loading || selectedItems.length === 0}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition text-sm font-medium shadow-md flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Đang lưu...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4 mr-2" />
                  Tạo hợp đồng
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HopDongModal;
