import React, { useEffect, useMemo, useCallback, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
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
  Printer,
  Trash,
  DollarSign,
  Receipt,
  Upload,
  Image as ImageIcon,
  ClipboardList,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pencil,
} from "lucide-react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import authUtils from "../utils/authUtils";
import PaymentHistoryModal from "./PaymentHistoryModal";
import PrintBienBanModal from "./PrintBienBanModal";

/* ===================== HELPERS (same style as your page) ===================== */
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

const escapeHtml = (text) => {
  if (!text) return "";
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
  return String(text).replace(/[&<>"']/g, (m) => map[m]);
};

/* ===================== PRINT TEMPLATE HELPERS ===================== */

// Helper function: Convert number to Vietnamese words
const numberToWords = (number) => {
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
};

const buildPrintPhuLucHtml = ({ pl, hd, kh, hangMucs, dktt, chiPhiKhac }) => {
  // Tính toán các giá trị cần thiết
  const ttTruocUuDai = parseNumber(pl?.["TT TRƯỚC ƯU ĐÃI"]);
  const ttUuDai = parseNumber(pl?.["TT ƯU ĐÃI"]);
  const ttSauUuDai = parseNumber(pl?.["TT SAU ƯU ĐÃI"]);
  const ttVAT = parseNumber(pl?.["TT VAT"]);
  const tongThanhToan = parseNumber(pl?.["TỔNG TIỀN"]);

  // Tính % ưu đãi và VAT từ tổng
  const ptUuDai = ttTruocUuDai > 0 ? ((ttUuDai / ttTruocUuDai) * 100).toFixed(0) : 0;
  const ptVAT = ttSauUuDai > 0 ? ((ttVAT / ttSauUuDai) * 100).toFixed(0) : 0;

  // ✅ TÍNH GIÁ TRỊ PHẦN MỀM (Module/App) TỪ HẠNG MỤC
  const tienApp = hangMucs.reduce((sum, item) => {
    const dvt = (item.DVT || '').toLowerCase();
    return (dvt === 'module' || dvt === 'app') ? sum + parseNumber(item["Gia_ban"]) : sum;
  }, 0);

  // ✅ LẤY CHI PHÍ DUY TRÌ VÀ PHÍ PUBLIC TỪ CHI PHÍ KHÁC
  const chiPhiDuyTri = (chiPhiKhac || []).find(cpk => (cpk["LOẠI PHÍ"] || '').toLowerCase().includes('duy trì'));
  const phiPublic = (chiPhiKhac || []).find(cpk => {
    const loai = (cpk["LOẠI PHÍ"] || '').toLowerCase();
    return loai.includes('public') || loai.includes('app');
  });

  const tienDuyTri = chiPhiDuyTri ? parseNumber(chiPhiDuyTri["THÀNH TIỀN SAU VAT"]) : 0;
  const tienPublic = phiPublic ? parseNumber(phiPublic["THÀNH TIỀN SAU VAT"]) : 0;
  const phanTramDuyTri = chiPhiDuyTri ? parseNumber(chiPhiDuyTri["PT PHÍ XD BAN ĐẦU"]) : 0;
  const soBuoi = parseNumber(pl?.["SỐ BUỔI"]) || 10;

  // Build product table for Phụ lục 01 - giống báo giá
  const productRows = hangMucs.map((item, index) => {
    const soLuong = parseNumber(item["SỐ LƯỢNG"]);
    const donGia = parseNumber(item["Gia_ban"]);
    const thanhTien = donGia * soLuong;

    // Tính theo công thức giống báo giá
    const tienUuDai = (thanhTien * parseNumber(ptUuDai)) / 100;
    const tienSauUuDai = thanhTien - tienUuDai;
    const tienVat = (tienSauUuDai * parseNumber(ptVAT)) / 100;
    const tienSauVat = tienSauUuDai + tienVat;

    return `
    <tr>
      <td class="center">${index + 1}</td>
      <td>${escapeHtml(item["Ten_hang_hoa_Dich_vu"] || "")}</td>
      <td class="preserve-format">${escapeHtml(item["Thong_tin_chi_tiet"] || "")}</td>
      <td class="center">${escapeHtml(item["DVT"] || "")}</td>
      <td class="center">${soLuong.toLocaleString("vi-VN")}</td>
      <td class="text-right">${formatCurrency(donGia)}</td>
      <td class="text-center">${ptUuDai} %</td>
      <td class="text-center">${ptVAT} %</td>
      <td class="text-right">${formatCurrency(tienSauVat)}</td>
      <td class="preserve-format">${escapeHtml(item["Ghi_chu"] || "")}</td>
    </tr>
  `;
  }).join("");

  return `
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <title>Phụ lục HĐ - ${escapeHtml(pl?.["SỐ PHỤ LỤC"] || "")}</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css">
    <link rel="shortcut icon" href="https://rndwows.github.io/hcnswows/logowows.jpg" type="image/x-icon">
    <script src="https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.slim.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/popper.js@1.16.1/dist/umd/popper.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/js/bootstrap.bundle.min.js"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" crossorigin="anonymous" />

    <style>
        body {
            background: rgb(204, 204, 204);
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
            body {
                margin: 0 !important;
                padding: 0 !important;
                box-shadow: none;
            }

            page {
                box-shadow: none;
                margin: 0 auto !important;
                padding: 0 !important;
                width: 100% !important;
            }

            #content {
                font-size: 13.5px !important;
                padding: 5px 5px !important;
                margin: 0 auto !important;
                max-width: 100% !important;
            }

            h4 {
                font-size: 16px !important;
                margin: 8px 0 !important;
            }

            h5 {
                font-size: 18px !important;
            }

            table {
                font-size: 13px !important;
            }

            .table-bordered th, .table-bordered td {
                padding: 6px 8px !important;
                font-size: 13px !important;
            }

            .section-title {
                font-size: 13.5px !important;
            }

            .indent-1, .payment-item, .payment-item1, .payment-detail {
                font-size: 13px !important;
            }

            @page {
                size: auto;
            }

            .fixed-button { display: none !important; }
            #accountSelect { display: none !important; }

            table, th, td {
                border: none !important;
            }

            page {
                box-shadow: none;
                margin: 0;
                padding: 0;
                width: 100%;
            }
        }

        #content {
            font-size: 13.5px;
            padding: 40px 40px;
        }

        .center { text-align: center; vertical-align: middle; }
        .right { text-align: right; }
        .bold { font-weight: bold; }

        .table-bordered {
            border-collapse: collapse;
            width: 100%;
            font-size: 13px;
        }

        .table-bordered th, .table-bordered td {
            border: 1px solid #000;
            padding: 6px 8px;
        }

        .table-bordered td {
            vertical-align: top;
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

        .section-title {
            font-weight: bold;
            margin-top: 12px;
            margin-bottom: 6px;
            font-size: 13.5px;
        }

        .payment-item {
            margin-top: 8px;
            padding-left: 15px;
            font-size: 13px;
        }

        .payment-item1 {
            margin-top: 8px;
            font-size: 13px;
        }

        .payment-detail {
            padding-left: 25px;
            margin-top: 4px;
            font-size: 13px;
        }

        .indent-1 {
            padding-left: 15px;
            font-size: 13px;
        }

        .bullet-list {
            list-style-type: disc;
            padding-left: 20px;
            margin-top: 4px;
        }
    </style>
</head>

<body>
    <button onclick="window.print()" class="btn btn-info fixed-button">
        <i class="fa fa-print"></i> In phụ lục
    </button>

    <page size="A4" layout="landscape">
        <div id="content">
            <table style="width: 100%;">
                <tr>
                    <th rowspan="4">
                        <img src="https://rndwows.github.io/hcnswows/logowows.jpg" style="width: 100px; margin: -30px">
                    </th>
                    <th style="width: 60%;" rowspan="4" class="center">
                        <h5 class="bold">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</h5>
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
                    <td style="font-size: 12px;"><span>${escapeHtml(pl?.["SỐ PHỤ LỤC"] || "")}</span></td>
                </tr>
            </table>

            <div style="clear: both"></div>
            <br>
            <h4 style="text-align: center;" class="bold"><span>PHỤ LỤC HỢP ĐỒNG</span></h4>
            <div style="text-align: center;"><i>Đính kèm HĐ số <span>${escapeHtml(pl?.["SO_HD_REF"] || "")}</span></i><br></div>

            <p style="margin-top: 10px; margin-bottom: 5px;"><strong>Kính gửi: <span>${escapeHtml(kh?.["TÊN CÔNG TY"] || "")}</span></strong></p>
            <p style="margin-bottom: 5px;">Địa chỉ: <span>${escapeHtml(kh?.["ĐỊA CHỈ CTY"] || "")}</span></p>

            <div style="margin-top: 10px; margin-bottom: 8px;">
                <strong>I. CHI TIẾT GIÁ VÀ NỘI DUNG CÔNG VIỆC</strong>
            </div>

            <table class="table table-bordered">
                    <tr>
                        <th rowspan="2" class="center">STT</th>
                        <th colspan="8" class="center">THÔNG TIN SẢN PHẨM</th>
                        <th rowspan="2" class="center">GHI CHÚ</th>
                    </tr>
                    <tr>
                        <th class="center">Tên sản phẩm</th>
                        <th class="center">Quy cách</th>
                        <th class="center">Đơn vị tính</th>
                        <th class="center">Số lượng</th>
                        <th class="center">Đơn giá</th>
                        <th class="center">Ưu đãi</th>
                        <th class="center">VAT</th>
                        <th class="center">Thành tiền</th>
                    </tr>
                    ${productRows || '<tr><td colspan="10" class="text-center">Không có hạng mục</td></tr>'}
                <tr>
                    <td colspan="6" class="text-center"><strong>TỔNG GIÁ TRỊ:</strong></td>
                    <td colspan="4" class="text-center"><span>${formatCurrency(ttTruocUuDai)}</span></td>
                </tr>
                ${ttUuDai > 0 ? `
                <tr>
                    <td colspan="6" class="text-center"><strong>ƯU ĐÃI:</strong></td>
                    <td colspan="4" class="text-center"><span>${formatCurrency(ttUuDai)}</span></td>
                </tr>
                ` : ''}
                <tr>
                    <td colspan="6" class="text-center"><strong>THÀNH TIỀN:</strong></td>
                    <td colspan="4" class="text-center"><span>${formatCurrency(ttSauUuDai)}</span></td>
                </tr>
                ${ttVAT > 0 ? `
                <tr>
                    <td colspan="6" class="text-center"><strong>VAT (${ptVAT}%):</strong></td>
                    <td colspan="4" class="text-center"><span>${formatCurrency(ttVAT)}</span></td>
                </tr>
                ` : ''}
                ${(chiPhiKhac && chiPhiKhac.length > 0) ? (() => {
      const tongChiPhiKhac = chiPhiKhac.reduce((sum, cpk) => sum + parseNumber(cpk["THÀNH TIỀN SAU VAT"]), 0);
      const danhSachLoaiPhi = chiPhiKhac.map(cpk => cpk["LOẠI PHÍ"] || "").filter(lp => lp).join(", ");
      return `
                <tr>
                    <td colspan="6" class="text-center"><strong>CHI PHÍ KHÁC (${escapeHtml(danhSachLoaiPhi)}):</strong></td>
                    <td colspan="4" class="text-center"><span>${formatCurrency(tongChiPhiKhac)}</span></td>
                </tr>
                  `;
    })() : ''}
                <tr>
                    <td colspan="6" class="text-center"><strong>TỔNG THANH TOÁN:</strong></td>
                    <td colspan="4" class="text-center"><strong>${formatCurrency(tongThanhToan)}</strong></td>
                </tr>
            </table>

            <div style="margin-top: 8px; margin-bottom: 8px; font-size: 13px;">
                <span style="font-style: italic; font-weight: bold;">TỔNG THANH TOÁN BẰNG CHỮ: </span>
                <span style="font-style: italic;">${numberToWords(Math.round(tongThanhToan))} đồng</span>
            </div>

            ${(() => {
      // Chỉ hiển thị nếu có item Module/App
      if (tienApp <= 0) return '';

      return `
                <ul style="list-style-type: disc; padding-left: 20px; margin-top: 10px; font-size: 13px;">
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

            <!-- PHẦN II: ĐIỀU KHOẢN THANH TOÁN -->
            <div style="margin-top: 12px; margin-bottom: 8px;">
                <strong>II. THỜI GIAN THỰC HIỆN VÀ ĐIỀU KHOẢN THANH TOÁN</strong>
            </div>

            <div class="section-title" style="margin-top: 8px;">1. Thời gian thực hiện Dịch vụ:</div>
            <div class="indent-1">
                <div>Tổng thời gian dự kiến: <span>${escapeHtml(pl?.["THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)"] || pl?.["THỜI GIAN THỰC HIỆN DỰ KIẾN"] || "06")}</span> Tháng</div>
                <div style="margin-top: 3px;">
                    Từ ngày: <span>${formatDisplayDate(pl?.["TỪ NGÀY"] || pl?.["NGÀY PHỤ LỤC"])}</span>
                    Đến ngày: <span>${formatDisplayDate(pl?.["ĐẾN NGÀY"] || pl?.["NGÀY PHỤ LỤC"])}</span>
                </div>
            </div>

            <div class="section-title" style="margin-top: 10px;">2. Điều khoản thanh toán:</div>
                <div class="indent-1">
                    Bên B Tức <span class="bold">${escapeHtml(kh?.["TÊN CÔNG TY"] || "")}</span> có trách nhiệm tạm ứng cho hợp đồng theo các đợt như sau:
                </div>

                ${dktt.map((d, idx) => {
      const phanTramTT = parseNumber(d["PT THANH TOÁN"]);
      const tienTT = parseNumber(d["TIỀN THANH TOÁN"]);
      return `
                <div class="payment-item">
                    <div class="bold">Tạm ứng lần ${idx + 1}: ${(phanTramTT)}%</div>
                    <div class="payment-detail">
                        Số tiền: ${formatCurrency(tienTT)} VNĐ
                        <div><i>(Bằng chữ: ${numberToWords(Math.round(tienTT))} đồng)</i></div>
                    </div>
                    <div class="payment-detail">
                        ${escapeHtml(d["NỘI DUNG YÊU CẦU"] || "")}
                    </div>
                </div>
                  `;
    }).join("")}

                <div class="payment-item1">
                    <div class="payment-detail">
                        Các đợt tạm ứng là để đảm bảo thực hiện hợp đồng cung cấp các dịch vụ
                    </div>
                    ${ttVAT > 0 ? `
                    <div class="payment-detail">
                        Sau khi hoàn thành dịch vụ, hai Bên không phát sinh chi phí ngoài hợp đồng thì Bên A phát hành hóa đơn tài chính gửi Bên B
                    </div>
                    ` : ''}
                </div>

                <div class="payment-item1">
                    <div class="bold">Thanh lý hợp đồng:</div>
                    <div class="payment-detail">
                        Sau khi 2 Bên xác nhận hoàn thành dịch vụ thì Bên A sẽ hoàn tất chứng từ và gửi hồ sơ thanh toán cho Bên B như sau:
                    </div>
                    <div class="payment-detail">
                        <ul class="bullet-list">
                            ${ttVAT > 0 ? '<li>Hóa đơn GTGT theo quy định của Nhà nước.</li>' : ''}
                            <li>Biên bản nghiệm thu, bàn giao đã hoàn thành có xác nhận đại diện 2 Bên.</li>
                            <li>Biên bản thanh lý hợp đồng.</li>
                        </ul>
                    </div>
                    <div class="payment-detail">
                        Sau khi nhận đủ hồ sơ thanh toán như trên, Bên B sẽ kiểm tra nhận hồ sơ thanh toán. Trường hợp sau 03 ngày làm việc mà Bên A không nhận được thông tin phản hồi về hồ sơ thanh toán thì hồ sơ đó được xem là hợp lệ.
                    </div>
                </div>

                <div class="section-title" style="margin-top: 10px;">3. Phương thức thanh toán: Chuyển khoản</div>
                <div class="indent-1">
                    <table style="width: 100%; border: none;">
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

            <div style="margin-top: 15px; font-size: 13px; font-style: italic;">
                Hợp Đồng này được thực hiện và có hiệu lực kể từ ngày ký.
            </div>

            <div style="margin-top: 20px;">
                <table style="width:100%; text-align:center; font-size: 13px;">
                    <tr>
                        <td style="width:50%;" class="bold">CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</td>
                        <td style="width:50%;" class="bold">${escapeHtml(kh?.["TÊN CÔNG TY"] || "")}</td>
                    </tr>
                    <tr>
                        <td>(Ký, đóng dấu và ghi rõ họ tên)<br><br><br><br><br></td>
                        <td>(Ký, đóng dấu và ghi rõ họ tên)<br><br><br><br><br></td>
                    </tr>
                    <tr>
                        <td><p class="bold">BÀ ĐỖ THỊ KIM THỦY</p></td>
                        <td><p style="text-transform: uppercase;" class="bold">${escapeHtml(kh?.["NGƯỜI LIÊN HỆ"] || kh?.["NGƯỜI ĐẠI DIỆN"] || "")}</p></td>
                    </tr>
                    <tr>
                        <td><i>Ngày ký: .............................</i></td>
                        <td><i>Ngày ký: .............................</i></td>
                    </tr>
                </table>
            </div>
        </div>
    </page>

    <script>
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
};

/* ===================== MAIN PAGE: PHỤ LỤC HỢP ĐỒNG ===================== */
export default function PhuLucHopDongManagement() {
  const [loading, setLoading] = useState(false);
  const location = useLocation();

  // master data
  const [phuLucList, setPhuLucList] = useState([]);
  const [filteredList, setFilteredList] = useState([]);
  const [khtnList, setKhtnList] = useState([]);
  const [hopDongList, setHopDongList] = useState([]);

  const [hoaDonList, setHoaDonList] = useState([]);

  // search/filter UI
  const [search, setSearch] = useState("");
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState({
    idKh: "",
    soHd: location.state?.soHd || "",
    tuNgay: "",
    denNgay: "",
    trangThai: "",
  });

  // Update filters if location state changes (e.g. re-navigation)
  useEffect(() => {
    if (location.state?.soHd) {
      setFilters(prev => ({ ...prev, soHd: location.state.soHd }));
    }
  }, [location.state]);

  // sorting
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState("asc"); // "asc" or "desc"

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // view/detail
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [viewPL, setViewPL] = useState(null);

  // edit
  const [showEditModal, setShowEditModal] = useState(false);
  const [editPL, setEditPL] = useState(null);

  // delete
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [plToDelete, setPlToDelete] = useState(null);

  // payment history
  const [showPaymentHistoryModal, setShowPaymentHistoryModal] = useState(false);
  const [selectedPhuLucForPayment, setSelectedPhuLucForPayment] = useState(null);
  const [lichSuThanhToanList, setLichSuThanhToanList] = useState([]);
  const [taiKhoanList, setTaiKhoanList] = useState([]);

  // hoa don VAT
  const [showAddHoaDonVATModal, setShowAddHoaDonVATModal] = useState(false);
  const [selectedPhuLucForHoaDon, setSelectedPhuLucForHoaDon] = useState(null);

  // print bien ban
  const [showPrintBienBanModal, setShowPrintBienBanModal] = useState(false);
  const [printBienBanData, setPrintBienBanData] = useState(null);

  /* ---------- API LOADERS ---------- */
  const loadAllPhuLuc = async () => {
    const res = await authUtils.apiRequest("PHULUC_HOPDONG", "Find", {});
    return res || [];
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pls, khtn, hd, lichSu, taiKhoan, hoaDon] = await Promise.all([
        loadAllPhuLuc(),
        authUtils.apiRequest("KHTN", "Find", {}),
        authUtils.apiRequest("HOPDONG", "Find", {}),
        authUtils.apiRequest("LICHSU_THANHTOAN", "Find", {}),
        authUtils.apiRequest("TAIKHOAN_THANHTOAN", "Find", {}),
        authUtils.apiRequest("HOADON_VAT", "Find", {}),
      ]);

      // Sort phụ lục by date (newest first)
      const sortedPhuLuc = (pls || []).sort((a, b) => {
        const dateA = new Date(a["NGÀY PHỤ LỤC"] || 0);
        const dateB = new Date(b["NGÀY PHỤ LỤC"] || 0);
        return dateB - dateA; // Descending order (newest first)
      });

      setPhuLucList(sortedPhuLuc);
      setFilteredList(sortedPhuLuc);
      setKhtnList(khtn || []);
      setHopDongList(hd || []);
      setLichSuThanhToanList(lichSu || []);
      setTaiKhoanList(taiKhoan || []);
      setHoaDonList(hoaDon || []);
    } catch (e) {
      console.error(e);
      toast.error("Không thể tải dữ liệu PHULUC_HOPDONG/KHTN/HOPDONG");
    } finally {
      setLoading(false);
    }
  };

  const loadHangMucBySoPhuLuc = async (soPhuLuc) => {
    const res = await authUtils.apiRequest("HANGMUC_PLHD", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: `Filter(HANGMUC_PLHD, [SỐ PHỤ LỤC_REF] = "${soPhuLuc}")`,
      },
    });
    return res || [];
  };

  const loadChiPhiKhacBySoPhuLuc = async (soPhuLuc) => {
    // bảng bạn đang Add là "CHIPHIKHAC_PLHD"
    const res = await authUtils.apiRequest("CHIPHIKHAC_PLHD", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: `Filter(CHIPHIKHAC_PLHD, [SỐ PHỤ LỤC_REF] = "${soPhuLuc}")`,
      },
    });
    return res || [];
  };

  const loadDKTTBySoPhuLuc = async (soPhuLuc) => {
    // bảng bạn đang Add là "DKTT_PLHD"
    const res = await authUtils.apiRequest("DKTT_PLHD", "Find", {
      Properties: {
        Locale: "vi-VN",
        Timezone: "Asia/Ho_Chi_Minh",
        Selector: `Filter(DKTT_PLHD, [SỐ PHỤ LỤC_REF] = "${soPhuLuc}")`,
      },
    });
    return res || [];
  };

  useEffect(() => {
    loadAll();
  }, []);

  /* ---------- SEARCH + FILTER ---------- */
  const applySearchFilter = (keyword) => {
    let out = [...phuLucList];
    const kw = (keyword || "").trim().toLowerCase();

    if (kw) {
      out = out.filter((row) =>
        Object.values(row).some((v) => String(v ?? "").toLowerCase().includes(kw))
      );
    }

    if (filters.idKh) out = out.filter((x) => x["ID_KH_REF"] === filters.idKh);
    if (filters.soHd) out = out.filter((x) => x["SO_HD_REF"] === filters.soHd);

    if (filters.tuNgay) out = out.filter((x) => new Date(x["NGÀY PHỤ LỤC"]) >= new Date(filters.tuNgay));
    if (filters.denNgay) out = out.filter((x) => new Date(x["NGÀY PHỤ LỤC"]) <= new Date(filters.denNgay));
    if (filters.trangThai) out = out.filter((x) => x["TRẠNG THÁI"] === filters.trangThai);

    // Sort by date (newest first)
    out.sort((a, b) => {
      const dateA = new Date(a["NGÀY PHỤ LỤC"] || 0);
      const dateB = new Date(b["NGÀY PHỤ LỤC"] || 0);
      return dateB - dateA; // Descending order (newest first)
    });

    setFilteredList(out);
    setCurrentPage(1);
  };

  useEffect(() => {
    applySearchFilter(search);
    // eslint-disable-next-line
  }, [filters, phuLucList]);

  const debouncedSearch = useCallback(
    debounce((v) => applySearchFilter(v), 250),
    [phuLucList, filters]
  );

  /* ---------- CALCULATE PAYMENT TOTALS ---------- */
  const paymentsByPhuLuc = useMemo(() => {
    const map = new Map();
    lichSuThanhToanList.forEach((payment) => {
      const soPhuLuc = payment["SỐ PHỤ LỤC_REF"];
      if (!soPhuLuc) return;

      const amount = parseNumber(payment["SỐ TIỀN THANH TOÁN"]);
      const currentTotal = map.get(soPhuLuc) || 0;
      // Apply +/- based on payment type
      if (payment["LOẠI THANH TOÁN"] === "Hoàn tiền") {
        map.set(soPhuLuc, currentTotal - amount);
      } else {
        map.set(soPhuLuc, currentTotal + amount);
      }
    });
    return map;
  }, [lichSuThanhToanList]);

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
        case "SO_PHU_LUC":
          aVal = String(a["SỐ PHỤ LỤC"] || "");
          bVal = String(b["SỐ PHỤ LỤC"] || "");
          break;
        case "SO_HD_REF":
          aVal = String(a["SO_HD_REF"] || "");
          bVal = String(b["SO_HD_REF"] || "");
          break;
        case "KHACH_HANG":
          const khA = khtnList.find((k) => k["ID_KH"] === a["ID_KH_REF"]);
          const khB = khtnList.find((k) => k["ID_KH"] === b["ID_KH_REF"]);
          aVal = String(khA?.["TÊN CÔNG TY"] || "");
          bVal = String(khB?.["TÊN CÔNG TY"] || "");
          break;
        case "NGAY_PL":
          aVal = new Date(a["NGÀY PHỤ LỤC"] || 0).getTime();
          bVal = new Date(b["NGÀY PHỤ LỤC"] || 0).getTime();
          break;
        case "TONG_TIEN":
          aVal = parseNumber(a["TỔNG TIỀN"]);
          bVal = parseNumber(b["TỔNG TIỀN"]);
          break;
        case "DA_TT":
          aVal = paymentsByPhuLuc.get(a["SỐ PHỤ LỤC"]) || 0;
          bVal = paymentsByPhuLuc.get(b["SỐ PHỤ LỤC"]) || 0;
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
  }, [filteredList, sortColumn, sortDirection, khtnList, paymentsByPhuLuc]);

  /* ---------- PAGINATION ---------- */
  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(sortedList.length / itemsPerPage));
  }, [sortedList, itemsPerPage]);

  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedList.slice(start, start + itemsPerPage);
  }, [sortedList, currentPage, itemsPerPage]);

  /* ---------- VIEW DETAIL ---------- */
  const openView = (row) => {
    setViewPL(row);
    setShowDetailModal(true);
  };

  /* ---------- EDIT PHỤ LỤC ---------- */
  const openEdit = (row) => {
    setEditPL(row);
    setShowEditModal(true);
  };

  const handleSaveEdit = async (updatedPL) => {
    try {
      // EditPhuLucModal đã tự gọi API Edit rồi, ở đây chỉ cần đóng modal và refresh
      setShowEditModal(false);
      setEditPL(null);
      await loadAll();
    } catch (e) {
      console.error(e);
      toast.error("Không thể cập nhật phụ lục: " + (e.message || ""));
      throw e;
    }
  };

  /* ---------- PAYMENT HISTORY ---------- */
  const handleOpenPaymentHistory = (phuLuc) => {
    setSelectedPhuLucForPayment(phuLuc);
    setShowPaymentHistoryModal(true);
  };

  const handleClosePaymentHistory = () => {
    setShowPaymentHistoryModal(false);
    setSelectedPhuLucForPayment(null);
  };

  const handlePaymentSuccess = async () => {
    await loadAll(); // Refresh all data to update totals
  };

  /* ---------- HOA DON VAT ---------- */
  const handleOpenAddHoaDonVAT = (phuLuc) => {
    setSelectedPhuLucForHoaDon(phuLuc);
    setShowAddHoaDonVATModal(true);
  };

  const handleCloseAddHoaDonVAT = () => {
    setShowAddHoaDonVATModal(false);
    setSelectedPhuLucForHoaDon(null);
  };

  const handleHoaDonVATSuccess = async () => {
    await loadAll();
    toast.success("Đã thêm hóa đơn VAT thành công");
  };

  /* ---------- PRINT PHỤ LỤC ---------- */
  const handlePrintPhuLuc = async (plRow) => {
    try {
      setLoading(true);

      const soPL = plRow["SỐ PHỤ LỤC"];
      const soHD = plRow["SO_HD_REF"];
      const idKh = plRow["ID_KH_REF"];

      const [hangMucs, dktt, chiPhiKhac] = await Promise.all([
        loadHangMucBySoPhuLuc(soPL),
        loadDKTTBySoPhuLuc(soPL),
        loadChiPhiKhacBySoPhuLuc(soPL),
      ]);

      const hd = hopDongList.find((x) => x["SO_HD"] === soHD);
      const kh = khtnList.find((x) => x["ID_KH"] === idKh);

      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        toast.error("Không thể mở cửa sổ in. Vui lòng kiểm tra trình chặn popup.");
        return;
      }

      const html = buildPrintPhuLucHtml({
        pl: plRow,
        hd,
        kh,
        hangMucs,
        dktt,
        chiPhiKhac,
      });

      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      toast.success("Đã mở trang in phụ lục");
    } catch (e) {
      console.error(e);
      toast.error("Không thể in phụ lục: " + (e.message || ""));
    } finally {
      setLoading(false);
    }
  };



  /* ---------- APPROVE PHU LUC ---------- */
  const handleApprovePhuLuc = async (row) => {
    if (!window.confirm(`Bạn có chắc chắn muốn duyệt phụ lục ${row["SỐ PHỤ LỤC"]}?`)) return;

    setLoading(true);
    try {
      // Chỉ gửi Key và trường cần update để tránh lỗi
      const payload = {
        "SỐ PHỤ LỤC": row["SỐ PHỤ LỤC"],
        "TRẠNG THÁI": "Đã duyệt",
      };

      await authUtils.apiRequest("PHULUC_HOPDONG", "Edit", {
        Rows: [payload],
      });
      toast.success("Đã duyệt phụ lục thành công");
      loadAll();
    } catch (e) {
      console.error(e);
      toast.error("Lỗi khi duyệt phụ lục: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  /* ---------- PRINT BIÊN BẢN BÀN GIAO ---------- */
  const openPrintBienBan = async (plRow) => {
    try {
      setLoading(true);

      const soPL = plRow["SỐ PHỤ LỤC"];
      const soHD = plRow["SO_HD_REF"];
      const idKh = plRow["ID_KH_REF"];

      // Load hạng mục từ phụ lục
      const hangMucRes = await authUtils.apiRequest("HANGMUC_PLHD", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: `Filter(HANGMUC_PLHD, [SỐ PHỤ LỤC_REF] = "${soPL}")`,
        },
      });

      const hd = hopDongList.find((x) => x["SO_HD"] === soHD);
      const kh = khtnList.find((x) => x["ID_KH"] === idKh);

      setPrintBienBanData({
        hangMuc: hangMucRes || [],
        phuLuc: plRow,
        hopDong: hd,
        khachHang: kh,
      });

      setShowPrintBienBanModal(true);
    } catch (e) {
      console.error(e);
      toast.error("Không thể tải dữ liệu biên bản: " + (e.message || ""));
    } finally {
      setLoading(false);
    }
  };

  /* ---------- DELETE PHỤ LỤC (kèm hạng mục + CPK + DKTT) ---------- */
  const openDelete = (row) => {
    setPlToDelete(row);
    setShowDeleteConfirmation(true);
  };

  const deletePhuLuc = async () => {
    if (!plToDelete) return;

    const soPL = plToDelete["SỐ PHỤ LỤC"];

    setLoading(true);
    try {
      // 1) Xóa HANGMUC_PLHD
      const hms = await loadHangMucBySoPhuLuc(soPL);
      if (hms.length) {
        await authUtils.apiRequest("HANGMUC_PLHD", "Delete", {
          Rows: hms.map((x) => ({ ID_PLHD: x["ID_PLHD"] })),
        });
      }

      // 2) Xóa CHIPHIKHAC_PLHD
      const cpk = await loadChiPhiKhacBySoPhuLuc(soPL);
      if (cpk.length) {
        await authUtils.apiRequest("CHIPHIKHAC_PLHD", "Delete", {
          Rows: cpk.map((x) => ({ ID_CPK_PLHD: x["ID_CPK_PLHD"] })),
        });
      }

      // 3) Xóa DKTT_PLHD
      const dk = await loadDKTTBySoPhuLuc(soPL);
      if (dk.length) {
        await authUtils.apiRequest("DKTT_PLHD", "Delete", {
          Rows: dk.map((x) => ({ IDDKTT: x["IDDKTT"] })),
        });
      }

      // 4) Xóa PHULUC_HOPDONG
      await authUtils.apiRequest("PHULUC_HOPDONG", "Delete", {
        Rows: [{ "SỐ PHỤ LỤC": soPL }],
      });

      toast.success("Đã xóa phụ lục và dữ liệu liên quan");
      setShowDeleteConfirmation(false);
      setPlToDelete(null);
      await loadAll();
    } catch (e) {
      console.error(e);
      toast.error("Không thể xóa phụ lục: " + (e.message || ""));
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

  const hdBySoHd = useMemo(() => {
    const m = new Map();
    hopDongList.forEach((x) => m.set(x["SO_HD"], x));
    return m;
  }, [hopDongList]);

  /* ---------- STATISTICS ---------- */
  const stats = useMemo(() => {
    // 1. Số PLHD
    const totalCount = filteredList.length;
    const pendingCount = filteredList.filter(x => !x["TRẠNG THÁI"] || x["TRẠNG THÁI"] === "Chờ duyệt").length;
    const approvedCount = filteredList.filter(x => x["TRẠNG THÁI"] === "Đã duyệt").length;

    // 2. Giá trị
    const totalValue = filteredList.reduce((sum, x) => sum + parseNumber(x["TỔNG TIỀN"]), 0);
    const pendingValue = filteredList
      .filter(x => !x["TRẠNG THÁI"] || x["TRẠNG THÁI"] === "Chờ duyệt")
      .reduce((sum, x) => sum + parseNumber(x["TỔNG TIỀN"]), 0);
    const approvedValue = filteredList
      .filter(x => x["TRẠNG THÁI"] === "Đã duyệt")
      .reduce((sum, x) => sum + parseNumber(x["TỔNG TIỀN"]), 0);

    // 3. Thanh toán
    const validPhuLucIds = new Set(filteredList.map(x => x["SỐ PHỤ LỤC"]));
    // Filter payments related to current list of PLHD
    const relatedPayments = lichSuThanhToanList.filter(p => validPhuLucIds.has(p["SỐ PHỤ LỤC_REF"]));

    const paymentCollected = relatedPayments
      .filter(p => p["LOẠI THANH TOÁN"] !== "Hoàn tiền")
      .reduce((sum, p) => sum + parseNumber(p["SỐ TIỀN THANH TOÁN"]), 0);

    const paymentRefunded = relatedPayments
      .filter(p => p["LOẠI THANH TOÁN"] === "Hoàn tiền")
      .reduce((sum, p) => sum + parseNumber(p["SỐ TIỀN THANH TOÁN"]), 0);

    const paymentTotal = paymentCollected - paymentRefunded; // Tổng = Thu - Hoàn

    // 4. VAT
    const relatedHoaDon = hoaDonList.filter(h => validPhuLucIds.has(h["SỐ PHỤ LỤC_REF"]));
    const vatCount = relatedHoaDon.length;
    const vatValue = relatedHoaDon.reduce((sum, h) => sum + parseNumber(h["SỐ TIỀN HD"]), 0);

    return {
      totalCount,
      pendingCount,
      approvedCount,
      totalValue,
      pendingValue,
      approvedValue,
      paymentTotal,
      paymentCollected,
      paymentRefunded,
      vatCount,
      vatValue
    };
  }, [filteredList, lichSuThanhToanList, hoaDonList]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 max-w-[1600px]">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 shadow-lg rounded-xl px-4 sm:px-5 py-3 sm:py-4 mb-3 sm:mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-2 rounded-xl shadow-lg">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                  Quản lý Phụ lục hợp đồng
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Tổng số: <span className="font-semibold text-blue-600">{filteredList.length}</span> phụ lục
                </p>
              </div>
            </div>

            <button
              className="p-2 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all shadow-sm"
              onClick={loadAll}
              title="Làm mới"
            >
              <RefreshCw className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </button>
          </div>
        </header>

        {/* STATS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-4">
          {/* Card 1: Số PLHD */}
          <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">Số PLHD</h3>
              <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg">
                <FileText className="h-5 w-5" />
              </div>
            </div>
            <div className="flex items-end justify-between mb-2">
              <div>
                <span className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalCount}</span>
                <span className="text-xs text-gray-500 ml-1">tổng</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-400">Chờ duyệt:</span>
                <span className="font-semibold text-orange-600 dark:text-orange-400">{stats.pendingCount}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-400">Đã duyệt:</span>
                <span className="font-semibold text-green-600 dark:text-green-400">{stats.approvedCount}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Giá trị */}
          <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">Giá trị</h3>
              <div className="p-2 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-lg">
                <DollarSign className="h-5 w-5" />
              </div>
            </div>
            <div className="flex items-end justify-between mb-2">
              <div>
                <span className="text-lg font-bold text-gray-900 dark:text-white">{formatCurrency(stats.totalValue)}</span>
                <span className="text-xs text-gray-500 ml-1">tổng</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-400">Chờ duyệt:</span>
                <span className="font-semibold text-orange-600 dark:text-orange-400">{formatCurrency(stats.pendingValue)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-400">Đã duyệt:</span>
                <span className="font-semibold text-green-600 dark:text-green-400">{formatCurrency(stats.approvedValue)}</span>
              </div>
            </div>
          </div>

          {/* Card 3: Thanh toán */}
          <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">Thanh toán</h3>
              <div className="p-2 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-lg">
                <Receipt className="h-5 w-5" />
              </div>
            </div>
            <div className="space-y-1 mt-3">
              <div className="flex justify-between text-xs items-center border-b border-gray-100 dark:border-gray-700 pb-1">
                <span className="text-gray-600 dark:text-gray-400">Tổng:</span>
                <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(stats.paymentTotal)}</span>
              </div>
              <div className="flex justify-between text-xs items-center pt-1">
                <span className="text-gray-600 dark:text-gray-400">Thu:</span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">{formatCurrency(stats.paymentCollected)}</span>
              </div>
              <div className="flex justify-between text-xs items-center">
                <span className="text-gray-600 dark:text-gray-400">Hoàn:</span>
                <span className="font-semibold text-red-600 dark:text-red-400">{formatCurrency(stats.paymentRefunded)}</span>
              </div>
            </div>
          </div>

          {/* Card 4: VAT */}
          <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase">Hóa đơn VAT</h3>
              <div className="p-2 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-lg">
                <Receipt className="h-5 w-5" />
              </div>
            </div>
            <div className="flex flex-col gap-2 mt-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">SL HĐ:</span>
                <span className="font-bold text-gray-900 dark:text-white">{stats.vatCount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Giá trị HĐ:</span>
                <span className="font-bold text-orange-600 dark:text-orange-400">{formatCurrency(stats.vatValue)}</span>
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
              placeholder="Tìm kiếm (SỐ PHỤ LỤC, SO_HD_REF, ID_KH_REF...)"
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
          </div>
        </div>

        {/* Filter Panel */}
        {showFilterPanel && (
          <div className="mb-3 sm:mb-4 bg-white dark:bg-gray-800 p-3 sm:p-4 rounded-xl shadow-md">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
              <Filter className="h-4 w-4 mr-2 text-blue-600" />
              Bộ lọc
            </h3>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-3">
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
                  Hợp đồng
                </label>
                <select
                  value={filters.soHd}
                  onChange={(e) => setFilters({ ...filters, soHd: e.target.value })}
                  className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                >
                  <option value="">Tất cả</option>
                  {hopDongList.map((hd) => (
                    <option key={hd["SO_HD"]} value={hd["SO_HD"]}>
                      {hd["SO_HD"]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Từ ngày (Ngày PL)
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
                  Đến ngày (Ngày PL)
                </label>
                <input
                  type="date"
                  value={filters.denNgay}
                  onChange={(e) => setFilters({ ...filters, denNgay: e.target.value })}
                  className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                  Trạng thái
                </label>
                <select
                  value={filters.trangThai}
                  onChange={(e) => setFilters({ ...filters, trangThai: e.target.value })}
                  className="w-full text-sm px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                >
                  <option value="">Tất cả</option>
                  <option value="Chờ duyệt">Chờ duyệt</option>
                  <option value="Đã duyệt">Đã duyệt</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end mt-3">
              <button
                onClick={() => setFilters({ idKh: "", soHd: "", tuNgay: "", denNgay: "", trangThai: "" })}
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
              Danh sách Phụ lục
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
                      onClick={() => handleSort("SO_PHU_LUC")}
                    >
                      <div className="flex items-center gap-1">
                        <span>SỐ PHỤ LỤC</span>
                        {sortColumn === "SO_PHU_LUC" ? (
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
                      onClick={() => handleSort("SO_HD_REF")}
                    >
                      <div className="flex items-center gap-1">
                        <span>HĐ tham chiếu</span>
                        {sortColumn === "SO_HD_REF" ? (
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
                      onClick={() => handleSort("NGAY_PL")}
                    >
                      <div className="flex items-center gap-1">
                        <span>Ngày PL</span>
                        {sortColumn === "NGAY_PL" ? (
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
                      className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors select-none"
                      onClick={() => handleSort("DA_TT")}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>Đã TT</span>
                        {sortColumn === "DA_TT" ? (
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
                    <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">
                      TRẠNG THÁI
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
                      const hd = hdBySoHd.get(row["SO_HD_REF"]);

                      return (
                        <tr key={row["SỐ PHỤ LỤC"]} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                          <td className="px-3 py-2.5 whitespace-nowrap text-xs font-medium text-gray-900 dark:text-white">
                            {row["SỐ PHỤ LỤC"]}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-700 dark:text-gray-200">
                            <div className="flex items-center">
                              <FileText className="h-3.5 w-3.5 mr-1.5 text-blue-500" />
                              <span className="font-medium">
                                {row["SO_HD_REF"] || "-"}
                              </span>
                            </div>
                          </td>

                          <td className="px-3 py-2.5 text-xs text-gray-700 dark:text-gray-300">
                            <div className="flex items-center">
                              <Building2 className="h-3.5 w-3.5 mr-1.5 text-purple-500" />
                              <span className="font-medium">
                                {kh?.["TÊN CÔNG TY"]}
                              </span>
                            </div>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                            <div className="flex items-center">
                              <Calendar className="h-3.5 w-3.5 mr-1.5 text-gray-400" />
                              {formatDisplayDate(row["NGÀY PHỤ LỤC"])}
                            </div>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right font-bold text-blue-700 dark:text-blue-400">
                            {formatCurrency(row["TỔNG TIỀN"])}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-right text-green-700 dark:text-green-400 font-bold">
                            {formatCurrency(paymentsByPhuLuc.get(row["SỐ PHỤ LỤC"]) || 0)}
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-xs text-center">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${row["TRẠNG THÁI"] === "Đã duyệt" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" :
                              "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                              }`}>
                              {row["TRẠNG THÁI"] || "Chờ duyệt"}
                            </span>
                          </td>

                          <td className="px-3 py-2.5 whitespace-nowrap text-right">
                            <div className="flex justify-end gap-1.5">
                              {row["TRẠNG THÁI"] === "Đã duyệt" ? (
                                <>
                                  <button
                                    onClick={() => handleOpenAddHoaDonVAT(row)}
                                    className="p-1.5 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/30 rounded-lg transition-colors"
                                    title="Nhập hóa đơn VAT"
                                  >
                                    <Receipt className="h-3.5 w-3.5" />
                                  </button>

                                  <button
                                    onClick={() => handleOpenPaymentHistory(row)}
                                    className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                    title="Quản lý thanh toán"
                                  >
                                    <DollarSign className="h-3.5 w-3.5" />
                                  </button>

                                  <button
                                    onClick={() => openPrintBienBan(row)}
                                    className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg"
                                    title="In biên bản bàn giao"
                                  >
                                    <ClipboardList className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  onClick={() => handleApprovePhuLuc(row)}
                                  className="p-1.5 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg"
                                  title="Duyệt phụ lục"
                                >
                                  <div className="flex items-center gap-1 font-bold text-xs uppercase">
                                    Duyệt
                                  </div>
                                </button>
                              )}

                              <button
                                onClick={() => handlePrintPhuLuc(row)}
                                className="p-1.5 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 rounded-lg"
                                title="In phụ lục"
                              >
                                <Printer className="h-3.5 w-3.5" />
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
                                className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors"
                                title="Sửa phụ lục"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              <button
                                onClick={() => openDelete(row)}
                                className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
                                title="Xóa phụ lục"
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
                      <td colSpan={7} className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                        Không có phụ lục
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

      {/* Detail Modal */}
      {
        showDetailModal && viewPL && (
          <PhuLucDetailModal
            pl={viewPL}
            hopDongList={hopDongList}
            khtnList={khtnList}
            onClose={() => {
              setShowDetailModal(false);
              setViewPL(null);
            }}
            onPrint={() => handlePrintPhuLuc(viewPL)}
            loadHangMucBySoPhuLuc={loadHangMucBySoPhuLuc}
            loadChiPhiKhacBySoPhuLuc={loadChiPhiKhacBySoPhuLuc}
            loadDKTTBySoPhuLuc={loadDKTTBySoPhuLuc}
          />
        )
      }

      {/* Edit Modal */}
      {
        showEditModal && editPL && (
          <EditPhuLucModal
            phuLuc={editPL}
            hopDongList={hopDongList}
            khtnList={khtnList}
            onClose={() => {
              setShowEditModal(false);
              setEditPL(null);
            }}
            onSave={handleSaveEdit}
          />
        )
      }

      {/* Delete Confirm */}
      {
        showDeleteConfirmation && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-5">
              <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
                <h2 className="text-lg font-bold text-gray-800 dark:text-white">Xác nhận xóa</h2>
                <button
                  onClick={() => {
                    setShowDeleteConfirmation(false);
                    setPlToDelete(null);
                  }}
                  className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="text-sm text-gray-700 dark:text-gray-200">
                Xóa phụ lục <strong>{plToDelete?.["SỐ PHỤ LỤC"]}</strong>? (Sẽ xóa cả hạng mục, chi phí khác, điều kiện TT)
              </p>

              <div className="flex justify-end gap-2 mt-4">
                <button
                  onClick={() => {
                    setShowDeleteConfirmation(false);
                    setPlToDelete(null);
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
                >
                  Hủy
                </button>
                <button
                  onClick={deletePhuLuc}
                  className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 shadow-md text-sm font-medium"
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* Payment History Modal */}
      {
        showPaymentHistoryModal && selectedPhuLucForPayment && (
          <PaymentHistoryModal
            phuLuc={selectedPhuLucForPayment}
            khtnList={khtnList}
            taiKhoanList={taiKhoanList}
            onClose={handleClosePaymentHistory}
            onSuccess={handlePaymentSuccess}
          />
        )
      }

      {/* Add Hoa Don VAT Modal */}
      {
        showAddHoaDonVATModal && selectedPhuLucForHoaDon && (
          <AddHoaDonVATModal
            phuLuc={selectedPhuLucForHoaDon}
            khtnList={khtnList}
            onClose={handleCloseAddHoaDonVAT}
            onSuccess={handleHoaDonVATSuccess}
          />
        )
      }

      {/* Print Bien Ban Modal */}
      {
        showPrintBienBanModal && printBienBanData && (
          <PrintBienBanModal
            data={printBienBanData}
            onClose={() => {
              setShowPrintBienBanModal(false);
              setPrintBienBanData(null);
            }}
          />
        )
      }
    </div >
  );
}

/* ===================== ADD HOA DON VAT MODAL ===================== */
function AddHoaDonVATModal({ phuLuc, khtnList, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const imageInputRef = useRef(null);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [formData, setFormData] = useState({
    "SỐ HÓA ĐƠN": "",
    "NGÀY HÓA ĐƠN": formatDate(new Date()),
    "SỐ PHỤ LỤC_REF": phuLuc?.["SỐ PHỤ LỤC"] || "",
    ID_KH_REF: phuLuc?.["ID_KH_REF"] || "",
    "SỐ TIỀN HD": phuLuc?.["TỔNG TIỀN"] || "",
  });

  const [uploadedImageIds, setUploadedImageIds] = useState([]);
  const [reportImages, setReportImages] = useState([]);

  const kh = useMemo(() => khtnList.find((x) => x["ID_KH"] === phuLuc?.["ID_KH_REF"]), [khtnList, phuLuc]);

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

  const handleSave = async () => {
    if (!formData["SỐ HÓA ĐƠN"] || !formData["NGÀY HÓA ĐƠN"] || !formData["SỐ TIỀN HD"]) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        "SỐ HÓA ĐƠN": formData["SỐ HÓA ĐƠN"],
        "NGÀY HÓA ĐƠN": formData["NGÀY HÓA ĐƠN"],
        "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC_REF"],
        ID_KH_REF: formData.ID_KH_REF,
        "SỐ TIỀN HD": parseNumber(formData["SỐ TIỀN HD"]),
        "HÌNH ẢNH": uploadedImageIds.length > 0 ? uploadedImageIds.join(",") : "",
      };

      await authUtils.apiRequest("HOADON_VAT", "Add", {
        Rows: [payload],
      });

      onSuccess();
      onClose();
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
            Nhập hóa đơn VAT - Phụ lục {phuLuc?.["SỐ PHỤ LỤC"]}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Thông tin phụ lục */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-xl p-4 border border-blue-200 dark:border-blue-700">
            <div className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-2">
              Thông tin phụ lục
            </div>
            <div className="text-sm text-gray-700 dark:text-gray-200 space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-gray-600 dark:text-gray-400">Số phụ lục:</span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">{phuLuc?.["SỐ PHỤ LỤC"]}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium text-gray-600 dark:text-gray-400">Khách hàng:</span>
                <span className="font-semibold text-right">{kh?.["TÊN CÔNG TY"] || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium text-gray-600 dark:text-gray-400">Tổng tiền:</span>
                <span className="font-bold text-green-700 dark:text-green-400">{formatCurrency(phuLuc?.["TỔNG TIỀN"])}</span>
              </div>
            </div>
          </div>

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

/* ===================== DETAIL MODAL: PHỤ LỤC ===================== */
function PhuLucDetailModal({
  pl,
  hopDongList,
  khtnList,
  onClose,
  onPrint,
  loadHangMucBySoPhuLuc,
  loadChiPhiKhacBySoPhuLuc,
  loadDKTTBySoPhuLuc,
}) {
  const [loading, setLoading] = useState(true);
  const [hangMucs, setHangMucs] = useState([]);
  const [chiPhiKhac, setChiPhiKhac] = useState([]);
  const [dktt, setDktt] = useState([]);

  const hd = useMemo(() => hopDongList.find((x) => x["SO_HD"] === pl["SO_HD_REF"]), [hopDongList, pl]);
  const kh = useMemo(() => khtnList.find((x) => x["ID_KH"] === pl["ID_KH_REF"]), [khtnList, pl]);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const soPL = pl["SỐ PHỤ LỤC"];
        const [hms, cpk, dk] = await Promise.all([
          loadHangMucBySoPhuLuc(soPL),
          loadChiPhiKhacBySoPhuLuc(soPL),
          loadDKTTBySoPhuLuc(soPL),
        ]);
        setHangMucs(hms || []);
        setChiPhiKhac(cpk || []);
        setDktt(dk || []);
      } catch (e) {
        console.error(e);
        toast.error("Không thể tải chi tiết phụ lục");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [pl, loadHangMucBySoPhuLuc, loadChiPhiKhacBySoPhuLuc, loadDKTTBySoPhuLuc]);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-7xl flex flex-col max-h-[95vh]">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4 sticky top-0 bg-white dark:bg-gray-800 rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2 text-blue-600" />
            Chi tiết phụ lục {pl["SỐ PHỤ LỤC"]}
          </h2>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Header info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-xl p-4 border border-blue-200 dark:border-blue-700">
              <div className="text-sm font-bold text-blue-900 dark:text-blue-100 mb-3 flex items-center">
                <Building2 className="h-4 w-4 mr-2" />
                Thông tin khách hàng / hợp đồng
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">HĐ:</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">{pl["SO_HD_REF"]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Ngày HĐ:</span>
                  <span className="font-semibold">{formatDisplayDate(hd?.["NGÀY HỢP ĐỒNG"])}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Khách hàng:</span>
                  <span className="font-semibold text-right">{kh?.["TÊN CÔNG TY"] || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Mã KH:</span>
                  <span className="font-semibold">{pl["ID_KH_REF"]}</span>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-800/30 rounded-xl p-4 border border-purple-200 dark:border-purple-700">
              <div className="text-sm font-bold text-purple-900 dark:text-purple-100 mb-3 flex items-center">
                <FileText className="h-4 w-4 mr-2" />
                Thông tin phụ lục
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Số PL:</span>
                  <span className="font-semibold text-purple-600 dark:text-purple-400">{pl["SỐ PHỤ LỤC"]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Trạng thái:</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${pl["TRẠNG THÁI"] === "Đã duyệt" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" :
                    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                    }`}>
                    {pl["TRẠNG THÁI"] || "Chờ duyệt"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Ngày PL:</span>
                  <span className="font-semibold">{formatDisplayDate(pl["NGÀY PHỤ LỤC"])}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-gray-600 dark:text-gray-400">Tổng tiền:</span>
                  <span className="font-bold text-green-700 dark:text-green-400">{formatCurrency(pl["TỔNG TIỀN"])}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="text-center py-10 text-gray-500">Đang tải...</div>
          ) : (
            <>
              {/* Hạng mục */}
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                  Hạng mục ({hangMucs.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">Tên HHDV</th>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">DVT</th>
                        <th className="px-2 py-2 text-right font-semibold text-gray-700 dark:text-gray-200">SL</th>
                        <th className="px-2 py-2 text-right font-semibold text-gray-700 dark:text-gray-200">Đơn giá</th>
                        <th className="px-2 py-2 text-right font-semibold text-gray-700 dark:text-gray-200">Thành tiền</th>
                        <th className="px-2 py-2 text-right font-semibold text-gray-700 dark:text-gray-200">Sau VAT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                      {hangMucs.map((hm) => (
                        <tr key={hm["ID_PLHD"]}>
                          <td className="px-2 py-2 text-gray-700 dark:text-gray-200">
                            <div className="font-medium">{hm["Ten_hang_hoa_Dich_vu"]}</div>
                            <div className="text-[10px] text-gray-500">{hm["Ma_HHDV_REF"]}</div>
                          </td>
                          <td className="px-2 py-2 text-gray-700 dark:text-gray-200">{hm["DVT"]}</td>
                          <td className="px-2 py-2 text-right text-gray-700 dark:text-gray-200">
                            {parseNumber(hm["SỐ LƯỢNG"]).toLocaleString("vi-VN")}
                          </td>
                          <td className="px-2 py-2 text-right text-gray-700 dark:text-gray-200">
                            {formatCurrency(hm["Gia_ban"])}
                          </td>
                          <td className="px-2 py-2 text-right text-gray-700 dark:text-gray-200">
                            {formatCurrency(hm["THÀNH TIỀN"])}
                          </td>
                          <td className="px-2 py-2 text-right font-semibold text-gray-900 dark:text-white">
                            {formatCurrency(hm["TIỀN SAU VAT"])}
                          </td>
                        </tr>
                      ))}
                      {!hangMucs.length && (
                        <tr>
                          <td colSpan={6} className="px-2 py-6 text-center text-gray-500">
                            Không có hạng mục
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Chi phí khác */}
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                  Chi phí khác ({chiPhiKhac.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">Loại phí</th>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">DVT</th>
                        <th className="px-2 py-2 text-right font-semibold text-gray-700 dark:text-gray-200">% Phí</th>
                        <th className="px-2 py-2 text-right font-semibold text-gray-700 dark:text-gray-200">Thành tiền</th>
                        <th className="px-2 py-2 text-right font-semibold text-gray-700 dark:text-gray-200">Sau VAT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                      {chiPhiKhac.map((cpk) => (
                        <tr key={cpk["ID_CPK_PLHD"]}>
                          <td className="px-2 py-2 text-gray-700 dark:text-gray-200">{cpk["LOẠI PHÍ"]}</td>
                          <td className="px-2 py-2 text-gray-700 dark:text-gray-200">{cpk["DVT"]}</td>
                          <td className="px-2 py-2 text-right text-gray-700 dark:text-gray-200">
                            {parseNumber(cpk["PT PHÍ XD BAN ĐẦU"]).toLocaleString("vi-VN")}
                          </td>
                          <td className="px-2 py-2 text-right text-gray-700 dark:text-gray-200">
                            {formatCurrency(cpk["THÀNH TIỀN"])}
                          </td>
                          <td className="px-2 py-2 text-right font-semibold text-gray-900 dark:text-white">
                            {formatCurrency(cpk["THÀNH TIỀN SAU VAT"])}
                          </td>
                        </tr>
                      ))}
                      {!chiPhiKhac.length && (
                        <tr>
                          <td colSpan={5} className="px-2 py-6 text-center text-gray-500">
                            Không có chi phí khác
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* DKTT */}
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                  Điều kiện thanh toán ({dktt.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">Lần TT</th>
                        <th className="px-2 py-2 text-right font-semibold text-gray-700 dark:text-gray-200">% TT</th>
                        <th className="px-2 py-2 text-right font-semibold text-gray-700 dark:text-gray-200">Tiền TT</th>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">Trong vòng (ngày)</th>
                        <th className="px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">Sau khi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                      {dktt.map((d) => (
                        <tr key={d["IDDKTT"]}>
                          <td className="px-2 py-2 text-gray-700 dark:text-gray-200">{d["LẦN THANH TOÁN"]}</td>
                          <td className="px-2 py-2 text-right text-gray-700 dark:text-gray-200">
                            {parseNumber(d["PT THANH TOÁN"]).toLocaleString("vi-VN")}
                          </td>
                          <td className="px-2 py-2 text-right font-semibold text-gray-900 dark:text-white">
                            {formatCurrency(d["TIỀN THANH TOÁN"])}
                          </td>
                          <td className="px-2 py-2 text-gray-700 dark:text-gray-200">{d["THANH TOÁN TRONG VÒNG (NGÀY)"]}</td>
                          <td className="px-2 py-2 text-gray-700 dark:text-gray-200">{d["SAU KHI"]}</td>
                        </tr>
                      ))}
                      {!dktt.length && (
                        <tr>
                          <td colSpan={5} className="px-2 py-6 text-center text-gray-500">
                            Không có điều kiện thanh toán
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex justify-end gap-2">
            <button
              onClick={onPrint}
              className="px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 shadow-md flex items-center text-sm font-medium"
            >
              <Printer className="h-4 w-4 mr-2" />
              In phụ lục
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

/* ===================== EDIT PHỤ LỤC MODAL (4 TABS - FULL EDIT) ===================== */
function EditPhuLucModal({ phuLuc, hopDongList, khtnList, onClose, onSave }) {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(1);

  // Tab 1: Thông tin phụ lục
  const [formData, setFormData] = useState({
    "SỐ PHỤ LỤC": phuLuc["SỐ PHỤ LỤC"] || "",
    "SO_HD_REF": phuLuc["SO_HD_REF"] || "",
    "ID_KH_REF": phuLuc["ID_KH_REF"] || "",
    "ID_BG_REF": phuLuc["ID_BG_REF"] || "",
    "NGÀY PHỤ LỤC": formatDate(phuLuc["NGÀY PHỤ LỤC"]) || formatDate(new Date()),
    "TT TRƯỚC ƯU ĐÃI": parseNumber(phuLuc["TT TRƯỚC ƯU ĐÃI"]),
    "PT ƯU ĐÃI": parseNumber(phuLuc["PT ƯU ĐÃI"]),
    "TT ƯU ĐÃI": parseNumber(phuLuc["TT ƯU ĐÃI"]),
    "TT SAU ƯU ĐÃI": parseNumber(phuLuc["TT SAU ƯU ĐÃI"]),
    "PT VAT": parseNumber(phuLuc["PT VAT"]),
    "TT VAT": parseNumber(phuLuc["TT VAT"]),
    "TT SAU VAT": parseNumber(phuLuc["TT SAU VAT"]),
    "CHI PHÍ KHÁC": parseNumber(phuLuc["CHI PHÍ KHÁC"]),
    "TỔNG TIỀN": parseNumber(phuLuc["TỔNG TIỀN"]),
    "SỐ BUỔI": parseNumber(phuLuc["SỐ BUỔI"]),
    "THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)": phuLuc["THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)"] || "",
    "TỪ NGÀY": formatDate(phuLuc["TỪ NGÀY"]) || "",
    "ĐẾN NGÀY": formatDate(phuLuc["ĐẾN NGÀY"]) || "",
    "TRẠNG THÁI": phuLuc["TRẠNG THÁI"] || "Chờ duyệt",
  });

  // Tab 2: Hạng mục
  const [hangMucList, setHangMucList] = useState([]);
  const [loadingHangMuc, setLoadingHangMuc] = useState(true);

  // Tab 3: Chi phí khác
  const [chiPhiKhacList, setChiPhiKhacList] = useState([]);
  const [loadingChiPhiKhac, setLoadingChiPhiKhac] = useState(true);

  // Tab 4: Điều kiện thanh toán
  const [dieuKienTTList, setDieuKienTTList] = useState([]);
  const [loadingDKTT, setLoadingDKTT] = useState(true);

  const hd = useMemo(() => hopDongList.find((x) => x["SO_HD"] === formData["SO_HD_REF"]), [hopDongList, formData]);
  const kh = useMemo(() => khtnList.find((x) => x["ID_KH"] === formData["ID_KH_REF"]), [khtnList, formData]);

  // Load dữ liệu hiện có
  useEffect(() => {
    const loadData = async () => {
      const soPL = phuLuc["SỐ PHỤ LỤC"];

      try {
        // Load hạng mục
        setLoadingHangMuc(true);
        const hms = await authUtils.apiRequest("HANGMUC_PLHD", "Find", {
          Properties: {
            Locale: "vi-VN",
            Timezone: "Asia/Ho_Chi_Minh",
            Selector: `Filter(HANGMUC_PLHD, [SỐ PHỤ LỤC_REF] = "${soPL}")`,
          },
        });
        setHangMucList(hms || []);
        setLoadingHangMuc(false);

        // Load chi phí khác
        setLoadingChiPhiKhac(true);
        const cpk = await authUtils.apiRequest("CHIPHIKHAC_PLHD", "Find", {
          Properties: {
            Locale: "vi-VN",
            Timezone: "Asia/Ho_Chi_Minh",
            Selector: `Filter(CHIPHIKHAC_PLHD, [SỐ PHỤ LỤC_REF] = "${soPL}")`,
          },
        });
        setChiPhiKhacList(cpk || []);
        setLoadingChiPhiKhac(false);

        // Load điều kiện thanh toán
        setLoadingDKTT(true);
        const dktt = await authUtils.apiRequest("DKTT_PLHD", "Find", {
          Properties: {
            Locale: "vi-VN",
            Timezone: "Asia/Ho_Chi_Minh",
            Selector: `Filter(DKTT_PLHD, [SỐ PHỤ LỤC_REF] = "${soPL}")`,
          },
        });
        setDieuKienTTList(dktt || []);
        setLoadingDKTT(false);
      } catch (e) {
        console.error("Lỗi load dữ liệu:", e);
        toast.error("Không thể tải dữ liệu: " + (e.message || ""));
      }
    };

    loadData();
  }, [phuLuc]);

  // Auto calculate totals when items change
  useEffect(() => {
    const tongTruoc = hangMucList.reduce((sum, item) => sum + parseNumber(item["THÀNH TIỀN"]), 0);
    const tongUuDai = hangMucList.reduce((sum, item) => sum + parseNumber(item["TIỀN ƯU ĐÃI"]), 0);
    const tongSauUuDai = hangMucList.reduce((sum, item) => sum + parseNumber(item["TIỀN SAU ƯU ĐÃI"]), 0);
    const tongVat = hangMucList.reduce((sum, item) => sum + parseNumber(item["TIỀN VAT"]), 0);
    const tongSauVat = hangMucList.reduce((sum, item) => sum + parseNumber(item["TIỀN SAU VAT"]), 0);

    const tongChiPhiKhac = chiPhiKhacList.reduce((sum, item) => sum + parseNumber(item["THÀNH TIỀN SAU VAT"]), 0);

    setFormData((prev) => ({
      ...prev,
      "TT TRƯỚC ƯU ĐÃI": tongTruoc,
      "TT ƯU ĐÃI": tongUuDai,
      "TT SAU ƯU ĐÃI": tongSauUuDai,
      "TT VAT": tongVat,
      "TT SAU VAT": tongSauVat,
      "CHI PHÍ KHÁC": tongChiPhiKhac,
      "TỔNG TIỀN": tongSauVat + tongChiPhiKhac,
    }));
  }, [hangMucList, chiPhiKhacList]);

  // Auto calculate end date
  useEffect(() => {
    const tuNgay = formData["TỪ NGÀY"];
    const thangThucHien = parseNumber(formData["THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)"]);
    if (tuNgay && thangThucHien > 0) {
      const d = new Date(tuNgay);
      if (!isNaN(d.getTime())) {
        d.setMonth(d.getMonth() + thangThucHien);
        setFormData((prev) => ({ ...prev, "ĐẾN NGÀY": formatDate(d) }));
      }
    }
  }, [formData["TỪ NGÀY"], formData["THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)"]]);

  // Hàm tính toán lại giá trị cho 1 dòng hạng mục
  const calcHangMucLine = (line) => {
    const gia = parseNumber(line["Gia_ban"]);
    const sl = Math.max(0, parseNumber(line["SỐ LƯỢNG"]));
    const thanhTien = gia * sl;

    const ptUuDai = Math.max(0, Math.min(100, parseNumber(line["PT ƯU ĐÃI"])));
    const tienUuDai = (thanhTien * ptUuDai) / 100;
    const tienSauUuDai = thanhTien - tienUuDai;

    const ptVat = Math.max(0, Math.min(100, parseNumber(line["PT VAT"])));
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

  // Hàm update hạng mục
  const updateHangMuc = (index, patch) => {
    setHangMucList((prev) => prev.map((item, i) => (i === index ? calcHangMucLine({ ...item, ...patch }) : item)));
  };

  // Hàm xóa hạng mục
  const deleteHangMuc = (index) => {
    setHangMucList((prev) => prev.filter((_, i) => i !== index));
  };

  // Hàm thêm hạng mục mới
  const addHangMuc = () => {
    const newId = `${formData["SỐ PHỤ LỤC"]}_HM${String(hangMucList.length + 1).padStart(3, "0")}`;
    setHangMucList((prev) => [
      ...prev,
      {
        "ID_PLHD": newId,
        "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC"],
        "Ma_HHDV_REF": "",
        "Ten_hang_hoa_Dich_vu": "",
        "Thong_tin_chi_tiet": "",
        "DVT": "",
        "Gia_ban": 0,
        "SỐ LƯỢNG": 0,
        "THÀNH TIỀN": 0,
        "PT ƯU ĐÃI": 0,
        "TIỀN ƯU ĐÃI": 0,
        "TIỀN SAU ƯU ĐÃI": 0,
        "PT VAT": 0,
        "TIỀN VAT": 0,
        "TIỀN SAU VAT": 0,
        "GHI CHÚ": "",
      },
    ]);
  };

  // Hàm tính toán chi phí khác
  const calcChiPhiKhacLine = (line) => {
    const ttPhuLuc = parseNumber(line["TT PLHD"]);
    const ptPhi = parseNumber(line["PT PHÍ XD BAN ĐẦU"]);
    const thanhTien = (ttPhuLuc * ptPhi) / 100;

    const ptVat = parseNumber(line["PT VAT"]);
    const tienVat = (thanhTien * ptVat) / 100;
    const thanhTienSauVat = thanhTien + tienVat;

    return {
      ...line,
      "THÀNH TIỀN": thanhTien,
      "THÀNH TIỀN SAU VAT": thanhTienSauVat,
    };
  };

  // Hàm update chi phí khác
  const updateChiPhiKhac = (index, patch) => {
    setChiPhiKhacList((prev) => prev.map((item, i) => (i === index ? calcChiPhiKhacLine({ ...item, ...patch }) : item)));
  };

  // Hàm xóa chi phí khác
  const deleteChiPhiKhac = (index) => {
    setChiPhiKhacList((prev) => prev.filter((_, i) => i !== index));
  };

  // Hàm thêm chi phí khác mới
  const addChiPhiKhac = () => {
    const newId = `${formData["SỐ PHỤ LỤC"]}_CPK_${String(chiPhiKhacList.length + 1).padStart(3, "0")}`;
    setChiPhiKhacList((prev) => [
      ...prev,
      {
        "ID_CPK_PLHD": newId,
        "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC"],
        "LOẠI PHÍ": "",
        "DVT": "",
        "TT PLHD": 0,
        "PT PHÍ XD BAN ĐẦU": 0,
        "THÀNH TIỀN": 0,
        "PT VAT": 0,
        "THÀNH TIỀN SAU VAT": 0,
      },
    ]);
  };

  // Hàm tính toán điều kiện thanh toán
  const calcDKTTLine = (line) => {
    const ptThanhToan = parseNumber(line["PT THANH TOÁN"]);
    const tienThanhToan = (parseNumber(formData["TỔNG TIỀN"]) * ptThanhToan) / 100;

    return {
      ...line,
      "TIỀN THANH TOÁN": tienThanhToan,
    };
  };

  // Hàm update điều kiện thanh toán
  const updateDKTT = (index, patch) => {
    setDieuKienTTList((prev) => prev.map((item, i) => (i === index ? calcDKTTLine({ ...item, ...patch }) : item)));
  };

  // Hàm xóa điều kiện thanh toán
  const deleteDKTT = (index) => {
    setDieuKienTTList((prev) => prev.filter((_, i) => i !== index));
  };

  // Hàm thêm điều kiện thanh toán mới
  const addDKTT = () => {
    const newId = `${formData["SỐ PHỤ LỤC"]}_DKTT_${String(dieuKienTTList.length + 1).padStart(3, "0")}`;
    setDieuKienTTList((prev) => [
      ...prev,
      {
        "IDDKTT": newId,
        "SỐ PHỤ LỤC_REF": formData["SỐ PHỤ LỤC"],
        "LẦN THANH TOÁN": "",
        "PT THANH TOÁN": 0,
        "TIỀN THANH TOÁN": 0,
        "THANH TOÁN TRONG VÒNG (NGÀY)": "",
        "SAU KHI": "",
        "NỘI DUNG YÊU CẦU": "",
        "NỘI DUNG THANH TOÁN": "",
      },
    ]);
  };

  // Hàm save tất cả
  const handleSave = async () => {
    setLoading(true);
    try {
      console.log("=== BẮT ĐẦU CẬP NHẬT PHỤ LỤC ===");

      // 1) Update PHULUC_HOPDONG
      console.log("Bước 1: Update PHULUC_HOPDONG...");
      await authUtils.apiRequest("PHULUC_HOPDONG", "Edit", {
        Rows: [formData],
      });

      // 2) Xóa tất cả hạng mục cũ và thêm mới
      console.log("Bước 2: Xóa và thêm lại HANGMUC_PLHD...");
      const oldHangMucs = await authUtils.apiRequest("HANGMUC_PLHD", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: `Filter(HANGMUC_PLHD, [SỐ PHỤ LỤC_REF] = "${formData["SỐ PHỤ LỤC"]}")`,
        },
      });

      if (oldHangMucs && oldHangMucs.length > 0) {
        await authUtils.apiRequest("HANGMUC_PLHD", "Delete", {
          Rows: oldHangMucs.map((x) => ({ ID_PLHD: x["ID_PLHD"] })),
        });
      }

      if (hangMucList.length > 0) {
        await authUtils.apiRequest("HANGMUC_PLHD", "Add", {
          Rows: hangMucList,
        });
      }

      // 3) Xóa tất cả chi phí khác cũ và thêm mới
      console.log("Bước 3: Xóa và thêm lại CHIPHIKHAC_PLHD...");
      const oldChiPhiKhac = await authUtils.apiRequest("CHIPHIKHAC_PLHD", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: `Filter(CHIPHIKHAC_PLHD, [SỐ PHỤ LỤC_REF] = "${formData["SỐ PHỤ LỤC"]}")`,
        },
      });

      if (oldChiPhiKhac && oldChiPhiKhac.length > 0) {
        await authUtils.apiRequest("CHIPHIKHAC_PLHD", "Delete", {
          Rows: oldChiPhiKhac.map((x) => ({ ID_CPK_PLHD: x["ID_CPK_PLHD"] })),
        });
      }

      if (chiPhiKhacList.length > 0) {
        await authUtils.apiRequest("CHIPHIKHAC_PLHD", "Add", {
          Rows: chiPhiKhacList,
        });
      }

      // 4) Xóa tất cả điều kiện TT cũ và thêm mới
      console.log("Bước 4: Xóa và thêm lại DKTT_PLHD...");
      const oldDKTT = await authUtils.apiRequest("DKTT_PLHD", "Find", {
        Properties: {
          Locale: "vi-VN",
          Timezone: "Asia/Ho_Chi_Minh",
          Selector: `Filter(DKTT_PLHD, [SỐ PHỤ LỤC_REF] = "${formData["SỐ PHỤ LỤC"]}")`,
        },
      });

      if (oldDKTT && oldDKTT.length > 0) {
        await authUtils.apiRequest("DKTT_PLHD", "Delete", {
          Rows: oldDKTT.map((x) => ({ IDDKTT: x["IDDKTT"] })),
        });
      }

      if (dieuKienTTList.length > 0) {
        await authUtils.apiRequest("DKTT_PLHD", "Add", {
          Rows: dieuKienTTList,
        });
      }

      toast.success("Đã cập nhật phụ lục thành công!");
      await onSave(formData);
      onClose();
    } catch (e) {
      console.error("LỖI CẬP NHẬT PHỤ LỤC:", e);
      toast.error("Không thể cập nhật phụ lục: " + (e.message || "Lỗi không xác định"));
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 1, name: "Thông tin phụ lục", icon: FileText },
    { id: 2, name: "Hạng mục", icon: FileText },
    { id: 3, name: "Chi phí khác", icon: FileText },
    { id: 4, name: "Điều kiện TT", icon: FileText },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-2 overflow-hidden">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col">
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
            <Pencil className="h-5 w-5 mr-2 text-indigo-600" />
            Chỉnh sửa phụ lục {formData["SỐ PHỤ LỤC"]}
          </h2>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 p-1 rounded-lg">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Thông tin tham chiếu */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-700 dark:to-gray-600 rounded-xl p-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Hợp đồng:</span>
                <span className="ml-2 font-semibold text-blue-600 dark:text-blue-400">{formData["SO_HD_REF"]}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Khách hàng:</span>
                <span className="ml-2 font-semibold">{kh?.["TÊN CÔNG TY"] || "-"}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600 dark:text-gray-400">Ngày HĐ:</span>
                <span className="ml-2 font-semibold">{formatDisplayDate(hd?.["NGÀY HỢP ĐỒNG"])}</span>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200 dark:border-gray-700">
            <div className="flex space-x-1 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${activeTab === tab.id
                      ? "text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                      }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Content */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            {/* TAB 1: Thông tin phụ lục */}
            {activeTab === 1 && (
              <div className="space-y-4">
                <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3">
                  Thông tin phụ lục
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Số phụ lục *</label>
                    <input
                      value={formData["SỐ PHỤ LỤC"]}
                      readOnly
                      className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Ngày phụ lục *</label>
                    <input
                      type="date"
                      value={formData["NGÀY PHỤ LỤC"]}
                      onChange={(e) => setFormData((prev) => ({ ...prev, "NGÀY PHỤ LỤC": e.target.value }))}
                      className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">PT ƯU ĐÃI (%)</label>
                    <input
                      type="number"
                      value={parseNumber(formData["PT ƯU ĐÃI"])}
                      onChange={(e) => setFormData((prev) => ({ ...prev, "PT ƯU ĐÃI": parseFloat(e.target.value) || 0 }))}
                      className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">PT VAT (%)</label>
                    <input
                      type="number"
                      value={parseNumber(formData["PT VAT"])}
                      onChange={(e) => setFormData((prev) => ({ ...prev, "PT VAT": parseFloat(e.target.value) || 0 }))}
                      className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Thời gian thực hiện (tháng)</label>
                    <input
                      type="number"
                      value={parseNumber(formData["THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)"])}
                      onChange={(e) => setFormData((prev) => ({ ...prev, "THỜI GIAN THỰC HIỆN DỰ KIẾN (Tháng)": e.target.value }))}
                      className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                      placeholder="Số tháng"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Từ ngày</label>
                    <input
                      type="date"
                      value={formData["TỪ NGÀY"] || ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, "TỪ NGÀY": e.target.value }))}
                      className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Đến ngày (tự tính)</label>
                    <input
                      type="date"
                      value={formData["ĐẾN NGÀY"] || ""}
                      readOnly
                      className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Số buổi</label>
                    <input
                      type="number"
                      value={parseNumber(formData["SỐ BUỔI"])}
                      onChange={(e) => setFormData((prev) => ({ ...prev, "SỐ BUỔI": parseFloat(e.target.value) || 0 }))}
                      className="w-full text-sm px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">
                    Trạng thái
                  </label>
                  <select
                    value={formData["TRẠNG THÁI"]}
                    onChange={(e) => setFormData({ ...formData, "TRẠNG THÁI": e.target.value })}
                    className="w-full text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  >
                    <option value="Chờ duyệt">Chờ duyệt</option>
                    <option value="Đã duyệt">Đã duyệt</option>
                  </select>
                </div>

                {/* Tổng kết */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 p-4 rounded-lg border border-green-200 dark:border-green-700">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">TT trước ưu đãi</div>
                      <div className="font-semibold text-gray-900 dark:text-white">{formatCurrency(formData["TT TRƯỚC ƯU ĐÃI"])}</div>
                    </div>
                    <div>
                      <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">TT ưu đãi</div>
                      <div className="font-semibold text-red-600 dark:text-red-400">-{formatCurrency(formData["TT ƯU ĐÃI"])}</div>
                    </div>
                    <div>
                      <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">TT VAT</div>
                      <div className="font-semibold text-gray-900 dark:text-white">{formatCurrency(formData["TT VAT"])}</div>
                    </div>
                    <div>
                      <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">Chi phí khác</div>
                      <div className="font-semibold text-gray-900 dark:text-white">{formatCurrency(formData["CHI PHÍ KHÁC"])}</div>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-green-200 dark:border-green-700 flex justify-between items-center">
                    <span className="font-bold text-gray-800 dark:text-white">TỔNG TIỀN PHỤ LỤC:</span>
                    <span className="font-bold text-xl text-green-700 dark:text-green-400">{formatCurrency(formData["TỔNG TIỀN"])}</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Hạng mục */}
            {activeTab === 2 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                    Hạng mục ({hangMucList.length})
                  </h3>
                  <button
                    onClick={addHangMuc}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm flex items-center"
                  >
                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                    Thêm hạng mục
                  </button>
                </div>

                {loadingHangMuc ? (
                  <div className="text-center py-6 text-gray-500">Đang tải...</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-xs">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Tên HHDV</th>
                          <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">DVT</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">SL</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Đơn giá</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Thành tiền</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">PT ƯĐ (%)</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Tiền ƯĐ</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Sau ƯĐ</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">PT VAT (%)</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Tiền VAT</th>
                          <th className="px-2 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Sau VAT</th>
                          <th className="px-2 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                        {hangMucList.map((item, idx) => (
                          <tr key={idx}>
                            <td className="px-2 py-2 text-xs text-gray-800 dark:text-gray-100">
                              <input
                                value={item["Ten_hang_hoa_Dich_vu"] || ""}
                                onChange={(e) => updateHangMuc(idx, { "Ten_hang_hoa_Dich_vu": e.target.value })}
                                className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                              />
                            </td>
                            <td className="px-2 py-2 max-w-[80px]">
                              <input
                                value={item["DVT"] || ""}
                                onChange={(e) => updateHangMuc(idx, { DVT: e.target.value })}
                                className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                              />
                            </td>
                            <td className="px-2 py-2 max-w-[80px]">
                              <input
                                type="number"
                                value={parseNumber(item["SỐ LƯỢNG"])}
                                onChange={(e) => updateHangMuc(idx, { "SỐ LƯỢNG": e.target.value })}
                                className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                              />
                            </td>
                            <td className="px-2 py-2 max-w-[120px]">
                              <input
                                type="number"
                                value={parseNumber(item["Gia_ban"])}
                                onChange={(e) => updateHangMuc(idx, { Gia_ban: e.target.value })}
                                className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                              />
                            </td>
                            <td className="px-2 py-2 text-xs text-right text-gray-700 dark:text-gray-200">
                              {formatCurrency(item["THÀNH TIỀN"])}
                            </td>
                            <td className="px-2 py-2 max-w-[80px]">
                              <input
                                type="number"
                                value={parseNumber(item["PT ƯU ĐÃI"])}
                                onChange={(e) => updateHangMuc(idx, { "PT ƯU ĐÃI": e.target.value })}
                                className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                              />
                            </td>
                            <td className="px-2 py-2 text-xs text-right text-gray-700 dark:text-gray-200">
                              {formatCurrency(item["TIỀN ƯU ĐÃI"])}
                            </td>
                            <td className="px-2 py-2 text-xs text-right text-gray-700 dark:text-gray-200">
                              {formatCurrency(item["TIỀN SAU ƯU ĐÃI"])}
                            </td>
                            <td className="px-2 py-2 max-w-[80px]">
                              <input
                                type="number"
                                value={parseNumber(item["PT VAT"])}
                                onChange={(e) => updateHangMuc(idx, { "PT VAT": e.target.value })}
                                className="w-full text-xs px-1 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                              />
                            </td>
                            <td className="px-2 py-2 text-xs text-right text-gray-700 dark:text-gray-200">
                              {formatCurrency(item["TIỀN VAT"])}
                            </td>
                            <td className="px-2 py-2 text-xs text-right font-semibold text-gray-800 dark:text-gray-100">
                              {formatCurrency(item["TIỀN SAU VAT"])}
                            </td>
                            <td className="px-2 py-2 text-center">
                              <button
                                onClick={() => deleteHangMuc(idx)}
                                className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                                title="Xóa"
                              >
                                <Trash className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {!hangMucList.length && (
                          <tr>
                            <td colSpan={12} className="px-3 py-6 text-center text-sm text-gray-500">
                              Chưa có hạng mục. Nhấn "Thêm hạng mục" để thêm mới.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: Chi phí khác */}
            {activeTab === 3 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                    Chi phí khác ({chiPhiKhacList.length})
                  </h3>
                  <button
                    onClick={addChiPhiKhac}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm flex items-center"
                  >
                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                    Thêm chi phí
                  </button>
                </div>

                {loadingChiPhiKhac ? (
                  <div className="text-center py-6 text-gray-500">Đang tải...</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Loại phí</th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">DVT</th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">TT phụ lục</th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">% Phí</th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Thành tiền</th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">PT VAT (%)</th>
                          <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Sau VAT</th>
                          <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                        {chiPhiKhacList.map((item, idx) => (
                          <tr key={idx}>
                            <td className="px-3 py-2">
                              <input
                                value={item["LOẠI PHÍ"] || ""}
                                onChange={(e) => updateChiPhiKhac(idx, { "LOẠI PHÍ": e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white font-medium"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                value={item["DVT"] || ""}
                                onChange={(e) => updateChiPhiKhac(idx, { DVT: e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                value={parseNumber(item["TT PLHD"])}
                                onChange={(e) => updateChiPhiKhac(idx, { "TT PLHD": e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                value={parseNumber(item["PT PHÍ XD BAN ĐẦU"])}
                                onChange={(e) => updateChiPhiKhac(idx, { "PT PHÍ XD BAN ĐẦU": e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                              />
                            </td>
                            <td className="px-3 py-2 text-sm text-right text-green-700 dark:text-green-400 font-semibold">
                              {formatCurrency(item["THÀNH TIỀN"])}
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                value={parseNumber(item["PT VAT"])}
                                onChange={(e) => updateChiPhiKhac(idx, { "PT VAT": e.target.value })}
                                className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                              />
                            </td>
                            <td className="px-3 py-2 text-sm text-right font-bold text-green-700 dark:text-green-400">
                              {formatCurrency(item["THÀNH TIỀN SAU VAT"])}
                            </td>
                            <td className="px-3 py-2 text-center">
                              <button
                                onClick={() => deleteChiPhiKhac(idx)}
                                className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                                title="Xóa"
                              >
                                <Trash className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {!chiPhiKhacList.length && (
                          <tr>
                            <td colSpan={8} className="px-3 py-6 text-center text-sm text-gray-500">
                              Chưa có chi phí khác. Nhấn "Thêm chi phí" để thêm mới.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: Điều kiện thanh toán */}
            {activeTab === 4 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-800 dark:text-white">
                    Điều kiện thanh toán ({dieuKienTTList.length})
                  </h3>
                  <button
                    onClick={addDKTT}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm flex items-center"
                  >
                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                    Thêm ĐKTT
                  </button>
                </div>

                {loadingDKTT ? (
                  <div className="text-center py-6 text-gray-500">Đang tải...</div>
                ) : (
                  <>
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-3 text-sm text-yellow-800 dark:text-yellow-200">
                      <strong>Lưu ý:</strong> Tiền thanh toán sẽ được tính lại dựa trên <strong>tổng tiền phụ lục</strong> ({formatCurrency(formData["TỔNG TIỀN"])}).
                    </div>

                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                          <tr>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Lần thanh toán</th>
                            <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">% Thanh toán</th>
                            <th className="px-3 py-2 text-right text-xs font-semibold text-gray-700 dark:text-gray-200">Tiền thanh toán</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Nội dung yêu cầu</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-200">Nội dung thanh toán</th>
                            <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 dark:text-gray-200">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800">
                          {dieuKienTTList.map((item, idx) => (
                            <tr key={idx}>
                              <td className="px-3 py-2 max-w-[50px]">
                                <input
                                  value={item["LẦN THANH TOÁN"] || ""}
                                  onChange={(e) => updateDKTT(idx, { "LẦN THANH TOÁN": e.target.value })}
                                  className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white font-medium"
                                />
                              </td>
                              <td className="px-3 py-2 max-w-[60px]">
                                <input
                                  type="number"
                                  value={parseNumber(item["PT THANH TOÁN"])}
                                  onChange={(e) => updateDKTT(idx, { "PT THANH TOÁN": e.target.value })}
                                  className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-right"
                                />
                              </td>
                              <td className="px-3 py-2 text-sm text-right font-semibold text-green-700 dark:text-green-400">
                                {formatCurrency(item["TIỀN THANH TOÁN"])}
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  value={item["NỘI DUNG YÊU CẦU"] || ""}
                                  onChange={(e) => updateDKTT(idx, { "NỘI DUNG YÊU CẦU": e.target.value })}
                                  className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  value={item["NỘI DUNG THANH TOÁN"] || ""}
                                  onChange={(e) => updateDKTT(idx, { "NỘI DUNG THANH TOÁN": e.target.value })}
                                  className="w-full text-sm px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                                />
                              </td>
                              <td className="px-3 py-2 text-center">
                                <button
                                  onClick={() => deleteDKTT(idx)}
                                  className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                                  title="Xóa"
                                >
                                  <Trash className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                          {!dieuKienTTList.length && (
                            <tr>
                              <td colSpan={6} className="px-3 py-6 text-center text-sm text-gray-500">
                                Chưa có điều kiện thanh toán. Nhấn "Thêm ĐKTT" để thêm mới.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Đang chỉnh sửa: <strong>{hangMucList.length}</strong> hạng mục,
              <strong className="ml-2">{chiPhiKhacList.length}</strong> chi phí khác,
              <strong className="ml-2">{dieuKienTTList.length}</strong> điều kiện TT
            </div>
            <div className="flex gap-2">
              <button
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium"
              >
                Hủy
              </button>
              <button
                onClick={handleSave}
                disabled={loading}
                className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-lg hover:from-indigo-700 hover:to-indigo-800 shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Đang lưu..." : "Lưu tất cả thay đổi"}
              </button>
            </div>
          </div>
        </div>
      </div >
    </div >
  );
}

