import React, { useEffect, useMemo, useCallback, useState, useRef } from "react";
import {
  Search,
  Filter,
  X,
  RefreshCw,
  FileText,
  Calendar,
  Building2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Eye,
  Pencil,
  Plus,
  Trash,
  DollarSign,
  Upload,
  Image as ImageIcon,
  Landmark,
  Layers,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Select from "react-select";
import authUtils from "../utils/authUtils";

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

const normalizeText = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/* ===================== MAIN PAGE: LỊCH SỬ THANH TOÁN ===================== */
export default function LichSuThanhToanManagement() {
  const [loading, setLoading] = useState(false);

  // master data
  const [lichSuList, setLichSuList] = useState([]);
  const [filteredList, setFilteredList] = useState([]);
  const [khtnList, setKhtnList] = useState([]);
  const [phuLucList, setPhuLucList] = useState([]);
  const [hopDongList, setHopDongList] = useState([]);
  const [taiKhoanList, setTaiKhoanList] = useState([]);
  const [imageList, setImageList] = useState([]);

  // search/filter UI
  const [search, setSearch] = useState("");
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState({
    idKh: "",
    tuNgay: "",
    denNgay: "",
  });

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const totalPages = Math.max(1, Math.ceil(filteredList.length / itemsPerPage));

  // add/edit modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // view/detail
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  // delete
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  // grouping
  const [groupByContract, setGroupByContract] = useState(false);
  const [collapsedContracts, setCollapsedContracts] = useState({});
  const [collapsedPhuLuc, setCollapsedPhuLuc] = useState({});

  // sorting
  const [sortColumn, setSortColumn] = useState("NGAY_TT");
  const [sortDirection, setSortDirection] = useState("desc");

  // image viewer
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [viewingImages, setViewingImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  /* ---------- API LOADERS ---------- */
  const loadAllLichSu = async () => {
    const res = await authUtils.apiRequest("LICHSU_THANHTOAN", "Find", {});
    return res || [];
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ls, khtn, pl, hd, tk, img] = await Promise.all([
        loadAllLichSu(),
        authUtils.apiRequest("KHTN", "Find", {}),
        authUtils.apiRequest("PHULUC_HOPDONG", "Find", {}),
        authUtils.apiRequest("HOPDONG", "Find", {}),
        authUtils.apiRequest("TAIKHOAN_THANHTOAN", "Find", {}),
        authUtils.apiRequest("IMAGE", "Find", {}),
      ]);

      setLichSuList(ls || []);
      setFilteredList(ls || []);
      setKhtnList(khtn || []);
      setPhuLucList(pl || []);
      setHopDongList(hd || []);
      setTaiKhoanList(tk || []);
      setImageList(img || []);
    } catch (e) {
      console.error(e);
      toast.error("Không thể tải dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  /* ---------- SEARCH + FILTER ---------- */
  const applySearchFilter = (keyword) => {
    let out = [...lichSuList];
    const kw = normalizeText((keyword || "").trim());
    const khtnById = new Map();
    khtnList.forEach((kh) => {
      khtnById.set(kh["ID_KH"], kh);
    });

    if (kw) {
      out = out.filter((row) => {
        const rowMatch = Object.values(row).some((v) => normalizeText(v).includes(kw));
        const kh = khtnById.get(row["ID_KH_REF"]);
        const khName =
          kh?.["T\u00CAN C\u00D4NG TY"] ||
          kh?.["TEN CONG TY"] ||
          kh?.["TEN_KH"] ||
          "";
        const khAbbr =
          kh?.["T\u00CAN VI\u1EBET T\u1EAET"] ||
          kh?.["TEN VIET TAT"] ||
          "";
        const khSearchText = normalizeText(`${row["ID_KH_REF"] || ""} ${khName} ${khAbbr}`);
        return rowMatch || khSearchText.includes(kw);
      });
    }

    if (filters.idKh) out = out.filter((x) => x["ID_KH_REF"] === filters.idKh);

    if (filters.tuNgay)
      out = out.filter((x) => new Date(x["NGÀY THANH TOÁN"]) >= new Date(filters.tuNgay));
    if (filters.denNgay)
      out = out.filter((x) => new Date(x["NGÀY THANH TOÁN"]) <= new Date(filters.denNgay));

    setFilteredList(out);
    setCurrentPage(1);
  };

  useEffect(() => {
    applySearchFilter(search);
    // eslint-disable-next-line
  }, [filters, lichSuList, khtnList]);

  const debouncedSearch = useCallback(
    debounce((v) => applySearchFilter(v), 250),
    [lichSuList, filters, khtnList]
  );

  /* ---------- SORTING ---------- */
  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
    setCurrentPage(1);
  };

  const getSortedList = useCallback(() => {
    if (!sortColumn) return filteredList;

    const sorted = [...filteredList].sort((a, b) => {
      let aVal, bVal;

      switch (sortColumn) {
        case "LOAI_TT":
          aVal = String(a["LOẠI THANH TOÁN"] || "");
          bVal = String(b["LOẠI THANH TOÁN"] || "");
          break;
        case "SO_HD":
          aVal = String(a["SO_HD_REF"] || "");
          bVal = String(b["SO_HD_REF"] || "");
          break;
        case "SO_PLHD":
          aVal = String(a["SỐ PHỤ LỤC_REF"] || "");
          bVal = String(b["SỐ PHỤ LỤC_REF"] || "");
          break;
        case "KHACH_HANG":
          const khA = khtnList.find(x => x["ID_KH"] === a["ID_KH_REF"]);
          const khB = khtnList.find(x => x["ID_KH"] === b["ID_KH_REF"]);
          aVal = khA?.["TÊN CÔNG TY"] || a["ID_KH_REF"] || "";
          bVal = khB?.["TÊN CÔNG TY"] || b["ID_KH_REF"] || "";
          break;
        case "NGAY_TT":
          aVal = new Date(a["NGÀY THANH TOÁN"] || 0).getTime();
          bVal = new Date(b["NGÀY THANH TOÁN"] || 0).getTime();
          break;
        case "SO_TIEN":
          aVal = parseNumber(a["SỐ TIỀN THANH TOÁN"]);
          bVal = parseNumber(b["SỐ TIỀN THANH TOÁN"]);
          break;
        case "TK_NHAN":
          const tkA = taiKhoanList.find(x => x["SO_TK"] === a["TK NHẬN"]);
          const tkB = taiKhoanList.find(x => x["SO_TK"] === b["TK NHẬN"]);
          aVal = tkA?.["TEN_TK"] || a["TK NHẬN"] || "";
          bVal = tkB?.["TEN_TK"] || b["TK NHẬN"] || "";
          break;
        default:
          return 0;
      }

      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDirection === "asc"
          ? aVal.localeCompare(bVal, "vi-VN")
          : bVal.localeCompare(aVal, "vi-VN");
      } else {
        return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
      }
    });

    return sorted;
  }, [filteredList, sortColumn, sortDirection, khtnList, taiKhoanList]);

  /* ---------- PAGINATION ---------- */
  const pageItems = useMemo(() => {
    const sortedList = getSortedList();
    const start = (currentPage - 1) * itemsPerPage;
    return sortedList.slice(start, start + itemsPerPage);
  }, [getSortedList, currentPage, itemsPerPage]);

  /* ---------- STATISTICS ---------- */
  const stats = useMemo(() => {
    const refundAmount = filteredList.reduce((sum, row) => {
      const loai = normalizeText(row["LOẠI THANH TOÁN"]);
      const isRefund = loai.includes("hoan") || loai.includes("refund");
      return sum + (isRefund ? parseNumber(row["SỐ TIỀN THANH TOÁN"]) : 0);
    }, 0);
    const paymentAmount = filteredList.reduce((sum, row) => {
      const loai = normalizeText(row["LOẠI THANH TOÁN"]);
      const isRefund = loai.includes("hoan") || loai.includes("refund");
      return sum + (!isRefund ? parseNumber(row["SỐ TIỀN THANH TOÁN"]) : 0);
    }, 0);
    const totalAmount = paymentAmount - refundAmount;
    const uniqueCustomers = new Set(
      filteredList.map((row) => row["ID_KH_REF"]).filter(Boolean)
    ).size;

    return {
      totalCount: filteredList.length,
      totalAmount,
      paymentAmount,
      refundAmount,
      uniqueCustomers,
    };
  }, [filteredList]);

  /* ---------- VIEW DETAIL ---------- */
  const openView = (row) => {
    setViewItem(row);
    setShowDetailModal(true);
  };

  /* ---------- ADD/EDIT ---------- */
  const openAdd = () => {
    setEditingItem(null);
    setShowAddModal(true);
  };

  const openEdit = (row) => {
    setEditingItem(row);
    setShowAddModal(true);
  };

  /* ---------- DELETE ---------- */
  const openDelete = (row) => {
    setItemToDelete(row);
    setShowDeleteConfirmation(true);
  };

  const deleteLichSu = async () => {
    if (!itemToDelete) return;

    setLoading(true);
    try {
      await authUtils.apiRequest("LICHSU_THANHTOAN", "Delete", {
        Rows: [{ "MÃ LSTT": itemToDelete["MÃ LSTT"] }],
      });

      toast.success("Đã xóa lịch sử thanh toán");
      setShowDeleteConfirmation(false);
      setItemToDelete(null);
      await loadAll();
    } catch (e) {
      console.error(e);
      toast.error("Không thể xóa: " + (e.message || ""));
    } finally {
      setLoading(false);
    }
  };

  /* ---------- derived maps ---------- */
  const khtnById = useMemo(() => {
    const m = new Map();
    khtnList.forEach((x) => m.set(x["ID_KH"], x));
    return m;
  }, [khtnList]);

  const phuLucBySoPhuLuc = useMemo(() => {
    const m = new Map();
    phuLucList.forEach((x) => m.set(x["SỐ PHỤ LỤC"], x));
    return m;
  }, [phuLucList]);

  const hopDongBySoHD = useMemo(() => {
    const m = new Map();
    hopDongList.forEach((x) => m.set(x["SO_HD"], x));
    return m;
  }, [hopDongList]);

  const taiKhoanBySoTK = useMemo(() => {
    const m = new Map();
    taiKhoanList.forEach((x) => m.set(x["SO_TK"], x));
    return m;
  }, [taiKhoanList]);

  const imageById = useMemo(() => {
    const m = new Map();
    imageList.forEach((x) => m.set(x.IDHINHANH, x.HINHANH));
    return m;
  }, [imageList]);

  // Helper function to get images for a payment record
  const getImagesForPayment = (payment) => {
    const imageIdsStr = payment?.["HÌNH ẢNH"];
    if (!imageIdsStr || typeof imageIdsStr !== "string") return [];

    const ids = imageIdsStr.split(",").map((id) => id.trim()).filter(Boolean);
    return ids.map((id) => imageById.get(id)).filter(Boolean);
  };

  // Open image viewer
  const openImageViewer = (payment) => {
    const images = getImagesForPayment(payment);
    if (images.length > 0) {
      setViewingImages(images);
      setCurrentImageIndex(0);
      setShowImageViewer(true);
    }
  };

  /* ---------- GROUPING FUNCTIONS ---------- */
  const getGroupedData = () => {
    const grouped = {};
    const sortedList = getSortedList();

    sortedList.forEach((payment) => {
      const soHD = payment["SO_HD_REF"] || "Chưa có HĐ";
      const soPhuLuc = payment["SỐ PHỤ LỤC_REF"] || "Chưa có PLHD";

      // Initialize contract group if not exists
      if (!grouped[soHD]) {
        grouped[soHD] = {
          hopDongInfo: hopDongBySoHD.get(soHD) || null,
          phuLuc: {},
        };
      }

      // Initialize phu luc group if not exists
      if (!grouped[soHD].phuLuc[soPhuLuc]) {
        grouped[soHD].phuLuc[soPhuLuc] = {
          phuLucInfo: phuLucBySoPhuLuc.get(soPhuLuc) || null,
          payments: [],
        };
      }

      // Add payment to the group
      grouped[soHD].phuLuc[soPhuLuc].payments.push(payment);
    });

    return grouped;
  };

  const toggleContractCollapse = (soHD) => {
    setCollapsedContracts((prev) => ({
      ...prev,
      [soHD]: !prev[soHD],
    }));
  };

  const togglePhuLucCollapse = (key) => {
    setCollapsedPhuLuc((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 max-w-[1600px]">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 shadow-lg rounded-xl px-4 sm:px-5 py-3 sm:py-4 mb-3 sm:mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-2 rounded-xl shadow-lg">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                  Quản lý Lịch sử thanh toán
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Tổng số: <span className="font-semibold text-blue-600">{filteredList.length}</span> giao dịch
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all shadow-sm"
                onClick={loadAll}
                title="Làm mới"
              >
                <RefreshCw className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </button>
              <button
                onClick={openAdd}
                className="px-3 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md flex items-center text-sm font-medium"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                Thêm mới
              </button>
            </div>
          </div>
        </header>

        {/* Statistics Cards */}
        <div className="mb-3 sm:mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          <div className="bg-gradient-to-br from-blue-50 to-white dark:from-blue-900/30 dark:to-gray-800 rounded-xl shadow-md p-3 border border-blue-100 dark:border-blue-800/40">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-blue-600 text-white shadow-sm">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Tổng giao dịch</div>
                <div className="text-lg font-bold text-blue-700 dark:text-blue-300">{stats.totalCount}</div>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-slate-50 to-white dark:from-gray-800 dark:to-gray-800 rounded-xl shadow-md p-3 border border-slate-100 dark:border-gray-700">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-gray-800 text-white shadow-sm">
                <DollarSign className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Tổng tiền</div>
                <div className="text-lg font-bold text-gray-800 dark:text-white">
                  {formatCurrency(stats.totalAmount)}
                </div>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-white dark:from-green-900/20 dark:to-gray-800 rounded-xl shadow-md p-3 border border-green-100 dark:border-green-800/40">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-green-600 text-white shadow-sm">
                <Landmark className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Đã thu</div>
                <div className="text-lg font-bold text-green-700 dark:text-green-400">
                  {formatCurrency(stats.paymentAmount)}
                </div>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-br from-red-50 to-white dark:from-red-900/20 dark:to-gray-800 rounded-xl shadow-md p-3 border border-red-100 dark:border-red-800/40">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-red-600 text-white shadow-sm">
                <RefreshCw className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Hoàn tiền</div>
                <div className="text-lg font-bold text-red-700 dark:text-red-400">
                  {formatCurrency(stats.refundAmount)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search / Filter */}
        <div className="mb-3 sm:mb-4 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                debouncedSearch(e.target.value);
              }}
              placeholder="Tìm kiếm (Mã LSTT, KH, PLHD...)"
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
              className={`px-3 py-2 rounded-lg flex items-center shadow-sm text-sm font-medium ${
                groupByContract
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200"
              }`}
              onClick={() => setGroupByContract(!groupByContract)}
            >
              <Layers className="h-4 w-4 mr-1.5" />
              {groupByContract ? "Bỏ nhóm" : "Nhóm"}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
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
            </div>

            <div className="flex justify-end mt-3">
              <button
                onClick={() => setFilters({ idKh: "", tuNgay: "", denNgay: "" })}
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
              Danh sách Lịch sử thanh toán
            </h2>
          </div>

          {loading ? (
            <div className="animate-pulse space-y-2">
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-t-lg"></div>
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-14 bg-gray-100 dark:bg-gray-800"></div>
              ))}
            </div>
          ) : groupByContract ? (
            // Grouped view by Contract → Phụ lục → Payments
            <div className="space-y-4">
              {Object.entries(getGroupedData()).map(([soHD, contractData]) => (
                <div key={soHD} className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                  {/* Contract Header */}
                  <div
                    className="flex items-center justify-between bg-blue-50 dark:bg-blue-900/20 p-3 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                    onClick={() => toggleContractCollapse(soHD)}
                  >
                    <h3 className="text-sm font-bold text-blue-900 dark:text-blue-100 flex items-center">
                      <span className="px-2.5 py-1 bg-blue-200 dark:bg-blue-800 rounded-lg mr-2">
                        Hợp đồng: {soHD}
                      </span>
                      <span className="text-gray-600 dark:text-gray-400 text-xs">
                        ({Object.keys(contractData.phuLuc).length} phụ lục)
                      </span>
                    </h3>
                    {collapsedContracts[soHD] ? (
                      <ChevronDown className="h-5 w-5 text-gray-500" />
                    ) : (
                      <ChevronUp className="h-5 w-5 text-gray-500" />
                    )}
                  </div>

                  {/* Phụ lục groups */}
                  {!collapsedContracts[soHD] && (
                    <div className="p-2 space-y-2 bg-gray-50 dark:bg-gray-800/50">
                      {Object.entries(contractData.phuLuc).map(([soPhuLuc, phuLucData]) => {
                        const phuLucKey = `${soHD}_${soPhuLuc}`;
                        return (
                          <div key={phuLucKey} className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-800">
                            {/* Phụ lục Header */}
                            <div
                              className="flex items-center justify-between bg-purple-50 dark:bg-purple-900/20 p-2.5 cursor-pointer hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
                              onClick={() => togglePhuLucCollapse(phuLucKey)}
                            >
                              <h4 className="text-xs font-semibold text-purple-900 dark:text-purple-100 flex items-center">
                                <span className="px-2 py-0.5 bg-purple-200 dark:bg-purple-800 rounded mr-2">
                                  PLHD: {soPhuLuc}
                                </span>
                                <span className="text-gray-600 dark:text-gray-400">
                                  ({phuLucData.payments.length} thanh toán)
                                </span>
                              </h4>
                              {collapsedPhuLuc[phuLucKey] ? (
                                <ChevronDown className="h-4 w-4 text-gray-500" />
                              ) : (
                                <ChevronUp className="h-4 w-4 text-gray-500" />
                              )}
                            </div>

                            {/* Payments table */}
                            {!collapsedPhuLuc[phuLucKey] && (
                              <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                  <thead className="bg-gray-100 dark:bg-gray-700">
                                    <tr>
                                      <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Loại TT
                                      </th>
                                      <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Ngày TT
                                      </th>
                                      <th className="px-2 py-1.5 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Số tiền
                                      </th>
                                      <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        TK nhận
                                      </th>
                                      <th className="px-2 py-1.5 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Hình ảnh
                                      </th>
                                      <th className="px-2 py-1.5 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Thao tác
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {phuLucData.payments.map((row) => {
                                      const tk = taiKhoanBySoTK.get(row["TK NHẬN"]);
                                      const images = getImagesForPayment(row);
                                      return (
                                        <tr
                                          key={row["MÃ LSTT"]}
                                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                        >
                                          <td className="px-2 py-2 whitespace-nowrap text-xs">
                                            <span
                                              className={`px-2 py-0.5 rounded-full ${
                                                row["LOẠI THANH TOÁN"] === "Hoàn tiền"
                                                  ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                                                  : "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
                                              }`}
                                            >
                                              {row["LOẠI THANH TOÁN"] || "-"}
                                            </span>
                                          </td>
                                          <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                            <div className="flex items-center">
                                              <Calendar className="h-3 w-3 mr-1 text-gray-400" />
                                              {formatDisplayDate(row["NGÀY THANH TOÁN"])}
                                            </div>
                                          </td>
                                          <td
                                            className={`px-2 py-2 whitespace-nowrap text-xs text-right font-bold ${
                                              row["LOẠI THANH TOÁN"] === "Hoàn tiền"
                                                ? "text-red-700 dark:text-red-400"
                                                : "text-green-700 dark:text-green-400"
                                            }`}
                                          >
                                            {formatCurrency(row["SỐ TIỀN THANH TOÁN"])}
                                          </td>
                                          <td className="px-2 py-2 text-xs text-gray-700 dark:text-gray-200">
                                            <div className="flex items-center">
                                              <Landmark className="h-3 w-3 mr-1 text-blue-500" />
                                              <span className="font-medium">{tk?.["TEN_TK"] || row["TK NHẬN"]}</span>
                                            </div>
                                          </td>
                                          <td className="px-2 py-2 text-center">
                                            {images.length > 0 ? (
                                              <button
                                                onClick={() => openImageViewer(row)}
                                                className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-100 dark:hover:bg-blue-900/50 transition text-xs"
                                                title="Xem hình ảnh"
                                              >
                                                <ImageIcon className="h-3 w-3" />
                                                <span>{images.length}</span>
                                              </button>
                                            ) : (
                                              <span className="text-gray-400 text-xs">-</span>
                                            )}
                                          </td>
                                          <td className="px-2 py-2 whitespace-nowrap text-right">
                                            <div className="flex justify-end gap-1">
                                              <button
                                                onClick={() => openView(row)}
                                                className="p-1 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg"
                                                title="Xem chi tiết"
                                              >
                                                <Eye className="h-3 w-3" />
                                              </button>
                                              <button
                                                onClick={() => openEdit(row)}
                                                className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg"
                                                title="Sua"
                                              >
                                                <Pencil className="h-3 w-3" />
                                              </button>
                                              <button
                                                onClick={() => openDelete(row)}
                                                className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
                                                title="Xóa"
                                              >
                                                <Trash className="h-3 w-3" />
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600">
                  <tr>
                    <th
                      className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("LOAI_TT")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Loại TT</span>
                        {sortColumn === "LOAI_TT" ? (
                          sortDirection === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th
                      className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("SO_HD")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Số HĐ</span>
                        {sortColumn === "SO_HD" ? (
                          sortDirection === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th
                      className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("SO_PLHD")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Số PLHD</span>
                        {sortColumn === "SO_PLHD" ? (
                          sortDirection === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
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
                          sortDirection === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th
                      className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("NGAY_TT")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Ngày TT</span>
                        {sortColumn === "NGAY_TT" ? (
                          sortDirection === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th
                      className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("SO_TIEN")}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Số tiền</span>
                        {sortColumn === "SO_TIEN" ? (
                          sortDirection === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th
                      className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("TK_NHAN")}
                    >
                      <div className="flex items-center gap-1">
                        <span>TK nhận</span>
                        {sortColumn === "TK_NHAN" ? (
                          sortDirection === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </div>
                    </th>
                    <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Hình ảnh
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Thao tác
                    </th>
                  </tr>
                </thead>

                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {pageItems.length ? (
                    pageItems.map((row) => {
                      const kh = khtnById.get(row["ID_KH_REF"]);
                      const tk = taiKhoanBySoTK.get(row["TK NHẬN"]);
                      const images = getImagesForPayment(row);

                      return (
                        <tr
                          key={row["MÃ LSTT"]}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                        >
                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-700 dark:text-gray-200">
                            <span
                              className={`px-2 py-1 rounded-full ${row["LOẠI THANH TOÁN"] === "Hoàn tiền"
                                  ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                                  : "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
                                }`}
                            >
                              {row["LOẠI THANH TOÁN"] || "-"}
                            </span>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs font-medium text-blue-700 dark:text-blue-400">
                            {row["SO_HD_REF"] || "-"}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs font-medium text-purple-700 dark:text-purple-400">
                            {row["SỐ PHỤ LỤC_REF"] || "-"}
                          </td>

                          <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-300">
                            <div className="flex items-center">
                              <Building2 className="h-3.5 w-3.5 mr-1.5 text-purple-500" />
                              <span className="font-medium">
                                {row["ID_KH_REF"]}
                                {kh?.["TÊN CÔNG TY"] ? ` - ${kh["TÊN CÔNG TY"]}` : ""}
                              </span>
                            </div>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                            <div className="flex items-center">
                              <Calendar className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                              {formatDisplayDate(row["NGÀY THANH TOÁN"])}
                            </div>
                          </td>

                          <td
                            className={`px-3 py-2.5 whitespace-nowrap text-xs text-right font-bold ${row["LOẠI THANH TOÁN"] === "Hoàn tiền"
                                ? "text-red-700 dark:text-red-400"
                                : "text-green-700 dark:text-green-400"
                              }`}
                          >
                            {formatCurrency(row["SỐ TIỀN THANH TOÁN"])}
                          </td>

                          <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-200">
                            <div className="flex items-center">
                              <Landmark className="h-3.5 w-3.5 mr-1.5 text-blue-500" />
                              <span className="font-medium">{tk?.["TEN_TK"] || row["TK NHẬN"]}</span>
                            </div>
                          </td>

                          <td className="px-3 py-2.5 text-center">
                            {images.length > 0 ? (
                              <button
                                onClick={() => openImageViewer(row)}
                                className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition text-xs"
                                title="Xem hình ảnh"
                              >
                                <ImageIcon className="h-3.5 w-3.5" />
                                <span>{images.length}</span>
                              </button>
                            ) : (
                              <span className="text-gray-400 text-xs">-</span>
                            )}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-right">
                            <div className="flex justify-end gap-1.5">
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
                                title="Sua"
                              >
                                <Pencil className="h-3.5 w-3.5" />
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
                      <td
                        colSpan={9}
                        className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400"
                      >
                        Không có lịch sử thanh toán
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

      {/* Add/Edit Modal */}
      {showAddModal && (
        <AddEditModal
          item={editingItem}
          khtnList={khtnList}
          phuLucList={phuLucList}
          hopDongList={hopDongList}
          taiKhoanList={taiKhoanList}
          onClose={() => {
            setShowAddModal(false);
            setEditingItem(null);
          }}
          onSave={async () => {
            await loadAll();
            setShowAddModal(false);
            setEditingItem(null);
          }}
        />
      )}

      {/* Detail Modal */}
      {showDetailModal && viewItem && (
        <DetailModal
          item={viewItem}
          khtnList={khtnList}
          phuLucList={phuLucList}
          hopDongList={hopDongList}
          taiKhoanList={taiKhoanList}
          onClose={() => {
            setShowDetailModal(false);
            setViewItem(null);
          }}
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
              Xóa lịch sử thanh toán <strong>{itemToDelete?.["MÃ LSTT"]}</strong>?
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
                onClick={deleteLichSu}
                className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 shadow-md text-sm font-medium"
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Viewer Modal */}
      {showImageViewer && viewingImages.length > 0 && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="relative w-full max-w-4xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-white">
                Hình ảnh ({currentImageIndex + 1}/{viewingImages.length})
              </h2>
              <button
                onClick={() => {
                  setShowImageViewer(false);
                  setViewingImages([]);
                  setCurrentImageIndex(0);
                }}
                className="text-white hover:bg-white/20 p-2 rounded-lg transition"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="relative bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-2xl">
              <img
                src={viewingImages[currentImageIndex]}
                alt={`Ảnh ${currentImageIndex + 1}`}
                className="w-full h-auto max-h-[70vh] object-contain"
              />

              {viewingImages.length > 1 && (
                <>
                  <button
                    onClick={() => setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : viewingImages.length - 1))}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    onClick={() => setCurrentImageIndex((prev) => (prev < viewingImages.length - 1 ? prev + 1 : 0))}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            {viewingImages.length > 1 && (
              <div className="flex justify-center gap-2 mt-4 flex-wrap">
                {viewingImages.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition ${
                      currentImageIndex === index
                        ? "border-blue-500 ring-2 ring-blue-300"
                        : "border-white/30 hover:border-white/60"
                    }`}
                  >
                    <img src={img} alt={`Thumbnail ${index + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================== ADD/EDIT MODAL ===================== */
function AddEditModal({ item, khtnList, phuLucList, hopDongList, taiKhoanList, onClose, onSave }) {
  const [loading, setLoading] = useState(false);
  const imageInputRef = useRef(null);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [formData, setFormData] = useState({
    ID_KH_REF: item?.["ID_KH_REF"] || "",
    "SỐ PHỤ LỤC_REF": item?.["SỐ PHỤ LỤC_REF"] || "",
    SO_HD_REF: item?.["SO_HD_REF"] || "",
    "NGÀY THANH TOÁN": item?.["NGÀY THANH TOÁN"]
      ? formatDate(item["NGÀY THANH TOÁN"])
      : formatDate(new Date()),
    "LOẠI THANH TOÁN": item?.["LOẠI THANH TOÁN"] || "Thanh toán",
    "SỐ TIỀN THANH TOÁN": item?.["SỐ TIỀN THANH TOÁN"] || "",
    "TK NHẬN": item?.["TK NHẬN"] || "",
    "GHI CHÚ": item?.["GHI CHÚ"] || "",
  });

  // State cho nhiều ảnh - lưu IDs và URLs riêng biệt
  const [uploadedImageIds, setUploadedImageIds] = useState([]);
  const [reportImages, setReportImages] = useState([]);

  // Fetch ảnh từ bảng IMAGE khi edit
  useEffect(() => {
    const fetchImages = async () => {
      if (!item?.["HÌNH ẢNH"]) return;

      try {
        const imageIdsStr = item["HÌNH ẢNH"];
        if (!imageIdsStr || typeof imageIdsStr !== "string") return;

        const ids = imageIdsStr.split(",").map((id) => id.trim()).filter(Boolean);
        if (ids.length === 0) return;

        const response = await authUtils.apiRequest("IMAGE", "Find", {});
        const allImages = Array.isArray(response) ? response : [];
        const filteredImages = allImages.filter((img) => ids.includes(img.IDHINHANH));

        setUploadedImageIds(ids);
        setReportImages(filteredImages.map((img) => img.HINHANH).filter(Boolean));
      } catch (error) {
        console.error("Error fetching images:", error);
      }
    };

    fetchImages();
  }, [item]);

  // Options cho react-select
  const khachHangOptions = useMemo(() => {
    return khtnList.map((kh) => ({
      value: kh["ID_KH"],
      label: `${kh["ID_KH"]} - ${kh["TÊN CÔNG TY"]}`,
    }));
  }, [khtnList]);

  const filteredPhuLuc = useMemo(() => {
    if (!formData.ID_KH_REF) return [];
    return phuLucList.filter((pl) => pl["ID_KH_REF"] === formData.ID_KH_REF);
  }, [formData.ID_KH_REF, phuLucList]);

  const phuLucOptions = useMemo(() => {
    return filteredPhuLuc.map((pl) => ({
      value: pl["SỐ PHỤ LỤC"],
      label: `${pl["SỐ PHỤ LỤC"]} - ${formatCurrency(pl["TỔNG TIỀN"])}`,
    }));
  }, [filteredPhuLuc]);

  const taiKhoanOptions = useMemo(() => {
    return taiKhoanList.map((tk) => ({
      value: tk["SO_TK"],
      label: `${tk["SO_TK"]} - ${tk["TEN_TK"]} (${tk["TEN_NGAN_HANG"]})`,
    }));
  }, [taiKhoanList]);

  const selectStyles = {
    control: (base) => ({
      ...base,
      minHeight: "38px",
      borderColor: "rgb(209 213 219)",
      "&:hover": {
        borderColor: "rgb(209 213 219)",
      },
    }),
    menu: (base) => ({
      ...base,
      zIndex: 9999,
    }),
  };

  // Tự động điền số HĐ khi chọn PLHD
  useEffect(() => {
    if (formData["SỐ PHỤ LỤC_REF"]) {
      const pl = phuLucList.find((x) => x["SỐ PHỤ LỤC"] === formData["SỐ PHỤ LỤC_REF"]);
      if (pl) {
        setFormData((prev) => ({
          ...prev,
          SO_HD_REF: pl["SO_HD_REF"] || "",
        }));
      }
    }
  }, [formData["SỐ PHỤ LỤC_REF"], phuLucList]);

  // Upload nhiều ảnh và lưu vào bảng IMAGE
  const handleMultipleImageUpload = async (files) => {
    if (!files || files.length === 0) return;

    setUploadingImages(true);
    const toastId = toast.loading(`Đang tải ${files.length} ảnh lên...`);

    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        // Validate
        if (!authUtils.validateImage || typeof authUtils.validateImage !== "function") {
          throw new Error("Chức năng validate ảnh chưa được cấu hình");
        }

        const validation = authUtils.validateImage(file);
        if (!validation.isValid) {
          throw new Error(validation.errors.join(", "));
        }

        // Upload
        return authUtils.uploadImage(file);
      });

      const results = await Promise.all(uploadPromises);

      // Tạo records trong bảng IMAGE
      const imageRows = results.map((result, index) => ({
        IDHINHANH: `IMG${Date.now()}_${index}`,
        HINHANH: result.url,
      }));

      await authUtils.apiRequest("IMAGE", "Add", {
        Rows: imageRows,
      });

      const imageIds = imageRows.map((img) => img.IDHINHANH);
      setUploadedImageIds((prev) => [...prev, ...imageIds]);
      setReportImages((prev) => [...prev, ...results.map((r) => r.url)]);

      toast.update(toastId, {
        render: `Đã tải ${results.length} ảnh thành công`,
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });
    } catch (error) {
      console.error("Error uploading images:", error);
      toast.update(toastId, {
        render: "Lỗi khi tải ảnh: " + error.message,
        type: "error",
        isLoading: false,
        autoClose: 3000,
      });
    } finally {
      setUploadingImages(false);
    }
  };

  const handleImageChange = (event) => {
    if (event.target.files && event.target.files.length > 0) {
      handleMultipleImageUpload(event.target.files);
    }
  };

  const removeImage = (index) => {
    setReportImages((prev) => prev.filter((_, i) => i !== index));
    setUploadedImageIds((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    // Validate
    if (
      !formData.ID_KH_REF ||
      !formData["NGÀY THANH TOÁN"] ||
      !formData["SỐ TIỀN THANH TOÁN"] ||
      !formData["TK NHẬN"]
    ) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        "MÃ LSTT": item?.["MÃ LSTT"] || `LSTT-${Date.now()}`,
        ID_KH_REF: formData.ID_KH_REF,
        "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC_REF"] || "",
        SO_HD_REF: formData.SO_HD_REF || "",
        "NGÀY THANH TOÁN": formData["NGÀY THANH TOÁN"],
        "LOẠI THANH TOÁN": formData["LOẠI THANH TOÁN"],
        "SỐ TIỀN THANH TOÁN": parseNumber(formData["SỐ TIỀN THANH TOÁN"]),
        "TK NHẬN": formData["TK NHẬN"],
        "HÌNH ẢNH": uploadedImageIds.length > 0 ? uploadedImageIds.join(",") : "",
        "GHI CHÚ": formData["GHI CHÚ"],
      };

      if (item) {
        await authUtils.apiRequest("LICHSU_THANHTOAN", "Edit", {
          Rows: [payload],
        });
        toast.success("Đã cập nhật lịch sử thanh toán");
      } else {
        await authUtils.apiRequest("LICHSU_THANHTOAN", "Add", {
          Rows: [payload],
        });
        toast.success("Đã thêm lịch sử thanh toán");
      }

      onSave();
    } catch (e) {
      console.error(e);
      toast.error("Không thể lưu: " + (e.message || ""));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[95vh]">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <DollarSign className="h-5 w-5 mr-2 text-blue-600" />
            {item ? "Sửa" : "Thêm"} lịch sử thanh toán
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Ngày thanh toán */}
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Ngày thanh toán <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData["NGÀY THANH TOÁN"]}
                onChange={(e) => setFormData({ ...formData, "NGÀY THANH TOÁN": e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
              />
            </div>

            {/* Loại thanh toán */}
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Loại thanh toán <span className="text-red-500">*</span>
              </label>
              <select
                value={formData["LOẠI THANH TOÁN"]}
                onChange={(e) => setFormData({ ...formData, "LOẠI THANH TOÁN": e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
              >
                <option value="Thanh toán">Thanh toán</option>
                <option value="Hoàn tiền">Hoàn tiền</option>
              </select>
            </div>
          </div>

          {/* Chọn khách hàng */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Khách hàng <span className="text-red-500">*</span>
            </label>
            <Select
              value={khachHangOptions.find((opt) => opt.value === formData.ID_KH_REF) || null}
              onChange={(selected) =>
                setFormData({
                  ...formData,
                  ID_KH_REF: selected?.value || "",
                  "SỐ PHỤ LỤC_REF": "",
                  SO_HD_REF: "",
                })
              }
              options={khachHangOptions}
              styles={selectStyles}
              placeholder="-- Tìm và chọn khách hàng --"
              isClearable
              isDisabled={!!item}
              noOptionsMessage={() => "Không tìm thấy khách hàng"}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Chọn số PLHD */}
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Số phụ lục hợp đồng
              </label>
              <Select
                value={phuLucOptions.find((opt) => opt.value === formData["SỐ PHỤ LỤC_REF"]) || null}
                onChange={(selected) =>
                  setFormData({ ...formData, "SỐ PHỤ LỤC_REF": selected?.value || "" })
                }
                options={phuLucOptions}
                styles={selectStyles}
                placeholder="-- Tìm và chọn phụ lục --"
                isClearable
                isDisabled={!formData.ID_KH_REF}
                noOptionsMessage={() =>
                  formData.ID_KH_REF ? "Không tìm thấy phụ lục" : "Vui lòng chọn khách hàng trước"
                }
              />
            </div>

            {/* Số HĐ (tự động) */}
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Số hợp đồng
              </label>
              <input
                type="text"
                value={formData.SO_HD_REF}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-600 text-gray-800 dark:text-white text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Số tiền thanh toán */}
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Số tiền thanh toán <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData["SỐ TIỀN THANH TOÁN"]}
                onChange={(e) => setFormData({ ...formData, "SỐ TIỀN THANH TOÁN": e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                placeholder="Nhập số tiền"
              />
            </div>

            {/* Tài khoản nhận */}
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Tài khoản nhận <span className="text-red-500">*</span>
              </label>
              <Select
                value={taiKhoanOptions.find((opt) => opt.value === formData["TK NHẬN"]) || null}
                onChange={(selected) => setFormData({ ...formData, "TK NHẬN": selected?.value || "" })}
                options={taiKhoanOptions}
                styles={selectStyles}
                placeholder="-- Chọn tài khoản --"
                isClearable
                noOptionsMessage={() => "Không tìm thấy tài khoản"}
              />
            </div>
          </div>

          {/* Ghi chú */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Ghi chú
            </label>
            <textarea
              value={formData["GHI CHÚ"]}
              onChange={(e) => setFormData({ ...formData, "GHI CHÚ": e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
              placeholder="Nhập ghi chú..."
            />
          </div>

          {/* Upload nhiều ảnh */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Hình ảnh ({reportImages.length})
            </label>
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
                className="hidden"
              />
              <div className="flex flex-col items-center">
                <ImageIcon className="h-10 w-10 text-gray-400 dark:text-gray-500 mb-2" />
                <p className="text-xs text-gray-600 dark:text-gray-300 mb-2">Chọn nhiều ảnh cùng lúc</p>
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={uploadingImages}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-xs flex items-center disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5 mr-1.5" />
                  {uploadingImages ? "Đang tải..." : "Chọn ảnh"}
                </button>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  JPG, PNG, GIF tối đa 5MB/ảnh
                </p>
              </div>

              {/* Preview nhiều ảnh */}
              {reportImages.length > 0 && (
                <div className="grid grid-cols-3 md:grid-cols-4 gap-2 mt-4">
                  {reportImages.map((img, index) => (
                    <div key={index} className="relative border rounded-lg overflow-hidden">
                      <img src={img} alt={`Preview ${index + 1}`} className="w-full h-24 object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 transition"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
            >
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={loading || uploadingImages}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md text-sm font-medium disabled:opacity-50"
            >
              {loading ? "Đang lưu..." : "Lưu"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===================== DETAIL MODAL ===================== */
function DetailModal({ item, khtnList, phuLucList, hopDongList, taiKhoanList, onClose }) {
  const kh = useMemo(() => khtnList.find((x) => x["ID_KH"] === item["ID_KH_REF"]), [khtnList, item]);
  const pl = useMemo(
    () => phuLucList.find((x) => x["SỐ PHỤ LỤC"] === item["SỐ PHỤ LỤC_REF"]),
    [phuLucList, item]
  );
  const hd = useMemo(
    () => hopDongList.find((x) => x["SO_HD"] === item["SO_HD_REF"]),
    [hopDongList, item]
  );
  const tk = useMemo(
    () => taiKhoanList.find((x) => x["SO_TK"] === item["TK NHẬN"]),
    [taiKhoanList, item]
  );

  // Fetch images từ bảng IMAGE
  const [images, setImages] = useState([]);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const imageIdsStr = item?.["HÌNH ẢNH"];
        if (!imageIdsStr || typeof imageIdsStr !== "string") {
          setImages([]);
          return;
        }

        const ids = imageIdsStr.split(",").map((id) => id.trim()).filter(Boolean);
        if (ids.length === 0) {
          setImages([]);
          return;
        }

        const response = await authUtils.apiRequest("IMAGE", "Find", {});
        const allImages = Array.isArray(response) ? response : [];
        const filteredImages = allImages.filter((img) => ids.includes(img.IDHINHANH));

        setImages(filteredImages.map((img) => img.HINHANH).filter(Boolean));
      } catch (error) {
        console.error("Error fetching images:", error);
        setImages([]);
      }
    };

    fetchImages();
  }, [item]);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[95vh]">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2 text-blue-600" />
            Chi tiết thanh toán {item["MÃ LSTT"]}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Thông tin thanh toán */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-xl p-4 border border-blue-200 dark:border-blue-700">
              <div className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-3">
                Thông tin thanh toán
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Mã LSTT:</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {item["MÃ LSTT"]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Ngày TT:</span>
                  <span className="font-semibold">{formatDisplayDate(item["NGÀY THANH TOÁN"])}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Loại TT:</span>
                  <span className="font-semibold">{item["LOẠI THANH TOÁN"] || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Số tiền:</span>
                  <span className="font-bold text-green-700 dark:text-green-400">
                    {formatCurrency(item["SỐ TIỀN THANH TOÁN"])}
                  </span>
                </div>
              </div>
            </div>

            {/* Thông tin khách hàng */}
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-800/30 rounded-xl p-4 border border-purple-200 dark:border-purple-700">
              <div className="text-sm font-bold text-purple-900 dark:text-purple-100 mb-3">
                Thông tin khách hàng
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Mã KH:</span>
                  <span className="font-semibold">{item["ID_KH_REF"]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Tên:</span>
                  <span className="font-semibold text-right">{kh?.["TÊN CÔNG TY"] || "-"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Thông tin tài khoản */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className="text-base font-semibold text-gray-800 dark:text-white mb-3">
              Thông tin tài khoản nhận
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Số TK:</span>
                <span className="ml-2 font-semibold text-blue-600 dark:text-blue-400">
                  {item["TK NHẬN"]}
                </span>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Tên TK:</span>
                <span className="ml-2 font-semibold">{tk?.["TEN_TK"] || "-"}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Ngân hàng:</span>
                <span className="ml-2 font-semibold">{tk?.["TEN_NGAN_HANG"] || "-"}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Loại TK:</span>
                <span className="ml-2 font-semibold">{tk?.["LOAI_TK"] || "-"}</span>
              </div>
            </div>
          </div>

          {/* Thông tin HĐ & PLHD */}
          {(item["SO_HD_REF"] || item["SỐ PHỤ LỤC_REF"]) && (
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
              <div className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                Thông tin hợp đồng
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                {item["SỐ PHỤ LỤC_REF"] && (
                  <>
                    <div>
                      <span className="font-medium text-gray-600 dark:text-gray-400">Số PLHD:</span>
                      <span className="ml-2 font-semibold text-blue-600 dark:text-blue-400">
                        {item["SỐ PHỤ LỤC_REF"]}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600 dark:text-gray-400">Ngày PLHD:</span>
                      <span className="ml-2 font-semibold">
                        {formatDisplayDate(pl?.["NGÀY PHỤ LỤC"])}
                      </span>
                    </div>
                  </>
                )}
                {item["SO_HD_REF"] && (
                  <>
                    <div>
                      <span className="font-medium text-gray-600 dark:text-gray-400">Số HĐ:</span>
                      <span className="ml-2 font-semibold text-purple-600 dark:text-purple-400">
                        {item["SO_HD_REF"]}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600 dark:text-gray-400">Ngày HĐ:</span>
                      <span className="ml-2 font-semibold">
                        {formatDisplayDate(hd?.["NGÀY HỢP ĐỒNG"])}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Ghi chú */}
          {item["GHI CHÚ"] && (
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
              <div className="text-base font-semibold text-gray-800 dark:text-white mb-3">Ghi chú</div>
              <p className="text-sm text-gray-700 dark:text-gray-200">{item["GHI CHÚ"]}</p>
            </div>
          )}

          {/* Hình ảnh */}
          {images.length > 0 && (
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
              <div className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                Hình ảnh ({images.length})
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {images.map((img, index) => (
                  <a
                    key={index}
                    href={img}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block border rounded-lg overflow-hidden hover:shadow-lg transition"
                  >
                    <img src={img} alt={`Ảnh ${index + 1}`} className="w-full h-32 object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex justify-end">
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
