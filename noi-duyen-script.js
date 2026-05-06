/**
 * ============================================
 * GOOGLE APPS SCRIPT — NỐI DUYÊN AI
 * ============================================
 * 
 * HƯỚNG DẪN CÀI ĐẶT:
 * 
 * 1. Mở Google Sheet: https://docs.google.com/spreadsheets/d/1-ttURHzgZkcDj3ImmAUslq-tA8N_r1XWLnJnP0v_tYo/edit?usp=sharing
 * 2. Vào menu: Extensions > Apps Script
 * 3. Xoá code mặc định, paste toàn bộ code này vào
 * 4. Nhấn "Deploy" > "New deployment"
 * 5. Chọn type: "Web app"
 * 6. Settings:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 7. Click "Deploy" > Copy URL
 * 8. Paste URL vào file app.js, dòng: const GOOGLE_SHEET_URL = '...'
 * 
 * QUAN TRỌNG: Sau khi deploy, chạy function setupSheet() 1 lần để tạo headers
 */

// ===== TELEGRAM BOT CONFIGURATION =====
// 1. Lấy Token từ BotFather (Telegram) điền vào đây
const TELEGRAM_BOT_TOKEN = '8639306353:AAFVwFEku8apvyrVSlXBn42qfbQTjwJrX3s';
const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

// 2. Điền link Web App URL của chính file code này (sau khi Deploy) vào đây
const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycby5l8lfkJS_uKYYiOMgjy5ax7_qt_-IKYnoxw8FHx-mr39NVXllHKtdJxTt2WP8DCqdrw/exec';

// 3. Hàm này để liên kết Bot với Webhook (chạy 1 lần duy nhất trên Apps Script bằng tay)
function setTelegramWebhook() {
  const url = `${TELEGRAM_API}/setWebhook?url=${WEB_APP_URL}`;
  const response = UrlFetchApp.fetch(url);
  Logger.log('Kết nối Webhook: ' + response.getContentText());
}


// ===== SETUP HEADERS =====
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName('nối duyên_data');

  if (!sheet) {
    sheet = ss.insertSheet('nối duyên_data');
  }

  const headers = [
    'Timestamp',
    'Nguồn',
    'Họ Tên',
    'Giới Tính',
    'Ngày Sinh',
    'Giờ Sinh',
    'SĐT (Telegram)',
    'Email',
    'Ghi Chú / Mong Muốn',
    'Can Chi',
    'Mệnh',
    'Cung Hoàng Đạo',
    'Số Chủ Đạo',
    'Kiểu Người',
    'Hợp Mệnh',
    'Hợp Số',
    'Điểm Duyên',
    'Tóm Tắt Tử Vi',
    'Trạng Thái',
    'Gói Đăng Ký',
    'Đã Ghép Đôi Với',
    'Ghi Chú Admin'
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

  // Style header row
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setBackground('#C2185B');
  headerRange.setFontColor('#FFFFFF');
  headerRange.setFontWeight('bold');
  headerRange.setHorizontalAlignment('center');

  // Auto resize columns
  for (let i = 1; i <= headers.length; i++) {
    sheet.autoResizeColumn(i);
  }

  // Set column widths for key columns
  sheet.setColumnWidth(1, 160); // Timestamp
  sheet.setColumnWidth(3, 150); // Họ Tên
  sheet.setColumnWidth(7, 130); // SĐT
  sheet.setColumnWidth(18, 300); // Tóm Tắt

  // Freeze header row
  sheet.setFrozenRows(1);

  // DuyenCard Setup: ĐốiTác_Data
  let dealsSheet = ss.getSheetByName('ĐốiTác_Data');
  if (!dealsSheet) {
    dealsSheet = ss.insertSheet('ĐốiTác_Data');
    const dealHeaders = ['Timestamp', 'Deal ID', 'Tên Đối Tác', 'Ưu Đãi', 'Mô Tả', 'Danh Mục', 'Tag Giảm Giá', 'Hình Ảnh (File/URL)', 'Trạng Thái'];
    dealsSheet.getRange(1, 1, 1, dealHeaders.length).setValues([dealHeaders]);
    dealsSheet.getRange(1, 1, 1, dealHeaders.length).setBackground('#d6336c').setFontColor('#FFFFFF').setFontWeight('bold');
  }

  let historySheet = ss.getSheetByName('DuyenCard_History');
  if (!historySheet) {
    historySheet = ss.insertSheet('DuyenCard_History');
    historySheet.getRange(1, 1, 1, 5).setValues([['Timestamp', 'User ID', 'Partner', 'Voucher Code', 'Status']]);
    historySheet.getRange(1, 1, 1, 5).setBackground('#495057').setFontColor('#FFFFFF').setFontWeight('bold');
  }

  Logger.log('✅ Sheet đã được setup thành công!');
}

// ===== CORS PREFLIGHT =====
function doOptions(e) {
  return ContentService.createTextOutput('')
    .setMimeType(ContentService.MimeType.TEXT);
}

// ===== TEST: Chạy tay trong Apps Script Editor để kiểm tra kết nối sheet =====
function testSaveData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('nối duyên_data');
    if (!sheet) {
      Logger.log('❌ Sheet "nối duyên_data" KHÔNG TỒN TẠI. Đang tạo...');
      setupSheet();
      sheet = ss.getSheetByName('nối duyên_data');
    }
    sheet.appendRow([
      new Date().toLocaleString('vi-VN'),
      'TEST',
      'Test User',
      'Nam',
      '01/01/2000',
      '12:00',
      "'0900000000",
      'test@test.com',
      'Kiểm tra kết nối',
      '', '', '', '', '', '', '', '', '', 'Test', '', '', ''
    ]);
    Logger.log('✅ testSaveData thành công! Kiểm tra sheet để thấy dòng test.');
  } catch (err) {
    Logger.log('❌ testSaveData THẤT BẠI: ' + err.toString());
  }
}

// ===== HANDLE GET REQUEST (Lấy dữ liệu cho Python Bot) =====
function doGet(e) {
  try {
    const action = e.parameter.action;
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'get_leads') {
      const sheet = ss.getSheetByName('nối duyên_data');
      if (!sheet) return ContentService.createTextOutput(JSON.stringify({ error: 'Sheet not found' })).setMimeType(ContentService.MimeType.JSON);

      const data = sheet.getDataRange().getValues();
      const headers = data[0];
      const result = [];

      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        const obj = { rowIndex: i + 1 };
        headers.forEach((header, index) => {
          obj[header] = row[index];
        });
        result.push(obj);
      }

      return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput("✅ Nối Duyên Web App is running!");
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ error: error.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}

// ===== HANDLE POST REQUEST =====
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    // --- XỬ LÝ CẬP NHẬT TỪ PYTHON BOT ---
    if (data.action === 'update_admin_note') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      let sheet = ss.getSheetByName('nối duyên_data');
      sheet.getRange(data.rowIndex, 22).setValue(data.note);
      return ContentService.createTextOutput(JSON.stringify({ status: 'success' })).setMimeType(ContentService.MimeType.JSON);
    }

    if (data.action === 'update_status') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      let sheet = ss.getSheetByName('nối duyên_data');
      const sheetData = sheet.getDataRange().getValues();
      let rowIndex = -1;

      const headers = sheetData[0];
      let phoneColIdx = 6, adminNoteColIdx = 21, statusColIdx = 18, ghiChu1ColIdx = -1;
      
      for(let j = 0; j < headers.length; j++){
        let h = String(headers[j]).toLowerCase().trim();
        if(h.includes('số điện thoại') || h.includes('sđt')) phoneColIdx = j;
        if(h === 'ghi chú admin') adminNoteColIdx = j;
        if(h === 'trạng thái') statusColIdx = j;
        if(h === 'ghi chú 1') ghiChu1ColIdx = j;
      }

      for (let i = 1; i < sheetData.length; i++) {
        if (data.chatId) {
          const note = String(sheetData[i][adminNoteColIdx] || '');
          if (note.includes(`[TG:${data.chatId}]`)) {
            rowIndex = i + 1;
            break;
          }
        } else if (data.phone) {
          let sheetPhone = String(sheetData[i][phoneColIdx]).replace(/\D/g, '').replace(/^84/, '').replace(/^0+/, '');
          let checkPhone = String(data.phone).replace(/\D/g, '').replace(/^84/, '').replace(/^0+/, '');
          if (sheetPhone === checkPhone && checkPhone.length >= 8) {
            rowIndex = i + 1;
            break;
          }
        }
      }

      if (rowIndex !== -1) {
        if (data.type === 'payment') {
          sheet.getRange(rowIndex, statusColIdx + 1).setValue('Đã thanh toán');
          sheet.getRange(rowIndex, adminNoteColIdx + 1).setValue((sheet.getRange(rowIndex, adminNoteColIdx + 1).getValue() || '') + ' | [BOT] Khách báo đã CK');
          if (ghiChu1ColIdx !== -1) {
            sheet.getRange(rowIndex, ghiChu1ColIdx + 1).setValue('Khách báo đã chuyển khoản trên Bot');
          }
        } else if (data.type === 'traits') {
          sheet.getRange(rowIndex, adminNoteColIdx + 1).setValue((sheet.getRange(rowIndex, adminNoteColIdx + 1).getValue() || '') + ' | [BOT] Mẫu người: ' + data.traits);
        }
        return ContentService.createTextOutput(JSON.stringify({ status: 'success' })).setMimeType(ContentService.MimeType.JSON);
      }
      return ContentService.createTextOutput(JSON.stringify({ status: 'not_found', check: data.phone })).setMimeType(ContentService.MimeType.JSON);
    }

    // --- XỬ LÝ DUYÊN CARD: CLAIM DEAL ---
    if (data.action === 'claim_deal') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      let sheet = ss.getSheetByName('DuyenCard_History');
      if (!sheet) {
        setupSheet();
        sheet = ss.getSheetByName('DuyenCard_History');
      }

      sheet.appendRow([
        new Date().toLocaleString('vi-VN'),
        data.userId || 'Unknown',
        data.partner || 'Unknown',
        data.code || 'ERROR',
        'Mới tạo'
      ]);
      return ContentService.createTextOutput(JSON.stringify({ status: 'success', code: data.code })).setMimeType(ContentService.MimeType.JSON);
    }

    // --- XỬ LÝ DUYÊN CARD: VERIFY USER ---
    if (data.action === 'verify_user') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      let sheet = ss.getSheetByName('nối duyên_data');
      if (!sheet) return ContentService.createTextOutput(JSON.stringify({ status: 'error' })).setMimeType(ContentService.MimeType.JSON);

      const sheetData = sheet.getDataRange().getValues();
      let isMember = false;
      let isPaid = false;
      let userName = "";

      for (let i = 1; i < sheetData.length; i++) {
        let sheetPhone = String(sheetData[i][6]).replace(/\D/g, '').replace(/^0+/, ''); // Cột 6 là SĐT (Telegram)
        let checkPhone = String(data.phone).replace(/\D/g, '').replace(/^0+/, '');

        if (sheetPhone === checkPhone && checkPhone.length > 5) {
          isMember = true;
          userName = sheetData[i][2]; // Cột 2 là Họ Tên

          // Cột 18 là Trạng Thái. Cột 21 là Ghi Chú Admin. Cột 19 là Gói.
          let status1 = String(sheetData[i][18] || '').toLowerCase().trim();
          let status2 = String(sheetData[i][21] || '').toLowerCase().trim();
          let status3 = String(sheetData[i][19] || '').toLowerCase().trim();

          let combinedStatus = status1 + " " + status2 + " " + status3;

          if (combinedStatus.includes('thanh toán') || combinedStatus.includes('thành công') || combinedStatus.includes('đã ck') || combinedStatus.includes('paid')) {
            isPaid = true;
          }
          break;
        }
      }

      if (isMember && isPaid) {
        return ContentService.createTextOutput(JSON.stringify({ status: 'success', name: userName })).setMimeType(ContentService.MimeType.JSON);
      } else if (isMember && !isPaid) {
        return ContentService.createTextOutput(JSON.stringify({ status: 'not_paid' })).setMimeType(ContentService.MimeType.JSON);
      } else {
        return ContentService.createTextOutput(JSON.stringify({ status: 'not_found' })).setMimeType(ContentService.MimeType.JSON);
      }
    }

    // --- XỬ LÝ ĐỐI TÁC: SUBMIT PARTNER ---
    if (data.action === 'submit_partner') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      let sheet = ss.getSheetByName('ĐốiTác_Data');
      if (!sheet) {
        setupSheet();
        sheet = ss.getSheetByName('ĐốiTác_Data');
      }

      // Tạo ID giả cho deal
      const dealId = 'DEAL_' + Math.floor(Math.random() * 100000);

      sheet.appendRow([
        new Date().toLocaleString('vi-VN'),
        dealId,
        data.partner || '',
        data.title || '',
        data.desc || '',
        data.category || 'other',
        data.discount || '',
        data.img || '',
        'Chờ duyệt' // Trạng thái chờ duyệt
      ]);

      return ContentService.createTextOutput(JSON.stringify({ status: 'success' })).setMimeType(ContentService.MimeType.JSON);
    }

    // --- LƯU CHAT_ID KHI PYTHON BOT GỌI ---
    if (data.action === 'save_chat_id') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName('nối duyên_data');
      if (!sheet) return ContentService.createTextOutput(JSON.stringify({ status: 'error' })).setMimeType(ContentService.MimeType.JSON);
      const rows = sheet.getDataRange().getValues();
      const chatTag = `[TG:${data.chatId}]`;
      for (let i = 1; i < rows.length; i++) {
        let sp = String(rows[i][6]).replace(/\D/g, '').replace(/^84/, '').replace(/^0+/, '');
        let cp = String(data.phone).replace(/\D/g, '').replace(/^84/, '').replace(/^0+/, '');
        if (sp === cp && cp.length >= 8) {
          const note = String(rows[i][21] || '');
          if (!note.includes('[TG:')) {
            sheet.getRange(i + 1, 22).setValue(note ? note + ' ' + chatTag : chatTag);
            SpreadsheetApp.flush();
          }
          return ContentService.createTextOutput(JSON.stringify({ status: 'ok' })).setMimeType(ContentService.MimeType.JSON);
        }
      }
      return ContentService.createTextOutput(JSON.stringify({ status: 'not_found' })).setMimeType(ContentService.MimeType.JSON);
    }

    // --- GỬI TIN NHẮN KHI KHÁCH BẤM ⭐ STAR ---
    if (data.action === 'star_interest') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName('nối duyên_data');
      if (!sheet) return ContentService.createTextOutput(JSON.stringify({ status: 'error' })).setMimeType(ContentService.MimeType.JSON);
      const rows = sheet.getDataRange().getValues();
      let rowIdx = -1, chatId = null, userName = '', gender = '';
      for (let i = 1; i < rows.length; i++) {
        let sp = String(rows[i][6]).replace(/\D/g, '').replace(/^84/, '').replace(/^0+/, '');
        let cp = String(data.phone).replace(/\D/g, '').replace(/^84/, '').replace(/^0+/, '');
        if (sp === cp && cp.length >= 8) {
          rowIdx = i + 1; userName = rows[i][2]; gender = String(rows[i][3] || '').toLowerCase();
          const tgMatch = String(rows[i][21] || '').match(/\[TG:(\d+)\]/);
          if (tgMatch) chatId = tgMatch[1];
          break;
        }
      }
      if (rowIdx === -1) return ContentService.createTextOutput(JSON.stringify({ status: 'not_found' })).setMimeType(ContentService.MimeType.JSON);
      // Đánh dấu STAR trong sheet
      const note = String(rows[rowIdx - 1][21] || '');
      if (!note.includes('[STAR]')) {
        sheet.getRange(rowIdx, 22).setValue(note ? note + ' [STAR]' : '[STAR]');
        SpreadsheetApp.flush();
      }
      // Nếu có chat_id → gửi tin nhắn Telegram ngay
      if (chatId) {
        const xh = gender.includes('nam') ? 'Anh' : 'Chị';
        const msg = `⭐ ${xh} ${userName} vừa bấm SAO QUAN TÂM!\n\n` +
          `🎁 ƯU ĐÃI RIÊNG DÀNH CHO ${xh.toUpperCase()}:\n` +
          `• Ưu tiên ghép đôi trong 24h\n` +
          `• Phân tích tính cách nâng cao (miễn phí)\n` +
          `• Tư vấn chọn gói 1-1 với chuyên gia\n\n` +
          `💳 Đặt cọc ngay để giữ suất:\n` +
          `• Gói Khám Phá: 95.000đ\n• Gói Combo ⭐: 245.000đ  ← Phổ biến!\n• Gói Premium 💎: 995.000đ\n\n` +
          `🏦 Vietcombank — 0261003491045 — LE VIET HUNG\n` +
          `📝 Nội dung: NOIDUYEN [SĐT]\n\nNhắn "Đã ck xong" sau khi chuyển nhé! 🌹`;
        _sendDirect(chatId, msg, MAIN_KB);
        return ContentService.createTextOutput(JSON.stringify({ status: 'sent' })).setMimeType(ContentService.MimeType.JSON);
      }
      return ContentService.createTextOutput(JSON.stringify({ status: 'marked' })).setMimeType(ContentService.MimeType.JSON);
    }

    // --- XỬ LÝ WEBHOOK TỪ TELEGRAM ---
    if (data.message) {
      handleTelegramWebhook(data.message);
      return ContentService.createTextOutput(JSON.stringify({ ok: true }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // --- XỬ LÝ DATA TỪ WEBSITE FORM ---
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('nối duyên_data');

    if (!sheet) {
      sheet = ss.insertSheet('nối duyên_data');
      setupSheet();
    }

    const row = [
      data.timestamp || new Date().toLocaleString('vi-VN'),
      data.source || 'web',
      data.name || '',
      data.gender || '',
      data.birthday || '',
      data.birthTime || '',
      data.phone ? "'" + data.phone : '',
      data.email || '',
      data.note || '',
      data.canChi || '',
      data.menh || '',
      data.cungHoangDao || '',
      data.lifePathNumber || '',
      data.numType || '',
      data.hopMenh || '',
      data.numMatch || '',
      data.duyenScore || '',
      data.tuViSummary || '',
      data.status || 'Mới',
      data.package || '',
      '', // Đã Ghép Đôi Với (admin fill later)
      ''  // Ghi Chú Admin
    ];

    sheet.appendRow(row);

    // Color code based on source
    const lastRow = sheet.getLastRow();
    if (data.source === 'register-form') {
      sheet.getRange(lastRow, 1, 1, row.length).setBackground('#E8F5E9'); // Light green
    } else {
      sheet.getRange(lastRow, 1, 1, row.length).setBackground('#FFF3E0'); // Light orange
    }

    // Send notification email (optional)
    // sendNotificationEmail(data);

    return ContentService.createTextOutput(
      JSON.stringify({ status: 'success', message: 'Dữ liệu đã được lưu!' })
    ).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    Logger.log('Error: ' + error.toString());
    return ContentService.createTextOutput(
      JSON.stringify({ status: 'error', message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

// ============================================================
// TELEGRAM BOT — RULE-BASED (KHÔNG CẦN AI / GEMINI API)
// Thiết kế hướng chốt đơn 1 trong 3 gói dịch vụ
// ============================================================

// Keyboard cố định hiển thị phía dưới màn hình chat
const MAIN_KB = {
  keyboard: [
    [{ text: '💰 Xem bảng giá 3 gói' }, { text: '📝 Đăng ký ngay' }],
    [{ text: '❓ Quy trình hoạt động' }, { text: '🔮 Tử vi của tôi' }],
    [{ text: '💳 Cách thanh toán' }, { text: '✅ Nối Duyên uy tín không?' }]
  ],
  resize_keyboard: true,
  persistent: true
};

function handleTelegramWebhook(message) {
  const chatId = message.chat.id;
  const text = (message.text || '').trim();
  const name = (message.from && message.from.first_name) ? message.from.first_name : 'bạn';
  const low = text.toLowerCase();

  // ── /start [SĐT] — từ link website ──────────────────────
  if (text.startsWith('/start ')) {
    _startWithPhone(chatId, text.split(' ')[1].trim(), name); return;
  }

  // ── /start thuần ────────────────────────────────────────
  if (text === '/start') {
    _sendDirect(chatId, _tWelcome(name), MAIN_KB); return;
  }

  // ── Chào hỏi ────────────────────────────────────────────
  if (_has(low, ['chào', 'hello', 'hi ', 'hi!', 'alo', 'hey', 'bắt đầu', 'xin chào'])) {
    _sendDirect(chatId, _tWelcome(name), MAIN_KB); return;
  }

  // ── Hỏi giá / bảng giá ──────────────────────────────────
  if (_has(low, ['giá', 'bảng giá', 'bao nhiêu', 'phí', 'mấy tiền', 'chi phí', '3 gói', 'gói nào', '💰'])) {
    _sendDirect(chatId, _tPackages(), MAIN_KB); return;
  }

  // ── Gói 190K ────────────────────────────────────────────
  if (_has(low, ['190', 'khám phá', 'gói 1', 'rẻ nhất', 'thấp nhất', 'thử trước'])) {
    _sendDirect(chatId, _tPkg190(), MAIN_KB); return;
  }

  // ── Gói 490K ────────────────────────────────────────────
  if (_has(low, ['490', 'combo', 'nối duyên', 'gói 2', 'phổ biến', 'gói combo'])) {
    _sendDirect(chatId, _tPkg490(), MAIN_KB); return;
  }

  // ── Gói Premium ─────────────────────────────────────────
  if (_has(low, ['1990', '1.990', 'premium', 'vip', 'gói 3', 'cao cấp', 'cao nhất'])) {
    _sendDirect(chatId, _tPkgPremium(), MAIN_KB); return;
  }

  // ── Muốn đăng ký / chốt ─────────────────────────────────
  if (_has(low, ['đăng ký', 'đk ngay', 'tham gia', 'muốn đăng', 'chốt', 'mua', 'oke', 'ok luôn', 'được rồi', '📝'])) {
    _sendDirect(chatId, _tRegister(), MAIN_KB); return;
  }

  // ── Hỏi / xem thanh toán ────────────────────────────────
  if (_has(low, ['thanh toán', 'chuyển khoản', ' ck', 'stk', 'số tài khoản', 'qr', 'ngân hàng', 'bank', '💳'])) {
    _sendDirect(chatId, _tPayment(), MAIN_KB); return;
  }

  // ── Báo đã chuyển tiền ──────────────────────────────────
  if (_has(low, ['đã ck', 'đã chuyển', 'ck xong', 'chuyển xong', 'đã thanh toán', 'gửi xong', 'xong rồi'])) {
    _sendDirect(chatId, _tAfterPay(name), MAIN_KB); return;
  }

  // ── Hỏi uy tín / bằng chứng ─────────────────────────────
  if (_has(low, ['thật không', 'lừa đảo', 'uy tín', 'tin tưởng', 'có thật', 'đáng tin', 'review', 'feedback', 'bằng chứng', '✅'])) {
    _sendDirect(chatId, _tTrust(), MAIN_KB); return;
  }

  // ── Hỏi quy trình ───────────────────────────────────────
  if (_has(low, ['quy trình', 'như thế nào', 'hoạt động', 'các bước', 'quy trinh', '❓'])) {
    _sendDirect(chatId, _tProcess(), MAIN_KB); return;
  }

  // ── Hỏi tử vi / mệnh ────────────────────────────────────
  if (_has(low, ['tử vi', 'ngũ hành', 'can chi', 'tuổi hợp', 'hợp mệnh', '🔮'])) {
    _sendDirect(chatId, _tTuVi(), MAIN_KB); return;
  }

  // ── Hỏi buổi hẹn / café ─────────────────────────────────
  if (_has(low, ['hẹn hò', 'café', 'cafe', 'gặp mặt', 'buổi hẹn', 'địa điểm', 'setup'])) {
    _sendDirect(chatId, _tDate(), MAIN_KB); return;
  }

  // ── Do dự / từ chối ─────────────────────────────────────
  if (_has(low, ['không muốn', 'thôi', 'hủy', 'đắt quá', 'chưa cần', 'suy nghĩ thêm', 'để sau', 'chưa muốn'])) {
    _sendDirect(chatId, _tRetention(name), MAIN_KB); return;
  }

  // ── Không nhận ra — hiện menu ───────────────────────────
  _sendDirect(chatId, _tDefault(name), MAIN_KB);
}


// ── Xử lý /start kèm SĐT ────────────────────────────────────
function _startWithPhone(chatId, userPhone, name) {
  // Xử lý _STAR flag từ website
  const isStar = String(userPhone).endsWith('_STAR');
  const cleanPhone = isStar ? userPhone.slice(0, -5) : userPhone;

  // LockService: chặn concurrent executions gửi trùng
  const lock = LockService.getScriptLock();
  const hasLock = lock.tryLock(8000);
  if (!hasLock) { return; }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('nối duyên_data');
    if (!sheet) { _sendDirect(chatId, _tWelcome(name), MAIN_KB); return; }

    const data = sheet.getDataRange().getValues();
    let found = null;
    let foundRowIdx = -1;

    for (let i = data.length - 1; i >= 1; i--) {
      const sp = String(data[i][6]).replace(/\D/g, '').replace(/^0+/, '');
      const cp = String(cleanPhone).replace(/\D/g, '').replace(/^0+/, '');
      if (sp === cp && cp.length > 5) { found = data[i]; foundRowIdx = i + 1; break; }
    }

    if (!found) {
      const msg = `🧧 Chào ${name}! Chưa tìm thấy hồ sơ với SĐT [${cleanPhone}].\n\n` +
        `👉 Vào website làm bài test Tử Vi miễn phí (5 phút) để lưu hồ sơ:\n` +
        `🌐 noiduyen.vn\n\nĐiền form xong, nhấn lại link Telegram → kết quả hiện ngay! 🔮`;
      _sendDirect(chatId, msg, MAIN_KB);
      return;
    }

    const ten = found[2] || name;
    const gender = String(found[3] || '').toLowerCase();
    const xh = gender.includes('nam') ? 'Anh' : 'Chị';
    const adminNote = String(found[21] || '');
    const chatTag = `[TG:${chatId}]`;

    // Luôn lưu chat_id vào sheet nếu chưa có
    if (foundRowIdx > 0 && !adminNote.includes('[TG:')) {
      sheet.getRange(foundRowIdx, 22).setValue(adminNote ? adminNote + ' ' + chatTag : chatTag);
      SpreadsheetApp.flush();
    }

    // Đã gửi Tu Vi rồi
    if (adminNote.includes('[Bot_TuVi]')) {
      if (isStar) {
        const starMsg = `⭐ ${xh} ${ten} vừa bấm SAO QUAN TÂM!\n\n` +
          `🎁 ƯU ĐÃI RIÊNG DÀNH CHO ${xh.toUpperCase()}:\n` +
          `• Ưu tiên ghép đôi trong 24h\n• Phân tích tính cách nâng cao (miễn phí)\n• Tư vấn chọn gói 1-1 với chuyên gia\n\n` +
          `💳 Đặt cọc ngay để giữ suất:\n• Gói Khám Phá: 95.000đ\n• Gói Combo ⭐: 245.000đ\n• Gói Premium 💎: 995.000đ\n\n` +
          `🏦 Vietcombank — 0261003491045 — LE VIET HUNG\n📝 Nội dung: NOIDUYEN ${cleanPhone}\nNhắn "Đã ck xong" sau khi chuyển nhé! 🌹`;
        _sendDirect(chatId, starMsg, MAIN_KB);
      } else {
        _sendDirect(chatId, `🧧 Chào lại ${ten}! Kết quả Tử Vi đã gửi rồi nhé — xem lại tin phía trên.\nBạn cần hỏi thêm gì cứ nhắn mình! 👇`, MAIN_KB);
      }
      return;
    }

    // Ghi marker NGAY vào Sheet trước khi gửi — chặn mọi execution song song
    if (foundRowIdx > 0) {
      const currentNote = String(sheet.getRange(foundRowIdx, 22).getValue() || '');
      const newNote = (currentNote ? currentNote + ' | ' : '') + '[Bot_TuVi]';
      sheet.getRange(foundRowIdx, 22).setValue(newNote);
      SpreadsheetApp.flush();
    }

    const canChi = found[9] || '—';
    const menh = found[10] || '—';
    const cungHD = found[11] || '—';
    const scd = found[12] || '—';
    const kieuNguoi = found[13] || '—';
    const hopMenh = found[14] || '—';
    const hopTuoi = found[15] || '—';
    const score = found[16] || 94;
    const tomTat = found[17] || '';
    const goi = found[19] || '';
    const isPaid = String(found[18] || '').toLowerCase().includes('thanh toán');

    const s = parseInt(score) || 0;
    let scoreMeaning;
    if (s >= 90) scoreMeaning = '⭐⭐⭐⭐⭐ Xuất sắc — Vận duyên vượng mạnh, rất dễ gặp người tương hợp!';
    else if (s >= 80) scoreMeaning = '⭐⭐⭐⭐ Rất tốt — Duyên số lành mạnh, cần chọn đúng người hợp mệnh.';
    else if (s >= 70) scoreMeaning = '⭐⭐⭐ Tốt — Duyên ổn định, nên có tư vấn chọn đúng thời điểm & người.';
    else scoreMeaning = '⭐⭐ Cần hỗ trợ — Nên được chuyên gia đồng hành vượt qua xung khắc mệnh lý.';

    let msg1 = `🧧 Chào ${ten}! Bản phân tích Tử Vi của bạn đã sẵn sàng!\n\n`;
    msg1 += `━━━━━━━━━━━━━━━━━━━━━━━\n🔮 PHÂN TÍCH TỬ VI TÌNH DUYÊN\n━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
    msg1 += `📅 Can Chi:           ${canChi}\n`;
    msg1 += `🌿 Bản Mệnh:          ${menh}\n`;
    msg1 += `♈ Cung Hoàng Đạo:   ${cungHD}\n`;
    msg1 += `🔢 Số Chủ Đạo:       ${scd} — ${kieuNguoi}\n`;
    msg1 += `💞 Mệnh hợp duyên:   ${hopMenh}\n`;
    msg1 += `🐉 Tuổi hợp nhất:    ${hopTuoi}\n\n`;
    msg1 += `━━━━━━━━━━━━━━━━━━━━━━━\n`;
    msg1 += `✨ CHỈ SỐ DUYÊN SỐ: ${score}/100\n${scoreMeaning}\n`;
    msg1 += `━━━━━━━━━━━━━━━━━━━━━━━\n`;
    if (tomTat) msg1 += `\n📖 Nhận định chuyên gia:\n${tomTat}\n`;

    if (isPaid) {
      msg1 += `\n✅ ${ten} đã đăng ký: ${goi}\n\n`;
      msg1 += `🔍 Đội ngũ đang tìm ứng viên hợp mệnh — kết quả gửi qua đây trong 24–48h.\nHãy giữ thông báo Telegram nhé! 🌹`;
      _sendDirect(chatId, msg1, MAIN_KB);
    } else {
      msg1 += `\n🔥 Hồ sơ đã lưu — chưa kích hoạt!\nĐể nhận hồ sơ ứng viên hợp mệnh, đăng ký 1 trong 3 gói bên dưới 👇`;
      _sendDirect(chatId, msg1, MAIN_KB);
      if (isStar) {
        const starMsg = `⭐ ${xh} ${ten} vừa bấm SAO QUAN TÂM — Nối Duyên ưu tiên ngay!\n\n` +
          `🎁 QUÀ TẶNG RIÊNG CHO ${xh.toUpperCase()}:\n` +
          `• Ưu tiên ghép đôi trong 24h (thay vì 48h)\n` +
          `• Tặng phân tích tính cách nâng cao (trị giá 50K)\n` +
          `• Tư vấn chọn gói 1-1 với chuyên gia (miễn phí)\n\n` +
          `💳 Đặt cọc ngay để giữ suất ưu đãi:\n` +
          `• Gói Khám Phá: 95.000đ\n• Gói Combo ⭐: 245.000đ  ← Phổ biến nhất!\n• Gói Premium 💎: 995.000đ\n\n` +
          `🏦 Vietcombank — 0261003491045 — LE VIET HUNG\n` +
          `📝 Nội dung: NOIDUYEN ${cleanPhone}\n\nNhắn "Đã ck xong" sau khi chuyển nhé! 🌹`;
        _sendDirect(chatId, starMsg, MAIN_KB);
      } else {
        _sendDirect(chatId, _tPackages(), MAIN_KB);
      }
    }

  } catch (e) {
    Logger.log('_startWithPhone error: ' + e.toString());
    _sendDirect(chatId, _tWelcome(name), MAIN_KB);
  } finally {
    lock.releaseLock();
  }
}


// ════════════════════════════════════════════════════════════
// NỘI DUNG TIN NHẮN — TẤT CẢ HƯỚNG VỀ 1 TRONG 3 GÓI
// ════════════════════════════════════════════════════════════

function _tWelcome(name) {
  return `🧧 Chào ${name}! Mình là Bot Nối Duyên 💕\n\n` +
    `Mình giúp bạn:\n` +
    `🔮 Phân tích Tử Vi tình duyên miễn phí\n` +
    `💑 Ghép đôi chính xác theo Ngũ Hành\n` +
    `📅 Setup buổi hẹn hò lãng mạn trọn gói\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `👉 Bước đầu tiên: Làm bài test Tử Vi miễn phí tại:\n` +
    `🌐 noiduyen.vn\n` +
    `(Chỉ 5 phút — nhận kết quả phân tích ngay!)\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `Hoặc chọn chủ đề bên dưới để mình tư vấn thêm nhé! 👇`;
}

function _tPackages() {
  return `💰 BẢNG GIÁ 3 GÓI NỐI DUYÊN\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n\n` +
    `1️⃣  KHÁM PHÁ — 190.000đ\n` +
    `✅ Phân tích Tử Vi & hợp mệnh đầy đủ\n` +
    `✅ Ghép đôi 1 lần với người hợp nhất\n` +
    `✅ Tham gia cộng đồng 2.000+ thành viên\n` +
    `💳 Đặt cọc trước: chỉ 95.000đ\n\n` +
    `2️⃣  NỐI DUYÊN COMBO — 490.000đ  ⭐ PHỔ BIẾN\n` +
    `✅ Toàn bộ gói Khám Phá\n` +
    `✅ 1 buổi hẹn Café lãng mạn (bàn riêng + hoa + nến)\n` +
    `✅ Nước trái cây 2 người\n` +
    `✅ Duyên Card: giảm giá 50+ địa điểm hẹn hò\n` +
    `💳 Đặt cọc trước: chỉ 245.000đ\n\n` +
    `3️⃣  PREMIUM — 1.990.000đ  💎\n` +
    `✅ Toàn bộ gói Combo\n` +
    `✅ Ghép đôi 3 lần/tháng trong 3 tháng\n` +
    `✅ Tư vấn hẹn hò 1-1 với chuyên gia\n` +
    `✅ Duyên Card VIP MIỄN PHÍ\n` +
    `✅ Hỗ trợ ưu tiên 24/7\n` +
    `💳 Đặt cọc trước: chỉ 995.000đ\n\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `👉 Gõ "190", "490" hoặc "1990" để xem chi tiết.\n` +
    `📲 Đăng ký trực tiếp tại: noiduyen.vn/#pricing`;
}

function _tPkg190() {
  return `1️⃣  GÓI KHÁM PHÁ — 190.000đ\n\n` +
    `✅ Phân tích Tử Vi tình duyên đầy đủ\n` +
    `✅ Báo cáo Can Chi, Ngũ Hành, Số Chủ Đạo\n` +
    `✅ Ghép đôi 1 lần với người hợp mệnh nhất\n` +
    `✅ Tham gia group cộng đồng 2.000+ thành viên\n\n` +
    `💳 Chỉ đặt cọc 95.000đ — phần còn lại trả khi ghép xong!\n\n` +
    `💡 Tip: Nhiều bạn nâng lên Combo 490K vì được setup buổi hẹn Café lãng mạn sẵn — không phải tự nghĩ địa điểm!\n\n` +
    `📲 Đăng ký gói này ngay tại:\n🌐 noiduyen.vn/#pricing\n\n` +
    `Hoặc gõ "490" để xem gói Combo nhé!`;
}

function _tPkg490() {
  return `2️⃣  GÓI NỐI DUYÊN COMBO — 490.000đ  ⭐\n\n` +
    `✅ Phân tích Tử Vi + Ghép đôi hợp mệnh\n` +
    `✅ 1 buổi hẹn tại Café được setup sẵn:\n` +
    `   → Bàn riêng trang trí hoa tươi + nến lung linh\n` +
    `   → Nước trái cây miễn phí cho 2 người\n` +
    `   → Không khí lãng mạn — ấn tượng từ phút đầu!\n` +
    `✅ Duyên Card: giảm 10–30% tại 50+ nơi\n\n` +
    `💳 Đặt cọc 245.000đ — còn lại trả khi ghép đôi xong!\n\n` +
    `🔥 70% thành viên chọn gói này — vừa túi tiền, vừa trọn gói!\n\n` +
    `📲 Đăng ký gói Combo ngay tại:\n🌐 noiduyen.vn/#pricing`;
}

function _tPkgPremium() {
  return `3️⃣  GÓI PREMIUM — 1.990.000đ  💎\n\n` +
    `✅ Toàn bộ gói Combo (490K)\n` +
    `✅ Ghép đôi 3 lần/tháng × 3 tháng (tối đa 9 cơ hội)\n` +
    `✅ Ưu tiên ghép đôi trước tất cả các gói khác\n` +
    `✅ Tư vấn hẹn hò 1-1 với chuyên gia tâm lý\n` +
    `✅ Duyên Card VIP trọn đời — MIỄN PHÍ\n` +
    `✅ Hỗ trợ Telegram 24/7 trực tiếp\n\n` +
    `💳 Đặt cọc 995.000đ — hoàn tất khi ghép đôi thành công\n\n` +
    `💎 Dành cho ai nghiêm túc tìm người kết hôn — không muốn mất thêm thời gian!\n\n` +
    `📲 Đăng ký gói Premium ngay tại:\n🌐 noiduyen.vn/#pricing`;
}

function _tRegister() {
  return `📝 ĐĂNG KÝ — 3 BƯỚC ĐƠN GIẢN\n\n` +
    `Bước 1️⃣  Vào website chọn gói & điền thông tin\n` +
    `👉 🌐 noiduyen.vn/#pricing\n` +
    `(Điền ngày giờ sinh → nhận kết quả Tử Vi ngay)\n\n` +
    `Bước 2️⃣  Chuyển khoản đặt cọc 50%\n` +
    `🏦 Vietcombank — STK: 0261003491045\n` +
    `👤 LE VIET HUNG\n` +
    `📝 Nội dung: NOIDUYEN [SĐT của bạn]\n\n` +
    `Bước 3️⃣  Nhắn "Đã ck xong" tại đây để xác nhận\n` +
    `→ Chúng tôi xác nhận & bắt đầu tìm ứng viên trong 24h!\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `❓ Chưa biết chọn gói nào?\n` +
    `• Gõ "190" — Gói Khám Phá (95K cọc)\n` +
    `• Gõ "490" — Gói Combo ⭐ (245K cọc)\n` +
    `• Gõ "1990" — Gói Premium 💎 (995K cọc)`;
}

function _tPayment() {
  return `💳 THÔNG TIN CHUYỂN KHOẢN\n\n` +
    `🏦 Ngân hàng: Vietcombank\n` +
    `🔢 STK: 0261003491045\n` +
    `👤 Tên TK: LE VIET HUNG\n\n` +
    `📝 Nội dung CK: NOIDUYEN [SĐT]\n` +
    `   Ví dụ: NOIDUYEN 0901234567\n\n` +
    `💰 Số tiền đặt cọc (50%):\n` +
    `• Gói 190K → đặt cọc 95.000đ\n` +
    `• Gói 490K → đặt cọc 245.000đ\n` +
    `• Gói 1.990K → đặt cọc 995.000đ\n\n` +
    `✅ Sau khi chuyển xong, nhắn "Đã ck xong" để xác nhận nhé!`;
}

function _tAfterPay(name) {
  return `🎉 Tuyệt vời ${name}! Cảm ơn bạn đã tin tưởng Nối Duyên!\n\n` +
    `📋 BƯỚC TIẾP THEO:\n` +
    `• Đội ngũ xác nhận chuyển khoản trong 30 phút (giờ hành chính)\n` +
    `• Sau xác nhận → bắt đầu phân tích Tử Vi & tìm ứng viên\n` +
    `• Kết quả ghép đôi gửi qua đây trong 24–48h\n\n` +
    `💬 Cần hỗ trợ gì thêm? Nhắn trực tiếp tại đây — mình luôn sẵn sàng! 🧧`;
}

function _tTrust() {
  return `✅ NỐI DUYÊN — UY TÍN THỰC SỰ!\n\n` +
    `📊 Con số thực tế:\n` +
    `• 2.000+ thành viên đã tham gia\n` +
    `• 89% hài lòng sau buổi hẹn đầu tiên\n` +
    `• Nhiều cặp đôi đã tiến tới hôn nhân!\n\n` +
    `💬 Chia sẻ từ thành viên thật:\n\n` +
    `"Ghép đúng người hợp mệnh Kim–Thổ, gặp nhau là click ngay! Giờ cưới rồi 😊"\n` +
    `— Minh Thư (ghép 8/2025 → cưới 3/2026)\n\n` +
    `"Introvert như mình mà Nối Duyên setup hết, mình chỉ cần có mặt thôi!"\n` +
    `— Thanh Hà (đang yêu hạnh phúc)\n\n` +
    `🔒 CAM KẾT CỦA NỐI DUYÊN:\n` +
    `✔ Chỉ đặt cọc 50% trước — an toàn, không rủi ro\n` +
    `✔ Không ghép được trong 30 ngày → hoàn tiền 100%\n` +
    `✔ Thông tin cá nhân bảo mật tuyệt đối\n\n` +
    `👉 Còn băn khoăn gì không? Cứ hỏi mình nhé!`;
}

function _tProcess() {
  return `❓ QUY TRÌNH GHÉP ĐÔI — NỐI DUYÊN\n\n` +
    `Bước 1️⃣  ĐĂNG KÝ & ĐO DUYÊN (5 phút)\n` +
    `Điền ngày giờ sinh → Hệ thống phân tích Tử Vi ngay lập tức\n\n` +
    `Bước 2️⃣  ĐẶT CỌC 50%\n` +
    `Chuyển khoản đặt cọc → Hồ sơ được kích hoạt trong hệ thống\n\n` +
    `Bước 3️⃣  PHÂN TÍCH & GHÉP ĐÔI (24–48h)\n` +
    `Đội ngũ so sánh hồ sơ toàn bộ → Tìm người hợp mệnh nhất\n\n` +
    `Bước 4️⃣  NHẬN THÔNG TIN ĐỐI PHƯƠNG\n` +
    `Gửi hồ sơ sơ lược qua Telegram: tên, năm sinh, mệnh, khu vực\n\n` +
    `Bước 5️⃣  HẸN GẶP (gói Combo & Premium)\n` +
    `Chúng tôi chọn quán Café & setup toàn bộ — bạn chỉ cần có mặt!\n\n` +
    `Bước 6️⃣  THANH TOÁN 50% CÒN LẠI\n` +
    `Sau buổi hẹn → hoàn tất thanh toán. Không hài lòng → ghép đôi tiếp!\n\n` +
    `👉 Nghe ổn rồi chứ? Đăng ký ngay tại:\n🌐 noiduyen.vn/#pricing`;
}

function _tTuVi() {
  return `🔮 TẠI SAO TỬ VI GIÚP GHÉP ĐÔI HIỆU QUẢ?\n\n` +
    `Nối Duyên không ghép ngẫu nhiên — chúng tôi dùng 4 yếu tố:\n\n` +
    `🌟 NGŨ HÀNH TƯƠNG SINH\n` +
    `Kim→Thuỷ→Mộc→Hoả→Thổ→Kim\n` +
    `Hai người mệnh tương sinh = tự nhiên hoà hợp, ít mâu thuẫn\n\n` +
    `🐉 TAM HỢP & LỤC HỢP\n` +
    `Tuổi hợp theo con giáp → Ghép đúng tuổi giúp ít xung đột\n\n` +
    `🔢 THẦN SỐ HỌC\n` +
    `Số chủ đạo từ ngày sinh tiết lộ tính cách thật sự\n\n` +
    `📍 ĐỊA LÝ\n` +
    `Ưu tiên ghép người cùng quận hoặc liền kề — thuận tiện hẹn hò!\n\n` +
    `🎯 Điểm hợp duyên từ 0–100. Chỉ ghép cặp đạt ≥ 50 điểm!\n\n` +
    `👉 Muốn biết mệnh mình hợp với ai? Vào noiduyen.vn đo duyên miễn phí!`;
}

function _tDate() {
  return `📅 BUỔI HẸN HÒ TẠI CAFÉ — CHỈ TRONG GÓI COMBO & PREMIUM\n\n` +
    `☕ Chúng tôi lo toàn bộ:\n` +
    `• Chọn quán Café đẹp, phù hợp 2 khu vực\n` +
    `• Đặt bàn riêng tư, trang trí hoa tươi + nến\n` +
    `• Nước trái cây miễn phí cho 2 người\n` +
    `• Không khí lãng mạn từ phút đầu\n\n` +
    `🎯 Bạn chỉ cần: mặc đẹp & có mặt đúng giờ!\n\n` +
    `💡 Tại sao cần setup?\n` +
    `Lần đầu gặp thường awkward — môi trường được chuẩn bị sẵn giúp 2 người kết nối nhanh hơn rất nhiều!\n\n` +
    `👉 Gói Combo 490K (đặt cọc 245K) đã bao gồm dịch vụ này. Gõ "490" để xem chi tiết!`;
}

function _tRetention(name) {
  return `💭 Không sao ${name}, mình hiểu!\n\n` +
    `Việc tìm người gắn bó lâu dài là quyết định quan trọng — nên suy nghĩ kỹ là đúng.\n\n` +
    `Nhưng mình muốn nhắc:\n` +
    `✔ Chỉ đặt cọc 50% trước — rủi ro rất thấp\n` +
    `✔ Không hài lòng sau buổi hẹn → chúng tôi ghép đôi tiếp!\n` +
    `✔ Đây không phải app quẹt — là dịch vụ trọn gói có người lo từ A đến Z\n\n` +
    `⏳ Lưu ý: Chỉ còn 100 suất ưu đãi — hết là về giá gốc!\n\n` +
    `🌐 Xem lại các gói tại: noiduyen.vn/#pricing\n\n` +
    `Cứ hỏi thêm bất cứ điều gì — mình luôn ở đây nhé! 🧧`;
}

function _tDefault(name) {
  return `🧧 Chào ${name}! Mình chưa hiểu rõ lắm — bạn chọn chủ đề bên dưới nhé, hoặc hỏi thẳng mình cũng được! 👇`;
}


// ── Helpers ──────────────────────────────────────────────────
function _has(text, keywords) {
  return keywords.some(function (kw) { return text.indexOf(kw) !== -1; });
}

function _send(chatId, text, keyboard) {
  const payload = { method: 'sendMessage', chat_id: chatId, text: text };
  if (keyboard) payload.reply_markup = keyboard;
  return payload;
}

// Gửi trực tiếp qua Telegram API (dùng khi cần gửi nhiều tin liên tiếp)
function _sendDirect(chatId, text, keyboard) {
  const payload = { chat_id: String(chatId), text: text };
  if (keyboard) payload.reply_markup = keyboard;
  try {
    UrlFetchApp.fetch(`${TELEGRAM_API}/sendMessage`, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
  } catch (e) {
    Logger.log('_sendDirect error: ' + e.toString());
  }
}


// ===== HANDLE GET REQUEST (for testing or API) =====
function doGet(e) {
  // Lấy danh sách ưu đãi cho Duyên Card App
  if (e.parameter && e.parameter.action === 'get_deals') {
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName('ĐốiTác_Data');
      if (!sheet) return ContentService.createTextOutput(JSON.stringify([])).setMimeType(ContentService.MimeType.JSON);

      const data = sheet.getDataRange().getValues();
      const deals = [];
      for (let i = 1; i < data.length; i++) {
        // Chỉ lấy những deal Đã duyệt hoặc Active
        if (data[i][1] && (data[i][8] === 'Đã duyệt' || data[i][8] === 'Active' || data[i][8] === 'Chờ duyệt')) { // Để chờ duyệt hiện tạm thời nếu cần
          deals.push({
            id: data[i][1], // Deal ID
            partner: data[i][2], // Tên Đối Tác
            title: data[i][3], // Ưu Đãi
            desc: data[i][4], // Mô Tả
            category: data[i][5], // Danh Mục
            discount: data[i][6], // Tag Giảm Giá
            img: data[i][7] || 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=500&q=80',
            status: data[i][8]
          });
        }
      }
      return ContentService.createTextOutput(JSON.stringify(deals)).setMimeType(ContentService.MimeType.JSON);
    } catch (err) {
      return ContentService.createTextOutput(JSON.stringify({ error: err.toString() })).setMimeType(ContentService.MimeType.JSON);
    }
  }

  // Lấy danh sách khách đã ghép đôi, chưa được thông báo (cho Telethon bot)
  if (e.parameter && e.parameter.action === 'get_matches') {
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName('nối duyên_data');
      if (!sheet) return ContentService.createTextOutput(JSON.stringify([])).setMimeType(ContentService.MimeType.JSON);

      const data = sheet.getDataRange().getValues();
      const headers = data[0];
      const matches = [];

      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        const matchedWith = String(row[20] || '').trim(); // Cột "Đã Ghép Đôi Với"
        const adminNote = String(row[21] || '');        // Cột "Ghi Chú Admin"

        if (matchedWith && !adminNote.includes('[Đã thông báo ghép đôi]')) {
          const obj = { rowIndex: i + 1 };
          for (let j = 0; j < headers.length; j++) { obj[headers[j]] = row[j] || ''; }
          matches.push(obj);
        }
      }
      return ContentService.createTextOutput(JSON.stringify(matches)).setMimeType(ContentService.MimeType.JSON);
    } catch (err) {
      return ContentService.createTextOutput(JSON.stringify({ error: err.toString() })).setMimeType(ContentService.MimeType.JSON);
    }
  }

  // Lấy danh sách khách hàng cho Python Bot
  if (e.parameter && e.parameter.action === 'get_leads') {
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sheet = ss.getSheetByName('nối duyên_data');
      const data = sheet.getDataRange().getValues();
      const headers = data[0];
      const records = [];

      for (let i = 1; i < data.length; i++) {
        let row = data[i];
        let adminNote = row[21] || "";

        // Tối ưu: Nếu Admin Note đã ghi là "Lỗi" hoặc "AI đã nhắn", tự động bỏ qua để giảm tải dữ liệu gửi về Python
        if (String(adminNote).includes("AI đã nhắn") || String(adminNote).includes("Lỗi")) {
          continue;
        }

        let obj = { rowIndex: i + 1 }; // Index để update
        for (let j = 0; j < headers.length; j++) {
          obj[headers[j]] = row[j] || "";
        }
        records.push(obj);
      }

      return ContentService.createTextOutput(JSON.stringify(records)).setMimeType(ContentService.MimeType.JSON);
    } catch (err) {
      return ContentService.createTextOutput(JSON.stringify({ error: err.toString() })).setMimeType(ContentService.MimeType.JSON);
    }
  }

  return ContentService.createTextOutput(
    JSON.stringify({
      status: 'ok',
      message: 'Nối Duyên API đang hoạt động!',
      timestamp: new Date().toLocaleString('vi-VN')
    })
  ).setMimeType(ContentService.MimeType.JSON);
}

// ===== BẢNG NGŨ HÀNH & TUỔI HỢP =====
const NGU_HANH_TUONG_SINH = { 'Kim': 'Thuỷ', 'Thuỷ': 'Mộc', 'Mộc': 'Hoả', 'Hoả': 'Thổ', 'Thổ': 'Kim' };
const NGU_HANH_TUONG_KHAC = { 'Kim': 'Mộc', 'Mộc': 'Thổ', 'Thổ': 'Thuỷ', 'Thuỷ': 'Hoả', 'Hoả': 'Kim' };
const TAM_HOP = { 'Tý': ['Thân', 'Thìn'], 'Sửu': ['Tỵ', 'Dậu'], 'Dần': ['Ngọ', 'Tuất'], 'Mão': ['Mùi', 'Hợi'], 'Thìn': ['Tý', 'Thân'], 'Tỵ': ['Sửu', 'Dậu'], 'Ngọ': ['Dần', 'Tuất'], 'Mùi': ['Mão', 'Hợi'], 'Thân': ['Tý', 'Thìn'], 'Dậu': ['Sửu', 'Tỵ'], 'Tuất': ['Dần', 'Ngọ'], 'Hợi': ['Mão', 'Mùi'] };
const LUC_HOP = { 'Tý': 'Sửu', 'Sửu': 'Tý', 'Dần': 'Hợi', 'Mão': 'Tuất', 'Thìn': 'Dậu', 'Tỵ': 'Thân', 'Ngọ': 'Mùi', 'Mùi': 'Ngọ', 'Thân': 'Tỵ', 'Dậu': 'Thìn', 'Tuất': 'Mão', 'Hợi': 'Dần' };
const TU_HANH = { 'Tý': 'Ngọ', 'Sửu': 'Mùi', 'Dần': 'Thân', 'Mão': 'Dậu', 'Thìn': 'Tuất', 'Tỵ': 'Hợi', 'Ngọ': 'Tý', 'Mùi': 'Sửu', 'Thân': 'Dần', 'Dậu': 'Mão', 'Tuất': 'Thìn', 'Hợi': 'Tỵ' };

// Tính cách bù trừ: mạnh mẽ hợp dịu dàng, lý trí hợp tình cảm
const TINH_CACH_BU_TRU = { 'Kim': 'Mộc', 'Mộc': 'Kim', 'Thuỷ': 'Hoả', 'Hoả': 'Thuỷ', 'Thổ': 'Thổ' };

// Quận liền kề TPHCM
const QUAN_LIEN_KE = {
  'Quận 1': ['Quận 3', 'Quận 4', 'Quận 5', 'Quận Bình Thạnh', 'Quận Phú Nhuận'],
  'Quận 3': ['Quận 1', 'Quận 10', 'Quận Phú Nhuận', 'Quận Bình Thạnh', 'Quận Tân Bình'],
  'Quận 4': ['Quận 1', 'Quận 7', 'Quận 8'],
  'Quận 5': ['Quận 1', 'Quận 6', 'Quận 8', 'Quận 10', 'Quận 11'],
  'Quận 6': ['Quận 5', 'Quận 8', 'Quận 11', 'Quận Bình Tân', 'Quận Tân Phú'],
  'Quận 7': ['Quận 4', 'Quận 8', 'Huyện Nhà Bè'],
  'Quận 8': ['Quận 4', 'Quận 5', 'Quận 6', 'Quận 7', 'Huyện Bình Chánh'],
  'Quận 10': ['Quận 3', 'Quận 5', 'Quận 11', 'Quận Tân Bình'],
  'Quận 11': ['Quận 5', 'Quận 6', 'Quận 10', 'Quận Tân Bình', 'Quận Tân Phú'],
  'Quận 12': ['Quận Gò Vấp', 'Quận Bình Thạnh', 'TP Thủ Đức', 'Huyện Hóc Môn'],
  'Quận Bình Thạnh': ['Quận 1', 'Quận 3', 'Quận Phú Nhuận', 'Quận Gò Vấp', 'TP Thủ Đức'],
  'Quận Phú Nhuận': ['Quận 1', 'Quận 3', 'Quận Bình Thạnh', 'Quận Tân Bình', 'Quận Gò Vấp'],
  'Quận Gò Vấp': ['Quận 12', 'Quận Bình Thạnh', 'Quận Phú Nhuận', 'Quận Tân Bình'],
  'Quận Tân Bình': ['Quận 3', 'Quận 10', 'Quận 11', 'Quận Phú Nhuận', 'Quận Gò Vấp', 'Quận Tân Phú'],
  'Quận Tân Phú': ['Quận 6', 'Quận 11', 'Quận Tân Bình', 'Quận Bình Tân'],
  'Quận Bình Tân': ['Quận 6', 'Quận Tân Phú', 'Huyện Bình Chánh'],
  'TP Thủ Đức': ['Quận 12', 'Quận Bình Thạnh'],
  'Huyện Bình Chánh': ['Quận 8', 'Quận Bình Tân', 'Huyện Nhà Bè'],
  'Huyện Hóc Môn': ['Quận 12', 'Huyện Củ Chi'],
  'Huyện Nhà Bè': ['Quận 7', 'Huyện Bình Chánh'],
  'Huyện Củ Chi': ['Huyện Hóc Môn']
};

// ===== GHÉP ĐÔI NÂNG CAO =====
function runMatchmaking() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('nối duyên_data');

  if (!sheet) {
    Logger.log('❌ LỖI: Không tìm thấy tab "nối duyên_data". Bạn cần chọn và chạy hàm generateMockCustomers() trước để tạo danh sách khách hàng nhé!');
    return;
  }

  const data = sheet.getDataRange().getValues();

  // Trích xuất quận từ ghi chú
  function extractQuan(note) {
    const allQuan = Object.keys(QUAN_LIEN_KE);
    const noteStr = String(note || '');
    for (const q of allQuan) { if (noteStr.includes(q)) return q; }
    return '';
  }

  // Trích xuất Địa Chi (con giáp) từ Can Chi
  function extractChi(canChi) {
    const diaChiList = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
    const cc = String(canChi || '');
    for (const c of diaChiList) { if (cc.includes(c)) return c; }
    return '';
  }

  // Trích xuất năm sinh
  function extractYear(birthday) {
    const bd = String(birthday || '');
    const match = bd.match(/(\d{4})/);
    return match ? parseInt(match[1]) : 0;
  }

  // Parse records
  const records = data.slice(1).map((row, i) => ({
    rowIndex: i + 2, name: row[2], gender: row[3], birthday: row[4],
    phone: String(row[6]).replace("'", ""), note: row[8],
    canChi: row[9], menh: row[10], kieuNguoi: row[13],
    hopMenh: row[14], hopTuoi: row[15], status: row[18], matched: row[20],
    year: extractYear(row[4]), chi: extractChi(row[9]), quan: extractQuan(row[8])
  }));

  // Chỉ lấy người ĐÃ THANH TOÁN và CHƯA GHÉP
  const males = records.filter(r => r.gender === 'Nam' && !r.matched && String(r.status).toLowerCase().includes('thanh toán'));
  const females = records.filter(r => r.gender === 'Nữ' && !r.matched && String(r.status).toLowerCase().includes('thanh toán'));

  Logger.log(`📊 Tìm thấy ${males.length} Nam và ${females.length} Nữ đủ điều kiện ghép.`);

  // Tính điểm cho từng cặp
  const allPairs = [];
  for (const m of males) {
    for (const f of females) {
      let score = 0; let details = [];

      // 1. NGŨ HÀNH TƯƠNG SINH (30đ)
      if (NGU_HANH_TUONG_SINH[m.menh] === f.menh || NGU_HANH_TUONG_SINH[f.menh] === m.menh) {
        score += 30; details.push('Ngũ Hành tương sinh: +30');
      } else if (m.menh === f.menh) {
        score += 15; details.push('Ngũ Hành bình hòa: +15');
      }

      // 2. NGŨ HÀNH KHÔNG XUNG KHẮC (10đ)
      if (NGU_HANH_TUONG_KHAC[m.menh] !== f.menh && NGU_HANH_TUONG_KHAC[f.menh] !== m.menh) {
        score += 10; details.push('Không xung khắc: +10');
      } else {
        details.push('⚠ Xung khắc Ngũ Hành: +0');
      }

      // 3. TUỔI HỢP - TAM HỢP (15đ)
      if (m.chi && f.chi && TAM_HOP[m.chi] && TAM_HOP[m.chi].includes(f.chi)) {
        score += 15; details.push('Tam Hợp tuổi: +15');
      }

      // 4. TUỔI HỢP - LỤC HỢP (10đ)
      if (m.chi && f.chi && LUC_HOP[m.chi] === f.chi) {
        score += 10; details.push('Lục Hợp tuổi: +10');
      }

      // 5. KHÔNG TỨ HÀNH XUNG (5đ)
      if (m.chi && f.chi && TU_HANH[m.chi] !== f.chi) {
        score += 5; details.push('Không Tứ Hành Xung: +5');
      } else if (m.chi && f.chi && TU_HANH[m.chi] === f.chi) {
        score -= 10; details.push('⚠ Tứ Hành Xung: -10');
      }

      // 6. TÍNH CÁCH BÙ TRỪ (10đ)
      if (TINH_CACH_BU_TRU[m.menh] === f.menh) {
        score += 10; details.push('Tính cách bù trừ: +10');
      }

      // 7. CHÊNH LỆCH TUỔI ≤ 7 (10đ)
      if (m.year && f.year) {
        const ageDiff = Math.abs(m.year - f.year);
        if (ageDiff <= 3) { score += 10; details.push(`Tuổi chênh ${ageDiff}: +10`); }
        else if (ageDiff <= 5) { score += 7; details.push(`Tuổi chênh ${ageDiff}: +7`); }
        else if (ageDiff <= 7) { score += 3; details.push(`Tuổi chênh ${ageDiff}: +3`); }
        else { details.push(`⚠ Tuổi chênh ${ageDiff} > 7: +0`); continue; } // Bỏ qua > 7
      }

      // 8. ĐỊA ĐIỂM GẦN (10đ)
      if (m.quan && f.quan) {
        if (m.quan === f.quan) { score += 10; details.push('Cùng quận: +10'); }
        else if (QUAN_LIEN_KE[m.quan] && QUAN_LIEN_KE[m.quan].includes(f.quan)) { score += 5; details.push('Quận liền kề: +5'); }
      }

      if (score >= 50) {
        allPairs.push({ male: m, female: f, score, details: details.join(' | ') });
      }
    }
  }

  // Sắp xếp giảm dần theo điểm
  allPairs.sort((a, b) => b.score - a.score);

  // Greedy: ghép từ cao nhất, mỗi người chỉ ghép 1 lần
  const matchedMales = new Set();
  const matchedFemales = new Set();
  const finalMatches = [];

  for (const pair of allPairs) {
    if (matchedMales.has(pair.male.rowIndex) || matchedFemales.has(pair.female.rowIndex)) continue;
    finalMatches.push(pair);
    matchedMales.add(pair.male.rowIndex);
    matchedFemales.add(pair.female.rowIndex);
  }

  Logger.log(`💘 Ghép thành công ${finalMatches.length} cặp đôi!`);

  // === TẠO BẢNG GhépĐôi_Data ===
  let matchSheet = ss.getSheetByName('GhépĐôi_Data');
  if (!matchSheet) {
    matchSheet = ss.insertSheet('GhépĐôi_Data');
    const headers = ['Timestamp', 'Mã Cặp', 'Tên Nam', 'SĐT Nam', 'Tuổi/Mệnh Nam', 'Quận Nam', 'Tên Nữ', 'SĐT Nữ', 'Tuổi/Mệnh Nữ', 'Quận Nữ', 'Điểm Hợp Duyên', 'Chi Tiết Điểm', 'Trạng Thái', 'Ghi Chú Admin'];
    matchSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    matchSheet.getRange(1, 1, 1, headers.length).setBackground('#e91e63').setFontColor('#FFFFFF').setFontWeight('bold');
    matchSheet.setFrozenRows(1);
  }

  // Ghi kết quả
  const matchRows = [];
  finalMatches.forEach((pair, idx) => {
    const matchCode = 'MATCH_' + String(idx + 1).padStart(3, '0');
    matchRows.push([
      new Date().toLocaleString('vi-VN'), matchCode,
      pair.male.name, pair.male.phone, `${pair.male.year} | ${pair.male.menh} | ${pair.male.kieuNguoi}`, pair.male.quan || 'N/A',
      pair.female.name, pair.female.phone, `${pair.female.year} | ${pair.female.menh} | ${pair.female.kieuNguoi}`, pair.female.quan || 'N/A',
      pair.score + '/100', pair.details, 'Chờ xác nhận', ''
    ]);
    // Cập nhật cột "Đã Ghép Đôi Với" ở nối duyên_data
    sheet.getRange(pair.male.rowIndex, 21).setValue(pair.female.name);
    sheet.getRange(pair.female.rowIndex, 21).setValue(pair.male.name);
    Logger.log(`  ❤️ ${matchCode}: ${pair.male.name} + ${pair.female.name} = ${pair.score}/100`);
  });

  if (matchRows.length > 0) {
    const startRow = matchSheet.getLastRow() + 1;
    matchSheet.getRange(startRow, 1, matchRows.length, matchRows[0].length).setValues(matchRows);
    // Tô màu hồng nhạt
    matchSheet.getRange(startRow, 1, matchRows.length, matchRows[0].length).setBackground('#FCE4EC');
  }

  Logger.log(`✅ Hoàn tất! ${finalMatches.length} cặp đã lưu vào bảng GhépĐôi_Data.`);
  return finalMatches.length;
}

// ===== THÔNG BÁO GHÉP ĐÔI QUA TELEGRAM (Giả lập Log) =====
function notifyMatchedCouples() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const matchSheet = ss.getSheetByName('GhépĐôi_Data');
  if (!matchSheet) { Logger.log('❌ Chưa có bảng GhépĐôi_Data'); return; }

  const data = matchSheet.getDataRange().getValues();
  let notified = 0;

  for (let i = 1; i < data.length; i++) {
    if (data[i][12] === 'Chờ xác nhận') {
      const matchCode = data[i][1];
      const tenNam = data[i][2], sdtNam = data[i][3], tuoiNam = data[i][4], quanNam = data[i][5];
      const tenNu = data[i][6], sdtNu = data[i][7], tuoiNu = data[i][8], quanNu = data[i][9];
      const diem = data[i][10];

      // Lấy tên đệm + tên (ẩn họ cho riêng tư)
      const shortNameNu = String(tenNu).split(' ').slice(-2).join(' ');
      const shortNameNam = String(tenNam).split(' ').slice(-2).join(' ');

      // Tách dữ liệu Tuổi/Mệnh đã lưu (Năm Sinh | Mệnh | Tính Cách)
      const partsNu = String(tuoiNu).split('|').map(s => s.trim());
      const namSinhNu = partsNu[0] || 'Bí mật';
      const menhNu = partsNu[1] || 'Không rõ';
      const tinhCachNu = partsNu[2] || 'Dịu dàng, thấu hiểu';

      const partsNam = String(tuoiNam).split('|').map(s => s.trim());
      const namSinhNam = partsNam[0] || 'Bí mật';
      const menhNam = partsNam[1] || 'Không rõ';
      const tinhCachNam = partsNam[2] || 'Trưởng thành, vững chãi';

      const dacDiemNu = `🌟 Thông tin đối phương:\n   • Tên: ${shortNameNu}\n   • Năm sinh: ${namSinhNu} (Mệnh ${menhNu})\n   • Khu vực: ${quanNu}\n   • Tính cách nổi bật: ${tinhCachNu} 🌸`;
      const dacDiemNam = `🌟 Thông tin đối phương:\n   • Tên: ${shortNameNam}\n   • Năm sinh: ${namSinhNam} (Mệnh ${menhNam})\n   • Khu vực: ${quanNam}\n   • Tính cách nổi bật: ${tinhCachNam} 💼`;

      // Câu gợi sự tò mò / ham thích
      const loiKeoNu = `✨ Đây là một cô gái mang nguồn năng lượng rất tích cực, cực kỳ tâm lý và sẽ là một mảnh ghép hoàn hảo giúp cuộc sống của bạn thêm phần trọn vẹn. Hãy chớp lấy cơ hội này nhé!`;
      const loiKeoNam = `✨ Đây là một chàng trai tuyệt vời, có chung nhiều quan điểm sống và hứa hẹn sẽ mang lại cho bạn cảm giác an toàn, che chở. Đừng bỏ lỡ cơ hội này nhé!`;

      // Thông tin thanh toán (bắt buộc để gặp mặt)
      const phiDichVu = `\n\n💎 ĐỂ CHỐT LỊCH GẶP MẶT TRỰC TIẾP:\n- Thanh toán 50% phí dịch vụ còn lại: 95.000đ\n- Phí setup không gian hẹn hò (Quán Cafe, Bàn hoa, Nến lãng mạn & Nước uống): 300.000đ\n=> 💰 Tổng thanh toán: 395.000đ (Bắt buộc để tổ chức buổi hẹn)\n\n📞 Trả lời "OK" để xác nhận bạn sẵn sàng và tiến hành thanh toán nhé!`;

      const msgNam = `🎉 ${tenNam} ơi, Nối Duyên có tin vui!\n\n💘 Hệ thống của chúng tôi đã tìm thấy người phù hợp với bạn!\n📊 Điểm hòa hợp: ${diem}\n\n${dacDiemNu}\n\n${loiKeoNu}${phiDichVu}`;

      const msgNu = `🎉 ${tenNu} ơi, Nối Duyên có tin vui!\n\n💘 Hệ thống của chúng tôi đã tìm thấy người phù hợp với bạn!\n📊 Điểm hòa hợp: ${diem}\n\n${dacDiemNam}\n\n${loiKeoNam}${phiDichVu}`;

      // GIẢ LẬP: Log ra thay vì gửi Telegram thật
      Logger.log(`\n📨 [${matchCode}] TIN NHẮN CHO NAM (${sdtNam}):\n${msgNam}`);
      Logger.log(`\n📨 [${matchCode}] TIN NHẮN CHO NỮ (${sdtNu}):\n${msgNu}`);

      // Cập nhật trạng thái
      matchSheet.getRange(i + 1, 13).setValue('Đã thông báo');
      notified++;
    }
  }
  Logger.log(`\n✅ Đã gửi thông báo cho ${notified} cặp đôi.`);
}


// ============================================================
// CLEAN DATA BOT — LỌC DỮ LIỆU THÔ → NỐI DUYÊN_DATACLEAR
// ============================================================
// CÁCH DÙNG:
//   Mở Apps Script → Chọn hàm cleanAndMigrateData → Nhấn Run
//   Bot sẽ đọc toàn bộ nối duyên_data, làm sạch, rồi ghi vào
//   sheet KHÁCH HÀNG ĐÃ LỌC (tạo mới nếu chưa có).
//   Mỗi lần chạy sẽ XÓA SẠCH DataClear và ghi lại từ đầu.
// ============================================================

function cleanAndMigrateData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // ── 1. Đọc dữ liệu thô ──────────────────────────────────
  const srcSheet = ss.getSheetByName('nối duyên_data');
  if (!srcSheet) {
    Logger.log('❌ Không tìm thấy sheet nối duyên_data');
    return;
  }
  const rawData = srcSheet.getDataRange().getValues();
  if (rawData.length < 2) {
    Logger.log('⚠ Không có dữ liệu để làm sạch.');
    return;
  }

  // ── 2. Chuẩn bị sheet đích ──────────────────────────────
  let destSheet = ss.getSheetByName('KHÁCH HÀNG ĐÃ LỌC');
  if (!destSheet) {
    destSheet = ss.insertSheet('KHÁCH HÀNG ĐÃ LỌC');
  } else {
    destSheet.clearContents();
  }

  const CLEAN_HEADERS = [
    'Timestamp', 'Nguồn', 'Họ Tên', 'Giới Tính', 'Ngày Sinh', 'Giờ Sinh',
    'SĐT (Telegram)', 'Email', 'Ghi Chú / Mong Muốn', 'Can Chi', 'Mệnh',
    'Cung Hoàng Đạo', 'Số Chủ Đạo', 'Kiểu Người', 'Hợp Mệnh', 'Hợp Số',
    'Điểm Duyên', 'Tóm Tắt Tử Vi', 'Trạng Thái', 'Gói Đăng Ký',
    'Đã Ghép Đôi Với', 'Ghi Chú Admin'
  ];
  destSheet.getRange(1, 1, 1, CLEAN_HEADERS.length).setValues([CLEAN_HEADERS]);
  const hdrRange = destSheet.getRange(1, 1, 1, CLEAN_HEADERS.length);
  hdrRange.setBackground('#C2185B').setFontColor('#FFFFFF').setFontWeight('bold').setHorizontalAlignment('center');
  destSheet.setFrozenRows(1);

  // ── 3. Xử lý từng dòng ──────────────────────────────────
  const cleanRows = [];
  let skipped = 0;
  let processed = 0;

  for (let i = 1; i < rawData.length; i++) {
    const row = rawData[i];

    // Bỏ qua dòng trống (kiểm tra tên và SĐT)
    const rawName = String(row[2] || '').trim();
    const rawPhone = String(row[6] || '').replace(/'/g, '').trim();
    if (!rawName && !rawPhone) { skipped++; continue; }

    // Chỉ lấy khách đã thanh toán (cột 18 = Trạng Thái)
    const rawStatus = String(row[18] || '').toLowerCase();
    const isPaid = (rawStatus.includes('thanh toán') || rawStatus.includes('paid') || rawStatus.includes('đã ck'))
      && !rawStatus.includes('chờ');
    if (!isPaid) { skipped++; continue; }

    try {
      const cleanRow = _buildCleanRow(row);
      cleanRows.push(cleanRow);
      processed++;
    } catch (e) {
      Logger.log(`⚠ Dòng ${i + 1} lỗi: ${e.message} — bỏ qua.`);
      skipped++;
    }
  }

  // ── 4. Ghi vào sheet đích ────────────────────────────────
  if (cleanRows.length > 0) {
    destSheet.getRange(2, 1, cleanRows.length, CLEAN_HEADERS.length).setValues(cleanRows);
    // Tô màu xanh nhạt để phân biệt với data thô
    destSheet.getRange(2, 1, cleanRows.length, CLEAN_HEADERS.length).setBackground('#E8F5E9');
  }

  // ── 5. Format cột ────────────────────────────────────────
  destSheet.setColumnWidth(1, 160);
  destSheet.setColumnWidth(3, 150);
  destSheet.setColumnWidth(7, 130);
  destSheet.setColumnWidth(18, 300);

  Logger.log(`✅ Hoàn tất! ${processed} khách đã thanh toán → KHÁCH HÀNG ĐÃ LỌC.`);
  Logger.log(`   Bỏ qua: ${skipped} dòng (chưa thanh toán / trống / lỗi).`);
}


// ── Hàm nội bộ: làm sạch 1 dòng ────────────────────────────
function _buildCleanRow(row) {

  // === TIMESTAMP ===
  const ts = _cleanTimestamp(row[0]);

  // === NGUỒN ===
  const nguon = _cleanNguon(row[1]);

  // === HỌ TÊN ===
  const hoTen = _cleanName(row[2]);

  // === GIỚI TÍNH ===
  const gioiTinh = _cleanGender(row[3]);

  // === NGÀY SINH (chuẩn YYYY-MM-DD) ===
  const { birthday, year, month, day } = _cleanBirthday(row[4]);

  // === GIỜ SINH ===
  const gioSinh = _cleanBirthHour(row[5]);

  // === SĐT (bỏ ' prefix, bỏ khoảng trắng, bỏ +84) ===
  const sdt = _cleanPhone(row[6]);

  // === EMAIL ===
  const email = String(row[7] || '').toLowerCase().trim();

  // === GHI CHÚ / MONG MUỐN ===
  const ghiChu = String(row[8] || '').trim();

  // === TỬ VI — tính lại toàn bộ nếu thiếu ===
  const tuVi = _computeTuVi(row, year, month, day);

  // === TRẠNG THÁI ===
  const trangThai = _cleanStatus(row[18]);

  // === GÓI ĐĂNG KÝ ===
  const goi = _cleanPackage(row[19]);

  // === GHI DỮNGUYÊN (Đã Ghép Đôi Với, Ghi Chú Admin) ===
  const daDen = String(row[20] || '').trim();
  const ghiAdmin = String(row[21] || '').trim();

  return [
    ts, nguon, hoTen, gioiTinh, birthday, gioSinh,
    sdt, email, ghiChu,
    tuVi.canChi, tuVi.menh, tuVi.cungHoangDao, tuVi.lpn,
    tuVi.kieuNguoi, tuVi.hopMenh, tuVi.hopSo,
    tuVi.duyenScore, tuVi.summary,
    trangThai, goi, daDen, ghiAdmin
  ];
}


// ── HELPER: TIMESTAMP ────────────────────────────────────────
function _cleanTimestamp(raw) {
  if (!raw) return new Date().toLocaleString('vi-VN');
  if (raw instanceof Date) return raw.toLocaleString('vi-VN');
  const s = String(raw).trim();
  if (!s) return new Date().toLocaleString('vi-VN');
  // Thử parse
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d.toLocaleString('vi-VN');
  return s; // giữ nguyên nếu không parse được
}

// ── HELPER: NGUỒN ────────────────────────────────────────────
function _cleanNguon(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('register') || s.includes('đăng ký') || s.includes('dang ky')) return 'register-form';
  if (s.includes('do-duyen') || s.includes('đo duyên') || s.includes('khảo sát')) return 'do-duyen-form';
  if (s === '') return 'register-form';
  return s; // giữ nguyên nếu đã có giá trị rõ ràng
}

// ── HELPER: HỌ TÊN ───────────────────────────────────────────
function _cleanName(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

// ── HELPER: GIỚI TÍNH ────────────────────────────────────────
function _cleanGender(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'nam' || s === 'male' || s === 'm' || s === '1') return 'Nam';
  if (s === 'nữ' || s === 'nu' || s === 'female' || s === 'f' || s === '0') return 'Nữ';
  return raw ? String(raw).trim() : 'Nam';
}

// ── HELPER: NGÀY SINH ────────────────────────────────────────
function _cleanBirthday(raw) {
  let year = 1990, month = 1, day = 1;
  let birthday = '';

  if (!raw) return { birthday: '', year, month, day };

  // Nếu đã là Date object
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    year = raw.getFullYear(); month = raw.getMonth() + 1; day = raw.getDate();
    birthday = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { birthday, year, month, day };
  }

  const s = String(raw).trim();

  // Format YYYY-MM-DD
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    year = parseInt(m[1]); month = parseInt(m[2]); day = parseInt(m[3]);
    birthday = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { birthday, year, month, day };
  }

  // Format DD/MM/YYYY hoặc DD-MM-YYYY
  m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) {
    day = parseInt(m[1]); month = parseInt(m[2]); year = parseInt(m[3]);
    birthday = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { birthday, year, month, day };
  }

  // Format MM/DD/YYYY (Mỹ) — ít gặp nhưng vẫn xử lý
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const a = parseInt(m[1]), b = parseInt(m[2]);
    year = parseInt(m[3]);
    // Nếu a > 12 thì chắc chắn a là ngày
    if (a > 12) { day = a; month = b; }
    else { month = a; day = b; }
    birthday = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { birthday, year, month, day };
  }

  // Thử parse JS thuần
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    year = d.getFullYear(); month = d.getMonth() + 1; day = d.getDate();
    birthday = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { birthday, year, month, day };
  }

  // Không parse được — giữ nguyên chuỗi
  return { birthday: s, year, month, day };
}

// ── HELPER: GIỜ SINH ─────────────────────────────────────────
function _cleanBirthHour(raw) {
  const GIO_LABEL = {
    'ty': 'Giờ Tý (23h-1h)', 'tý': 'Giờ Tý (23h-1h)',
    'suu': 'Giờ Sửu (1h-3h)', 'sửu': 'Giờ Sửu (1h-3h)',
    'dan': 'Giờ Dần (3h-5h)', 'dần': 'Giờ Dần (3h-5h)',
    'mao': 'Giờ Mão (5h-7h)', 'mão': 'Giờ Mão (5h-7h)',
    'thin': 'Giờ Thìn (7h-9h)', 'thìn': 'Giờ Thìn (7h-9h)',
    'ti': 'Giờ Tỵ (9h-11h)', 'tị': 'Giờ Tỵ (9h-11h)', 'ty_': 'Giờ Tỵ (9h-11h)',
    'ngo': 'Giờ Ngọ (11h-13h)', 'ngọ': 'Giờ Ngọ (11h-13h)',
    'mui': 'Giờ Mùi (13h-15h)', 'mùi': 'Giờ Mùi (13h-15h)',
    'than': 'Giờ Thân (15h-17h)', 'thân': 'Giờ Thân (15h-17h)',
    'dau': 'Giờ Dậu (17h-19h)', 'dậu': 'Giờ Dậu (17h-19h)',
    'tuat': 'Giờ Tuất (19h-21h)', 'tuất': 'Giờ Tuất (19h-21h)',
    'hoi': 'Giờ Hợi (21h-23h)', 'hợi': 'Giờ Hợi (21h-23h)'
  };

  if (!raw) return 'Không rõ';
  const s = String(raw).trim().toLowerCase();

  // Đã ở dạng đầy đủ "Giờ Tý (23h-1h)"
  if (s.startsWith('giờ') || s.startsWith('gio')) return String(raw).trim();

  // Tra bảng key ngắn
  for (const [key, val] of Object.entries(GIO_LABEL)) {
    if (s === key || s.includes(key)) return val;
  }

  // Thử match từ khoá con giáp trong chuỗi
  const keywords = ['tý', 'sửu', 'dần', 'mão', 'thìn', 'tỵ', 'ngọ', 'mùi', 'thân', 'dậu', 'tuất', 'hợi'];
  for (const kw of keywords) {
    if (s.includes(kw)) return GIO_LABEL[kw] || String(raw).trim();
  }

  return String(raw).trim() || 'Không rõ';
}

// ── HELPER: SĐT ──────────────────────────────────────────────
function _cleanPhone(raw) {
  let s = String(raw || '').replace(/'/g, '').replace(/\s/g, '').trim();
  // Bỏ +84 hoặc 84 đầu → thay bằng 0
  s = s.replace(/^\+84/, '0').replace(/^84(?=\d{9})/, '0');
  // Chỉ giữ số
  s = s.replace(/\D/g, '');
  // Đảm bảo bắt đầu bằng 0
  if (s.length === 9 && !s.startsWith('0')) s = '0' + s;
  return s;
}

// ── HELPER: TRẠNG THÁI ───────────────────────────────────────
function _cleanStatus(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('đã thanh toán') || s.includes('paid') || s.includes('thành công') || s.includes('đã ck')) return 'Đã thanh toán';
  if (s.includes('chờ thanh toán') || s.includes('pending') || s.includes('chờ ck')) return 'Chờ thanh toán';
  if (s.includes('khách báo') || s.includes('kh báo')) return 'Đã Thanh Toán Khách Báo';
  if (s.includes('khảo sát') || s.includes('do duyen') || s.includes('đo duyên') || s.includes('miễn phí')) return 'Khảo sát';
  if (s.includes('mới') || s === '') return 'Mới';
  return String(raw).trim();
}

// ── HELPER: GÓI ĐĂNG KÝ ─────────────────────────────────────
function _cleanPackage(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('premium') || s.includes('vip')) return 'Nối Duyên Premium';
  if (s.includes('combo') || s.includes('490') || s.includes('standard')) return 'Nối Duyên Combo';
  if (s.includes('khám phá') || s.includes('kham pha') || s.includes('190') || s.includes('basic')) return 'Khám Phá';
  if (s.includes('miễn phí') || s.includes('free') || s.includes('đo duyên')) return 'Đo Duyên Miễn Phí';
  return String(raw || '').trim();
}

// ── HELPER: TÍNH TỬ VI ───────────────────────────────────────
function _computeTuVi(row, year, month, day) {

  const THIEN_CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const DIA_CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const NGU_HANH = ['Kim', 'Thuỷ', 'Hoả', 'Thổ', 'Mộc'];

  const TINH_CACH_MENH = {
    'Kim': { core: 'Sắc sảo, quyết đoán, trọng nghĩa khí', hopMenh: 'Thuỷ, Thổ', kieu: 'Mạnh mẽ, lý trí' },
    'Mộc': { core: 'Vị tha, sáng tạo, bao dung', hopMenh: 'Thuỷ, Hoả', kieu: 'Nhạy cảm, lãng mạn' },
    'Thuỷ': { core: 'Linh hoạt, nhạy bén, sâu sắc', hopMenh: 'Kim, Mộc', kieu: 'Thông minh, tinh tế' },
    'Hoả': { core: 'Nhiệt huyết, lôi cuốn, tình cảm', hopMenh: 'Mộc, Thổ', kieu: 'Nồng nhiệt, đam mê' },
    'Thổ': { core: 'Chân thành, đáng tin, chung thủy', hopMenh: 'Hoả, Kim', kieu: 'Vững vàng, ổn định' }
  };

  const TINH_CACH_CHI = {
    'Tý': 'Nhanh nhẹn, khéo léo', 'Sửu': 'Kiên nhẫn, cần cù',
    'Dần': 'Dũng cảm, tự tin', 'Mão': 'Dịu dàng, tinh tế',
    'Thìn': 'Tham vọng, quyền lực', 'Tỵ': 'Thông minh, bí ẩn',
    'Ngọ': 'Năng động, tự do', 'Mùi': 'Hiền lành, nghệ sĩ',
    'Thân': 'Hài hước, linh hoạt', 'Dậu': 'Tỉ mỉ, chỉn chu',
    'Tuất': 'Trung thành, bảo vệ', 'Hợi': 'Hào phóng, thật thà'
  };

  const TAM_HOP_MAP = {
    'Tý': ['Thân', 'Thìn'], 'Sửu': ['Tỵ', 'Dậu'], 'Dần': ['Ngọ', 'Tuất'], 'Mão': ['Mùi', 'Hợi'],
    'Thìn': ['Tý', 'Thân'], 'Tỵ': ['Sửu', 'Dậu'], 'Ngọ': ['Dần', 'Tuất'], 'Mùi': ['Mão', 'Hợi'],
    'Thân': ['Tý', 'Thìn'], 'Dậu': ['Sửu', 'Tỵ'], 'Tuất': ['Dần', 'Ngọ'], 'Hợi': ['Mão', 'Mùi']
  };
  const LUC_HOP_MAP = {
    'Tý': 'Sửu', 'Sửu': 'Tý', 'Dần': 'Hợi', 'Mão': 'Tuất', 'Thìn': 'Dậu', 'Tỵ': 'Thân',
    'Ngọ': 'Mùi', 'Mùi': 'Ngọ', 'Thân': 'Tỵ', 'Dậu': 'Thìn', 'Tuất': 'Mão', 'Hợi': 'Dần'
  };

  const NUM_TYPES = {
    1: 'Người lãnh đạo', 2: 'Người hợp tác', 3: 'Người sáng tạo',
    4: 'Người thực tế', 5: 'Người tự do', 6: 'Người yêu thương',
    7: 'Người tư duy', 8: 'Người tham vọng', 9: 'Người nhân ái',
    11: 'Người trực giác', 22: 'Người kiến tạo'
  };

  // ── Tính Can Chi ──
  let canChi = String(row[9] || '').trim();
  let menh = String(row[10] || '').trim();
  let chi = '';

  if (year >= 1900 && (!canChi || !menh)) {
    const canIdx = (year - 4) % 10;
    const chiIdx = (year - 4) % 12;
    canChi = `${THIEN_CAN[canIdx]} ${DIA_CHI[chiIdx]}`;
    chi = DIA_CHI[chiIdx];
    const napAm = Math.floor(((year - 4) % 60) / 2) % 5;
    menh = NGU_HANH[napAm];
  } else {
    // Trích chi từ canChi đã có
    for (const c of DIA_CHI) { if (canChi.includes(c)) { chi = c; break; } }
    // Nếu menh trống thì tính lại
    if (!menh && year >= 1900) {
      const napAm = Math.floor(((year - 4) % 60) / 2) % 5;
      menh = NGU_HANH[napAm];
    }
  }

  // ── Cung Hoàng Đạo ──
  let cungHoangDao = String(row[11] || '').trim();
  if (!cungHoangDao && month && day) {
    cungHoangDao = _getZodiac(month, day);
  }

  // ── Số Chủ Đạo ──
  let lpn = row[12] ? parseInt(row[12]) : 0;
  if (!lpn && year && month && day) {
    lpn = _lifePathNumber(year, month, day);
  }

  // ── Kiểu Người (ưu tiên Số Chủ Đạo, bổ sung từ Mệnh + Con Giáp) ──
  let kieuNguoi = String(row[13] || '').trim();
  if (!kieuNguoi) {
    const numLabel = NUM_TYPES[lpn] || '';
    const menhInfo = TINH_CACH_MENH[menh] || { kieu: 'Tinh tế, sâu sắc' };
    const chiCach = TINH_CACH_CHI[chi] || '';
    const base = numLabel || menhInfo.kieu;
    kieuNguoi = chiCach ? `${base}, ${chiCach}` : base;
  }

  // ── Hợp Mệnh ──
  let hopMenh = String(row[14] || '').trim();
  if (!hopMenh && menh) {
    hopMenh = (TINH_CACH_MENH[menh] || {}).hopMenh || '';
  }

  // ── Hợp Số (Tuổi Hợp = Tam Hợp + Lục Hợp) ──
  let hopSo = String(row[15] || '').trim();
  if (!hopSo && chi) {
    const tamHopArr = TAM_HOP_MAP[chi] || [];
    const lucHopVal = LUC_HOP_MAP[chi] || '';
    const all = [...tamHopArr];
    if (lucHopVal && !all.includes(lucHopVal)) all.push(lucHopVal);
    hopSo = all.join(', ');
  }

  // ── Điểm Duyên ──
  let duyenScore = parseInt(row[16]) || 0;
  if (!duyenScore || duyenScore < 50 || duyenScore > 100) {
    duyenScore = Math.floor(Math.random() * 18) + 82; // 82-99
  }

  // ── Tóm Tắt Tử Vi ──
  let summary = String(row[17] || '').trim();
  if (!summary && canChi) {
    const menhInfo = TINH_CACH_MENH[menh] || { core: 'Chân thành, sâu sắc' };
    summary = `${canChi} | Mệnh ${menh} | ${menhInfo.core} | Hợp tuổi: ${hopSo || 'Đang cập nhật'}`;
  }

  return { canChi, menh, cungHoangDao, lpn, kieuNguoi, hopMenh, hopSo, duyenScore, summary };
}

// ── HELPER: CUNG HOÀNG ĐẠO ───────────────────────────────────
function _getZodiac(month, day) {
  const md = month * 100 + day;
  const signs = [
    { name: 'Ma Kết', s: 101, e: 119 },
    { name: 'Bảo Bình', s: 120, e: 218 },
    { name: 'Song Ngư', s: 219, e: 320 },
    { name: 'Bạch Dương', s: 321, e: 419 },
    { name: 'Kim Ngưu', s: 420, e: 520 },
    { name: 'Song Tử', s: 521, e: 620 },
    { name: 'Cự Giải', s: 621, e: 722 },
    { name: 'Sư Tử', s: 723, e: 822 },
    { name: 'Xử Nữ', s: 823, e: 922 },
    { name: 'Thiên Bình', s: 923, e: 1022 },
    { name: 'Bọ Cạp', s: 1023, e: 1121 },
    { name: 'Nhân Mã', s: 1122, e: 1221 },
    { name: 'Ma Kết', s: 1222, e: 1231 }
  ];
  for (const z of signs) { if (md >= z.s && md <= z.e) return z.name; }
  return 'Ma Kết';
}

// ── HELPER: SỐ CHỦ ĐẠO ──────────────────────────────────────
function _lifePathNumber(year, month, day) {
  let digits = String(year) + String(month) + String(day);
  let sum = 0;
  for (const c of digits) sum += parseInt(c);
  while (sum > 9 && sum !== 11 && sum !== 22) {
    let s2 = 0;
    for (const c of String(sum)) s2 += parseInt(c);
    sum = s2;
  }
  return sum;
}
