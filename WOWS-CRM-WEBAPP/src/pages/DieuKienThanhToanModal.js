import React, { useState, useEffect } from 'react';
import { X, Plus, Trash, Save, DollarSign } from 'lucide-react';
import authUtils from '../utils/authUtils';
import { toast } from 'react-toastify';

/* ===================== HELPERS ===================== */
const parseNumber = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return isNaN(value) ? 0 : value;
  const cleaned = String(value).replace(/[^\d.-]/g, '');
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
};

const clampPercent = (v) => {
  const n = parseNumber(v);
  return Math.max(0, Math.min(100, n));
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(parseNumber(amount));
};

const emptyDieuKien = (idBgRef = '') => ({
  'IDDKTT': '',
  'ID_BBGTH': idBgRef,
  'LẦN THANH TOÁN': '',
  'PT THANH TOÁN': 0,
  'TIỀN THANH TOÁN': 0,
  'THANH TOÁN TRONG VÒNG (NGÀY)': '',
  'SAU KHI': '',
  'NỘI DUNG YÊU CẦU': '',
  'NỘI DUNG THANH TOÁN': '',
});

const generateIdDKTT = (idBg, index0) => `${idBg}_DKTT_${index0 + 1}`;

/* ===================== COMPONENT ===================== */
const DieuKienThanhToanModal = ({ baoGia, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [dieuKienList, setDieuKienList] = useState([]);
  const tongTien = parseNumber(baoGia?.['TỔNG TIỀN']) || 0;

  // Load điều kiện thanh toán hiện có
  useEffect(() => {
    loadDieuKienTT();
    // eslint-disable-next-line
  }, []);

  const loadDieuKienTT = async () => {
    try {
      setLoading(true);
      const idBg = baoGia?.['ID_BG'];
      if (!idBg) return;

      const res = await authUtils.apiRequest('DKTT_BG', 'Find', {
        Properties: {
          Locale: 'vi-VN',
          Timezone: 'Asia/Ho_Chi_Minh',
          Selector: `Filter(DKTT_BG, [ID_BBGTH] = "${idBg}")`,
        },
      });

      if (res && res.length > 0) {
        setDieuKienList(res.map(calcDieuKien));
      } else {
        // Nếu chưa có, khởi tạo 1 dòng mẫu
        setDieuKienList([calcDieuKien(emptyDieuKien(idBg))]);
      }
    } catch (error) {
      console.error('Lỗi khi load điều kiện thanh toán:', error);
      toast.error('Không thể tải điều kiện thanh toán');
    } finally {
      setLoading(false);
    }
  };

  const calcDieuKien = (dk) => {
    const ptThanhToan = clampPercent(dk['PT THANH TOÁN']);
    const tienThanhToan = (tongTien * ptThanhToan) / 100;

    // Tự động tạo nội dung yêu cầu
    const soNgay = dk['THANH TOÁN TRONG VÒNG (NGÀY)'] || '';
    const sauKhi = dk['SAU KHI'] || '';
    let noiDungYeuCau = dk['NỘI DUNG YÊU CẦU'] || '';

    // Chỉ tự động tạo nếu có đủ thông tin và chưa có nội dung tùy chỉnh
    if (soNgay && sauKhi) {
      noiDungYeuCau = `Thanh toán trong vòng ${soNgay} ngày sau khi ${sauKhi}`;
    }

    return {
      ...dk,
      'PT THANH TOÁN': ptThanhToan,
      'TIỀN THANH TOÁN': tienThanhToan,
      'NỘI DUNG YÊU CẦU': noiDungYeuCau,
    };
  };

  const updateDieuKien = (index, patch) => {
    setDieuKienList((prev) =>
      prev.map((dk, i) => (i === index ? calcDieuKien({ ...dk, ...patch }) : dk))
    );
  };

  const addDieuKien = () => {
    const idBg = baoGia?.['ID_BG'] || '';
    setDieuKienList((prev) => [...prev, calcDieuKien(emptyDieuKien(idBg))]);
  };

  const removeDieuKien = (index) => {
    setDieuKienList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      const idBg = baoGia?.['ID_BG'];
      if (!idBg) {
        toast.error('Không tìm thấy ID báo giá');
        return;
      }

      // Validate: chỉ lưu những dòng có nội dung
      const validDieuKien = dieuKienList
        .map(calcDieuKien)
        .filter((dk) => String(dk['LẦN THANH TOÁN'] || '').trim());

      // Xóa điều kiện cũ
      const oldDieuKien = await authUtils.apiRequest('DKTT_BG', 'Find', {
        Properties: {
          Locale: 'vi-VN',
          Timezone: 'Asia/Ho_Chi_Minh',
          Selector: `Filter(DKTT_BG, [ID_BBGTH] = "${idBg}")`,
        },
      });

      if (oldDieuKien && oldDieuKien.length > 0) {
        await authUtils.apiRequest('DKTT_BG', 'Delete', {
          Properties: { Locale: 'vi-VN', Timezone: 'Asia/Ho_Chi_Minh' },
          Rows: oldDieuKien.map((x) => ({ IDDKTT: x.IDDKTT })),
        });
      }

      // Thêm điều kiện mới
      if (validDieuKien.length > 0) {
        const dieuKienToSave = validDieuKien.map((dk, idx) => ({
          ...dk,
          'ID_BBGTH': idBg,
          'IDDKTT': generateIdDKTT(idBg, idx),
        }));

        await authUtils.apiRequest('DKTT_BG', 'Add', {
          Properties: { Locale: 'vi-VN', Timezone: 'Asia/Ho_Chi_Minh' },
          Rows: dieuKienToSave,
        });
      }

      toast.success('Lưu điều kiện thanh toán thành công!');
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Lỗi khi lưu điều kiện thanh toán:', error);
      toast.error('Có lỗi khi lưu điều kiện thanh toán');
    } finally {
      setLoading(false);
    }
  };

  const tongPhanTram = dieuKienList.reduce((sum, dk) => sum + parseNumber(dk['PT THANH TOÁN']), 0);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <DollarSign className="h-5 w-5 mr-2 text-teal-600" />
            Điều kiện thanh toán - {baoGia?.['ID_BG']}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Thông tin báo giá */}
          <div className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div>
                <span className="font-semibold text-gray-700 dark:text-gray-300">Mã báo giá:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{baoGia?.['ID_BG']}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-700 dark:text-gray-300">Khách hàng:</span>
                <span className="ml-2 text-gray-900 dark:text-white">{baoGia?.['ID_KH_REF']}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-700 dark:text-gray-300">Tổng tiền:</span>
                <span className="ml-2 text-teal-700 dark:text-teal-300 font-bold">{formatCurrency(tongTien)}</span>
              </div>
            </div>
          </div>

          {/* Nút thêm điều kiện */}
          <div className="flex justify-between items-center">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white">
              Danh sách điều kiện thanh toán
            </h3>
            <button
              type="button"
              onClick={addDieuKien}
              className="px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm font-medium flex items-center gap-1"
            >
              <Plus className="h-4 w-4" />
              Thêm điều kiện
            </button>
          </div>

          {/* Bảng điều kiện thanh toán */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">
                    Lần TT
                  </th>
                  <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">
                    % TT
                  </th>
                  <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">
                    Tiền TT
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">
                    TT trong vòng (ngày)
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">
                    Sau khi
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">
                    Nội dung yêu cầu
                  </th>
                  <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">
                    Nội dung TT
                  </th>
                  <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200">
                    Xóa
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {dieuKienList.map((dk, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                    <td className="px-2 py-2 min-w-[80px]">
                      <input
                        type="text"
                        value={dk['LẦN THANH TOÁN'] || ''}
                        onChange={(e) => updateDieuKien(idx, { 'LẦN THANH TOÁN': e.target.value })}
                        placeholder="VD: Lần 1..."
                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                      />
                    </td>
                    <td className="px-2 py-2 min-w-[80px] text-right">
                      <input
                        type="number"
                        value={parseNumber(dk['PT THANH TOÁN'])}
                        onChange={(e) => updateDieuKien(idx, { 'PT THANH TOÁN': e.target.value })}
                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                      />
                    </td>
                    <td className="px-2 py-2 min-w-[140px] text-right text-xs font-semibold text-teal-700 dark:text-teal-300">
                      {formatCurrency(dk['TIỀN THANH TOÁN'])}
                    </td>
                    <td className="px-2 py-2 min-w-[90px]">
                      <input
                        type="text"
                        value={dk['THANH TOÁN TRONG VÒNG (NGÀY)'] || ''}
                        onChange={(e) => updateDieuKien(idx, { 'THANH TOÁN TRONG VÒNG (NGÀY)': e.target.value })}
                        placeholder="VD: 7"
                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                      />
                    </td>
                    <td className="px-2 py-2 min-w-[200px]">
                      <textarea
                        rows={2}
                        value={dk['SAU KHI'] || ''}
                        onChange={(e) => updateDieuKien(idx, { 'SAU KHI': e.target.value })}
                        placeholder="VD: Ký hợp đồng"
                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white resize-y"
                      />
                    </td>
                    <td className="px-2 py-2 min-w-[250px]">
                      <textarea
                        rows={2}
                        value={dk['NỘI DUNG YÊU CẦU'] || ''}
                        readOnly
                        placeholder="Tự động tạo..."
                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 resize-none cursor-not-allowed"
                        title="Nội dung này được tự động tạo từ 'TT trong vòng (ngày)' và 'Sau khi'"
                      />
                    </td>
                    <td className="px-2 py-2 min-w-[200px]">
                      <textarea
                        rows={2}
                        value={dk['NỘI DUNG THANH TOÁN'] || ''}
                        onChange={(e) => updateDieuKien(idx, { 'NỘI DUNG THANH TOÁN': e.target.value })}
                        placeholder="Nội dung thanh toán..."
                        className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white resize-none"
                      />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => removeDieuKien(idx)}
                        className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
                        title="Xóa điều kiện"
                      >
                        <Trash className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tổng kết */}
          <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
            <div className="flex justify-between items-center text-sm">
              <span className="font-semibold text-gray-700 dark:text-gray-300">Tổng % thanh toán:</span>
              <span
                className={`font-bold ${
                  tongPhanTram === 100
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {tongPhanTram.toFixed(2)}%
                {tongPhanTram !== 100 && ' (Chưa đủ 100%)'}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className={`px-5 py-2 bg-gradient-to-r from-teal-600 to-teal-700 text-white rounded-lg hover:from-teal-700 hover:to-teal-800 shadow-md text-sm font-medium flex items-center gap-2 ${
                loading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <Save className="h-4 w-4" />
              {loading ? 'Đang lưu...' : 'Lưu điều kiện'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DieuKienThanhToanModal;
