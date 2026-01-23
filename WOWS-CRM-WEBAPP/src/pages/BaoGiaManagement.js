import React, { useEffect, useMemo, useCallback, useState } from "react";
import {
  Plus,
  Edit,
  Trash,
  Search,
  Filter,
  X,
  RefreshCw,
  Download,
  FileText,
  Calendar,
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Printer,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import * as XLSX from "xlsx";
import authUtils from "../utils/authUtils";
import HopDongModal from "./HopDongModal";
import DieuKienThanhToanModal from "./DieuKienThanhToanModal";
import BaoGiaModalWithTabs from "./BaoGiaModalWithTabs";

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

const clampPercent = (v) => {
  const n = parseNumber(v);
  return Math.max(0, Math.min(100, n));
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
  if (!text) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return String(text).replace(/[&<>"']/g, m => map[m]);
};

const numberToWords = (number) => {
  const units = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const teens = ['mười', 'mười một', 'mười hai', 'mười ba', 'mười bốn', 'mười lăm', 'mười sáu', 'mười bảy', 'mười tám', 'mười chín'];
  const tens = ['', '', 'hai mươi', 'ba mươi', 'bốn mươi', 'năm mươi', 'sáu mươi', 'bảy mươi', 'tám mươi', 'chín mươi'];
  const scales = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

  if (number === 0) return 'Không';

  function convertGroup(n) {
    let result = '';
    if (n >= 100) {
      result += units[Math.floor(n / 100)] + ' trăm ';
      n %= 100;
    }
    if (n >= 20) {
      result += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n >= 10) {
      result += teens[n - 10] + ' ';
    } else if (n > 0) {
      result += units[n] + ' ';
    }
    return result.trim();
  }

  let result = '';
  let scaleIndex = 0;
  number = Math.round(number); // Làm tròn số

  while (number > 0) {
    const group = number % 1000;
    if (group !== 0) {
      result = convertGroup(group) + ' ' + scales[scaleIndex] + ' ' + result;
    }
    number = Math.floor(number / 1000);
    scaleIndex++;
  }

  result = result.trim();
  return result.charAt(0).toUpperCase() + result.slice(1);
};

/* ===================== DEFAULTS ===================== */
const emptyBaoGia = {
  "ID_BG": "",
  "ID_KH_REF": "",
  "NGÀY BÁO GIÁ": formatDate(new Date()),
  "TT TRƯỚC ƯU ĐÃI": "",
  "PT ƯU ĐÃI": 0,
  "TT ƯU ĐÃI": "",
  "TT SAU ƯU ĐÃI": "",
  "PT VAT": 0,
  "TT VAT": "",
  "TT SAU VAT": "",
  "THỜI HẠN BÁO GIÁ": "",
  "THỜI HẠN": "",
  "SỐ BUỔI": 10,
  "CHI PHÍ KHÁC": "",
  "TỔNG TIỀN": "",
  "GHI CHÚ": "",
};

const emptyLine = (idBgRef = "") => ({
  "ID_CT_BG": "",
  "ID_BG_REF": idBgRef,
  "Ma_HHDV_REF": "",
  "Ten_hang_hoa_Dich_vu": "",
  "Thong_tin_chi_tiet": "",
  "DVT": "",
  "Gia_ban": 0,
  "SỐ LƯỢNG": 1,
  "THÀNH TIỀN": 0,
  "PT ƯU ĐÃI": 0,
  "TIỀN ƯU ĐÃI": 0,
  "TIỀN SAU ƯU ĐÃI": 0,
  "PT VAT": 0,
  "TIỀN VAT": 0,
  "TIỀN SAU VAT": 0,
  "GHI CHÚ": "",
});

const emptyChiPhiKhac = (idBgRef = "") => ({
  "ID_CPK_BG": "",
  "ID_BG_REF": idBgRef,
  "LOẠI PHÍ": "Phí duy trì",
  "DVT": "",
  "TT BÁO GIÁ": 0,
  "PT PHÍ XD BAN ĐẦU": 15,
  "THÀNH TIỀN": 0,
  "PT VAT": 0,
  "THÀNH TIỀN SAU VAT": 0,
});

/* ===================== CALC ===================== */
const calcLine = (line) => {
  const gia = parseNumber(line["Gia_ban"]);
  const sl = Math.max(0, parseNumber(line["SỐ LƯỢNG"]));
  const thanhTien = gia * sl;

  const ptUuDai = clampPercent(line["PT ƯU ĐÃI"]);
  const tienUuDai = (thanhTien * ptUuDai) / 100;
  const tienSauUuDai = thanhTien - tienUuDai;

  const ptVat = clampPercent(line["PT VAT"]);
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

const calcChiPhiKhac = (chiPhi) => {
  const ttBaoGia = parseNumber(chiPhi["TT BÁO GIÁ"]);
  const ptPhiXd = clampPercent(chiPhi["PT PHÍ XD BAN ĐẦU"]);
  const thanhTien = (ttBaoGia * ptPhiXd) / 100;

  const ptVat = clampPercent(chiPhi["PT VAT"]);
  const tienVat = (thanhTien * ptVat) / 100;
  const thanhTienSauVat = thanhTien + tienVat;

  return {
    ...chiPhi,
    "THÀNH TIỀN": thanhTien,
    "PT VAT": ptVat,
    "THÀNH TIỀN SAU VAT": thanhTienSauVat,
  };
};

const calcHeaderFromLines = (baoGia, lines, chiPhiKhacList = []) => {
  const ttTruocUuDai = lines.reduce((s, l) => s + parseNumber(l["THÀNH TIỀN"]), 0);
  const ttUuDai = lines.reduce((s, l) => s + parseNumber(l["TIỀN ƯU ĐÃI"]), 0);
  const ttSauUuDai = lines.reduce((s, l) => s + parseNumber(l["TIỀN SAU ƯU ĐÃI"]), 0);
  const ttVat = lines.reduce((s, l) => s + parseNumber(l["TIỀN VAT"]), 0);
  const ttSauVat = lines.reduce((s, l) => s + parseNumber(l["TIỀN SAU VAT"]), 0);

  // Tính tổng chi phí khác từ THÀNH TIỀN SAU VAT
  const chiPhiKhac = chiPhiKhacList.reduce((s, c) => s + parseNumber(c["THÀNH TIỀN SAU VAT"]), 0);

  return {
    ...baoGia,
    "TT TRƯỚC ƯU ĐÃI": ttTruocUuDai,
    "TT ƯU ĐÃI": ttUuDai,
    "TT SAU ƯU ĐÃI": ttSauUuDai,
    "TT VAT": ttVat,
    "TT SAU VAT": ttSauVat,
    "CHI PHÍ KHÁC": chiPhiKhac,
    "TỔNG TIỀN": ttSauVat + chiPhiKhac,
  };
};

/* ===================== ID RULES (YOUR REQUIREMENT) ===================== */
const normalizeShortName = (s) =>
  String(s || "KH")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

const generateIdBG = (baoGiaList, tenVietTatKH) => {
  const tvt = normalizeShortName(tenVietTatKH);
  const prefix = `BGA-${tvt}-`; // BGA-ABC-

  const nums = (baoGiaList || [])
    .map((r) => String(r["ID_BG"] || ""))
    .filter((id) => id.startsWith(prefix))
    .map((id) => {
      const m = id.match(new RegExp(`^BGA-${tvt}-(\\d+)$`));
      return m ? parseInt(m[1], 10) : 0;
    });

  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${prefix}${String(next).padStart(4, "0")}`;
};

const generateIdCTBG = (idBg, index0) => `${idBg}_${index0 + 1}`;

const generateIdCPKBG = (idBg, index0) => `${idBg}_CPK_${index0 + 1}`;

/* ===================== MAIN ===================== */
export default function BaoGiaManagement() {
  const [loading, setLoading] = useState(false);

  // Data
  const [baoGiaList, setBaoGiaList] = useState([]);
  const [filteredList, setFilteredList] = useState([]);
  const [dmhhList, setDmhhList] = useState([]);
  const [khtnList, setKhtnList] = useState([]);

  // UI
  const [search, setSearch] = useState("");
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState({
    idKh: "",
    tuNgay: "",
    denNgay: "",
    sapHetHan: false,
  });

  // Sorting
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState("asc"); // "asc" or "desc"

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [currentBaoGia, setCurrentBaoGia] = useState({ ...emptyBaoGia });
  const [lines, setLines] = useState([calcLine(emptyLine(""))]);
  const [chiPhiKhacList, setChiPhiKhacList] = useState([]);
  const [dieuKienTTList, setDieuKienTTList] = useState([]); // Điều kiện thanh toán trong modal

  // Delete
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  // View Detail
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [viewBaoGia, setViewBaoGia] = useState(null);
  const [viewLines, setViewLines] = useState([]);
  const [viewChiPhiKhac, setViewChiPhiKhac] = useState([]);
  const [viewDKTT, setViewDKTT] = useState([]);

  // Hợp đồng
  const [showHopDongModal, setShowHopDongModal] = useState(false);
  const [hopDongBaoGia, setHopDongBaoGia] = useState(null);

  // Điều kiện thanh toán
  const [showDieuKienTTModal, setShowDieuKienTTModal] = useState(false);
  const [dieuKienTTBaoGia, setDieuKienTTBaoGia] = useState(null);
  const [dkttMap, setDkttMap] = useState({}); // Map ID_BG -> có DKTT hay không

  /* ---------- LOADERS ---------- */
  const loadAll = async () => {
  setLoading(true);
  try {
    const [bg, dmhh, khtn] = await Promise.all([
      authUtils.apiRequest("BAOGIA", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: "Filter(BAOGIA, true)",
        },
      }),
      authUtils.apiRequest("DMHH", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: "Filter(DMHH, true)",
        },
      }),
      authUtils.apiRequest("KHTN", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: "Filter(KHTN, true)",
        },
      }),
    ]);

    // Sắp xếp báo giá theo ngày mới nhất lên đầu
    const sortedBg = (bg || []).sort((a, b) => {
      const dateA = new Date(a["NGÀY BÁO GIÁ"]);
      const dateB = new Date(b["NGÀY BÁO GIÁ"]);
      return dateB - dateA; // Ngày mới nhất lên đầu
    });

    setBaoGiaList(sortedBg);
    setFilteredList(sortedBg);
    setDmhhList(dmhh || []);
    setKhtnList(khtn || []);

    // Load điều kiện thanh toán
    await loadAllDKTT();
  } catch (e) {
    console.error(e);
    toast.error("Không thể tải dữ liệu BAOGIA/CHITIET/DMHH/KHTN");
  } finally {
    setLoading(false);
  }
};

  // Load lại chỉ danh sách báo giá (không load DMHH/KHTN) - nhanh hơn, ít gây khó chịu
 const loadBaoGiaOnly = async (silent = true) => {
  if (!silent) setLoading(true);
  try {
    const bg = await authUtils.apiRequest("BAOGIA", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: "Filter(BAOGIA, true)",
      },
    });

    // Sắp xếp báo giá theo ngày mới nhất lên đầu
    const sortedBg = (bg || []).sort((a, b) => {
      const dateA = new Date(a["NGÀY BÁO GIÁ"]);
      const dateB = new Date(b["NGÀY BÁO GIÁ"]);
      return dateB - dateA; // Ngày mới nhất lên đầu
    });

    setBaoGiaList(sortedBg);
    setFilteredList(sortedBg);

    // Load lại điều kiện thanh toán
    await loadAllDKTT();
  } catch (e) {
    console.error(e);
    toast.error("Không thể tải dữ liệu báo giá");
  } finally {
    if (!silent) setLoading(false);
  }
};

  const loadBaoGiaLines = async (idBg) => {
    // Lưu ý: selector này phụ thuộc engine của bạn có hỗ trợ [ID_BG_REF] = "..." hay không
    // Nếu không hỗ trợ, bạn có thể Find all rồi filter client-side.
    const res = await authUtils.apiRequest("CHITIET_BAOGIA", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: `Filter(CHITIET_BAOGIA, [ID_BG_REF] = "${idBg}")`,
      },
    });
    return res || [];
  };

  const loadChiPhiKhac = async (idBg) => {
    const res = await authUtils.apiRequest("CHIPHIKHAC_BG", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: `Filter(CHIPHIKHAC_BG, [ID_BG_REF] = "${idBg}")`,
      },
    });
    return res || [];
  };

  const loadDKTTByBaoGia = async (idBg) => {
    const res = await authUtils.apiRequest("DKTT_BG", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: `Filter(DKTT_BG, [ID_BBGTH] = "${idBg}")`,
      },
    });
    return res || [];
  };

  const loadAllDKTT = async () => {
    try {
      const dkttAll = await authUtils.apiRequest("DKTT_BG", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: "Filter(DKTT_BG, true)",
        },
      });

      // Tạo map ID_BG -> số lần thanh toán
      const map = {};
      (dkttAll || []).forEach((dk) => {
        const idBg = dk["ID_BBGTH"];
        if (idBg) {
          map[idBg] = (map[idBg] || 0) + 1;
        }
      });
      setDkttMap(map);
    } catch (e) {
      console.error("Không thể load DKTT:", e);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  /* ---------- SEARCH + FILTER ---------- */
  const applySearchFilter = (keyword) => {
  let out = [...baoGiaList];
  const kw = (keyword || "").trim().toLowerCase();

  if (kw) {
    out = out.filter((row) =>
      Object.values(row).some((v) => String(v ?? "").toLowerCase().includes(kw))
    );
  }

  if (filters.idKh) out = out.filter((x) => x["ID_KH_REF"] === filters.idKh);

  if (filters.tuNgay) {
    out = out.filter((x) => new Date(x["NGÀY BÁO GIÁ"]) >= new Date(filters.tuNgay));
  }
  if (filters.denNgay) {
    out = out.filter((x) => new Date(x["NGÀY BÁO GIÁ"]) <= new Date(filters.denNgay));
  }

  if (filters.sapHetHan) {
    const now = new Date();
    const in7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    out = out.filter((x) => {
      const exp = x["THỜI HẠN BÁO GIÁ"];
      if (!exp) return false;
      const d = new Date(exp);
      return !isNaN(d.getTime()) && d >= now && d <= in7;
    });
  }

  // Sắp xếp lại theo ngày mới nhất lên đầu sau khi filter
  out.sort((a, b) => {
    const dateA = new Date(a["NGÀY BÁO GIÁ"]);
    const dateB = new Date(b["NGÀY BÁO GIÁ"]);
    return dateB - dateA;
  });

  setFilteredList(out);
  setCurrentPage(1);
};

  useEffect(() => {
    applySearchFilter(search);
    // eslint-disable-next-line
  }, [filters, baoGiaList]);

  const debouncedSearch = useCallback(
    debounce((v) => applySearchFilter(v), 250),
    [baoGiaList, filters]
  );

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
        case "ID_BG":
          aVal = String(a["ID_BG"] || "");
          bVal = String(b["ID_BG"] || "");
          break;
        case "KHACH_HANG":
          const khA = khtnList.find((k) => k["ID_KH"] === a["ID_KH_REF"]);
          const khB = khtnList.find((k) => k["ID_KH"] === b["ID_KH_REF"]);
          aVal = String(khA?.["TÊN CÔNG TY"] || "");
          bVal = String(khB?.["TÊN CÔNG TY"] || "");
          break;
        case "NGAY_BG":
          aVal = new Date(a["NGÀY BÁO GIÁ"] || 0).getTime();
          bVal = new Date(b["NGÀY BÁO GIÁ"] || 0).getTime();
          break;
        case "HET_HAN":
          aVal = new Date(a["THỜI HẠN BÁO GIÁ"] || 0).getTime();
          bVal = new Date(b["THỜI HẠN BÁO GIÁ"] || 0).getTime();
          break;
        case "TONG_TIEN":
          aVal = parseNumber(a["TỔNG TIỀN"]);
          bVal = parseNumber(b["TỔNG TIỀN"]);
          break;
        case "DIEU_KIEN_TT":
          aVal = dkttMap[a["ID_BG"]] || 0;
          bVal = dkttMap[b["ID_BG"]] || 0;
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
  }, [filteredList, sortColumn, sortDirection, khtnList, dkttMap]);

  /* ---------- PAGINATION ---------- */
  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(sortedList.length / itemsPerPage));
  }, [sortedList, itemsPerPage]);

  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedList.slice(start, start + itemsPerPage);
  }, [sortedList, currentPage, itemsPerPage]);

  /* ---------- MODAL ---------- */
  const resetModal = () => {
    const tmp = { ...emptyBaoGia, "NGÀY BÁO GIÁ": formatDate(new Date()) };
    setCurrentBaoGia(tmp);
    setLines([calcLine(emptyLine(""))]);
    setChiPhiKhacList([]);
    setDieuKienTTList([]); // Reset điều kiện thanh toán
  };

  const openCreate = () => {
    setIsEditMode(false);
    resetModal();
    setShowModal(true);
  };

  const openEdit = async (bgRow) => {
    // Mở modal NGAY LẬP TỨC - không đợi load dữ liệu
    setIsEditMode(true);
    setCurrentBaoGia({
      ...emptyBaoGia,
      ...bgRow,
      "NGÀY BÁO GIÁ": formatDate(bgRow["NGÀY BÁO GIÁ"]),
      "THỜI HẠN BÁO GIÁ": formatDate(bgRow["THỜI HẠN BÁO GIÁ"]),
    });
    setLines([calcLine(emptyLine(bgRow["ID_BG"]))]);
    setChiPhiKhacList([]);
    setDieuKienTTList([]); // Reset DKTT
    setShowModal(true);

    // Load dữ liệu chi tiết TRONG NỀN sau khi modal đã mở
    try {
      const idBg = bgRow["ID_BG"];
      const [fetchedLines, fetchedChiPhiKhac, fetchedDKTT] = await Promise.all([
        loadBaoGiaLines(idBg),
        loadChiPhiKhac(idBg),
        loadDKTTByBaoGia(idBg), // Load điều kiện thanh toán
      ]);

      const normalizedLines = (fetchedLines.length ? fetchedLines : [emptyLine(idBg)]).map((l) =>
        calcLine({ ...l, "ID_BG_REF": idBg })
      );

      const normalizedChiPhiKhac = (fetchedChiPhiKhac || []).map((c) =>
        calcChiPhiKhac({ ...c, "ID_BG_REF": idBg })
      );

      const header = calcHeaderFromLines(
        {
          ...emptyBaoGia,
          ...bgRow,
          "NGÀY BÁO GIÁ": formatDate(bgRow["NGÀY BÁO GIÁ"]),
          "THỜI HẠN BÁO GIÁ": formatDate(bgRow["THỜI HẠN BÁO GIÁ"]),
        },
        normalizedLines,
        normalizedChiPhiKhac
      );

      setCurrentBaoGia(header);
      setLines(normalizedLines);
      setChiPhiKhacList(normalizedChiPhiKhac);
      setDieuKienTTList(fetchedDKTT || []); // Set điều kiện thanh toán
    } catch (e) {
      console.error(e);
      toast.error("Không thể tải chi tiết báo giá");
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setIsEditMode(false);
  };

  const openView = async (bgRow) => {
    // Mở modal xem ngay lập tức
    setViewBaoGia(bgRow);
    setViewLines([]);
    setViewChiPhiKhac([]);
    setViewDKTT([]);
    setShowDetailModal(true);

    // Load chi tiết trong nền
    try {
      const idBg = bgRow["ID_BG"];
      console.log("Loading details for:", idBg);
      const [fetchedLines, fetchedChiPhiKhac, fetchedDKTT] = await Promise.all([
        loadBaoGiaLines(idBg),
        loadChiPhiKhac(idBg),
        loadDKTTByBaoGia(idBg),
      ]);
      console.log("Fetched lines:", fetchedLines);
      console.log("Fetched chi phi khac:", fetchedChiPhiKhac);
      console.log("Fetched DKTT:", fetchedDKTT);
      setViewLines(fetchedLines || []);
      setViewChiPhiKhac(fetchedChiPhiKhac || []);
      setViewDKTT(fetchedDKTT || []);
    } catch (e) {
      console.error("Error loading quote details:", e);
      toast.error("Không thể tải chi tiết báo giá: " + (e.message || String(e)));
    }
  };

  const closeDetailModal = () => {
    setShowDetailModal(false);
    setViewBaoGia(null);
    setViewLines([]);
    setViewChiPhiKhac([]);
    setViewDKTT([]);
  };

  const handleEditFromDetail = (bgRow) => {
    // Đóng modal chi tiết
    closeDetailModal();
    // Mở modal chỉnh sửa
    openEdit(bgRow);
  };

  // Hợp đồng handlers
  const openHopDong = (bgRow) => {
    setHopDongBaoGia(bgRow);
    setShowHopDongModal(true);
  };

  const closeHopDongModal = () => {
    setShowHopDongModal(false);
    setHopDongBaoGia(null);
  };

  // Điều kiện thanh toán handlers
  const openDieuKienTT = (bgRow) => {
    setDieuKienTTBaoGia(bgRow);
    setShowDieuKienTTModal(true);
  };

  const closeDieuKienTTModal = () => {
    setShowDieuKienTTModal(false);
    setDieuKienTTBaoGia(null);
  };

  const handlePrintBaoGia = async (bgRow) => {
    try {
      setLoading(true);
      // Load chi tiết báo giá và điều kiện thanh toán
      const fetchedLines = await loadBaoGiaLines(bgRow["ID_BG"]);
      const kh = khtnList.find((x) => x["ID_KH"] === bgRow["ID_KH_REF"]);

      // Load điều kiện thanh toán
      const dkttRes = await authUtils.apiRequest("DKTT_BG", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: `Filter(DKTT_BG, [ID_BBGTH] = "${bgRow["ID_BG"]}")`,
        },
      });
      const dktt = dkttRes || [];

      // Load chi phí khác
      const chiPhiKhacRes = await authUtils.apiRequest("CHIPHIKHAC_BG", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: `Filter(CHIPHIKHAC_BG, [ID_BG_REF] = "${bgRow["ID_BG"]}")`,
        },
      });
      const chiPhiKhacList = chiPhiKhacRes || [];

      // Tạo nội dung HTML để in
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Không thể mở cửa sổ in. Vui lòng kiểm tra trình chặn popup.');
        return;
      }

      const printContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <title>Báo giá - ${bgRow["ID_BG"]}</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css">
    <link rel="shortcut icon" href="https://rndwows.github.io/hcnswows/logowows.jpg" type="image/x-icon">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
    <style>
        body {
            font-family: "Times New Roman", Times, serif;
        }

        .fixed-button {
            position: fixed;
            top: 20px;
            right: 20px;
            width: 100%;
            max-width: 200px;
            padding: 10px 15px;
            font-size: 16px;
            font-weight: bold;
            color: white;
            background-color: #17a2b8;
            border: none;
            border-radius: 5px;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
            transition: all 0.3s ease;
            z-index: 1000;
        }

        .fixed-button:hover {
            background-color: #138496;
            transform: translateY(3px);
            box-shadow: 0 6px 12px rgba(0, 0, 0, 0.4);
        }

        page {
            background: white;
            display: block;
            margin: 0 auto;
            margin-bottom: 0.5cm;
            box-shadow: 0 0 0.5cm rgba(0, 0, 0, 0.5);
        }

        page[size="A4"][layout="landscape"] {
            width: 100%;
            height: 100%;
        }

        @media print {
            body, #content {
                margin: 0;
                box-shadow: 0;
                font-size: 18px !important;
            }

            h5 {
                font-size: 24px;
            }

            .big-title {
                font-size: 18px !important;
            }

            .total-pay {
                font-size: 15px !important;
            }

            @page {
                size: auto;
            }

            .fixed-button {
                display: none;
            }

            #accountSelect {
                display: none;
            }
        }

        #content {
            font-size: 13.5px;
            padding: 40px 40px;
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

        .center-content {
            text-align: center;
            vertical-align: middle;
        }

        .table-center th {
            text-align: center;
            vertical-align: middle;
        }

        .table-bordered th {
            text-align: center;
            vertical-align: middle;
        }

        .preserve-format {
            white-space: pre-wrap;
            word-wrap: break-word;
        }

        .table td:last-child {
            width: auto;
            min-width: 60px;
            max-width: 180px;
            word-wrap: break-word;
            white-space: pre-wrap;
            vertical-align: top;
            padding: 5px;
        }

        .table td:last-child:not(:empty) {
            width: 180px;
        }
    </style>
</head>
<body>
    <button onclick="print()" class="btn btn-info fixed-button">
        <i class="fa fa-print"></i> In tài liệu
    </button>

    <page size="A4" id="page" layout="landscape">
        <div id="content">
            <div class="content_page1">
                <table style="width: 100%;">
                    <tr>
                        <th rowspan="4">
                            <img src="https://rndwows.github.io/hcnswows/logowows.jpg" style="width: 100px; margin: -30px">
                        </th>
                        <th style="width: 60%;" rowspan="4" class="center">
                            <h5 class="bold">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</h5>
                            <h5 class="bold">BẢNG BÁO GIÁ</h5>
                        </th>
                        <td style="font-size: 12px;">Mã hiệu:</td>
                        <td style="font-size: 12px;"><span>WS-KD-QT01/BM04</span></td>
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
                        <td style="font-size: 12px;"><span>${bgRow["ID_BG"]}</span></td>
                    </tr>
                </table>

                <div style="clear: both"></div>
                <br>

                <p><strong>Kính gửi: <span>${escapeHtml(kh?.["TÊN CÔNG TY"] || "")}</span></strong></p>
                <p>Địa chỉ: <span>${escapeHtml(kh?.["ĐỊA CHỈ CTY"] || "")}</span></p>
                <p>Chúng tôi xin gửi đến Quý khách hàng thông tin báo giá như sau:</p>

                <table class="table table-bordered">
                    <tr class="center-content">
                        <th rowspan="2" class="center">STT</th>
                        <th colspan="8">THÔNG TIN SẢN PHẨM</th>
                        <th rowspan="2" class="center">GHI CHÚ</th>
                    </tr>
                    <tr class="center-content">
                        <th>Tên sản phẩm</th>
                        <th>Quy cách</th>
                        <th>Đơn vị tính</th>
                        <th>Số lượng</th>
                        <th>Đơn giá</th>
                        <th>Ưu đãi</th>
                        <th>VAT</th>
                        <th>Thành tiền</th>
                    </tr>
                    <tbody>
                        ${fetchedLines.map((line, idx) => {
        const calculated = calcLine(line);
        return `
                            <tr>
                                <td class="text-center">${idx + 1}</td>
                                <td>${escapeHtml(line["Ten_hang_hoa_Dich_vu"] || "")}</td>
                                <td class="preserve-format">${escapeHtml(line["Thong_tin_chi_tiet"] || "")}</td>
                                <td>${escapeHtml(line["DVT"] || "")}</td>
                                <td class="text-center">${parseNumber(line["SỐ LƯỢNG"])}</td>
                                <td class="text-right">${formatCurrency(line["Gia_ban"])}</td>
                                <td class="text-center">${parseNumber(calculated["PT ƯU ĐÃI"])} %</td>
                                <td class="text-center">${parseNumber(calculated["PT VAT"])} %</td>
                                <td class="text-right">${formatCurrency(calculated["TIỀN SAU VAT"])}</td>
                                <td>${escapeHtml(line["GHI CHÚ"] || "")}</td>
                            </tr>
                          `;
      }).join('')}
                    </tbody>
                    <tr>
                        <td colspan="6" class="text-center"><strong>TỔNG GIÁ TRỊ:</strong></td>
                        <td colspan="4" class="text-center"><span>${formatCurrency(bgRow["TT TRƯỚC ƯU ĐÃI"])}</span></td>
                    </tr>
                    ${parseNumber(bgRow["TT ƯU ĐÃI"]) > 0 ? `
                    <tr>
                        <td colspan="6" class="text-center"><strong>ƯU ĐÃI:</strong></td>
                        <td colspan="4" class="text-center"><span>${formatCurrency(bgRow["TT ƯU ĐÃI"])}</span></td>
                    </tr>
                    ` : ''}
                    <tr>
                        <td colspan="6" class="text-center"><strong>THÀNH TIỀN:</strong></td>
                        <td colspan="4" class="text-center"><span>${formatCurrency(bgRow["TT SAU ƯU ĐÃI"])}</span></td>
                    </tr>
                    ${parseNumber(bgRow["TT VAT"]) > 0 ? `
                    <tr>
                        <td colspan="6" class="text-center"><strong>VAT:</strong></td>
                        <td colspan="4" class="text-center"><span>${formatCurrency(bgRow["TT VAT"])}</span></td>
                    </tr>
                    ` : ''}
                    ${(chiPhiKhacList && chiPhiKhacList.length > 0) ? (() => {
                      const tongChiPhiKhac = chiPhiKhacList.reduce((sum, cpk) => sum + parseNumber(cpk["THÀNH TIỀN SAU VAT"]), 0);
                      const danhSachLoaiPhi = chiPhiKhacList.map(cpk => cpk["LOẠI PHÍ"] || "").filter(lp => lp).join(", ");
                      return `
                    <tr>
                        <td colspan="6" class="text-center"><strong>CHI PHÍ KHÁC (${escapeHtml(danhSachLoaiPhi)}):</strong></td>
                        <td colspan="4" class="text-center"><span>${formatCurrency(tongChiPhiKhac)}</span></td>
                    </tr>
                      `;
                    })() : ''}
                    <tr>
                        <td colspan="6" class="text-center"><strong>TỔNG THANH TOÁN:</strong></td>
                        <td colspan="4" class="text-center"><strong>${formatCurrency(bgRow["TỔNG TIỀN"])}</strong></td>
                    </tr>
                </table>

                <div class="mt-3">
                    <span style="font-style: italic;">TỔNG THANH TOÁN BẰNG CHỮ: </span>
                    <span style="font-style: italic;">${numberToWords(parseNumber(bgRow["TỔNG TIỀN"]))} đồng</span>
                </div>

                ${bgRow["GHI CHÚ"] ? `
                <div class="mt-4">
                    <h6 class="bold">Ghi chú:</h6>
                    <p style="white-space: pre-wrap;">${escapeHtml(bgRow["GHI CHÚ"])}</p>
                </div>
                ` : ''}

                ${(() => {
          // Tính giá trị phần mềm (các item có DVT = 'Module' hoặc 'App')
          const tienApp = fetchedLines.reduce((sum, item) => {
            const dvt = (item.DVT || '').toLowerCase();
            return (dvt === 'module' || dvt === 'app') ? sum + parseNumber(item["THÀNH TIỀN"]) : sum;
          }, 0);

          // Lấy chi phí duy trì và phí public app
          const chiPhiDuyTri = chiPhiKhacList.find(cpk => (cpk["LOẠI PHÍ"] || '').toLowerCase().includes('duy trì'));
          const phiPublic = chiPhiKhacList.find(cpk => {
            const loai = (cpk["LOẠI PHÍ"] || '').toLowerCase();
            return loai.includes('public') || loai.includes('app');
          });

          const tienDuyTri = chiPhiDuyTri ? parseNumber(chiPhiDuyTri["THÀNH TIỀN SAU VAT"]) : 0;
          const tienPublic = phiPublic ? parseNumber(phiPublic["THÀNH TIỀN SAU VAT"]) : 0;
          const phanTramDuyTri = chiPhiDuyTri ? parseNumber(chiPhiDuyTri["PT PHÍ XD BAN ĐẦU"]) : 0;
          const soBuoi = parseNumber(bgRow["SỐ BUỔI"]) || 10;

          // Chỉ hiển thị nếu có item Module/App
          if (tienApp <= 0) return '';

          return `
                <ul style="list-style-type: disc; padding-left: 20px; margin-top: 10px;">
                    <li>Chi phí trên được tính cho việc xây dựng và hướng dẫn doanh nghiệp khách hàng sử dụng File Google sheet và chuyển giao, Đối với App (chỉ chuyển giao với vai trò người dùng (không chuyển giao source nguồn code app).</li>
                    <li>Miễn phí hướng dẫn sử dụng app: <strong>${soBuoi}</strong> buổi Online/Offline</li>
                    <li>Buổi thứ <strong>${soBuoi + 1}</strong> trở đi: chi phí được tính là: <strong>1.000.000/ 1 buổi Online/Offline</strong></li>
                    <li>Wows có trách nhiệm bảo hành và xử lý các vấn đề có liên quan đến app trong phạm vi đã thỏa thuận của hợp đồng đã ký.</li>
                    <li>Giá trị phần mềm: <strong>${formatCurrency(tienApp)}</strong></li>
                    ${tienDuyTri > 0 ? `
                    <li>Chi phí duy trì hàng năm là [<strong>${phanTramDuyTri}%</strong> x Giá trị xây dựng Module App ban đầu (không tính ưu đãi)] tương ứng trong Hợp đồng này là: <strong>${formatCurrency(tienDuyTri)}</strong></li>
                    <li>Thanh toán năm đầu tiên, cùng đợt thanh toán lần 01 sau khi ký hợp đồng.</li>
                    <li><em>Chi phí duy trì bao gồm:</em>
                        <ul style="list-style-type: circle; padding-left: 20px;">
                            <li>Duy trì thời gian sử dụng app 1 năm.</li>
                            <li>Xử lý sự cố về app khi có phát sinh vấn đề trong phạm vi các hạng mục đã được thống nhất (nếu có)</li>
                        </ul>
                    </li>
                    ` : ''}
                    ${tienPublic > 0 ? `
                    <li><strong>Phí Users/Public App</strong> là chi phí phục vụ cho các doanh nghiệp có nhu cầu sử dụng hệ thống WOWS với quy mô người dùng linh hoạt, không giới hạn trong quá trình vận hành.</li>
                    <li>Khoản phí này nhằm đảm bảo hệ thống hoạt động ổn định, mở rộng linh hoạt theo nhu cầu sử dụng.</li>
                    <li>Phí áp dụng cho năm hiện tại là: <strong>${formatCurrency(tienPublic)}</strong> (${numberToWords(Math.round(tienPublic))} đồng), thanh toán định kỳ hằng năm.</li>
                    ` : ''}
                    <li>Về chi phí mua tài khoản/ drive/ dung lượng cloud/ server để lưu trữ, back up dữ liệu hoặc chi phí cấp license/ user người dùng và quản trị app, user, owner cho Wows: doanh nghiệp khách hàng sẽ chịu trách nhiệm thanh toán theo chính sách của Google hoặc đơn vị cung cấp dịch vụ theo gói mà doanh nghiệp khách hàng lựa chọn.</li>
                </ul>
                  `;
        })()}

                ${dktt.length > 0 ? `
                <div class="info_student" style="margin-top: 20px;">
                    <table style="width: 100%;">
                        <tr>
                            <td colspan="2"><span class="bold">Điều khoản thanh toán:</span></td>
                        </tr>
                        <tr>
                            <td colspan="2">Bên B Tức <span class="bold">${escapeHtml(kh?.["TÊN CÔNG TY"] || "")}</span> có trách nhiệm thanh toán cho hợp đồng theo các đợt như sau:</td>
                        </tr>
                        ${dktt.map((d, idx) => {
          const phanTramTT = parseNumber(d["PT THANH TOÁN"]);
          const tienTT = parseNumber(d["TIỀN THANH TOÁN"]);
          const trongVong = d["THANH TOÁN TRONG VÒNG (NGÀY)"] || '';
          const sauKhi = d["SAU KHI"] || '';
          return `
                        <tr>
                            <td colspan="2"><span class="bold">Thanh toán lần ${idx + 1}: ${phanTramTT}%</span></td>
                        </tr>
                        <tr>
                            <td colspan="2">Số tiền: ${formatCurrency(tienTT)} VNĐ <i>(Bằng chữ: ${numberToWords(Math.round(tienTT))} đồng)</i></td>
                        </tr>
                        ${trongVong && sauKhi ? `
                        <tr>
                            <td colspan="2">Thanh toán trong vòng ${escapeHtml(trongVong)} ngày sau khi ${escapeHtml(sauKhi)}</td>
                        </tr>
                        ` : ''}
                          `;
        }).join('')}
                        <tr>
                            <td colspan="2" class="bold">Phương thức thanh toán: Chuyển khoản</td>
                        </tr>
                        <tr>
                            <td colspan="2">
                                <select id="accountSelect" onchange="updateBankDetails()" style="margin-bottom: 10px; padding: 5px; border: 1px solid #ccc; border-radius: 4px;">
                                    <option value="0">VCB: 1025576073 CONG TY CO PHAN TAP DOAN WOWS</option>                              
                                <option value="1">Ngân Hàng Vietcombank - 0281000569347</option>
                                </select>
                            </td>
                        </tr>
                        <tr>
                            <td colspan="2">Số tài khoản: <span id="accountNumber" class="bold"></span></td>
                        </tr>
                        <tr>
                            <td colspan="2">Tên chủ tài khoản: <span id="accountHolder"></span></td>
                        </tr>
                        <tr>
                            <td colspan="2">Ngân hàng thụ hưởng: <span id="bankName"></span></td>
                        </tr>
                        <tr>
                            <td colspan="2">Chi nhánh NH thụ hưởng: Chi nhánh Bình Dương</td>
                        </tr>
                    </table>
                </div>
                ` : ''}

                ${(() => {
          const ngayBaoGia = new Date(bgRow["NGÀY BÁO GIÁ"]);
          const thoiHan = bgRow["THỜI HẠN"] || 7; // Mặc định 7 ngày
          const ngayHetHan = new Date(ngayBaoGia.getTime() + thoiHan * 24 * 60 * 60 * 1000);
          const ptUuDai = parseNumber(bgRow["PT ƯU ĐÃI"]);

          let html = '<div style="margin-top: 15px;">';

          if (ptUuDai > 0) {
            html += `
                    <p>- Giá ưu đãi chỉ áp dụng trong trường hợp: Khách hàng thực hiện tất cả các hạng mục như báo giá nêu trên.</p>
                    <p>Giá ưu đãi được áp dụng đến hết ngày ${formatDisplayDate(ngayHetHan)}</p>
                    `;
          } else {
            html += `
                    <p>- Giá ưu đãi chỉ áp dụng trong trường hợp: Khách hàng thực hiện tất cả các hạng mục như báo giá nêu trên.</p>
                    <p>Bảng báo giá này được áp dụng đến hết ngày ${formatDisplayDate(ngayHetHan)}</p>
                    <p><strong>Rất mong nhận được phản hồi đặt hàng từ Quý Khách hàng, Trân trọng!</strong></p>
                    `;
          }

          html += '</div>';
          return html;
        })()}

                <div class="mt-4">
                    <table style="width: 100%; text-align: center;">
                        <tr>
                            <td style="width: 50%;"><span class="bold"></span></td>
                            <td style="width: 50%;"><span class="bold">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</span></td>
                        </tr>
                        <tr>
                            <td><br><br><br><br><br><br></td>
                            <td>(Ký, đóng dấu và ghi rõ họ tên)<br><img src="https://rndwows.github.io/hcnswows/%E1%BA%A2nh1.png" alt="Chữ ký" width="350"></td>
                        </tr>
                        <tr>
                            <td><p style="text-transform: uppercase;" class="bold"><span></span></p></td>
                            <td><p class="bold">BÀ ĐỖ THỊ KIM THỦY</p></td>
                        </tr>
                        <tr>
                            <td><i></i></td>
                            <td><i>Ngày báo giá: ${formatDisplayDate(bgRow["NGÀY BÁO GIÁ"])}</i></td>
                        </tr>
                    </table>
                </div>
            </div>
        </div>
    </page>

    <script>
      function numberToWords(number) {
        const units = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
        const teens = ['mười', 'mười một', 'mười hai', 'mười ba', 'mười bốn', 'mười lăm', 'mười sáu', 'mười bảy', 'mười tám', 'mười chín'];
        const tens = ['', '', 'hai mươi', 'ba mươi', 'bốn mươi', 'năm mươi', 'sáu mươi', 'bảy mươi', 'tám mươi', 'chín mươi'];
        const scales = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

        if (number === 0) return 'không';

        function convertGroup(n) {
          let result = '';
          if (n >= 100) {
            result += units[Math.floor(n / 100)] + ' trăm ';
            n %= 100;
          }
          if (n >= 20) {
            result += tens[Math.floor(n / 10)] + ' ';
            n %= 10;
          }
          if (n >= 10) {
            result += teens[n - 10] + ' ';
          } else if (n > 0) {
            result += units[n] + ' ';
          }
          return result.trim();
        }

        let result = '';
        let scaleIndex = 0;
        while (number > 0) {
          const group = number % 1000;
          if (group !== 0) {
            result = convertGroup(group) + ' ' + scales[scaleIndex] + ' ' + result;
          }
          number = Math.floor(number / 1000);
          scaleIndex++;
        }
        result = result.trim();
        return result.charAt(0).toUpperCase() + result.slice(1);
      }

      // Thông tin tài khoản ngân hàng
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

      // Hàm cập nhật thông tin tài khoản khi người dùng thay đổi lựa chọn
      function updateBankDetails() {
        const selectElement = document.getElementById('accountSelect');
        if (!selectElement) return;

        const selectedAccount = bankAccounts[selectElement.value];
        const accountNumberEl = document.getElementById('accountNumber');
        const accountHolderEl = document.getElementById('accountHolder');
        const bankNameEl = document.getElementById('bankName');

        if (accountNumberEl) accountNumberEl.textContent = selectedAccount.accountNumber;
        if (accountHolderEl) accountHolderEl.textContent = selectedAccount.accountHolder;
        if (bankNameEl) bankNameEl.textContent = selectedAccount.bank;
      }

      // Khởi tạo thông tin tài khoản mặc định khi trang load
      window.addEventListener('load', function() {
        updateBankDetails();
      });
    </script>
</body>
</html>
      `;

      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      setLoading(false);
      toast.success('Đã mở trang in báo giá');
    } catch (e) {
      console.error('Lỗi in báo giá:', e);
      toast.error('Không thể tạo trang in báo giá: ' + e.message);
      setLoading(false);
    }
  };

  /* ---------- LINE ACTIONS ---------- */
  const addLine = () => {
    setLines((prev) => {
      const idBg = currentBaoGia["ID_BG"] || "";
      // Tạo dòng mới với PT ƯU ĐÃI và PT VAT từ header
      const newLine = {
        ...emptyLine(idBg),
        "PT ƯU ĐÃI": parseNumber(currentBaoGia["PT ƯU ĐÃI"]),
        "PT VAT": parseNumber(currentBaoGia["PT VAT"]),
      };
      const next = [...prev, calcLine(newLine)];

      // Cập nhật TT BÁO GIÁ cho Phí duy trì dựa trên tổng giá Module
      const moduleTotal = next.reduce((sum, item) => {
        const dvt = (item.DVT || '').toLowerCase();
        return dvt === 'module' ? sum + parseNumber(item["Gia_ban"]) : sum;
      }, 0);

      const updatedChiPhiKhac = chiPhiKhacList.map(c => {
        if ((c["LOẠI PHÍ"] || '').toLowerCase().includes('duy trì')) {
          return calcChiPhiKhac({ ...c, "TT BÁO GIÁ": moduleTotal });
        }
        return c;
      });

      setChiPhiKhacList(updatedChiPhiKhac);
      const header = calcHeaderFromLines(currentBaoGia, next, updatedChiPhiKhac);
      setCurrentBaoGia(header);
      return next;
    });
  };

  const removeLine = (index) => {
    setLines((prev) => {
      if (prev.length <= 1) return prev;
      const out = prev.filter((_, i) => i !== index);

      // Cập nhật TT BÁO GIÁ cho Phí duy trì dựa trên tổng giá Module
      const moduleTotal = out.reduce((sum, item) => {
        const dvt = (item.DVT || '').toLowerCase();
        return dvt === 'module' ? sum + parseNumber(item["Gia_ban"]) : sum;
      }, 0);

      const updatedChiPhiKhac = chiPhiKhacList.map(c => {
        if ((c["LOẠI PHÍ"] || '').toLowerCase().includes('duy trì')) {
          return calcChiPhiKhac({ ...c, "TT BÁO GIÁ": moduleTotal });
        }
        return c;
      });

      setChiPhiKhacList(updatedChiPhiKhac);
      const header = calcHeaderFromLines(currentBaoGia, out, updatedChiPhiKhac);
      setCurrentBaoGia(header);
      return out;
    });
  };

  const updateLine = (index, patch) => {
    setLines((prev) => {
      const next = prev.map((l, i) => (i === index ? calcLine({ ...l, ...patch }) : l));

      // Cập nhật TT BÁO GIÁ cho Phí duy trì dựa trên tổng giá Module
      const moduleTotal = next.reduce((sum, item) => {
        const dvt = (item.DVT || '').toLowerCase();
        return dvt === 'module' ? sum + parseNumber(item["Gia_ban"]) : sum;
      }, 0);

      const updatedChiPhiKhac = chiPhiKhacList.map(c => {
        if ((c["LOẠI PHÍ"] || '').toLowerCase().includes('duy trì')) {
          return calcChiPhiKhac({ ...c, "TT BÁO GIÁ": moduleTotal });
        }
        return c;
      });

      setChiPhiKhacList(updatedChiPhiKhac);
      const header = calcHeaderFromLines(currentBaoGia, next, updatedChiPhiKhac);
      setCurrentBaoGia(header);
      return next;
    });
  };

  const onPickDmhh = (index, maHh) => {
    const item = dmhhList.find((x) => x["Ma_HHDV"] === maHh);
    if (!item) return;

    updateLine(index, {
      "Ma_HHDV_REF": item["Ma_HHDV"] || "",
      "Ten_hang_hoa_Dich_vu": item["Ten_hang_hoa_Dich_vu"] || "",
      "Thong_tin_chi_tiet": item["Thong_tin_chi_tiet"] || "",
      "DVT": item["DVT"] || "",
      "Gia_ban": parseNumber(item["Gia_ban"]) || 0,
    });
  };

  /* ---------- CHI PHÍ KHÁC ACTIONS ---------- */
  // Hàm tính tổng giá của các hàng có ĐVT = "Module"
  const calculateModuleTotal = () => {
    return lines.reduce((sum, item) => {
      const dvt = (item.DVT || '').toLowerCase();
      return dvt === 'module' ? sum + parseNumber(item["Gia_ban"]) : sum;
    }, 0);
  };

  const addChiPhiKhac = () => {
    setChiPhiKhacList((prev) => {
      const idBg = currentBaoGia["ID_BG"] || "";
      // Tính tổng giá của các hàng có ĐVT = "Module"
      const moduleTotal = lines.reduce((sum, item) => {
        const dvt = (item.DVT || '').toLowerCase();
        return dvt === 'module' ? sum + parseNumber(item["Gia_ban"]) : sum;
      }, 0);
      // Mặc định tạo "Phí duy trì" với TT BÁO GIÁ = tổng giá Module
      const newItem = { ...emptyChiPhiKhac(idBg), "TT BÁO GIÁ": moduleTotal };
      const next = [...prev, calcChiPhiKhac(newItem)];
      const header = calcHeaderFromLines(currentBaoGia, lines, next);
      setCurrentBaoGia(header);
      return next;
    });
  };

  const removeChiPhiKhac = (index) => {
    setChiPhiKhacList((prev) => {
      const out = prev.filter((_, i) => i !== index);
      const header = calcHeaderFromLines(currentBaoGia, lines, out);
      setCurrentBaoGia(header);
      return out;
    });
  };

  const updateChiPhiKhac = (index, patch) => {
    setChiPhiKhacList((prev) => {
      const next = prev.map((c, i) => (i === index ? calcChiPhiKhac({ ...c, ...patch }) : c));
      const header = calcHeaderFromLines(currentBaoGia, lines, next);
      setCurrentBaoGia(header);
      return next;
    });
  };

  /* ---------- SAVE ---------- */
  const saveBaoGia = async () => {
    if (isSubmitting) return;

    const idKh = String(currentBaoGia["ID_KH_REF"] || "").trim();
    if (!idKh) return toast.error("Vui lòng chọn khách hàng (ID_KH_REF)");
    if (!currentBaoGia["NGÀY BÁO GIÁ"]) return toast.error("Vui lòng chọn ngày báo giá");

    const kh = khtnList.find((x) => x["ID_KH"] === idKh);
    const tenVietTatKH = kh?.["TÊN VIẾT TẮT"];
    if (!tenVietTatKH) return toast.error("Khách hàng chưa có TÊN VIẾT TẮT để sinh mã báo giá");

    const validLines = lines
      .map((l) => calcLine(l))
      .filter(
        (l) =>
          String(l["Ten_hang_hoa_Dich_vu"] || "").trim() &&
          parseNumber(l["SỐ LƯỢNG"]) > 0
      );

    if (validLines.length === 0) return toast.error("Cần ít nhất 1 dòng hàng hóa/dịch vụ hợp lệ");

    // Validate chi phí khác (chỉ lấy những dòng có tên loại phí)
    const validChiPhiKhac = chiPhiKhacList
      .map((c) => calcChiPhiKhac(c))
      .filter((c) => String(c["LOẠI PHÍ"] || "").trim());

    setIsSubmitting(true);
    setLoading(true);

    try {
      let idBg = currentBaoGia["ID_BG"];

      // CREATE: sinh ID_BG theo BGA-{TENVT}-0001
      if (!isEditMode) {
        idBg = generateIdBG(baoGiaList, tenVietTatKH);
      }

      // chuẩn hóa header theo lines và chi phí khác
      const header = calcHeaderFromLines(
        {
          ...currentBaoGia,
          "ID_BG": idBg,
          "NGÀY BÁO GIÁ": formatDate(currentBaoGia["NGÀY BÁO GIÁ"]),
          "THỜI HẠN BÁO GIÁ": formatDate(currentBaoGia["THỜI HẠN BÁO GIÁ"]),
        },
        validLines,
        validChiPhiKhac
      );

      // sinh ID_CT_BG = {ID_BG}_1..n
      const linesToSave = validLines.map((l, idx) => ({
        ...l,
        "ID_BG_REF": idBg,
        "ID_CT_BG": generateIdCTBG(idBg, idx),
      }));

      // sinh ID_CPK_BG = {ID_BG}_CPK_1..n
      const chiPhiKhacToSave = validChiPhiKhac.map((c, idx) => ({
        ...c,
        "ID_BG_REF": idBg,
        "ID_CPK_BG": generateIdCPKBG(idBg, idx),
      }));

      if (isEditMode) {
        // Update header
        await authUtils.apiRequest("BAOGIA", "Edit", {
          Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
          Rows: [header],
        });

        // Replace lines (đơn giản + chắc chắn đúng thứ tự _1.._n)
        const oldLines = await loadBaoGiaLines(idBg);
        if (oldLines.length) {
          await authUtils.apiRequest("CHITIET_BAOGIA", "Delete", {
            Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
            Rows: oldLines.map((x) => ({ "ID_CT_BG": x["ID_CT_BG"] })),
          });
        }

        await authUtils.apiRequest("CHITIET_BAOGIA", "Add", {
          Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
          Rows: linesToSave,
        });

        // Replace chi phí khác
        const oldChiPhiKhac = await loadChiPhiKhac(idBg);
        if (oldChiPhiKhac.length) {
          await authUtils.apiRequest("CHIPHIKHAC_BG", "Delete", {
            Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
            Rows: oldChiPhiKhac.map((x) => ({ "ID_CPK_BG": x["ID_CPK_BG"] })),
          });
        }

        if (chiPhiKhacToSave.length) {
          await authUtils.apiRequest("CHIPHIKHAC_BG", "Add", {
            Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
            Rows: chiPhiKhacToSave,
          });
        }

        // Replace điều kiện thanh toán
        const oldDKTT = await loadDKTTByBaoGia(idBg);
        if (oldDKTT.length) {
          await authUtils.apiRequest("DKTT_BG", "Delete", {
            Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
            Rows: oldDKTT.map((x) => ({ IDDKTT: x.IDDKTT })),
          });
        }

        // Lưu điều kiện thanh toán mới (chỉ lưu những dòng có nội dung)
        const validDKTT = dieuKienTTList.filter((dk) => String(dk["LẦN THANH TOÁN"] || "").trim());
        if (validDKTT.length) {
          const dkttToSave = validDKTT.map((dk, idx) => ({
            ...dk,
            "ID_BBGTH": idBg,
            "IDDKTT": `${idBg}_DKTT_${String(idx + 1).padStart(3, "0")}`,
          }));
          await authUtils.apiRequest("DKTT_BG", "Add", {
            Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
            Rows: dkttToSave,
          });
        }

        toast.success("Cập nhật báo giá thành công!");
      } else {
        // Create header
        await authUtils.apiRequest("BAOGIA", "Add", {
          Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
          Rows: [header],
        });

        // Create lines
        await authUtils.apiRequest("CHITIET_BAOGIA", "Add", {
          Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
          Rows: linesToSave,
        });

        // Create chi phí khác
        if (chiPhiKhacToSave.length) {
          await authUtils.apiRequest("CHIPHIKHAC_BG", "Add", {
            Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
            Rows: chiPhiKhacToSave,
          });
        }

        // Create điều kiện thanh toán (chỉ lưu những dòng có nội dung)
        const validDKTT = dieuKienTTList.filter((dk) => String(dk["LẦN THANH TOÁN"] || "").trim());
        if (validDKTT.length) {
          const dkttToSave = validDKTT.map((dk, idx) => ({
            ...dk,
            "ID_BBGTH": idBg,
            "IDDKTT": `${idBg}_DKTT_${String(idx + 1).padStart(3, "0")}`,
          }));
          await authUtils.apiRequest("DKTT_BG", "Add", {
            Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
            Rows: dkttToSave,
          });
        }

        toast.success("Tạo báo giá thành công!");
      }

      // Chỉ load lại danh sách báo giá, không load DMHH/KHTN (nhanh hơn, ít gây khó chịu)
      await loadBaoGiaOnly(true);
      setShowModal(false);
    } catch (e) {
      console.error(e);
      toast.error("Có lỗi khi lưu báo giá");
    } finally {
      setIsSubmitting(false);
      setLoading(false);
    }
  };

  /* ---------- DELETE ---------- */
  const openDelete = (row) => {
    setItemToDelete(row);
    setShowDeleteConfirmation(true);
  };

  const deleteBaoGia = async () => {
    if (!itemToDelete) return;
    const idBg = itemToDelete["ID_BG"];

    setLoading(true);
    try {
      // Xóa chi tiết báo giá
      const oldLines = await loadBaoGiaLines(idBg);
      if (oldLines.length) {
        await authUtils.apiRequest("CHITIET_BAOGIA", "Delete", {
          Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
          Rows: oldLines.map((x) => ({ "ID_CT_BG": x["ID_CT_BG"] })),
        });
      }

      // Xóa chi phí khác
      const oldChiPhiKhac = await loadChiPhiKhac(idBg);
      if (oldChiPhiKhac.length) {
        await authUtils.apiRequest("CHIPHIKHAC_BG", "Delete", {
          Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
          Rows: oldChiPhiKhac.map((x) => ({ "ID_CPK_BG": x["ID_CPK_BG"] })),
        });
      }

      // Xóa header báo giá
      await authUtils.apiRequest("BAOGIA", "Delete", {
        Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
        Rows: [{ "ID_BG": idBg }],
      });

      toast.success("Đã xóa báo giá");
      setShowDeleteConfirmation(false);
      setItemToDelete(null);
      // Chỉ load lại danh sách báo giá, không load DMHH/KHTN (nhanh hơn, ít gây khó chịu)
      await loadBaoGiaOnly(true);
    } catch (e) {
      console.error(e);
      toast.error("Không thể xóa báo giá");
    } finally {
      setLoading(false);
    }
  };


  /* ---------- EXPORT EXCEL (2 sheets) ---------- */
  const exportToExcel = async () => {
    if (!baoGiaList.length) return toast.warning("Không có dữ liệu để xuất");

    setLoading(true);
    try {
      const wb = XLSX.utils.book_new();

      // Sheet 1: BAOGIA
      const headers1 = Object.keys(emptyBaoGia);
      const sheet1Data = [headers1, ...baoGiaList.map((r) => headers1.map((h) => r[h] ?? ""))];
      const ws1 = XLSX.utils.aoa_to_sheet(sheet1Data);
      ws1["!cols"] = headers1.map(() => ({ wch: 24 }));
      XLSX.utils.book_append_sheet(wb, ws1, "BAOGIA");

      // Sheet 2: CHITIET_BAOGIA (load all lines)
      const allLines = [];
      for (const bg of baoGiaList) {
        const idBg = bg["ID_BG"];
        const ls = await loadBaoGiaLines(idBg);
        allLines.push(...(ls || []));
      }

      const headers2 = Object.keys(emptyLine(""));
      const sheet2Data = [headers2, ...allLines.map((r) => headers2.map((h) => r[h] ?? ""))];
      const ws2 = XLSX.utils.aoa_to_sheet(sheet2Data);
      ws2["!cols"] = headers2.map(() => ({ wch: 24 }));
      XLSX.utils.book_append_sheet(wb, ws2, "CHITIET_BAOGIA");

      XLSX.writeFile(wb, `Bao_gia_${formatDate(new Date())}.xlsx`);
      toast.success("Đã xuất Excel");
      // Không cần loadAll() vì chỉ đọc dữ liệu, không thay đổi
    } catch (e) {
      console.error(e);
      toast.error("Không thể xuất Excel");
    } finally {
      setLoading(false);
    }
  };

  /* ===================== RENDER ===================== */
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 max-w-[1600px]">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 shadow-lg rounded-xl px-4 sm:px-5 py-3 sm:py-4 mb-3 sm:mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white p-2 rounded-xl shadow-lg">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                  Quản lý Báo Giá
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Tổng số:{" "}
                  <span className="font-semibold text-indigo-600">{filteredList.length}</span> báo giá
                </p>
              </div>
            </div>

            <button
              className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all shadow-sm"
              onClick={loadAll}
              title="Làm mới"
            >
              <RefreshCw className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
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
              placeholder="Tìm kiếm (ID_BG, ID_KH_REF, ghi chú...)"
              className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-gray-800 dark:text-white text-sm shadow-sm"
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
              className="px-3 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-lg flex items-center shadow-md text-sm font-medium"
              onClick={openCreate}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Tạo báo giá
            </button>
          </div>
        </div>

        {/* Filter Panel */}
        {showFilterPanel && (
          <div className="mb-3 sm:mb-4 bg-white dark:bg-gray-800 p-3 sm:p-4 rounded-xl shadow-md">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
              <Filter className="h-4 w-4 mr-2 text-indigo-600" />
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

              <div className="flex items-end">
                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                  <input
                    type="checkbox"
                    checked={filters.sapHetHan}
                    onChange={(e) => setFilters({ ...filters, sapHetHan: e.target.checked })}
                  />
                  Sắp hết hạn (7 ngày)
                </label>
              </div>
            </div>

            <div className="flex justify-end mt-3">
              <button
                onClick={() => setFilters({ idKh: "", tuNgay: "", denNgay: "", sapHetHan: false })}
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
              Danh sách Báo giá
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
                      onClick={() => handleSort("ID_BG")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Mã BG</span>
                        {sortColumn === "ID_BG" ? (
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
                      onClick={() => handleSort("NGAY_BG")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Ngày BG</span>
                        {sortColumn === "NGAY_BG" ? (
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
                      onClick={() => handleSort("HET_HAN")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Hết hạn</span>
                        {sortColumn === "HET_HAN" ? (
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
                      onClick={() => handleSort("TONG_TIEN")}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Tổng tiền</span>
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
                      className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("DIEU_KIEN_TT")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>Điều kiện TT</span>
                        {sortColumn === "DIEU_KIEN_TT" ? (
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
                      const exp = row["THỜI HẠN BÁO GIÁ"];

                      return (
                        <tr
                          key={row["ID_BG"]}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                        >
                          <td className="px-3 py-2.5 whitespace-nowrap text-xs font-medium text-gray-900 dark:text-white">
                            {row["ID_BG"]}
                          </td>

                          <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-300">
                            <div className="flex items-center">
                              <Building2 className="h-3.5 w-3.5 mr-1.5 text-indigo-500" />
                              <span className="font-medium">
                                {kh["TÊN CÔNG TY"]}
                              </span>
                            </div>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                            <div className="flex items-center">
                              <Calendar className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                              {formatDisplayDate(row["NGÀY BÁO GIÁ"])}
                            </div>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                            {exp ? formatDisplayDate(exp) : "-"}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-700 dark:text-gray-200 text-right font-semibold">
                            {formatCurrency(row["TỔNG TIỀN"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-center">
                            {dkttMap[row["ID_BG"]] ? (
                              <button
                                onClick={() => openDieuKienTT(row)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/30 hover:bg-green-100 dark:hover:bg-green-900/50 rounded-lg transition-colors"
                                title={`Đã có ${dkttMap[row["ID_BG"]]} lần thanh toán - Click để xem/sửa`}
                              >
                                <FileText className="h-3 w-3" />
                                <span>Đã có ĐKTT ({dkttMap[row["ID_BG"]]})</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => openDieuKienTT(row)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700/50 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                title="Chưa có điều kiện thanh toán - Click để thêm"
                              >
                                <FileText className="h-3 w-3" />
                                <span>Chưa có ĐKTT</span>
                              </button>
                            )}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                onClick={() => handlePrintBaoGia(row)}
                                className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg"
                                title="In báo giá"
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </button>

                              <button
                                onClick={() => openHopDong(row)}
                                className="p-1.5 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/30 rounded-lg"
                                title="Lên hợp đồng"
                              >
                                <FileText className="h-3.5 w-3.5" />
                              </button>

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
                                title="Chỉnh sửa"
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
                      <td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                        Không có báo giá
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

      {/* Modal Create/Edit */}
      {showModal && (
        <BaoGiaModalWithTabs
          isEditMode={isEditMode}
          isSubmitting={isSubmitting}
          baoGiaList={baoGiaList}
          currentBaoGia={currentBaoGia}
          setCurrentBaoGia={setCurrentBaoGia}
          lines={lines}
          setLines={setLines}
          chiPhiKhacList={chiPhiKhacList}
          dieuKienTTList={dieuKienTTList}
          setDieuKienTTList={setDieuKienTTList}
          dmhhList={dmhhList}
          khtnList={khtnList}
          addLine={addLine}
          removeLine={removeLine}
          updateLine={updateLine}
          onPickDmhh={onPickDmhh}
          addChiPhiKhac={addChiPhiKhac}
          removeChiPhiKhac={removeChiPhiKhac}
          updateChiPhiKhac={updateChiPhiKhac}
          onClose={closeModal}
          onSave={saveBaoGia}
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
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-gray-700 dark:text-gray-200">
              Xóa báo giá <strong>{itemToDelete?.["ID_BG"]}</strong>? (Sẽ xóa cả chi tiết)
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
                onClick={deleteBaoGia}
                className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 shadow-md text-sm font-medium"
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer position="top-right" autoClose={3000} theme="colored" />

      {/* Modal xem chi tiết */}
      {showDetailModal && viewBaoGia && (
        <BaoGiaDetailModal
          baoGia={viewBaoGia}
          lines={viewLines}
          chiPhiKhacList={viewChiPhiKhac}
          dkttList={viewDKTT}
          khtnList={khtnList}
          onClose={closeDetailModal}
          onEdit={handleEditFromDetail}
        />
      )}

      {/* Modal lên hợp đồng */}
      {showHopDongModal && hopDongBaoGia && (
        <HopDongModal
          baoGia={hopDongBaoGia}
          onClose={closeHopDongModal}
          onSuccess={() => {
            closeHopDongModal();
            toast.success('Hợp đồng đã được tạo thành công!');
          }}
        />
      )}

      {/* Modal điều kiện thanh toán */}
      {showDieuKienTTModal && dieuKienTTBaoGia && (
        <DieuKienThanhToanModal
          baoGia={dieuKienTTBaoGia}
          onClose={closeDieuKienTTModal}
          onSuccess={() => {
            closeDieuKienTTModal();
            loadAllDKTT(); // Cập nhật lại trạng thái điều kiện thanh toán
            toast.success('Điều kiện thanh toán đã được lưu thành công!');
          }}
        />
      )}
    </div>
  );
}

function SummaryBox({ label, value, highlight, icon, color = "gray" }) {
  const colorStyles = {
    gray: {
      border: "border-gray-200 dark:border-gray-600",
      bg: "bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800",
      text: "text-gray-800 dark:text-gray-100",
      label: "text-gray-600 dark:text-gray-400"
    },
    emerald: {
      border: "border-emerald-200 dark:border-emerald-600",
      bg: "bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/30 dark:to-emerald-800/30",
      text: "text-emerald-700 dark:text-emerald-300",
      label: "text-emerald-600 dark:text-emerald-400"
    },
    blue: {
      border: "border-blue-200 dark:border-blue-600",
      bg: "bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30",
      text: "text-blue-700 dark:text-blue-300",
      label: "text-blue-600 dark:text-blue-400"
    },
    indigo: {
      border: "border-indigo-300 dark:border-indigo-600",
      bg: "bg-gradient-to-br from-indigo-100 to-indigo-200 dark:from-indigo-900/40 dark:to-indigo-800/40",
      text: "text-indigo-900 dark:text-indigo-200",
      label: "text-indigo-700 dark:text-indigo-300"
    }
  };

  const styles = highlight ? colorStyles.indigo : colorStyles[color];

  return (
    <div
      className={`p-4 rounded-xl border-2 ${styles.border} ${styles.bg} shadow-sm hover:shadow-md transition-shadow`}
    >
      <div className={`text-xs font-semibold ${styles.label} mb-1.5 uppercase tracking-wide flex items-center gap-1.5`}>
        {icon && <span>{icon}</span>}
        <span>{label}</span>
      </div>
      <div className={`text-base font-bold ${styles.text} ${highlight ? 'text-lg' : ''}`}>
        {value}
      </div>
    </div>
  );
}

/* ===================== BAO GIA DETAIL MODAL (READ-ONLY FORM VIEW) ===================== */
function BaoGiaDetailModal({ baoGia, lines, chiPhiKhacList = [], dkttList = [], khtnList, onClose, onEdit }) {
  const kh = khtnList.find((x) => x["ID_KH"] === baoGia["ID_KH_REF"]);

  // Tính TT sau VAT thực tế (bao gồm cả chi phí khác)
  const ttSauVatLines = (lines || []).reduce((s, l) => s + parseNumber(l["TIỀN SAU VAT"]), 0);
  const tongChiPhiKhac = (chiPhiKhacList || []).reduce((s, c) => s + parseNumber(c["THÀNH TIỀN SAU VAT"]), 0);
  const ttSauVatTotal = ttSauVatLines + tongChiPhiKhac;

  // Component hiển thị field read-only
  const ReadOnlyField = ({ label, value, className = "" }) => (
    <div className={className}>
      <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
        {label}
      </label>
      <div className="w-full text-sm px-2.5 py-1.5 border border-gray-300 dark:border-gray-500 rounded bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white">
        {value || "-"}
      </div>
    </div>
  );

  const handlePrint = () => {
    try {
      // Tạo nội dung HTML để in
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Không thể mở cửa sổ in. Vui lòng kiểm tra trình chặn popup.');
        return;
      }

      const printContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <title>Báo giá - ${baoGia["ID_BG"]}</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css">
    <link rel="shortcut icon" href="https://rndwows.github.io/hcnswows/logowows.jpg" type="image/x-icon">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
    <style>
        body {
            font-family: "Times New Roman", Times, serif;
        }

        .fixed-button {
            position: fixed;
            top: 20px;
            right: 20px;
            width: 100%;
            max-width: 200px;
            padding: 10px 15px;
            font-size: 16px;
            font-weight: bold;
            color: white;
            background-color: #17a2b8;
            border: none;
            border-radius: 5px;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
            transition: all 0.3s ease;
            z-index: 1000;
        }

        .fixed-button:hover {
            background-color: #138496;
            transform: translateY(3px);
            box-shadow: 0 6px 12px rgba(0, 0, 0, 0.4);
        }

        page {
            background: white;
            display: block;
            margin: 0 auto;
            margin-bottom: 0.5cm;
            box-shadow: 0 0 0.5cm rgba(0, 0, 0, 0.5);
        }

        page[size="A4"][layout="landscape"] {
            width: 100%;
            height: 100%;
        }

        @media print {
            body, #content {
                margin: 0;
                box-shadow: 0;
                font-size: 18px !important;
            }

            h5 {
                font-size: 24px;
            }

            .big-title {
                font-size: 18px !important;
            }

            @page {
                size: auto;
            }

            .fixed-button {
                display: none;
            }

            #accountSelect {
                display: none;
            }
        }

        #content {
            font-size: 13.5px;
            padding: 40px 40px;
        }

        .center {
            text-align: center;
        }

        .bold {
            font-weight: bold;
        }

        .center-content {
            text-align: center;
            vertical-align: middle;
        }

        .table-bordered th {
            text-align: center;
            vertical-align: middle;
        }

        .preserve-format {
            white-space: pre-wrap;
            word-wrap: break-word;
        }

        .table td:last-child {
            width: auto;
            min-width: 60px;
            max-width: 180px;
            word-wrap: break-word;
            white-space: pre-wrap;
            vertical-align: top;
            padding: 5px;
        }

        .table td:last-child:not(:empty) {
            width: 180px;
        }
    </style>
</head>
<body>
    <button onclick="print()" class="btn btn-info fixed-button">
        <i class="fa fa-print"></i> In tài liệu
    </button>

    <page size="A4" id="page" layout="landscape">
        <div id="content">
            <div class="content_page1">
                <table style="width: 100%;">
                    <tr>
                        <th rowspan="4">
                            <img src="https://rndwows.github.io/hcnswows/logowows.jpg" style="width: 100px; margin: -30px">
                        </th>
                        <th style="width: 60%;" rowspan="4" class="center">
                            <h5 class="bold">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</h5>
                            <h5 class="bold">BẢNG BÁO GIÁ</h5>
                        </th>
                        <td style="font-size: 12px;">Mã hiệu:</td>
                        <td style="font-size: 12px;"><span>WS-KD-QT01/BM04</span></td>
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
                        <td style="font-size: 12px;"><span>${baoGia["ID_BG"]}</span></td>
                    </tr>
                </table>

                <div style="clear: both"></div>
                <br>

                <p><strong>Kính gửi: <span>${escapeHtml(kh?.["TÊN CÔNG TY"] || "")}</span></strong></p>
                <p>Địa chỉ: <span>${escapeHtml(kh?.["ĐỊA CHỈ CTY"] || "")}</span></p>
                <p>Chúng tôi xin gửi đến Quý khách hàng thông tin báo giá như sau:</p>

                <table class="table table-bordered">
                    <tr class="center-content">
                        <th rowspan="2" class="center">STT</th>
                        <th colspan="8">THÔNG TIN SẢN PHẨM</th>
                        <th rowspan="2" class="center">GHI CHÚ</th>
                    </tr>
                    <tr class="center-content">
                        <th>Tên sản phẩm</th>
                        <th>Quy cách</th>
                        <th>Đơn vị tính</th>
                        <th>Số lượng</th>
                        <th>Đơn giá</th>
                        <th>Ưu đãi</th>
                        <th>VAT</th>
                        <th>Thành tiền</th>
                    </tr>
                    <tbody>
                        ${lines.map((line, idx) => {
        const calculated = calcLine(line);
        return '<tr>' +
          '<td class="text-center">' + (idx + 1) + '</td>' +
          '<td>' + escapeHtml(line["Ten_hang_hoa_Dich_vu"] || "") + '</td>' +
          '<td class="preserve-format">' + escapeHtml(line["Thong_tin_chi_tiet"] || "") + '</td>' +
          '<td>' + escapeHtml(line["DVT"] || "") + '</td>' +
          '<td class="text-center">' + parseNumber(line["SỐ LƯỢNG"]) + '</td>' +
          '<td class="text-right">' + formatCurrency(line["Gia_ban"]) + '</td>' +
          '<td class="text-center">' + parseNumber(calculated["PT ƯU ĐÃI"]) + ' %</td>' +
          '<td class="text-center">' + parseNumber(calculated["PT VAT"]) + ' %</td>' +
          '<td class="text-right">' + formatCurrency(calculated["TIỀN SAU VAT"]) + '</td>' +
          '<td>' + escapeHtml(line["GHI CHÚ"] || "") + '</td>' +
          '</tr>';
      }).join('')}
                    </tbody>
                    <tr>
                        <td colspan="6" class="text-center"><strong>TỔNG GIÁ TRỊ:</strong></td>
                        <td colspan="4" class="text-center"><span>${formatCurrency(baoGia["TT TRƯỚC ƯU ĐÃI"])}</span></td>
                    </tr>
                    ${parseNumber(baoGia["TT ƯU ĐÃI"]) > 0 ? `
                    <tr>
                        <td colspan="6" class="text-center"><strong>ƯU ĐÃI:</strong></td>
                        <td colspan="4" class="text-center"><span>${formatCurrency(baoGia["TT ƯU ĐÃI"])}</span></td>
                    </tr>
                    ` : ''}
                    <tr>
                        <td colspan="6" class="text-center"><strong>THÀNH TIỀN:</strong></td>
                        <td colspan="4" class="text-center"><span>${formatCurrency(baoGia["TT SAU ƯU ĐÃI"])}</span></td>
                    </tr>
                    ${parseNumber(baoGia["TT VAT"]) > 0 ? `
                    <tr>
                        <td colspan="6" class="text-center"><strong>VAT:</strong></td>
                        <td colspan="4" class="text-center"><span>${formatCurrency(baoGia["TT VAT"])}</span></td>
                    </tr>
                    ` : ''}
                    ${(chiPhiKhacList && chiPhiKhacList.length > 0) ? (() => {
                      const tongChiPhiKhac = chiPhiKhacList.reduce((sum, cpk) => sum + parseNumber(cpk["THÀNH TIỀN SAU VAT"]), 0);
                      const danhSachLoaiPhi = chiPhiKhacList.map(cpk => cpk["LOẠI PHÍ"] || "").filter(lp => lp).join(", ");
                      return `
                    <tr>
                        <td colspan="6" class="text-center"><strong>CHI PHÍ KHÁC (${escapeHtml(danhSachLoaiPhi)}):</strong></td>
                        <td colspan="4" class="text-center"><span>${formatCurrency(tongChiPhiKhac)}</span></td>
                    </tr>
                      `;
                    })() : ''}
                    <tr>
                        <td colspan="6" class="text-center"><strong>TỔNG THANH TOÁN:</strong></td>
                        <td colspan="4" class="text-center"><strong>${formatCurrency(baoGia["TỔNG TIỀN"])}</strong></td>
                    </tr>
                </table>

                <div class="mt-3">
                    <span style="font-style: italic;">TỔNG THANH TOÁN BẰNG CHỮ: </span>
                    <span style="font-style: italic;">${numberToWords(parseNumber(baoGia["TỔNG TIỀN"]))} đồng</span>
                </div>

                ${baoGia["GHI CHÚ"] ? `
                <div class="mt-4">
                    <h6 class="bold">Ghi chú:</h6>
                    <p style="white-space: pre-wrap;">${escapeHtml(baoGia["GHI CHÚ"])}</p>
                </div>
                ` : ''}

                <div class="mt-4">
                    <table style="width: 100%; text-align: center;">
                        <tr>
                            <td style="width: 50%;"><span class="bold"></span></td>
                            <td style="width: 50%;"><span class="bold">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</span></td>
                        </tr>
                        <tr>
                            <td><br><br><br><br><br><br></td>
                            <td>(Ký, đóng dấu và ghi rõ họ tên)<br><img src="https://rndwows.github.io/hcnswows/%E1%BA%A2nh1.png" alt="Chữ ký" width="350"></td>
                        </tr>
                        <tr>
                            <td><p style="text-transform: uppercase;" class="bold"><span></span></p></td>
                            <td><p class="bold">BÀ ĐỖ THỊ KIM THỦY</p></td>
                        </tr>
                        <tr>
                            <td><i></i></td>
                            <td><i>Ngày báo giá: ${formatDisplayDate(baoGia["NGÀY BÁO GIÁ"])}</i></td>
                        </tr>
                    </table>
                </div>
            </div>
        </div>
    </page>
</body>
</html>
      `;

      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      toast.success('Đã mở trang in báo giá');
    } catch (e) {
      console.error('Lỗi in báo giá từ modal:', e);
      toast.error('Không thể tạo trang in báo giá: ' + e.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden print:bg-white print:block print:overflow-visible">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl flex flex-col max-h-[95vh] print:shadow-none print:max-w-full print:rounded-none print:max-h-none">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10 shadow-sm print:hidden">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2 text-indigo-600" />
            Chi tiết báo giá
          </h2>

          <div className="flex gap-2">
            <button
              onClick={() => onEdit && onEdit(baoGia)}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center gap-2 text-sm font-medium shadow-md"
            >
              <Edit className="h-4 w-4" />
              Sửa
            </button>

            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-2 text-sm font-medium shadow-md"
            >
              <Printer className="h-4 w-4" />
              In báo giá
            </button>

            <button
              onClick={onClose}
              className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body - Form Layout Read-Only */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 print:p-8 print:overflow-visible">

          {/* Thông tin báo giá */}
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-300 dark:border-gray-600 print:bg-white print:border-black">
            <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-3 pb-2 border-b border-gray-300 dark:border-gray-600 print:text-black print:border-black">
              THÔNG TIN BÁO GIÁ
            </h3>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
              <div className="lg:col-span-2">
                <ReadOnlyField
                  label="Khách hàng"
                  value={kh ? `${kh["ID_KH"]} - ${kh["TÊN CÔNG TY"]}` : baoGia["ID_KH_REF"]}
                />
              </div>

              <ReadOnlyField label="ID_BG" value={baoGia["ID_BG"]} />
              <ReadOnlyField label="Ngày báo giá" value={formatDisplayDate(baoGia["NGÀY BÁO GIÁ"])} />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
              <ReadOnlyField label="Thời hạn báo giá" value={formatDisplayDate(baoGia["THỜI HẠN BÁO GIÁ"])} />
              <ReadOnlyField label="Số buổi hướng dẫn" value={baoGia["SỐ BUỔI"]} />
              <ReadOnlyField label="PT ƯU ĐÃI (%)" value={parseNumber(baoGia["PT ƯU ĐÃI"])} />
              <ReadOnlyField label="PT VAT (%)" value={parseNumber(baoGia["PT VAT"])} />
            </div>

            <div className="grid grid-cols-1">
              <ReadOnlyField label="Ghi chú" value={baoGia["GHI CHÚ"]} />
            </div>
          </div>

          {/* Chi tiết báo giá */}
          <div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 p-4 rounded-lg print:bg-white print:border-black">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 mb-3 pb-2 border-b border-gray-300 dark:border-gray-600 print:border-black">
              <h3 className="text-sm font-bold text-gray-800 dark:text-white print:text-black">
                CHI TIẾT BÁO GIÁ
              </h3>
            </div>

            <div className="overflow-x-auto overflow-y-visible">
              <table className="min-w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-700 print:bg-gray-200">
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                      HHDV
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                      ĐVT
                    </th>
                    <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                      Giá
                    </th>
                    <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                      SL
                    </th>
                    <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                      ƯĐ %
                    </th>
                    <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                      VAT %
                    </th>
                    <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                      Thành tiền
                    </th>
                    <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                      Sau VAT
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                      Ghi chú
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {(lines || []).map((l, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700 print:hover:bg-transparent">
                      <td className="px-2 py-2 min-w-[300px] border border-gray-300 dark:border-gray-600 print:border-black">
                        <div className="text-sm text-gray-900 dark:text-white print:text-black font-medium">
                          {l["Ten_hang_hoa_Dich_vu"]}
                        </div>
                        {l["Thong_tin_chi_tiet"] && (
                          <div className="text-xs text-gray-600 dark:text-gray-400 print:text-gray-700 mt-0.5">
                            {l["Thong_tin_chi_tiet"]}
                          </div>
                        )}
                      </td>

                      <td className="px-2 py-2 min-w-[80px] text-sm text-gray-800 dark:text-white print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        {l["DVT"]}
                      </td>

                      <td className="px-2 py-2 min-w-[110px] text-right text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        {formatCurrency(l["Gia_ban"])}
                      </td>

                      <td className="px-2 py-2 min-w-[60px] text-center text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        {parseNumber(l["SỐ LƯỢNG"])}
                      </td>

                      <td className="px-2 py-2 min-w-[60px] text-center text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        {parseNumber(l["PT ƯU ĐÃI"])}%
                      </td>

                      <td className="px-2 py-2 min-w-[60px] text-center text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        {parseNumber(l["PT VAT"])}%
                      </td>

                      <td className="px-2 py-2 min-w-[110px] text-right text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        {formatCurrency(l["THÀNH TIỀN"])}
                      </td>

                      <td className="px-2 py-2 min-w-[110px] text-right text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        {formatCurrency(l["TIỀN SAU VAT"])}
                      </td>

                      <td className="px-2 py-2 min-w-[150px] text-sm text-gray-800 dark:text-white print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        {l["GHI CHÚ"] || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Hiển thị thông báo nếu không có dữ liệu */}
              {(!lines || lines.length === 0) && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
                  Không có chi tiết sản phẩm/dịch vụ
                </div>
              )}
            </div>

            {/* Tổng kết */}
            <div className="mt-3 pt-3 border-t border-gray-300 dark:border-gray-600 print:border-black">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-sm">
                <div className="p-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 print:border-black rounded">
                  <div className="text-xs text-gray-600 dark:text-gray-400 print:text-black">TT trước ưu đãi</div>
                  <div className="font-semibold text-gray-900 dark:text-white print:text-black">{formatCurrency(baoGia["TT TRƯỚC ƯU ĐÃI"])}</div>
                </div>
                <div className="p-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 print:border-black rounded">
                  <div className="text-xs text-gray-600 dark:text-gray-400 print:text-black">TT ưu đãi</div>
                  <div className="font-semibold text-gray-900 dark:text-white print:text-black">{formatCurrency(baoGia["TT ƯU ĐÃI"])}</div>
                </div>
                <div className="p-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 print:border-black rounded">
                  <div className="text-xs text-gray-600 dark:text-gray-400 print:text-black">TT sau ưu đãi</div>
                  <div className="font-semibold text-gray-900 dark:text-white print:text-black">{formatCurrency(baoGia["TT SAU ƯU ĐÃI"])}</div>
                </div>
                <div className="p-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 print:border-black rounded">
                  <div className="text-xs text-gray-600 dark:text-gray-400 print:text-black">TT VAT</div>
                  <div className="font-semibold text-gray-900 dark:text-white print:text-black">{formatCurrency(baoGia["TT VAT"])}</div>
                </div>
                <div className="p-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 print:border-black rounded">
                  <div className="text-xs text-gray-600 dark:text-gray-400 print:text-black">CHI PHÍ KHÁC</div>
                  <div className="font-semibold text-gray-900 dark:text-white print:text-black">{formatCurrency(tongChiPhiKhac)}</div>
                </div>
                <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 border border-indigo-300 dark:border-indigo-600 print:border-black rounded">
                  <div className="text-xs text-indigo-700 dark:text-indigo-300 print:text-black font-bold">TỔNG TIỀN</div>
                  <div className="font-bold text-indigo-900 dark:text-indigo-100 print:text-black">{formatCurrency(baoGia["TỔNG TIỀN"])}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Chi phí khác (nếu có) */}
          {chiPhiKhacList && chiPhiKhacList.length > 0 && (
            <div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 p-4 rounded-lg print:bg-white print:border-black">
              <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-3 pb-2 border-b border-gray-300 dark:border-gray-600 print:text-black print:border-black">
                CHI PHÍ KHÁC
              </h3>

              <div className="overflow-x-auto">
                <table className="min-w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-700 print:bg-gray-200">
                      <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        Loại phí
                      </th>
                      <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        ĐVT
                      </th>
                      <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        TT báo giá
                      </th>
                      <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        % Phí
                      </th>
                      <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        Thành tiền
                      </th>
                      <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        VAT %
                      </th>
                      <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        TT sau VAT
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(chiPhiKhacList || []).map((cp, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700 print:hover:bg-transparent">
                        <td className="px-2 py-2 text-sm text-gray-800 dark:text-white print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {cp["LOẠI PHÍ"]}
                        </td>
                        <td className="px-2 py-2 text-sm text-gray-800 dark:text-white print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {cp["DVT"]}
                        </td>
                        <td className="px-2 py-2 text-right text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {formatCurrency(cp["TT BÁO GIÁ"])}
                        </td>
                        <td className="px-2 py-2 text-center text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {parseNumber(cp["PT PHÍ XD BAN ĐẦU"])}%
                        </td>
                        <td className="px-2 py-2 text-right text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {formatCurrency(cp["THÀNH TIỀN"])}
                        </td>
                        <td className="px-2 py-2 text-center text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {parseNumber(cp["PT VAT"])}%
                        </td>
                        <td className="px-2 py-2 text-right text-sm font-semibold text-gray-800 dark:text-gray-100 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {formatCurrency(cp["THÀNH TIỀN SAU VAT"])}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Điều kiện thanh toán */}
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-300 dark:border-gray-600 print:bg-white print:border-black">
            <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-3 pb-2 border-b border-gray-300 dark:border-gray-600 print:text-black print:border-black">
              ĐIỀU KIỆN THANH TOÁN
            </h3>

            {dkttList && dkttList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-700 print:bg-gray-200">
                      <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        LẦN THANH TOÁN
                      </th>
                      <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        PT THANH TOÁN
                      </th>
                      <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        TIỀN THANH TOÁN
                      </th>
                      <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        NỘI DUNG YÊU CẦU
                      </th>
                      <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                        NỘI DUNG THANH TOÁN
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dkttList.map((dk, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700 print:hover:bg-transparent">
                        <td className="px-2 py-2 text-center text-sm text-gray-800 dark:text-white print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {dk["LẦN THANH TOÁN"]}
                        </td>
                        <td className="px-2 py-2 text-center text-sm font-semibold text-gray-800 dark:text-white print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {dk["PT THANH TOÁN"]}%
                        </td>
                        <td className="px-2 py-2 text-right text-sm font-semibold text-gray-800 dark:text-white print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {formatCurrency(dk["TIỀN THANH TOÁN"])}
                        </td>
                        <td className="px-2 py-2 text-sm text-gray-800 dark:text-white print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {dk["NỘI DUNG YÊU CẦU"]}
                        </td>
                        <td className="px-2 py-2 text-sm text-gray-800 dark:text-white print:text-black border border-gray-300 dark:border-gray-600 print:border-black">
                          {dk["NỘI DUNG THANH TOÁN"]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-sm text-gray-500 dark:text-gray-400 print:text-black text-center py-4">
                Chưa có điều kiện thanh toán
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-white dark:bg-gray-800 rounded-b-2xl print:hidden">
          <div className="flex justify-between items-center">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Tổng tiền: <span className="font-bold text-indigo-600 dark:text-indigo-400 text-sm">{formatCurrency(baoGia["TỔNG TIỀN"])}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => onEdit && onEdit(baoGia)}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center gap-2 text-sm font-medium shadow-md"
              >
                <Edit className="h-4 w-4" />
                Sửa
              </button>
              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-2 text-sm font-medium shadow-md"
              >
                <Printer className="h-4 w-4" />
                In
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-200 shadow-sm text-sm font-medium"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===================== MAIN COMPONENT ===================== */
