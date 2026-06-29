/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║       NỐI DUYÊN — GD2 v2 — GHÉP ĐÔI & HÀNH TRÌNH HẸN HÒ       ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║ FILE NÀY: duyen-GD2-v2.js                                       ║
 * ║ Nằm cùng project Apps Script với duyen-GD1.js                   ║
 * ║ Dùng chung hàm: normPhone(), findUserByPhone(), updateUser(),    ║
 * ║   logTransaction(), pushNotification(), getKhachHangSheet()      ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║ LUỒNG:                                                           ║
 * ║  1. runGhepDoi()          — lọc KhachHang_data (status=Admin),  ║
 * ║                             tính điểm, ghép cặp, ghi GhepDoi,   ║
 * ║                             set match_status=4 + thông báo App   ║
 * ║  2. doPost (action=matchConfirm) — user đồng ý hoặc từ chối     ║
 * ║  3. doPost (action=matchPayConfirm) — Admin xác nhận TT 50%     ║
 * ║     → nếu cả 2 đã TT → set match_status=5 + gửi thông tin hẹn  ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║ CÀI ĐẶT:                                                         ║
 * ║  1. File > New > Script file → đặt tên "GD2"                    ║
 * ║  2. Paste code này vào                                           ║
 * ║  3. Chạy setupGhepDoiSheet() 1 lần                              ║
 * ║  4. Trigger: dailyGhepDoiJob() — hàng ngày 9h                   ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

// ══════════════════════════════════════════════════════════════
// ⚙️ CẤU HÌNH — ĐIỀU CHỈNH THEO THỰC TẾ
// ══════════════════════════════════════════════════════════════

var GD2_CONFIG = {
  MIN_SCORE:      50,    // Điểm tối thiểu để ghép cặp
  MAX_AGE_DIFF:    7,    // Chênh tuổi tối đa (năm)
  // Số tiền thanh toán 50% còn lại theo gói
  REMAINING_FEE: {
    'Nối Duyên Khám Phá':  95000,   // 50% của 190k
    'Nối Duyên Combo':    245000,   // 50% của 490k
    'Nối Duyên Premium':  995000,   // 50% của 1.990k
    'DEFAULT':            150000,
  },
  SETUP_FEE: 300000,  // Phí setup buổi hẹn (chỉ gói Khám Phá - Combo đã bao gồm)
};

// ══════════════════════════════════════════════════════════════
// 🏪 DATABASE QUÁN CAFÉ THEO QUẬN
// ══════════════════════════════════════════════════════════════

var CAFE_DATABASE = {
  'Quận 1': [
    { name: 'Beanthere Cafe',  address: '42 Hồ Hảo Hớn, Q.1',             vibe: 'Không gian xanh, rất tình' },
    { name: 'Oromia Coffee',   address: '85 Phan Kế Bính, P. Đa Kao, Q.1', vibe: 'Hồ cá Koi, cổ điển' },
    { name: 'Mơ Đi Hội',      address: 'Tầng 4, 145 Nguyễn Trãi, Q.1',   vibe: 'View nhà thờ, ấm cúng' },
  ],
  'Quận 3': [
    { name: 'The Wiselands',   address: '216 Võ Thị Sáu, Q.3',            vibe: 'Yên tĩnh, nhiều góc riêng' },
    { name: 'OZ Coffee House', address: '30 Huỳnh Tịnh Của, Q.3',         vibe: 'Thiết kế vườn cổ tích' },
  ],
  'Quận 7':           [{ name: "O'hara Coffee",    address: '21 Nguyễn Thị Thập, Q.7',    vibe: 'Châu Âu sang trọng' }],
  'Quận Bình Thạnh':  [{ name: 'Khói Rooftop',     address: 'Tầng 6, 1 Phú Mỹ, Q.BT',    vibe: 'View Landmark 81' }],
  'Quận Gò Vấp':      [{ name: 'Hẹn Rooftop',      address: '1099 Phan Văn Trị, Q.GV',   vibe: 'Hoàng hôn cực đẹp' }],
  'Quận Tân Bình':    [{ name: 'City Garden Cafe',  address: '9 Trương Công Định, Q.TB',  vibe: 'Sân vườn lung linh' }],
  'TP Thủ Đức':       [{ name: "Lily's Garden",     address: '114 Đường số 6, TĐ',        vibe: 'Ống cống độc đáo' }],
  'Quận Phú Nhuận':   [{ name: 'Pergola Coffee',    address: '28A Trần Cao Vân, PN',       vibe: 'Khu vườn bí mật' }],
  'DEFAULT': [{ name: 'Quán Café Nối Duyên', address: 'Khu vực trung tâm TP.HCM', vibe: 'Được chọn riêng cho buổi hẹn' }],
};

var ADJACENT = {
  'Quận 1': ['Quận 3', 'Quận 4', 'Quận Bình Thạnh', 'Quận Phú Nhuận'],
  'Quận 3': ['Quận 1', 'Quận 10', 'Quận Phú Nhuận', 'Quận Tân Bình'],
  'Quận 7': ['Quận 4', 'Quận 8'],
  'Quận Bình Thạnh': ['Quận 1', 'Quận 3', 'Quận Phú Nhuận', 'Quận Gò Vấp', 'TP Thủ Đức'],
  'Quận Phú Nhuận': ['Quận 1', 'Quận 3', 'Quận Bình Thạnh', 'Quận Tân Bình', 'Quận Gò Vấp'],
  'Quận Gò Vấp': ['Quận Bình Thạnh', 'Quận Phú Nhuận', 'Quận Tân Bình', 'Quận 12'],
  'Quận Tân Bình': ['Quận 3', 'Quận 10', 'Quận Phú Nhuận', 'Quận Gò Vấp'],
  'TP Thủ Đức': ['Quận 12', 'Quận Bình Thạnh'],
};

// ══════════════════════════════════════════════════════════════
// 🏪 CHỌN QUÁN CAFÉ
// ══════════════════════════════════════════════════════════════

function suggestCafe(femaleDistrict, maleDistrict) {
  if (femaleDistrict && CAFE_DATABASE[femaleDistrict])
    return randItem(CAFE_DATABASE[femaleDistrict]);
  if (femaleDistrict && ADJACENT[femaleDistrict]) {
    for (var i = 0; i < ADJACENT[femaleDistrict].length; i++) {
      var adj = ADJACENT[femaleDistrict][i];
      if (CAFE_DATABASE[adj]) return randItem(CAFE_DATABASE[adj]);
    }
  }
  if (maleDistrict && CAFE_DATABASE[maleDistrict])
    return randItem(CAFE_DATABASE[maleDistrict]);
  return CAFE_DATABASE['DEFAULT'][0];
}

// ══════════════════════════════════════════════════════════════
// 📅 GỢI Ý THỜI GIAN HẸN (cuối tuần gần nhất, ít nhất 3 ngày)
// ══════════════════════════════════════════════════════════════

function getSuggestedMeetingTime() {
  var now = new Date();
  var meetDate = null;
  for (var d = 3; d <= 12; d++) {
    var test = new Date(now.getTime() + d * 86400000);
    var wd = test.getDay();
    if (wd === 6 || wd === 0) { meetDate = test; break; }
  }
  if (!meetDate) meetDate = new Date(now.getTime() + 5 * 86400000);
  var days = ['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
  var dateStr = String(meetDate.getDate()).padStart(2,'0') + '/'
              + String(meetDate.getMonth()+1).padStart(2,'0') + '/'
              + meetDate.getFullYear();
  var times = ['09:00 – 11:00', '15:00 – 17:00', '19:00 – 21:00'];
  var t = times[Math.floor(Math.random() * times.length)];
  return {
    date: dateStr,
    dayName: days[meetDate.getDay()],
    time: t,
    full: days[meetDate.getDay()] + ', ' + dateStr + ' lúc ' + t
  };
}

// ══════════════════════════════════════════════════════════════
// 🔧 SETUP SHEET GhepDoi_Data
// ══════════════════════════════════════════════════════════════

function setupGhepDoiSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('GhepDoi_Data');
  if (!sheet) sheet = ss.insertSheet('GhepDoi_Data');
  else sheet.clearContents();

  var H = [
    'Timestamp',          // A 1
    'Mã Cặp',             // B 2
    'SĐT Nam',            // C 3
    'Tên Nam',            // D 4
    'Năm/Mệnh Nam',       // E 5
    'Quận Nam',           // F 6
    'Gói Nam',            // G 7
    'SĐT Nữ',             // H 8
    'Tên Nữ',             // I 9
    'Năm/Mệnh Nữ',        // J 10
    'Quận Nữ',            // K 11
    'Gói Nữ',             // L 12
    'Điểm Hợp Duyên',     // M 13
    'Chi Tiết Điểm',      // N 14
    'Trạng Thái',         // O 15 — Chờ phản hồi / Nam đồng ý / Nữ đồng ý / Cả 2 đồng ý / Chờ TT / Cả 2 đã TT / Đã hẹn
    'Nam Xác Nhận',       // P 16 — Pending / OK / Từ chối
    'Nữ Xác Nhận',        // Q 17 — Pending / OK / Từ chối
    'Nam Đã TT 50%',      // R 18 — false / pending / true
    'Nữ Đã TT 50%',       // S 19 — false / pending / true
    'Tên Quán',           // T 20
    'Địa Chỉ Quán',       // U 21
    'Vibe Quán',          // V 22
    'Thời Gian Hẹn',      // W 23
    'Ghi Chú Admin',      // X 24
    'Timestamp Cập Nhật', // Y 25
  ];

  sheet.getRange(1, 1, 1, H.length).setValues([H])
       .setBackground('#E91E63').setFontColor('#fff').setFontWeight('bold');
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(14, 300);

  // ── Data Validation ──────────────────────────────────────────
  // Cột P (16): Nam Xác Nhận
  var valP = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Pending', '✅ Đồng ý', '❌ Từ chối'], true)
    .setAllowInvalid(false).build();
  sheet.getRange(2, 16, 999).setDataValidation(valP);

  // Cột Q (17): Nữ Xác Nhận
  var valQ = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Pending', '✅ Đồng ý', '❌ Từ chối'], true)
    .setAllowInvalid(false).build();
  sheet.getRange(2, 17, 999).setDataValidation(valQ);

  // Cột R (18): Nam Đã TT 50% — FALSE=chưa báo, pending=đã báo CK chờ admin, Nam Đã TT 50%=admin đã xác nhận
  var valR = SpreadsheetApp.newDataValidation()
    .requireValueInList(['FALSE', 'pending', 'Nam Đã TT 50%'], true)
    .setAllowInvalid(false).build();
  sheet.getRange(2, 18, 999).setDataValidation(valR);

  // Cột S (19): Nữ Đã TT 50%
  var valS = SpreadsheetApp.newDataValidation()
    .requireValueInList(['FALSE', 'pending', 'Nữ Đã TT 50%'], true)
    .setAllowInvalid(false).build();
  sheet.getRange(2, 19, 999).setDataValidation(valS);

  Logger.log('✅ setupGhepDoiSheet() hoàn tất — Data Validation đã được set cho P,Q,R,S.');
}

// ══════════════════════════════════════════════════════════════
// 💘 RUN GHEP DOI — Đọc KhachHang_data, ghép, ghi sheet, push status
// ══════════════════════════════════════════════════════════════

function runGhepDoi() {
  var ss  = SpreadsheetApp.getActiveSpreadsheet();
  var khSheet = getKhachHangSheet();  // từ GD1
  var data = khSheet.getDataRange().getValues();
  var H    = data[0];

  // ── Lấy index các cột cần dùng từ KHACHHANG_HEADERS ──────────
  function col(name) { return H.indexOf(name); }
  var iPhone  = col('phone'),      iName    = col('name'),
      iGender = col('gender'),     iDob     = col('dob'),
      iDistrict = col('district'), iCanChi  = col('canChi'),
      iMenh   = col('menh'),       iHopMenh = col('hopMenh'),
      iNumMatch = col('numMatch'), iStatus  = col('status'),
      iPkg    = col('package'),    iMatchSt = col('match_status'),
      iMatchW = col('matchedWith'),iMatchP  = col('matchPhone');

  // ── Số cột cố định trong KhachHang_data (KHACHHANG_HEADERS GD1) ──
  // Không dùng col() động vì header thực tế có thể khác tên → indexOf=-1 → ghi cột 0
  var COL_MATCH_STATUS  = 25; // Y  match_status
  var COL_MATCHED_WITH  = 26; // Z  matchedWith
  var COL_MATCH_PHONE   = 27; // AA matchPhone
  var COL_MATCH_SCORE   = 28; // AB matchScore
  var records = [];
  for (var r = 1; r < data.length; r++) {
    var row = data[r];
    if (!row[iPhone]) continue;
    records.push({
      rowIdx:    r + 1,  // 1-indexed cho getRange
      phone:     normPhone(String(row[iPhone])),
      name:      String(row[iName]     || ''),
      gender:    String(row[iGender]   || ''),
      dob:       String(row[iDob]      || ''),
      district:  String(row[iDistrict] || ''),
      canChi:    String(row[iCanChi]   || ''),
      menh:      String(row[iMenh]     || ''),
      hopMenh:   String(row[iHopMenh]  || ''),
      numMatch:  String(row[iNumMatch] || ''),
      status:    String(row[iStatus]   || ''),
      pkg:       String(row[iPkg]      || ''),
      matchSt:   Number(row[iMatchSt]) || 0,
      matchedWith: String(row[iMatchW] || ''),
      year:      extractYear(String(row[iDob] || '')),
      chi:       extractChi(String(row[iCanChi] || '')),
    });
  }

  // ── Lọc: Đã Thanh Toán (Admin) + match_status <= 2 (chưa match/chưa sàng lọc xong)
  // Điều kiện: status chứa "Admin" → đây là trạng thái admin đã xác nhận TT
  function isAdminPaid(u) {
    var s = u.status.toLowerCase();
    return s.includes('admin') || s === 'đa thanh toán (admin)' || s === 'đã thanh toán (admin)';
  }
  function isUnmatched(u) {
    // match_status phải < 4 (chưa match) VÀ matchedWith trống
    // Thiếu điều kiện matchSt < 4 → người đã match nhưng matchedWith trống (do lỗi ghi)
    // sẽ bị lọc vào pool → ghép lại → ghi đè package/coins của người kia
    return u.matchSt < 4 && !u.matchedWith.trim();
  }

  var males   = records.filter(function(u) { return u.gender.toLowerCase().includes('nam') && isAdminPaid(u) && isUnmatched(u); });
  var females = records.filter(function(u) { return u.gender.toLowerCase().includes('n') && !u.gender.toLowerCase().includes('nam') && isAdminPaid(u) && isUnmatched(u); });

  Logger.log('🔍 Đủ điều kiện: ' + males.length + ' Nam | ' + females.length + ' Nữ');
  if (!males.length || !females.length) {
    Logger.log('⚠️ Không đủ để ghép. Kiểm tra cột status = "Đã Thanh Toán (Admin)".');
    return 0;
  }

  // ── Bảng tra cứu ngũ hành ──────────────────────────────────────
  var TUONG_SINH = { 'Kim':'Thuỷ','Thuỷ':'Mộc','Mộc':'Hoả','Hoả':'Thổ','Thổ':'Kim' };
  var TUONG_KHAC = { 'Kim':'Mộc','Mộc':'Thổ','Thổ':'Thuỷ','Thuỷ':'Hoả','Hoả':'Kim' };
  var TAM_HOP = {
    'Tý':['Thân','Thìn'],'Sửu':['Tỵ','Dậu'],'Dần':['Ngọ','Tuất'],'Mão':['Mùi','Hợi'],
    'Thìn':['Tý','Thân'],'Tỵ':['Sửu','Dậu'],'Ngọ':['Dần','Tuất'],'Mùi':['Mão','Hợi'],
    'Thân':['Tý','Thìn'],'Dậu':['Sửu','Tỵ'],'Tuất':['Dần','Ngọ'],'Hợi':['Mão','Mùi'],
  };
  var LUC_HOP = {
    'Tý':'Sửu','Sửu':'Tý','Dần':'Hợi','Mão':'Tuất','Thìn':'Dậu','Tỵ':'Thân',
    'Ngọ':'Mùi','Mùi':'Ngọ','Thân':'Tỵ','Dậu':'Thìn','Tuất':'Mão','Hợi':'Dần',
  };
  var TU_XUNG = {
    'Tý':'Ngọ','Ngọ':'Tý','Sửu':'Mùi','Mùi':'Sửu','Dần':'Thân','Thân':'Dần',
    'Mão':'Dậu','Dậu':'Mão','Thìn':'Tuất','Tuất':'Thìn','Tỵ':'Hợi','Hợi':'Tỵ',
  };

  // ── Tính điểm từng cặp ────────────────────────────────────────
  var allPairs = [];

  for (var mi = 0; mi < males.length; mi++) {
    for (var fi = 0; fi < females.length; fi++) {
      var m = males[mi], f = females[fi];
      var score = 0, details = [];

      // 1. Ngũ Hành Tương Sinh (+30)
      if (TUONG_SINH[m.menh] === f.menh || TUONG_SINH[f.menh] === m.menh) {
        score += 30; details.push('Ngũ Hành tương sinh: +30');
      } else if (m.menh === f.menh) {
        score += 15; details.push('Ngũ Hành bình hoà: +15');
      } else {
        details.push('Ngũ Hành: +0');
      }

      // 2. Không Xung Khắc (+10)
      if (TUONG_KHAC[m.menh] !== f.menh && TUONG_KHAC[f.menh] !== m.menh) {
        score += 10; details.push('Không xung khắc: +10');
      } else {
        details.push('⚠️ Xung khắc: +0');
      }

      // 3. Tam Hợp Tuổi (+15)
      if (m.chi && f.chi && TAM_HOP[m.chi] && TAM_HOP[m.chi].indexOf(f.chi) >= 0) {
        score += 15; details.push('Tam Hợp tuổi: +15');
      }

      // 4. Lục Hợp Tuổi (+10)
      if (m.chi && f.chi && LUC_HOP[m.chi] === f.chi) {
        score += 10; details.push('Lục Hợp tuổi: +10');
      }

      // 5. Không Tứ Hành Xung (+5 / -10)
      if (m.chi && f.chi) {
        if (TU_XUNG[m.chi] === f.chi) {
          score -= 10; details.push('⚠️ Tứ Hành Xung: -10');
        } else {
          score += 5; details.push('Không Tứ Hành Xung: +5');
        }
      }

      // 6. Chênh Lệch Tuổi — bỏ qua > MAX_AGE_DIFF
      if (m.year && f.year) {
        var diff = Math.abs(m.year - f.year);
        if (diff > GD2_CONFIG.MAX_AGE_DIFF) continue;
        if (diff <= 2)      { score += 10; details.push('Tuổi chênh ' + diff + ': +10'); }
        else if (diff <= 4) { score += 7;  details.push('Tuổi chênh ' + diff + ': +7'); }
        else                { score += 3;  details.push('Tuổi chênh ' + diff + ': +3'); }
      }

      // 7. Khu Vực Gần (+5 hoặc +10)
      if (m.district && f.district) {
        if (m.district === f.district) {
          score += 10; details.push('Cùng quận: +10');
        } else if (ADJACENT[m.district] && ADJACENT[m.district].indexOf(f.district) >= 0) {
          score += 5; details.push('Quận liền kề: +5');
        }
      }

      // 8. Gói Premium cùng nhau (+5)
      if (m.pkg.toLowerCase().includes('premium') && f.pkg.toLowerCase().includes('premium')) {
        score += 5; details.push('Cùng Premium: +5');
      }

      if (score >= GD2_CONFIG.MIN_SCORE) {
        allPairs.push({ m: m, f: f, score: score, details: details.join(' | ') });
      }
    }
  }

  // Sort giảm dần
  allPairs.sort(function(a, b) { return b.score - a.score; });

  // Greedy matching — mỗi người chỉ được ghép 1 lần
  var usedM = {}, usedF = {}, final = [];
  for (var pi = 0; pi < allPairs.length; pi++) {
    var p = allPairs[pi];
    if (usedM[p.m.rowIdx] || usedF[p.f.rowIdx]) continue;
    final.push(p);
    usedM[p.m.rowIdx] = true;
    usedF[p.f.rowIdx] = true;
  }

  Logger.log('💘 Ghép thành công ' + final.length + ' cặp đôi!');
  if (!final.length) return 0;

  // ── Lấy hoặc tạo GhepDoi_Data ─────────────────────────────────
  var gdSheet = ss.getSheetByName('GhepDoi_Data');
  if (!gdSheet) { setupGhepDoiSheet(); gdSheet = ss.getSheetByName('GhepDoi_Data'); }

  var rows = [];
  var nowStr = new Date().toLocaleString('vi-VN');

  for (var gi = 0; gi < final.length; gi++) {
    var pair   = final[gi];
    var matchCode = 'GD_' + String(Date.now() + gi).slice(-7);
    var cafe   = suggestCafe(pair.f.district, pair.m.district);
    var meet   = getSuggestedMeetingTime();

    rows.push([
      nowStr,                                        // A Timestamp
      matchCode,                                     // B Mã Cặp
      pair.m.phone,                                  // C SĐT Nam
      pair.m.name,                                   // D Tên Nam
      pair.m.year + ' | Mệnh ' + pair.m.menh,       // E Năm/Mệnh Nam
      pair.m.district,                               // F Quận Nam
      pair.m.pkg,                                    // G Gói Nam
      pair.f.phone,                                  // H SĐT Nữ
      pair.f.name,                                   // I Tên Nữ
      pair.f.year + ' | Mệnh ' + pair.f.menh,       // J Năm/Mệnh Nữ
      pair.f.district,                               // K Quận Nữ
      pair.f.pkg,                                    // L Gói Nữ
      pair.score + '/100',                           // M Điểm
      pair.details,                                  // N Chi tiết
      'Chờ phản hồi',                                // O Trạng Thái
      'Pending',                                     // P Nam Xác Nhận
      'Pending',                                     // Q Nữ Xác Nhận
      'FALSE',                                       // R Nam Đã TT 50% — FALSE=chưa, pending=đã báo, Nam Đã TT 50%=admin xác nhận
      'FALSE',                                       // S Nữ Đã TT 50%
      cafe.name,                                     // T Tên Quán
      cafe.address,                                  // U Địa Chỉ
      cafe.vibe,                                     // V Vibe
      meet.full,                                     // W Thời Gian Hẹn
      '',                                            // X Ghi Chú Admin
      nowStr,                                        // Y Timestamp Cập Nhật
    ]);

    // ── Cập nhật KhachHang_data: chỉ ghi đúng 3 cột match, KHÔNG đụng package/coins ──
    // Dùng số cột CỐ ĐỊNH từ KHACHHANG_HEADERS để tránh indexOf=-1 → ghi cột 0
    khSheet.getRange(pair.m.rowIdx, COL_MATCHED_WITH).setValue(pair.f.name);
    khSheet.getRange(pair.m.rowIdx, COL_MATCH_PHONE).setValue(pair.f.phone);
    khSheet.getRange(pair.m.rowIdx, COL_MATCH_SCORE).setValue(pair.score + '/100');
    khSheet.getRange(pair.m.rowIdx, COL_MATCH_STATUS).setValue(4);

    khSheet.getRange(pair.f.rowIdx, COL_MATCHED_WITH).setValue(pair.m.name);
    khSheet.getRange(pair.f.rowIdx, COL_MATCH_PHONE).setValue(pair.m.phone);
    khSheet.getRange(pair.f.rowIdx, COL_MATCH_SCORE).setValue(pair.score + '/100');
    khSheet.getRange(pair.f.rowIdx, COL_MATCH_STATUS).setValue(4);

    // ── Push Notification vào Notification_log (App đọc qua getNotifications) ──
    var matchMsg = '💕 Tìm thấy người hợp mệnh! Điểm tương hợp ' + pair.score + '/100. Vào app để xem và xác nhận.';
    pushNotification(pair.m.phone, '💕 Tìm thấy người hợp mệnh!', matchMsg, 'match');
    pushNotification(pair.f.phone, '💕 Tìm thấy người hợp mệnh!', matchMsg, 'match');

    Logger.log('  ❤️ ' + matchCode + ': ' + pair.m.name + ' (' + pair.m.menh + ') + ' + pair.f.name + ' (' + pair.f.menh + ') = ' + pair.score + '/100');
    Logger.log('     📍 ' + cafe.name + ' | ⏰ ' + meet.full);
  }

  // Ghi GhepDoi_Data
  var startRow = gdSheet.getLastRow() + 1;
  gdSheet.getRange(startRow, 1, rows.length, rows[0].length).setValues(rows).setBackground('#FCE4EC');
  SpreadsheetApp.flush();

  Logger.log('✅ ' + final.length + ' cặp đã ghi vào GhepDoi_Data. match_status=4 đã set.');
  Logger.log('📌 App sẽ hiển thị thông báo match cho khách khi sync notifications.');
  return final.length;
}

// ══════════════════════════════════════════════════════════════
// ✅ XỬ LÝ XÁC NHẬN MATCH TỪ APP (action = "matchConfirm")
// ── Gọi từ doGet() trong GD1, truyền vào đây ──────────────────
// ══════════════════════════════════════════════════════════════

/**
 * Thêm vào doGet() GD1, trong khối else-if action:
 *
 * else if (action === 'matchConfirm') {
 *   var phone     = normPhone(e.parameter.phone || '');
 *   var matchCode = e.parameter.matchCode || '';
 *   var decision  = e.parameter.decision || ''; // 'ok' | 'no'
 *   result = handleMatchConfirm(phone, matchCode, decision);
 * }
 */

function handleMatchConfirm(phone, matchCode, decision) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('GhepDoi_Data');
  if (!sheet) return { status: 'error', message: 'Sheet GhepDoi_Data chưa tồn tại' };

  var data = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (String(row[1]) !== matchCode) continue;

    var phoneNam = normPhone(String(row[2]));
    var phoneNu  = normPhone(String(row[7]));
    var isNam    = (phone === phoneNam);
    var isNu     = (phone === phoneNu);
    if (!isNam && !isNu) return { status: 'error', message: 'Không tìm thấy số điện thoại trong cặp này' };

    var sheetRow = i + 1;
    var decisionLabel = decision === 'ok' ? '✅ Đồng ý' : '❌ Từ chối';

    // Cập nhật cột P (Nam) hoặc Q (Nữ)
    if (isNam) sheet.getRange(sheetRow, 16).setValue(decisionLabel); // P
    else       sheet.getRange(sheetRow, 17).setValue(decisionLabel); // Q

    // Đọc lại để kiểm tra trạng thái cả 2
    var updated = sheet.getRange(sheetRow, 1, 1, 25).getValues()[0];
    var namOK   = String(updated[15]).includes('Đồng ý'); // P
    var nuOK    = String(updated[16]).includes('Đồng ý'); // Q
    var namNo   = String(updated[15]).includes('Từ chối');
    var nuNo    = String(updated[16]).includes('Từ chối');

    var tenNam = String(updated[3]);
    var tenNu  = String(updated[8]);

    if (decision === 'no') {
      // Một bên từ chối → update trạng thái, thông báo cả 2
      sheet.getRange(sheetRow, 15).setValue('❌ Có bên từ chối');
      sheet.getRange(sheetRow, 25).setValue(new Date().toLocaleString('vi-VN'));

      // Reset match_status về 2 (đã TT admin, chưa match) trong KhachHang_data
      _resetMatchStatus(phone);
      // Thông báo bên kia
      var otherPhone = isNam ? phoneNu : phoneNam;
      var otherName  = isNam ? tenNu  : tenNam;
      pushNotification(otherPhone,
        '🌱 Chưa phù hợp lần này',
        'Đối phương chưa sẵn sàng lần này. Nối Duyên sẽ sớm tìm ứng viên mới phù hợp hơn cho bạn!',
        'match'
      );
      SpreadsheetApp.flush();
      return { status: 'ok', result: 'one_rejected' };
    }

    if (namOK && nuOK) {
      // Cả 2 đồng ý → chuyển sang bước thanh toán 50% còn lại
      sheet.getRange(sheetRow, 15).setValue('🎉 Cả 2 đồng ý — Chờ thanh toán');
      sheet.getRange(sheetRow, 25).setValue(new Date().toLocaleString('vi-VN'));

      // Tính phí còn lại
      var feeNam = calcRemainingFee(String(updated[6])); // Gói Nam
      var feeNu  = calcRemainingFee(String(updated[11])); // Gói Nữ

      // Push thông báo yêu cầu thanh toán 50% còn lại
      pushNotification(phoneNam,
        '🎉 Đối phương cũng đồng ý gặp mặt!',
        'Tuyệt vời! Để xác nhận buổi hẹn, bạn cần thanh toán ' + feeNam.toLocaleString('vi-VN') + 'đ (50% gói còn lại). Vào app > Hành Trình Duyên để xem thông tin thanh toán.',
        'match'
      );
      pushNotification(phoneNu,
        '🎉 Đối phương cũng đồng ý gặp mặt!',
        'Tuyệt vời! Để xác nhận buổi hẹn, bạn cần thanh toán ' + feeNu.toLocaleString('vi-VN') + 'đ (50% gói còn lại). Vào app > Hành Trình Duyên để xem thông tin thanh toán.',
        'match'
      );

      SpreadsheetApp.flush();
      return { status: 'ok', result: 'both_agreed', matchCode: matchCode, feeNam: feeNam, feeNu: feeNu };
    }

    // Chỉ 1 bên đồng ý — chờ bên kia
    var waitingLabel = isNam ? tenNam + ' đã đồng ý — chờ ' + tenNu : tenNu + ' đã đồng ý — chờ ' + tenNam;
    sheet.getRange(sheetRow, 15).setValue('⏳ ' + waitingLabel);
    sheet.getRange(sheetRow, 25).setValue(new Date().toLocaleString('vi-VN'));
    SpreadsheetApp.flush();
    return { status: 'ok', result: 'waiting_other_side' };
  }

  return { status: 'error', message: 'Không tìm thấy matchCode: ' + matchCode };
}

// ══════════════════════════════════════════════════════════════
// 💳 XỬ LÝ KHI USER BẤM "Tôi đã chuyển khoản" (action = "matchPayRequest")
// ══════════════════════════════════════════════════════════════

/**
 * Thêm vào doGet() GD1:
 *
 * else if (action === 'matchPayRequest') {
 *   var phone     = normPhone(e.parameter.phone || '');
 *   var matchCode = e.parameter.matchCode || '';
 *   result = handleMatchPayRequest(phone, matchCode);
 * }
 */

function handleMatchPayRequest(phone, matchCode) {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('GhepDoi_Data');
  if (!sheet) return { status: 'error', message: 'Chưa có GhepDoi_Data' };

  var data = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][1]) !== matchCode) continue;
    var sheetRow = i + 1;
    var isNam = (normPhone(String(data[i][2])) === phone);
    var isNu  = (normPhone(String(data[i][7])) === phone);
    if (!isNam && !isNu) return { status: 'error', message: 'SĐT không khớp' };

    // Cột R (index 17) = Nam Đã TT, Cột S (index 18) = Nữ Đã TT
    var colPay = isNam ? 18 : 19; // 1-indexed: R=18, S=19
    sheet.getRange(sheetRow, colPay).setValue('pending'); // chờ admin xác nhận
    sheet.getRange(sheetRow, 15).setValue('⏳ Chờ admin xác nhận thanh toán');
    sheet.getRange(sheetRow, 25).setValue(new Date().toLocaleString('vi-VN'));

    // Ghi vào TopupRequest_log để admin thấy
    var tenPerson = isNam ? String(data[i][3]) : String(data[i][8]);
    var feePkg    = isNam ? String(data[i][6]) : String(data[i][11]);
    var fee       = calcRemainingFee(feePkg);

    var trSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('TopupRequest_log');
    if (trSheet) {
      trSheet.appendRow([
        new Date().toLocaleString('vi-VN'),
        phone,
        tenPerson,
        fee,
        0,          // bonus
        'Phí 50% còn lại - ' + matchCode,
        'Chờ duyệt',
        matchCode,
      ]);
    }

    SpreadsheetApp.flush();
    pushNotification(phone, '⏳ Đã ghi nhận chuyển khoản', 'Admin sẽ xác nhận trong vòng 24h. Vui lòng chờ để buổi hẹn được xác nhận.', 'match');
    return { status: 'ok', message: 'Đã ghi nhận. Admin xác nhận trong 24h.' };
  }
  return { status: 'error', message: 'Không tìm thấy matchCode: ' + matchCode };
}

// ══════════════════════════════════════════════════════════════
// ✅ ADMIN XÁC NHẬN THANH TOÁN 50% (gọi từ onEdit hoặc thủ công)
// ══════════════════════════════════════════════════════════════

/**
 * Thêm vào hàm onEdit() GD1:
 *
 * // GhepDoi_Data: admin đổi cột R/S → "true" → check cả 2 đã TT chưa
 * if (name === 'GhepDoi_Data' && (col === 18 || col === 19) && val === 'true') {
 *   handleBothPaid(sheet, row);
 * }
 */

function handleBothPaid(gdSheet, rowNum) {
  var row = gdSheet.getRange(rowNum, 1, 1, 25).getValues()[0];
  var namPaid = String(row[17]); // R (index 17)
  var nuPaid  = String(row[18]); // S (index 18)

  var matchCode = String(row[1]);
  var phoneNam  = normPhone(String(row[2]));
  var tenNam    = String(row[3]);
  var phoneNu   = normPhone(String(row[7]));
  var tenNu     = String(row[8]);
  var cafe      = { name: String(row[19]), address: String(row[20]), vibe: String(row[21]) }; // T, U, V
  var meetTime  = String(row[22]); // W

  if (namPaid === 'true' && nuPaid === 'true') {
    // Cả 2 đã thanh toán → set match_status = 5 (đã chốt hẹn)
    updateUser(phoneNam, { match_status: 5, matchedWith: tenNu, matchPhone: phoneNu });
    updateUser(phoneNu,  { match_status: 5, matchedWith: tenNam, matchPhone: phoneNam });

    gdSheet.getRange(rowNum, 15).setValue('🎊 Cả 2 đã TT — Hẹn đã xác nhận');
    gdSheet.getRange(rowNum, 25).setValue(new Date().toLocaleString('vi-VN'));

    // Push thông tin buổi hẹn đầy đủ
    var msgNam = '🎊 Buổi hẹn đã được xác nhận!\n\n'
      + '☕ ' + cafe.name + '\n'
      + '📍 ' + cafe.address + '\n'
      + '(' + cafe.vibe + ')\n\n'
      + '⏰ Thời gian: ' + meetTime + '\n\n'
      + '💌 Đối phương: ' + tenNu + '\n\n'
      + '✅ Nối Duyên đã setup không gian lãng mạn sẵn. Bạn chỉ cần có mặt và là chính mình! 🌹';
    var msgNu = '🎊 Buổi hẹn đã được xác nhận!\n\n'
      + '☕ ' + cafe.name + '\n'
      + '📍 ' + cafe.address + '\n'
      + '(' + cafe.vibe + ')\n\n'
      + '⏰ Thời gian: ' + meetTime + '\n\n'
      + '💌 Đối phương: ' + tenNam + '\n\n'
      + '✨ Nối Duyên sẽ setup không gian lãng mạn sẵn. Cứ là chính mình nhé! 🌸';

    pushNotification(phoneNam, '🎊 Buổi hẹn đã được xác nhận!', msgNam, 'match');
    pushNotification(phoneNu,  '🎊 Buổi hẹn đã được xác nhận!', msgNu,  'match');

    SpreadsheetApp.flush();
    Logger.log('🎊 [' + matchCode + '] Cả 2 đã TT. match_status=5 đã set. Thông báo đã gửi.');
  } else if (namPaid === 'true' || nuPaid === 'true') {
    // Chỉ 1 bên — thông báo chờ bên kia
    var paidPhone = namPaid === 'true' ? phoneNam : phoneNu;
    var waitPhone = namPaid === 'true' ? phoneNu  : phoneNam;
    gdSheet.getRange(rowNum, 15).setValue('⏳ 1 bên đã TT — chờ bên còn lại');
    pushNotification(paidPhone, '✅ Đã xác nhận thanh toán', 'Chờ đối phương hoàn tất thanh toán để xác nhận buổi hẹn.', 'match');
    SpreadsheetApp.flush();
    Logger.log('[' + matchCode + '] 1 bên đã TT, chờ bên còn lại.');
  }
}

// ══════════════════════════════════════════════════════════════
// 📊 doGet() — EXPOSE MATCH INFO CHO APP
// ══════════════════════════════════════════════════════════════

/**
 * Thêm vào doGet() GD1, khối else-if action:
 *
 * else if (action === 'getMatchInfo') {
 *   var phone = normPhone(e.parameter.phone || '');
 *   result = getMatchInfo(phone);
 * }
 */

function getMatchInfo(phone) {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('GhepDoi_Data');
  if (!sheet) return { status: 'not_found' };

  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var isNam = normPhone(String(row[2])) === phone;
    var isNu  = normPhone(String(row[7])) === phone;
    if (!isNam && !isNu) continue;

    var cafe = { name: String(row[19]), address: String(row[20]), vibe: String(row[21]) };
    var namPaid = String(row[17]);
    var nuPaid  = String(row[18]);
    var myPaid  = isNam ? namPaid : nuPaid;

    var feeMyPkg    = isNam ? String(row[6]) : String(row[11]);
    var remainingFee = calcRemainingFee(feeMyPkg);

    return {
      status: 'found',
      matchCode:     String(row[1]),
      score:         String(row[12]),
      trinhTrang:    String(row[14]),
      myConfirm:     isNam ? String(row[15]) : String(row[16]),  // P / Q
      theirConfirm:  isNam ? String(row[16]) : String(row[15]),
      myPaid:        myPaid,
      bothPaid:      namPaid === 'true' && nuPaid === 'true',
      remainingFee:  remainingFee,
      partner: {
        name:     isNam ? String(row[8]) : String(row[3]),
        year:     isNam ? String(row[9]).split('|')[0].trim() : String(row[4]).split('|')[0].trim(),
        menh:     isNam ? String(row[9]).split('|')[1] || '' : String(row[4]).split('|')[1] || '',
        district: isNam ? String(row[10]) : String(row[5]),
      },
      cafe: cafe,
      meetTime: String(row[22]),
    };
  }
  return { status: 'not_found' };
}

// ══════════════════════════════════════════════════════════════
// ⚙️ HELPER FUNCTIONS
// ══════════════════════════════════════════════════════════════

function calcRemainingFee(pkg) {
  var pkgLower = (pkg || '').toLowerCase();
  if (pkgLower.includes('premium')) return GD2_CONFIG.REMAINING_FEE['Nối Duyên Premium'];
  if (pkgLower.includes('combo'))   return GD2_CONFIG.REMAINING_FEE['Nối Duyên Combo'];
  if (pkgLower.includes('khám phá') || pkgLower.includes('kham pha')) return GD2_CONFIG.REMAINING_FEE['Nối Duyên Khám Phá'];
  return GD2_CONFIG.REMAINING_FEE['DEFAULT'];
}

function randItem(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function extractYear(dob) {
  var m = dob.match(/(\d{4})/);
  return m ? parseInt(m[1]) : 0;
}

function extractChi(canChi) {
  var list = ['Tý','Sửu','Dần','Mão','Thìn','Tỵ','Ngọ','Mùi','Thân','Dậu','Tuất','Hợi'];
  for (var i = 0; i < list.length; i++) if (canChi.includes(list[i])) return list[i];
  return '';
}

function _resetMatchStatus(phone) {
  // Reset về match_status=2 (đã TT admin) và xóa matchedWith, matchPhone
  updateUser(phone, { match_status: 2, matchedWith: '', matchPhone: '', matchScore: '' });
}

// ══════════════════════════════════════════════════════════════
// ⏱️ JOB TỰ ĐỘNG — Đặt trigger hàng ngày 9h
// ══════════════════════════════════════════════════════════════

function dailyGhepDoiJob() {
  Logger.log('🔄 [AUTO] Bắt đầu ghép đôi hàng ngày...');
  var count = runGhepDoi();
  Logger.log('✅ [AUTO] Ghép xong: ' + count + ' cặp.');
}

// ══════════════════════════════════════════════════════════════
// 📊 BÁO CÁO NHANH
// ══════════════════════════════════════════════════════════════

function ghepDoiReport() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('GhepDoi_Data');
  if (!sheet) { Logger.log('❌ Chưa có GhepDoi_Data.'); return; }

  var data = sheet.getDataRange().getValues();
  var stats = { total: 0, bothAgreed: 0, bothPaid: 0, pending: 0, rejected: 0, matched: 0 };

  for (var i = 1; i < data.length; i++) {
    if (!data[i][1]) continue;
    stats.total++;
    var status = String(data[i][14]); // O
    var namPaid = String(data[i][17]), nuPaid = String(data[i][18]); // R, S
    if (status.includes('hẹn') || status.includes('Hẹn')) stats.matched++;
    else if (namPaid === 'true' && nuPaid === 'true') stats.bothPaid++;
    else if (status.includes('Cả 2 đồng ý')) stats.bothAgreed++;
    else if (status.includes('Từ chối')) stats.rejected++;
    else stats.pending++;
  }

  Logger.log('══════════════════════════════════');
  Logger.log('   📊 BÁO CÁO GHÉP ĐÔI NỐI DUYÊN');
  Logger.log('══════════════════════════════════');
  Logger.log('Tổng cặp:          ' + stats.total);
  Logger.log('✅ Cả 2 đồng ý:   ' + stats.bothAgreed);
  Logger.log('💳 Cả 2 đã TT:    ' + stats.bothPaid);
  Logger.log('📅 Đã hẹn:        ' + stats.matched);
  Logger.log('❌ Có bên từ chối: ' + stats.rejected);
  Logger.log('⏳ Chờ phản hồi:  ' + stats.pending);
  Logger.log('══════════════════════════════════');
}