import React, { useEffect, useMemo, useCallback, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus, Edit, Trash, Search, Filter, X, RefreshCw, Download, FileText,
  Calendar, Building2, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Eye, Printer, DollarSign,
  ArrowUpDown, ArrowUp, ArrowDown
} from "lucide-react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import * as XLSX from "xlsx";
import authUtils from "../utils/authUtils";
import HopDongPaymentHistoryModal from "./HopDongPaymentHistoryModal";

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

const formatDisplayDate = (date) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return typeof date === "string" ? date : "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const y = d.getFullYear();
  return `${dd}/${mm}/${y}`;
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

const debounce = (func, wait) => {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

const escapeHtml = (text) => {
  if (!text) return "";
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return String(text).replace(/[&<>"']/g, (m) => map[m]);
};

const numberToWords = (num) => {
  if (num === 0) return "không";
  const ones = ["", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
  const units = ["", "nghìn", "triệu", "tỷ"];

  const readBlock = (n) => {
    const hundreds = Math.floor(n / 100);
    const tens = Math.floor((n % 100) / 10);
    const ones_digit = n % 10;
    let result = "";

    if (hundreds > 0) result += ones[hundreds] + " trăm ";
    if (tens > 1) {
      result += ones[tens] === "một" ? "mười " : ones[tens] + " mươi ";
      if (ones_digit === 1) result += "mốt ";
      else if (ones_digit === 5 && tens > 0) result += "lăm ";
      else if (ones_digit > 0) result += ones[ones_digit] + " ";
    } else if (tens === 1) {
      result += "mười ";
      if (ones_digit === 5) result += "lăm ";
      else if (ones_digit > 0) result += ones[ones_digit] + " ";
    } else if (tens === 0 && hundreds > 0 && ones_digit > 0) {
      result += "lẻ " + ones[ones_digit] + " ";
    } else if (ones_digit > 0) {
      result += ones[ones_digit] + " ";
    }
    return result.trim();
  };

  let result = "";
  let unitIndex = 0;
  while (num > 0) {
    const block = num % 1000;
    if (block > 0) {
      const blockText = readBlock(block);
      result = blockText + (units[unitIndex] ? " " + units[unitIndex] : "") + (result ? " " + result : "");
    }
    num = Math.floor(num / 1000);
    unitIndex++;
  }
  return result.trim();
};

/* ===================== SO_HD RULE ===================== */
// HDG-{TVT}-{YY.MM}-{NN} ; NN tăng dần theo KH mọi thời điểm
const normalizeShortName = (s) =>
  String(s || "KH").trim().toUpperCase().replace(/\s+/g, "");

const yyMmFromDate = (dateStr) => {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const yy = String(d.getFullYear() % 100).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${yy}.${mm}`;
};

const generateSoHD = (hopDongList, tenVietTatKH, ngayHopDong) => {
  const tvt = normalizeShortName(tenVietTatKH);
  const yymm = yyMmFromDate(ngayHopDong);
  if (!tvt || !yymm) return "";

  const re = new RegExp(`^HDG-${tvt}-\\d{2}\\.\\d{2}-(\\d+)$`);
  const nums = (hopDongList || [])
    .map((r) => String(r?.["SO_HD"] || ""))
    .map((so) => {
      const m = so.match(re);
      return m ? parseInt(m[1], 10) : 0;
    })
    .filter((n) => Number.isFinite(n) && n > 0);

  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  const suffix = String(next).padStart(2, "0");
  return `HDG-${tvt}-${yymm}-${suffix}`;
};

const generateSoPhuLuc = (hopDongList, soHd) => {
  // Tìm tất cả phụ lục của hợp đồng này để sinh số phụ lục mới
  const prefix = `${soHd}-PL`;
  const re = new RegExp(`^${soHd}-PL(\\d+)$`);

  // Lấy số phụ lục lớn nhất hiện có
  const nums = (hopDongList || [])
    .map((r) => String(r?.["SỐ PHỤ LỤC"] || ""))
    .map((so) => {
      const m = so.match(re);
      return m ? parseInt(m[1], 10) : 0;
    })
    .filter((n) => Number.isFinite(n) && n > 0);

  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${soHd}-PL${String(next).padStart(2, "0")}`;
};

const generateIdPLHD = (soPhuLuc, index0) => `${soPhuLuc}_HM${String(index0 + 1).padStart(3, "0")}`;

/* ===================== AUTOCOMPLETE COMPONENTS ===================== */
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

  // Update display when value changes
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
              className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 dark:hover:bg-blue-900/30 border-b border-gray-100 dark:border-gray-600 last:border-b-0"
            >
              {renderItem(item)}
            </button>
          ))}
        </div>
      )}

      {/* Overlay to close dropdown when clicking outside */}
      {showDropdown && (
        <div
          className="fixed inset-0 z-[9998]"
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
}

// KHTN Autocomplete (using generic Autocomplete)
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
            {item["TÊN VIẾT TẮT"]} - {item["TÊN CÔNG TY"]}
          </div>
          <div className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
            Mã khách hàng: {item["ID_KH"]}
          </div>
        </>
      )}
    />
  );
}

/* ===================== DEFAULTS (export excel) ===================== */
// HOPDONG: chỉ chứa thông tin cơ bản
const emptyHopDong = {
  "SO_HD": "",
  "ID_KH_REF": "",
  "NGÀY HỢP ĐỒNG": "",
  "NGƯỜI ĐẠI DIỆN": "",
  "CHỨC VỤ": "",
  "TRẠNG THÁI": "Chờ duyệt",
};

// PHULUC_HOPDONG: chứa thông tin phụ lục (giống HOPDONG cũ)
const emptyPhuLuc = {
  "SỐ PHỤ LỤC": "",
  "SO_HD_REF": "",
  "ID_KH_REF": "",
  "ID_BG_REF": "",
  "NGÀY PHỤ LỤC": "",
  "TT TRƯỚC ƯU ĐÃI": 0,
  "PT ƯU ĐÃI": 0,
  "TT ƯU ĐÃI": 0,
  "TT SAU ƯU ĐÃI": 0,
  "PT VAT": 0,
  "TT VAT": 0,
  "TT SAU VAT": 0,
  "CHI PHÍ KHÁC": 0,
  "TỔNG TIỀN": 0,
  "SỐ BUỔI": 0,
  "THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)": "",
  "TỪ NGÀY": "",
  "ĐẾN NGÀY": "",
  "TRẠNG THÁI": "Chờ duyệt",
};

// HANGMUC_PLHD: chứa các hạng mục (giống PHULUC_HOPDONG cũ)
const emptyHangMuc = {
  "ID_PLHD": "",
  "SỐ PHỤ LỤC_REF": "",
  "Ma_HHDV_REF": "",
  "Ten_hang_hoa_Dich_vu": "",
  "Thong_tin_chi_tiet": "",
  "DVT": "",
  "Gia_ban": 0,
  "SỐ LƯỢNG": 0,
  "THÀNH TIỀN": 0,
  "PT ƯU ĐÃI": 0,
  "TIỀN ƯU ĐÃI": 0,
  "TIỀN SAU ƯU ĐÃI": 0,
  "PT VAT": 0,
  "TIỀN VAT": 0,
  "TIỀN SAU VAT": 0,
  "GHI CHÚ": "",
};

/* ===================== MAIN ===================== */
export default function HopDongManagement() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  // master data
  const [hopDongList, setHopDongList] = useState([]);
  const [filteredList, setFilteredList] = useState([]);
  const [khtnList, setKhtnList] = useState([]);
  const [phuLucData, setPhuLucData] = useState({}); // Lưu dữ liệu phụ lục theo SO_HD

  // UI search/filter
  const [search, setSearch] = useState("");
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState({ idKh: "", tuNgay: "", denNgay: "", trangThai: "" });

  // Sorting
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState("asc"); // "asc" or "desc"

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // detail
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [viewHopDong, setViewHopDong] = useState(null);
  const [viewPhuLuc, setViewPhuLuc] = useState([]);

  // delete
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  // create hợp đồng cơ bản
  const [showCreateHDModal, setShowCreateHDModal] = useState(false);

  // create phụ lục from quote
  const [showCreatePLWizard, setShowCreatePLWizard] = useState(false);

  // edit
  const [showEditModal, setShowEditModal] = useState(false);
  const [editHopDong, setEditHopDong] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // payment history
  const [showPaymentHistoryModal, setShowPaymentHistoryModal] = useState(false);
  const [selectedHopDongForPayment, setSelectedHopDongForPayment] = useState(null);
  const [lichSuThanhToanList, setLichSuThanhToanList] = useState([]);
  const [taiKhoanList, setTaiKhoanList] = useState([]);

  /* ---------- API LOADERS ---------- */
  const loadPhuLucBySoHD = async (soHd) => {
    const res = await authUtils.apiRequest("PHULUC_HOPDONG", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: `Filter(PHULUC_HOPDONG, [SO_HD_REF] = "${soHd}")`,
      },
    });
    return res || [];
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [hd, khtn, lichSu, taiKhoan] = await Promise.all([
        authUtils.apiRequest("HOPDONG", "Find", {}),
        authUtils.apiRequest("KHTN", "Find", {}),
        authUtils.apiRequest("LICHSU_THANHTOAN", "Find", {}),
        authUtils.apiRequest("TAIKHOAN_THANHTOAN", "Find", {}),
      ]);
      setHopDongList(hd || []);
      setFilteredList(hd || []);
      setKhtnList(khtn || []);
      setLichSuThanhToanList(lichSu || []);
      setTaiKhoanList(taiKhoan || []);

      // ✅ LOAD TẤT CẢ PHỤ LỤC SONG SONG - NHANH HƠN NHIỀU
      const phuLucPromises = (hd || []).map(hopDong =>
        loadPhuLucBySoHD(hopDong["SO_HD"])
      );
      const phuLucResults = await Promise.all(phuLucPromises);

      const phuLucMap = {};
      (hd || []).forEach((hopDong, index) => {
        phuLucMap[hopDong["SO_HD"]] = phuLucResults[index];
      });
      setPhuLucData(phuLucMap);
    } catch (e) {
      console.error(e);
      toast.error("Không thể tải dữ liệu HOPDONG/KHTN");
    } finally {
      setLoading(false);
    }
  };

  const loadHopDongOnly = async () => {
    setLoading(true);
    try {
      const hd = await authUtils.apiRequest("HOPDONG", "Find", {});
      setHopDongList(hd || []);
      setFilteredList(hd || []);

      // ✅ LOAD TẤT CẢ PHỤ LỤC SONG SONG - NHANH HƠN NHIỀU
      const phuLucPromises = (hd || []).map(hopDong =>
        loadPhuLucBySoHD(hopDong["SO_HD"])
      );
      const phuLucResults = await Promise.all(phuLucPromises);

      const phuLucMap = {};
      (hd || []).forEach((hopDong, index) => {
        phuLucMap[hopDong["SO_HD"]] = phuLucResults[index];
      });
      setPhuLucData(phuLucMap);
    } catch (e) {
      console.error(e);
      toast.error("Không thể tải dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  const loadHangMucBySoPhuLuc = async (soPhuLuc) => {
    const res = await authUtils.apiRequest("HANGMUC_PLHD", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: `Filter(HANGMUC_PLHD, [SỐ PHỤ LỤC_REF] = "${soPhuLuc}")`,
      },
    });
    return res || [];
  };

  useEffect(() => {
    loadAll();
  }, []);

  /* ---------- SEARCH + FILTER ---------- */
  const applySearchFilter = (keyword) => {
    let out = [...hopDongList];
    const kw = (keyword || "").trim().toLowerCase();

    if (kw) {
      out = out.filter((row) =>
        Object.values(row).some((v) => String(v ?? "").toLowerCase().includes(kw))
      );
    }

    if (filters.idKh) out = out.filter((x) => x["ID_KH_REF"] === filters.idKh);
    if (filters.trangThai) out = out.filter((x) => x["TRẠNG THÁI"] === filters.trangThai);

    if (filters.tuNgay) out = out.filter((x) => new Date(x["NGÀY HỢP ĐỒNG"]) >= new Date(filters.tuNgay));
    if (filters.denNgay) out = out.filter((x) => new Date(x["NGÀY HỢP ĐỒNG"]) <= new Date(filters.denNgay));

    setFilteredList(out);
    setCurrentPage(1);
  };

  useEffect(() => {
    applySearchFilter(search);
    // eslint-disable-next-line
  }, [filters, hopDongList]);

  const debouncedSearch = useCallback(
    debounce((v) => applySearchFilter(v), 250),
    [hopDongList, filters]
  );

  /* ---------- CALCULATE PAYMENT TOTALS ---------- */
  const paymentsByHopDong = useMemo(() => {
    const map = new Map();
    lichSuThanhToanList.forEach((payment) => {
      const soHD = payment["SO_HD_REF"];
      if (!soHD) return;

      const amount = parseNumber(payment["SỐ TIỀN THANH TOÁN"]);
      const currentTotal = map.get(soHD) || 0;
      // Apply +/- based on payment type
      if (payment["LOẠI THANH TOÁN"] === "Hoàn tiền") {
        map.set(soHD, currentTotal - amount);
      } else {
        map.set(soHD, currentTotal + amount);
      }
    });
    return map;
  }, [lichSuThanhToanList]);

  /* ---------- SORTING ---------- */
  const handleSort = (column) => {
    if (sortColumn === column) {
      // Toggle direction if same column
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      // New column, default to ascending
      setSortColumn(column);
      setSortDirection("asc");
    }
    setCurrentPage(1); // Reset to first page when sorting
  };

  const sortedList = useMemo(() => {
    if (!sortColumn) return filteredList;

    const sorted = [...filteredList].sort((a, b) => {
      let aVal, bVal;

      switch (sortColumn) {
        case "SO_HD":
          aVal = String(a["SO_HD"] || "");
          bVal = String(b["SO_HD"] || "");
          break;
        case "KHACH_HANG":
          const khA = khtnList.find((k) => k["ID_KH"] === a["ID_KH_REF"]);
          const khB = khtnList.find((k) => k["ID_KH"] === b["ID_KH_REF"]);
          aVal = String(khA?.["TÊN CÔNG TY"] || "");
          bVal = String(khB?.["TÊN CÔNG TY"] || "");
          break;
        case "NGAY_HD":
          aVal = new Date(a["NGÀY HỢP ĐỒNG"] || 0).getTime();
          bVal = new Date(b["NGÀY HỢP ĐỒNG"] || 0).getTime();
          break;
        case "NGUOI_DAI_DIEN":
          aVal = String(a["NGƯỜI ĐẠI DIỆN"] || "");
          bVal = String(b["NGƯỜI ĐẠI DIỆN"] || "");
          break;
        case "CHUC_VU":
          aVal = String(a["CHỨC VỤ"] || "");
          bVal = String(b["CHỨC VỤ"] || "");
          break;
        case "TONG_TIEN":
          aVal = parseNumber(a["TỔNG TIỀN"]);
          bVal = parseNumber(b["TỔNG TIỀN"]);
          break;
        case "DA_THANH_TOAN":
          aVal = paymentsByHopDong.get(a["SO_HD"]) || 0;
          bVal = paymentsByHopDong.get(b["SO_HD"]) || 0;
          break;
        case "TRANG_THAI":
          aVal = String(a["TRẠNG THÁI"] || "");
          bVal = String(b["TRẠNG THÁI"] || "");
          break;
        default:
          return 0;
      }

      // Compare values
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDirection === "asc"
          ? aVal.localeCompare(bVal, "vi-VN")
          : bVal.localeCompare(aVal, "vi-VN");
      } else {
        return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
      }
    });

    return sorted;
  }, [filteredList, sortColumn, sortDirection, khtnList, paymentsByHopDong]);

  /* ---------- PAGINATION ---------- */
  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(sortedList.length / itemsPerPage));
  }, [sortedList, itemsPerPage]);

  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedList.slice(start, start + itemsPerPage);
  }, [sortedList, currentPage, itemsPerPage]);

  /* ---------- TÍNH TỔNG PHỤ LỤC ---------- */
  const calculateTotals = (soHd) => {
    const phuLucs = phuLucData[soHd] || [];

    const totals = {
      "TT TRƯỚC ƯU ĐÃI": 0,
      "TT ƯU ĐÃI": 0,
      "TT SAU ƯU ĐÃI": 0,
      "TT VAT": 0,
      "TT SAU VAT": 0,
      "CHI PHÍ KHÁC": 0,
      "TỔNG TIỀN": 0,
    };

    phuLucs.forEach((pl) => {
      totals["TT TRƯỚC ƯU ĐÃI"] += parseNumber(pl["TT TRƯỚC ƯU ĐÃI"]);
      totals["TT ƯU ĐÃI"] += parseNumber(pl["TT ƯU ĐÃI"]);
      totals["TT SAU ƯU ĐÃI"] += parseNumber(pl["TT SAU ƯU ĐÃI"]);
      totals["TT VAT"] += parseNumber(pl["TT VAT"]);
      totals["TT SAU VAT"] += parseNumber(pl["TT SAU VAT"]);
      totals["CHI PHÍ KHÁC"] += parseNumber(pl["CHI PHÍ KHÁC"]);
      totals["TỔNG TIỀN"] += parseNumber(pl["TỔNG TIỀN"]);
    });

    return totals;
  };

  /* ---------- VIEW DETAIL ---------- */
  const openView = async (row) => {
    setViewHopDong(row);
    setViewPhuLuc([]);
    setShowDetailModal(true);
    try {
      const pls = await loadPhuLucBySoHD(row["SO_HD"]);
      setViewPhuLuc(pls || []);
    } catch (e) {
      console.error(e);
      toast.error("Không thể tải phụ lục hợp đồng");
    }
  };

  /* ---------- PAYMENT HISTORY ---------- */
  const handleOpenPaymentHistory = (hopDong) => {
    setSelectedHopDongForPayment(hopDong);
    setShowPaymentHistoryModal(true);
  };

  const handleClosePaymentHistory = () => {
    setShowPaymentHistoryModal(false);
    setSelectedHopDongForPayment(null);
  };

  const handlePaymentSuccess = async () => {
    await loadAll(); // Refresh all data to update totals
  };

  /* ---------- DELETE ---------- */
  const openDelete = (row) => {
    setItemToDelete(row);
    setShowDeleteConfirmation(true);
  };

  const deleteHopDong = async () => {
    if (!itemToDelete) return;
    const soHd = itemToDelete["SO_HD"];

    setLoading(true);
    try {
      // 1) Lấy tất cả phụ lục của hợp đồng
      const pls = await loadPhuLucBySoHD(soHd);

      // 2) Xóa tất cả hạng mục của các phụ lục
      for (const pl of pls) {
        const hangMucs = await loadHangMucBySoPhuLuc(pl["SỐ PHỤ LỤC"]);
        if (hangMucs.length) {
          await authUtils.apiRequest("HANGMUC_PLHD", "Delete", {
            Rows: hangMucs.map((x) => ({ ID_PLHD: x["ID_PLHD"] })),
          });
        }
      }

      // 3) Xóa tất cả phụ lục
      if (pls.length) {
        await authUtils.apiRequest("PHULUC_HOPDONG", "Delete", {
          Rows: pls.map((x) => ({ "SỐ PHỤ LỤC": x["SỐ PHỤ LỤC"] })),
        });
      }

      // 4) Xóa hợp đồng
      await authUtils.apiRequest("HOPDONG", "Delete", { Rows: [{ SO_HD: soHd }] });

      toast.success("Đã xóa hợp đồng và tất cả phụ lục");
      setShowDeleteConfirmation(false);
      setItemToDelete(null);
      await loadHopDongOnly();
    } catch (e) {
      console.error(e);
      toast.error("Không thể xóa hợp đồng");
    } finally {
      setLoading(false);
    }
  };

  /* ---------- EDIT (chỉ edit thông tin cơ bản HOPDONG) ---------- */
  const openEdit = async (row) => {
    setShowEditModal(true);
    setEditHopDong({
      ...row,
      "NGÀY HỢP ĐỒNG": formatDate(row["NGÀY HỢP ĐỒNG"]),
    });
  };

  const saveEdit = async () => {
    if (!editHopDong) return;
    const soHd = editHopDong["SO_HD"];
    if (!soHd) return toast.error("Thiếu SO_HD");
    if (!editHopDong["NGÀY HỢP ĐỒNG"]) return toast.error("Thiếu ngày hợp đồng");

    setIsSubmitting(true);
    setLoading(true);
    try {
      // Chỉ update thông tin cơ bản của HOPDONG
      await authUtils.apiRequest("HOPDONG", "Edit", {
        Rows: [{
          "SO_HD": editHopDong["SO_HD"],
          "ID_KH_REF": editHopDong["ID_KH_REF"],
          "NGÀY HỢP ĐỒNG": formatDate(editHopDong["NGÀY HỢP ĐỒNG"]),
          "NGƯỜI ĐẠI DIỆN": editHopDong["NGƯỜI ĐẠI DIỆN"] || "",
          "CHỨC VỤ": editHopDong["CHỨC VỤ"] || "",
          "TRẠNG THÁI": editHopDong["TRẠNG THÁI"] || "",
        }],
      });

      toast.success("Đã cập nhật thông tin hợp đồng");
      setShowEditModal(false);
      setEditHopDong(null);
      await loadHopDongOnly();
    } catch (e) {
      console.error(e);
      toast.error("Không thể cập nhật hợp đồng");
    } finally {
      setIsSubmitting(false);
      setLoading(false);
    }
  };

  /* ---------- OPEN PHU LUC PAGE ---------- */
  const handleOpenPhuLuc = (soHd) => {
    navigate("/phuluchopdong", { state: { soHd } });
  };

  /* ---------- PRINT HỢP ĐỒNG ---------- */
  const handlePrintHopDong = async (hdRow) => {
    try {
      setLoading(true);
      const kh = khtnList.find((x) => x["ID_KH"] === hdRow["ID_KH_REF"]);

      // Tạo cửa sổ in
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Không thể mở cửa sổ in. Vui lòng kiểm tra trình chặn popup.');
        return;
      }

      // Lấy ngày tháng năm từ NGÀY HỢP ĐỒNG
      const contractDate = hdRow["NGÀY HỢP ĐỒNG"] ? new Date(hdRow["NGÀY HỢP ĐỒNG"]) : new Date();
      const day = contractDate.getDate();
      const month = contractDate.getMonth() + 1;
      const year = contractDate.getFullYear();

      const printContent = `
<!doctype html>
<meta charset="utf-8">
<title>HỢP ĐỒNG ERP</title>
<meta name="csrf-token" content="MHMXdIG4tBlzbq7sMs8y0wjq43Dtbf8PaMgnKDS3">
<!-- Latest compiled and minified CSS -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css">
<link rel="shortcut icon" href="https://rndwows.github.io/hcnswows/logowows.jpg" type="image/x-icon">
<!-- jQuery library -->
<script src="https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.slim.min.js"></script>

<!-- Popper JS -->
<script src="https://cdn.jsdelivr.net/npm/popper.js@1.16.1/dist/umd/popper.min.js"></script>

<!-- Latest compiled JavaScript -->
<script src="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/js/bootstrap.bundle.min.js"></script>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"
    integrity="sha512-SnH5WK+bZxgPHs44uWIX+LLJAJ9/2PkPKZ5QiAj6Ta86w+fsb2TkcmfRyVX3pBnMFcV7oQPJkl9QevSCWr3W6A=="
    crossorigin="anonymous" referrerpolicy="no-referrer" />
<link href="https://cdn.jsdelivr.net/npm/select2@4.1.0-beta.1/dist/css/select2.min.css" rel="stylesheet" />


<style>
    body {
        background: rgb(204, 204, 204);
        font-family: "Times New Roman", Times, serif;
    }

    page {
        background: white;
        display: block;
        margin: 0 auto;
        margin-bottom: 0.5cm;
        box-shadow: 0 0 0.5cm rgba(0, 0, 0, 0.5);
    }

    page[size="A4"][layout="portrait"] {
        width: 21cm;
        height: 100%;

    }

    .fixed-button {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 100%;
        max-width: 200px;
        display: flex;
        gap: 10px;
        z-index: 9999;
    }

    .btn-fixed {
        flex: 1;
    }


    .fixed-button {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 100%;
        max-width: 200px;
    }

    .contract-copies-input {
        width: 40px;
        border: none;
        border-bottom: 1px solid #333;
        text-align: center;
    }

    .contract-copies-display {
        display: none;
    }

    @media print {
        .contract-copies-input {
            display: none !important;
        }

        .contract-copies-display {
            display: inline !important;
        }
    }

    @media print {
        /* Ẩn nút khi in */
        .fixed-button {
            display: none !important;
        }

        /* Đảm bảo hiển thị ngày tháng */
        i {
            display: inline !important;
            visibility: visible !important;
            font-style: italic !important;
            color: #000 !important;
        }

        body,
        #content {
            margin: 0 !important;
            box-shadow: 0;
            font-size: 18px !important;
            padding: 5px 0px !important;
        }

        h5 {
            font-size: 24px
        }

        .date-input {
            display: none;
        }

        .big-title {
            font-size: 18px !important;
        }

        .total-pay {
            font-size: 15px !important;
        }

        @page {
            size: auto;
            margin: 5mm 0mm 10mm 0mm;

            @bottom-center {
                content: "Trang " counter(page) " / " counter(pages);
                font-size: 12px;
                font-family: "Times New Roman", Times, serif;
                color: #666;
            }
        }

        .signature-section {
            margin-top: 40px;
            page-break-inside: avoid;
        }

        .signature-table {
            page-break-inside: avoid;
            page-break-before: auto;
        }

        .push-to-bottom {
            margin-top: auto;
            page-break-inside: avoid;
        }

        #content-split {
            margin-top: 40px;
            position: absolute;
            top: 50%;
            width: 920px;
        }

        .height_hr {
            border-top: 3px dashed black;
            width: 100%;
            position: absolute;
            top: 49%;
        }

        #content-split .div-logo {
            position: relative;
            top: -10px;
            left: 10px;
        }
    }

    #content {
        font-size: 13.5px;

    }


    .center {
        text-align: center;
    }

    .right {
        text-align: right;
    }

    .bold {
        font-weight: bold;
    }

    .big-title {
        font-size: 15px;
    }

    #fixed-panel,
    #fixed-show-user,
    #fixed-show-reason {
        font-size: 13px;
    }


    #content {
        padding: 40px 40px;
    }

    #select-setup-print {
        position: relative;
        top: -2px;
        background-color: #17a2b8;
        color: white;
    }

    #setup-print {
        position: fixed;
        top: 480px;
        left: 30px;
        width: 150px;
        height: 54px;
        background-color: #ffffff;
        padding: 10px;
        border-radius: 5px;
        box-shadow: 0 0 0.5cm rgba(0, 0, 0, 0.5);
    }


    .heigth-90px {
        height: 90px !important;
    }

    #page {
        margin-top: 20px;
        margin-bottom: 20px;
        position: relative;
    }


    .big-title {
        text-transform: uppercase;
        font-weight: bold;
        padding-bottom: 5px;
    }

    hr {
        margin-top: 5px;
        margin-bottom: 5px;
    }

    .bold {
        font-weight: bold;
    }

    .info_student {
        margin-top: 10px;
        text-align: justify;
    }

    .info_contract {
        margin-bottom: 5px !important
    }


    @media only screen and (max-width: 1024px) {
        #fixed-panel {
            display: none !important;
        }

        #list_option_print {
            display: none !important;
        }
    }
</style>

<body>
    <div class="fixed-button">
        <button onclick="print()" class="btn btn-info btn-fixed"><i class="fa fa-print"></i> <span
                class="language_print">In hợp đồng</span></button>
        <button onclick="toggleBankAccount()" class="btn btn-info btn-fixed"><i class="fas fa-exchange-alt"></i> Đổi tài
            khoản</button>
    </div>
    <page size="A4" id="page" layout="portrait">
        <div id="content">
            <div class="content_page1">

                <table style="width: 100%;">
                    <tr>
                        <th rowspan="4"> <img src="https://rndwows.github.io/hcnswows/logowows.jpg"
                                style="width: 100px; margin: -30px"></th>
                        <th style="width: 60%;" rowspan="4">
                            <h5 class=" bold">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</h5>
                        </th>
                        <td style="font-size: 12px;">Mã hiệu: </th>
                        <td style="font-size: 12px;"><span>WS-KD-QT01/BM02</span></th>
                    </tr>
                    <tr>
                        <td style="font-size: 12px;"> Lần ban hành: 01</td>
                        <td style="font-size: 12px;">Hiệu chỉnh lần: 00</td>
                    </tr>
                    <tr>
                        <td style="font-size: 12px;">Ngày ban hành: <span>01/07/2024</td>
                        <td style="font-size: 12px;">Ngày hiệu chỉnh: <span>00</td>
                    </tr>
                    <tr>
                        <td style="font-size: 12px;">Số:</td>
                        <td style="font-size: 12px;"><span id="id">${escapeHtml(hdRow["SO_HD"] || "")}</span></td>
                    </tr>
                </table>

                <div style="clear: both"></div>
                <br>
                <h5 style="text-align: center;" class="bold"><span>HỢP ĐỒNG DỊCH VỤ TƯ VẤN, ĐÀO TẠO, SỐ HÓA DOANH
                        NGHIỆP</span></h5>
                <i>Thành phố Hồ Chí Minh, &emsp; Ngày ${day} Tháng ${month} Năm ${year}</i>
                <div class="info_student">
                    <table style="width: 100%; ">
                        <tr>
                            <td style="width: 30%;"><span class="bold"> Bên A:</span> (Bên cung cấp dịch vụ)</td>
                            <th style="width: 70%;">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</th>
                        </tr>
                        <tr>
                            <th style="width: 30%;">Mã số doanh nghiệp</th>
                            <td style="width: 70%;">3702278001</td>
                        </tr>
                        <tr>
                            <th style="width: 30%; vertical-align: top;">Địa chỉ</th>
                            <td style="width: 70%;">Thửa đất số 131, Tờ bản đồ số 7, Đường ĐT 747, Khu phố 3, Phường
                                Bình Cơ, Thành phố Hồ Chí Minh</td>
                        </tr>
                        <tr>
                            <th style="width: 30%;">Đại diện theo pháp luật</th>
                            <td style="width: 70%;"><strong>Bà Đỗ Thị Kim Thủy</strong> &emsp; &emsp; &emsp; <span
                                    class="bold">Chức
                                    vụ:</span> Tổng giám đốc
                            </td>

                        </tr>
                        <tr>
                            <th style="width: 30%;">Số tài khoản</th>
                            <td style="width: 70%;">1025576073</td>
                        </tr>
                        <tr>
                            <th style="width: 30%;">Tên Tài Khoản</th>
                            <td style="width: 70%;">CONG TY CO PHAN TAP DOAN WOWS</td>
                        </tr>
                        <tr>
                            <th style="width: 30%;">Tên ngân hàng</th>
                            <td style="width: 70%;">Ngân Hàng Vietcombank</td>
                        </tr>

                    </table>
                </div>

                <i>Sau đây gọi là WOWS. </i>
                <div class="info_student">
                    <table style="width: 100%; ">
                        <tr>
                            <td style="width: 30%;"><span class="bold"> Bên B:</span> (Bên yêu cầu dịch vụ)</td>
                            <th style="width: 70%;"><span class="bold" id="benb">${escapeHtml(kh?.["TÊN CÔNG TY"] || "")}</span></th>
                        </tr>
                        <tr>
                            <th style="width: 30%;">Mã số doanh nghiệp</th>
                            <td style="width: 70%;"><span id="mst">${escapeHtml(kh?.["MST"] || kh?.["MÃ SỐ THUẾ"] || "")}</span></td>
                        </tr>
                        <tr>
                            <th style="width: 30%; vertical-align: top;">Địa chỉ</th>
                            <td style="width: 70%;"><span id="diachi">${escapeHtml(kh?.["ĐỊA CHỈ CTY"] || "")}</span></td>
                        </tr>
                        <tr>
                            <th style="width: 30%;">Đại diện theo pháp luật</th>
                            <td style="width: 70%;"><span class="bold" id="daidien">${escapeHtml(hdRow["NGƯỜI ĐẠI DIỆN"] || kh?.["NGƯỜI ĐẠI DIỆN"] || "")}</span> &emsp; &emsp; &emsp; <span
                                    class="bold">Chức vụ:</span> <span id="cv">${escapeHtml(hdRow["CHỨC VỤ"] || kh?.["CHỨC VỤ"] || "")}</span></td>
                        </tr>


                    </table>

                </div>

                <p style=" text-align: justify;"><i>(Sau đây gọi là "Quý Khách Hàng" hay "của Quý Khách Hàng"). WOWS và
                        Quý Khách Hàng khi gọi riêng là "Bên" và gọi chung là "Các Bên".:</i></p>
                <h6 class="bold">A: CÁC ĐIỀU KHOẢN CHUNG
                </h6>
                <div class="info_student" style="margin-left: 10px;">
                    <div>
                        <p class="bold">1: CÁC ĐIỀU KHOẢN CHUNG</p>
                        <div class="info_student" style="margin-left: 10px;">
                            <div>1.1 Quý Khách Hàng mong muốn sử dụng Dịch vụ Tư vấn, đào tạo, số hóa doanh nghiệp do
                                WOWS cung
                                cấp theo các điều kiện và điều khoản như được quy định trong Hợp Đồng này và (các) Phụ
                                lục
                                Hợp Đồng (Sau đây gọi là "Dịch Vụ").</div>
                            <div>1.2 WOWS thực hiện Dịch vụ thông qua Nhà Tư vấn, đào tạo, số hóa Doanh nghiệp hay còn
                                được gọi
                                là Nhà Tư vấn, đào tạo, số hóa Doanh nghiệp của WOWS</div>
                            <div>1.3 Nội dung tại Phụ lục hợp đồng là cố định và không thay đổi trong suốt thời gian thực
                                hiện Hợp
                                Đồng. Trừ trường hợp quy định tại Khoản 1.4 Hợp Đồng này.</div>
                            <div>1.4 Trừ trường hợp Các Bên có thỏa thuận khác, trường hợp Quý Khách Hàng đề nghị thay
                                đổi nội
                                dung tại Phụ lục hợp đồng, WOWS có quyền xem xét yêu cầu này dựa trên nguyên tắc thiện chí và
                                hợp
                                tác để đánh giá việc đề nghị thay đổi này có dẫn tới thay đổi tiến độ và/hoặc phí Dịch
                                Vụ
                                hay không. Và,</div>
                            <div style="margin-left: 10px;">- Trường hợp việc thay đổi này dẫn tới thay đổi tiến độ
                                và/hoặc phí Dịch Vụ thì một Phụ lục hợp đồng
                                sửa đổi, bổ sung Phụ lục hợp đồng sẽ được Các Bên lập và thỏa thuận chi tiết.</div>
                            <div style="margin-left: 10px;">- Trường hợp không đạt được thỏa thuận về việc sửa đổi, bổ
                                sung Phụ lục hợp đồng thì Các Bên sẽ tiếp
                                tục thực hiện theo Hợp Đồng này</div>
                            <div style="margin-left: 10px;">- Trường hợp việc thay đổi này không dẫn tới thay đổi tiến
                                độ và/hoặc phí dịch vụ và/hoặc hiệu
                                quả của việc Tư vấn, đào tạo, số hóa thì WOWS xem xét đồng ý sự thay đổi đó và Các Bên
                                lập
                                một Phụ lục hợp đồng sửa đổi, bổ sung Phụ lục hợp đồng để thực hiện.</div>


                        </div>
                    </div>
                    <div>
                        <br>
                        <p class="bold">2: DỊCH VỤ, PHÍ DỊCH VỤ VÀ PHƯƠNG THỨC THANH TOÁN</p>
                        <div class="info_student" style="margin-left: 10px;">
                            <div>2.1 Dịch Vụ mà Quý Khách Hàng lựa chọn và nội dung thanh toán tương ứng sẽ được ghi
                                nhận tại Phụ
                                lục Hợp Đồng</div>
                            <div>2.2 Thời hạn thanh toán theo thoả thuận của hợp đồng.</div>
                            <div>2.3 Chậm thanh toán:</div>
                            <div style="margin-left: 10px;">Chậm thanh toán là trường hợp tới thời hạn thanh toán theo
                                thỏa thuận và WOWS chưa
                                nhận
                                được/chưa nhận đủ số tiền Quý Khách Hàng cần thanh toán cho WOWS</div>
                            <div>2.4 Trong trường hợp Bên B không thanh toán đúng tiến độ hợp đồng thì việc triển khai
                                hợp đồng
                                sẽ bị tạm dừng đến khi hoàn tất việc thanh toán và trễ nhất không quá 30 ngày. Quá thời
                                hạn
                                trên, WOWS có quyền thu hồi các quyền sử dụng các file, from, app...mà WOWS đã bàn giao.
                            </div>



                        </div>
                    </div>
                    <div>
                        <br>
                        <p class="bold">3: CAM KẾT VỚI CHƯƠNG TRÌNH</p>
                        <div class="info_student" style="margin-left: 10px;">
                            <div>3.1 Để thống nhất theo quan điểm của Kế hoạch Định hướng, WOWS nhấn mạnh rằng bất ổn
                                trong quản trị doanh nghiệp của Quý Khách Hàng sẽ không thể tự động được xử lý (ví dụ:
                                nhằm đáp ứng yêu cầu cải thiện kết quả kinh doanh hay cải thiện lưu chuyển tiền tệ của
                                doanh nghiệp.v.v). Thay vào đó, WOWS sẽ Tư vấn, đào tạo, số hóa và yêu cầu Quý Khách
                                Hàng cam kết để tiến hành quy trình chủ động theo từng bước khi thực hiện các chiến lược
                                và kế hoạch trong Tư vấn, đào tạo, số hóa mà Quý Khách Hàng đã lựa chọn
                            </div>
                            <div>3.2 WOWS khảo sát, thiết kế, bàn giao và hướng dẫn doanh nghiệp Quý Khách Hàng hệ thống
                                hoá, sử dụng file, App... Đồng thời cam kết hỗ trợ doanh nghiệp đến khi sử dụng, vận
                                hành ổn định các File/ App… trong phạm vi các tác vụ công việc đã được thỏa thuận ban
                                đầu.</div>
                            <div>3.3 Thời hạn thanh toán theo thoả thuận của hợp đồng.</div>

                        </div>
                    </div>
                </div>
                <br>
                <h6 class="bold" ">B: ĐIỀU KHOẢN VỀ DỊCH VỤ
                </h6>

                <div class=" info_student" style="margin-left: 10px;">
                    <div>1. Các tài liệu Tư vấn, đào tạo, số hóa mà Hai bên trao đổi, làm việc phải được bảo mật tuyệt
                        đối và
                        không được chia sẻ. Hai bên cùng cam kết không sử dụng ngoài mục đích đã quy định của hợp đồng
                        này,
                        không được tiết lộ hay sao chép nếu chưa có sự đồng ý của các bên. Các tài liệu hoặc file công
                        việc
                        hai bên chia sẻ không được phép sao chép, hoặc cung cấp cho một đơn vị thứ 3 mà không có sự đồng
                        ý
                        bằng văn bản của bên còn lại. Mỗi bên nếu vi phạm cam kết sẽ phải bồi thường theo thực tế thiệt
                        hại
                        mà bên còn lại phải chịu.</div>
                    <div>2. Mỗi bên có quyền đơn phương chấm dứt hợp đồng mà không phải bồi thường phí tổn nếu bên còn
                        lại vi
                        phạm cam kết bảo mật.</div>
                    <div>3. Dịch vụ do WOWS cung cấp chỉ mang tính chất tư vấn. Quý Khách Hàng tự chịu trách nhiệm khi
                        áp dụng
                        và tiến hành những công việc theo dịch vụ Tư vấn, đào tạo, số hóa này cho doanh nghiệp của Quý
                        Khách
                        Hàng. Quý Khách Hàng đồng ý bồi thường vào bất kỳ lúc nào, kể cả sau khi thanh lý Hợp Đồng để
                        không
                        phương hại đến quyền lợi của WOWS đối với bất kỳ mất mát, chi phí hay phụ phí phát sinh gây ra
                        thiệt
                        hại do hành vi kể lại, thuật lại với bên thứ ba những nội dung cơ bản của Hợp Đồng này.</div>
                    <div>4. Chúng tôi sẽ cung cấp cho Quý Khách Hàng các tài liệu hướng dẫn, quản trị và các chương
                        trình hữu
                        hình khác trong vai trò Tư vấn, đào tạo, số hóa, chứ không trực tiếp thực hiện các hoạt động
                        điều
                        hành trong doanh nghiệp của Quý Khách Hàng. Quý Khách Hàng sẽ tự chịu trách nhiệm để cân nhắc và
                        tính toán về việc tạo ra kết quả trong suốt quá trình thực hiện Tư vấn, đào tạo, số hóa. Thay
                        vào
                        đó, Chúng tôi sẽ tìm cách rà soát, hướng dẫn, Tư vấn, đào tạo, số hóa và thúc đẩy Quý Khách Hàng
                        để
                        giúp Quý Khách Hàng phát huy khả năng để vận hành thành công Doanh nghiệp của Quý Khách Hàng một
                        cách lâu dài.</div>
                    <div>5. Việc Tư vấn, đào tạo, số hóa có thể được hoãn và dời vào ngày khác theo yêu cầu Quý Khách
                        Hàng có
                        trách nhiệm thông báo trước 24 giờ và chịu rủi ro về việc buổi Tư vấn, đào tạo, số hóa có thể bị
                        hủy
                        bỏ do sự thay đổi đó.</div>
                    <div>6. WOWS có thể thay đổi, chỉnh sửa dần nội dung hoặc cấu trúc Tư vấn, đào tạo, số hóa khi thấy
                        cần
                        thiết, nhưng WOWS cam kết luôn đảm bảo giá trị dịch vụ Tư vấn, đào tạo, số hóa là tương đương.
                    </div>
                    <div>7. Các hạng mục quý Khách hàng đã ký kết với WOWS sẽ bắt buộc phải thực hiện và được tính phí
                        như trong phần Phụ lục hợp đồng. Wows sẽ <strong>không đồng ý cắt giảm</strong> các hạng
                        mục sau khi hợp đồng chính
                        thức được ký kết <strong>trừ khi điều chỉnh hạng mục tương đương</strong> có sự đồng ý của 2 bên
                        bằng văn bản.
                    </div>
                    <div>- Các yêu cầu công việc phát sinh ngoài phạm vi báo giá hai bên cùng thảo luận thống nhất bổ
                        sung
                        thông qua Phụ lục hợp đồng và được tính phí theo từng hạng mục.</div>

            </div>
            <br>
            <h6 class="bold">C: QUY TRÌNH - THỜI GIAN TRIỂN KHAI, NÂNG CẤP VÀ BẢO TRÌ PHẦN MỀM
            </h6>
            <div class="info_student" style="margin-left: 10px;">
                <div>
                    <div class="bold">1: Quy trình và thời gian triển khai phần mềm</div>
                    <div class="bold" style="margin-left: 10px;">Quy trình triển khai:</div>
                    <div style="margin-left: 10px;">
                        <div style="margin-left: 10px;"> Giai đoạn 1: Thu thập nhu cầu, xây dựng Phần mềm theo yêu cầu
                        </div>
                        <div>Bên A làm việc khảo sát và tư vấn cho bên B để mô tả các tính năng cần thiết của phần mềm
                            phù hợp với nhu cầu hiện tại và tương lai của bên B
                            Thống nhất các nhu cầu và xây dựng
                        </div>
                        <div style="margin-left: 10px;">Giai đoạn 2: Cài đặt và đào tạo </div>
                        <div>Wows hướng dẫn cài đặt, đào tạo người dùng sử dụng file google sheet/ App thông qua các
                            buổi đào tạo online và offline, đảm bảo nhân sự khách hành vận hành thành thạo sau đó chuyển
                            sang giai đoạn nghiệm thu và bảo hành.
                        </div>
                        <div style="margin-left: 10px;">Giai đoạn 3: Nghiệm thu</div>
                        <div>Hai Bên phối hợp để cùng kiểm tra chương trình đã được cài đặt và sử dụng, truy cập được
                            trên môi trường thiết bị của Bên B trong thời gian 1 tháng tính từ lúc Bên A bàn giao phần
                            mềm cho Bên B.
                        </div>
                        <div>Trường hợp quá 1 tháng sau khi Bên A bàn giao phần mềm mà Bên B không tiến hành công tác
                            kiểm thử, nghiệm thu và không phản hồi đến Bên A về kết quả kiểm thử, nghiệm thu, thì mặc
                            nhiên xem như là Bên B đã đồng ý nghiệm thu phần mềm do Bên A bàn giao.
                        </div>

                        <div style="margin-left: 10px;">Giai đoạn 4: Ký biên bản nghiệm thu phần mềm</div>
                        <div>Ký biên bản nghiệm thu phần mềm.</div>
                    </div>
                </div>
                <div>
                    <div class="bold info_student">2: Thời gian triển khai:</div>
                    <div style="margin-left: 10px;">
                        <div>Theo tiến độ thoả thuận trong Hợp đồng tùy số lượng Module thực hiện.</div>
                        <div>Đối với các gói tùy chỉnh, thêm chức năng, thời gian triển khai sẽ thảo luận thống nhất
                            giữa 2 Bên</div>
                    </div>
                </div>
                <div>
                    <div class="bold info_student">3: Nâng cấp và Duy trì phần mềm (Dành cho App)</div>
                    <div class="bold" style="margin-left: 10px;">a. Nâng cấp</div>
                    <div style="margin-left: 10px;">

                        <div>Thêm tính năng, tiện ích bên ngoài hợp đồng</div>
                        <div>Nâng cấp phiên bản</div>
                        <div>Phát sinh, thay đổi tính năng trong quá trình triển khai</div>
                    </div>
                    <div>Chi Phí: Được hai bên thống nhất bằng văn phản trước khi được tiến hành.</div>

                    <div class="bold" style="margin-left: 10px;">b. Duy Trì</div>
                    <div style="margin-left: 10px;">
                        <div>Duy trì quyền sử dụng 1 năm đối với App, bàn giao đứt đoạn quyền sử dụng đối với File
                            Google sheet.</div>
                        <div>Bảo trì các lỗi phát sinh của phần mềm trong phạm vi hợp đồng</div>
                        <div>Hỗ trợ sao lưu, phục hồi dữ liệu khi cần thiết</div>
                        <div>Hỗ trợ người sử dụng trong quá trình sử dụng chương trình từ xa thông qua các công cụ như
                            ultraviewer, e-mail, điện thoại</div>
                        <div>Hỗ trợ nhân viên kỹ thuật của khách hàng về quản trị chương trình</div>
                        <div>Hỗ trợ sử dụng không bao gồm các công việc nhập liệu, kiểm tra chứng từ, số liệu, số dư và
                            các công việc hạch toán phát sinh khác</div>
                    </div>
                    <div>Chi phí duy trì hàng năm được thể hiện trong <strong>Phụ lục hợp đồng</strong> cho các
                        hạng mục trong phạm vi thực hiện (đóng 01 lần vào tháng đầu tiên sau khi hết bảo hành và đóng
                        gia hạn hàng năm).</div>

                </div>
            </div>
            <br>
            <h6 class="bold">D: SỰ KIỆN BẤT KHẢ KHÁNG
            </h6>
            <div class="info_student" style="margin-left: 10px;">
                <div>1. Sự kiện bất khả kháng là sự kiện xảy ra một cách khách quan không thể lường trước được và
                    không thể
                    khắc phục được mặc dù đã áp dụng mọi biện pháp cần thiết và khả năng cho phép. Các sự kiện bất
                    khả
                    kháng bao gồm nhưng không giới hạn các trường hợp: (i) Thiên tai, động đất, lũ lụt, bão, cháy
                    nổ,
                    hỏa hoạn và các thảm họa thiên nhiên; (ii) Chiến tranh, hành động chống phá chính quyền, khủng
                    bố,
                    bạo loạn, đình công, biểu tình; (iii) Các hành động, quyết định của cơ quan có thẩm quyền ở Việt
                    Nam
                    như cấm vận hay thay đổi chính sách hay rút giấy phép hoạt động.</div>
                <div>2. Trường hợp bên có nghĩa vụ không thực hiện đúng nghĩa vụ của mình do sự kiện bất khả kháng
                    thì không
                    phải chịu trách nhiệm với Bên kia với điều kiện bên này đã thông báo cho Bên kia ngay từ khi
                    biết
                    hoặc phải biết về Sự kiện bất khả kháng.</div>
                <div>3. Trường hợp Sự kiện bất khả kháng kéo dài quá 30 (ba mươi) ngày liên tục thì một trong Các
                    Bên có
                    quyền yêu cầu chấm dứt thực hiện Hợp Đồng và Các Bên sẽ tiến hành thanh lý Hợp Đồng.</div>
                <div>4. Trong các điều kiện bất khả kháng như trên, Quý Khách Hàng hoặc WOWS có thể chấm dứt Hợp
                    Đồng này,
                    tuy nhiên Các Bên phải có trách nhiệm thông báo trước cho bên kia 30 ngày. WOWS có quyền không
                    hoàn
                    trả phí Tư vấn, đào tạo, số hóa cho Quý Khách Hàng nếu Quý Khách Hàng đơn phương chủ động từ bỏ,
                    hoặc không tham gia, hoặc tham gia không đầy đủ thời gian diễn ra Tư vấn, đào tạo, số hóa đã
                    được
                    WOWS thông báo cho Quý Khách Hàng</div>


            </div>
            <br>
            <h6 class="bold">E: ĐIỀU KHOẢN CHUNG
            </h6>
            <div class="info_student" style="margin-left: 10px;">
                <div>1. Các Bên cam kết rằng Các Bên đáp ứng đủ các yêu cầu theo quy định của pháp luật Việt Nam để
                    ký kết, thực hiện Hợp Đồng này mà không vi phạm bất kỳ quy định nào của pháp luật hiện hành.
                </div>
                <div>2. Hợp Đồng này tạo thành thỏa thuận thống nhất giữa Các Bên liên quan đến vấn đề đã đề cập
                    trong Hợp Đồng này và thay thế tất cả các cam kết, thỏa thuận bằng văn bản hoặc bằng miệng hoặc
                    văn bản trước đó. Tất cả các sửa đổi bổ sung cho Hợp Đồng chỉ có hiệu lực khi được lập thành văn
                    bản được Các Bên ký</div>
                <div>3. Hợp Đồng này là độc lập đối với bất kỳ nghĩa vụ nào giữa Các Bên. Điều này có nghĩa là nó có
                    hiệu lực ngay cả khi Quý Khách Hàng khiếu nại về sự vi phạm bất kỳ thỏa thuận, sự hiểu biết, cam
                    kết hoặc hứa hẹn nào giữa Quý Khách Hàng và WOWS.</div>
                <div>4. Trừ khi nhận được sự đồng ý bằng văn bản của Bên kia, một Bên không được phép chuyển nhượng
                    một phần/toàn bộ Hợp Đồng này cho Bên thứ ba khác.</div>
                <div>5. Mỗi và tất cả các điều khoản của Hợp Đồng này sẽ ràng buộc và sẽ có hiệu lực đối với lợi ích
                    của Các Bên và Các Bên kế thừa/ Bên được chuyển giao (nếu có).</div>
                <div>6. Các Bên cam kết không tiết lộ các thông tin của Hợp Đồng này cho Bên khác trừ khi nhận được
                    sự đồng ý trước bằng văn bản của Bên kia hoặc việc tiết lộ là bắt buộc theo yêu cầu của cơ quan
                    Nhà nước có thẩm quyền, của nhân viên thực thi Hợp đồng này và luật sư của mỗi Bên.</div>
                <div>7. Việc từ bỏ bởi bất kỳ bên nào với bất kỳ điều khoản nào trong Hợp Đồng này sẽ không có hiệu
                    lực trừ khi được quy định rõ ràng bằng văn bản và có chữ ký của bên từ bỏ. Việc không thực hiện,
                    hoặc trì hoãn thực hiện, bất kỳ quyền, biện pháp, quyền lực hoặc đặc quyền nào phát sinh từ Hợp
                    Đồng này sẽ không cấu thành hoặc được hiểu là sự từ bỏ.</div>
                <div>8. Quý Khách Hàng sẽ không, khi chưa có sự đồng ý bằng văn bản của WOWS, trực tiếp hay gián
                    tiếp: i) Lôi kéo hay khuyến khích bất kỳ ai chấm dứt làm việc hoặc chấm dứt cung cấp dịch vụ cho
                    WOWS hoặc các đơn vị phụ thuộc của nó; hoặc ii) thuê (dưới danh nghĩa của Quý Khách Hàng hoặc
                    bất kỳ cá nhân hay thực thể nào khác) bất kỳ người nào đã chấm dứt làm việc hoặc chấm dứt cung
                    cấp dịch vụ cho WOWS hoặc các đơn vị phụ thuộc của nó <strong>trong vòng một năm tiếp theo</strong>
                    kể từ việc
                    chấm dứt đó.
                </div>
                <div>9. Trường hợp Hợp Đồng bị chấm dứt thì các quy định liên quan đến phạt vi phạm, bồi thường
                    thiệt hại và giải quyết tranh chấp tiếp tục có hiệu lực.</div>
                <div>10. Nếu có điều khoản trong Hợp Đồng bị cơ quan Nhà nước có thẩm quyền xác định là vô hiệu/
                    không có giá trị pháp lý/ không có hiệu lực áp dụng, các điều khoản còn lại của Hợp Đồng cũng sẽ
                    không bị ảnh hưởng về mặt hiệu lực. Các Bên sẽ thỏa thuận để sửa đổi điều khoản bị xác định là
                    vô hiệu/không có giá trị pháp lý/không có hiệu lực áp dụng đó cho phù hợp với ý chí Các Bên và
                    quy định pháp luật trong thời gian sớm nhất. Các Bên sẽ tiếp tục và không làm gián đoạn việc
                    thực hiện các điều khoản, quy định khác vẫn đang có giá trị của Hợp Đồng.</div>
                <div>11. Hợp Đồng này được áp dụng, điều chỉnh, được hiểu và giải thích theo pháp luật của Việt Nam.
                </div>
                <div>12. Tranh chấp phát sinh liên quan đến Hợp Đồng này sẽ được giải quyết tại Tòa án có thẩm quyền
                    bên bị đơn. Bên thua kiện sẽ chịu trách nhiệm hoàn toàn về các khoản chi phí phát sinh trong quá trình
                    tranh chấp.</div>
                <br>
<i>Hợp Đồng này được lập thành
    <input type="number" id="contractCopies" class="contract-copies-input" value="02" min="1" max="99">
    <span id="contractCopiesDisplay" class="contract-copies-display">02</span>
    (<span id="contractCopiesText">hai</span>) bản với giá trị như nhau.
    Được thực hiện và có hiệu lực kể từ ngày ký.
</i>
<br>
<br>

<div class="signature-section">
    <table style="width: 100%; text-align: center;" class="signature-table">
        <tr>
            <td style="width: 50%;"><span class="bold">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</span></td>
            <td style="width: 50%;"><span class="bold">${escapeHtml(kh?.["TÊN CÔNG TY"] || "")}</span></td>
        </tr>
        <tr>
            <td>(Ký, đóng dấu và ghi rõ họ tên) <br> <br> <br><br> <br> <br></td>
            <td>(Ký, đóng dấu và ghi rõ họ tên) <br> <br> <br><br> <br> <br></td>
        </tr>
        <tr>
            <td>
                <p class="bold">BÀ ĐỖ THỊ KIM THỦY</p>
            </td>
            <td>
                <p style="text-transform: uppercase;" class="bold">${escapeHtml(hdRow["NGƯỜI ĐẠI DIỆN"] || kh?.["NGƯỜI ĐẠI DIỆN"] || "")}</p>
            </td>
        </tr>
        <tr>
                        <td>
                            <i class="">Ngày ký: .............................</i>
                        </td>
                        <td>
                            <i class="">Ngày ký: .............................</i>
                        </td>
                    </tr>
                </table>
            </div>
        </div>
        </div>
    </page>

    <script src="https://code.jquery.com/jquery-3.5.1.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/select2@4.1.0-beta.1/dist/js/select2.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/printThis/1.15.0/printThis.min.js"
        integrity="sha512-d5Jr3NflEZmFDdFHZtxeJtBzk0eB+kkRXWFQqEc1EKmolXjHm2IKCA7kTvXBNjIYzjXfD5XzIjaaErpkZHCkBg=="
        crossorigin="anonymous" referrerpolicy="no-referrer"></script>

    <script>
        let currentAccountIndex = 0;
        const bankAccounts = [
            {
                accountNumber: '1025576073',
                accountHolder: 'CONG TY CO PHAN TAP DOAN WOWS',
                bank: 'Ngân Hàng Vietcombank'
            },
            {
                accountNumber: '0281000569347',
                accountHolder: 'DO THI KIM THUY',
                bank: 'Ngân Hàng Vietcombank'
            }
        ];

        function toggleBankAccount() {
            currentAccountIndex = (currentAccountIndex + 1) % bankAccounts.length;
            const account = bankAccounts[currentAccountIndex];

            const rows = document.querySelectorAll('table tr');
            rows.forEach(row => {
                const header = row.querySelector('th');
                if (header) {
                    if (header.textContent.includes('Số tài khoản')) {
                        row.querySelector('td').textContent = account.accountNumber;
                    } else if (header.textContent.includes('Tên Tài Khoản')) {
                        row.querySelector('td').textContent = account.accountHolder;
                    } else if (header.textContent.includes('Tên ngân hàng')) {
                        row.querySelector('td').textContent = account.bank;
                    }
                }
            });
        }

        function numberToVietnamese(num) {
            const ones = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
            const tens = ['', 'mười', 'hai mươi', 'ba mươi', 'bốn mươi', 'năm mươi', 'sáu mươi', 'bảy mươi', 'tám mươi', 'chín mươi'];

            if (num < 1 || num > 99) return '';

            if (num < 10) {
                return ones[num];
            } else if (num < 20) {
                if (num === 10) return 'mười';
                if (num === 15) return 'mười lăm';
                return 'mười ' + ones[num % 10];
            } else {
                const ten = Math.floor(num / 10);
                const one = num % 10;

                if (one === 0) {
                    return tens[ten];
                } else if (one === 1) {
                    return tens[ten] + ' mốt';
                } else if (one === 5 && ten > 1) {
                    return tens[ten] + ' lăm';
                } else {
                    return tens[ten] + ' ' + ones[one];
                }
            }
        }

        document.addEventListener('DOMContentLoaded', function () {
            const contractCopiesInput = document.getElementById('contractCopies');
            const contractCopiesText = document.getElementById('contractCopiesText');
            const contractCopiesDisplay = document.getElementById('contractCopiesDisplay');

            if (contractCopiesInput && contractCopiesText && contractCopiesDisplay) {
                contractCopiesText.textContent = numberToVietnamese(parseInt(contractCopiesInput.value));
                contractCopiesDisplay.textContent = contractCopiesInput.value;

                contractCopiesInput.addEventListener('input', function () {
                    let value = parseInt(this.value);

                    if (value < 1) value = 1;
                    if (value > 99) value = 99;

                    const displayValue = value < 10 ? '0' + value : value.toString();
                    this.value = displayValue;

                    contractCopiesText.textContent = numberToVietnamese(value);
                    contractCopiesDisplay.textContent = displayValue;
                });

                contractCopiesInput.addEventListener('blur', function () {
                    let value = parseInt(this.value);
                    if (isNaN(value) || value < 1) {
                        this.value = '02';
                        contractCopiesText.textContent = 'hai';
                        contractCopiesDisplay.textContent = '02';
                    }
                });
            }
        });
    </script>
</body>
      `;

      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      toast.success('Đã mở trang in hợp đồng');
    } catch (e) {
      console.error('Lỗi in hợp đồng:', e);
      toast.error('Không thể tạo trang in hợp đồng: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  /* ---------- EXPORT EXCEL ---------- */
  const exportToExcel = async () => {
    if (!hopDongList.length) return toast.warning("Không có dữ liệu để xuất");

    setLoading(true);
    try {
      const wb = XLSX.utils.book_new();

      // Sheet 1: HOPDONG
      const headers1 = Object.keys(emptyHopDong);
      const sheet1Data = [headers1, ...hopDongList.map((r) => headers1.map((h) => r[h] ?? ""))];
      const ws1 = XLSX.utils.aoa_to_sheet(sheet1Data);
      ws1["!cols"] = headers1.map(() => ({ wch: 24 }));
      XLSX.utils.book_append_sheet(wb, ws1, "HOPDONG");

      // Sheet 2: PHULUC_HOPDONG
      const allPhuLuc = [];
      for (const hd of hopDongList) {
        const pls = await loadPhuLucBySoHD(hd["SO_HD"]);
        allPhuLuc.push(...(pls || []));
      }

      const headers2 = Object.keys(emptyPhuLuc);
      const sheet2Data = [headers2, ...allPhuLuc.map((r) => headers2.map((h) => r[h] ?? ""))];
      const ws2 = XLSX.utils.aoa_to_sheet(sheet2Data);
      ws2["!cols"] = headers2.map(() => ({ wch: 24 }));
      XLSX.utils.book_append_sheet(wb, ws2, "PHULUC_HOPDONG");

      // Sheet 3: HANGMUC_PLHD
      const allHangMuc = [];
      for (const pl of allPhuLuc) {
        const hms = await loadHangMucBySoPhuLuc(pl["SỐ PHỤ LỤC"]);
        allHangMuc.push(...(hms || []));
      }

      const headers3 = Object.keys(emptyHangMuc);
      const sheet3Data = [headers3, ...allHangMuc.map((r) => headers3.map((h) => r[h] ?? ""))];
      const ws3 = XLSX.utils.aoa_to_sheet(sheet3Data);
      ws3["!cols"] = headers3.map(() => ({ wch: 24 }));
      XLSX.utils.book_append_sheet(wb, ws3, "HANGMUC_PLHD");

      XLSX.writeFile(wb, `Hop_dong_${formatDate(new Date())}.xlsx`);
      toast.success("Đã xuất Excel (3 sheets: HOPDONG, PHULUC_HOPDONG, HANGMUC_PLHD)");
    } catch (e) {
      console.error(e);
      toast.error("Không thể xuất Excel");
    } finally {
      setLoading(false);
    }
  };



  /* ---------- APPROVE HOP DONG ---------- */
  const handleApproveHopDong = async (row) => {
    if (!window.confirm(`Bạn có chắc chắn muốn duyệt hợp đồng ${row["SO_HD"]}?`)) return;

    setLoading(true);
    try {
      // Chỉ gửi Key và trường cần update
      const payload = {
        "SO_HD": row["SO_HD"],
        "TRẠNG THÁI": "Đã duyệt",
      };

      await authUtils.apiRequest("HOPDONG", "Edit", {
        Rows: [payload],
      });
      toast.success("Đã duyệt hợp đồng thành công");
      loadAll();
    } catch (e) {
      console.error(e);
      toast.error("Lỗi khi duyệt hợp đồng: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 max-w-[1600px]">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 shadow-lg rounded-xl px-4 sm:px-5 py-3 sm:py-4 mb-3 sm:mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-2 rounded-xl shadow-lg">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                  Quản lý Hợp đồng
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Tổng số: <span className="font-semibold text-blue-600">{filteredList.length}</span> hợp đồng
                </p>
              </div>
            </div>

            <button
              className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all shadow-sm"
              onClick={loadAll}
              title="Làm mới"
            >
              <RefreshCw className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </button>
          </div>
        </header>

        {/* Search / Filter / Actions */}
        <div className="mb-3 sm:mb-4 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                debouncedSearch(e.target.value);
              }}
              placeholder="Tìm kiếm (SO_HD, ID_KH_REF...)"
              className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-800 dark:text-white text-sm shadow-sm"
            />
          </div>

          <div className="flex gap-2">
            <button
              className="px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg flex items-center shadow-sm text-sm font-medium"
              onClick={() => setShowFilterPanel(!showFilterPanel)}
            >
              <Filter className="h-4 w-4 mr-1.5" />
              Lọc
            </button>

            <button
              className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center shadow-md text-sm font-medium"
              onClick={exportToExcel}
            >
              <Download className="h-4 w-4 mr-1.5" />
              Xuất Excel
            </button>

            <button
              className="px-3 py-2 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white rounded-lg flex items-center shadow-md text-sm font-medium"
              onClick={() => setShowCreateHDModal(true)}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Tạo hợp đồng
            </button>

            <button
              className="px-3 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg flex items-center shadow-md text-sm font-medium"
              onClick={() => setShowCreatePLWizard(true)}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Tạo phụ lục
            </button>
          </div>
        </div>

        {/* Filter Panel */}
        {showFilterPanel && (
          <div className="mb-3 sm:mb-4 bg-white dark:bg-gray-800 p-3 sm:p-4 rounded-xl shadow-md">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
              <Filter className="h-4 w-4 mr-2 text-blue-600" />
              Bộ lọc
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Khách hàng
                </label>
                <select
                  value={filters.idKh}
                  onChange={(e) => setFilters({ ...filters, idKh: e.target.value })}
                  className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                >
                  <option value="">Tất cả</option>
                  {khtnList.map((kh) => (
                    <option key={kh["ID_KH"]} value={kh["ID_KH"]}>
                      {kh["ID_KH"]} - {kh["TÊN CÔNG TY"]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Từ ngày
                </label>
                <input
                  type="date"
                  value={filters.tuNgay}
                  onChange={(e) => setFilters({ ...filters, tuNgay: e.target.value })}
                  className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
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
                  className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Trạng thái
                </label>
                <select
                  value={filters.trangThai}
                  onChange={(e) => setFilters({ ...filters, trangThai: e.target.value })}
                  className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                >
                  <option value="">Tất cả</option>
                  <option value="Chờ duyệt">Chờ duyệt</option>
                  <option value="Đã duyệt">Đã duyệt</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end mt-3">
              <button
                onClick={() => setFilters({ idKh: "", tuNgay: "", denNgay: "", trangThai: "" })}
                className="px-3 py-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 text-sm font-medium"
              >
                Xóa bộ lọc
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-white dark:bg-gray-800 p-3 sm:p-4 rounded-xl shadow-md">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
              Danh sách Hợp đồng
            </h2>
          </div>

          {loading ? (
            <div className="animate-pulse space-y-2">
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-t-lg"></div>
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-14 bg-gray-100 dark:bg-gray-800"></div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600">
                  <tr>
                    <th
                      className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("SO_HD")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Số hợp đồng</span>
                        {sortColumn === "SO_HD" ? (
                          sortDirection === "asc" ? (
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
                      onClick={() => handleSort("KHACH_HANG")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Khách hàng</span>
                        {sortColumn === "KHACH_HANG" ? (
                          sortDirection === "asc" ? (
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
                      onClick={() => handleSort("NGAY_HD")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Ngày HĐ</span>
                        {sortColumn === "NGAY_HD" ? (
                          sortDirection === "asc" ? (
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
                      onClick={() => handleSort("NGUOI_DAI_DIEN")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Người đại diện</span>
                        {sortColumn === "NGUOI_DAI_DIEN" ? (
                          sortDirection === "asc" ? (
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
                      onClick={() => handleSort("CHUC_VU")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Chức vụ</span>
                        {sortColumn === "CHUC_VU" ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="h-3 w-3" />
                          ) : (
                            <ArrowDown className="h-3 w-3" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      TT trước ƯĐ
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      TT ƯĐ
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      TT sau ƯĐ
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      TT VAT
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      TT sau VAT
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Chi phí khác
                    </th>
                    <th
                      className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("TONG_TIEN")}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Tổng tiền HĐ</span>
                        {sortColumn === "TONG_TIEN" ? (
                          sortDirection === "asc" ? (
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
                      onClick={() => handleSort("DA_THANH_TOAN")}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Đã thanh toán</span>
                        {sortColumn === "DA_THANH_TOAN" ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="h-3 w-3" />
                          ) : (
                            <ArrowDown className="h-3 w-3" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      PL đi kèm
                    </th>
                    <th
                      className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("TRANG_THAI")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Trạng thái</span>
                        {sortColumn === "TRANG_THAI" ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="h-3 w-3" />
                          ) : (
                            <ArrowDown className="h-3 w-3" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Thao tác
                    </th>
                  </tr>
                </thead>

                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {pageItems.length ? (
                    pageItems.map((row) => {
                      const kh = khtnList.find((k) => k["ID_KH"] === row["ID_KH_REF"]);
                      const totals = calculateTotals(row["SO_HD"]);

                      return (
                        <tr key={row["SO_HD"]} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                          <td className="px-3 py-2.5 whitespace-nowrap text-xs font-medium text-gray-900 dark:text-white">
                            {row["SO_HD"]}
                          </td>

                          <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-300">
                            <div className="flex items-center">
                              <Building2 className="h-3.5 w-3.5 mr-1.5 text-blue-500" />
                              <span className="font-medium">
                                {kh["TÊN CÔNG TY"]}
                              </span>
                            </div>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                            <div className="flex items-center">
                              <Calendar className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                              {formatDisplayDate(row["NGÀY HỢP ĐỒNG"])}
                            </div>
                          </td>

                          <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-200">
                            {row["NGƯỜI ĐẠI DIỆN"] || "-"}
                          </td>

                          <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-200">
                            {row["CHỨC VỤ"] || "-"}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right text-gray-700 dark:text-gray-200">
                            {formatCurrency(totals["TT TRƯỚC ƯU ĐÃI"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right text-red-600 dark:text-red-400">
                            -{formatCurrency(totals["TT ƯU ĐÃI"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right text-gray-700 dark:text-gray-200">
                            {formatCurrency(totals["TT SAU ƯU ĐÃI"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right text-gray-700 dark:text-gray-200">
                            {formatCurrency(totals["TT VAT"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right text-gray-700 dark:text-gray-200">
                            {formatCurrency(totals["TT SAU VAT"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right text-gray-700 dark:text-gray-200">
                            {formatCurrency(totals["CHI PHÍ KHÁC"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right text-blue-700 dark:text-blue-400 font-bold ">
                            {formatCurrency(totals["TỔNG TIỀN"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right text-green-700 dark:text-green-400 font-bold">
                            {formatCurrency(paymentsByHopDong.get(row["SO_HD"]) || 0)}
                          </td>

                          <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-200">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenPhuLuc(row["SO_HD"]);
                              }}
                              className="text-blue-600 hover:text-blue-800 hover:underline font-medium focus:outline-none"
                            >
                              {phuLucData[row["SO_HD"]]?.length > 0
                                ? `${phuLucData[row["SO_HD"]].length} phụ lục`
                                : "Chưa có phụ lục"}
                            </button>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${row["TRẠNG THÁI"] === "Đã duyệt" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" :
                              "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                              }`}>
                              {row["TRẠNG THÁI"] || "Chờ duyệt"}
                            </span>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                onClick={() => handlePrintHopDong(row)}
                                className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg"
                                title="In hợp đồng"
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </button>

                              {row["TRẠNG THÁI"] === "Đã duyệt" ? (
                                <>
                                  <button
                                    onClick={() => handleOpenPaymentHistory(row)}
                                    className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                    title="Quản lý thanh toán"
                                  >
                                    <DollarSign className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  onClick={() => handleApproveHopDong(row)}
                                  className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg"
                                  title="Duyệt hợp đồng"
                                >
                                  <div className="flex items-center gap-1 font-bold text-xs uppercase">
                                    Duyệt
                                  </div>
                                </button>
                              )}



                              <button
                                onClick={() => openView(row)}
                                className="p-1.5 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg"
                                title="Xem chi tiết"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>

                              <button
                                onClick={() => openEdit(row)}
                                className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg"
                                title="Sửa"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>

                              <button
                                onClick={() => openDelete(row)}
                                className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
                                title="Xóa"
                              >
                                <Trash className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={16} className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                        Không có hợp đồng
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!!filteredList.length && !loading && (
            <div className="flex flex-col sm:flex-row justify-between items-center border-t border-gray-200 dark:border-gray-700 pt-3 mt-3 gap-2">
              <div className="flex items-center">
                <span className="text-xs text-gray-700 dark:text-gray-300 mr-2">Hiển thị</span>
                <select
                  className="border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1 text-xs bg-white dark:bg-gray-800 dark:text-white"
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(parseInt(e.target.value, 10))}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-700 dark:text-gray-300">
                  Trang {currentPage} / {totalPages}
                </span>

                <nav className="flex gap-1">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className={`px-2 py-1 rounded-lg text-xs font-medium ${currentPage === 1
                      ? "bg-gray-100 dark:bg-gray-700 text-gray-400"
                      : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600"
                      }`}
                  >
                    Đầu
                  </button>

                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className={`p-1 rounded-lg ${currentPage === 1
                      ? "bg-gray-100 dark:bg-gray-700 text-gray-400"
                      : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600"
                      }`}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>

                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className={`p-1 rounded-lg ${currentPage === totalPages
                      ? "bg-gray-100 dark:bg-gray-700 text-gray-400"
                      : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600"
                      }`}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className={`px-2 py-1 rounded-lg text-xs font-medium ${currentPage === totalPages
                      ? "bg-gray-100 dark:bg-gray-700 text-gray-400"
                      : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600"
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

      <ToastContainer position="top-right" autoClose={3000} theme="colored" />

      {/* Create Hợp Đồng Modal */}
      {showCreateHDModal && (
        <CreateHopDongModal
          khtnList={khtnList}
          hopDongList={hopDongList}
          onClose={() => setShowCreateHDModal(false)}
          onSuccess={async () => {
            setShowCreateHDModal(false);
            await loadHopDongOnly();
          }}
        />
      )}

      {/* Create Phụ Lục Wizard */}
      {showCreatePLWizard && (
        <CreatePhuLucFromBaoGiaWizard
          khtnList={khtnList}
          hopDongList={hopDongList}
          onClose={() => setShowCreatePLWizard(false)}
          onSuccess={async () => {
            setShowCreatePLWizard(false);
            await loadHopDongOnly();
          }}
        />
      )}

      {/* Detail Modal */}
      {showDetailModal && viewHopDong && (
        <HopDongDetailModal
          hopDong={viewHopDong}
          phuLuc={viewPhuLuc}
          khtnList={khtnList}
          onClose={() => {
            setShowDetailModal(false);
            setViewHopDong(null);
            setViewPhuLuc([]);
          }}
        />
      )}

      {/* Edit Modal */}
      {showEditModal && editHopDong && (
        <EditHopDongModal
          hopDong={editHopDong}
          setHopDong={setEditHopDong}
          khtnList={khtnList}
          onClose={() => {
            setShowEditModal(false);
            setEditHopDong(null);
          }}
          onSave={saveEdit}
          isSubmitting={isSubmitting}
        />
      )}

      {/* Delete Confirm */}
      {showDeleteConfirmation && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-5">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">Xác nhận xóa</h2>
              <button
                onClick={() => {
                  setShowDeleteConfirmation(false);
                  setItemToDelete(null);
                }}
                className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-gray-700 dark:text-gray-200">
              Xóa hợp đồng <strong>{itemToDelete?.["SO_HD"]}</strong>? (Sẽ xóa cả phụ lục)
            </p>

            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => {
                  setShowDeleteConfirmation(false);
                  setItemToDelete(null);
                }}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
              >
                Hủy
              </button>
              <button
                onClick={deleteHopDong}
                className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 shadow-md text-sm font-medium"
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment History Modal */}
      {showPaymentHistoryModal && selectedHopDongForPayment && (
        <HopDongPaymentHistoryModal
          hopDong={selectedHopDongForPayment}
          khtnList={khtnList}
          taiKhoanList={taiKhoanList}
          onClose={handleClosePaymentHistory}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}

/* ===================== CREATE HỢP ĐỒNG MODAL (tạo hợp đồng cơ bản) ===================== */
function CreateHopDongModal({ khtnList, hopDongList, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [idKh, setIdKh] = useState("");
  const soHdTouchedRef = useRef(false);

  const [formData, setFormData] = useState({
    "SO_HD": "",
    "ID_KH_REF": "",
    "NGÀY HỢP ĐỒNG": formatDate(new Date()),
    "NGƯỜI ĐẠI DIỆN": "",
    "CHỨC VỤ": "",
    "TRẠNG THÁI": "Chờ duyệt",
  });

  const kh = useMemo(() => khtnList.find((x) => x["ID_KH"] === idKh), [khtnList, idKh]);

  // Auto sinh SO_HD khi có KH + ngày hợp đồng
  useEffect(() => {
    if (soHdTouchedRef.current) return;
    const tenVT = kh?.["TÊN VIẾT TẮT"];
    if (!tenVT) return;
    if (!formData["NGÀY HỢP ĐỒNG"]) return;

    const soHd = generateSoHD(hopDongList, tenVT, formData["NGÀY HỢP ĐỒNG"]);
    if (!soHd) return;
    setFormData((prev) => ({ ...prev, "SO_HD": soHd }));
    // eslint-disable-next-line
  }, [kh, formData["NGÀY HỢP ĐỒNG"]]);

  // Auto fill NGƯỜI ĐẠI DIỆN, CHỨC VỤ từ KHTN khi chọn KH
  useEffect(() => {
    if (kh) {
      setFormData((prev) => ({
        ...prev,
        "ID_KH_REF": idKh,
        "NGƯỜI ĐẠI DIỆN": kh["NGƯỜI ĐẠI DIỆN"] || "",
        "CHỨC VỤ": kh["CHỨC VỤ"] || "",
      }));
    }
    // eslint-disable-next-line
  }, [kh]);

  const handleSave = async () => {
    if (!formData["SO_HD"]) return toast.error("Thiếu số hợp đồng");
    if (!formData["ID_KH_REF"]) return toast.error("Thiếu khách hàng");
    if (!formData["NGÀY HỢP ĐỒNG"]) return toast.error("Thiếu ngày hợp đồng");

    setLoading(true);
    try {
      await authUtils.apiRequest("HOPDONG", "Add", { Rows: [formData] });
      toast.success("Tạo hợp đồng thành công! Bạn có thể thêm phụ lục cho hợp đồng này.");
      onSuccess && onSuccess();
    } catch (e) {
      console.error(e);
      toast.error("Không thể tạo hợp đồng");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[95vh] flex flex-col">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2 text-purple-600" />
            Tạo hợp đồng mới (thông tin cơ bản)
          </h2>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 text-sm text-blue-800 dark:text-blue-200">
            <p className="font-medium">Lưu ý:</p>
            <p>Bạn đang tạo hợp đồng cơ bản. Sau khi tạo, bạn có thể thêm phụ lục hợp đồng từ báo giá.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="md:col-span-2">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Khách hàng *</label>
              <KhtnAutocomplete
                khtnList={khtnList}
                value={idKh}
                onSelect={(value) => setIdKh(value)}
                placeholder="Nhập mã hoặc tên khách hàng..."
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Số hợp đồng *</label>
              <input
                value={formData["SO_HD"]}
                onChange={(e) => {
                  soHdTouchedRef.current = true;
                  setFormData((prev) => ({ ...prev, "SO_HD": e.target.value }));
                }}
                className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                placeholder="Tự động sinh hoặc nhập thủ công"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Ngày hợp đồng *</label>
              <input
                type="date"
                value={formData["NGÀY HỢP ĐỒNG"]}
                onChange={(e) => setFormData((prev) => ({ ...prev, "NGÀY HỢP ĐỒNG": e.target.value }))}
                className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Người đại diện</label>
              <input
                value={formData["NGƯỜI ĐẠI DIỆN"] || ""}
                onChange={(e) => setFormData((prev) => ({ ...prev, "NGƯỜI ĐẠI DIỆN": e.target.value }))}
                className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Chức vụ</label>
              <input
                value={formData["CHỨC VỤ"] || ""}
                onChange={(e) => setFormData((prev) => ({ ...prev, "CHỨC VỤ": e.target.value }))}
                className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Trạng thái</label>
              <select
                value={formData["TRẠNG THÁI"]}
                onChange={(e) => setFormData((prev) => ({ ...prev, "TRẠNG THÁI": e.target.value }))}
                className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              >
                <option value="Chờ duyệt">Chờ duyệt</option>
                <option value="Đã duyệt">Đã duyệt</option>
              </select>
            </div>
          </div>
        </div>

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
              disabled={loading || !formData["SO_HD"] || !formData["ID_KH_REF"]}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-700 hover:to-purple-800 shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Đang lưu..." : "Tạo hợp đồng"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===================== CREATE PHỤ LỤC WIZARD (chọn HĐ -> BG -> hạng mục) ===================== */
/* ===================== CREATE PHỤ LỤC WIZARD (4 TABS) - FIXED ===================== */
function CreatePhuLucFromBaoGiaWizard({ khtnList, hopDongList, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(1);

  const [selectedSoHD, setSelectedSoHD] = useState("");
  const [phuLucList, setPhuLucList] = useState([]);
  const [searchHopDong, setSearchHopDong] = useState("");
  const [showHopDongDropdown, setShowHopDongDropdown] = useState(false);

  const [baoGiaList, setBaoGiaList] = useState([]);
  const [selectedBaoGia, setSelectedBaoGia] = useState(null);
  const [searchBaoGia, setSearchBaoGia] = useState("");
  const [showBaoGiaDropdown, setShowBaoGiaDropdown] = useState(false);

  // Tab 2: Hạng mục
  const [chiTietBaoGia, setChiTietBaoGia] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);

  // Tab 3: Chi phí khác
  const [chiPhiKhacList, setChiPhiKhacList] = useState([]);
  const [selectedChiPhi, setSelectedChiPhi] = useState([]);
  const [overrideTTPhuLuc, setOverrideTTPhuLuc] = useState({}); // Lưu giá trị TT phụ lục được override {index: value}

  // Tab 4: Điều kiện thanh toán
  const [dieuKienTTList, setDieuKienTTList] = useState([]);
  const [selectedDKTT, setSelectedDKTT] = useState([]);

  const [formData, setFormData] = useState({
    "SỐ PHỤ LỤC": "",
    "SO_HD_REF": "",
    "ID_KH_REF": "",
    "ID_BG_REF": "",
    "NGÀY PHỤ LỤC": formatDate(new Date()),

    "TT TRƯỚC ƯU ĐÃI": 0,
    "PT ƯU ĐÃI": 0,
    "TT ƯU ĐÃI": 0,
    "TT SAU ƯU ĐÃI": 0,
    "PT VAT": 0,
    "TT VAT": 0,
    "TT SAU VAT": 0,
    "CHI PHÍ KHÁC": 0,
    "TỔNG TIỀN": 0,

    "SỐ BUỔI": 0,
    "THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)": "",
    "THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)": "",
    "TỪ NGÀY": "",
    "ĐẾN NGÀY": "",
    "TRẠNG THÁI": "Chờ duyệt",
  });

  const selectedHD = useMemo(() => hopDongList.find((x) => x["SO_HD"] === selectedSoHD), [hopDongList, selectedSoHD]);

  const loadPhuLucByHD = async (soHd) => {
    setLoading(true);
    try {
      const pl = await authUtils.apiRequest("PHULUC_HOPDONG", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: `Filter(PHULUC_HOPDONG, [SO_HD_REF] = "${soHd}")`,
        },
      });
      setPhuLucList(pl || []);
    } catch (e) {
      console.error("Lỗi load phụ lục:", e);
      toast.error("Không thể tải danh sách phụ lục");
      setPhuLucList([]);
    } finally {
      setLoading(false);
    }
  };

  const loadBaoGiaByKH = async (idKhValue) => {
    setLoading(true);
    console.log("🔍 Loading báo giá cho khách hàng:", idKhValue);
    try {
      const bg = await authUtils.apiRequest("BAOGIA", "Find", {
        Properties: {
          Selector: `Filter(BAOGIA, [ID_KH_REF] = "${idKhValue}")`
        }
      });
      console.log("✅ Đã tải được", bg?.length || 0, "báo giá cho khách hàng", idKhValue);
      console.log("📋 Danh sách báo giá:", bg);
      setBaoGiaList(bg || []);
    } catch (e) {
      console.error("❌ Lỗi load báo giá:", e);
      toast.error("Không thể tải danh sách báo giá: " + (e.message || ""));
      setBaoGiaList([]);
    } finally {
      setLoading(false);
    }
  };

  const loadChiTietBaoGia = async (idBg) => {
    setLoading(true);
    try {
      const ct = await authUtils.apiRequest("CHITIET_BAOGIA", "Find", {
        Properties: {
          Selector: `Filter(CHITIET_BAOGIA, [ID_BG_REF] = "${idBg}")`
        }
      });
      console.log("✅ Đã tải được", ct?.length || 0, "hạng mục cho báo giá", idBg);
      setChiTietBaoGia(ct || []);
      setSelectedItems((ct || []).map((_, idx) => idx));
    } catch (e) {
      console.error("❌ Lỗi load chi tiết báo giá:", e);
      toast.error("Không thể tải chi tiết báo giá: " + (e.message || ""));
      setChiTietBaoGia([]);
      setSelectedItems([]);
    } finally {
      setLoading(false);
    }
  };

  const loadChiPhiKhac = async (idBg) => {
    setLoading(true);
    try {
      const cpk = await authUtils.apiRequest("CHIPHIKHAC_BG", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: `Filter(CHIPHIKHAC_BG, [ID_BG_REF] = "${idBg}")`,
        },
      });
      setChiPhiKhacList(cpk || []);
      setSelectedChiPhi((cpk || []).map((_, idx) => idx));
    } catch (e) {
      console.error("Lỗi load chi phí khác:", e);
      toast.error("Không thể tải chi phí khác: " + (e.message || ""));
      setChiPhiKhacList([]);
      setSelectedChiPhi([]);
    } finally {
      setLoading(false);
    }
  };

  const loadDieuKienTT = async (idBg) => {
    setLoading(true);
    try {
      const dktt = await authUtils.apiRequest("DKTT_BG", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: `Filter(DKTT_BG, [ID_BBGTH] = "${idBg}")`,
        },
      });
      setDieuKienTTList(dktt || []);
      setSelectedDKTT((dktt || []).map((_, idx) => idx));
    } catch (e) {
      console.error("Lỗi load điều kiện thanh toán:", e);
      toast.error("Không thể tải điều kiện thanh toán: " + (e.message || ""));
      setDieuKienTTList([]);
      setSelectedDKTT([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedSoHD) {
      setBaoGiaList([]);
      setPhuLucList([]);
      setSelectedBaoGia(null);
      setChiTietBaoGia([]);
      setSelectedItems([]);
      setChiPhiKhacList([]);
      setSelectedChiPhi([]);
      setOverrideTTPhuLuc({}); // ✅ Reset override
      setDieuKienTTList([]);
      setSelectedDKTT([]);
      return;
    }

    const hd = hopDongList.find((x) => x["SO_HD"] === selectedSoHD);
    if (!hd) return;

    loadPhuLucByHD(selectedSoHD);

    if (hd["ID_KH_REF"]) {
      loadBaoGiaByKH(hd["ID_KH_REF"]);
    }

    setFormData((prev) => ({
      ...prev,
      "SO_HD_REF": selectedSoHD,
      "ID_KH_REF": hd["ID_KH_REF"] || "",
    }));
    // eslint-disable-next-line
  }, [selectedSoHD]);

  const handleSelectBaoGia = async (bg) => {
    setSelectedBaoGia(bg);
    setFormData((prev) => ({
      ...prev,
      "ID_BG_REF": bg?.["ID_BG"] || "",
      "PT ƯU ĐÃI": parseNumber(bg?.["PT ƯU ĐÃI"]) || 0,
      "PT VAT": parseNumber(bg?.["PT VAT"]) || 0,
      "SỐ BUỔI": parseNumber(bg?.["SỐ BUỔI"]) || 0,
    }));

    await Promise.all([
      loadChiTietBaoGia(bg?.["ID_BG"]),
      loadChiPhiKhac(bg?.["ID_BG"]),
      loadDieuKienTT(bg?.["ID_BG"]),
    ]);

    setActiveTab(1);
  };

  useEffect(() => {
    if (!selectedSoHD || !phuLucList) return;
    const soPhuLuc = generateSoPhuLuc(phuLucList, selectedSoHD);
    setFormData((prev) => ({ ...prev, "SỐ PHỤ LỤC": soPhuLuc }));
    // eslint-disable-next-line
  }, [selectedSoHD, phuLucList]);

  useEffect(() => {
    const tuNgay = formData["TỪ NGÀY"];
    const thangThucHien = parseNumber(formData["THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)"]);
    if (tuNgay && thangThucHien > 0) {
      const d = new Date(tuNgay);
      if (!isNaN(d.getTime())) {
        d.setMonth(d.getMonth() + thangThucHien);
        setFormData((prev) => ({ ...prev, "ĐẾN NGÀY": formatDate(d) }));
      }
    }
    // eslint-disable-next-line
  }, [formData["TỪ NGÀY"], formData["THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)"]]);

  // ⭐ TÍNH TOÁN TỔNG (ĐÃ SỬA ĐÚNG) - Chi phí khác tính theo logic giống BÁO GIÁ
  useEffect(() => {
    // 1. Tính tổng từ hạng mục đã chọn - LẤY TIỀN SAU VAT từ mỗi hạng mục (đã có sẵn)
    const selectedChiTiet = chiTietBaoGia.filter((_, idx) => selectedItems.includes(idx));

    // Tính tổng các giá trị từ hạng mục
    const tongTruoc = selectedChiTiet.reduce((sum, item) => sum + parseNumber(item["THÀNH TIỀN"]), 0);
    const tongUuDai = selectedChiTiet.reduce((sum, item) => sum + parseNumber(item["TIỀN ƯU ĐÃI"]), 0);
    const tongSauUuDai = selectedChiTiet.reduce((sum, item) => sum + parseNumber(item["TIỀN SAU ƯU ĐÃI"]), 0);
    const tongVat = selectedChiTiet.reduce((sum, item) => sum + parseNumber(item["TIỀN VAT"]), 0);
    const tongSauVat = selectedChiTiet.reduce((sum, item) => sum + parseNumber(item["TIỀN SAU VAT"]), 0);

    // ✅ TÍNH TỔNG GIÁ TRỊ MODULE TỪ HÀNG MỤC ĐÃ CHỌN
    const tongModule = selectedChiTiet.reduce((sum, hangMuc) => {
      const dvt = (hangMuc.DVT || '').toLowerCase();
      return dvt === 'module' ? sum + parseNumber(hangMuc["Gia_ban"]) : sum;
    }, 0);

    // 2. Tính chi phí khác theo LOGIC GIỐNG BÁO GIÁ (có hỗ trợ override)
    const selectedCPK = chiPhiKhacList.filter((_, idx) => selectedChiPhi.includes(idx));
    const tongChiPhiKhac = selectedCPK.reduce((sum, item, arrayIdx) => {
      // Tìm index gốc trong chiPhiKhacList
      const originalIdx = chiPhiKhacList.findIndex(cpk => cpk === item);

      // ✅ SỬ DỤNG HÀM calculateTTPhuLucMoi (có kiểm tra override)
      const ttPhuLucMoi = calculateTTPhuLucMoi(item, originalIdx);

      const ptPhi = parseNumber(item["PT PHÍ XD BAN ĐẦU"]);
      const thanhTien = (ttPhuLucMoi * ptPhi) / 100;

      const ptVatCPK = parseNumber(item["PT VAT"]);
      const tienVatCPK = (thanhTien * ptVatCPK) / 100;
      const thanhTienSauVat = thanhTien + tienVatCPK;

      return sum + thanhTienSauVat;
    }, 0);

    setFormData((prev) => ({
      ...prev,
      "TT TRƯỚC ƯU ĐÃI": tongTruoc,
      "TT ƯU ĐÃI": tongUuDai,
      "TT SAU ƯU ĐÃI": tongSauUuDai,
      "TT VAT": tongVat,
      "TT SAU VAT": tongSauVat,
      "CHI PHÍ KHÁC": tongChiPhiKhac,
      "TỔNG TIỀN": tongSauVat + tongChiPhiKhac,
      // PT ƯU ĐÃI và PT VAT giữ nguyên từ báo giá, không tính lại
    }));
    // eslint-disable-next-line
  }, [selectedItems, chiTietBaoGia, selectedChiPhi, chiPhiKhacList, overrideTTPhuLuc]);

  const toggleItemSelection = (index) => {
    setSelectedItems((prev) => (prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]));
  };

  const toggleChiPhiSelection = (index) => {
    setSelectedChiPhi((prev) => (prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]));
  };

  const toggleDKTTSelection = (index) => {
    setSelectedDKTT((prev) => (prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]));
  };

  // ✅ Hàm tính TT phụ lục (mới) - Kiểm tra override hoặc tính tự động
  const calculateTTPhuLucMoi = (item, idx) => {
    // Nếu có giá trị override, dùng ngay
    if (overrideTTPhuLuc[idx] !== undefined && overrideTTPhuLuc[idx] !== null && overrideTTPhuLuc[idx] !== '') {
      return parseNumber(overrideTTPhuLuc[idx]);
    }

    // Nếu không, tính tự động
    const selectedChiTiet = chiTietBaoGia.filter((_, i) => selectedItems.includes(i));
    const tongModule = selectedChiTiet.reduce((sum, hangMuc) => {
      const dvt = (hangMuc.DVT || '').toLowerCase();
      return dvt === 'module' ? sum + parseNumber(hangMuc["Gia_ban"]) : sum;
    }, 0);

    const tongTruoc = selectedChiTiet.reduce((sum, item) => sum + parseNumber(item["THÀNH TIỀN"]), 0);
    const loaiPhi = (item["LOẠI PHÍ"] || '').toLowerCase();

    if (loaiPhi.includes('public')) {
      return parseNumber(item["TT BÁO GIÁ"]);
    } else if (loaiPhi.includes('duy trì')) {
      return tongModule;
    } else {
      return tongTruoc;
    }
  };

  // Hàm tính toán lại giá trị cho 1 dòng chi tiết
  const calcDetailLine = (line) => {
    const gia = parseNumber(line["Gia_ban"]);
    const sl = Math.max(0, parseNumber(line["SỐ LƯỢNG"]));
    const thanhTien = gia * sl;

    const ptUuDai = Math.max(0, Math.min(100, parseNumber(line["PT ƯU ĐÃI"])));
    const tienUuDai = (thanhTien * ptUuDai) / 100;
    const tienSauUuDai = thanhTien - tienUuDai;

    const ptVat = Math.max(0, Math.min(100, parseNumber(line["PT VAT"])));
    const tienVat = (tienSauUuDai * ptVat) / 100;
    const tienSauVat = tienSauUuDai + tienVat;

    return {
      ...line,
      "THÀNH TIỀN": thanhTien,
      "PT ƯU ĐÃI": ptUuDai,
      "TIỀN ƯU ĐÃI": tienUuDai,
      "TIỀN SAU ƯU ĐÃI": tienSauUuDai,
      "PT VAT": ptVat,
      "TIỀN VAT": tienVat,
      "TIỀN SAU VAT": tienSauVat,
    };
  };

  // Hàm update chi tiết hạng mục
  const updateChiTietBaoGia = (index, patch) => {
    setChiTietBaoGia((prev) => prev.map((item, i) => (i === index ? calcDetailLine({ ...item, ...patch }) : item)));
  };

  // Hàm update chi phí khác
  const updateChiPhiKhacItem = (index, patch) => {
    setChiPhiKhacList((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  // Hàm update điều kiện thanh toán
  const updateDieuKienTT = (index, patch) => {
    setDieuKienTTList((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const handleSave = async () => {
    if (!formData["SỐ PHỤ LỤC"]) return toast.error("Thiếu số phụ lục");
    if (!formData["SO_HD_REF"]) return toast.error("Thiếu hợp đồng");
    if (!formData["ID_KH_REF"]) return toast.error("Thiếu khách hàng");
    if (!formData["ID_BG_REF"]) return toast.error("Thiếu báo giá");
    if (!formData["NGÀY PHỤ LỤC"]) return toast.error("Thiếu ngày phụ lục");
    if (selectedItems.length === 0) return toast.error("Chọn ít nhất 1 hạng mục từ báo giá");

    setLoading(true);
    try {
      console.log("=== TẠO PHỤ LỤC ===");

      // 1) Tạo PHULUC_HOPDONG
      console.log("Bước 1: Tạo PHULUC_HOPDONG...");
      await authUtils.apiRequest("PHULUC_HOPDONG", "Add", { Rows: [formData] });

      // 2) Tạo HANGMUC_PLHD
      console.log("Bước 2: Tạo HANGMUC_PLHD...");
      const hangMucData = chiTietBaoGia
        .filter((_, index) => selectedItems.includes(index))
        .map((item, idx) => {
          const thanhTien = parseNumber(item["THÀNH TIỀN"]);
          const ptUuDai = parseNumber(formData["PT ƯU ĐÃI"]);
          const tienUuDai = (thanhTien * ptUuDai) / 100;
          const tienSauUuDai = thanhTien - tienUuDai;

          const ptVat = parseNumber(formData["PT VAT"]);
          const tienVat = (tienSauUuDai * ptVat) / 100;
          const tienSauVat = tienSauUuDai + tienVat;

          return {
            "ID_PLHD": generateIdPLHD(formData["SỐ PHỤ LỤC"], idx),
            "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC"],
            "Ma_HHDV_REF": item["Ma_HHDV_REF"] || "",
            "Ten_hang_hoa_Dich_vu": item["Ten_hang_hoa_Dich_vu"] || "",
            "Thong_tin_chi_tiet": item["Thong_tin_chi_tiet"] || "",
            "DVT": item["DVT"] || "",
            "Gia_ban": parseNumber(item["Gia_ban"]),
            "SỐ LƯỢNG": parseNumber(item["SỐ LƯỢNG"]),
            "THÀNH TIỀN": thanhTien,
            "PT ƯU ĐÃI": ptUuDai,
            "TIỀN ƯU ĐÃI": tienUuDai,
            "TIỀN SAU ƯU ĐÃI": tienSauUuDai,
            "PT VAT": ptVat,
            "TIỀN VAT": tienVat,
            "TIỀN SAU VAT": tienSauVat,
            "GHI CHÚ": "",
          };
        });

      await authUtils.apiRequest("HANGMUC_PLHD", "Add", { Rows: hangMucData });

      // 3) Tạo CHI PHÍ KHÁC - SỬ DỤNG LOGIC MỚI (Phí Public, Phí duy trì, Override)
      if (selectedChiPhi.length > 0) {
        console.log("Bước 3: Tạo CHIPHIKHAC_PLHD...");

        const chiPhiData = chiPhiKhacList
          .filter((_, index) => selectedChiPhi.includes(index))
          .map((item, idx) => {
            // Tìm index gốc trong chiPhiKhacList
            const originalIdx = chiPhiKhacList.findIndex(cpk => cpk === item);

            // ✅ SỬ DỤNG HÀM calculateTTPhuLucMoi (có kiểm tra override + logic theo loại phí)
            const ttPhuLucMoi = calculateTTPhuLucMoi(item, originalIdx);

            const ptPhi = parseNumber(item["PT PHÍ XD BAN ĐẦU"]);
            const thanhTien = (ttPhuLucMoi * ptPhi) / 100;

            const ptVat = parseNumber(item["PT VAT"]);
            const tienVat = (thanhTien * ptVat) / 100;
            const thanhTienSauVat = thanhTien + tienVat;

            return {
              "ID_CPK_PLHD": `${formData["SỐ PHỤ LỤC"]}_CPK_${String(idx + 1).padStart(3, "0")}`,
              "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC"],
              "LOẠI PHÍ": item["LOẠI PHÍ"] || "",
              "DVT": item["DVT"] || "",
              "TT PLHD": ttPhuLucMoi, // ✅ GIÁ TRỊ ĐÚNG THEO LOGIC MỚI
              "PT PHÍ XD BAN ĐẦU": ptPhi,
              "THÀNH TIỀN": thanhTien,
              "PT VAT": ptVat,
              "THÀNH TIỀN SAU VAT": thanhTienSauVat,
            };
          });

        console.log("Dữ liệu chi phí khác (theo logic mới):", chiPhiData);
        await authUtils.apiRequest("CHIPHIKHAC_PLHD", "Add", { Rows: chiPhiData });
      }

      // 4) Tạo ĐIỀU KIỆN THANH TOÁN
      if (selectedDKTT.length > 0) {
        console.log("Bước 4: Tạo DKTT_PLHD...");

        const tongTienPhuLuc = parseNumber(formData["TỔNG TIỀN"]);

        const dkttData = dieuKienTTList
          .filter((_, index) => selectedDKTT.includes(index))
          .map((item, idx) => {
            const ptThanhToan = parseNumber(item["PT THANH TOÁN"]);
            const tienThanhToan = (tongTienPhuLuc * ptThanhToan) / 100;

            return {
              "IDDKTT": `${formData["SỐ PHỤ LỤC"]}_DKTT_${String(idx + 1).padStart(3, "0")}`,
              "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC"],
              "LẦN THANH TOÁN": item["LẦN THANH TOÁN"] || "",
              "PT THANH TOÁN": ptThanhToan,
              "TIỀN THANH TOÁN": tienThanhToan,
              "THANH TOÁN TRONG VÒNG (NGÀY)": item["THANH TOÁN TRONG VÒNG (NGÀY)"] || "",
              "SAU KHI": item["SAU KHI"] || "",
              "NỘI DUNG YÊU CẦU": item["NỘI DUNG YÊU CẦU"] || "",
              "NỘI DUNG THANH TOÁN": item["NỘI DUNG THANH TOÁN"] || "",
            };
          });

        console.log("Dữ liệu điều kiện thanh toán:", dkttData);
        await authUtils.apiRequest("DKTT_PLHD", "Add", { Rows: dkttData });
      }

      toast.success("Tạo phụ lục hợp đồng thành công!");
      onSuccess && onSuccess();
    } catch (e) {
      console.error("LỖI TẠO PHỤ LỤC:", e);
      toast.error("Không thể tạo phụ lục hợp đồng: " + (e.message || "Lỗi không xác định"));
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 1, name: "Thông tin phụ lục", icon: FileText },
    { id: 2, name: "Chi tiết hạng mục", icon: FileText },
    { id: 3, name: "Chi phí khác", icon: FileText },
    { id: 4, name: "Điều kiện thanh toán", icon: FileText },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-2 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2 text-blue-600" />
            Tạo phụ lục hợp đồng từ báo giá
          </h2>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Chọn HĐ + BG */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-700 dark:to-gray-600 rounded-xl p-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="relative">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Hợp đồng *
                  {hopDongList.length > 0 && (
                    <span className="ml-1 text-blue-600 dark:text-blue-400">
                      ({hopDongList.length} hợp đồng)
                    </span>
                  )}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchHopDong || (selectedSoHD && !showHopDongDropdown ? (() => {
                      const hd = hopDongList.find((x) => x["SO_HD"] === selectedSoHD);
                      const khItem = khtnList.find((k) => k["ID_KH"] === hd?.["ID_KH_REF"]);
                      return `${hd?.["SO_HD"]} - ${khItem?.["TÊN CÔNG TY"] || hd?.["ID_KH_REF"]} (${formatDisplayDate(hd?.["NGÀY HỢP ĐỒNG"])})`;
                    })() : "")}
                    onChange={(e) => setSearchHopDong(e.target.value)}
                    onFocus={() => {
                      setShowHopDongDropdown(true);
                      setSearchHopDong("");
                    }}
                    placeholder="Tìm kiếm hợp đồng..."
                    className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                  />
                  {showHopDongDropdown && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowHopDongDropdown(false)}
                      />
                      <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-80 overflow-y-auto">
                        {hopDongList
                          .filter((hd) => {
                            const searchLower = searchHopDong.toLowerCase();
                            const khItem = khtnList.find((k) => k["ID_KH"] === hd["ID_KH_REF"]);
                            return (
                              hd["SO_HD"]?.toLowerCase().includes(searchLower) ||
                              khItem?.["TÊN CÔNG TY"]?.toLowerCase().includes(searchLower) ||
                              hd["ID_KH_REF"]?.toLowerCase().includes(searchLower)
                            );
                          })
                          .map((hd) => {
                            const khItem = khtnList.find((k) => k["ID_KH"] === hd["ID_KH_REF"]);
                            return (
                              <div
                                key={hd["SO_HD"]}
                                onClick={() => {
                                  setSelectedSoHD(hd["SO_HD"]);
                                  setSearchHopDong("");
                                  setShowHopDongDropdown(false);
                                }}
                                className={`px-3 py-2 cursor-pointer hover:bg-blue-50 dark:hover:bg-gray-700 ${selectedSoHD === hd["SO_HD"]
                                  ? "bg-blue-100 dark:bg-gray-600"
                                  : ""
                                  }`}
                              >
                                <div className="text-sm text-gray-800 dark:text-white">
                                  {hd["SO_HD"]} - {khItem?.["TÊN CÔNG TY"] || hd["ID_KH_REF"]} ({formatDisplayDate(hd["NGÀY HỢP ĐỒNG"])})
                                </div>
                              </div>
                            );
                          })}
                        {hopDongList.filter((hd) => {
                          const searchLower = searchHopDong.toLowerCase();
                          const khItem = khtnList.find((k) => k["ID_KH"] === hd["ID_KH_REF"]);
                          return (
                            hd["SO_HD"]?.toLowerCase().includes(searchLower) ||
                            khItem?.["TÊN CÔNG TY"]?.toLowerCase().includes(searchLower) ||
                            hd["ID_KH_REF"]?.toLowerCase().includes(searchLower)
                          );
                        }).length === 0 && (
                            <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
                              Không tìm thấy hợp đồng
                            </div>
                          )}
                      </div>
                    </>
                  )}
                </div>
                {selectedSoHD && phuLucList.length > 0 && (
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Đã có {phuLucList.length} phụ lục: {phuLucList.map(pl => pl["SỐ PHỤ LỤC"]).join(", ")}
                  </div>
                )}
              </div>

              <div className="relative">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Báo giá của khách hàng *
                  {baoGiaList.length > 0 && (
                    <span className="ml-1 text-blue-600 dark:text-blue-400">
                      ({baoGiaList.length} báo giá)
                    </span>
                  )}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchBaoGia || (selectedBaoGia && !showBaoGiaDropdown ? `${selectedBaoGia["ID_BG"]} - ${formatDisplayDate(selectedBaoGia["NGÀY BÁO GIÁ"])} - ${formatCurrency(selectedBaoGia["TỔNG TIỀN"])}` : "")}
                    onChange={(e) => setSearchBaoGia(e.target.value)}
                    onFocus={() => {
                      if (!selectedSoHD || loading) return;
                      setShowBaoGiaDropdown(true);
                      setSearchBaoGia("");
                    }}
                    placeholder="Tìm kiếm báo giá..."
                    disabled={!selectedSoHD || loading}
                    className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                  />
                  {showBaoGiaDropdown && !loading && selectedSoHD && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setShowBaoGiaDropdown(false)}
                      />
                      <div className="absolute z-20 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-80 overflow-y-auto">
                        {baoGiaList
                          .filter((bg) => {
                            const searchLower = searchBaoGia.toLowerCase();
                            return (
                              bg["ID_BG"]?.toLowerCase().includes(searchLower) ||
                              bg["NGÀY BÁO GIÁ"]?.toLowerCase().includes(searchLower) ||
                              bg["TỔNG TIỀN"]?.toString().includes(searchLower)
                            );
                          })
                          .map((bg) => (
                            <div
                              key={bg["ID_BG"]}
                              onClick={() => {
                                handleSelectBaoGia(bg);
                                setSearchBaoGia("");
                                setShowBaoGiaDropdown(false);
                              }}
                              className={`px-3 py-2 cursor-pointer hover:bg-blue-50 dark:hover:bg-gray-700 ${selectedBaoGia?.["ID_BG"] === bg["ID_BG"]
                                ? "bg-blue-100 dark:bg-gray-600"
                                : ""
                                }`}
                            >
                              <div className="text-sm text-gray-800 dark:text-white">
                                {bg["ID_BG"]} - {formatDisplayDate(bg["NGÀY BÁO GIÁ"])} - {formatCurrency(bg["TỔNG TIỀN"])}
                              </div>
                            </div>
                          ))}
                        {baoGiaList.filter((bg) => {
                          const searchLower = searchBaoGia.toLowerCase();
                          return (
                            bg["ID_BG"]?.toLowerCase().includes(searchLower) ||
                            bg["NGÀY BÁO GIÁ"]?.toLowerCase().includes(searchLower) ||
                            bg["TỔNG TIỀN"]?.toString().includes(searchLower)
                          );
                        }).length === 0 && (
                            <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
                              Không tìm thấy báo giá
                            </div>
                          )}
                      </div>
                    </>
                  )}
                </div>

                {selectedSoHD && (() => {
                  const hd = hopDongList.find((x) => x["SO_HD"] === selectedSoHD);
                  const kh = khtnList.find((k) => k["ID_KH"] === hd?.["ID_KH_REF"]);
                  return kh ? (
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                      Đang lọc báo giá của: <span className="font-medium text-blue-600 dark:text-blue-400">{kh["TÊN CÔNG TY"]}</span>
                    </div>
                  ) : null;
                })()}
              </div>
            </div>
          </div>

          {/* Tabs */}
          {selectedBaoGia && (
            <>
              {/* Tab Navigation */}
              <div className="border-b border-gray-200 dark:border-gray-700">
                <div className="flex space-x-1 overflow-x-auto">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${activeTab === tab.id
                          ? "text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400"
                          : "text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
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
                {/* TAB 1: Thông tin phụ lục */}
                {activeTab === 1 && (
                  <div className="space-y-4">
                    <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                      Thông tin phụ lục
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Số phụ lục *</label>
                        <input
                          value={formData["SỐ PHỤ LỤC"]}
                          readOnly
                          className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Ngày phụ lục *</label>
                        <input
                          type="date"
                          value={formData["NGÀY PHỤ LỤC"]}
                          onChange={(e) => setFormData((prev) => ({ ...prev, "NGÀY PHỤ LỤC": e.target.value }))}
                          className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">PT ƯU ĐÃI (%)</label>
                        <input
                          type="number"
                          value={parseNumber(formData["PT ƯU ĐÃI"])}
                          onChange={(e) => setFormData((prev) => ({ ...prev, "PT ƯU ĐÃI": parseFloat(e.target.value) || 0 }))}
                          className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">PT VAT (%)</label>
                        <input
                          type="number"
                          value={parseNumber(formData["PT VAT"])}
                          onChange={(e) => setFormData((prev) => ({ ...prev, "PT VAT": parseFloat(e.target.value) || 0 }))}
                          className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Thời gian thực hiện (tháng)</label>
                        <input
                          type="number"
                          value={parseNumber(formData["THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)"])}
                          onChange={(e) => setFormData((prev) => ({ ...prev, "THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)": e.target.value }))}
                          className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                          placeholder="Số tháng"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Từ ngày</label>
                        <input
                          type="date"
                          value={formData["TỪ NGÀY"] || ""}
                          onChange={(e) => setFormData((prev) => ({ ...prev, "TỪ NGÀY": e.target.value }))}
                          className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Đến ngày (tự tính)</label>
                        <input
                          type="date"
                          value={formData["ĐẾN NGÀY"] || ""}
                          readOnly
                          className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Số buổi</label>
                        <input
                          type="number"
                          value={parseNumber(formData["SỐ BUỔI"])}
                          onChange={(e) => setFormData((prev) => ({ ...prev, "SỐ BUỔI": parseFloat(e.target.value) || 0 }))}
                          className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                        />
                      </div>
                    </div>

                    {/* Tổng kết */}
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 p-4 rounded-lg border border-green-200 dark:border-green-700">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        <div>
                          <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">TT trước ưu đãi</div>
                          <div className="font-semibold text-gray-900 dark:text-white">{formatCurrency(formData["TT TRƯỚC ƯU ĐÃI"])}</div>
                        </div>
                        <div>
                          <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">TT ưu đãi</div>
                          <div className="font-semibold text-red-600 dark:text-red-400">-{formatCurrency(formData["TT ƯU ĐÃI"])}</div>
                        </div>
                        <div>
                          <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">TT VAT</div>
                          <div className="font-semibold text-gray-900 dark:text-white">{formatCurrency(formData["TT VAT"])}</div>
                        </div>
                        <div>
                          <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">Chi phí khác</div>
                          <div className="font-semibold text-gray-900 dark:text-white">{formatCurrency(formData["CHI PHÍ KHÁC"])}</div>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-green-200 dark:border-green-700 flex justify-between items-center">
                        <span className="font-bold text-gray-800 dark:text-white">TỔNG TIỀN PHỤ LỤC:</span>
                        <span className="font-bold text-xl text-green-700 dark:text-green-400">{formatCurrency(formData["TỔNG TIỀN"])}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: Chi tiết hạng mục */}
                {activeTab === 2 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                        Chọn hạng mục từ báo giá: {selectedBaoGia["ID_BG"]}
                      </h3>
                      <label className="text-sm text-gray-700 dark:text-gray-200 flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedItems.length === chiTietBaoGia.length && chiTietBaoGia.length > 0}
                          onChange={() => {
                            if (selectedItems.length === chiTietBaoGia.length) setSelectedItems([]);
                            else setSelectedItems(chiTietBaoGia.map((_, i) => i));
                          }}
                        />
                        Chọn tất cả
                      </label>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-xs">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                          <tr>
                            <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Chọn</th>
                            <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Tên HHDV</th>
                            <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">DVT</th>
                            <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">SL</th>
                            <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Đơn giá</th>
                            <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Thành tiền</th>
                            <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">PT ƯĐ (%)</th>
                            <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Tiền ƯĐ</th>
                            <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Sau ƯĐ</th>
                            <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">PT VAT (%)</th>
                            <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Tiền VAT</th>
                            <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Sau VAT</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                          {chiTietBaoGia.map((item, idx) => (
                            <tr key={idx} className={selectedItems.includes(idx) ? "bg-blue-50 dark:bg-blue-900/20" : ""}>
                              <td className="px-2 py-2">
                                <input
                                  type="checkbox"
                                  checked={selectedItems.includes(idx)}
                                  onChange={() => toggleItemSelection(idx)}
                                />
                              </td>
                              <td className="px-2 py-2 text-xs text-gray-800 dark:text-gray-100">
                                <div className="font-medium">{item["Ten_hang_hoa_Dich_vu"]}</div>
                                <div className="text-[10px] text-gray-500">{item["Ma_HHDV_REF"]}</div>
                              </td>
                              <td className="px-2 py-2">
                                <input
                                  value={item["DVT"] || ""}
                                  onChange={(e) => updateChiTietBaoGia(idx, { DVT: e.target.value })}
                                  className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                                />
                              </td>
                              <td className="px-2 py-2 max-w-[80px]">
                                <input
                                  type="number"
                                  value={parseNumber(item["SỐ LƯỢNG"])}
                                  onChange={(e) => updateChiTietBaoGia(idx, { "SỐ LƯỢNG": e.target.value })}
                                  className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                                />
                              </td>
                              <td className="px-2 py-2 max-w-[120px]">
                                <input
                                  type="number"
                                  value={parseNumber(item["Gia_ban"])}
                                  onChange={(e) => updateChiTietBaoGia(idx, { Gia_ban: e.target.value })}
                                  className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                                />
                              </td>
                              <td className="px-2 py-2 text-xs text-right text-gray-700 dark:text-gray-200">
                                {formatCurrency(item["THÀNH TIỀN"])}
                              </td>
                              <td className="px-2 py-2 max-w-[80px]">
                                <input
                                  type="number"
                                  value={parseNumber(item["PT ƯU ĐÃI"])}
                                  onChange={(e) => updateChiTietBaoGia(idx, { "PT ƯU ĐÃI": e.target.value })}
                                  className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                                />
                              </td>
                              <td className="px-2 py-2 text-xs text-right text-gray-700 dark:text-gray-200">
                                {formatCurrency(item["TIỀN ƯU ĐÃI"])}
                              </td>
                              <td className="px-2 py-2 text-xs text-right text-gray-700 dark:text-gray-200">
                                {formatCurrency(item["TIỀN SAU ƯU ĐÃI"])}
                              </td>
                              <td className="px-2 py-2 max-w-[80px]">
                                <input
                                  type="number"
                                  value={parseNumber(item["PT VAT"])}
                                  onChange={(e) => updateChiTietBaoGia(idx, { "PT VAT": e.target.value })}
                                  className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                                />
                              </td>
                              <td className="px-2 py-2 text-xs text-right text-gray-700 dark:text-gray-200">
                                {formatCurrency(item["TIỀN VAT"])}
                              </td>
                              <td className="px-2 py-2 text-xs text-right font-semibold text-gray-800 dark:text-gray-100">
                                {formatCurrency(item["TIỀN SAU VAT"])}
                              </td>
                            </tr>
                          ))}
                          {!chiTietBaoGia.length && (
                            <tr>
                              <td colSpan={12} className="px-3 py-6 text-center text-sm text-gray-500">
                                Không có chi tiết báo giá
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* TAB 3: Chi phí khác */}
                {activeTab === 3 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                        Chi phí khác từ báo giá
                      </h3>
                      <label className="text-sm text-gray-700 dark:text-gray-200 flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedChiPhi.length === chiPhiKhacList.length && chiPhiKhacList.length > 0}
                          onChange={() => {
                            if (selectedChiPhi.length === chiPhiKhacList.length) setSelectedChiPhi([]);
                            else setSelectedChiPhi(chiPhiKhacList.map((_, i) => i));
                          }}
                        />
                        Chọn tất cả
                      </label>
                    </div>

                    {chiPhiKhacList.length === 0 ? (
                      <div className="text-center py-6 text-gray-500 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                        Báo giá này không có chi phí khác
                      </div>
                    ) : (
                      <>
                        {/* <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-3 text-sm text-blue-800 dark:text-blue-200">
                          <strong>Lưu ý:</strong> Cách tính TT phụ lục (mới):
                          <ul className="mt-2 ml-4 list-disc space-y-1">
                            <li><strong>Phí Public:</strong> Lấy y nguyên giá trị từ báo giá</li>
                            <li><strong>Phí duy trì:</strong> Tính từ tổng giá trị các hàng có DVT = "Module" đã chọn</li>
                            <li><strong>Các phí khác:</strong> Tính từ TT TRƯỚC ƯU ĐÃI ({formatCurrency(formData["TT TRƯỚC ƯU ĐÃI"])})</li>
                            <li className="text-green-700 dark:text-green-400"><strong>💡 Bạn có thể sửa trực tiếp giá trị "TT phụ lục (mới)" nếu cần!</strong></li>
                          </ul>
                        </div> */}

                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                              <tr>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Chọn</th>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Loại phí</th>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">DVT</th>
                                <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">TT báo giá (gốc)</th>
                                <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">TT phụ lục (mới)</th>
                                <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">% Phí</th>
                                <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Thành tiền (mới)</th>
                                <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">PT VAT (%)</th>
                                <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Sau VAT (mới)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                              {chiPhiKhacList.map((item, idx) => {
                                // ✅ SỬ DỤNG HÀM calculateTTPhuLucMoi (hỗ trợ override)
                                const ttPhuLucMoi = calculateTTPhuLucMoi(item, idx);

                                const ptPhi = parseNumber(item["PT PHÍ XD BAN ĐẦU"]);
                                const thanhTienMoi = (ttPhuLucMoi * ptPhi) / 100;
                                const ptVat = parseNumber(item["PT VAT"]);
                                const tienVat = (thanhTienMoi * ptVat) / 100;
                                const thanhTienSauVatMoi = thanhTienMoi + tienVat;

                                return (
                                  <tr key={idx} className={selectedChiPhi.includes(idx) ? "bg-blue-50 dark:bg-blue-900/20" : ""}>
                                    <td className="px-3 py-2">
                                      <input
                                        type="checkbox"
                                        checked={selectedChiPhi.includes(idx)}
                                        onChange={() => toggleChiPhiSelection(idx)}
                                      />
                                    </td>
                                    <td className="px-3 py-2">
                                      <input
                                        value={item["LOẠI PHÍ"] || ""}
                                        onChange={(e) => updateChiPhiKhacItem(idx, { "LOẠI PHÍ": e.target.value })}
                                        className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white font-medium"
                                      />
                                    </td>
                                    <td className="px-3 py-2">
                                      <input
                                        value={item["DVT"] || ""}
                                        onChange={(e) => updateChiPhiKhacItem(idx, { DVT: e.target.value })}
                                        className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                                      />
                                    </td>
                                    <td className="px-3 py-2 text-sm text-right text-gray-500 dark:text-gray-400 line-through">
                                      {formatCurrency(item["TT BÁO GIÁ"])}
                                    </td>
                                    <td className="px-3 py-2">
                                      <input
                                        type="number"
                                        value={overrideTTPhuLuc[idx] !== undefined ? overrideTTPhuLuc[idx] : ttPhuLucMoi}
                                        onChange={(e) => {
                                          const newValue = e.target.value;
                                          setOverrideTTPhuLuc(prev => ({
                                            ...prev,
                                            [idx]: newValue === '' ? '' : parseFloat(newValue) || 0
                                          }));
                                        }}
                                        placeholder={formatCurrency(ttPhuLucMoi)}
                                        className="w-full text-sm px-2 py-1 border border-blue-300 dark:border-blue-600 rounded bg-white dark:bg-gray-700 text-blue-700 dark:text-blue-400 text-right font-semibold focus:ring-2 focus:ring-blue-500"
                                      />
                                    </td>
                                    <td className="px-3 py-2">
                                      <input
                                        type="number"
                                        value={ptPhi}
                                        onChange={(e) => updateChiPhiKhacItem(idx, { "PT PHÍ XD BAN ĐẦU": e.target.value })}
                                        className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                                      />
                                    </td>
                                    <td className="px-3 py-2 text-sm text-right text-green-700 dark:text-green-400 font-semibold">
                                      {formatCurrency(thanhTienMoi)}
                                    </td>
                                    <td className="px-3 py-2">
                                      <input
                                        type="number"
                                        value={ptVat}
                                        onChange={(e) => updateChiPhiKhacItem(idx, { "PT VAT": e.target.value })}
                                        className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                                      />
                                    </td>
                                    <td className="px-3 py-2 text-sm text-right font-bold text-green-700 dark:text-green-400">
                                      {formatCurrency(thanhTienSauVatMoi)}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* TAB 4: Điều kiện thanh toán */}
                {activeTab === 4 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                        Điều kiện thanh toán từ báo giá
                      </h3>
                      <label className="text-sm text-gray-700 dark:text-gray-200 flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedDKTT.length === dieuKienTTList.length && dieuKienTTList.length > 0}
                          onChange={() => {
                            if (selectedDKTT.length === dieuKienTTList.length) setSelectedDKTT([]);
                            else setSelectedDKTT(dieuKienTTList.map((_, i) => i));
                          }}
                        />
                        Chọn tất cả
                      </label>
                    </div>

                    {dieuKienTTList.length === 0 ? (
                      <div className="text-center py-6 text-gray-500 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                        Báo giá này chưa có điều kiện thanh toán
                      </div>
                    ) : (
                      <>
                        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-3 text-sm text-yellow-800 dark:text-yellow-200">
                          <strong>Lưu ý:</strong> Tiền thanh toán sẽ được tính lại dựa trên <strong>tổng tiền phụ lục</strong> ({formatCurrency(formData["TỔNG TIỀN"])}).
                        </div>

                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                              <tr>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Chọn</th>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Lần thanh toán</th>
                                <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">% Thanh toán</th>
                                <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Tiền thanh toán (BG)</th>
                                <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Tiền thanh toán (PL)</th>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Nội dung yêu cầu</th>
                                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Nội dung thanh toán</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                              {dieuKienTTList.map((item, idx) => {
                                const ptThanhToan = parseNumber(item["PT THANH TOÁN"]);
                                const tienThanhToanMoi = (parseNumber(formData["TỔNG TIỀN"]) * ptThanhToan) / 100;

                                return (
                                  <tr key={idx} className={selectedDKTT.includes(idx) ? "bg-blue-50 dark:bg-blue-900/20" : ""}>
                                    <td className="px-3 py-2">
                                      <input
                                        type="checkbox"
                                        checked={selectedDKTT.includes(idx)}
                                        onChange={() => toggleDKTTSelection(idx)}
                                      />
                                    </td>
                                    <td className="px-3 py-2 max-w-[50px]">
                                      <input
                                        value={item["LẦN THANH TOÁN"] || ""}
                                        onChange={(e) => updateDieuKienTT(idx, { "LẦN THANH TOÁN": e.target.value })}
                                        className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white font-medium"
                                      />
                                    </td>
                                    <td className="px-3 py-2 max-w-[60px]">
                                      <input
                                        type="number"
                                        value={ptThanhToan}
                                        onChange={(e) => updateDieuKienTT(idx, { "PT THANH TOÁN": e.target.value })}
                                        className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                                      />
                                    </td>
                                    <td className="px-3 py-2 text-sm text-right text-gray-500 dark:text-gray-400 line-through">
                                      {formatCurrency(item["TIỀN THANH TOÁN"])}
                                    </td>
                                    <td className="px-3 py-2 text-sm text-right font-semibold text-green-700 dark:text-green-400">
                                      {formatCurrency(tienThanhToanMoi)}
                                    </td>
                                    <td className="px-3 py-2">
                                      <input
                                        value={item["NỘI DUNG YÊU CẦU"] || ""}
                                        onChange={(e) => updateDieuKienTT(idx, { "NỘI DUNG YÊU CẦU": e.target.value })}
                                        className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                                      />
                                    </td>
                                    <td className="px-3 py-2">
                                      <input
                                        value={item["NỘI DUNG THANH TOÁN"] || ""}
                                        onChange={(e) => updateDieuKienTT(idx, { "NỘI DUNG THANH TOÁN": e.target.value })}
                                        className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                                      />
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {selectedBaoGia && (
                <>
                  Đã chọn: <strong>{selectedItems.length}</strong> hạng mục,
                  <strong className="ml-2">{selectedChiPhi.length}</strong> chi phí khác,
                  <strong className="ml-2">{selectedDKTT.length}</strong> điều kiện TT
                </>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
              >
                Hủy
              </button>
              <button
                onClick={handleSave}
                disabled={loading || !selectedSoHD || !selectedBaoGia || selectedItems.length === 0}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Đang lưu..." : "Tạo phụ lục hợp đồng"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


/* ===================== DETAIL MODAL ===================== */
function HopDongDetailModal({ hopDong, phuLuc, khtnList, onClose }) {
  const kh = khtnList.find((x) => x["ID_KH"] === hopDong["ID_KH_REF"]);
  const [phuLucList, setPhuLucList] = useState([]);
  const [hangMucByPhuLuc, setHangMucByPhuLuc] = useState({});
  const [loadingData, setLoadingData] = useState(true);
  const [expandedPhuLuc, setExpandedPhuLuc] = useState({});

  // Helper functions để load data (AppSheet style)
  const loadPhuLucBySoHD = async (soHd) => {
    const res = await authUtils.apiRequest("PHULUC_HOPDONG", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: `Filter(PHULUC_HOPDONG, [SO_HD_REF] = "${soHd}")`,
      },
    });
    return res || [];
  };

  const loadHangMucBySoPhuLuc = async (soPhuLuc) => {
    const res = await authUtils.apiRequest("HANGMUC_PLHD", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: `Filter(HANGMUC_PLHD, [SỐ PHỤ LỤC_REF] = "${soPhuLuc}")`,
      },
    });
    return res || [];
  };

  // Load phụ lục và hạng mục
  useEffect(() => {
    const loadData = async () => {
      if (!hopDong?.["SO_HD"]) return;
      setLoadingData(true);
      try {
        // Load tất cả phụ lục của hợp đồng
        const pls = await loadPhuLucBySoHD(hopDong["SO_HD"]);
        setPhuLucList(pls || []);

        // Load hạng mục cho từng phụ lục
        const hmMap = {};
        for (const pl of pls || []) {
          const hms = await loadHangMucBySoPhuLuc(pl["SỐ PHỤ LỤC"]);
          hmMap[pl["SỐ PHỤ LỤC"]] = hms || [];
        }
        setHangMucByPhuLuc(hmMap);

        // Mở rộng phụ lục đầu tiên mặc định
        if (pls && pls.length > 0) {
          setExpandedPhuLuc({ [pls[0]["SỐ PHỤ LỤC"]]: true });
        }
      } catch (e) {
        console.error(e);
        toast.error("Không thể tải dữ liệu phụ lục");
      } finally {
        setLoadingData(false);
      }
    };

    loadData();
    // eslint-disable-next-line
  }, [hopDong]);

  const togglePhuLuc = (soPhuLuc) => {
    setExpandedPhuLuc((prev) => ({ ...prev, [soPhuLuc]: !prev[soPhuLuc] }));
  };

  const handlePrint = () => {
    try {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Không thể mở cửa sổ in. Vui lòng kiểm tra trình chặn popup.');
        return;
      }

      const contractDate = hopDong["NGÀY HỢP ĐỒNG"] ? new Date(hopDong["NGÀY HỢP ĐỒNG"]) : new Date();
      const day = contractDate.getDate();
      const month = contractDate.getMonth() + 1;
      const year = contractDate.getFullYear();

      const printContent = `
<!doctype html>
<meta charset="utf-8">
<title>HỢP ĐỒNG ERP - ${escapeHtml(hopDong["SO_HD"] || "")}</title>
<meta name="csrf-token" content="MHMXdIG4tBlzbq7sMs8y0wjq43Dtbf8PaMgnKDS3">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css">
<link rel="shortcut icon" href="https://rndwows.github.io/hcnswows/logowows.jpg" type="image/x-icon">
<script src="https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.slim.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/popper.js@1.16.1/dist/umd/popper.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/js/bootstrap.bundle.min.js"></script>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"
    integrity="sha512-SnH5WK+bZxgPHs44uWIX+LLJAJ9/2PkPKZ5QiAj6Ta86w+fsb2TkcmfRyVX3pBnMFcV7oQPJkl9QevSCWr3W6A=="
    crossorigin="anonymous" referrerpolicy="no-referrer" />

<style>
    body { background: rgb(204, 204, 204); font-family: "Times New Roman", Times, serif; }
    page { background: white; display: block; margin: 0 auto; margin-bottom: 0.5cm; box-shadow: 0 0 0.5cm rgba(0, 0, 0, 0.5); }
    page[size="A4"][layout="portrait"] { width: 21cm; height: 100%; }
    .fixed-button { position: fixed; bottom: 20px; right: 20px; max-width: 200px; display: flex; gap: 10px; z-index: 9999; }
    .btn-fixed { flex: 1; }
    @media print {
        body, #content { margin: 0; box-shadow: 0; font-size: 18px !important; }
        h5 { font-size: 24px; }
        .fixed-button { display: none; }
    }
    #content { font-size: 13.5px; padding: 40px 40px; }
    .bold { font-weight: bold; }
    .info_student { margin-top: 10px; text-align: justify; }
</style>

<body>
    <div class="fixed-button">
        <button onclick="print()" class="btn btn-info btn-fixed"><i class="fa fa-print"></i> In hợp đồng</button>
        <button onclick="toggleBankAccount()" class="btn btn-info btn-fixed"><i class="fas fa-exchange-alt"></i> Đổi tài khoản</button>
    </div>
    <page size="A4" id="page" layout="portrait">
        <div id="content">
            <table style="width: 100%;">
                <tr>
                    <th rowspan="4"><img src="https://rndwows.github.io/hcnswows/logowows.jpg" style="width: 100px; margin: -30px"></th>
                    <th style="width: 60%;" rowspan="4"><h5 class="bold">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</h5></th>
                    <td style="font-size: 12px;">Mã hiệu:</td>
                    <td style="font-size: 12px;"><span>WS-KD-QT01/BM02</span></td>
                </tr>
                <tr>
                    <td style="font-size: 12px;">Lần ban hành: 01</td>
                    <td style="font-size: 12px;">Hiệu chỉnh lần: 00</td>
                </tr>
                <tr>
                    <td style="font-size: 12px;">Ngày ban hành: <span>01/07/2024</span></td>
                    <td style="font-size: 12px;">Ngày hiệu chỉnh: <span>00</span></td>
                </tr>
                <tr>
                    <td style="font-size: 12px;">Số:</td>
                    <td style="font-size: 12px;"><span>${escapeHtml(hopDong["SO_HD"] || "")}</span></td>
                </tr>
            </table>

            <div style="clear: both"></div>
            <br>
            <h5 style="text-align: center;" class="bold"><span>HỢP ĐỒNG DỊCH VỤ TƯ VẤN, ĐÀO TẠO, SỐ HÓA DOANH NGHIỆP</span></h5>
            <i>Thành phố Hồ Chí Minh, &emsp; Ngày ${day} Tháng ${month} Năm ${year}</i>

            <div class="info_student">
                <table style="width: 100%;">
                    <tr>
                        <td style="width: 30%;"><span class="bold">Bên A:</span> (Bên cung cấp dịch vụ)</td>
                        <th style="width: 70%;">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</th>
                    </tr>
                    <tr><th>Mã số doanh nghiệp</th><td>3702278001</td></tr>
                    <tr><th style="vertical-align: top;">Địa chỉ</th><td>Thửa đất số 131, Tờ bản đồ số 7, Đường ĐT 747, Khu phố 3, Phường Bình Cơ, Thành phố Hồ Chí Minh</td></tr>
                    <tr><th>Đại diện theo pháp luật</th><td><strong>Bà Đỗ Thị Kim Thủy</strong> &emsp; <span class="bold">Chức vụ:</span> Tổng giám đốc</td></tr>
                    <tr><th>Số tài khoản</th><td>1025576073</td></tr>
                    <tr><th>Tên Tài Khoản</th><td>CONG TY CO PHAN TAP DOAN WOWS</td></tr>
                    <tr><th>Tên ngân hàng</th><td>Ngân Hàng Vietcombank</td></tr>
                </table>
            </div>

            <i>Sau đây gọi là WOWS.</i>

            <div class="info_student">
                <table style="width: 100%;">
                    <tr>
                        <td style="width: 30%;"><span class="bold">Bên B:</span> (Bên yêu cầu dịch vụ)</td>
                        <th style="width: 70%;"><span class="bold">${escapeHtml(kh?.["TÊN CÔNG TY"] || "")}</span></th>
                    </tr>
                    <tr><th>Mã số doanh nghiệp</th><td>${escapeHtml(kh?.["MST"] || kh?.["MÃ SỐ THUẾ"] || "")}</td></tr>
                    <tr><th style="vertical-align: top;">Địa chỉ</th><td>${escapeHtml(kh?.["ĐỊA CHỈ CTY"] || "")}</td></tr>
                    <tr><th>Đại diện theo pháp luật</th><td><span class="bold">${escapeHtml(hopDong["NGƯỜI ĐẠI DIỆN"] || kh?.["NGƯỜI ĐẠI DIỆN"] || "")}</span> &emsp; <span class="bold">Chức vụ:</span> ${escapeHtml(hopDong["CHỨC VỤ"] || kh?.["CHỨC VỤ"] || "")}</td></tr>
                </table>
            </div>

            <p style="text-align: center; margin-top: 30px;"><i>[Nội dung hợp đồng đầy đủ được hiển thị ở đây...]</i></p>
            <br>
            <div style="margin-top: 40px;">
                <table style="width: 100%; text-align: center;">
                    <tr>
                        <td style="width: 50%;"><span class="bold">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</span></td>
                        <td style="width: 50%;"><span class="bold">${escapeHtml(kh?.["TÊN CÔNG TY"] || "")}</span></td>
                    </tr>
                    <tr>
                        <td>(Ký, đóng dấu và ghi rõ họ tên)<br><br><br><br><br><br></td>
                        <td>(Ký, đóng dấu và ghi rõ họ tên)<br><br><br><br><br><br></td>
                    </tr>
                    <tr>
                        <td><p class="bold">BÀ ĐỖ THỊ KIM THỦY</p></td>
                        <td><p style="text-transform: uppercase;" class="bold">${escapeHtml(hopDong["NGƯỜI ĐẠI DIỆN"] || kh?.["NGƯỜI ĐẠI DIỆN"] || "")}</p></td>
                    </tr>
                    <tr>
                        <td><i>Ngày ký: ...........................</i></td>
                        <td><i>Ngày ký: ...........................</i></td>
                    </tr>
                </table>
            </div>
        </div>
    </page>

    <script>
        let currentAccountIndex = 0;
        const bankAccounts = [
            { accountNumber: '1025576073', accountHolder: 'CONG TY CO PHAN TAP DOAN WOWS', bank: 'Ngân Hàng Vietcombank' },
            { accountNumber: '0281000569347', accountHolder: 'DO THI KIM THUY', bank: 'Ngân Hàng Vietcombank' }
        ];
        function toggleBankAccount() {
            currentAccountIndex = (currentAccountIndex + 1) % bankAccounts.length;
            const account = bankAccounts[currentAccountIndex];
            const rows = document.querySelectorAll('table tr');
            rows.forEach(row => {
                const header = row.querySelector('th');
                if (header) {
                    if (header.textContent.includes('Số tài khoản')) row.querySelector('td').textContent = account.accountNumber;
                    else if (header.textContent.includes('Tên Tài Khoản')) row.querySelector('td').textContent = account.accountHolder;
                    else if (header.textContent.includes('Tên ngân hàng')) row.querySelector('td').textContent = account.bank;
                }
            });
        }
    </script>
</body>
      `;

      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      toast.success('Đã mở trang in hợp đồng');
    } catch (e) {
      console.error('Lỗi in hợp đồng:', e);
      toast.error('Không thể tạo trang in hợp đồng: ' + e.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl flex flex-col max-h-[95vh]">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2 text-blue-600" />
            Chi tiết hợp đồng {hopDong["SO_HD"]}
          </h2>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Thông tin khách hàng và hợp đồng cơ bản */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-xl p-4 border border-blue-200 dark:border-blue-700">
              <div className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-3 flex items-center">
                <Building2 className="h-4 w-4 mr-2" />
                Thông tin khách hàng
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Mã KH:</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">{hopDong["ID_KH_REF"]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Công ty:</span>
                  <span className="font-semibold text-right">{kh?.["TÊN CÔNG TY"] || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Tên viết tắt:</span>
                  <span className="font-semibold">{kh?.["TÊN VIẾT TẮT"] || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Người đại diện:</span>
                  <span className="font-semibold">{hopDong["NGƯỜI ĐẠI DIỆN"] || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Chức vụ:</span>
                  <span className="font-semibold">{hopDong["CHỨC VỤ"] || "-"}</span>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-800/30 rounded-xl p-4 border border-purple-200 dark:border-purple-700">
              <div className="text-sm font-bold text-purple-900 dark:text-purple-100 mb-3 flex items-center">
                <FileText className="h-4 w-4 mr-2" />
                Thông tin hợp đồng
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Số HĐ:</span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400">{hopDong["SO_HD"]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Ngày HĐ:</span>
                  <span className="font-semibold">{formatDisplayDate(hopDong["NGÀY HỢP ĐỒNG"])}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Số phụ lục:</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">{phuLucList.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Trạng thái:</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${hopDong["TRẠNG THÁI"] === "Đã duyệt" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" :
                    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                    }`}>
                    {hopDong["TRẠNG THÁI"] || "Chờ duyệt"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Danh sách phụ lục */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center justify-between">
              <span>Danh sách phụ lục ({phuLucList.length})</span>
              {loadingData && <span className="text-sm text-gray-500">Đang tải...</span>}
            </div>

            {loadingData ? (
              <div className="text-center py-6 text-gray-500">Đang tải dữ liệu...</div>
            ) : phuLucList.length === 0 ? (
              <div className="text-center py-6 text-gray-500">Chưa có phụ lục nào</div>
            ) : (
              <div className="space-y-3">
                {phuLucList.map((pl) => (
                  <div key={pl["SỐ PHỤ LỤC"]} className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                    {/* Phụ lục header */}
                    <div
                      onClick={() => togglePhuLuc(pl["SỐ PHỤ LỤC"])}
                      className="bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 p-3 cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="font-semibold text-gray-800 dark:text-white text-sm flex items-center gap-2">
                            <FileText className="h-4 w-4 text-indigo-600" />
                            Phụ lục: {pl["SỐ PHỤ LỤC"]}
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              ({formatDisplayDate(pl["NGÀY PHỤ LỤC"])})
                            </span>
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1 grid grid-cols-2 md:grid-cols-4 gap-2">
                            <span>Tổng tiền: <strong className="text-green-600 dark:text-green-400">{formatCurrency(pl["TỔNG TIỀN"])}</strong></span>
                            <span>Số buổi: <strong>{pl["SỐ BUỔI"] || 0}</strong></span>
                            <span>Từ: {formatDisplayDate(pl["TỪ NGÀY"])}</span>
                            <span>Đến: {formatDisplayDate(pl["ĐẾN NGÀY"])}</span>
                          </div>
                        </div>
                        <div className="ml-2">
                          {expandedPhuLuc[pl["SỐ PHỤ LỤC"]] ? (
                            <ChevronUp className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                          ) : (
                            <ChevronDown className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Phụ lục details (collapsible) */}
                    {expandedPhuLuc[pl["SỐ PHỤ LỤC"]] && (
                      <div className="p-3 bg-gray-50 dark:bg-gray-900/20 space-y-3">
                        {/* Thông tin tài chính */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                          <div className="bg-white dark:bg-gray-800 p-2 rounded border border-gray-200 dark:border-gray-700">
                            <div className="text-gray-600 dark:text-gray-400">TT trước ƯĐ</div>
                            <div className="font-semibold">{formatCurrency(pl["TT TRƯỚC ƯU ĐÃI"])}</div>
                          </div>
                          <div className="bg-white dark:bg-gray-800 p-2 rounded border border-gray-200 dark:border-gray-700">
                            <div className="text-gray-600 dark:text-gray-400">ƯĐ ({pl["PT ƯU ĐÃI"]}%)</div>
                            <div className="font-semibold text-red-600">-{formatCurrency(pl["TT ƯU ĐÃI"])}</div>
                          </div>
                          <div className="bg-white dark:bg-gray-800 p-2 rounded border border-gray-200 dark:border-gray-700">
                            <div className="text-gray-600 dark:text-gray-400">VAT ({pl["PT VAT"]}%)</div>
                            <div className="font-semibold">+{formatCurrency(pl["TT VAT"])}</div>
                          </div>
                          <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded border border-green-300 dark:border-green-700">
                            <div className="text-green-700 dark:text-green-400">Tổng sau VAT</div>
                            <div className="font-bold text-green-700 dark:text-green-400">{formatCurrency(pl["TT SAU VAT"])}</div>
                          </div>
                        </div>

                        {/* Hạng mục của phụ lục này */}
                        <div>
                          <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                            Hạng mục ({(hangMucByPhuLuc[pl["SỐ PHỤ LỤC"]] || []).length})
                          </div>
                          <div className="overflow-x-auto">
                            <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-gray-700">
                              <thead className="bg-gray-100 dark:bg-gray-800">
                                <tr>
                                  <th className="px-2 py-1.5 text-left font-semibold text-gray-700 dark:text-gray-200">Tên HHDV</th>
                                  <th className="px-2 py-1.5 text-left font-semibold text-gray-700 dark:text-gray-200">DVT</th>
                                  <th className="px-2 py-1.5 text-right font-semibold text-gray-700 dark:text-gray-200">SL</th>
                                  <th className="px-2 py-1.5 text-right font-semibold text-gray-700 dark:text-gray-200">Đơn giá</th>
                                  <th className="px-2 py-1.5 text-right font-semibold text-gray-700 dark:text-gray-200">Thành tiền</th>
                                  <th className="px-2 py-1.5 text-right font-semibold text-gray-700 dark:text-gray-200">Sau VAT</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                                {(hangMucByPhuLuc[pl["SỐ PHỤ LỤC"]] || []).map((hm) => (
                                  <tr key={hm["ID_PLHD"]} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                                    <td className="px-2 py-1.5 text-gray-700 dark:text-gray-200">
                                      <div className="font-medium">{hm["Ten_hang_hoa_Dich_vu"]}</div>
                                      <div className="text-gray-500 text-xs">{hm["Ma_HHDV_REF"]}</div>
                                    </td>
                                    <td className="px-2 py-1.5 text-gray-700 dark:text-gray-200">{hm["DVT"]}</td>
                                    <td className="px-2 py-1.5 text-gray-700 dark:text-gray-200 text-right">
                                      {parseNumber(hm["SỐ LƯỢNG"]).toLocaleString("vi-VN")}
                                    </td>
                                    <td className="px-2 py-1.5 text-gray-700 dark:text-gray-200 text-right">
                                      {formatCurrency(hm["Gia_ban"])}
                                    </td>
                                    <td className="px-2 py-1.5 text-gray-700 dark:text-gray-200 text-right">
                                      {formatCurrency(hm["THÀNH TIỀN"])}
                                    </td>
                                    <td className="px-2 py-1.5 text-gray-900 dark:text-white text-right font-semibold">
                                      {formatCurrency(hm["TIỀN SAU VAT"])}
                                    </td>
                                  </tr>
                                ))}
                                {(hangMucByPhuLuc[pl["SỐ PHỤ LỤC"]] || []).length === 0 && (
                                  <tr>
                                    <td colSpan={6} className="px-2 py-4 text-center text-gray-500">
                                      Chưa có hạng mục
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex justify-end gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200 shadow-md hover:shadow-lg flex items-center text-sm font-medium"
            >
              <Printer className="h-4 w-4 mr-2" />
              In hợp đồng
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===================== EDIT MODAL ===================== */
function EditHopDongModal({ hopDong, setHopDong, khtnList, onClose, onSave, isSubmitting }) {
  const updateHeader = (field, value) => setHopDong((prev) => ({ ...prev, [field]: value }));

  const kh = useMemo(
    () => khtnList.find((x) => x["ID_KH"] === hopDong["ID_KH_REF"]),
    [khtnList, hopDong]
  );

  // Auto fill NGƯỜI ĐẠI DIỆN, CHỨC VỤ từ KHTN khi load
  useEffect(() => {
    if (kh && !hopDong["NGƯỜI ĐẠI DIỆN"]) {
      setHopDong((prev) => ({
        ...prev,
        "NGƯỜI ĐẠI DIỆN": kh["NGƯỜI ĐẠI DIỆN"] || "",
        "CHỨC VỤ": kh["CHỨC VỤ"] || "",
      }));
    }
    // eslint-disable-next-line
  }, [kh]);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-7xl flex flex-col max-h-[95vh]">
        {/* header */}
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <Edit className="h-5 w-5 mr-2 text-blue-600" />
            Sửa hợp đồng {hopDong["SO_HD"]}
          </h2>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* body */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Thông tin cơ bản hợp đồng */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-700 dark:to-gray-600 p-4 rounded-xl">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
              Thông tin hợp đồng
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Số Hợp đồng *
                </label>
                <input
                  value={hopDong["SO_HD"] || ""}
                  readOnly
                  className="w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Khách hàng *
                </label>
                <KhtnAutocomplete
                  khtnList={khtnList}
                  value={hopDong["ID_KH_REF"] || ""}
                  onSelect={(value) => {
                    updateHeader("ID_KH_REF", value);
                    const selectedKh = khtnList.find((x) => x["ID_KH"] === value);
                    if (selectedKh) {
                      updateHeader("NGƯỜI ĐẠI DIỆN", selectedKh["NGƯỜI ĐẠI DIỆN"] || "");
                      updateHeader("CHỨC VỤ", selectedKh["CHỨC VỤ"] || "");
                    }
                  }}
                  placeholder="Chọn khách hàng"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Ngày hợp đồng *
                </label>
                <input
                  type="date"
                  value={hopDong["NGÀY HỢP ĐỒNG"] || ""}
                  onChange={(e) => updateHeader("NGÀY HỢP ĐỒNG", e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Người đại diện
                </label>
                <input
                  value={hopDong["NGƯỜI ĐẠI DIỆN"] || ""}
                  onChange={(e) => updateHeader("NGƯỜI ĐẠI DIỆN", e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Chức vụ
                </label>
                <input
                  value={hopDong["CHỨC VỤ"] || ""}
                  onChange={(e) => updateHeader("CHỨC VỤ", e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Trạng thái
                </label>
                <select
                  value={hopDong["TRẠNG THÁI"] || "Chờ duyệt"}
                  onChange={(e) => updateHeader("TRẠNG THÁI", e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                >
                  <option value="Chờ duyệt">Chờ duyệt</option>
                  <option value="Đã duyệt">Đã duyệt</option>
                </select>
              </div>
            </div>

            <div className="mt-4 p-3 bg-blue-50 dark:bg-gray-600/50 rounded-lg border border-blue-200 dark:border-gray-500">
              <p className="text-xs text-blue-800 dark:text-blue-200">
                <strong>Lưu ý:</strong> Để chỉnh sửa phụ lục và hạng mục, vui lòng xem chi tiết hợp đồng và chỉnh sửa từ đó.
              </p>
            </div>
          </div>
        </div>

        {/* footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 sticky bottom-0 bg-white dark:bg-gray-800 rounded-b-2xl z-10 shadow-lg">
          <div className="flex justify-end gap-2">
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
            >
              Hủy
            </button>
            <button
              onClick={onSave}
              disabled={isSubmitting}
              className={`px-5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md text-sm font-medium ${isSubmitting ? "opacity-50 cursor-not-allowed" : ""
                }`}
            >
              {isSubmitting ? "Đang lưu..." : "Lưu hợp đồng"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

