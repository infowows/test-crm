import React, { useState } from "react";
import { X } from "lucide-react";

/* ===================== PRINT BIEN BAN MODAL ===================== */
export default function PrintBienBanModal({ data, onClose }) {
  const [hiddenColumns, setHiddenColumns] = useState([]);

  if (!data) return null;

  const { hangMuc, phuLuc, hopDong, khachHang } = data;

  const today = new Date();
  const day = today.getDate();
  const month = today.getMonth() + 1;
  const year = today.getFullYear();

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    const printContent = document.querySelector('.print-content').innerHTML;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Biên Bản Bàn Giao</title>
        <style>

          body {
            font-family: "Times New Roman", Times, serif;
            font-size: 13px;
            margin: 0;
            padding: 0;
            color: #000;
          }

          table {
            border-collapse: collapse;
            width: 100%;
          }

          .header-table {
            width: 100%;
            margin-bottom: 10px;
          }

          .header-table td {
            border: none;
            padding: 2px 5px;
            font-size: 12px;
            vertical-align: middle;
          }

          h2 {
            text-align: center;
            font-weight: bold;
            font-size: 16px;
            margin: 10px 0;
            text-transform: uppercase;
          }

          .info-table {
            width: 100%;
            border-collapse: collapse;
            margin: 10px 0;
          }

          .info-table td {
            padding: 3px 0;
            font-size: 13px;
            line-height: 1.5;
            border: none;
          }

          .data-table {
            margin: 15px 0;
            font-size: 13px;
          }

          .data-table th,
          .data-table td {
            border: 1px solid #000;
            padding: 6px;
            text-align: center;
            vertical-align: middle;
          }

          .data-table th {
            background-color: #e8e8e8;
            color: #000;
            font-weight: bold;
            font-size: 13px;
          }

          .data-table td.text-left {
            text-align: left;
          }

          .signature-section {
            margin-top: 20px;
          }

          .signature-table {
            width: 100%;
            border-collapse: collapse;
          }

          .signature-table td {
            padding: 10px;
            text-align: center;
            font-size: 13px;
            vertical-align: top;
            border: none;
          }

          p {
            margin: 4px 0;
            font-size: 13px;
            line-height: 1.4;
          }

          strong {
            font-weight: bold;
          }

          img {
            max-width: 80px;
            height: auto;
          }
        </style>
      </head>
      <body>
        ${printContent}
      </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };

  const toggleColumn = (colIndex) => {
    setHiddenColumns(prev => {
      if (prev.includes(colIndex)) {
        return prev.filter(i => i !== colIndex);
      } else {
        return [...prev, colIndex];
      }
    });
  };

  const columns = [
    { index: 0, label: "STT", width: "5%" },
    { index: 1, label: "Mã sản phẩm", width: "10%" },
    { index: 2, label: "Tên sản phẩm", width: "10%" },
    { index: 3, label: "Mô tả sản phẩm", width: "25%" },
    { index: 4, label: "Đơn vị tính", width: "6%" },
    { index: 5, label: "Số lượng", width: "5%" },
    { index: 6, label: "Tên ứng viên", width: "10%" },
    { index: 7, label: "Link bàn giao", width: "10%" },
    { index: 8, label: "Người tiếp nhận", width: "10%" },
    { index: 9, label: "Ghi chú", width: "10%" },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 overflow-hidden">
      <div className="bg-white w-full h-full overflow-auto print-wrapper">
        <style>{`
          @media print {

            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }

            body {
              font-family: "Times New Roman", Times, serif;
              font-size: 13px;
              margin: 0;
              padding: 0;
              color: #000;
            }

            .no-print {
              display: none !important;
            }

            table {
              border-collapse: collapse;
              width: 100%;
            }

            .header-table {
              width: 100%;
              margin-bottom: 10px;
            }

            .header-table td {
              border: none;
              padding: 2px 5px;
              font-size: 12px;
              vertical-align: middle;
            }

            h2 {
              text-align: center;
              font-weight: bold;
              font-size: 16px !important;
              margin: 10px 0 !important;
              text-transform: uppercase;
            }

            .info-table {
              width: 100%;
              border-collapse: collapse;
              margin: 10px 0;
            }

            .info-table td {
              padding: 3px 0;
              font-size: 13px;
              line-height: 1.5;
              border: none;
            }

            .data-table {
              margin: 15px 0;
              font-size: 13px;
            }

            .data-table th,
            .data-table td {
              border: 1px solid #000;
              padding: 6px;
              text-align: center;
              vertical-align: middle;
            }

            .data-table th {
              background-color: #e8e8e8;
              color: #000;
              font-weight: bold;
              font-size: 13px;
            }

            .data-table td.text-left {
              text-align: left;
            }

            .signatures {
              margin-top: 20px;
              display: flex;
              justify-content: space-between;
              text-align: center;
              font-size: 13px;
            }

            .signature-box {
              flex: 1;
              margin: 0 10px;
            }

            .signature-title {
              font-weight: bold;
              margin-bottom: 40px;
            }

            p {
              margin: 4px 0;
              font-size: 13px;
              line-height: 1.4;
            }

            strong {
              font-weight: bold;
            }

            img {
              max-width: 80px !important;
              height: auto !important;
            }
          }

          /* Styles cho màn hình */
          @media screen {
            .print-content {
              width: 29.7cm;
              min-height: 21cm;
              padding: 30px;
              margin: 20px auto;
              background: white;
              box-shadow: 0 0 10px rgba(0,0,0,0.1);
              font-family: "Times New Roman", Times, serif;
              font-size: 13px;
            }
            
            .header-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 10px;
            }
            
            .header-table td {
              padding: 2px 5px;
              font-size: 13px;
            }
            
            h2 {
              text-align: center;
              font-weight: bold;
              font-size: 17px;
              margin: 12px 0;
              text-transform: uppercase;
            }
            
            .info-table {
              width: 100%;
              border-collapse: collapse;
              margin: 10px 0;
            }
            
            .info-table td {
              padding: 4px 0;
              font-size: 13px;
              line-height: 1.5;
            }
            
            .data-table {
              width: 100%;
              border-collapse: collapse;
              margin: 15px 0;
            }
            
            .data-table th,
            .data-table td {
              border: 1px solid #000;
              padding: 8px;
              font-size: 13px;
            }
            
            .data-table th {
              background-color: #f8f9fa;
              text-align: center;
              font-weight: bold;
              font-size: 13px;
            }
            
            .signature-table {
              width: 100%;
              margin-top: 25px;
            }
            
            .signature-table td {
              padding: 10px;
              text-align: center;
              font-size: 13px;
            }

            p {
              margin: 5px 0;
              font-size: 13px;
              line-height: 1.5;
            }

            img {
              max-width: 80px;
              height: auto;
            }
          }
        `}</style>

        {/* Buttons - No Print */}
        <div className="no-print fixed bottom-5 right-5 flex gap-2 z-50">
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-lg"
          >
            In biên bản
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 shadow-lg flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Đóng
          </button>
        </div>

        {/* Column Toggle - No Print */}
        <div className="no-print p-4 bg-gray-50 border-b sticky top-0 z-40">
          <p className="text-sm font-semibold mb-2">Ẩn/Hiện cột:</p>
          <div className="flex flex-wrap gap-2">
            {columns.map(col => (
              <button
                key={col.index}
                onClick={() => toggleColumn(col.index)}
                className={`px-3 py-1 text-xs rounded ${
                  hiddenColumns.includes(col.index)
                    ? 'bg-gray-300 text-gray-600'
                    : 'bg-blue-500 text-white'
                }`}
              >
                {col.label}
              </button>
            ))}
          </div>
        </div>

        {/* Print Content */}
        <div className="print-content">
          {/* Header */}
          <table className="header-table">
            <tbody>
              <tr>
                <td rowSpan={4} style={{ width: '90px', verticalAlign: 'top', paddingTop: '0' }}>
                  <img
                    src="https://rndwows.github.io/hcnswows/logowows.jpg"
                    alt="Logo"
                    style={{ width: '80px', height: 'auto' }}
                  />
                </td>
                <td rowSpan={4} style={{ textAlign: 'center', verticalAlign: 'middle', paddingLeft: '8px', paddingRight: '8px' }}>
                  <strong style={{ fontSize: '14px' }}>
                    CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS
                  </strong>
                </td>
                <td style={{ width: '110px', fontSize: '12px' }}>Mã hiệu:</td>
                <td style={{ width: '145px', fontSize: '12px' }}>WS-KD-QT02/BM04</td>
              </tr>
              <tr>
                <td style={{ fontSize: '12px' }}>Lần ban hành:</td>
                <td style={{ fontSize: '12px' }}>01</td>
              </tr>
              <tr>
                <td style={{ fontSize: '12px' }}>Ngày ban hành:</td>
                <td style={{ fontSize: '12px' }}>01/07/2024</td>
              </tr>
              <tr>
                <td style={{ fontSize: '12px' }}>Số:</td>
                <td style={{ fontSize: '12px' }}>{phuLuc?.['SỐ PHỤ LỤC'] || ''}</td>
              </tr>
            </tbody>
          </table>

          <h2>BIÊN BẢN BÀN GIAO SẢN PHẨM/DỊCH VỤ</h2>

          <p style={{ fontStyle: 'italic', fontSize: '13px', marginTop: '8px' }}>
            Căn cứ vào hợp đồng kinh tế số: <strong>{hopDong?.['SO_HD'] || ''}</strong>
          </p>

          <p style={{ fontStyle: 'italic', fontSize: '13px', marginBottom: '8px' }}>
            Thành phố Hồ Chí Minh, Ngày {day} Tháng {month} Năm {year}
          </p>

          {/* Company Information */}
          <table className="info-table">
            <tbody>
              <tr>
                <td style={{ fontWeight: 'bold', width: '22%' }}>Bên Cung cấp Dịch vụ (Bên A):</td>
                <td colSpan={3} style={{ fontWeight: 'bold' }}>CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</td>
              </tr>
              <tr>
                <td>Mã số doanh nghiệp:</td>
                <td colSpan={3}>3702278001</td>
              </tr>
              <tr>
                <td>Địa chỉ:</td>
                <td colSpan={3}>Thửa đất số 131, tờ bản đồ số 7, đường ĐT 747, Tổ 3, Phường Hội Nghĩa, Thành Phố Tân Uyên, Tỉnh Bình Dương</td>
              </tr>
              <tr>
                <td>Đại diện theo pháp luật:</td>
                <td style={{ fontWeight: 'bold', width: '28%' }}>Bà Đỗ Thị Kim Thủy</td>
                <td style={{ fontWeight: 'bold', width: '12%' }}>Chức vụ:</td>
                <td style={{ width: '38%' }}>Tổng giám đốc</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 'bold' }}>Bên Yêu cầu Dịch vụ (Bên B):</td>
                <td colSpan={3} style={{ fontWeight: 'bold' }}>
                  {khachHang?.['TÊN CÔNG TY'] || ''}
                </td>
              </tr>
              <tr>
                <td>Mã số doanh nghiệp:</td>
                <td colSpan={3}>{khachHang?.['MÃ SỐ THUẾ'] || ''}</td>
              </tr>
              <tr>
                <td>Địa chỉ:</td>
                <td colSpan={3}>{khachHang?.['ĐỊA CHỈ TRÊN HỢP ĐỒNG'] || ''}</td>
              </tr>
              <tr>
                <td>Đại diện:</td>
                <td style={{ fontWeight: 'bold' }}>{khachHang?.['NGƯỜI ĐẠI DIỆN'] || ''}</td>
                <td style={{ fontWeight: 'bold' }}>Chức vụ:</td>
                <td>{khachHang?.['CHỨC VỤ'] || ''}</td>
              </tr>
              <tr>
                <td>Số điện thoại:</td>
                <td>{khachHang?.['SỐ ĐIỆN THOẠI'] || ''}</td>
                <td style={{ fontWeight: 'bold' }}>Email:</td>
                <td>{khachHang?.['EMAIL'] || ''}</td>
              </tr>
            </tbody>
          </table>

          <p style={{ fontStyle: 'italic', fontSize: '13px', marginTop: '6px', marginBottom: '6px' }}>
            Hai bên cùng thống nhất bàn giao và nhận các sản phẩm/dịch vụ như sau:
          </p>

          {/* Data Table */}
          <table className="data-table">
            <thead>
              <tr>
                {columns.map(col => (
                  !hiddenColumns.includes(col.index) && (
                    <th key={col.index} style={{ width: col.width }}>
                      {col.label}
                    </th>
                  )
                ))}
              </tr>
            </thead>
            <tbody>
              {(hangMuc || []).map((item, index) => (
                <tr key={index}>
                  {!hiddenColumns.includes(0) && (
                    <td style={{ textAlign: 'center' }}>{index + 1}</td>
                  )}
                  {!hiddenColumns.includes(1) && (
                    <td>{item['Ma_HHDV_REF'] || ''}</td>
                  )}
                  {!hiddenColumns.includes(2) && (
                    <td>{item['Ten_hang_hoa_Dich_vu'] || ''}</td>
                  )}
                  {!hiddenColumns.includes(3) && (
                    <td style={{ whiteSpace: 'pre-wrap', textAlign: 'left' }}>
                      {item['Thong_tin_chi_tiet'] || ''}
                    </td>
                  )}
                  {!hiddenColumns.includes(4) && (
                    <td style={{ textAlign: 'center' }}>{item['DVT'] || ''}</td>
                  )}
                  {!hiddenColumns.includes(5) && (
                    <td style={{ textAlign: 'center' }}>{item['SỐ LƯỢNG'] || ''}</td>
                  )}
                  {!hiddenColumns.includes(6) && <td></td>}
                  {!hiddenColumns.includes(7) && <td></td>}
                  {!hiddenColumns.includes(8) && <td></td>}
                  {!hiddenColumns.includes(9) && (
                    <td>{item['GHI CHÚ'] || ''}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          <p style={{ fontStyle: 'italic', fontSize: '13px', marginTop: '8px' }}>
            Hai bên đồng ý, thống nhất, và ký tên xác nhận. Biên bản này được lập thành 02 bản, mỗi bên giữ một bản và có giá trị pháp lý như nhau.
          </p>

          {/* Signature */}
          <div className="signature-section">
            <table className="signature-table">
              <tbody>
                <tr>
                  <td style={{ width: '50%' }}>
                    <strong style={{ fontSize: '14px' }}>BÊN BÀN GIAO</strong><br />
                    <strong style={{ fontSize: '14px' }}>CÔNG TY CỔ PHẦN TẬP ĐOÀN WOWS</strong>
                  </td>
                  <td style={{ width: '50%' }}>
                    <strong style={{ fontSize: '14px' }}>BÊN NHẬN BÀN GIAO</strong><br />
                    <strong style={{ fontSize: '14px' }}>{khachHang?.['TÊN CÔNG TY'] || ''}</strong>
                  </td>
                </tr>
                <tr>
                  <td>
                    <div style={{ marginTop: '5px', fontSize: '12px', fontStyle: 'italic' }}>(Ký, đóng dấu và ghi rõ họ tên)</div>
                    <div style={{ height: '60px' }}></div>
                  </td>
                  <td>
                    <div style={{ marginTop: '5px', fontSize: '12px', fontStyle: 'italic' }}>(Ký, đóng dấu và ghi rõ họ tên)</div>
                    <div style={{ height: '60px' }}></div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
