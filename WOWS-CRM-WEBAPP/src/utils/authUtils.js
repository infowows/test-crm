// src/utils/authUtils.js
import config from "../config/config";
import { storage } from "../firebaseConfig";
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";

class AuthUtils {
  // ==================== API REQUESTS ====================

  async apiRequest(tableName, action, data, select = {}) {
    try {
      const requestUrl = `${config.API_URL}/${tableName}/Action`;
      const requestBody = {
        Action: action,
        select,
        ...data,
      };

      const response = await fetch(requestUrl, {
        method: "POST",
        headers: {
          ApplicationAccessKey: config.ACCESS_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const responseData = await response.json();

      if (!response.ok) throw new Error("Network response was not ok");
      return responseData;
    } catch (error) {
      console.error(`API Error: ${error.message}`);
      throw error;
    }
  }

  // ==================== AUTHENTICATION ====================

  saveReturnUrl(url) {
    if (url && !url.includes("/login")) {
      localStorage.setItem("returnUrl", url);
    }
  }

  getAndClearReturnUrl() {
    const returnUrl = localStorage.getItem("returnUrl");
    localStorage.removeItem("returnUrl");
    return returnUrl || config.ROUTES.DASHBOARD;
  }

  saveAuthData(userData) {
    const now = new Date();
    const expiryTime = new Date(now.getTime() + config.AUTH.TOKEN_DURATION);

    localStorage.setItem(
      config.AUTH.TOKEN_KEY,
      "Bearer " + Math.random().toString(36).substring(7),
    );
    localStorage.setItem(config.AUTH.USER_DATA_KEY, JSON.stringify(userData));
    localStorage.setItem(
      config.AUTH.TOKEN_EXPIRY_KEY,
      expiryTime.toISOString(),
    );
  }

  getUserData() {
    const userData = localStorage.getItem(config.AUTH.USER_DATA_KEY);
    return userData ? JSON.parse(userData) : null;
  }

  isAuthenticated(currentPath) {
    const token = localStorage.getItem(config.AUTH.TOKEN_KEY);
    const expiryTime = localStorage.getItem(config.AUTH.TOKEN_EXPIRY_KEY);
    const userData = localStorage.getItem(config.AUTH.USER_DATA_KEY);

    if (!token || !expiryTime || !userData) {
      if (currentPath) {
        this.saveReturnUrl(currentPath);
      }
      return false;
    }

    if (new Date() > new Date(expiryTime)) {
      this.clearAuthData();
      if (currentPath) {
        this.saveReturnUrl(currentPath);
      }
      return false;
    }

    return true;
  }

  clearAuthData() {
    localStorage.removeItem(config.AUTH.TOKEN_KEY);
    localStorage.removeItem(config.AUTH.USER_DATA_KEY);
    localStorage.removeItem(config.AUTH.TOKEN_EXPIRY_KEY);
    localStorage.removeItem("returnUrl");
  }

  async login(username, password) {
    if (!username || !password) {
      throw new Error("Vui lòng nhập đầy đủ thông tin đăng nhập!");
    }

    const result = await this.apiRequest("DSNV", "Find", {
      Properties: {
        Selector: `Filter(DSNV, and( [username] = "${username}" , [password] = "${password}"))`,
      },
    });

    if (result && Array.isArray(result) && result.length === 1) {
      const user = result[0];
      if (user.password === password) {
        this.saveAuthData(user);
        return user;
      }
    }
    throw new Error("Tên đăng nhập hoặc mật khẩu không đúng!");
  }

  logout() {
    this.clearAuthData();
    return config.ROUTES.LOGIN;
  }

  // ==================== FILE TYPE DETECTION ====================

  /**
   * Phát hiện loại file (ảnh, video, văn bản)
   */
  detectFileType(file) {
    const imageTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "image/svg+xml",
      "image/bmp",
      "image/tiff",
    ];

    const videoTypes = [
      "video/mp4",
      "video/avi",
      "video/mov",
      "video/wmv",
      "video/flv",
      "video/mkv",
    ];

    const documentTypes = [
      "application/msword", // .doc
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
      "application/vnd.ms-excel", // .xls
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
      "application/pdf",
      "text/plain",
      "application/vnd.ms-powerpoint", // .ppt
      "application/vnd.openxmlformats-officedocument.presentationml.presentation", // .pptx
    ];

    // Kiểm tra theo MIME type
    if (imageTypes.includes(file.type)) {
      return "image";
    } else if (videoTypes.includes(file.type)) {
      return "video";
    } else if (documentTypes.includes(file.type)) {
      return "document";
    }

    // Kiểm tra theo extension nếu MIME type không rõ
    const extension = file.name.toLowerCase().split(".").pop();
    const imageExts = [
      "jpg",
      "jpeg",
      "png",
      "gif",
      "webp",
      "svg",
      "bmp",
      "tiff",
    ];
    const videoExts = ["mp4", "avi", "mov", "wmv", "flv", "mkv"];
    const docExts = ["doc", "docx", "xls", "xlsx", "pdf", "txt", "ppt", "pptx"];

    if (imageExts.includes(extension)) return "image";
    if (videoExts.includes(extension)) return "video";
    if (docExts.includes(extension)) return "document";

    return "unknown";
  }

  // ==================== MAIN UPLOAD FUNCTION ====================

  /**
   * Upload file (tự động chọn Cloudinary hoặc Firebase)
   */
  async uploadFile(file) {
    if (!file) {
      throw new Error("Không tìm thấy file");
    }

    const fileType = this.detectFileType(file);
    console.log("🔍 Detected file type:", fileType, "|", file.name);

    // ✅ ẢNH/VIDEO → CLOUDINARY
    if (fileType === "image" || fileType === "video") {
      console.log("📤 Uploading to Cloudinary...");
      return await this.uploadToCloudinary(file);
    }

    // ✅ FILE VĂN BẢN → FIREBASE
    if (fileType === "document") {
      console.log("📤 Uploading to Firebase Storage...");
      return await this.uploadToFirebase(file);
    }

    // ✅ FILE KHÔNG XÁC ĐỊNH → FIREBASE (an toàn hơn)
    console.log("⚠️ Unknown file type, uploading to Firebase...");
    return await this.uploadToFirebase(file);
  }

  // ==================== CLOUDINARY UPLOAD ====================

  /**
   * Upload lên Cloudinary (cho ảnh/video)
   */
  async uploadToCloudinary(file) {
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error(
        `File "${file.name}" quá lớn (${(file.size / 1024 / 1024).toFixed(2)} MB). Tối đa 10MB cho Cloudinary`,
      );
    }

    try {
      console.log("☁️ [Cloudinary] Starting upload:", {
        name: file.name,
        size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
        type: file.type,
      });

      // Convert to Base64
      const base64File = await this.getFileAsBase64(file);

      // Cloudinary config
      const CLOUDINARY_CLOUD_NAME = config.CLOUD_NAME || "drvi2epnk";
      const CLOUDINARY_UPLOAD_PRESET =
        config.UPLOAD_PRESET || "upload_anh_quanlythietbi";

      // Prepare FormData
      const formData = new FormData();
      formData.append("file", base64File);
      formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
      formData.append("resource_type", "auto");

      // Upload
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`,
        {
          method: "POST",
          body: formData,
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          `Cloudinary upload failed: ${errorData.error?.message || response.status}`,
        );
      }

      const data = await response.json();

      if (!data.secure_url) {
        throw new Error("Cloudinary không trả về URL");
      }

      console.log("✅ [Cloudinary] Upload success:", data.secure_url);

      return {
        success: true,
        url: data.secure_url,
        public_id: data.public_id,
        service: "cloudinary",
        metadata: {
          name: file.name,
          size: data.bytes,
          format: data.format,
          type: file.type,
          width: data.width,
          height: data.height,
        },
      };
    } catch (error) {
      console.error("❌ [Cloudinary] Upload failed:", error);
      throw new Error(`Lỗi upload Cloudinary: ${error.message}`);
    }
  }

  // ==================== FIREBASE UPLOAD ====================

  // ==================== FIREBASE UPLOAD ====================

  /**
   * Upload lên Firebase Storage (cho file văn bản)
   */
  async uploadToFirebase(file) {
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      throw new Error(
        `File "${file.name}" quá lớn (${(file.size / 1024 / 1024).toFixed(2)} MB). Tối đa 50MB cho Firebase`,
      );
    }

    try {
      console.log("🔥 [Firebase] Starting upload:", {
        name: file.name,
        size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
        type: file.type,
      });

      // ✅ CHUẨN HÓA TÊN FILE
      const sanitizeFileName = (fileName) => {
        const lastDotIndex = fileName.lastIndexOf(".");
        const baseName = fileName.substring(0, lastDotIndex);
        const extension = fileName.substring(lastDotIndex);

        const cleanBaseName = baseName
          .replace(/\s+/g, "_") // Thay khoảng trắng bằng _
          .replace(/[()]/g, "") // Loại bỏ dấu ngoặc ()
          .replace(/[^\w\-_.]/g, "") // Chỉ giữ chữ, số, -, _, .
          .replace(/_+/g, "_") // Gộp nhiều _ thành 1
          .replace(/^_|_$/g, ""); // Xóa _ ở đầu/cuối

        return `${cleanBaseName}${extension}`;
      };

      const originalFileName = sanitizeFileName(file.name);

      // ✅ KIỂM TRA FILE ĐÃ TỒN TẠI - TỰ ĐỘNG THÊM SỐ
      let fileName = originalFileName;
      let counter = 1;
      let uniqueFileName = `uploads/${fileName}`;

      while (true) {
        try {
          const testRef = ref(storage, uniqueFileName);
          await getDownloadURL(testRef);

          // File tồn tại, thử tên khác
          const lastDotIndex = originalFileName.lastIndexOf(".");
          const baseName = originalFileName.substring(0, lastDotIndex);
          const extension = originalFileName.substring(lastDotIndex);

          fileName = `${baseName}_${counter}${extension}`;
          uniqueFileName = `uploads/${fileName}`;
          counter++;
        } catch (error) {
          // File không tồn tại, dùng tên này
          break;
        }
      }

      console.log("🔥 [Firebase] Final upload path:", uniqueFileName);

      // Tạo storage reference
      const storageRef = ref(storage, uniqueFileName);

      // Upload file
      const uploadTask = uploadBytesResumable(storageRef, file);

      return new Promise((resolve, reject) => {
        uploadTask.on(
          "state_changed",
          (snapshot) => {
            const progress =
              (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            console.log(
              `🔥 [Firebase] Upload progress: ${progress.toFixed(0)}%`,
            );
          },
          (error) => {
            console.error("❌ [Firebase] Upload failed:", error);
            let errorMessage = "Lỗi không xác định";

            switch (error.code) {
              case "storage/unauthorized":
                errorMessage =
                  "Không có quyền upload. Kiểm tra Firebase Storage Rules.";
                break;
              case "storage/canceled":
                errorMessage = "Upload bị hủy";
                break;
              case "storage/unknown":
                errorMessage = "Lỗi không xác định từ Firebase";
                break;
              default:
                errorMessage = error.message;
            }

            reject(new Error(`Lỗi upload Firebase: ${errorMessage}`));
          },
          async () => {
            try {
              const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

              console.log("✅ [Firebase] Upload success:", downloadURL);

              resolve({
                success: true,
                url: downloadURL,
                path: uniqueFileName,
                service: "firebase",
                metadata: {
                  name: fileName, // ← TÊN ĐÃ XỬ LÝ
                  originalName: file.name, // ← TÊN GỐC
                  size: file.size,
                  type: file.type,
                  extension: fileName.substring(fileName.lastIndexOf(".")),
                  uploadedAt: new Date().toISOString(),
                },
              });
            } catch (error) {
              console.error("❌ [Firebase] Cannot get download URL:", error);
              reject(new Error("Không thể lấy URL file"));
            }
          },
        );
      });
    } catch (error) {
      console.error("❌ [Firebase] Upload failed:", error);
      throw new Error(`Lỗi upload Firebase: ${error.message}`);
    }
  }

  // ==================== DELETE FILE ====================

  /**
   * Xóa file (hỗ trợ cả Cloudinary và Firebase)
   */
  async deleteFile(fileUrl, service = "auto") {
    if (!fileUrl) {
      console.warn("⚠️ No file URL provided for deletion");
      return;
    }

    try {
      // Tự động phát hiện service
      if (service === "auto") {
        if (fileUrl.includes("cloudinary.com")) {
          service = "cloudinary";
        } else if (fileUrl.includes("firebasestorage.googleapis.com")) {
          service = "firebase";
        } else {
          console.warn("⚠️ Cannot detect file service from URL:", fileUrl);
          return;
        }
      }

      if (service === "firebase") {
        console.log("🔥 [Firebase] Deleting file:", fileUrl);

        // Extract path from URL
        const url = new URL(fileUrl);
        const pathMatch = url.pathname.match(/\/o\/(.+?)\?/);

        if (pathMatch && pathMatch[1]) {
          const filePath = decodeURIComponent(pathMatch[1]);
          const fileRef = ref(storage, filePath);
          await deleteObject(fileRef);
          console.log("✅ [Firebase] File deleted successfully");
        } else {
          console.error("❌ [Firebase] Cannot extract file path from URL");
        }
      } else if (service === "cloudinary") {
        console.log("☁️ [Cloudinary] Deleting file:", fileUrl);
        console.warn(
          "⚠️ Cloudinary deletion requires backend API with API Secret",
        );
        console.warn(
          "⚠️ File will remain in Cloudinary. Implement backend deletion if needed.",
        );
      }
    } catch (error) {
      console.error("❌ Delete file failed:", error);
      // Không throw error để không làm gián đoạn flow
    }
  }

  // ==================== LEGACY FUNCTIONS (BACKWARD COMPATIBILITY) ====================

  /**
   * Upload image (legacy - redirects to uploadFile)
   * @deprecated Use uploadFile() instead
   */
  async uploadImage(file) {
    console.warn("⚠️ uploadImage() is deprecated. Use uploadFile() instead.");
    return await this.uploadFile(file);
  }

  // ==================== HELPER FUNCTIONS ====================

  /**
   * Convert file to Base64
   */
  async getFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = (error) => {
        console.error("❌ Error reading file:", error);
        reject(new Error("Không thể đọc file"));
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Convert image to Base64 (alias for backward compatibility)
   */
  async getImageAsBase64(file) {
    return await this.getFileAsBase64(file);
  }

  /**
   * Validate image (legacy - now validates all file types)
   */
  validateImage(file) {
    const errors = [];

    if (!file) {
      errors.push("Không tìm thấy file");
      return { isValid: false, errors };
    }

    // Check if config exists
    if (config.UPLOAD) {
      if (file.size > config.UPLOAD.MAX_SIZE) {
        errors.push(
          `Kích thước file không được vượt quá ${config.UPLOAD.MAX_SIZE / 1024 / 1024}MB`,
        );
      }

      if (
        config.UPLOAD.ALLOWED_TYPES &&
        !config.UPLOAD.ALLOWED_TYPES.includes(file.type)
      ) {
        errors.push("Định dạng file không được hỗ trợ");
      }
    } else {
      // Default validation if config not available
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        errors.push("Kích thước file không được vượt quá 10MB");
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Format file size
   */
  formatFileSize(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  }

  /**
   * Validate file type
   */
  validateFileType(file, allowedTypes = []) {
    if (allowedTypes.length === 0) return true;

    const fileType = this.detectFileType(file);
    return allowedTypes.includes(fileType);
  }

  /**
   * Validate file size
   */
  validateFileSize(file, maxSizeMB = 50) {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return file.size <= maxSizeBytes;
  }

  /**
   * Get file extension
   */
  getFileExtension(filename) {
    return filename.substring(filename.lastIndexOf(".")).toLowerCase();
  }

  /**
   * Check if file is image
   */
  isImage(file) {
    return this.detectFileType(file) === "image";
  }

  /**
   * Check if file is video
   */
  isVideo(file) {
    return this.detectFileType(file) === "video";
  }

  /**
   * Check if file is document
   */
  isDocument(file) {
    return this.detectFileType(file) === "document";
  }

  // ==================== MENU ICON MANAGEMENT ====================

  /**
   * Validate icon image
   * @param {File} file - File to validate
   * @returns {Object} - {isValid: boolean, errors: string[]}
   */
  validateIconImage(file) {
    const errors = [];
    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/svg+xml",
    ];
    const maxSize = 1; // 1MB

    if (!file) {
      errors.push("Không tìm thấy file");
      return { isValid: false, errors };
    }

    if (!allowedTypes.includes(file.type)) {
      errors.push("Chỉ chấp nhận file PNG, JPG, SVG");
    }

    if (file.size > maxSize * 1024 * 1024) {
      errors.push(`Kích thước tối đa ${maxSize}MB`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Upload menu icon to Cloudinary and save to database
   * @param {File} file - Icon file to upload
   * @param {string} menuId - Menu ID from menuConfig
   * @returns {Promise<Object>} - Upload result with URL
   */
  async uploadMenuIcon(file, menuId) {
    // Validate
    const validation = this.validateIconImage(file);
    if (!validation.isValid) {
      throw new Error(validation.errors.join(", "));
    }

    try {
      // Upload to Cloudinary
      const result = await this.uploadFile(file);

      if (result && result.success && result.url) {
        // Save to database
        const user = this.getUserData();
        await this.apiRequest("MENU_ICONS", "Add", {
          Rows: [
            {
              menu_id: menuId,
              icon_url: result.url,
              uploaded_by: user?.username || "Unknown",
              upload_date: new Date().toISOString(),
            },
          ],
        });

        return result;
      }

      throw new Error("Upload failed");
    } catch (error) {
      console.error("Error uploading menu icon:", error);
      throw error;
    }
  }

  /**
   * Load all custom icons from database
   * @returns {Promise<Object>} - Object mapping menu_id to icon_url
   */
  async loadCustomIcons() {
    try {
      const result = await this.apiRequest("MENU_ICONS", "Find", {});

      // Convert array to object for easy lookup
      const iconsMap = {};
      if (result && Array.isArray(result)) {
        result.forEach((item) => {
          iconsMap[item.menu_id] = item.icon_url;
        });
      }

      return iconsMap;
    } catch (error) {
      console.error("Error loading custom icons:", error);
      return {};
    }
  }

  /**
   * Delete custom icon
   * @param {string} menuId - Menu ID to delete icon for
   * @returns {Promise<void>}
   */
  async deleteMenuIcon(menuId) {
    try {
      await this.apiRequest("MENU_ICONS", "Delete", {
        Rows: [{ menu_id: menuId }],
      });
    } catch (error) {
      console.error("Error deleting menu icon:", error);
      throw error;
    }
  }
}

export default new AuthUtils();
