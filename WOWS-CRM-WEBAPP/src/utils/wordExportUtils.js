// wordExportUtils.js

import Docxtemplater from 'docxtemplater';
import PizZip from 'pizzip';
import { saveAs } from 'file-saver';

/**
 * Load template file from public folder
 */
const loadTemplate = async (templatePath) => {
    try {
        const response = await fetch(templatePath);
        if (!response.ok) {
            throw new Error('Không thể tải file mẫu');
        }
        const arrayBuffer = await response.arrayBuffer();
        return arrayBuffer;
    } catch (error) {
        console.error('Error loading template:', error);
        throw error;
    }
};

/**
 * Generate Word document from template
 */
export const generateWordReport = async (templatePath, data, outputFileName) => {
    try {
        // Load template
        const content = await loadTemplate(templatePath);
        const zip = new PizZip(content);
        
        // Create docxtemplater instance
        const doc = new Docxtemplater(zip, {
            paragraphLoop: true,
            linebreaks: true,
            nullGetter: () => '', // ✅ Trả về chuỗi rỗng cho giá trị null/undefined
            delimiters: {
                start: '{',
                end: '}'
            }
        });

        // Set data
        doc.setData(data);

        // Render document
        doc.render();

        // Generate output
        const output = doc.getZip().generate({
            type: 'blob',
            mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        });

        // Save file
        saveAs(output, outputFileName);
        
        return true;
    } catch (error) {
        console.error('Error generating Word document:', error);
        throw error;
    }
};

export const generateWordFile = async (templatePath, data) => {
    try {
        // Load template
        const content = await loadTemplate(templatePath);
        const zip = new PizZip(content);
        
        // Create docxtemplater instance
        const doc = new Docxtemplater(zip, {
            paragraphLoop: true,
            linebreaks: true,
            nullGetter: () => '', // ✅ Trả về chuỗi rỗng cho giá trị null/undefined
            delimiters: {
                start: '{',
                end: '}'
            }
        });

        // Set data
        doc.setData(data);

        // Render document
        doc.render();

        // Generate and return blob
        const output = doc.getZip().generate({
            type: 'blob',
            mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        });

        return output; // ✅ Trả về Blob thay vì save file
    } catch (error) {
        console.error('Error generating Word document:', error);
        throw error; // Ném lỗi để xử lý ở nơi gọi hàm
    }
};

/**
 * Format date sang DD/MM/YYYY
 */
export const formatDateShort = (dateString) => {
    if (!dateString) return '';
    
    try {
        // Nếu dateString đã là DD/MM/YYYY thì return luôn
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) {
            return dateString;
        }

        // Xử lý các format khác
        let date;
        
        // Format: YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}/.test(dateString)) {
            date = new Date(dateString);
        }
        // Format: MM/DD/YYYY
        else if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) {
            const [month, day, year] = dateString.split('/');
            date = new Date(year, month - 1, day);
        }
        // Các format khác
        else {
            date = new Date(dateString);
        }

        if (isNaN(date.getTime())) return '';

        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        
        return `${day}/${month}/${year}`;
    } catch (error) {
        console.error('Error formatting date:', error);
        return '';
    }
};

/**
 * Format date to month and year
 */
export const formatDateToMonthYear = (dateString) => {
    if (!dateString) return { THANG: '', NAM: '' };
    
    try {
        let date;
        
        // Format: YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}/.test(dateString)) {
            date = new Date(dateString);
        }
        // Format: MM/DD/YYYY
        else if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) {
            const [month, day, year] = dateString.split('/');
            date = new Date(year, month - 1, day);
        }
        // Format: DD/MM/YYYY
        else if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateString)) {
            const [day, month, year] = dateString.split('/');
            date = new Date(year, month - 1, day);
        }
        // Các format khác
        else {
            date = new Date(dateString);
        }

        if (isNaN(date.getTime())) return { THANG: '', NAM: '' };

        const month = date.getMonth() + 1;
        const year = date.getFullYear();
        
        return {
            THANG: month.toString().padStart(2, '0'),
            NAM: year.toString()
        };
    } catch (error) {
        console.error('Error formatting date to month/year:', error);
        return { THANG: '', NAM: '' };
    }
};

/**
 * Group checklist items by NHOM và format THOIHAN
 */
export const groupChecklistByNhom = (checklistItems) => {
    if (!checklistItems || checklistItems.length === 0) {
        return [];
    }

    const grouped = checklistItems.reduce((acc, item) => {
        const nhom = item.NHOM || 'Khác';
        if (!acc[nhom]) {
            acc[nhom] = [];
        }
        acc[nhom].push(item);
        return acc;
    }, {});

    // Convert to array format for template với THOIHAN đã format
    return Object.keys(grouped).map(nhom => ({
        NHOM: nhom,
        ChiTiets: grouped[nhom].map((item, index) => ({
            STT: index + 1,
            CHITIET: item.CHITIET || '',
            TINHTRANG: item.TINHTRANG || '',
            CHITIET_TINHTRANG: item.CHITIET_TINHTRANG || '', // ✅ ĐÃ CÓ RỒI
            DEXUAT_GIAIPHAP: item.DEXUAT_GIAIPHAP || '',
            THOIHAN: item.THOIHAN ? formatDateShort(item.THOIHAN) : ''
        }))
    }));
};

/**
 * Prepare data for Word export
 */
export const prepareWordData = (phieu, checklistItems, customerInfo, userData) => {
    const dateInfo = formatDateToMonthYear(phieu.NGAY_DANHGIA);
    const groupedChecklist = groupChecklistByNhom(checklistItems);

    return {
        // Thông tin phiếu
        MAPHIEU_DANHGIA: phieu.MAPHIEU_DANHGIA || '',
        NGAY_DANHGIA: formatDateShort(phieu.NGAY_DANHGIA) || '',
        THANG: dateInfo.THANG,
        NAM: dateInfo.NAM,
        
        // Thông tin khách hàng
        TENCONGTY: customerInfo?.TENCONGTY || '',
        DIACHI: customerInfo?.DIACHI || '',
        DIENTHOAI: customerInfo?.DIENTHOAI || '',
        EMAIL: customerInfo?.EMAIL || '',
        
        // Thông tin người thực hiện
        NGUOI_THUCHIEN: userData?.HOTEN || phieu.NGUOI_THUCHIEN || '',
        NGUOI_PHUTRACH: phieu.NGUOI_PHUTRACH || '',
        
        // Nội dung đánh giá
        NHANXETCHUNG: phieu.NHANXETCHUNG || '',
        YEUCAUKHAC: phieu.YEUCAUKHAC || '',
        GHICHU: phieu.GHICHU || '',
        
        // ✅ Checklist đã group theo NHOM (sử dụng tên đúng với template)
        QLMTCTGroups: groupedChecklist, // ✅ THAY ĐỔI TÊN CHO KHỚP VỚI TEMPLATE
        
        // Thống kê
        TONG_HANGMUC: checklistItems.length,
        SO_CO: checklistItems.filter(item => item.TINHTRANG === 'Có').length,
        SO_CHUACO: checklistItems.filter(item => item.TINHTRANG === 'Chưa có').length,
        SO_CHUADAYDU: checklistItems.filter(item => item.TINHTRANG === 'Chưa đầy đủ').length
    };
};
