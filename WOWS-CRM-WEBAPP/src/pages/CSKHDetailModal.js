import React, { useState, useEffect } from "react";
import { X, Building2, User, Calendar, MapPin, FileText, Image as ImageIcon, Package, ExternalLink, File, Link as LinkIcon } from "lucide-react";
import authUtils from "../utils/authUtils";
import { toast } from "react-toastify";

const CSKHDetailModal = ({ item, onClose, getCompanyName, getContactName }) => {
  const [dmhhList, setDmhhList] = useState([]);
  const [imageList, setImageList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load DMHH và IMAGE
  useEffect(() => {
    const loadData = async () => {
      try {
        const [dmhh, images] = await Promise.all([
          authUtils.apiRequest("DMHH", "Find", {}),
          authUtils.apiRequest("IMAGE", "Find", {})
        ]);
        setDmhhList(Array.isArray(dmhh) ? dmhh : []);
        setImageList(Array.isArray(images) ? images : []);
      } catch (e) {
        console.error("Error loading DMHH/IMAGE:", e);
        toast.error("Không thể tải dữ liệu DMHH/IMAGE");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Format date and datetime for display
  const formatDisplayDateTime = (value) => {
    if (!value) return "-";
    try {
      const d = new Date(value);
      if (isNaN(d.getTime())) return String(value);

      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");

      return `${day}/${month}/${year} ${hours}:${minutes}`;
    } catch (e) {
      return String(value);
    }
  };

  // Lấy tên sản phẩm/dịch vụ từ DMHH
  const getDmhhName = (ma) => {
    const item = dmhhList?.find(x => x["Ma_HHDV"] === ma);
    return item ? item["Ten_hang_hoa_Dich_vu"] : ma;
  };

  // Parse và hiển thị DỊCH VỤ QUAN TÂM
  const renderDichVuQuanTam = (value) => {
    if (!value) return <span className="text-gray-400">-</span>;
    const parts = String(value).split(",").map(s => s.trim()).filter(Boolean);
    if (parts.length === 0) return <span className="text-gray-400">-</span>;

    return (
      <div className="space-y-2">
        {parts.map((ma, idx) => {
          const dmhh = dmhhList?.find(x => x["Ma_HHDV"] === ma);
          return (
            <div key={idx} className="flex items-start gap-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <Package className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-blue-900 dark:text-blue-100">
                  {dmhh ? dmhh["Ten_hang_hoa_Dich_vu"] : ma}
                </div>
                <div className="text-[10px] text-blue-600 dark:text-blue-400">
                  Mã: {ma}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Parse và hiển thị HÌNH ẢNH
  const renderHinhAnh = (value) => {
    if (!value) {
      return (
        <div className="w-full h-48 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center text-gray-400">
          <div className="text-center">
            <ImageIcon className="h-10 w-10 mx-auto mb-2" />
            <div className="text-xs">Chưa có tệp đính kèm</div>
          </div>
        </div>
      );
    }

    const ids = String(value).split(",").map(s => s.trim()).filter(Boolean);
    if (ids.length === 0) {
      return (
        <div className="w-full h-48 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center text-gray-400">
          <div className="text-center">
            <ImageIcon className="h-10 w-10 mx-auto mb-2" />
            <div className="text-xs">Chưa có tệp đính kèm</div>
          </div>
        </div>
      );
    }

    const items = ids.map(id => imageList?.find(img => img["IDHINHANH"] === id)).filter(Boolean);

    return (
      <div className="space-y-3">
        {/* Hình ảnh */}
        {items.filter(img => img["HINHANH"]).length > 0 && (
          <div>
            <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-1">
              <ImageIcon className="h-3.5 w-3.5" />
              Hình ảnh ({items.filter(img => img["HINHANH"]).length})
            </div>
            <div className="grid grid-cols-2 gap-2">
              {items.filter(img => img["HINHANH"]).map((img, idx) => (
                <a
                  key={idx}
                  href={img["HINHANH"]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative block rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 hover:border-blue-500 transition-all"
                >
                  <img
                    src={img["HINHANH"]}
                    alt={`Ảnh ${idx + 1}`}
                    className="w-full h-32 object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center">
                    <ExternalLink className="h-5 w-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Files */}
        {items.filter(img => img["FILE"]).length > 0 && (
          <div>
            <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-1">
              <File className="h-3.5 w-3.5" />
              File đính kèm ({items.filter(img => img["FILE"]).length})
            </div>
            <div className="space-y-1.5">
              {items.filter(img => img["FILE"]).map((img, idx) => (
                <a
                  key={idx}
                  href={img["FILE"]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group"
                >
                  <File className="h-4 w-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-gray-700 dark:text-gray-300 truncate">
                      File {idx + 1}
                    </div>
                    <div className="text-[10px] text-gray-500 dark:text-gray-500 truncate">
                      {img["IDHINHANH"]}
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-gray-400 group-hover:text-blue-500 flex-shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Links */}
        {items.filter(img => img["LINK"]).length > 0 && (
          <div>
            <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-1">
              <LinkIcon className="h-3.5 w-3.5" />
              Liên kết ({items.filter(img => img["LINK"]).length})
            </div>
            <div className="space-y-1.5">
              {items.filter(img => img["LINK"]).map((img, idx) => (
                <a
                  key={idx}
                  href={img["LINK"]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors group"
                >
                  <LinkIcon className="h-4 w-4 text-blue-500 dark:text-blue-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-blue-700 dark:text-blue-300 truncate">
                      {img["LINK"]}
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-blue-400 group-hover:text-blue-600 flex-shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const Row = ({ label, value }) => (
    <div className="py-2.5 border-b border-gray-100 dark:border-gray-700">
      <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</div>
      <div className="text-sm text-gray-800 dark:text-gray-100 break-words">{value || "-"}</div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-5 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-800">
          <div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Chi tiết kế hoạch CSKH
            </h2>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5 font-medium">{item["ID_CSKH"]}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/50 dark:hover:bg-gray-700 transition-colors"
          >
            <X className="h-5 w-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Row 1: Thông tin KH + Lịch chăm sóc */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Thông tin KH */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
              <h3 className="text-sm font-bold text-blue-900 dark:text-blue-100 flex items-center mb-3 pb-2 border-b border-blue-200 dark:border-blue-800">
                <Building2 className="h-4 w-4 mr-2" />
                Thông tin khách hàng
              </h3>
              <Row label="Mã kế hoạch" value={item["ID_CSKH"]} />
              <Row label="Mã khách hàng" value={item["ID_KH_REF"]} />
              <Row label="Tên công ty" value={getCompanyName?.(item["ID_KH_REF"]) || ""} />
              <Row label="Mã người liên hệ" value={item["IDLH_REF"]} />
              <Row label="Người liên hệ" value={getContactName?.(item["IDLH_REF"]) || ""} />
            </div>

            {/* Lịch chăm sóc */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-900/20 dark:to-emerald-800/20 rounded-xl p-4 border border-green-200 dark:border-green-800">
              <h3 className="text-sm font-bold text-green-900 dark:text-green-100 flex items-center mb-3 pb-2 border-b border-green-200 dark:border-green-800">
                <Calendar className="h-4 w-4 mr-2" />
                Lịch chăm sóc
              </h3>
              <Row label="Phân loại KH" value={item["PHÂN LOẠI KH"]} />
              <Row label="Loại chăm sóc" value={item["LOẠI CHĂM SÓC"]} />
              <Row label="Ngày dự kiến" value={formatDisplayDateTime(item["NGÀY DỰ KIẾN"])} />
              <Row label="Dự kiến hoàn thành" value={formatDisplayDateTime(item["DỰ KIẾN HOÀN THÀNH"])} />
              <Row label="Ngày chăm thực tế" value={formatDisplayDateTime(item["NGÀY CHĂM THỰC TẾ"])} />
              <div className="py-2.5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Trạng thái</div>
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                  item["TRẠNG THÁI KH"] === "Hoàn thành"
                    ? "bg-green-100 text-green-800 dark:bg-green-800/30 dark:text-green-200"
                    : item["TRẠNG THÁI KH"] === "Đã báo cáo"
                    ? "bg-blue-100 text-blue-800 dark:bg-blue-800/30 dark:text-blue-200"
                    : "bg-yellow-100 text-yellow-800 dark:bg-yellow-800/30 dark:text-yellow-200"
                }`}>
                  {item["TRẠNG THÁI KH"] || "Chờ báo cáo"}
                </span>
              </div>
            </div>
          </div>

          {/* Row 2: Hình thức & địa điểm */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-100 dark:from-purple-900/20 dark:to-pink-800/20 rounded-xl p-4 border border-purple-200 dark:border-purple-800">
            <h3 className="text-sm font-bold text-purple-900 dark:text-purple-100 flex items-center mb-3 pb-2 border-b border-purple-200 dark:border-purple-800">
              <MapPin className="h-4 w-4 mr-2" />
              Hình thức & địa điểm
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-6">
              <Row label="Hình thức" value={item["HÌNH THỨC"]} />
              <Row label="Địa điểm" value={item["ĐỊA ĐIỂM"]} />
              <Row label="Người chăm sóc" value={item["NGƯỜI CHĂM SÓC"]} />
            </div>
          </div>

          {/* Row 3: Dịch vụ quan tâm */}
          <div className="bg-gradient-to-br from-orange-50 to-amber-100 dark:from-orange-900/20 dark:to-amber-800/20 rounded-xl p-4 border border-orange-200 dark:border-orange-800">
            <h3 className="text-sm font-bold text-orange-900 dark:text-orange-100 flex items-center mb-3 pb-2 border-b border-orange-200 dark:border-orange-800">
              <Package className="h-4 w-4 mr-2" />
              Dịch vụ quan tâm
            </h3>
            {loading ? (
              <div className="text-xs text-gray-500">Đang tải...</div>
            ) : (
              renderDichVuQuanTam(item["DỊCH VỤ QUAN TÂM"])
            )}
          </div>

          {/* Row 4: Nội dung trao đổi & ghi chú */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-teal-50 to-cyan-100 dark:from-teal-900/20 dark:to-cyan-800/20 rounded-xl p-4 border border-teal-200 dark:border-teal-800">
              <h3 className="text-sm font-bold text-teal-900 dark:text-teal-100 flex items-center mb-3 pb-2 border-b border-teal-200 dark:border-teal-800">
                <FileText className="h-4 w-4 mr-2" />
                Nội dung trao đổi
              </h3>
              <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                {item["NỘI DUNG TRAO ĐỔI"] || <span className="text-gray-400 italic">Chưa có nội dung</span>}
              </div>
            </div>

            <div className="bg-gradient-to-br from-yellow-50 to-orange-100 dark:from-yellow-900/20 dark:to-orange-800/20 rounded-xl p-4 border border-yellow-200 dark:border-yellow-800">
              <h3 className="text-sm font-bold text-yellow-900 dark:text-yellow-100 flex items-center mb-3 pb-2 border-b border-yellow-200 dark:border-yellow-800">
                <FileText className="h-4 w-4 mr-2" />
                Ghi chú nhu cầu
              </h3>
              <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                {item["GHI CHÚ NHU CẦU"] || <span className="text-gray-400 italic">Chưa có ghi chú</span>}
              </div>
            </div>
          </div>

          {/* Row 5: Hình ảnh & tài liệu đính kèm */}
          <div className="bg-gradient-to-br from-gray-50 to-slate-100 dark:from-gray-900/40 dark:to-slate-800/40 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
              <ImageIcon className="h-4 w-4 mr-2 text-indigo-600" />
              Tệp đính kèm
            </h3>
            {loading ? (
              <div className="text-xs text-gray-500">Đang tải...</div>
            ) : (
              renderHinhAnh(item["HÌNH ẢNH"])
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-800/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

export default CSKHDetailModal;
