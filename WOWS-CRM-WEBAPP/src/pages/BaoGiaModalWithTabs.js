import React, { useState, useMemo, useEffect, useRef } from "react";
import { X, FileText, DollarSign, Plus, Trash, Save, Wallet } from "lucide-react";

/* ===================== HELPERS ===================== */
const formatDate = (date) => {
  if (!date) return "";
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;

  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
};

const parseNumber = (v) => {
  if (v === null || v === undefined || v === "") return 0;
  if (typeof v === "number") return isNaN(v) ? 0 : v;
  const cleaned = String(v).replace(/[^\d.-]/g, "");
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(parseNumber(amount));

/* ===================== AUTOCOMPLETE ===================== */
function Autocomplete({
  items,
  value,
  onSelect,
  placeholder,
  getKey,
  getDisplay,
  filterFn,
  renderItem,
  maxResults = 50
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const inputRef = useRef(null);

  useEffect(() => {
    if (value) {
      const item = items.find((x) => getKey(x) === value);
      if (item) {
        setSearchTerm(getDisplay(item));
      }
    } else {
      setSearchTerm("");
    }
  }, [value, items, getKey, getDisplay]);

  const filteredList = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    if (!kw) return items.slice(0, maxResults);
    return items.filter((x) => filterFn(x, kw)).slice(0, maxResults);
  }, [items, searchTerm, filterFn, maxResults]);

  const handleSelect = (item) => {
    setSearchTerm(getDisplay(item));
    setShowDropdown(false);
    onSelect(getKey(item));
  };

  const handleInputChange = (e) => {
    setSearchTerm(e.target.value);
    setShowDropdown(true);
    updateDropdownPosition();
  };

  const handleClear = () => {
    setSearchTerm("");
    onSelect("");
    setShowDropdown(false);
  };

  const updateDropdownPosition = () => {
    if (inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width
      });
    }
  };

  const handleFocus = () => {
    setShowDropdown(true);
    updateDropdownPosition();
  };

  return (
    <div className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={handleFocus}
          placeholder={placeholder || "Nhập để tìm kiếm..."}
          className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white pr-8"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showDropdown && filteredList.length > 0 && (
        <div
          className="fixed z-[9999] bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto"
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: `${dropdownPosition.width}px`,
            marginTop: '4px'
          }}
        >
          {filteredList.map((item) => (
            <button
              key={getKey(item)}
              type="button"
              onClick={() => handleSelect(item)}
              className="w-full text-left px-3 py-2 text-sm hover:bg-indigo-50 dark:hover:bg-indigo-900/30 border-b border-gray-100 dark:border-gray-600 last:border-b-0"
            >
              {renderItem(item)}
            </button>
          ))}
        </div>
      )}

      {showDropdown && (
        <div
          className="fixed inset-0 z-[9998]"
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
}

function DmhhAutocomplete({ dmhhList, value, onSelect, placeholder }) {
  return (
    <Autocomplete
      items={dmhhList}
      value={value}
      onSelect={onSelect}
      placeholder={placeholder || "Nhập mã hoặc tên DMHH để tìm..."}
      getKey={(item) => item["Ma_HHDV"]}
      getDisplay={(item) => `${item["Ma_HHDV"]} - ${item["Ten_hang_hoa_Dich_vu"]}`}
      filterFn={(item, keyword) =>
        String(item["Ma_HHDV"] || "").toLowerCase().includes(keyword) ||
        String(item["Ten_hang_hoa_Dich_vu"] || "").toLowerCase().includes(keyword)
      }
      renderItem={(item) => (
        <>
          <div className="font-medium text-gray-900 dark:text-white">
            {item["Ma_HHDV"]} - {item["Ten_hang_hoa_Dich_vu"]}
          </div>
          <div className="text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">
            Giá: {formatCurrency(item["Gia_ban"])} | DVT: {item["DVT"]}
          </div>
        </>
      )}
    />
  );
}

function KhtnAutocomplete({ khtnList, value, onSelect, placeholder }) {
  return (
    <Autocomplete
      items={khtnList}
      value={value}
      onSelect={onSelect}
      placeholder={placeholder || "Nhập mã hoặc tên khách hàng để tìm..."}
      getKey={(item) => item["ID_KH"]}
      getDisplay={(item) => `${item["ID_KH"]} - ${item["TÊN CÔNG TY"]} (${item["TÊN VIẾT TẮT"] || "?"})`}
      filterFn={(item, keyword) =>
        String(item["ID_KH"] || "").toLowerCase().includes(keyword) ||
        String(item["TÊN CÔNG TY"] || "").toLowerCase().includes(keyword) ||
        String(item["TÊN VIẾT TẮT"] || "").toLowerCase().includes(keyword)
      }
      renderItem={(item) => (
        <>
          <div className="font-medium text-gray-900 dark:text-white">
            {item["TÊN CÔNG TY"]}
          </div>
          <div className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
            Mã khách hàng: {item["ID_KH"]} | Tên viết tắt: {item["TÊN VIẾT TẮT"]}
          </div>
        </>
      )}
    />
  );
}

/* ===================== COMPONENT ===================== */
export default function BaoGiaModalWithTabs({
  isEditMode,
  isSubmitting,
  baoGiaList,
  currentBaoGia,
  setCurrentBaoGia,
  lines,
  setLines,
  chiPhiKhacList,
  dieuKienTTList,
  setDieuKienTTList,
  dmhhList,
  khtnList,
  addLine,
  removeLine,
  updateLine,
  onPickDmhh,
  addChiPhiKhac,
  removeChiPhiKhac,
  updateChiPhiKhac,
  onClose,
  onSave,
}) {
  const [activeTab, setActiveTab] = useState(1);

  const kh = useMemo(
    () => khtnList.find((x) => x["ID_KH"] === currentBaoGia["ID_KH_REF"]),
    [khtnList, currentBaoGia]
  );

  // Tổng tiền báo giá (để tính điều kiện thanh toán)
  const tongTien = useMemo(() => parseNumber(currentBaoGia["TỔNG TIỀN"]), [currentBaoGia]);

  const nextIdPreview = useMemo(() => {
    if (isEditMode) return currentBaoGia["ID_BG"] || "";
    const tenVT = kh?.["TÊN VIẾT TẮT"];
    if (!tenVT) return "";
    // Generate next ID based on existing quotes
    const prefix = `BGA-${tenVT}-`;
    const re = new RegExp(`^${prefix}(\\d{4})$`);
    const nums = (baoGiaList || [])
      .map((r) => String(r?.["ID_BG"] || ""))
      .map((id) => {
        const m = id.match(re);
        return m ? parseInt(m[1], 10) : 0;
      });
    const maxNum = nums.length ? Math.max(...nums) : 0;
    return `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
  }, [isEditMode, currentBaoGia, kh, baoGiaList]);

  const handleHeaderChange = (field, value) => {
    // Nếu thay đổi PT ƯU ĐÃI hoặc PT VAT ở header, cập nhật tất cả các dòng chi tiết
    if (field === "PT ƯU ĐÃI" || field === "PT VAT") {
      setLines((prevLines) => {
        const updatedLines = prevLines.map((line) => {
          // Recalculate line with new percentage
          const soLuong = parseNumber(line["SỐ LƯỢNG"]);
          const giaBan = parseNumber(line["Gia_ban"]);
          const ptUuDai = field === "PT ƯU ĐÃI" ? parseNumber(value) : parseNumber(line["PT ƯU ĐÃI"]);
          const ptVat = field === "PT VAT" ? parseNumber(value) : parseNumber(line["PT VAT"]);

          const thanhTien = soLuong * giaBan;
          const tienUuDai = (thanhTien * ptUuDai) / 100;
          const tienSauUuDai = thanhTien - tienUuDai;
          const tienVat = (tienSauUuDai * ptVat) / 100;
          const tienSauVat = tienSauUuDai + tienVat;

          return {
            ...line,
            [field]: value,
            "THÀNH TIỀN": tienSauUuDai,
            "TIỀN SAU VAT": tienSauVat,
          };
        });

        // Recalculate header from lines
        const ttTruocUuDai = updatedLines.reduce((s, l) => s + parseNumber(l["SỐ LƯỢNG"]) * parseNumber(l["Gia_ban"]), 0);
        const ttUuDai = updatedLines.reduce((s, l) => s + (parseNumber(l["SỐ LƯỢNG"]) * parseNumber(l["Gia_ban"]) * parseNumber(l["PT ƯU ĐÃI"]) / 100), 0);
        const ttSauUuDai = ttTruocUuDai - ttUuDai;
        const ttVat = updatedLines.reduce((s, l) => s + parseNumber(l["TIỀN SAU VAT"]) - parseNumber(l["THÀNH TIỀN"]), 0);
        const chiPhiKhac = chiPhiKhacList.reduce((s, c) => s + parseNumber(c["THÀNH TIỀN SAU VAT"]), 0);
        const tongTien = updatedLines.reduce((s, l) => s + parseNumber(l["TIỀN SAU VAT"]), 0) + chiPhiKhac;

        setCurrentBaoGia((prev) => ({
          ...prev,
          [field]: value,
          "TT TRƯỚC ƯU ĐÃI": ttTruocUuDai,
          "TT ƯU ĐÃI": ttUuDai,
          "TT SAU ƯU ĐÃI": ttSauUuDai,
          "TT VAT": ttVat,
          "CHI PHÍ KHÁC": chiPhiKhac,
          "TỔNG TIỀN": tongTien,
        }));

        return updatedLines;
      });
    } else {
      setCurrentBaoGia((prev) => ({ ...prev, [field]: value }));
    }
  };

  // Hàm tính điều kiện thanh toán
  const calcDieuKien = (dk) => {
    const ptThanhToan = Math.max(0, Math.min(100, parseNumber(dk['PT THANH TOÁN'])));
    const tienThanhToan = (tongTien * ptThanhToan) / 100;

    // Tự động tạo nội dung yêu cầu
    const soNgay = dk['THANH TOÁN TRONG VÒNG (NGÀY)'] || '';
    const sauKhi = dk['SAU KHI'] || '';
    let noiDungYeuCau = dk['NỘI DUNG YÊU CẦU'] || '';

    if (soNgay && sauKhi && !dk['_manualEdit']) {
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
    setDieuKienTTList((prev) =>
      prev.map((dk, i) => (i === index ? calcDieuKien({ ...dk, ...patch }) : dk))
    );
  };

  const addDieuKien = () => {
    const idBg = currentBaoGia?.['ID_BG'] || nextIdPreview || '';
    setDieuKienTTList((prev) => [...prev, calcDieuKien({
      'IDDKTT': '',
      'ID_BBGTH': idBg,
      'LẦN THANH TOÁN': '',
      'PT THANH TOÁN': 0,
      'TIỀN THANH TOÁN': 0,
      'THANH TOÁN TRONG VÒNG (NGÀY)': '',
      'SAU KHI': '',
      'NỘI DUNG YÊU CẦU': '',
      'NỘI DUNG THANH TOÁN': '',
    })]);
  };

  const removeDieuKien = (index) => {
    setDieuKienTTList((prev) => prev.filter((_, i) => i !== index));
  };

  // Recalc điều kiện khi tổng tiền thay đổi
  useEffect(() => {
    if (tongTien > 0 && dieuKienTTList.length > 0) {
      setDieuKienTTList((prev) => prev.map(calcDieuKien));
    }
    // eslint-disable-next-line
  }, [tongTien]);

  // auto gợi ý hạn báo giá = +7 ngày (nếu chưa set)
  useEffect(() => {
    if (!currentBaoGia["NGÀY BÁO GIÁ"]) return;
    if (currentBaoGia["THỜI HẠN BÁO GIÁ"]) return;

    const d = new Date(currentBaoGia["NGÀY BÁO GIÁ"]);
    if (isNaN(d.getTime())) return;

    const exp = new Date(d.getTime() + 7 * 24 * 60 * 60 * 1000);
    handleHeaderChange("THỜI HẠN BÁO GIÁ", formatDate(exp));
    // eslint-disable-next-line
  }, [currentBaoGia["NGÀY BÁO GIÁ"]]);

  const tongPhanTramDKTT = useMemo(() => {
    return dieuKienTTList.reduce((sum, dk) => sum + parseNumber(dk['PT THANH TOÁN']), 0);
  }, [dieuKienTTList]);

  const tabs = [
    { id: 1, name: "Thông tin báo giá", icon: FileText },
    { id: 2, name: "Chi tiết hạng mục", icon: FileText },
    { id: 3, name: "Chi phí khác", icon: Wallet },
    { id: 4, name: "Điều kiện thanh toán", icon: DollarSign },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl flex flex-col h-[95vh]">
        {/* header */}
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2 text-indigo-600" />
            {isEditMode ? "Cập nhật báo giá" : "Tạo báo giá mới"}
          </h2>

          <button
            onClick={onClose}
            className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Tab Navigation */}
          <div className="border-b border-gray-200 dark:border-gray-700">
            <div className="flex space-x-1 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors whitespace-nowrap flex items-center gap-2 ${
                      activeTab === tab.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Content */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            {/* TAB 1: Thông tin báo giá */}
            {activeTab === 1 && (
              <div className="space-y-4">
                <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                  Thông tin báo giá
                </h3>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                  <div className="lg:col-span-2">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      Khách hàng *
                    </label>
                    <KhtnAutocomplete
                      khtnList={khtnList}
                      value={currentBaoGia["ID_KH_REF"]}
                      onSelect={(value) => handleHeaderChange("ID_KH_REF", value)}
                      placeholder="Nhập mã hoặc tên khách hàng..."
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      ID_BG
                    </label>
                    <input
                      value={currentBaoGia["ID_BG"] || nextIdPreview || "Chọn khách hàng để sinh mã"}
                      readOnly
                      className="w-full text-sm px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 rounded bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-200"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      Ngày báo giá *
                    </label>
                    <input
                      type="date"
                      value={currentBaoGia["NGÀY BÁO GIÁ"]}
                      onChange={(e) => handleHeaderChange("NGÀY BÁO GIÁ", e.target.value)}
                      className="w-full text-sm px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      Thời hạn báo giá
                    </label>
                    <input
                      type="date"
                      value={currentBaoGia["THỜI HẠN BÁO GIÁ"]}
                      onChange={(e) => handleHeaderChange("THỜI HẠN BÁO GIÁ", e.target.value)}
                      className="w-full text-sm px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      Số buổi hướng dẫn
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={currentBaoGia["SỐ BUỔI"]}
                      onChange={(e) => handleHeaderChange("SỐ BUỔI", e.target.value)}
                      className="w-full text-sm px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                      placeholder="VD: 10"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      PT ƯU ĐÃI (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={parseNumber(currentBaoGia["PT ƯU ĐÃI"])}
                      onChange={(e) => handleHeaderChange("PT ƯU ĐÃI", e.target.value)}
                      className="w-full text-sm px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      PT VAT (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={parseNumber(currentBaoGia["PT VAT"])}
                      onChange={(e) => handleHeaderChange("PT VAT", e.target.value)}
                      className="w-full text-sm px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                      Ghi chú
                    </label>
                    <textarea
                      rows={2}
                      value={currentBaoGia["GHI CHÚ"]}
                      onChange={(e) => handleHeaderChange("GHI CHÚ", e.target.value)}
                      className="w-full text-sm px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white resize-none"
                      placeholder="Nhập ghi chú (nếu có)..."
                    />
                  </div>
                </div>

                {/* Summary */}
                <div className="mt-4 p-4 bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 rounded-lg border border-indigo-200 dark:border-indigo-700">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-sm">
                    <div className="p-2 bg-white dark:bg-gray-700/50 rounded">
                      <div className="text-xs text-gray-600 dark:text-gray-400">TT trước ƯĐ</div>
                      <div className="font-semibold text-gray-900 dark:text-white text-xs">{formatCurrency(currentBaoGia["TT TRƯỚC ƯU ĐÃI"])}</div>
                    </div>
                    <div className="p-2 bg-white dark:bg-gray-700/50 rounded">
                      <div className="text-xs text-gray-600 dark:text-gray-400">TT ưu đãi</div>
                      <div className="font-semibold text-gray-900 dark:text-white text-xs">{formatCurrency(currentBaoGia["TT ƯU ĐÃI"])}</div>
                    </div>
                    <div className="p-2 bg-white dark:bg-gray-700/50 rounded">
                      <div className="text-xs text-gray-600 dark:text-gray-400">TT sau ƯĐ</div>
                      <div className="font-semibold text-gray-900 dark:text-white text-xs">{formatCurrency(currentBaoGia["TT SAU ƯU ĐÃI"])}</div>
                    </div>
                    <div className="p-2 bg-white dark:bg-gray-700/50 rounded">
                      <div className="text-xs text-gray-600 dark:text-gray-400">TT VAT</div>
                      <div className="font-semibold text-gray-900 dark:text-white text-xs">{formatCurrency(currentBaoGia["TT VAT"])}</div>
                    </div>
                    <div className="p-2 bg-white dark:bg-gray-700/50 rounded">
                      <div className="text-xs text-gray-600 dark:text-gray-400">Chi phí khác</div>
                      <div className="font-semibold text-gray-900 dark:text-white text-xs">{formatCurrency(currentBaoGia["CHI PHÍ KHÁC"])}</div>
                    </div>
                    <div className="p-2 bg-indigo-100 dark:bg-indigo-900/40 border-2 border-indigo-300 dark:border-indigo-600 rounded">
                      <div className="text-xs font-medium text-indigo-700 dark:text-indigo-300">Tổng tiền</div>
                      <div className="font-bold text-indigo-900 dark:text-indigo-200 text-xs">{formatCurrency(currentBaoGia["TỔNG TIỀN"])}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Chi tiết hạng mục + Chi phí khác */}
            {activeTab === 2 && (
              <div className="space-y-4">
                {/* Chi tiết hạng mục */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                      Chi tiết hạng mục
                    </h3>
                    <button
                      type="button"
                      onClick={addLine}
                      className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium flex items-center gap-1"
                    >
                      <Plus className="h-4 w-4" />
                      Thêm dòng
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full border-collapse">
                      <thead>
                        <tr className="bg-gray-100 dark:bg-gray-700">
                          <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            HHDV
                          </th>
                          <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            ĐVT
                          </th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            Giá
                          </th>
                          <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            SL
                          </th>
                          <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            ƯĐ %
                          </th>
                          <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            VAT %
                          </th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            Thành tiền
                          </th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            Sau VAT
                          </th>
                          <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            Ghi chú
                          </th>
                          <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            Xóa
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {lines.map((l, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-2 py-2 min-w-[360px] border border-gray-300 dark:border-gray-600">
                              <DmhhAutocomplete
                                dmhhList={dmhhList}
                                value={l["Ma_HHDV_REF"] || ""}
                                onSelect={(value) => onPickDmhh(idx, value)}
                                placeholder="Nhập mã hoặc tên DMHH..."
                              />
                            </td>

                            <td className="px-2 py-2 min-w-[100px] border border-gray-300 dark:border-gray-600">
                              <input
                                value={l["DVT"] || ""}
                                onChange={(e) => updateLine(idx, { DVT: e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                              />
                            </td>

                            <td className="px-2 py-2 min-w-[130px] border border-gray-300 dark:border-gray-600">
                              <input
                                type="number"
                                value={parseNumber(l["Gia_ban"])}
                                onChange={(e) => updateLine(idx, { Gia_ban: e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-right"
                              />
                            </td>

                            <td className="px-2 py-2 min-w-[70px] border border-gray-300 dark:border-gray-600">
                              <input
                                type="number"
                                value={parseNumber(l["SỐ LƯỢNG"])}
                                onChange={(e) => updateLine(idx, { "SỐ LƯỢNG": e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-right"
                              />
                            </td>

                            <td className="px-2 py-2 min-w-[70px] border border-gray-300 dark:border-gray-600">
                              <input
                                type="number"
                                value={parseNumber(l["PT ƯU ĐÃI"])}
                                onChange={(e) => updateLine(idx, { "PT ƯU ĐÃI": e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-right"
                              />
                            </td>

                            <td className="px-2 py-2 min-w-[70px] border border-gray-300 dark:border-gray-600">
                              <input
                                type="number"
                                value={parseNumber(l["PT VAT"])}
                                onChange={(e) => updateLine(idx, { "PT VAT": e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-right"
                              />
                            </td>

                            <td className="px-2 py-2 min-w-[110px] text-right text-sm font-semibold text-gray-800 dark:text-gray-100 border border-gray-300 dark:border-gray-600">
                              {formatCurrency(l["THÀNH TIỀN"])}
                            </td>

                            <td className="px-2 py-2 min-w-[110px] text-right text-sm font-semibold text-gray-800 dark:text-gray-100 border border-gray-300 dark:border-gray-600">
                              {formatCurrency(l["TIỀN SAU VAT"])}
                            </td>

                            <td className="px-2 py-2 min-w-[150px] border border-gray-300 dark:border-gray-600">
                              <input
                                type="text"
                                value={l["GHI CHÚ"] || ""}
                                onChange={(e) => updateLine(idx, { "GHI CHÚ": e.target.value })}
                                placeholder="Nhập ghi chú..."
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                              />
                            </td>

                            <td className="px-2 py-2 text-center border border-gray-300 dark:border-gray-600">
                              <button
                                type="button"
                                onClick={() => removeLine(idx)}
                                className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                                title="Xóa dòng"
                              >
                                <Trash className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Chi phí khác */}
            {activeTab === 3 && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                    Chi phí khác
                  </h3>
                  <button
                    type="button"
                    onClick={addChiPhiKhac}
                    className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium flex items-center gap-1"
                  >
                    <Plus className="h-4 w-4" />
                    Thêm chi phí
                  </button>
                </div>

                {chiPhiKhacList.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    Chưa có chi phí khác. Click "Thêm chi phí" để bắt đầu.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full border-collapse">
                      <thead>
                        <tr className="bg-gray-100 dark:bg-gray-700">
                          <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            Loại phí
                          </th>
                          <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            ĐVT
                          </th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            TT báo giá
                          </th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            % Phí
                          </th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            Thành tiền
                          </th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            VAT %
                          </th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            Sau VAT
                          </th>
                          <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600">
                            Xóa
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {chiPhiKhacList.map((c, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-2 py-2 min-w-[200px] border border-gray-300 dark:border-gray-600">
                              <input
                                list={`loai-phi-list-${idx}`}
                                value={c["LOẠI PHÍ"] || ""}
                                onChange={(e) => {
                                  const newLoaiPhi = e.target.value;
                                  const update = { "LOẠI PHÍ": newLoaiPhi };
                                  if (newLoaiPhi === "Phí duy trì") {
                                    update["PT PHÍ XD BAN ĐẦU"] = 15;
                                    const moduleTotal = lines.reduce((sum, item) => {
                                      const dvt = (item.DVT || '').toLowerCase();
                                      return dvt === 'module' ? sum + parseNumber(item["Gia_ban"]) : sum;
                                    }, 0);
                                    update["TT BÁO GIÁ"] = moduleTotal;
                                  }
                                  updateChiPhiKhac(idx, update);
                                }}
                                placeholder="Chọn hoặc nhập loại phí..."
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                              />
                              <datalist id={`loai-phi-list-${idx}`}>
                                <option value="Phí duy trì" />
                                <option value="Phí Public" />
                              </datalist>
                            </td>

                            <td className="px-2 py-2 min-w-[100px] border border-gray-300 dark:border-gray-600">
                              <input
                                value={c["DVT"] || ""}
                                onChange={(e) => updateChiPhiKhac(idx, { DVT: e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white"
                              />
                            </td>

                            <td className="px-2 py-2 min-w-[140px] border border-gray-300 dark:border-gray-600">
                              <input
                                type="number"
                                value={parseNumber(c["TT BÁO GIÁ"])}
                                onChange={(e) => updateChiPhiKhac(idx, { "TT BÁO GIÁ": e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-right"
                              />
                            </td>

                            <td className="px-2 py-2 min-w-[90px] border border-gray-300 dark:border-gray-600">
                              <input
                                type="number"
                                value={parseNumber(c["PT PHÍ XD BAN ĐẦU"])}
                                onChange={(e) => updateChiPhiKhac(idx, { "PT PHÍ XD BAN ĐẦU": e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-right"
                              />
                            </td>

                            <td className="px-2 py-2 min-w-[140px] text-right text-sm font-semibold text-gray-800 dark:text-gray-100 border border-gray-300 dark:border-gray-600">
                              {formatCurrency(c["THÀNH TIỀN"])}
                            </td>

                            <td className="px-2 py-2 min-w-[90px] border border-gray-300 dark:border-gray-600">
                              <input
                                type="number"
                                value={parseNumber(c["PT VAT"])}
                                onChange={(e) => updateChiPhiKhac(idx, { "PT VAT": e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-800 dark:text-white text-right"
                              />
                            </td>

                            <td className="px-2 py-2 min-w-[140px] text-right text-sm font-semibold text-gray-800 dark:text-gray-100 border border-gray-300 dark:border-gray-600">
                              {formatCurrency(c["THÀNH TIỀN SAU VAT"])}
                            </td>

                            <td className="px-2 py-2 text-center border border-gray-300 dark:border-gray-600">
                              <button
                                type="button"
                                onClick={() => removeChiPhiKhac(idx)}
                                className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                                title="Xóa chi phí"
                              >
                                <Trash className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: Điều kiện thanh toán */}
            {activeTab === 4 && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                    Điều kiện thanh toán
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

                {/* Thông tin tổng quan */}
                <div className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-xl">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">Tổng tiền báo giá:</span>
                      <span className="ml-2 text-teal-700 dark:text-teal-300 font-bold">{formatCurrency(tongTien)}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">Tổng % thanh toán:</span>
                      <span className={`ml-2 font-bold ${
                        tongPhanTramDKTT === 100
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {tongPhanTramDKTT.toFixed(2)}%
                        {tongPhanTramDKTT !== 100 && ' (Chưa đủ 100%)'}
                      </span>
                    </div>
                  </div>
                </div>

                {dieuKienTTList.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    Chưa có điều kiện thanh toán. Click "Thêm điều kiện" để bắt đầu.
                  </div>
                ) : (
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
                        {dieuKienTTList.map((dk, idx) => (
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
                                min="0"
                                max="100"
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
                )}
              </div>
            )}
          </div>
        </div>

        {/* footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 sticky bottom-0 bg-white dark:bg-gray-800 rounded-b-2xl z-10 shadow-lg">
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
            >
              Hủy
            </button>

            <button
              type="button"
              onClick={onSave}
              disabled={isSubmitting}
              className={`px-5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-lg hover:from-indigo-700 hover:to-indigo-800 shadow-md text-sm font-medium flex items-center gap-2 ${
                isSubmitting ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              <Save className="h-4 w-4" />
              {isSubmitting ? "Đang lưu..." : "Lưu báo giá"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
