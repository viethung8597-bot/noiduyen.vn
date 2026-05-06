/**
 * ============================================
 * GENERATE MOCK DATA — 100 KHÁCH HÀNG GIẢ LẬP
 * ============================================
 * 
 * CÁCH DÙNG:
 * 1. Copy toàn bộ code này
 * 2. Mở Google Apps Script (từ Google Sheet)
 * 3. Dán vào một file mới (VD: MockData.gs)
 * 4. Chạy hàm generateMockCustomers()
 * 5. Sau khi chạy xong, XÓA file MockData.gs đi (không cần giữ lại)
 */

function generateMockCustomers() {
  const ss = SpreadsheetApp.openById('1uBQU-0ThDjebzHRWkU_EowLcAoj4j7fk0B-Wcki7vmo');
  let sheet = ss.getSheetByName('NốiDuyên_Data');
  if (!sheet) {
    // Tự động tạo sheet + headers nếu chưa có
    sheet = ss.insertSheet('NốiDuyên_Data');
    const headers = [
      'Timestamp','Nguồn','Họ Tên','Giới Tính','Ngày Sinh','Giờ Sinh',
      'SĐT (Zalo)','Email','Ghi Chú / Mong Muốn','Can Chi','Mệnh',
      'Cung Hoàng Đạo','Số Chủ Đạo','Kiểu Người','Hợp Mệnh','Hợp Số',
      'Điểm Duyên','Tóm Tắt Tử Vi','Trạng Thái','Gói Đăng Ký',
      'Đã Ghép Đôi Với','Ghi Chú Admin'
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setBackground('#C2185B').setFontColor('#FFFFFF').setFontWeight('bold');
    sheet.setFrozenRows(1);
    Logger.log('✅ Đã tạo sheet NốiDuyên_Data với headers.');
  }

  // === TÊN VIỆT NAM THỰC TẾ ===
  const hoNam = ['Nguyễn Văn', 'Trần Đức', 'Lê Hoàng', 'Phạm Minh', 'Hoàng Đình', 'Vũ Quốc', 'Đặng Xuân', 'Bùi Thanh', 'Đỗ Trọng', 'Ngô Quang', 'Phan Hữu', 'Dương Thành', 'Lý Quốc', 'Trịnh Đình', 'Hồ Sỹ', 'Mai Xuân', 'Tạ Quang', 'Cao Minh', 'Đinh Tiến', 'Lương Thế'];
  const tenNam = ['Anh', 'Bảo', 'Cường', 'Dũng', 'Đạt', 'Hải', 'Hiếu', 'Hoàng', 'Hùng', 'Huy', 'Khang', 'Khôi', 'Kiên', 'Long', 'Minh', 'Nam', 'Nghĩa', 'Phát', 'Phong', 'Phúc', 'Quân', 'Quang', 'Sơn', 'Thành', 'Thiện', 'Trung', 'Tú', 'Tuấn', 'Vinh', 'Vũ'];
  
  const hoNu = ['Nguyễn Thị', 'Trần Thị', 'Lê Thị', 'Phạm Thị', 'Hoàng Thị', 'Vũ Thị', 'Đặng Thị', 'Bùi Thị', 'Đỗ Thị', 'Ngô Thị', 'Phan Thị', 'Dương Thị', 'Lý Thị', 'Trịnh Thị', 'Hồ Thị', 'Mai Thị', 'Tạ Thị', 'Cao Thị', 'Đinh Thị', 'Lương Thị'];
  const tenNu = ['An', 'Anh', 'Châu', 'Chi', 'Diệp', 'Dung', 'Giang', 'Hà', 'Hạnh', 'Hiền', 'Hoa', 'Hương', 'Huyền', 'Khánh', 'Lan', 'Linh', 'Mai', 'My', 'Nga', 'Ngân', 'Ngọc', 'Nhung', 'Phương', 'Quỳnh', 'Thanh', 'Thảo', 'Thu', 'Trang', 'Uyên', 'Yến'];

  // === QUẬN / HUYỆN TPHCM ===
  const quanHuyen = [
    'Quận 1', 'Quận 3', 'Quận 4', 'Quận 5', 'Quận 6', 'Quận 7', 'Quận 8',
    'Quận 10', 'Quận 11', 'Quận 12', 'Quận Bình Thạnh', 'Quận Phú Nhuận',
    'Quận Gò Vấp', 'Quận Tân Bình', 'Quận Tân Phú', 'Quận Bình Tân',
    'TP Thủ Đức', 'Huyện Bình Chánh', 'Huyện Hóc Môn', 'Huyện Nhà Bè', 'Huyện Củ Chi'
  ];

  // === GIỜ SINH ===
  const gioSinh = ['ty', 'suu', 'dan', 'mao', 'thin', 'ti', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi'];
  const gioSinhLabel = {
    'ty': 'Giờ Tý (23h-1h)', 'suu': 'Giờ Sửu (1h-3h)', 'dan': 'Giờ Dần (3h-5h)',
    'mao': 'Giờ Mão (5h-7h)', 'thin': 'Giờ Thìn (7h-9h)', 'ti': 'Giờ Tỵ (9h-11h)',
    'ngo': 'Giờ Ngọ (11h-13h)', 'mui': 'Giờ Mùi (13h-15h)', 'than': 'Giờ Thân (15h-17h)',
    'dau': 'Giờ Dậu (17h-19h)', 'tuat': 'Giờ Tuất (19h-21h)', 'hoi': 'Giờ Hợi (21h-23h)'
  };

  // === TỬ VI ENGINE ===
  const thienCan = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const diaChi = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const nguHanhNames = ['Kim', 'Thuỷ', 'Hoả', 'Thổ', 'Mộc'];
  
  // === TÍNH CÁCH THEO MỆNH ===
  const tinhCachMenh = {
    'Kim': { core: 'Sắc sảo, quyết đoán, trọng nghĩa khí', hopMenh: 'Thuỷ, Thổ', kieu: 'Mạnh mẽ, lý trí' },
    'Mộc': { core: 'Vị tha, sáng tạo, bao dung', hopMenh: 'Thuỷ, Hoả', kieu: 'Nhạy cảm, lãng mạn' },
    'Thuỷ': { core: 'Linh hoạt, nhạy bén, sâu sắc', hopMenh: 'Kim, Mộc', kieu: 'Thông minh, tinh tế' },
    'Hoả': { core: 'Nhiệt huyết, lôi cuốn, tình cảm', hopMenh: 'Mộc, Thổ', kieu: 'Nồng nhiệt, đam mê' },
    'Thổ': { core: 'Chân thành, đáng tin, chung thủy', hopMenh: 'Hoả, Kim', kieu: 'Vững vàng, ổn định' }
  };

  // === TÍNH CÁCH THEO ĐỊA CHI (CON GIÁP) ===
  const tinhCachChi = {
    'Tý': 'Nhanh nhẹn, khéo léo', 'Sửu': 'Kiên nhẫn, cần cù',
    'Dần': 'Dũng cảm, tự tin', 'Mão': 'Dịu dàng, tinh tế',
    'Thìn': 'Tham vọng, quyền lực', 'Tỵ': 'Thông minh, bí ẩn',
    'Ngọ': 'Năng động, tự do', 'Mùi': 'Hiền lành, nghệ sĩ',
    'Thân': 'Hài hước, linh hoạt', 'Dậu': 'Tỉ mỉ, chỉn chu',
    'Tuất': 'Trung thành, bảo vệ', 'Hợi': 'Hào phóng, thật thà'
  };

  // === TUỔI HỢP THEO ĐỊA CHI (TAM HỢP + LỤC HỢP) ===
  const tamHop = {
    'Tý': ['Thân', 'Thìn'], 'Sửu': ['Tỵ', 'Dậu'],
    'Dần': ['Ngọ', 'Tuất'], 'Mão': ['Mùi', 'Hợi'],
    'Thìn': ['Tý', 'Thân'], 'Tỵ': ['Sửu', 'Dậu'],
    'Ngọ': ['Dần', 'Tuất'], 'Mùi': ['Mão', 'Hợi'],
    'Thân': ['Tý', 'Thìn'], 'Dậu': ['Sửu', 'Tỵ'],
    'Tuất': ['Dần', 'Ngọ'], 'Hợi': ['Mão', 'Mùi']
  };
  const lucHop = {
    'Tý': 'Sửu', 'Sửu': 'Tý', 'Dần': 'Hợi', 'Mão': 'Tuất',
    'Thìn': 'Dậu', 'Tỵ': 'Thân', 'Ngọ': 'Mùi', 'Mùi': 'Ngọ',
    'Thân': 'Tỵ', 'Dậu': 'Thìn', 'Tuất': 'Mão', 'Hợi': 'Dần'
  };

  // === CUNG HOÀNG ĐẠO ===
  function getCungHoangDao(month, day) {
    const zodiacSigns = [
      { name: 'Ma Kết', start: [1, 1], end: [1, 19] },
      { name: 'Bảo Bình', start: [1, 20], end: [2, 18] },
      { name: 'Song Ngư', start: [2, 19], end: [3, 20] },
      { name: 'Bạch Dương', start: [3, 21], end: [4, 19] },
      { name: 'Kim Ngưu', start: [4, 20], end: [5, 20] },
      { name: 'Song Tử', start: [5, 21], end: [6, 20] },
      { name: 'Cự Giải', start: [6, 21], end: [7, 22] },
      { name: 'Sư Tử', start: [7, 23], end: [8, 22] },
      { name: 'Xử Nữ', start: [8, 23], end: [9, 22] },
      { name: 'Thiên Bình', start: [9, 23], end: [10, 22] },
      { name: 'Bọ Cạp', start: [10, 23], end: [11, 21] },
      { name: 'Nhân Mã', start: [11, 22], end: [12, 21] },
      { name: 'Ma Kết', start: [12, 22], end: [12, 31] }
    ];
    const monthDay = month * 100 + day;
    for (const sign of zodiacSigns) {
      const startMD = sign.start[0] * 100 + sign.start[1];
      const endMD = sign.end[0] * 100 + sign.end[1];
      if (monthDay >= startMD && monthDay <= endMD) return sign.name;
    }
    return 'Ma Kết';
  }

  // === SỐ CHỦ ĐẠO ===
  function lifePathNumber(year, month, day) {
    let digits = String(year) + String(month) + String(day);
    let sum = 0;
    for (let c of digits) sum += parseInt(c);
    while (sum > 9 && sum !== 11 && sum !== 22) {
      let s2 = 0;
      for (let c of String(sum)) s2 += parseInt(c);
      sum = s2;
    }
    return sum;
  }

  const numTypes = {
    1: 'Người lãnh đạo', 2: 'Người hợp tác', 3: 'Người sáng tạo',
    4: 'Người thực tế', 5: 'Người tự do', 6: 'Người yêu thương',
    7: 'Người tư duy', 8: 'Người tham vọng', 9: 'Người nhân ái',
    11: 'Người trực giác', 22: 'Người kiến tạo'
  };

  // === GÓI ĐĂNG KÝ ===
  const packages = ['Nối Duyên Combo', 'Nối Duyên Premium'];
  
  // === HELPER ===
  function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

  // === SINH 100 KHÁCH HÀNG ===
  const rows = [];
  const usedNames = new Set();

  for (let i = 0; i < 100; i++) {
    const isMale = i < 50;
    const gender = isMale ? 'Nam' : 'Nữ';

    // Tạo tên không trùng
    let fullName;
    do {
      if (isMale) {
        fullName = rand(hoNam) + ' ' + rand(tenNam);
      } else {
        fullName = rand(hoNu) + ' ' + rand(tenNu);
      }
    } while (usedNames.has(fullName));
    usedNames.add(fullName);

    // Ngày sinh random từ 1990-2004
    const year = randInt(1990, 2004);
    const month = randInt(1, 12);
    const maxDay = new Date(year, month, 0).getDate();
    const day = randInt(1, maxDay);
    const birthday = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    // Giờ sinh
    const gio = rand(gioSinh);

    // SĐT giả
    const phone = `09${randInt(10000000, 99999999)}`;

    // Quận
    const quan = rand(quanHuyen);

    // Tử vi tính toán
    const canIndex = (year - 4) % 10;
    const chiIndex = (year - 4) % 12;
    const canChi = `${thienCan[canIndex]} ${diaChi[chiIndex]}`;
    const chi = diaChi[chiIndex];

    const napAmIndex = Math.floor(((year - 4) % 60) / 2) % 5;
    const menh = nguHanhNames[napAmIndex];

    const cungHoangDao = getCungHoangDao(month, day);
    const lpn = lifePathNumber(year, month, day);
    const numType = numTypes[lpn] || 'Người đặc biệt';

    const hopMenh = tinhCachMenh[menh].hopMenh;
    const hopSo = '';
    const duyenScore = randInt(82, 99);

    // Tính cách tổng hợp = Mệnh + Con giáp
    const kieuNguoi = tinhCachMenh[menh].kieu + ', ' + tinhCachChi[chi];

    // Tuổi hợp (Tam Hợp + Lục Hợp)
    const tuoiHopArr = [...tamHop[chi], lucHop[chi]];
    const tuoiHop = tuoiHopArr.join(', ');

    // Tóm tắt
    const summary = `${canChi} | Mệnh ${menh} | ${tinhCachMenh[menh].core} | Hợp tuổi: ${tuoiHop}`;

    const goi = rand(packages);

    // Ghi chú mong muốn 
    const mongMuon = [
      `Muốn tìm người ${isMale ? 'nữ' : 'nam'} dịu dàng, biết lắng nghe. Khu vực ${quan}`,
      `Tìm người chân thành, hướng đến hôn nhân. Sống tại ${quan}`,
      `Mong tìm nửa kia hợp tử vi, cùng phát triển. Đang ở ${quan}`,
      `Tìm bạn đời ổn định, yêu gia đình. Làm việc ở ${quan}`,
      `Muốn được ghép với người hợp mệnh. Sinh sống tại ${quan}`
    ];

    const row = [
      new Date(2026, randInt(0, 3), randInt(1, 28), randInt(8, 22), randInt(0, 59)).toLocaleString('vi-VN'), // Timestamp
      'register-form',        // Nguồn
      fullName,               // Họ Tên
      gender,                 // Giới Tính
      birthday,               // Ngày Sinh
      gioSinhLabel[gio],      // Giờ Sinh
      "'" + phone,            // SĐT
      `${fullName.replace(/\s+/g, '').toLowerCase()}@gmail.com`, // Email
      rand(mongMuon),         // Ghi Chú / Mong Muốn
      canChi,                 // Can Chi
      menh,                   // Mệnh
      cungHoangDao,           // Cung Hoàng Đạo
      lpn,                    // Số Chủ Đạo
      kieuNguoi,              // Kiểu Người
      hopMenh,                // Hợp Mệnh
      tuoiHop,                // Hợp Số (dùng làm Tuổi Hợp)
      duyenScore,             // Điểm Duyên
      summary,                // Tóm Tắt Tử Vi
      'Đã thanh toán',        // Trạng Thái
      goi,                    // Gói Đăng Ký
      '',                     // Đã Ghép Đôi Với
      ''                      // Ghi Chú Admin
    ];

    rows.push(row);
  }

  // Ghi vào sheet (thêm vào cuối, KHÔNG xóa data cũ)
  const startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, rows.length, rows[0].length).setValues(rows);

  // Tô màu xanh nhạt cho dữ liệu mock
  sheet.getRange(startRow, 1, rows.length, rows[0].length).setBackground('#E3F2FD');

  Logger.log(`✅ Đã tạo thành công ${rows.length} khách hàng giả lập!`);
  Logger.log(`   - 50 Nam, 50 Nữ`);
  Logger.log(`   - Năm sinh: 1990-2004`);
  Logger.log(`   - Trạng thái: Đã thanh toán`);
  Logger.log(`   - Dữ liệu bắt đầu từ dòng: ${startRow}`);
}
