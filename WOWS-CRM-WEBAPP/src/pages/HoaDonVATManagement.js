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
  Eye,
  Plus,
  Trash,
  Edit2,
  Receipt,
  Upload,
  Image as ImageIcon,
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

/* ===================== MAIN PAGE: HÓA ĐƠN VAT ===================== */
export default function HoaDonVATManagement() {
  const [loading, setLoading] = useState(false);

  // master data
  const [hoaDonList, setHoaDonList] = useState([]);
  const [filteredList, setFilteredList] = useState([]);
  const [khtnList, setKhtnList] = useState([]);
  const [phuLucList, setPhuLucList] = useState([]);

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

  /* ---------- API LOADERS ---------- */
  const loadAllHoaDon = async () => {
    const res = await authUtils.apiRequest("HOADON_VAT", "Find", {});
    return res || [];
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [hd, khtn, pl] = await Promise.all([
        loadAllHoaDon(),
        authUtils.apiRequest("KHTN", "Find", {}),
        authUtils.apiRequest("PHULUC_HOPDONG", "Find", {}),
      ]);

      setHoaDonList(hd || []);
      setFilteredList(hd || []);
      setKhtnList(khtn || []);
      setPhuLucList(pl || []);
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
    let out = [...hoaDonList];
    const kw = (keyword || "").trim().toLowerCase();

    if (kw) {
      out = out.filter((row) =>
        Object.values(row).some((v) => String(v ?? "").toLowerCase().includes(kw))
      );
    }

    if (filters.idKh) out = out.filter((x) => x["ID_KH_REF"] === filters.idKh);

    if (filters.tuNgay)
      out = out.filter((x) => new Date(x["NGÀY HÓA ĐƠN"]) >= new Date(filters.tuNgay));
    if (filters.denNgay)
      out = out.filter((x) => new Date(x["NGÀY HÓA ĐƠN"]) <= new Date(filters.denNgay));

    setFilteredList(out);
    setCurrentPage(1);
  };

  useEffect(() => {
    applySearchFilter(search);
    // eslint-disable-next-line
  }, [filters, hoaDonList]);

  const debouncedSearch = useCallback(
    debounce((v) => applySearchFilter(v), 250),
    [hoaDonList, filters]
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

  const deleteHoaDon = async () => {
    if (!itemToDelete) return;

    setLoading(true);
    try {
      await authUtils.apiRequest("HOADON_VAT", "Delete", {
        Rows: [{ "SỐ HÓA ĐƠN": itemToDelete["SỐ HÓA ĐƠN"] }],
      });

      toast.success("Đã xóa hóa đơn VAT");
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 max-w-[1600px]">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 shadow-lg rounded-xl px-4 sm:px-5 py-3 sm:py-4 mb-3 sm:mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-2 rounded-xl shadow-lg">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                  Quản lý Hóa đơn VAT
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Tổng số: <span className="font-semibold text-orange-600">{filteredList.length}</span> hóa đơn
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all shadow-sm"
                onClick={loadAll}
                title="Làm mới"
              >
                <RefreshCw className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </button>
              <button
                onClick={openAdd}
                className="px-3 py-2 bg-gradient-to-r from-orange-600 to-orange-700 text-white rounded-lg hover:from-orange-700 hover:to-orange-800 shadow-md flex items-center text-sm font-medium"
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
              placeholder="Tìm kiếm (Số HĐ, KH, Phụ lục...)"
              className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white dark:bg-gray-800 dark:text-white text-sm shadow-sm"
            />
          </div>

          <button
            className="px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg flex items-center shadow-sm text-sm font-medium"
            onClick={() => setShowFilterPanel(!showFilterPanel)}
          >
            <Filter className="h-4 w-4 mr-1.5" />
            Lọc
          </button>
        </div>

        {/* Filter Panel */}
        {showFilterPanel && (
          <div className="mb-3 sm:mb-4 bg-white dark:bg-gray-800 p-3 sm:p-4 rounded-xl shadow-md">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
              <Filter className="h-4 w-4 mr-2 text-orange-600" />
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
              Danh sách Hóa đơn VAT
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
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Số HĐ
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Ngày HĐ
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Khách hàng
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Số PLHD
                    </th>
                    <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      Số tiền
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
                      const hasImage = row["HÌNH ẢNH"] && String(row["HÌNH ẢNH"]).trim().length > 0;

                      return (
                        <tr
                          key={row["SỐ HÓA ĐƠN"]}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                        >
                          <td className="px-3 py-2.5 whitespace-nowrap text-xs font-medium text-orange-700 dark:text-orange-400">
                            {row["SỐ HÓA ĐƠN"]}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                            <div className="flex items-center">
                              <Calendar className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                              {formatDisplayDate(row["NGÀY HÓA ĐƠN"])}
                            </div>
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

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs font-medium text-blue-700 dark:text-blue-400">
                            {row["SỐ PHỤ LỤC_REF"] || "-"}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right font-bold text-green-700 dark:text-green-400">
                            {formatCurrency(row["SỐ TIỀN HD"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-center">
                            {hasImage ? (
                              <div className="flex justify-center">
                                <ImageIcon className="h-4 w-4 text-blue-500" />
                              </div>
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
                                title="Sửa"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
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
                        colSpan={7}
                        className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400"
                      >
                        Không có hóa đơn VAT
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
                    className={`px-2 py-1 rounded-lg text-xs font-medium ${
                      currentPage === 1
                        ? "bg-gray-100 dark:bg-gray-700 text-gray-400"
                        : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600"
                    }`}
                  >
                    Đầu
                  </button>

                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className={`p-1 rounded-lg ${
                      currentPage === 1
                        ? "bg-gray-100 dark:bg-gray-700 text-gray-400"
                        : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600"
                    }`}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>

                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className={`p-1 rounded-lg ${
                      currentPage === totalPages
                        ? "bg-gray-100 dark:bg-gray-700 text-gray-400"
                        : "bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600"
                    }`}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className={`px-2 py-1 rounded-lg text-xs font-medium ${
                      currentPage === totalPages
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
              Xóa hóa đơn VAT <strong>{itemToDelete?.["SỐ HÓA ĐƠN"]}</strong>?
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
                onClick={deleteHoaDon}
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
function AddEditModal({ item, khtnList, phuLucList, onClose, onSave }) {
  const [loading, setLoading] = useState(false);
  const imageInputRef = useRef(null);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [formData, setFormData] = useState({
    "SỐ HÓA ĐƠN": item?.["SỐ HÓA ĐƠN"] || "",
    "NGÀY HÓA ĐƠN": item?.["NGÀY HÓA ĐƠN"]
      ? formatDate(item["NGÀY HÓA ĐƠN"])
      : formatDate(new Date()),
    "SỐ PHỤ LỤC_REF": item?.["SỐ PHỤ LỤC_REF"] || "",
    ID_KH_REF: item?.["ID_KH_REF"] || "",
    "SỐ TIỀN HD": item?.["SỐ TIỀN HD"] || "",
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
      !formData["SỐ HÓA ĐƠN"] ||
      !formData["NGÀY HÓA ĐƠN"] ||
      !formData.ID_KH_REF ||
      !formData["SỐ TIỀN HD"]
    ) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        "SỐ HÓA ĐƠN": formData["SỐ HÓA ĐƠN"],
        "NGÀY HÓA ĐƠN": formData["NGÀY HÓA ĐƠN"],
        "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC_REF"] || "",
        ID_KH_REF: formData.ID_KH_REF,
        "SỐ TIỀN HD": parseNumber(formData["SỐ TIỀN HD"]),
        "HÌNH ẢNH": uploadedImageIds.length > 0 ? uploadedImageIds.join(",") : "",
      };

      if (item) {
        await authUtils.apiRequest("HOADON_VAT", "Edit", {
          Rows: [payload],
        });
        toast.success("Đã cập nhật hóa đơn VAT");
      } else {
        await authUtils.apiRequest("HOADON_VAT", "Add", {
          Rows: [payload],
        });
        toast.success("Đã thêm hóa đơn VAT");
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
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[95vh]">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <Receipt className="h-5 w-5 mr-2 text-orange-600" />
            {item ? "Sửa" : "Thêm"} hóa đơn VAT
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
            {/* Số hóa đơn */}
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Số hóa đơn <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData["SỐ HÓA ĐƠN"]}
                onChange={(e) => setFormData({ ...formData, "SỐ HÓA ĐƠN": e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                placeholder="Nhập số hóa đơn"
                disabled={!!item}
              />
            </div>

            {/* Ngày hóa đơn */}
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                Ngày hóa đơn <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData["NGÀY HÓA ĐƠN"]}
                onChange={(e) => setFormData({ ...formData, "NGÀY HÓA ĐƠN": e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
              />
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
                })
              }
              options={khachHangOptions}
              styles={selectStyles}
              placeholder="-- Tìm và chọn khách hàng --"
              isClearable
              noOptionsMessage={() => "Không tìm thấy khách hàng"}
            />
          </div>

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

          {/* Số tiền */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
              Số tiền hóa đơn <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formData["SỐ TIỀN HD"]}
              onChange={(e) => setFormData({ ...formData, "SỐ TIỀN HD": e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
              placeholder="Nhập số tiền"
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
                  className="px-3 py-1.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition text-xs flex items-center disabled:opacity-50"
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
              className="px-4 py-2 bg-gradient-to-r from-orange-600 to-orange-700 text-white rounded-lg hover:from-orange-700 hover:to-orange-800 shadow-md text-sm font-medium disabled:opacity-50"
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
function DetailModal({ item, khtnList, phuLucList, onClose }) {
  const kh = useMemo(() => khtnList.find((x) => x["ID_KH"] === item["ID_KH_REF"]), [khtnList, item]);
  const pl = useMemo(
    () => phuLucList.find((x) => x["SỐ PHỤ LỤC"] === item["SỐ PHỤ LỤC_REF"]),
    [phuLucList, item]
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
            <FileText className="h-5 w-5 mr-2 text-orange-600" />
            Chi tiết hóa đơn VAT {item["SỐ HÓA ĐƠN"]}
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
            {/* Thông tin hóa đơn */}
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/30 dark:to-orange-800/30 rounded-xl p-4 border border-orange-200 dark:border-orange-700">
              <div className="text-sm font-bold text-orange-900 dark:text-orange-100 mb-3">
                Thông tin hóa đơn
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Số HĐ:</span>
                  <span className="font-semibold text-orange-600 dark:text-orange-400">
                    {item["SỐ HÓA ĐƠN"]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Ngày HĐ:</span>
                  <span className="font-semibold">{formatDisplayDate(item["NGÀY HÓA ĐƠN"])}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Số tiền:</span>
                  <span className="font-bold text-green-700 dark:text-green-400">
                    {formatCurrency(item["SỐ TIỀN HD"])}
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

          {/* Thông tin phụ lục */}
          {item["SỐ PHỤ LỤC_REF"] && (
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
              <div className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                Thông tin phụ lục hợp đồng
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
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
                <div className="md:col-span-2">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Tổng tiền PLHD:</span>
                  <span className="ml-2 font-bold text-green-700 dark:text-green-400">
                    {formatCurrency(pl?.["TỔNG TIỀN"])}
                  </span>
                </div>
              </div>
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
