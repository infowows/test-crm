import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Plus, Edit, Trash, Search, Filter, X, Upload, ChevronDown,
  ChevronLeft, ChevronRight, RefreshCw, Eye, Calendar, Download,
  Grid3x3, ChevronUp, AlertCircle, FileText,
  ArrowUpDown, ArrowUp, ArrowDown
} from "lucide-react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import * as XLSX from "xlsx";
import authUtils from "../utils/authUtils";

import PlanCareModal from "./PlanCareModal";
import CSKHDetailModal from "./CSKHDetailModal";
import UpdateResultCSKHModal from "./UpdateResultCSKHModal";

const KeHoachCSKHManagement = () => {
  // ===== LIST =====
  const [plansList, setPlansList] = useState([]);
  const [filteredList, setFilteredList] = useState([]);

  // lookups
  const [khtnList, setKhtnList] = useState([]);
  const [nguoiLienHeList, setNguoiLienHeList] = useState([]);
  const [phanLoaiKHList, setPhanLoaiKHList] = useState([]);
  const [loaiChamSocList, setLoaiChamSocList] = useState([]);
  const [dmhhList, setDmhhList] = useState([]);

  // ===== UI =====
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // filters
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState({
    trangThai: "",
    nguoiChamSoc: "",
    tuNgay: "",
    denNgay: "",
    loaiChamSoc: "",
    phanLoaiKH: "",
    hinhThuc: ""
  });

  // statistics filter
  const [activeStatFilter, setActiveStatFilter] = useState(null);

  // sorting
  const [sortColumn, setSortColumn] = useState("NGAY_DU_KIEN");
  const [sortDirection, setSortDirection] = useState("desc");

  // group
  const [groupByStatus, setGroupByStatus] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState({});

  // statistics
  const [statistics, setStatistics] = useState({
    total: 0,
    choBaoCao: 0,
    daBaoCao: 0,
    quaHan: 0
  });

  // modals
  const [showPlanCareModal, setShowPlanCareModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [showUpdateResultModal, setShowUpdateResultModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  // delete
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  // excel
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [excelData, setExcelData] = useState(null);
  const fileInputRef = useRef(null);

  // ===== HELPERS =====
  const formatDate = (date) => {
    if (!date) return "";
    if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}/.test(date)) return date;
    const d = new Date(date);
    if (isNaN(d)) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const formatDateTimeLocal = (value) => {
    if (!value) return "";
    if (typeof value === "string" && value.includes("T")) return value.slice(0, 16);
    const d = new Date(value);
    if (isNaN(d)) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${day}T${hh}:${mm}`;
  };

  const formatDisplayDateTime = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (isNaN(d)) return String(value);

    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");

    return `${day}/${month}/${year} ${hours}:${minutes}`;
  };

  const isOverdue = (plan) => {
    const end = plan["DỰ KIẾN HOÀN THÀNH"];
    const status = plan["TRẠNG THÁI KH"] || "";
    if (!end) return false;
    if (["Hoàn thành", "Đã báo cáo"].includes(status)) return false;
    return new Date(end) < new Date();
  };

  // Hàm xác định màu dựa trên tình trạng ngày chăm sóc
  // - Chưa tới ngày: màu đen (mặc định)
  // - Tới ngày chăm sóc (hôm nay): màu xanh
  // - Quá hạn: màu đỏ
  const getCareStatusColor = (plan) => {
    const startDate = plan["NGÀY DỰ KIẾN"];
    const status = plan["TRẠNG THÁI KH"] || "";

    // Nếu đã hoàn thành hoặc đã báo cáo -> Màu xanh lá
    if (["Hoàn thành", "Đã báo cáo"].includes(status)) {
      return {
        textClass: "text-green-600 dark:text-green-400",
        bgClass: "bg-green-50 dark:bg-green-900/20"
      };
    }

    if (!startDate) return { textClass: "", bgClass: "" };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const start = new Date(startDate);
    const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());

    // Quá hạn (Ngày dự kiến nhỏ hơn hôm nay)
    if (startDay < today) {
      return {
        textClass: "text-red-600 dark:text-red-400",
        bgClass: "bg-red-50 dark:bg-red-900/20"
      };
    }

    // Tới ngày CS (Ngày dự kiến là hôm nay)
    if (startDay.getTime() === today.getTime()) {
      return {
        textClass: "text-blue-600 dark:text-blue-400",
        bgClass: "bg-blue-50 dark:bg-blue-900/20"
      };
    }

    // Chưa tới ngày - màu đen (mặc định)
    return { textClass: "", bgClass: "" };
  };

  const getStatusBadgeColor = (status) => {
    const s = status || "Chờ báo cáo";
    if (["Hoàn thành", "Đã báo cáo"].includes(s)) {
      return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200";
    }
    if (s === "Chờ báo cáo") {
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200";
    }
    if (s === "Hủy") {
      return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-200";
    }
    return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200";
  };

  // ✅ SỬA: Lấy tên công ty từ cột "TÊN CÔNG TY"
  const getCompanyName = (idKH) => {
    if (!idKH) return "";
    const kh = khtnList.find(x => x["ID_KH"] === idKH);
    return kh?.["TÊN CÔNG TY"] || idKH;
  };

  const getContactName = (idLH) => {
    if (!idLH) return "";
    const nlh = nguoiLienHeList.find(x => x["ID_LH"] === idLH);
    return nlh?.["TENNGUOI_LIENHE"] || idLH;
  };

  const debounce = (func, wait) => {
    let timeout;
    return function executed(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  };

  // ===== LOAD DATA =====
  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [
        plans,
        khtn,
        nlh,
        plkh,
        lcs,
        dmhh
      ] = await Promise.all([
        authUtils.apiRequest("KEHOACH_CSKH", "Find", {
          Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh", Selector: "Filter(KEHOACH_CSKH, true)" }
        }),
        authUtils.apiRequest("KHTN", "Find", {
          Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh", Selector: "Filter(KHTN, true)" }
        }),
        authUtils.apiRequest("NGUOI_LIENHE", "Find", {
          Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh", Selector: "Filter(NGUOI_LIENHE, true)" }
        }),
        authUtils.apiRequest("PHANLOAI_KH", "Find", {}),
        authUtils.apiRequest("LOAI_CHAM_SOC", "Find", {}),
        authUtils.apiRequest("DMHH", "Find", {})
      ]);

      const planArr = Array.isArray(plans) ? plans : [];
      setPlansList(planArr);
      setFilteredList(planArr);

      const khtnArr = Array.isArray(khtn) ? khtn : [];
      setKhtnList(khtnArr);

      setNguoiLienHeList(Array.isArray(nlh) ? nlh : []);
      setPhanLoaiKHList(Array.isArray(plkh) ? plkh : []);
      setLoaiChamSocList(Array.isArray(lcs) ? lcs : []);
      setDmhhList(Array.isArray(dmhh) ? dmhh : []);

      // Debug log
      console.log("Loaded KHTN:", khtnArr.length, "records");
      console.log("Sample KHTN:", khtnArr[0]);
    } catch (e) {
      console.error(e);
      toast.error("Không thể tải dữ liệu kế hoạch CSKH");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadInitialData(); }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filteredList, itemsPerPage, sortColumn, sortDirection]);

  useEffect(() => {
    const total = filteredList.length;
    const choBaoCao = filteredList.filter(p => (p["TRẠNG THÁI KH"] || "Chờ báo cáo") === "Chờ báo cáo").length;
    const daBaoCao = filteredList.filter(p => ["Đã báo cáo", "Hoàn thành"].includes(p["TRẠNG THÁI KH"] || "")).length;
    const quaHan = filteredList.filter(p => isOverdue(p)).length;

    setStatistics({ total, choBaoCao, daBaoCao, quaHan });
  }, [filteredList]);

  // ===== SEARCH + FILTER =====
  const searchPlans = (keyword) => {
    let data = plansList;

    if (keyword?.trim()) {
      const term = keyword.toLowerCase();
      data = data.filter(p => {
        // Tìm kiếm cả trong tên công ty
        const companyName = getCompanyName(p["ID_KH_REF"]).toLowerCase();
        const otherValues = Object.values(p).some(v => String(v ?? "").toLowerCase().includes(term));
        return companyName.includes(term) || otherValues;
      });
    }

    if (filters.trangThai) data = data.filter(p => (p["TRẠNG THÁI KH"] || "Chờ báo cáo") === filters.trangThai);
    if (filters.nguoiChamSoc.trim()) {
      const t = filters.nguoiChamSoc.toLowerCase();
      data = data.filter(p => (p["NGƯỜI CHĂM SÓC"] || "").toLowerCase().includes(t));
    }
    if (filters.loaiChamSoc) data = data.filter(p => (p["LOẠI CHĂM SÓC"] || "") === filters.loaiChamSoc);
    if (filters.phanLoaiKH) data = data.filter(p => (p["PHÂN LOẠI KH"] || "") === filters.phanLoaiKH);
    if (filters.hinhThuc) data = data.filter(p => (p["HÌNH THỨC"] || "") === filters.hinhThuc);

    if (filters.tuNgay) data = data.filter(p => new Date(p["NGÀY DỰ KIẾN"]) >= new Date(filters.tuNgay));
    if (filters.denNgay) data = data.filter(p => new Date(p["NGÀY DỰ KIẾN"]) <= new Date(filters.denNgay));

    // Apply statistics filter
    if (activeStatFilter === "choBaoCao") {
      data = data.filter(p => (p["TRẠNG THÁI KH"] || "Chờ báo cáo") === "Chờ báo cáo");
    } else if (activeStatFilter === "daBaoCao") {
      data = data.filter(p => ["Đã báo cáo", "Hoàn thành"].includes(p["TRẠNG THÁI KH"] || ""));
    } else if (activeStatFilter === "quaHan") {
      data = data.filter(p => isOverdue(p));
    }

    setFilteredList(data);
  };

  const debouncedSearch = useCallback(
    debounce((value) => searchPlans(value), 300),
    [plansList, filters, activeStatFilter, khtnList]
  );

  useEffect(() => { searchPlans(search); }, [filters, activeStatFilter, khtnList]);

  const clearFilters = () => {
    setFilters({
      trangThai: "",
      nguoiChamSoc: "",
      tuNgay: "",
      denNgay: "",
      loaiChamSoc: "",
      phanLoaiKH: "",
      hinhThuc: ""
    });
    setActiveStatFilter(null);
  };

  // ===== STATISTICS FILTER =====
  const handleStatClick = (statType) => {
    if (activeStatFilter === statType) {
      setActiveStatFilter(null);
    } else {
      setActiveStatFilter(statType);
    }
  };

  // ===== GROUP VIEW =====
  // ✅ SỬA: Nhóm theo LOẠI CHĂM SÓC thay vì TRẠNG THÁI
  const getGroupedData = () => {
    const sortedList = getSortedList();
    const grouped = {};
    sortedList.forEach(p => {
      const key = p["LOẠI CHĂM SÓC"] || "Chưa phân loại";
      grouped[key] = grouped[key] || [];
      grouped[key].push(p);
    });
    return grouped;
  };

  const toggleGroupCollapse = (groupName) => {
    setCollapsedGroups(prev => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  useEffect(() => {
    if (groupByStatus) {
      const grouped = getGroupedData();
      const nextCollapsed = {};
      Object.keys(grouped).forEach(k => {
        nextCollapsed[k] = true;
      });
      setCollapsedGroups(nextCollapsed);
    }
  }, [groupByStatus]);

  // ===== SORTING =====
  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
    setCurrentPage(1);
  };

  const getSortedList = () => {
    if (!sortColumn) return filteredList;

    const sorted = [...filteredList].sort((a, b) => {
      let aVal, bVal;

      switch (sortColumn) {
        case "KHACH_HANG":
          aVal = getCompanyName(a["ID_KH_REF"]);
          bVal = getCompanyName(b["ID_KH_REF"]);
          break;
        case "LOAI_CS":
          aVal = String(a["LOẠI CHĂM SÓC"] || "");
          bVal = String(b["LOẠI CHĂM SÓC"] || "");
          break;
        case "NGAY_DU_KIEN":
          aVal = new Date(a["NGÀY DỰ KIẾN"] || 0).getTime();
          bVal = new Date(b["NGÀY DỰ KIẾN"] || 0).getTime();
          break;
        case "DU_KIEN_HT":
          aVal = new Date(a["DỰ KIẾN HOÀN THÀNH"] || 0).getTime();
          bVal = new Date(b["DỰ KIẾN HOÀN THÀNH"] || 0).getTime();
          break;
        case "TRANG_THAI":
          aVal = String(a["TRẠNG THÁI KH"] || "");
          bVal = String(b["TRẠNG THÁI KH"] || "");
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
  };

  // ===== PAGINATION =====
  const getTotalPages = () => {
    const sortedList = getSortedList();
    return Math.ceil(sortedList.length / itemsPerPage) || 1;
  };

  const getCurrentPageItems = () => {
    const sortedList = getSortedList();
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, sortedList.length);
    return sortedList.slice(startIndex, endIndex);
  };

  // ===== DETAIL + UPDATE RESULT =====
  const viewDetail = (idCSKH) => {
    const item = plansList.find(p => p["ID_CSKH"] === idCSKH);
    if (!item) return toast.error("Không tìm thấy kế hoạch");
    setDetailItem(item);
    setShowDetailModal(true);
  };

  const openUpdateResult = (plan) => {
    setSelectedPlan(plan);
    setShowUpdateResultModal(true);
  };

  // ===== DELETE =====
  const handleOpenDeleteConfirmation = (item) => {
    setItemToDelete(item);
    setShowDeleteConfirmation(true);
  };
  const handleCloseDeleteConfirmation = () => {
    setShowDeleteConfirmation(false);
    setItemToDelete(null);
  };

  const deletePlan = async () => {
    if (!itemToDelete?.["ID_CSKH"]) return;

    if (["Hoàn thành"].includes(itemToDelete["TRẠNG THÁI KH"])) {
      toast.error("Không thể xóa kế hoạch đã hoàn thành!");
      return;
    }

    setLoading(true);
    try {
      await authUtils.apiRequest("KEHOACH_CSKH", "Delete", {
        Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
        Rows: [{ "ID_CSKH": itemToDelete["ID_CSKH"] }]
      });

      toast.success("Xóa kế hoạch thành công");
      handleCloseDeleteConfirmation();
      await loadInitialData();
    } catch (e) {
      console.error(e);
      toast.error("Không thể xóa kế hoạch");
    } finally {
      setLoading(false);
    }
  };

  // ===== EXCEL =====
  const KEHOACH_COLUMNS = [
    "ID_CSKH",
    "ID_KH_REF",
    "IDLH_REF",
    "PHÂN LOẠI KH",
    "LOẠI CHĂM SÓC",
    "NGÀY DỰ KIẾN",
    "DỰ KIẾN HOÀN THÀNH",
    "HÌNH THỨC",
    "ĐỊA ĐIỂM",
    "NGÀY CHĂM THỰC TẾ",
    "NGƯỜI CHĂM SÓC",
    "HÌNH ẢNH",
    "DỊCH VỤ QUAN TÂM",
    "NỘI DUNG TRAO ĐỔI",
    "GHI CHÚ NHU CẦU",
    "TRẠNG THÁI KH"
  ];

  const readExcelFile = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = function (e) {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: "array" });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          resolve(jsonData);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });

  const handleExcelFileChange = async (e) => {
    if (!e.target.files?.length) return;
    const file = e.target.files[0];
    setLoading(true);

    try {
      const data = await readExcelFile(file);
      if (!data || data.length <= 1) throw new Error("File không chứa dữ liệu hợp lệ");

      const headers = data[0].map(h => String(h || "").trim());
      const required = ["ID_KH_REF", "NGÀY DỰ KIẾN", "DỰ KIẾN HOÀN THÀNH"];
      const missing = required.filter(c => !headers.includes(c));
      if (missing.length) throw new Error(`File thiếu cột bắt buộc: ${missing.join(", ")}`);

      setExcelData({ headers, rows: data.slice(1) });
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Không thể đọc file Excel");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } finally {
      setLoading(false);
    }
  };

  const generateIDCSKH = async (idKH, existingPlans = []) => {
    try {
      const selectedCustomer = khtnList.find(kh => kh['ID_KH'] === idKH);
      const acronym = selectedCustomer?.['TÊN VIẾT TẮT'] || 'KH';

      const allPlans = await authUtils.apiRequest('KEHOACH_CSKH', 'Find', {
        Properties: {
          Locale: 'vi-VN',
          Timezone: 'Asia/Ho_Chi_Minh',
          Selector: `Filter(KEHOACH_CSKH, [ID_KH_REF] = '${idKH}')`
        }
      });

      const plansList = Array.isArray(allPlans) ? allPlans : [];
      const allExistingPlans = [...plansList, ...existingPlans];

      let maxNumber = 0;
      const prefix = `CSKH-${acronym}-`;

      allExistingPlans.forEach(plan => {
        const idCSKH = plan['ID_CSKH'] || '';
        if (idCSKH.startsWith(prefix)) {
          const numPart = idCSKH.replace(prefix, '');
          const num = parseInt(numPart);
          if (!isNaN(num) && num > maxNumber) {
            maxNumber = num;
          }
        }
      });

      const nextNumber = maxNumber + 1;
      const paddedNumber = String(nextNumber).padStart(3, '0');

      return `${prefix}${paddedNumber}`;
    } catch (error) {
      console.error('Lỗi khi tạo ID_CSKH:', error);
      return `CSKH-${Date.now()}`;
    }
  };

  const importExcelData = async () => {
    if (!excelData?.rows?.length) return toast.error("Không có dữ liệu để nhập");

    setLoading(true);
    try {
      const { headers, rows } = excelData;

      const items = rows.map((row) => {
        const obj = {};
        headers.forEach((h, idx) => {
          obj[h] = row?.[idx] ?? "";
        });

        if (!obj["TRẠNG THÁI KH"]) obj["TRẠNG THÁI KH"] = "Chờ báo cáo";
        if (!obj["HÌNH THỨC"]) obj["HÌNH THỨC"] = "Trực tiếp";

        return obj;
      });

      const valid = items.filter(x => x["ID_KH_REF"] && x["NGÀY DỰ KIẾN"] && x["DỰ KIẾN HOÀN THÀNH"]);
      if (!valid.length) throw new Error("Không có dòng hợp lệ để nhập (thiếu ID_KH_REF/NGÀY DỰ KIẾN/DỰ KIẾN HOÀN THÀNH)");

      const itemsWithID = [];
      for (const item of valid) {
        const generatedID = await generateIDCSKH(item["ID_KH_REF"], itemsWithID);
        itemsWithID.push({
          ...item,
          "ID_CSKH": generatedID
        });
      }

      await authUtils.apiRequest("KEHOACH_CSKH", "Add", {
        Properties: { Locale: "vi-VN", Timezone: "Asia/Ho_Chi_Minh" },
        Rows: itemsWithID
      });

      toast.success(`Đã nhập ${itemsWithID.length} kế hoạch`);
      setShowExcelModal(false);
      setExcelData(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await loadInitialData();
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Không thể nhập Excel");
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    if (!plansList.length) return toast.warning("Không có dữ liệu để xuất");

    setLoading(true);
    setTimeout(() => {
      try {
        const exportData = [KEHOACH_COLUMNS];
        plansList.forEach(p => {
          exportData.push(KEHOACH_COLUMNS.map(k => p?.[k] ?? ""));
        });

        const ws = XLSX.utils.aoa_to_sheet(exportData);
        ws["!cols"] = KEHOACH_COLUMNS.map(() => ({ wch: 22 }));

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "KEHOACH_CSKH");

        const fileName = `Ke_hoach_CSKH_${formatDate(new Date())}.xlsx`;
        XLSX.writeFile(wb, fileName);
        toast.success(`Đã xuất ${plansList.length} kế hoạch`);
      } catch (err) {
        console.error(err);
        toast.error("Không thể xuất Excel");
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  const createExcelTemplate = () => {
    const templateHeaders = KEHOACH_COLUMNS.filter(c => c !== "ID_CSKH");
    const templateRow = [
      "KHTN-ABC-0001",
      "",
      "",
      "",
      formatDateTimeLocal(new Date()),
      formatDateTimeLocal(new Date(Date.now() + 2 * 60 * 60 * 1000)),
      "Trực tiếp",
      "VP khách hàng",
      "",
      "Nguyễn Văn Sales",
      "",
      "DV01, DV02",
      "",
      "",
      "Chờ báo cáo"
    ];

    const data = [templateHeaders, templateRow];
    const ws = XLSX.utils.aoa_to_sheet(data);
    ws["!cols"] = templateHeaders.map(() => ({ wch: 22 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mẫu KEHOACH_CSKH");
    XLSX.writeFile(wb, "Mau_KeHoach_CSKH.xlsx");
    toast.success("Đã tải file mẫu");
  };

  // ===== RENDER =====
  const statusOptions = ["Chờ báo cáo", "Đã báo cáo", "Hoàn thành", "Hủy"];
  const hinhThucOptions = ["Trực tiếp", "Online"];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-4 max-w-[1600px]">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 shadow-lg rounded-xl px-4 sm:px-5 py-4 mb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                Kế hoạch chăm sóc (CSKH)
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Tổng số: <span className="font-semibold text-blue-600">{filteredList.length}</span> kế hoạch
                {activeStatFilter && (
                  <span className="ml-2 text-orange-600">
                    (Đang lọc: {
                      activeStatFilter === "all" ? "Tất cả" :
                        activeStatFilter === "choBaoCao" ? "Chờ báo cáo" :
                          activeStatFilter === "daBaoCao" ? "Đã báo cáo/Hoàn thành" :
                            activeStatFilter === "quaHan" ? "Quá hạn" : ""
                    })
                  </span>
                )}
              </p>
            </div>

            <button
              className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all shadow-sm"
              onClick={loadInitialData}
              title="Làm mới dữ liệu"
            >
              <RefreshCw className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </button>
          </div>
        </header>

        {/* Statistics - CLICKABLE */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-3">
          <div
            onClick={() => handleStatClick("all")}
            className={`bg-gradient-to-br from-blue-500 to-blue-600 text-white p-4 rounded-xl shadow-lg cursor-pointer transition-all hover:scale-105 ${activeStatFilter === "all" ? "ring-4 ring-blue-300" : ""
              }`}
          >
            <p className="text-xs opacity-90">Tổng kế hoạch</p>
            <p className="text-2xl font-bold">{statistics.total}</p>
          </div>

          <div
            onClick={() => handleStatClick("choBaoCao")}
            className={`bg-gradient-to-br from-yellow-500 to-yellow-600 text-white p-4 rounded-xl shadow-lg cursor-pointer transition-all hover:scale-105 ${activeStatFilter === "choBaoCao" ? "ring-4 ring-yellow-300" : ""
              }`}
          >
            <p className="text-xs opacity-90">Chờ báo cáo</p>
            <p className="text-2xl font-bold">{statistics.choBaoCao}</p>
          </div>

          <div
            onClick={() => handleStatClick("daBaoCao")}
            className={`bg-gradient-to-br from-green-500 to-green-600 text-white p-4 rounded-xl shadow-lg cursor-pointer transition-all hover:scale-105 ${activeStatFilter === "daBaoCao" ? "ring-4 ring-green-300" : ""
              }`}
          >
            <p className="text-xs opacity-90">Đã báo cáo/Hoàn thành</p>
            <p className="text-2xl font-bold">{statistics.daBaoCao}</p>
          </div>

          <div
            onClick={() => handleStatClick("quaHan")}
            className={`bg-gradient-to-br from-red-500 to-red-600 text-white p-4 rounded-xl shadow-lg cursor-pointer transition-all hover:scale-105 ${activeStatFilter === "quaHan" ? "ring-4 ring-red-300" : ""
              }`}
          >
            <p className="text-xs opacity-90">Quá hạn</p>
            <p className="text-2xl font-bold">{statistics.quaHan}</p>
          </div>
        </div>

        {/* Search + Actions */}
        <div className="mb-3 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Tìm kiếm kế hoạch CSKH..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-800 dark:text-white text-sm shadow-sm"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                debouncedSearch(e.target.value);
              }}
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
              className="px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg flex items-center shadow-sm text-sm font-medium"
              onClick={() => setGroupByStatus(!groupByStatus)}
            >
              <Grid3x3 className="h-4 w-4 mr-1.5" />
              {groupByStatus ? "Bỏ nhóm" : "Nhóm"}
            </button>

            <button
              className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center shadow-md text-sm font-medium"
              onClick={() => setShowExcelModal(true)}
            >
              <Upload className="h-4 w-4 mr-1.5" />
              Nhập
            </button>

            <button
              className="px-3 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg flex items-center shadow-md text-sm font-medium"
              onClick={() => setShowPlanCareModal(true)}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Tạo KH
            </button>
          </div>
        </div>

        {/* Filter panel */}
        {showFilterPanel && (
          <div className="mb-3 bg-white dark:bg-gray-800 p-4 rounded-xl shadow-md">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
              <Filter className="h-4 w-4 mr-2 text-blue-600" />
              Bộ lọc nâng cao
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Trạng thái</label>
                <select
                  value={filters.trangThai}
                  onChange={(e) => setFilters({ ...filters, trangThai: e.target.value })}
                  className="w-full text-sm px-2 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Tất cả</option>
                  {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Người chăm sóc</label>
                <input
                  value={filters.nguoiChamSoc}
                  onChange={(e) => setFilters({ ...filters, nguoiChamSoc: e.target.value })}
                  className="w-full text-sm px-2 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
                  placeholder="Tên người chăm sóc"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Phân loại KH</label>
                <select
                  value={filters.phanLoaiKH}
                  onChange={(e) => setFilters({ ...filters, phanLoaiKH: e.target.value })}
                  className="w-full text-sm px-2 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Tất cả</option>
                  {phanLoaiKHList.map((x, idx) => (
                    <option key={idx} value={x["PHÂN LOẠI KH"]}>{x["PHÂN LOẠI KH"]}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Loại chăm sóc</label>
                <select
                  value={filters.loaiChamSoc}
                  onChange={(e) => setFilters({ ...filters, loaiChamSoc: e.target.value })}
                  className="w-full text-sm px-2 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Tất cả</option>
                  {loaiChamSocList.map((x, idx) => (
                    <option key={idx} value={x["LOẠI CHĂM SÓC"]}>{x["LOẠI CHĂM SÓC"]}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Hình thức</label>
                <select
                  value={filters.hinhThuc}
                  onChange={(e) => setFilters({ ...filters, hinhThuc: e.target.value })}
                  className="w-full text-sm px-2 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Tất cả</option>
                  {hinhThucOptions.map(x => <option key={x} value={x}>{x}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Từ ngày (Ngày dự kiến)</label>
                <input
                  type="date"
                  value={filters.tuNgay}
                  onChange={(e) => setFilters({ ...filters, tuNgay: e.target.value })}
                  className="w-full text-sm px-2 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Đến ngày (Ngày dự kiến)</label>
                <input
                  type="date"
                  value={filters.denNgay}
                  onChange={(e) => setFilters({ ...filters, denNgay: e.target.value })}
                  className="w-full text-sm px-2 py-2 border rounded-lg dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-3">
              <button
                onClick={clearFilters}
                className="px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm"
              >
                Xóa bộ lọc
              </button>
            </div>
          </div>
        )}

        {/* Table wrapper */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-md">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white">
              Danh sách kế hoạch CSKH
            </h2>

            <button
              onClick={exportToExcel}
              className="px-2.5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center text-xs shadow-sm"
            >
              <Download className="h-4 w-4 mr-1" />
              Xuất Excel
            </button>
          </div>

          {/* Group view - NHÓM THEO LOẠI CHĂM SÓC */}
          {groupByStatus ? (
            <div className="space-y-4">
              {Object.entries(getGroupedData()).sort((a, b) => a[0].localeCompare(b[0])).map(([loaiCS, items]) => (
                <div key={loaiCS}>
                  <div
                    className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-700 dark:to-gray-600 p-3 rounded-lg cursor-pointer hover:shadow-md transition-all"
                    onClick={() => toggleGroupCollapse(loaiCS)}
                  >
                    <h3 className="text-base font-semibold text-gray-800 dark:text-white flex items-center">
                      <span className="bg-blue-600 text-white px-2 py-1 rounded-md text-xs mr-2">{items.length}</span>
                      <span>{loaiCS}</span>
                    </h3>
                    {collapsedGroups[loaiCS] ? <ChevronDown className="h-5 w-5" /> : <ChevronUp className="h-5 w-5" />}
                  </div>

                  {!collapsedGroups[loaiCS] && (
                    <div className="overflow-x-auto mt-2">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                          <tr>
                            <th className="px-3 py-2 text-left text-xs font-semibold">Khách hàng</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">Ngày dự kiến</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">Dự kiến HT</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">Người CS</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">Trạng thái</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">Quá hạn</th>
                            <th className="px-3 py-2 text-right text-xs font-semibold">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                          {items.map((p) => {
                            const statusColor = getCareStatusColor(p);
                            return (
                              <tr key={p["ID_CSKH"]} className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${statusColor.bgClass}`}>
                                <td className={`px-3 py-2 text-xs font-medium ${statusColor.textClass || 'text-gray-700 dark:text-gray-300'}`}>
                                  {getCompanyName(p["ID_KH_REF"])}
                                </td>
                                <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
                                  {formatDisplayDateTime(p["NGÀY DỰ KIẾN"])}
                                </td>
                                <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
                                  {formatDisplayDateTime(p["DỰ KIẾN HOÀN THÀNH"])}
                                </td>
                                <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-300">{p["NGƯỜI CHĂM SÓC"]}</td>
                                <td className="px-3 py-2 text-xs">
                                  <span className={`px-2 py-1 rounded-full text-xs ${getStatusBadgeColor(p["TRẠNG THÁI KH"])}`}>
                                    {p["TRẠNG THÁI KH"] || "Chờ báo cáo"}
                                  </span>
                                </td>
                                <td className="px-3 py-2 text-xs">
                                  {isOverdue(p) ? (
                                    <span className="px-2 py-1 rounded-full bg-red-100 text-red-800 text-xs">Quá hạn</span>
                                  ) : (
                                    <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-700 text-xs">-</span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-right">
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      onClick={() => viewDetail(p["ID_CSKH"])}
                                      className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg"
                                      title="Xem chi tiết"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </button>
                                    <button
                                      onClick={() => openUpdateResult(p)}
                                      className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-lg"
                                      title="Cập nhật kết quả CSKH"
                                    >
                                      <Edit className="h-4 w-4" />
                                    </button>
                                    <button
                                      onClick={() => handleOpenDeleteConfirmation(p)}
                                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                                      title="Xóa"
                                    >
                                      <Trash className="h-4 w-4" />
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
              ))}
            </div>
          ) : (
            // Normal view
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th
                      className="px-3 py-2 text-left text-xs font-semibold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors select-none"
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
                      className="px-3 py-2 text-left text-xs font-semibold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("LOAI_CS")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Loại CS</span>
                        {sortColumn === "LOAI_CS" ? (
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
                      className="px-3 py-2 text-left text-xs font-semibold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("NGAY_DU_KIEN")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Ngày dự kiến</span>
                        {sortColumn === "NGAY_DU_KIEN" ? (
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
                      className="px-3 py-2 text-left text-xs font-semibold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("DU_KIEN_HT")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Dự kiến HT</span>
                        {sortColumn === "DU_KIEN_HT" ? (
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
                      className="px-3 py-2 text-left text-xs font-semibold cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors select-none"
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
                    <th className="px-3 py-2 text-left text-xs font-semibold">Quá hạn</th>
                    <th className="px-3 py-2 text-right text-xs font-semibold">Thao tác</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <div className="animate-spin text-blue-600 dark:text-blue-400 mb-3">
                            <RefreshCw className="h-8 w-8" />
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">Đang tải dữ liệu...</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <>
                      {getCurrentPageItems().map((p) => {
                        const statusColor = getCareStatusColor(p);
                        return (
                          <tr key={p["ID_CSKH"]} className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${statusColor.bgClass}`}>
                            <td className={`px-3 py-2 text-xs ${statusColor.textClass || 'text-gray-700 dark:text-gray-300'}`}>
                              <div className="font-semibold">{getCompanyName(p["ID_KH_REF"])}</div>
                              <div className={`text-[11px] ${statusColor.textClass ? 'opacity-70' : 'text-gray-500'}`}>NLH: {getContactName(p["IDLH_REF"])}</div>
                            </td>
                            <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-300">{p["LOẠI CHĂM SÓC"]}</td>
                            <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
                              {formatDisplayDateTime(p["NGÀY DỰ KIẾN"])}
                            </td>
                            <td className="px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
                              {formatDisplayDateTime(p["DỰ KIẾN HOÀN THÀNH"])}
                            </td>
                            <td className="px-3 py-2 text-xs">
                              <span className={`px-2 py-1 rounded-full text-xs ${getStatusBadgeColor(p["TRẠNG THÁI KH"])}`}>
                                {p["TRẠNG THÁI KH"] || "Chờ báo cáo"}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-xs">
                              {isOverdue(p) ? (
                                <span className="px-2 py-1 rounded-full bg-red-100 text-red-800">Quá hạn</span>
                              ) : (
                                <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-700">-</span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <div className="flex justify-end gap-1.5">
                                <button
                                  onClick={() => viewDetail(p["ID_CSKH"])}
                                  className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg"
                                  title="Xem chi tiết"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => openUpdateResult(p)}
                                  className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-lg"
                                  title="Cập nhật kết quả CSKH"
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleOpenDeleteConfirmation(p)}
                                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                                  title="Xóa"
                                >
                                  <Trash className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {getCurrentPageItems().length === 0 && (
                        <tr>
                          <td colSpan="7" className="px-6 py-6 text-center text-sm text-gray-500">
                            Không có dữ liệu kế hoạch CSKH
                          </td>
                        </tr>
                      )}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {filteredList.length > 0 && !loading && !groupByStatus && (
            <div className="flex flex-col sm:flex-row justify-between items-center border-t border-gray-200 dark:border-gray-700 pt-3 mt-3 gap-2">
              <div className="flex items-center">
                <span className="text-xs text-gray-700 dark:text-gray-300 mr-2">Hiển thị</span>
                <select
                  className="border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1 text-xs bg-white dark:bg-gray-800 dark:text-white"
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(parseInt(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="text-xs text-gray-700 dark:text-gray-300 ml-2">mục</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-700 dark:text-gray-300">
                  Trang {currentPage} / {getTotalPages() || 1}
                </span>
                <nav className="flex gap-1">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className={`px-2 py-1 rounded-lg text-xs font-medium ${currentPage === 1
                      ? "bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed"
                      : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border"
                      }`}
                  >
                    Đầu
                  </button>
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className={`p-1 rounded-lg ${currentPage === 1
                      ? "bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed"
                      : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border"
                      }`}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  {Array.from({ length: Math.min(5, getTotalPages()) }, (_, i) => {
                    let pageNumber;
                    if (getTotalPages() <= 5) pageNumber = i + 1;
                    else if (currentPage <= 3) pageNumber = i + 1;
                    else if (currentPage >= getTotalPages() - 2) pageNumber = getTotalPages() - 4 + i;
                    else pageNumber = currentPage - 2 + i;

                    if (pageNumber < 1 || pageNumber > getTotalPages()) return null;
                    return (
                      <button
                        key={pageNumber}
                        onClick={() => setCurrentPage(pageNumber)}
                        className={`px-2 py-1 rounded-lg text-xs font-medium ${currentPage === pageNumber
                          ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md"
                          : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border"
                          }`}
                      >
                        {pageNumber}
                      </button>
                    );
                  })}

                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, getTotalPages()))}
                    disabled={currentPage === getTotalPages()}
                    className={`p-1 rounded-lg ${currentPage === getTotalPages()
                      ? "bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed"
                      : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border"
                      }`}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setCurrentPage(getTotalPages())}
                    disabled={currentPage === getTotalPages()}
                    className={`px-2 py-1 rounded-lg text-xs font-medium ${currentPage === getTotalPages()
                      ? "bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed"
                      : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border"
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

      {/* ===== Excel Modal ===== */}
      {showExcelModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
                <Upload className="h-5 w-5 mr-2 text-blue-600" />
                Nhập dữ liệu từ Excel
              </h2>
              <button
                onClick={() => {
                  setShowExcelModal(false);
                  setExcelData(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="text-gray-500 hover:text-gray-700 p-1 hover:bg-gray-100 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {!excelData ? (
                <div className="space-y-4">
                  <button
                    onClick={createExcelTemplate}
                    className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-sm"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Tải file mẫu
                  </button>

                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-8 text-center">
                    <Upload className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                      Chọn file Excel để nhập kế hoạch CSKH
                    </p>
                    <input
                      type="file"
                      className="hidden"
                      ref={fileInputRef}
                      accept=".xlsx, .xls, .csv"
                      onChange={handleExcelFileChange}
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center mx-auto text-sm"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Chọn file Excel
                    </button>
                  </div>

                  <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <h3 className="text-sm font-semibold text-blue-800 dark:text-blue-200 mb-2">Lưu ý</h3>
                    <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1 list-disc list-inside">
                      <li>Cột bắt buộc: ID_KH_REF, NGÀY DỰ KIẾN, DỰ KIẾN HOÀN THÀNH</li>
                      <li>ID_CSKH tự sinh → không cần nhập</li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                    Tổng số: <span className="font-semibold text-blue-600">{excelData.rows.length}</span> dòng
                  </p>

                  <div className="overflow-x-auto border rounded-lg dark:border-gray-700">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          {excelData.headers.map((h, idx) => (
                            <th key={idx} className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {excelData.rows.slice(0, 10).map((row, rIdx) => (
                          <tr key={rIdx}>
                            {excelData.headers.map((_, cIdx) => (
                              <td key={cIdx} className="px-3 py-2 text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                {row?.[cIdx] ?? ""}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {excelData.rows.length > 10 && (
                    <p className="text-xs text-gray-500 mt-2 text-center">
                      ... và {excelData.rows.length - 10} dòng khác
                    </p>
                  )}
                </div>
              )}
            </div>

            {excelData && (
              <div className="border-t border-gray-200 dark:border-gray-700 p-4">
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setExcelData(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="px-4 py-2 border rounded-lg text-sm"
                  >
                    Chọn lại file
                  </button>
                  <button
                    onClick={importExcelData}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg text-sm"
                  >
                    Nhập dữ liệu
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== PlanCareModal (Add) ===== */}
      {showPlanCareModal && (
        <PlanCareModal
          customer={null}
          onClose={() => setShowPlanCareModal(false)}
          onSuccess={loadInitialData}
        />
      )}

      {/* ===== Detail ===== */}
      {showDetailModal && detailItem && (
        <CSKHDetailModal
          item={detailItem}
          onClose={() => setShowDetailModal(false)}
          getCompanyName={getCompanyName}
          getContactName={getContactName}
        />
      )}

      {/* ===== Update Result ===== */}
      {showUpdateResultModal && selectedPlan && (
        <UpdateResultCSKHModal
          plan={selectedPlan}
          dmhhList={dmhhList}
          getCompanyName={getCompanyName}
          getContactName={getContactName}
          onClose={() => { setShowUpdateResultModal(false); setSelectedPlan(null); }}
          onSuccess={loadInitialData}
        />
      )}

      {/* ===== Delete confirmation ===== */}
      {showDeleteConfirmation && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-5">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">Xác nhận xóa</h2>
              <button
                onClick={handleCloseDeleteConfirmation}
                className="text-gray-500 hover:text-gray-700 p-1 hover:bg-gray-100 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {["Hoàn thành"].includes(itemToDelete?.["TRẠNG THÁI KH"]) ? (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <div className="flex items-start">
                    <AlertCircle className="h-5 w-5 text-yellow-600 mr-2 mt-0.5" />
                    <div>
                      <p className="text-yellow-800 text-sm font-semibold mb-1">Không thể xóa!</p>
                      <p className="text-xs text-yellow-700">
                        Kế hoạch đã <strong>Hoàn thành</strong> nên không cho xóa.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-red-700 text-sm">
                    Bạn có chắc muốn xóa kế hoạch <strong>{itemToDelete?.["ID_CSKH"]}</strong>?
                  </p>
                  <p className="text-xs text-red-600 mt-2">⚠️ Hành động này không thể hoàn tác.</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={handleCloseDeleteConfirmation}
                  className="px-4 py-2 border rounded-lg text-sm"
                >
                  {["Hoàn thành"].includes(itemToDelete?.["TRẠNG THÁI KH"]) ? "Đóng" : "Hủy"}
                </button>

                {!["Hoàn thành"].includes(itemToDelete?.["TRẠNG THÁI KH"]) && (
                  <button
                    onClick={deletePlan}
                    className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg text-sm flex items-center"
                  >
                    <Trash className="h-4 w-4 mr-2" />
                    Xóa
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastContainer
        position="top-right"
        autoClose={3000}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="colored"
      />
    </div>
  );
};

export default KeHoachCSKHManagement;
