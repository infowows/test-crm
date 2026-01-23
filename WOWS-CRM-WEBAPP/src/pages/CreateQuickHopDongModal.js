import React, { useState, useEffect, useRef } from 'react';
import { X, Calendar, FileText, User, Building2 } from 'lucide-react';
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
  return `${yy}.${mm}`;
};

const generateSoHD = (hopDongList, tenVietTatKH, ngayHopDong) => {
  const tvt = normalizeShortName(tenVietTatKH);
  const yymm = yyMmFromDate(ngayHopDong);
  if (!tvt || !yymm) return '';

  const re = new RegExp(`^HDG-${tvt}-\\d{2}\\.\\d{2}-(\\d+)$`);

  const nums = (hopDongList || [])
    .map((r) => String(r?.['SO_HD'] || ''))
    .map((so) => {
      const m = so.match(re);
      return m ? parseInt(m[1], 10) : 0;
    })
    .filter((n) => Number.isFinite(n) && n > 0);

  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  const suffix = String(next).padStart(2, '0');

  return `HDG-${tvt}-${yymm}-${suffix}`;
};

/* ===================== COMPONENT ===================== */
const CreateQuickHopDongModal = ({ khachHang, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const soHdTouchedRef = useRef(false);

  const [formData, setFormData] = useState({
    'SO_HD': '',
    'ID_KH_REF': khachHang?.['ID_KH'] || '',
    'NGÀY HỢP ĐỒNG': formatDate(new Date()),
    'NGƯỜI ĐẠI DIỆN': khachHang?.['NGƯỜI ĐẠI DIỆN'] || '',
    'CHỨC VỤ': khachHang?.['CHỨC VỤ'] || '',
    'TRẠNG THÁI': 'Mới'
  });

  /* ---------- AUTO GENERATE SO_HD (khi có KH + ngày HĐ) ---------- */
  useEffect(() => {
    if (!khachHang?.['TÊN VIẾT TẮT']) return;
    if (!formData['NGÀY HỢP ĐỒNG']) return;
    if (soHdTouchedRef.current) return;

    generateSoHopDong(khachHang['TÊN VIẾT TẮT'], formData['NGÀY HỢP ĐỒNG']);
    // eslint-disable-next-line
  }, [khachHang, formData['NGÀY HỢP ĐỒNG']]);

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

  const handleSave = async () => {
    if (!formData['SO_HD']) return toast.error('Thiếu số hợp đồng');
    if (!formData['ID_KH_REF']) return toast.error('Thiếu khách hàng');
    if (!formData['NGÀY HỢP ĐỒNG']) return toast.error('Thiếu ngày hợp đồng');

    setLoading(true);
    try {
      await authUtils.apiRequest('HOPDONG', 'Add', { Rows: [formData] });
      toast.success('Tạo hợp đồng thành công! Bạn có thể thêm phụ lục cho hợp đồng này.');
      onSuccess && onSuccess();
      onClose();
    } catch (e) {
      console.error(e);
      toast.error('Không thể tạo hợp đồng');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2 text-purple-600" />
            Tạo hợp đồng mới (thông tin cơ bản)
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
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 text-sm text-blue-800 dark:text-blue-200">
            <p className="font-medium">Lưu ý:</p>
            <p>Bạn đang tạo hợp đồng cơ bản. Sau khi tạo, bạn có thể thêm phụ lục hợp đồng từ báo giá.</p>
          </div>

          {/* Thông tin khách hàng */}
          <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg border border-gray-200 dark:border-gray-600">
            <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center">
              <Building2 className="h-4 w-4 mr-1" />
              Khách hàng *
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-gray-600 dark:text-gray-400">Mã KH: </span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {khachHang?.['ID_KH'] || '-'}
                </span>
              </div>
              <div>
                <span className="text-gray-600 dark:text-gray-400">Tên công ty: </span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {khachHang?.['TÊN CÔNG TY'] || '-'}
                </span>
              </div>
              <div>
                <span className="text-gray-600 dark:text-gray-400">Người đại diện: </span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {khachHang?.['NGƯỜI ĐẠI DIỆN'] || '-'}
                </span>
              </div>
              <div>
                <span className="text-gray-600 dark:text-gray-400">Số điện thoại: </span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {khachHang?.['SDT NGƯỜI ĐẠI DIỆN'] || '-'}
                </span>
              </div>
            </div>
          </div>

          {/* Form fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Số hợp đồng *
              </label>
              <input
                value={formData['SO_HD']}
                onChange={(e) => {
                  soHdTouchedRef.current = true;
                  setFormData((prev) => ({ ...prev, 'SO_HD': e.target.value }));
                }}
                className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                placeholder="Tự động sinh hoặc nhập thủ công"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Ngày hợp đồng *
              </label>
              <input
                type="date"
                value={formData['NGÀY HỢP ĐỒNG']}
                onChange={(e) => setFormData((prev) => ({ ...prev, 'NGÀY HỢP ĐỒNG': e.target.value }))}
                className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Người đại diện
              </label>
              <input
                value={formData['NGƯỜI ĐẠI DIỆN'] || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, 'NGƯỜI ĐẠI DIỆN': e.target.value }))}
                className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Chức vụ
              </label>
              <input
                value={formData['CHỨC VỤ'] || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, 'CHỨC VỤ': e.target.value }))}
                className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Trạng thái
              </label>
              <select
                value={formData['TRẠNG THÁI']}
                onChange={(e) => setFormData((prev) => ({ ...prev, 'TRẠNG THÁI': e.target.value }))}
                className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              >
                <option value="Mới">Mới</option>
                <option value="Đang thực hiện">Đang thực hiện</option>
                <option value="Hoàn thành">Hoàn thành</option>
                <option value="Hủy">Hủy</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex justify-end gap-2">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
            >
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={loading || !formData['SO_HD'] || !formData['ID_KH_REF']}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-700 hover:to-purple-800 shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Đang lưu...' : 'Tạo hợp đồng'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateQuickHopDongModal;
