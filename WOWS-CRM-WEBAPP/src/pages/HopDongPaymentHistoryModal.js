import React, { useEffect, useMemo, useState, useRef } from "react";
import {
  X,
  DollarSign,
  Plus,
  Edit2,
  Trash,
  Calendar,
  Landmark,
  Upload,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "react-toastify";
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

/* ===================== MAIN COMPONENT ===================== */
export default function HopDongPaymentHistoryModal({ hopDong, khtnList, taiKhoanList, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [paymentList, setPaymentList] = useState([]);
  const [phuLucList, setPhuLucList] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [imageList, setImageList] = useState([]);

  // Delete confirmation
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState(null);

  // Image viewer
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [viewingImages, setViewingImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Form data
  const imageInputRef = useRef(null);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [formData, setFormData] = useState({
    ID_KH_REF: hopDong?.["ID_KH_REF"] || "",
    "SỐ PHỤ LỤC_REF": "",
    SO_HD_REF: hopDong?.["SO_HD"] || "",
    "NGÀY THANH TOÁN": formatDate(new Date()),
    "LOẠI THANH TOÁN": "Thanh toán",
    "SỐ TIỀN THANH TOÁN": "",
    "TK NHẬN": "",
    "GHI CHÚ": "",
  });

  const [uploadedImageIds, setUploadedImageIds] = useState([]);
  const [reportImages, setReportImages] = useState([]);

  // Load payments and phu luc for this hop dong
  const loadPayments = async () => {
    setLoading(true);
    try {
      const [paymentsResponse, phuLucResponse, imageResponse] = await Promise.all([
        authUtils.apiRequest("LICHSU_THANHTOAN", "Find", {
          Properties: {
            Locale: "vi-VN",
            Timezone: "Asia/Ho_Chi_Minh",
            Selector: `Filter(LICHSU_THANHTOAN, [SO_HD_REF] = "${hopDong?.["SO_HD"]}")`,
          },
        }),
        authUtils.apiRequest("PHULUC_HOPDONG", "Find", {
          Properties: {
            Locale: "vi-VN",
            Timezone: "Asia/Ho_Chi_Minh",
            Selector: `Filter(PHULUC_HOPDONG, [SO_HD_REF] = "${hopDong?.["SO_HD"]}")`,
          },
        }),
        authUtils.apiRequest("IMAGE", "Find", {}),
      ]);

      setPaymentList(paymentsResponse || []);
      setPhuLucList(phuLucResponse || []);
      setImageList(imageResponse || []);
    } catch (e) {
      console.error(e);
      toast.error("Không thể tải dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hopDong) {
      loadPayments();
    }
    // eslint-disable-next-line
  }, [hopDong]);

  // Calculate total paid (Thanh toán = +, Hoàn tiền = -)
  const totalPaid = useMemo(() => {
    return paymentList.reduce((sum, p) => {
      const amount = parseNumber(p["SỐ TIỀN THANH TOÁN"]);
      if (p["LOẠI THANH TOÁN"] === "Hoàn tiền") {
        return sum - amount;
      }
      return sum + amount;
    }, 0);
  }, [paymentList]);

  // Get customer info
  const customer = useMemo(() => {
    return khtnList.find((kh) => kh["ID_KH"] === hopDong?.["ID_KH_REF"]);
  }, [khtnList, hopDong]);

  // Get account by number
  const taiKhoanBySoTK = useMemo(() => {
    const m = new Map();
    taiKhoanList.forEach((x) => m.set(x["SO_TK"], x));
    return m;
  }, [taiKhoanList]);

  // Get image by ID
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

  // Open Add Form
  const openAddForm = () => {
    setEditingPayment(null);
    setFormData({
      ID_KH_REF: hopDong?.["ID_KH_REF"] || "",
      "SỐ PHỤ LỤC_REF": "",
      SO_HD_REF: hopDong?.["SO_HD"] || "",
      "NGÀY THANH TOÁN": formatDate(new Date()),
      "LOẠI THANH TOÁN": "",
      "SỐ TIỀN THANH TOÁN": "",
      "TK NHẬN": "",
      "GHI CHÚ": "",
    });
    setUploadedImageIds([]);
    setReportImages([]);
    setShowForm(true);
  };

  // Open Edit Form
  const openEditForm = async (payment) => {
    setEditingPayment(payment);
    setFormData({
      ID_KH_REF: payment["ID_KH_REF"] || "",
      "SỐ PHỤ LỤC_REF": payment["SỐ PHỤ LỤC_REF"] || "",
      SO_HD_REF: payment["SO_HD_REF"] || "",
      "NGÀY THANH TOÁN": formatDate(payment["NGÀY THANH TOÁN"]),
      "LOẠI THANH TOÁN": payment["LOẠI THANH TOÁN"] || "",
      "SỐ TIỀN THANH TOÁN": payment["SỐ TIỀN THANH TOÁN"] || "",
      "TK NHẬN": payment["TK NHẬN"] || "",
      "GHI CHÚ": payment["GHI CHÚ"] || "",
    });

    // Load images
    try {
      const imageIdsStr = payment["HÌNH ẢNH"];
      if (imageIdsStr && typeof imageIdsStr === "string") {
        const ids = imageIdsStr.split(",").map((id) => id.trim()).filter(Boolean);
        if (ids.length > 0) {
          const response = await authUtils.apiRequest("IMAGE", "Find", {});
          const allImages = Array.isArray(response) ? response : [];
          const filteredImages = allImages.filter((img) => ids.includes(img.IDHINHANH));

          setUploadedImageIds(ids);
          setReportImages(filteredImages.map((img) => img.HINHANH).filter(Boolean));
        }
      }
    } catch (error) {
      console.error("Error fetching images:", error);
    }

    setShowForm(true);
  };

  // Close Form
  const closeForm = () => {
    setShowForm(false);
    setEditingPayment(null);
    setUploadedImageIds([]);
    setReportImages([]);
  };

  // Delete Payment
  const openDelete = (payment) => {
    setPaymentToDelete(payment);
    setShowDeleteConfirmation(true);
  };

  const deletePayment = async () => {
    if (!paymentToDelete) return;

    setLoading(true);
    try {
      await authUtils.apiRequest("LICHSU_THANHTOAN", "Delete", {
        Rows: [{ "MÃ LSTT": paymentToDelete["MÃ LSTT"] }],
      });

      toast.success("Đã xóa thanh toán");
      setShowDeleteConfirmation(false);
      setPaymentToDelete(null);
      await loadPayments();
      onSuccess && onSuccess();
    } catch (e) {
      console.error(e);
      toast.error("Không thể xóa: " + (e.message || ""));
    } finally {
      setLoading(false);
    }
  };

  // Upload images
  const handleMultipleImageUpload = async (files) => {
    if (!files || files.length === 0) return;

    setUploadingImages(true);
    const toastId = toast.loading(`Đang tải ${files.length} ảnh lên...`);

    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        if (!authUtils.validateImage || typeof authUtils.validateImage !== "function") {
          throw new Error("Chức năng validate ảnh chưa được cấu hình");
        }

        const validation = authUtils.validateImage(file);
        if (!validation.isValid) {
          throw new Error(validation.errors.join(", "));
        }

        return authUtils.uploadImage(file);
      });

      const results = await Promise.all(uploadPromises);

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

  // Save Payment
  const handleSave = async () => {
    // Validate
    if (
      !formData["NGÀY THANH TOÁN"] ||
      !formData["SỐ TIỀN THANH TOÁN"] ||
      !formData["TK NHẬN"]
    ) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc (Ngày, Số tiền, Tài khoản)");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        "MÃ LSTT": editingPayment?.["MÃ LSTT"] || `LSTT-${hopDong?.["SO_HD"]}-${Date.now()}`,
        ID_KH_REF: formData.ID_KH_REF,
        "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC_REF"] || "",
        SO_HD_REF: formData.SO_HD_REF,
        "NGÀY THANH TOÁN": formData["NGÀY THANH TOÁN"],
        "LOẠI THANH TOÁN": formData["LOẠI THANH TOÁN"],
        "SỐ TIỀN THANH TOÁN": parseNumber(formData["SỐ TIỀN THANH TOÁN"]),
        "TK NHẬN": formData["TK NHẬN"],
        "HÌNH ẢNH": uploadedImageIds.length > 0 ? uploadedImageIds.join(",") : "",
        "GHI CHÚ": formData["GHI CHÚ"],
      };

      if (editingPayment) {
        await authUtils.apiRequest("LICHSU_THANHTOAN", "Edit", {
          Rows: [payload],
        });
        toast.success("Đã cập nhật thanh toán");
      } else {
        await authUtils.apiRequest("LICHSU_THANHTOAN", "Add", {
          Rows: [payload],
        });
        toast.success("Đã thêm thanh toán");
      }

      closeForm();
      await loadPayments();
      onSuccess && onSuccess();
    } catch (e) {
      console.error(e);
      toast.error("Không thể lưu: " + (e.message || ""));
    } finally {
      setLoading(false);
    }
  };

  // Select options
  const phuLucOptions = useMemo(() => {
    return phuLucList.map((pl) => ({
      value: pl["SỐ PHỤ LỤC"],
      label: `${pl["SỐ PHỤ LỤC"]} - ${formatCurrency(pl["TỔNG TIỀN"])}`,
    }));
  }, [phuLucList]);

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

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
          <div>
            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
              <DollarSign className="h-5 w-5 mr-2 text-blue-600" />
              Quản lý thanh toán - {hopDong?.["SO_HD"]}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Khách hàng: <span className="font-semibold">{customer?.["TÊN CÔNG TY"]}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {!showForm ? (
            <>
              {/* Summary */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-800/30 rounded-xl p-4 mb-4 border border-green-200 dark:border-green-700">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      Tổng tiền đã thanh toán
                    </div>
                    <div className="text-2xl font-bold text-green-700 dark:text-green-400 mt-1">
                      {formatCurrency(totalPaid)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      Số lần thanh toán
                    </div>
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                      {paymentList.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Add button */}
              <div className="flex justify-end mb-3">
                <button
                  onClick={openAddForm}
                  className="px-3 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md flex items-center text-sm font-medium"
                >
                  <Plus className="h-4 w-4 mr-1.5" />
                  Thêm thanh toán
                </button>
              </div>

              {/* Payment List */}
              {loading ? (
                <div className="animate-pulse space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-14 bg-gray-100 dark:bg-gray-800 rounded-lg"></div>
                  ))}
                </div>
              ) : paymentList.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                          Mã LSTT
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                          Ngày TT
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                          Loại TT
                        </th>
                        <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                          Số tiền
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                          TK nhận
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
                      {paymentList.map((payment) => {
                        const tk = taiKhoanBySoTK.get(payment["TK NHẬN"]);
                        const images = getImagesForPayment(payment);

                        return (
                          <tr
                            key={payment["MÃ LSTT"]}
                            className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                          >
                            <td className="px-3 py-2.5 whitespace-nowrap text-xs font-medium text-gray-900 dark:text-white">
                              {payment["MÃ LSTT"]}
                            </td>

                            <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                              <div className="flex items-center">
                                <Calendar className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                                {formatDisplayDate(payment["NGÀY THANH TOÁN"])}
                              </div>
                            </td>

                            <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-700 dark:text-gray-200">
                              <span
                                className={`px-2 py-1 rounded-full ${
                                  payment["LOẠI THANH TOÁN"] === "Hoàn tiền"
                                    ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                                    : "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
                                }`}
                              >
                                {payment["LOẠI THANH TOÁN"] || "-"}
                              </span>
                            </td>

                            <td
                              className={`px-3 py-2.5 whitespace-nowrap text-xs text-right font-bold ${
                                payment["LOẠI THANH TOÁN"] === "Hoàn tiền"
                                  ? "text-red-700 dark:text-red-400"
                                  : "text-green-700 dark:text-green-400"
                              }`}
                            >
                              {formatCurrency(payment["SỐ TIỀN THANH TOÁN"])}
                            </td>

                            <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-200">
                              <div className="flex items-center">
                                <Landmark className="h-3.5 w-3.5 mr-1.5 text-blue-500" />
                                <span className="font-medium">{tk?.["TEN_TK"] || payment["TK NHẬN"]}</span>
                              </div>
                            </td>

                            <td className="px-3 py-2.5 text-center">
                              {images.length > 0 ? (
                                <button
                                  onClick={() => openImageViewer(payment)}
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
                                  onClick={() => openEditForm(payment)}
                                  className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg"
                                  title="Sửa"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </button>

                                <button
                                  onClick={() => openDelete(payment)}
                                  className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
                                  title="Xóa"
                                >
                                  <Trash className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <DollarSign className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Chưa có thanh toán nào. Nhấn "Thêm thanh toán" để bắt đầu.
                  </p>
                </div>
              )}
            </>
          ) : (
            /* Add/Edit Form */
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                  {editingPayment ? "Sửa thanh toán" : "Thêm thanh toán mới"}
                </h3>
                <button
                  onClick={closeForm}
                  className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Khách hàng (read-only) */}
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                    Khách hàng
                  </label>
                  <input
                    type="text"
                    value={`${formData.ID_KH_REF} - ${customer?.["TÊN CÔNG TY"] || ""}`}
                    readOnly
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-600 text-gray-800 dark:text-white text-sm"
                  />
                </div>

                {/* Số HĐ (read-only) */}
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

                {/* Số phụ lục */}
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                    Số phụ lục
                  </label>
                  <Select
                    value={phuLucOptions.find((opt) => opt.value === formData["SỐ PHỤ LỤC_REF"]) || null}
                    onChange={(selected) => setFormData({ ...formData, "SỐ PHỤ LỤC_REF": selected?.value || "" })}
                    options={phuLucOptions}
                    styles={selectStyles}
                    placeholder="-- Chọn phụ lục --"
                    isClearable
                    noOptionsMessage={() => "Không tìm thấy phụ lục"}
                  />
                </div>
              </div>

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

              {/* Form Actions */}
              <div className="flex justify-end gap-2 pt-4">
                <button
                  onClick={closeForm}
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
          )}
        </div>
      </div>

      {/* Delete Confirmation */}
      {showDeleteConfirmation && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-5">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">Xác nhận xóa</h2>
              <button
                onClick={() => {
                  setShowDeleteConfirmation(false);
                  setPaymentToDelete(null);
                }}
                className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-gray-700 dark:text-gray-200">
              Xóa thanh toán <strong>{paymentToDelete?.["MÃ LSTT"]}</strong>?
            </p>

            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => {
                  setShowDeleteConfirmation(false);
                  setPaymentToDelete(null);
                }}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
              >
                Hủy
              </button>
              <button
                onClick={deletePayment}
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
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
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
