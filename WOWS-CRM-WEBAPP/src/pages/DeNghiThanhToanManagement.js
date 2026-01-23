import React, { useEffect, useMemo, useCallback, useState } from "react";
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
  Plus,
  Trash,
  DollarSign,
  Layers,
  Printer,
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

const convertNumberToVietnamese = (number) => {
  if (number === 0) return "Không đồng";

  const units = ["", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
  const tens = ["", "mười", "hai mươi", "ba mươi", "bốn mươi", "năm mươi", "sáu mươi", "bảy mươi", "tám mươi", "chín mươi"];
  const scales = ["", "nghìn", "triệu", "tỷ"];

  function readGroup(triplet) {
    let result = "";

    // Đọc hàng trăm
    if (triplet[0] !== 0) {
      result += units[triplet[0]] + " trăm ";
    }

    // Đọc hàng chục và đơn vị
    if (triplet[1] !== 0) {
      if (triplet[1] === 1) {
        result += "mười ";
        if (triplet[2] !== 0) {
          result += triplet[2] === 5 ? "lăm " : units[triplet[2]] + " ";
        }
      } else {
        result += tens[triplet[1]] + " ";
        if (triplet[2] !== 0) {
          result += triplet[2] === 1 ? "mốt " : triplet[2] === 5 ? "lăm " : units[triplet[2]] + " ";
        }
      }
    } else if (triplet[2] !== 0) {
      result += units[triplet[2]] + " ";
    }

    return result;
  }

  let result = "";
  let numStr = Math.floor(number).toString();

  // Thêm số 0 để đảm bảo độ dài là bội số của 3
  while (numStr.length % 3 !== 0) {
    numStr = "0" + numStr;
  }

  const groups = numStr.match(/.{3}/g);

  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    const triplet = [parseInt(group[0]), parseInt(group[1]), parseInt(group[2])];

    if (triplet[0] === 0 && triplet[1] === 0 && triplet[2] === 0) continue;

    result += readGroup(triplet) + scales[groups.length - i - 1] + " ";
  }

  result = result.trim();
  result = result.charAt(0).toUpperCase() + result.slice(1);

  return result + " đồng";
};

/* ===================== MAIN PAGE: ĐỀ NGHỊ THANH TOÁN ===================== */
export default function DeNghiThanhToanManagement() {
  const [loading, setLoading] = useState(false);

  // master data
  const [deNghiList, setDeNghiList] = useState([]);
  const [filteredList, setFilteredList] = useState([]);
  const [khtnList, setKhtnList] = useState([]);
  const [phuLucList, setPhuLucList] = useState([]);
  const [hopDongList, setHopDongList] = useState([]);
  const [dkttList, setDkttList] = useState([]); // Điều kiện thanh toán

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

  // print
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printItem, setPrintItem] = useState(null);

  // delete
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  // grouping
  const [groupByContract, setGroupByContract] = useState(false);
  const [collapsedContracts, setCollapsedContracts] = useState({});
  const [collapsedPhuLuc, setCollapsedPhuLuc] = useState({});

  /* ---------- API LOADERS ---------- */
  const loadAllDeNghi = async () => {
    const res = await authUtils.apiRequest("DENGHI_THANHTOAN", "Find", {});
    return res || [];
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dn, khtn, pl, hd, dktt] = await Promise.all([
        loadAllDeNghi(),
        authUtils.apiRequest("KHTN", "Find", {}),
        authUtils.apiRequest("PHULUC_HOPDONG", "Find", {}),
        authUtils.apiRequest("HOPDONG", "Find", {}),
        authUtils.apiRequest("DKTT_PLHD", "Find", {}),
      ]);

      setDeNghiList(dn || []);
      setFilteredList(dn || []);
      setKhtnList(khtn || []);
      setPhuLucList(pl || []);
      setHopDongList(hd || []);
      setDkttList(dktt || []);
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
    let out = [...deNghiList];
    const kw = (keyword || "").trim().toLowerCase();

    if (kw) {
      out = out.filter((row) =>
        Object.values(row).some((v) => String(v ?? "").toLowerCase().includes(kw))
      );
    }

    if (filters.idKh) out = out.filter((x) => x["ID_KH_REF"] === filters.idKh);

    if (filters.tuNgay) out = out.filter((x) => new Date(x["NGÀY ĐỀ NGHỊ"]) >= new Date(filters.tuNgay));
    if (filters.denNgay) out = out.filter((x) => new Date(x["NGÀY ĐỀ NGHỊ"]) <= new Date(filters.denNgay));

    setFilteredList(out);
    setCurrentPage(1);
  };

  useEffect(() => {
    applySearchFilter(search);
    // eslint-disable-next-line
  }, [filters, deNghiList]);

  const debouncedSearch = useCallback(
    debounce((v) => applySearchFilter(v), 250),
    [deNghiList, filters]
  );

  /* ---------- PAGINATION ---------- */
  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredList.slice(start, start + itemsPerPage);
  }, [filteredList, currentPage, itemsPerPage]);

  /* ---------- VIEW DETAIL ---------- */
  const openView = (row) => {
    setViewItem(row);
    setShowDetailModal(true);
  };

  /* ---------- PRINT ---------- */
  const openPrint = (row) => {
    setPrintItem(row);
    setShowPrintModal(true);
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

  const deleteDeNghi = async () => {
    if (!itemToDelete) return;

    setLoading(true);
    try {
      await authUtils.apiRequest("DENGHI_THANHTOAN", "Delete", {
        Rows: [{ SOPHIEU_DN: itemToDelete["SOPHIEU_DN"] }],
      });

      toast.success("Đã xóa đề nghị thanh toán");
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

  /* ---------- GROUPING FUNCTIONS ---------- */
  const getGroupedData = () => {
    const grouped = {};

    filteredList.forEach((deNghi) => {
      const soHD = deNghi["SO_HD_REF"] || "Chưa có HĐ";
      const soPhuLuc = deNghi["SỐ PHỤ LỤC_REF"] || "Chưa có PLHD";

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
          deNghiList: [],
        };
      }

      // Add de nghi to the group
      grouped[soHD].phuLuc[soPhuLuc].deNghiList.push(deNghi);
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
              <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-2 rounded-xl shadow-lg">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                  Quản lý Đề nghị thanh toán
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Tổng số: <span className="font-semibold text-green-600">{filteredList.length}</span> đề nghị
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all shadow-sm"
                onClick={loadAll}
                title="Làm mới"
              >
                <RefreshCw className="h-5 w-5 text-green-600 dark:text-green-400" />
              </button>
              <button
                onClick={openAdd}
                className="px-3 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 shadow-md flex items-center text-sm font-medium"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                Thêm mới
              </button>
            </div>
          </div>
        </header>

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
              placeholder="Tìm kiếm (Số phiếu, KH, PLHD...)"
              className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 bg-white dark:bg-gray-800 dark:text-white text-sm shadow-sm"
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
              className={`px-3 py-2 rounded-lg flex items-center shadow-sm text-sm font-medium ${groupByContract
                ? "bg-green-600 text-white hover:bg-green-700"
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
              <Filter className="h-4 w-4 mr-2 text-green-600" />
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
              Danh sách Đề nghị thanh toán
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
            // Grouped view by Contract → Phụ lục → Đề nghị
            <div className="space-y-4">
              {Object.entries(getGroupedData()).map(([soHD, contractData]) => (
                <div key={soHD} className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                  {/* Contract Header */}
                  <div
                    className="flex items-center justify-between bg-green-50 dark:bg-green-900/20 p-3 cursor-pointer hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
                    onClick={() => toggleContractCollapse(soHD)}
                  >
                    <h3 className="text-sm font-bold text-green-900 dark:text-green-100 flex items-center">
                      <span className="px-2.5 py-1 bg-green-200 dark:bg-green-800 rounded-lg mr-2">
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
                              className="flex items-center justify-between bg-blue-50 dark:bg-blue-900/20 p-2.5 cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                              onClick={() => togglePhuLucCollapse(phuLucKey)}
                            >
                              <h4 className="text-xs font-semibold text-blue-900 dark:text-blue-100 flex items-center">
                                <span className="px-2 py-0.5 bg-blue-200 dark:bg-blue-800 rounded mr-2">
                                  PLHD: {soPhuLuc}
                                </span>
                                <span className="text-gray-600 dark:text-gray-400">
                                  ({phuLucData.deNghiList.length} đề nghị)
                                </span>
                              </h4>
                              {collapsedPhuLuc[phuLucKey] ? (
                                <ChevronDown className="h-4 w-4 text-gray-500" />
                              ) : (
                                <ChevronUp className="h-4 w-4 text-gray-500" />
                              )}
                            </div>

                            {/* Đề nghị table */}
                            {!collapsedPhuLuc[phuLucKey] && (
                              <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                  <thead className="bg-gray-100 dark:bg-gray-700">
                                    <tr>
                                      <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Số phiếu
                                      </th>
                                      <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Lần TT
                                      </th>
                                      <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Ngày ĐN
                                      </th>
                                      <th className="px-2 py-1.5 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Tiền theo lần TT
                                      </th>
                                      <th className="px-2 py-1.5 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Tiền đề nghị
                                      </th>
                                      <th className="px-2 py-1.5 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                                        Thao tác
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {phuLucData.deNghiList.map((row) => {
                                      return (
                                        <tr
                                          key={row["SOPHIEU_DN"]}
                                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                        >
                                          <td className="px-2 py-2 whitespace-nowrap text-xs font-medium text-gray-900 dark:text-white">
                                            {row["SOPHIEU_DN"]}
                                          </td>
                                          <td className="px-2 py-2 whitespace-nowrap text-xs">
                                            <span className="inline-block bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-semibold">
                                              Lần {row["LẦN THANH TOÁN"] || "-"}
                                            </span>
                                          </td>
                                          <td className="px-2 py-2 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                            <div className="flex items-center">
                                              <Calendar className="h-3 w-3 mr-1 text-gray-400" />
                                              {formatDisplayDate(row["NGÀY ĐỀ NGHỊ"])}
                                            </div>
                                          </td>
                                          <td className="px-2 py-2 whitespace-nowrap text-xs text-right text-gray-700 dark:text-gray-200">
                                            {formatCurrency(row["SỐ TIỀN THEO LẦN THANH TOÁN"])}
                                          </td>
                                          <td className="px-2 py-2 whitespace-nowrap text-xs text-right font-bold text-green-700 dark:text-green-400">
                                            {formatCurrency(row["SỐ TIỀN ĐỀ NGHỊ"])}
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
                                                onClick={() => openPrint(row)}
                                                className="p-1 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg"
                                                title="In phiếu"
                                              >
                                                <Printer className="h-3 w-3" />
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
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Số phiếu
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Số HĐ
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Khách hàng
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Số PLHD
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Lần TT
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Tiền theo lần TT
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Ngày đề nghị
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Tiền đề nghị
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
                      const pl = phuLucBySoPhuLuc.get(row["SỐ PHỤ LỤC_REF"]);

                      return (
                        <tr key={row["SOPHIEU_DN"]} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                          <td className="px-3 py-2.5 text-xs font-medium text-gray-900 dark:text-white">
                            {row["SOPHIEU_DN"]}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-700 dark:text-gray-200">
                            <span className="font-medium">
                              {row["SO_HD_REF"] || "-"}
                            </span>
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

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-700 dark:text-gray-200">
                            <div className="flex items-center">
                              <span className="font-medium">
                                {row["SỐ PHỤ LỤC_REF"] || "-"}
                              </span>
                            </div>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-center text-gray-700 dark:text-gray-200">
                            <span className="inline-block bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-full font-semibold">
                              Lần {row["LẦN THANH TOÁN"] || "-"}
                            </span>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right text-gray-700 dark:text-gray-200">
                            {formatCurrency(row["SỐ TIỀN THEO LẦN THANH TOÁN"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                            <div className="flex items-center">
                              <Calendar className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                              {formatDisplayDate(row["NGÀY ĐỀ NGHỊ"])}
                            </div>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right font-bold text-green-700 dark:text-green-400">
                            {formatCurrency(row["SỐ TIỀN ĐỀ NGHỊ"])}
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
                                onClick={() => openPrint(row)}
                                className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg"
                                title="In phiếu"
                              >
                                <Printer className="h-3.5 w-3.5" />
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
                      <td colSpan={9} className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                        Không có đề nghị thanh toán
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!!filteredList.length && !loading && !groupByContract && (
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
          dkttList={dkttList}
          deNghiList={deNghiList}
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
          onClose={() => {
            setShowDetailModal(false);
            setViewItem(null);
          }}
        />
      )}

      {/* Print Modal */}
      {showPrintModal && printItem && (
        <PrintModal
          item={printItem}
          khtnList={khtnList}
          phuLucList={phuLucList}
          hopDongList={hopDongList}
          onClose={() => {
            setShowPrintModal(false);
            setPrintItem(null);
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
              Xóa đề nghị <strong>{itemToDelete?.["SOPHIEU_DN"]}</strong>?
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
                onClick={deleteDeNghi}
                className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 shadow-md text-sm font-medium"
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================== ADD/EDIT MODAL ===================== */
function AddEditModal({ item, khtnList, phuLucList, hopDongList, dkttList, deNghiList, onClose, onSave }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    ID_KH_REF: item?.["ID_KH_REF"] || "",
    "SỐ PHỤ LỤC_REF": item?.["SỐ PHỤ LỤC_REF"] || "",
    SO_HD_REF: item?.["SO_HD_REF"] || "",
    "NGÀY ĐỀ NGHỊ": item?.["NGÀY ĐỀ NGHỊ"] ? formatDate(item["NGÀY ĐỀ NGHỊ"]) : formatDate(new Date()),
    "LẦN THANH TOÁN": item?.["LẦN THANH TOÁN"] || "",
    "SỐ TIỀN THEO LẦN THANH TOÁN": item?.["SỐ TIỀN THEO LẦN THANH TOÁN"] || "",
    "SỐ TIỀN ĐỀ NGHỊ": item?.["SỐ TIỀN ĐỀ NGHỊ"] || "",
  });

  // Options cho react-select
  const khachHangOptions = useMemo(() => {
    return khtnList.map((kh) => ({
      value: kh["ID_KH"],
      label: `${kh["ID_KH"]} - ${kh["TÊN CÔNG TY"]}`,
    }));
  }, [khtnList]);

  // Lọc phụ lục theo khách hàng đã chọn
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

  // Lọc điều kiện thanh toán theo phụ lục đã chọn
  const filteredDktt = useMemo(() => {
    if (!formData["SỐ PHỤ LỤC_REF"]) return [];
    return dkttList.filter((dktt) => dktt["SỐ PHỤ LỤC_REF"] === formData["SỐ PHỤ LỤC_REF"]);
  }, [formData["SỐ PHỤ LỤC_REF"], dkttList]);

  const lanThanhToanOptions = useMemo(() => {
    return filteredDktt.map((dktt) => ({
      value: dktt["LẦN THANH TOÁN"],
      label: `Lần ${dktt["LẦN THANH TOÁN"]} - ${dktt["PT THANH TOÁN"] || 0}% - ${formatCurrency(dktt["TIỀN THANH TOÁN"])}`,
      data: dktt,
    }));
  }, [filteredDktt]);

  // Custom styles cho react-select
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

  // Tự động điền số tiền khi chọn lần thanh toán
  useEffect(() => {
    if (formData["LẦN THANH TOÁN"] && formData["SỐ PHỤ LỤC_REF"]) {
      const dktt = dkttList.find(
        (x) => x["SỐ PHỤ LỤC_REF"] === formData["SỐ PHỤ LỤC_REF"] && x["LẦN THANH TOÁN"] === formData["LẦN THANH TOÁN"]
      );
      if (dktt) {
        setFormData((prev) => ({
          ...prev,
          "SỐ TIỀN THEO LẦN THANH TOÁN": dktt["TIỀN THANH TOÁN"] || "",
          "SỐ TIỀN ĐỀ NGHỊ": dktt["TIỀN THANH TOÁN"] || "",
        }));
      }
    }
  }, [formData["LẦN THANH TOÁN"], formData["SỐ PHỤ LỤC_REF"], dkttList]);

  // Tạo số phiếu tự động
  const generateSoPhieu = () => {
    if (!formData.ID_KH_REF || !formData["SỐ PHỤ LỤC_REF"] || !formData["LẦN THANH TOÁN"]) return "";

    // Lấy tên viết tắt khách hàng
    const kh = khtnList.find((x) => x["ID_KH"] === formData.ID_KH_REF);
    const tenVietTat = kh?.["TÊN VIẾT TẮT"] || formData.ID_KH_REF;

    // Đếm số phiếu đã có của PLHD và lần thanh toán này
    const existingCount = deNghiList.filter(
      (dn) => dn["SỐ PHỤ LỤC_REF"] === formData["SỐ PHỤ LỤC_REF"] && dn["LẦN THANH TOÁN"] === formData["LẦN THANH TOÁN"]
    ).length;

    const lanTT = String(formData["LẦN THANH TOÁN"]).padStart(2, "0");
    const stt = String(existingCount + 1).padStart(2, "0");

    return `DNTT-GPD-${formData["SỐ PHỤ LỤC_REF"]}-PL${lanTT}-${stt}`;
  };

  const handleSave = async () => {
    // Validate
    if (!formData.ID_KH_REF || !formData["SỐ PHỤ LỤC_REF"] || !formData["LẦN THANH TOÁN"] || !formData["NGÀY ĐỀ NGHỊ"] || !formData["SỐ TIỀN ĐỀ NGHỊ"]) {
      toast.error("Vui lòng điền đầy đủ thông tin");
      return;
    }

    setLoading(true);
    try {
      const SOPHIEU_DN = item?.["SOPHIEU_DN"] || generateSoPhieu();

      const payload = {
        SOPHIEU_DN,
        ID_KH_REF: formData.ID_KH_REF,
        "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC_REF"],
        SO_HD_REF: formData.SO_HD_REF,
        "NGÀY ĐỀ NGHỊ": formData["NGÀY ĐỀ NGHỊ"],
        "LẦN THANH TOÁN": parseNumber(formData["LẦN THANH TOÁN"]),
        "SỐ TIỀN THEO LẦN THANH TOÁN": parseNumber(formData["SỐ TIỀN THEO LẦN THANH TOÁN"]),
        "SỐ TIỀN ĐỀ NGHỊ": parseNumber(formData["SỐ TIỀN ĐỀ NGHỊ"]),
      };

      if (item) {
        // Update
        await authUtils.apiRequest("DENGHI_THANHTOAN", "Edit", {
          Rows: [payload],
        });
        toast.success("Đã cập nhật đề nghị thanh toán");
      } else {
        // Add
        await authUtils.apiRequest("DENGHI_THANHTOAN", "Add", {
          Rows: [payload],
        });
        toast.success("Đã thêm đề nghị thanh toán");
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
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[95vh]">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <DollarSign className="h-5 w-5 mr-2 text-green-600" />
            {item ? "Sửa" : "Thêm"} đề nghị thanh toán
          </h2>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Ngày đề nghị */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Ngày đề nghị <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={formData["NGÀY ĐỀ NGHỊ"]}
              onChange={(e) => setFormData({ ...formData, "NGÀY ĐỀ NGHỊ": e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
            />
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
                  "LẦN THANH TOÁN": "",
                  "SỐ TIỀN THEO LẦN THANH TOÁN": "",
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

          {/* Chọn số PLHD */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Số phụ lục hợp đồng <span className="text-red-500">*</span>
            </label>
            <Select
              value={phuLucOptions.find((opt) => opt.value === formData["SỐ PHỤ LỤC_REF"]) || null}
              onChange={(selected) =>
                setFormData({
                  ...formData,
                  "SỐ PHỤ LỤC_REF": selected?.value || "",
                  "LẦN THANH TOÁN": "",
                  "SỐ TIỀN THEO LẦN THANH TOÁN": "",
                })
              }
              options={phuLucOptions}
              styles={selectStyles}
              placeholder="-- Tìm và chọn phụ lục --"
              isClearable
              isDisabled={!formData.ID_KH_REF || !!item}
              noOptionsMessage={() =>
                formData.ID_KH_REF
                  ? "Không tìm thấy phụ lục"
                  : "Vui lòng chọn khách hàng trước"
              }
            />
            {formData.ID_KH_REF && filteredPhuLuc.length === 0 && (
              <p className="text-xs text-yellow-600 mt-1">Khách hàng này chưa có phụ lục hợp đồng</p>
            )}
          </div>

          {/* Chọn lần thanh toán */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Lần thanh toán <span className="text-red-500">*</span>
            </label>
            <Select
              value={lanThanhToanOptions.find((opt) => opt.value === formData["LẦN THANH TOÁN"]) || null}
              onChange={(selected) =>
                setFormData({ ...formData, "LẦN THANH TOÁN": selected?.value || "" })
              }
              options={lanThanhToanOptions}
              styles={selectStyles}
              placeholder="-- Chọn lần thanh toán --"
              isClearable
              isDisabled={!formData["SỐ PHỤ LỤC_REF"] || !!item}
              noOptionsMessage={() =>
                formData["SỐ PHỤ LỤC_REF"]
                  ? "Không tìm thấy điều kiện thanh toán"
                  : "Vui lòng chọn phụ lục trước"
              }
            />
            {formData["SỐ PHỤ LỤC_REF"] && filteredDktt.length === 0 && (
              <p className="text-xs text-yellow-600 mt-1">Phụ lục này chưa có điều kiện thanh toán</p>
            )}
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

          {/* Số tiền theo lần thanh toán (tự động) */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Số tiền theo lần thanh toán
            </label>
            <input
              type="text"
              value={formatCurrency(formData["SỐ TIỀN THEO LẦN THANH TOÁN"])}
              readOnly
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-600 text-gray-800 dark:text-white text-sm"
            />
          </div>

          {/* Số tiền đề nghị */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Số tiền đề nghị <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formData["SỐ TIỀN ĐỀ NGHỊ"]}
              onChange={(e) => setFormData({ ...formData, "SỐ TIỀN ĐỀ NGHỊ": e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
              placeholder="Nhập số tiền đề nghị"
            />
          </div>

          {/* Preview số phiếu */}
          {!item && formData.ID_KH_REF && formData["SỐ PHỤ LỤC_REF"] && formData["LẦN THANH TOÁN"] && (
            <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg p-3">
              <p className="text-xs text-blue-800 dark:text-blue-200">
                <strong>Số phiếu sẽ tạo:</strong> {generateSoPhieu()}
              </p>
            </div>
          )}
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
              disabled={loading}
              className="px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 shadow-md text-sm font-medium disabled:opacity-50"
            >
              {loading ? "Đang lưu..." : "Lưu"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===================== PRINT MODAL ===================== */
/* ===================== PRINT MODAL ===================== */
function PrintModal({ item, khtnList, phuLucList, hopDongList, onClose }) {
  const [showSignature, setShowSignature] = useState(true);
  const [currentBankAccount, setCurrentBankAccount] = useState(0);
  const [sequenceNumber, setSequenceNumber] = useState("");

  const kh = useMemo(() => khtnList.find((x) => x["ID_KH"] === item["ID_KH_REF"]), [khtnList, item]);
  const pl = useMemo(() => phuLucList.find((x) => x["SỐ PHỤ LỤC"] === item["SỐ PHỤ LỤC_REF"]), [phuLucList, item]);

  const bankAccounts = [
    {
      accountNumber: '0281000569347',
      accountHolder: 'DO THI KIM THUY',
      bank: 'Ngân Hàng Vietcombank'
    },
    {
      accountNumber: '1025576073',
      accountHolder: 'CONG TY CO PHAN TAP DOAN WOWS',
      bank: 'Ngân Hàng Vietcombank'
    }
  ];

  const currentAccount = bankAccounts[currentBankAccount];

  const today = new Date();
  const day = today.getDate();
  const month = today.getMonth() + 1;
  const year = today.getFullYear();
  const dateStr = `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}`;

  const handlePrint = () => {
    window.print();
  };

  const toggleBankAccount = () => {
    setCurrentBankAccount((prev) => (prev + 1) % bankAccounts.length);
  };

  const amountInWords = useMemo(() => {
    return convertNumberToVietnamese(parseNumber(item["SỐ TIỀN ĐỀ NGHỊ"]));
  }, [item]);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 overflow-hidden">
      <div className="bg-white w-full h-full overflow-auto print-container">
        <style>{`
          @media print {
            body * {
              visibility: hidden;
            }
            .print-container, .print-container * {
              visibility: visible;
            }
            .print-container {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              background: white;
            }
            .no-print {
              display: none !important;
              visibility: hidden !important;
            }
            .print-only {
              display: inline !important;
            }
            .print-page {
              width: 100%;
              padding: 40px;
              margin: 0;
              font-family: "Times New Roman", Times, serif;
              font-size: 14px;
            }
            .print-table {
              border-collapse: collapse;
            }
            .print-table img {
              max-width: 80px;
            }
            h2 {
              font-size: 18px !important;
              margin: 15px 0 10px 0 !important;
            }
            h5 {
              font-size: 15px !important;
              margin: 0 !important;
            }
            input[type="text"] {
              display: none !important;
            }
            @page {
              size: A4;
              margin: 1cm;
            }
          }

          @media screen {
            .print-page {
              width: 21cm;
              min-height: 29.7cm;
              padding: 40px;
              margin: 20px auto;
              background: white;
              box-shadow: 0 0 10px rgba(0,0,0,0.1);
              font-family: "Times New Roman", Times, serif;
              font-size: 14px;
            }
            .print-only {
              display: none !important;
            }
          }

          .print-table {
            width: 100%;
            margin-bottom: 8px;
            border-collapse: collapse;
          }

          .print-table td, .print-table th {
            padding: 0px 4px;
            font-size: 10.5px;
            vertical-align: middle;
            line-height: 1.1;
          }

          .info-table {
            width: 100%;
            margin-top: 15px;
          }

          .info-table td {
            padding: 5px 0;
            font-size: 14.5px;
            line-height: 1.6;
          }

          .signature-table {
            width: 100%;
            margin-top: 40px;
          }

          .signature-table td {
            padding: 5px;
            vertical-align: top;
          }
        `}</style>

        {/* Buttons - No Print */}
        <div className="no-print fixed bottom-5 right-5 flex gap-2 z-50">
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-lg flex items-center gap-2"
          >
            <Printer className="h-4 w-4" />
            In đề nghị
          </button>
          <button
            onClick={toggleBankAccount}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 shadow-lg"
          >
            Đổi TK
          </button>
          <button
            onClick={() => setShowSignature(!showSignature)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 shadow-lg"
          >
            {showSignature ? 'Ẩn CK' : 'Hiện CK'}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 shadow-lg flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Đóng
          </button>
        </div>

        {/* Print Content */}
        <div className="print-page">
          {/* Header - Compact 4 rows */}
          <table className="print-table" style={{ tableLayout: 'fixed' }}>
            <tbody>
              <tr>
                <td rowSpan={4} style={{ width: '80px', verticalAlign: 'top', paddingTop: '0' }}>
                  <img
                    src="https://rndwows.github.io/hcnswows/logowows.jpg"
                    alt="Logo"
                    style={{ width: '80px', marginTop: '-5px' }}
                  />
                </td>
                <td rowSpan={4} style={{ width: 'auto', textAlign: 'center', verticalAlign: 'middle', paddingLeft: '8px', paddingRight: '8px' }}>
                  <h5 style={{ fontWeight: 'bold', margin: '0', fontSize: '14px' }}>
                    CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS
                  </h5>
                </td>
                <td style={{ fontSize: '10.5px', width: '110px', whiteSpace: 'nowrap', padding: '0 4px', lineHeight: '1.1' }}>Mã hiệu:</td>
                <td style={{ fontSize: '10.5px', width: '130px', padding: '0 4px', lineHeight: '1.1' }}>WS-KD-QT02/BM05</td>
              </tr>
              <tr>
                <td style={{ fontSize: '10.5px', whiteSpace: 'nowrap', padding: '0 4px', lineHeight: '1.1' }}>Lần ban hành: 01</td>
                <td style={{ fontSize: '10.5px', padding: '0 4px', lineHeight: '1.1' }}>Hiệu chỉnh lần: 00</td>
              </tr>
              <tr>
                <td style={{ fontSize: '10.5px', whiteSpace: 'nowrap', padding: '0 4px', lineHeight: '1.1' }}>Ngày ban hành:</td>
                <td style={{ fontSize: '10.5px', padding: '0 4px', lineHeight: '1.1' }}>01/07/2024</td>
              </tr>
              <tr>
                <td style={{ fontSize: '10.5px', whiteSpace: 'nowrap', padding: '0 4px', lineHeight: '1.1' }}>Số:</td>
                <td style={{ fontSize: '10.5px', padding: '0 4px', lineHeight: '1.1' }}>
                  <span className="no-print">
                    DNTT-{kh?.["TÊN VIẾT TẮT"] || item["ID_KH_REF"]}-{dateStr}-
                    <input
                      type="text"
                      value={sequenceNumber}
                      onChange={(e) => setSequenceNumber(e.target.value)}
                      style={{ width: '35px', border: 'none', borderBottom: '1px solid black', textAlign: 'center', fontSize: '10.5px' }}
                      placeholder="000"
                    />
                  </span>
                  <span className="print-only" style={{ display: 'none' }}>
                    DNTT-{kh?.["TÊN VIẾT TẮT"] || item["ID_KH_REF"]}-{dateStr}-{sequenceNumber.padStart(3, '0')}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>

          <h2 style={{ textAlign: 'center', fontWeight: 'bold', textTransform: 'uppercase', marginTop: '10px' }}>
            ĐỀ NGHỊ THANH TOÁN
          </h2>

          <p style={{ fontStyle: 'italic', fontSize: '13.5px', marginTop: '10px', marginBottom: '15px' }}>
            Thành phố Hồ Chí Minh, Ngày {day} Tháng {month} Năm {year}
          </p>

          {/* Content */}
          <table className="info-table">
            <tbody>
              <tr>
                <td>Kính gửi: <strong>{kh?.["NGƯỜI ĐẠI DIỆN"] || ""}</strong></td>
              </tr>
              <tr>
                <td>Công ty: <strong>{kh?.["TÊN CÔNG TY"] || ""}</strong></td>
              </tr>
              <tr>
                <td>Địa chỉ liên hệ: <strong>{kh?.["ĐỊA CHỈ TRÊN HỢP ĐỒNG"] || ""}</strong></td>
              </tr>
              <tr>
                <td>MST: <strong>{kh?.["MÃ SỐ THUẾ"] || ""}</strong></td>
              </tr>
              <tr>
                <td>
                  Nội dung: <strong>Thanh toán lần {item["LẦN THANH TOÁN"]} - Hợp đồng số {item["SO_HD_REF"]}</strong>
                </td>
              </tr>
              <tr>
                <td>
                  Thay mặt Công Ty Cổ Phần Tập Đoàn Wows xin cảm ơn Quý công ty đã tin tưởng và sử dụng dịch vụ của chúng tôi.
                </td>
              </tr>
              <tr>
                <td>
                  Căn cứ theo nội dung hợp đồng đã ký, Quý công ty có trách nhiệm thanh toán đợt <strong>lần {item["LẦN THANH TOÁN"]}</strong> cho WOWS số tiền <strong>{formatCurrency(item["SỐ TIỀN ĐỀ NGHỊ"])}</strong>
                </td>
              </tr>
              <tr>
                <td>
                  <em>(Bằng chữ: <strong>{amountInWords}</strong>)</em>
                </td>
              </tr>
              <tr>
                <td>
                  Kính đề nghị Quý Công ty thanh toán trong vòng 03 (ba) ngày làm việc sau khi chúng tôi gửi Đề nghị thanh toán.
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 'bold', paddingTop: '10px' }}>
                  Vui lòng thanh toán bằng chuyển khoản qua số tài khoản sau:
                </td>
              </tr>
              <tr>
                <td>Số tài khoản: <strong>{currentAccount.accountNumber}</strong></td>
              </tr>
              <tr>
                <td>Chủ tài khoản: <strong>{currentAccount.accountHolder}</strong></td>
              </tr>
              <tr>
                <td>Ngân hàng thụ hưởng: <strong>{currentAccount.bank}</strong></td>
              </tr>
              <tr>
                <td style={{ paddingTop: '10px' }}>
                  Rất mong nhận được sự hợp tác của Quý Công ty.
                </td>
              </tr>
            </tbody>
          </table>

          {/* Signature */}
          <table className="signature-table">
            <tbody>
              <tr>
                <td style={{ width: '50%' }}></td>
                <td style={{ width: '50%', textAlign: 'center' }}>
                  <strong>CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</strong>
                </td>
              </tr>
              <tr>
                <td style={{ fontSize: '13px', verticalAlign: 'top' }}>
                  Nơi nhận<br />
                  Như trên<br />
                  Lưu VP.
                </td>
                <td style={{ textAlign: 'center' }}>
                  (Tổng Giám Đốc)
                  <div style={{ height: '100px', position: 'relative', margin: '10px 0' }}>
                    {showSignature && (
                      <img
                        src="https://rndwows.github.io/hcnswows/%E1%BA%A2nh1.png"
                        alt="Signature"
                        style={{ width: '150px', margin: '0 auto', display: 'block' }}
                      />
                    )}
                  </div>
                  <p style={{ fontWeight: 'bold', margin: '0' }}>BÀ ĐỖ THỊ KIM THỦY</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


/* ===================== DETAIL MODAL ===================== */
function DetailModal({ item, khtnList, phuLucList, hopDongList, onClose }) {
  const [showPrintModal, setShowPrintModal] = useState(false);
  const kh = useMemo(() => khtnList.find((x) => x["ID_KH"] === item["ID_KH_REF"]), [khtnList, item]);
  const pl = useMemo(() => phuLucList.find((x) => x["SỐ PHỤ LỤC"] === item["SỐ PHỤ LỤC_REF"]), [phuLucList, item]);
  const hd = useMemo(() => hopDongList.find((x) => x["SO_HD"] === item["SO_HD_REF"]), [hopDongList, item]);

  if (showPrintModal) {
    return (
      <PrintModal
        item={item}
        khtnList={khtnList}
        phuLucList={phuLucList}
        hopDongList={hopDongList}
        onClose={() => setShowPrintModal(false)}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[95vh]">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2 text-green-600" />
            Chi tiết đề nghị {item["SOPHIEU_DN"]}
          </h2>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Thông tin cơ bản */}
            <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-800/30 rounded-xl p-4 border border-green-200 dark:border-green-700">
              <div className="text-sm font-bold text-green-900 dark:text-green-100 mb-3">
                Thông tin đề nghị
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Số phiếu:</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">{item["SOPHIEU_DN"]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Ngày đề nghị:</span>
                  <span className="font-semibold">{formatDisplayDate(item["NGÀY ĐỀ NGHỊ"])}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Lần thanh toán:</span>
                  <span className="inline-block bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-full font-semibold text-xs">
                    Lần {item["LẦN THANH TOÁN"]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Tiền theo lần TT:</span>
                  <span className="font-semibold">{formatCurrency(item["SỐ TIỀN THEO LẦN THANH TOÁN"])}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Tiền đề nghị:</span>
                  <span className="font-bold text-green-700 dark:text-green-400">{formatCurrency(item["SỐ TIỀN ĐỀ NGHỊ"])}</span>
                </div>
              </div>
            </div>

            {/* Thông tin khách hàng */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-xl p-4 border border-blue-200 dark:border-blue-700">
              <div className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-3">
                Thông tin khách hàng
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Mã KH:</span>
                  <span className="font-semibold">{item["ID_KH_REF"]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Tên công ty:</span>
                  <span className="font-semibold text-right">{kh?.["TÊN CÔNG TY"] || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Tên viết tắt:</span>
                  <span className="font-semibold">{kh?.["TÊN VIẾT TẮT"] || "-"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Thông tin phụ lục & hợp đồng */}
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
            <div className="text-base font-semibold text-gray-800 dark:text-white mb-3">
              Thông tin phụ lục & hợp đồng
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Số PLHD:</span>
                <span className="ml-2 font-semibold text-blue-600 dark:text-blue-400">{item["SỐ PHỤ LỤC_REF"]}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Ngày PLHD:</span>
                <span className="ml-2 font-semibold">{formatDisplayDate(pl?.["NGÀY PHỤ LỤC"])}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Số HĐ:</span>
                <span className="ml-2 font-semibold text-purple-600 dark:text-purple-400">{item["SO_HD_REF"]}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Ngày HĐ:</span>
                <span className="ml-2 font-semibold">{formatDisplayDate(hd?.["NGÀY HỢP ĐỒNG"])}</span>
              </div>
              <div className="md:col-span-2">
                <span className="font-medium text-gray-600 dark:text-gray-400">Tổng tiền PLHD:</span>
                <span className="ml-2 font-bold text-green-700 dark:text-green-400">{formatCurrency(pl?.["TỔNG TIỀN"])}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setShowPrintModal(true)}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md text-sm font-medium flex items-center gap-2"
            >
              <Printer className="h-4 w-4" />
              In phiếu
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
