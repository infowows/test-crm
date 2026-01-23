import React, { useMemo, useRef, useState } from "react";
import {
  X, Save, Upload, Image as ImageIcon, Calendar, FileText, AlertCircle, Trash2, FolderOpen, Link as LinkIcon,
  Building2, User, Package, Edit
} from "lucide-react";
import { toast } from "react-toastify";
import authUtils from "../utils/authUtils";

const UpdateResultCSKHModal = ({ plan, dmhhList, getCompanyName, getContactName, onClose, onSuccess }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState(() => ({
    "ID_CSKH": plan["ID_CSKH"],

    // fields cập nhật kết quả
    "NGÀY CHĂM THỰC TẾ": plan["NGÀY CHĂM THỰC TẾ"] || "",
    "NỘI DUNG TRAO ĐỔI": plan["NỘI DUNG TRAO ĐỔI"] || "",
    "GHI CHÚ NHU CẦU": plan["GHI CHÚ NHU CẦU"] || "",
    "TRẠNG THÁI KH": plan["TRẠNG THÁI KH"] || "Chờ báo cáo",
    "HÌNH ẢNH": plan["HÌNH ẢNH"] || ""
  }));

  // State cho upload nhiều ảnh, file, link
  const [reportImages, setReportImages] = useState([]);
  const [uploadedImageIds, setUploadedImageIds] = useState([]);
  const [reportFiles, setReportFiles] = useState([]);
  const [uploadedFileIds, setUploadedFileIds] = useState([]);
  const [reportLinks, setReportLinks] = useState([]);
  const [linkInput, setLinkInput] = useState('');

  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const canSave = useMemo(() => !!form["ID_CSKH"], [form]);

  const handleChange = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const getDmhhName = (ma) => {
    const item = dmhhList?.find(x => x["Ma_HHDV"] === ma);
    return item ? item["Ten_hang_hoa_Dich_vu"] : ma;
  };

  const prettyDmhh = (value) => {
    if (!value) return "";
    // DB có thể lưu "DV01, DV02"
    const parts = String(value).split(",").map(s => s.trim()).filter(Boolean);
    return parts.map(getDmhhName).join(", ");
  };

  // Render DỊCH VỤ QUAN TÂM với card đẹp hơn
  const renderDichVuQuanTam = (value) => {
    if (!value) return <span className="text-gray-400 italic">Chưa có dịch vụ</span>;
    const parts = String(value).split(",").map(s => s.trim()).filter(Boolean);
    if (parts.length === 0) return <span className="text-gray-400 italic">Chưa có dịch vụ</span>;

    return (
      <div className="flex flex-wrap gap-2">
        {parts.map((ma, idx) => {
          const dmhh = dmhhList?.find(x => x["Ma_HHDV"] === ma);
          return (
            <div key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-800">
              <Package className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
              <div className="flex flex-col">
                <span className="text-xs font-medium text-blue-900 dark:text-blue-100">
                  {dmhh ? dmhh["Ten_hang_hoa_Dich_vu"] : ma}
                </span>
                <span className="text-[10px] text-blue-600 dark:text-blue-400">
                  {ma}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Upload nhiều ảnh
  const handleReportImageUpload = async (files) => {
    if (!files || files.length === 0) return;

    try {
      const toastId = toast.loading(`Đang tải ${files.length} ảnh lên...`);
      const uploadPromises = Array.from(files).map(async (file) => {
        if (authUtils.validateImage && typeof authUtils.validateImage === 'function') {
          const validation = authUtils.validateImage(file);
          if (!validation.isValid) {
            throw new Error(validation.errors.join(', '));
          }
        }
        return authUtils.uploadImage(file);
      });

      const results = await Promise.all(uploadPromises);

      const imageRows = results.map((result, index) => ({
        IDHINHANH: `IMG${Date.now()}_${index}`,
        HINHANH: result.url
      }));

      await authUtils.apiRequest('IMAGE', 'Add', {
        "Rows": imageRows
      });

      const imageIds = imageRows.map(img => img.IDHINHANH);
      setUploadedImageIds(prev => [...prev, ...imageIds]);
      setReportImages(prev => [...prev, ...results.map(r => r.url)]);

      toast.update(toastId, {
        render: `Tải ${files.length} ảnh thành công`,
        type: "success",
        isLoading: false,
        autoClose: 2000
      });
    } catch (error) {
      console.error('Error uploading images:', error);
      toast.error('Lỗi khi tải ảnh: ' + error.message);
    }
  };

  const handleRemoveReportImage = (index) => {
    setReportImages(prev => prev.filter((_, i) => i !== index));
    setUploadedImageIds(prev => prev.filter((_, i) => i !== index));
  };

  // Upload nhiều file
  const handleReportFileUpload = async (files) => {
    if (!files || files.length === 0) return;

    try {
      const toastId = toast.loading(`Đang tải ${files.length} file lên...`);
      const uploadPromises = Array.from(files).map(async (file) => {
        return authUtils.uploadFile(file);
      });

      const results = await Promise.all(uploadPromises);

      const fileRows = results.map((result, index) => ({
        IDHINHANH: `FILE${Date.now()}_${index}`,
        FILE: result.url,
        HINHANH: '',
        LINK: ''
      }));

      await authUtils.apiRequest('IMAGE', 'Add', {
        "Rows": fileRows
      });

      const fileIds = fileRows.map(f => f.IDHINHANH);
      setUploadedFileIds(prev => [...prev, ...fileIds]);
      setReportFiles(prev => [...prev, ...results.map(r => ({
        url: r.url,
        name: r.metadata?.name || 'file',
        size: r.metadata?.size || 0,
        type: r.metadata?.type || ''
      }))]);

      toast.update(toastId, {
        render: `Tải ${files.length} file thành công`,
        type: "success",
        isLoading: false,
        autoClose: 2000
      });
    } catch (error) {
      console.error('Error uploading files:', error);
      toast.error('Lỗi khi tải file: ' + error.message);
    }
  };

  const handleRemoveReportFile = (index) => {
    setReportFiles(prev => prev.filter((_, i) => i !== index));
    setUploadedFileIds(prev => prev.filter((_, i) => i !== index));
  };

  // Thêm link
  const handleAddLink = () => {
    if (!linkInput.trim()) {
      toast.warning('Vui lòng nhập link');
      return;
    }

    // Validate URL
    try {
      new URL(linkInput);
    } catch {
      toast.error('Link không hợp lệ');
      return;
    }

    const newLink = {
      url: linkInput.trim(),
      addedAt: new Date().toISOString()
    };

    setReportLinks(prev => [...prev, newLink]);
    setLinkInput('');
    toast.success('Đã thêm link');
  };

  const handleRemoveLink = (index) => {
    setReportLinks(prev => prev.filter((_, i) => i !== index));
  };

  const save = async () => {
    if (!canSave) return toast.error("Thiếu ID_CSKH");

    setIsSubmitting(true);
    try {
      // Lưu links vào bảng IMAGE
      const linkRows = reportLinks.map((link, index) => ({
        IDHINHANH: `LINK${Date.now()}_${index}`,
        LINK: link.url,
        HINHANH: '',
        FILE: ''
      }));

      if (linkRows.length > 0) {
        await authUtils.apiRequest('IMAGE', 'Add', {
          "Rows": linkRows
        });
      }

      const linkIds = linkRows.map(l => l.IDHINHANH);
      const allMediaIds = [...uploadedImageIds, ...uploadedFileIds, ...linkIds];

      // Gửi thẳng value từ input (giống PlanCareModal)
      const rowToUpdate = {
        "ID_CSKH": form["ID_CSKH"],
        "NGÀY CHĂM THỰC TẾ": form["NGÀY CHĂM THỰC TẾ"] || "",
        "NỘI DUNG TRAO ĐỔI": form["NỘI DUNG TRAO ĐỔI"] || "",
        "GHI CHÚ NHU CẦU": form["GHI CHÚ NHU CẦU"] || "",
        "TRẠNG THÁI KH": form["TRẠNG THÁI KH"] || "Chờ báo cáo",
        "HÌNH ẢNH": allMediaIds.length > 0 ? allMediaIds.join(',') : ""
      };

      await authUtils.apiRequest("KEHOACH_CSKH", "Edit", {
        Rows: [rowToUpdate]
      });

      toast.success("Cập nhật kết quả CSKH thành công!");
      onSuccess && onSuccess();
      onClose && onClose();
    } catch (e) {
      console.error(e);
      toast.error("Không thể cập nhật kết quả CSKH: " + (e.message || ""));
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusOptions = ["Chờ báo cáo", "Đã báo cáo", "Hoàn thành", "Hủy"];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-5 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-gray-800 dark:to-gray-800">
          <div>
            <h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <Edit className="h-5 w-5 text-green-600" />
              Cập nhật kết quả CSKH
            </h2>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5 font-medium">
              {plan["ID_CSKH"]} — {getCompanyName?.(plan["ID_KH_REF"]) || plan["ID_KH_REF"]}
            </p>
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
          {/* Thông tin khách hàng */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-800/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
              <h3 className="text-sm font-bold text-blue-900 dark:text-blue-100 flex items-center mb-2 pb-2 border-b border-blue-200 dark:border-blue-800">
                <Building2 className="h-4 w-4 mr-2" />
                Thông tin khách hàng
              </h3>
              <div className="text-sm space-y-1">
                <div className="flex items-start gap-2">
                  <span className="text-blue-700 dark:text-blue-300 font-medium min-w-[100px]">Công ty:</span>
                  <span className="text-blue-900 dark:text-blue-100 font-semibold">
                    {getCompanyName?.(plan["ID_KH_REF"]) || plan["ID_KH_REF"]}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-blue-700 dark:text-blue-300 font-medium min-w-[100px]">Người liên hệ:</span>
                  <span className="text-blue-900 dark:text-blue-100">
                    {getContactName?.(plan["IDLH_REF"]) || plan["IDLH_REF"] || "-"}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-amber-100 dark:from-orange-900/20 dark:to-amber-800/20 rounded-xl p-4 border border-orange-200 dark:border-orange-800">
              <h3 className="text-sm font-bold text-orange-900 dark:text-orange-100 flex items-center mb-2 pb-2 border-b border-orange-200 dark:border-orange-800">
                <Package className="h-4 w-4 mr-2" />
                Dịch vụ quan tâm
              </h3>
              <div className="text-sm">
                {renderDichVuQuanTam(plan["DỊCH VỤ QUAN TÂM"])}
              </div>
            </div>
          </div>

          {/* Form fields */}
          <div className="bg-gradient-to-br from-gray-50 to-slate-100 dark:from-gray-900/40 dark:to-slate-800/40 rounded-xl p-4 border border-gray-200 dark:border-gray-700 space-y-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center mb-1">
              <Calendar className="h-4 w-4 mr-2 text-gray-600" />
              Thông tin cập nhật
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  Ngày chăm thực tế
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="datetime-local"
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    value={form["NGÀY CHĂM THỰC TẾ"]}
                    onChange={(e) => handleChange("NGÀY CHĂM THỰC TẾ", e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  Trạng thái
                </label>
                <select
                  className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  value={form["TRẠNG THÁI KH"]}
                  onChange={(e) => handleChange("TRẠNG THÁI KH", e.target.value)}
                >
                  {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                Nội dung trao đổi
              </label>
              <div className="relative">
                <FileText className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <textarea
                  rows={4}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white resize-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  value={form["NỘI DUNG TRAO ĐỔI"]}
                  onChange={(e) => handleChange("NỘI DUNG TRAO ĐỔI", e.target.value)}
                  placeholder="Tóm tắt nội dung trao đổi, kết quả, next-step..."
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                Ghi chú nhu cầu
              </label>
              <textarea
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white resize-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                value={form["GHI CHÚ NHU CẦU"]}
                onChange={(e) => handleChange("GHI CHÚ NHU CẦU", e.target.value)}
                placeholder="Ghi chú về nhu cầu của khách hàng..."
              />
            </div>
          </div>

          {/* Upload nhiều ảnh, file, link */}
          <div className="bg-gradient-to-br from-indigo-50 to-purple-100 dark:from-indigo-900/20 dark:to-purple-800/20 rounded-xl p-4 border border-indigo-200 dark:border-indigo-800 space-y-4">
            <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-100 flex items-center mb-1">
              <Upload className="h-4 w-4 mr-2" />
              Tệp đính kèm
            </h3>

            {/* Upload Ảnh */}
            <div>
              <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300 mb-2 block flex items-center">
                <ImageIcon className="w-4 h-4 mr-1.5" />
                Hình ảnh
              </label>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleReportImageUpload(e.target.files)}
              />
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-lg flex items-center text-sm font-medium transition-all shadow-sm"
              >
                <Upload className="h-4 w-4 mr-2" />
                Chọn ảnh
              </button>

              {reportImages.length > 0 && (
                <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2">
                  {reportImages.map((url, idx) => (
                    <div key={idx} className="relative group">
                      <img
                        src={url}
                        alt={`Ảnh ${idx + 1}`}
                        className="w-full h-24 object-cover rounded-lg border-2 border-indigo-200 dark:border-indigo-700"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveReportImage(idx)}
                        className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <div className="absolute bottom-1 left-1 bg-indigo-600 bg-opacity-90 text-white px-2 py-0.5 rounded text-xs font-semibold">
                        {idx + 1}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upload File */}
            <div>
              <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300 mb-2 block flex items-center">
                <FileText className="w-4 h-4 mr-1.5" />
                Tài liệu
              </label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => handleReportFileUpload(e.target.files)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg flex items-center text-sm font-medium transition-all shadow-sm"
              >
                <Upload className="h-4 w-4 mr-2" />
                Chọn file
              </button>

              {reportFiles.length > 0 && (
                <div className="mt-3 space-y-2">
                  {reportFiles.map((file, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-white dark:bg-gray-800/50 p-2.5 rounded-lg border-2 border-blue-200 dark:border-blue-700 hover:border-blue-400 transition-colors">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                        <span className="text-sm text-gray-700 dark:text-gray-300 truncate font-medium">
                          {file.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveReportFile(idx)}
                        className="ml-2 text-red-600 hover:text-red-700 flex-shrink-0 p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Thêm Link */}
            <div>
              <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300 mb-2 block flex items-center">
                <LinkIcon className="w-4 h-4 mr-1.5" />
                Liên kết
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://example.com"
                  className="flex-1 px-3 py-2.5 border-2 border-purple-200 dark:border-purple-700 rounded-lg dark:bg-gray-700 dark:text-white text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddLink()}
                />
                <button
                  type="button"
                  onClick={handleAddLink}
                  className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white rounded-lg flex items-center text-sm font-medium transition-all shadow-sm"
                >
                  <FolderOpen className="h-4 w-4 mr-2" />
                  Thêm
                </button>
              </div>

              {reportLinks.length > 0 && (
                <div className="mt-3 space-y-2">
                  {reportLinks.map((link, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-white dark:bg-gray-800/50 p-2.5 rounded-lg border-2 border-purple-200 dark:border-purple-700 hover:border-purple-400 transition-colors">
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 flex-1 min-w-0 text-purple-600 hover:text-purple-700 dark:text-purple-400"
                      >
                        <LinkIcon className="w-4 h-4 flex-shrink-0" />
                        <span className="text-sm truncate font-medium">{link.url}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemoveLink(idx)}
                        className="ml-2 text-red-600 hover:text-red-700 flex-shrink-0 p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Thông báo */}
            <div className="bg-yellow-50 dark:bg-yellow-900/30 border-2 border-yellow-200 dark:border-yellow-800 rounded-lg p-3 text-xs text-yellow-800 dark:text-yellow-200 flex gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                Tất cả media (ảnh, file, link) sẽ được lưu vào bảng <strong>IMAGE</strong> và ID được lưu vào cột <strong>HÌNH ẢNH</strong> (ngăn cách bởi dấu phẩy).
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-5 bg-gray-50 dark:bg-gray-800/50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 border-2 border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
            disabled={isSubmitting}
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={save}
            className="px-5 py-2.5 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-lg text-sm font-semibold flex items-center shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            disabled={isSubmitting}
          >
            <Save className="h-4 w-4 mr-2" />
            {isSubmitting ? "Đang lưu..." : "Lưu kết quả"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UpdateResultCSKHModal;
