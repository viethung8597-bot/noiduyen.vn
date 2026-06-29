/**
 * ============================================
 * GENERATE MOCK DATA V2 — PHÂN TÍCH TỬ VI NÂNG CẤP
 * ============================================
 * 
 * PHIÊN BẢN MỚI:
 * ✅ Phân tích tử vi chi tiết hơn (150-300 chữ)
 * ✅ Chuyên nghiệp, dựa trên nguồn tử vi uy tín
 * ✅ Bao gồm: Tính cách, Tình duyên, Sự nghiệp, Sức khỏe
 * ✅ Thêm cột "Phân Tích Chi Tiết" mới
 * 
 * CÁCH DÙNG:
 * 1. Copy toàn bộ code này
 * 2. Mở Google Apps Script (từ Google Sheet)
 * 3. Thay thế file MockData.gs cũ bằng code này
 * 4. Chạy hàm generateMockCustomersV2()
 */

// ═══════════════════════════════════════════════════════════════════
//  DATABASE TỬ VI CHI TIẾT (Copy từ enhanced-tuvi-analysis.js)
// ═══════════════════════════════════════════════════════════════════

const MENH_NGU_HANH_DETAILS = {
  'Kim': {
    tinhCach: 'sắc sảo, quyết đoán, mạnh mẽ, trọng nghĩa khí',
    tinhCachDay: 'Bạn là người có ý chí kiên cường, tư duy logic và khả năng lãnh đạo tốt. Tính cách mạnh mẽ, quyết đoán nhưng đôi khi hơi cứng nhắc. Bạn trọng nghĩa khí, giữ lời hứa và có trách nhiệm cao.',
    tinhDuyen: 'Trong tình cảm, bạn thường khó bộc lộ cảm xúc, nhưng một khi yêu sẽ rất chung thủy. Bạn cần người bạn đời kiên nhẫn, hiểu bạn và biết lắng nghe. Mệnh Kim hợp với Mệnh Thủy (được nâng đỡ) và Mệnh Thổ (được sinh ra).',
    sukhi: 'Bạn hợp với các ngành nghề về tài chính, ngân hàng, quản lý, luật pháp, kinh doanh kim loại, bất động sản. Khả năng kiếm tiền ổn định, nhưng cần cẩn trọng trong chi tiêu.',
    sucKhoe: 'Cần chú ý về hệ hô hấp và xương khớp. Nên tập yoga, thiền để giảm stress.',
    hopMenh: ['Thủy', 'Thổ'],
    loiKhuyen: 'Hãy mềm mỏng hơn trong giao tiếp, biết lắng nghe và thấu hiểu người khác để mối quan hệ thêm hài hòa.'
  },
  'Mộc': {
    tinhCach: 'nhân hậu, sáng tạo, linh hoạt, yêu thiên nhiên',
    tinhCachDay: 'Bạn là người nhân hậu, vị tha, có trái tim nhân ái. Giàu tính sáng tạo, thích khám phá điều mới và yêu thiên nhiên. Bạn dễ thương cảm, biết chia sẻ nhưng đôi khi hơi nhạy cảm và dễ tổn thương.',
    tinhDuyen: 'Bạn là người lãng mạn, trân trọng tình cảm và mong muốn một mối quan hệ lâu dài. Bạn cần người bạn đời chân thành, biết trân trọng và nâng đỡ bạn. Mệnh Mộc hợp với Mệnh Thủy (được nuôi dưỡng) và Mệnh Hỏa (giúp bạn phát triển).',
    sukhi: 'Bạn thích hợp với nghề giáo dục, nghệ thuật, thiết kế, nông nghiệp, môi trường, y tế. Tài lộc đến từ sự kiên trì và sáng tạo.',
    sucKhoe: 'Chú ý về gan, mắt và hệ thần kinh. Nên duy trì lối sống lành mạnh, ngủ đủ giấc.',
    hopMenh: ['Thủy', 'Hỏa'],
    loiKhuyen: 'Đừng quá lo lắng và suy nghĩ nhiều. Hãy tin tưởng vào bản thân và mạnh mẽ hơn trong quyết định.'
  },
  'Thủy': {
    tinhCach: 'thông minh, linh hoạt, nhạy bén, sâu sắc',
    tinhCachDay: 'Bạn là người thông minh, nhạy bén với trực giác tốt. Có khả năng thích nghi linh hoạt, tư duy sâu sắc và am hiểu tâm lý. Đôi khi bạn hơi bí ẩn, khó đoán và hay thay đổi.',
    tinhDuyen: 'Trong tình yêu, bạn cần thời gian để tin tưởng và mở lòng. Bạn khao khát sự hiểu biết sâu sắc và kết nối tâm hồn. Mệnh Thủy hợp với Mệnh Kim (được bổ sung) và Mệnh Mộc (có người để thấu hiểu).',
    sukhi: 'Bạn hợp với nghề truyền thông, ngoại thương, du lịch, nghệ thuật, công nghệ, nghiên cứu. Tài lộc biến động nhưng có tiềm năng lớn.',
    sucKhoe: 'Chú ý thận, bàng quang và hệ tuần hoàn. Nên uống đủ nước, tránh lạnh và giữ ấm cơ thể.',
    hopMenh: ['Kim', 'Mộc'],
    loiKhuyen: 'Hãy kiên định hơn với mục tiêu và không thay đổi quá nhiều. Sự ổn định sẽ giúp bạn thành công hơn.'
  },
  'Hoả': {
    tinhCach: 'nhiệt huyết, đam mê, năng động, lôi cuốn',
    tinhCachDay: 'Bạn là người tràn đầy năng lượng, nhiệt huyết và đam mê. Có sức cuốn hút mạnh mẽ, thích thể hiện bản thân và luôn hướng đến mục tiêu. Đôi khi bạn hơi nóng nảy và thiếu kiên nhẫn.',
    tinhDuyen: 'Bạn yêu nồng nhiệt, chân thành và không ngại thể hiện tình cảm. Bạn cần người bạn đời có thể theo kịp nhịp sống của mình và cùng chia sẻ đam mê. Mệnh Hỏa hợp với Mệnh Mộc (được tiếp thêm nhiên liệu) và Mệnh Thổ (được nâng đỡ).',
    sukhi: 'Bạn phù hợp với ngành truyền thông, giải trí, nghệ thuật biểu diễn, kinh doanh, marketing, năng lượng. Thu nhập cao khi tận dụng được đam mê.',
    sucKhoe: 'Chú ý tim mạch, huyết áp và hệ tuần hoàn. Cần kiểm soát cảm xúc, tránh căng thẳng quá mức.',
    hopMenh: ['Mộc', 'Thổ'],
    loiKhuyen: 'Hãy bình tĩnh hơn, học cách kiên nhẫn và lắng nghe. Sự điềm đạm sẽ giúp bạn đi xa hơn.'
  },
  'Thổ': {
    tinhCach: 'chân thành, đáng tin, ổn định, chung thủy',
    tinhCachDay: 'Bạn là người thực tế, đáng tin cậy và có trách nhiệm. Tính cách vững vàng, kiên nhẫn và biết đợi chờ. Bạn trọng tình nghĩa, chung thủy nhưng đôi khi hơi cứng nhắc và khó thay đổi.',
    tinhDuyen: 'Bạn là người nghiêm túc với tình cảm, tìm kiếm sự ổn định và an toàn trong hôn nhân. Bạn chậm nồng nhưng rất chung thủy và có trách nhiệm với gia đình. Mệnh Thổ hợp với Mệnh Hỏa (được sinh ra) và Mệnh Kim (được nâng đỡ).',
    sukhi: 'Bạn phù hợp với bất động sản, xây dựng, nông nghiệp, giáo dục, quản lý hành chính. Tích lũy tài sản chậm nhưng vững chắc.',
    sucKhoe: 'Chú ý về dạ dày, lách và hệ tiêu hóa. Nên ăn uống điều độ, đúng giờ và nghỉ ngơi hợp lý.',
    hopMenh: ['Hoả', 'Kim'],
    loiKhuyen: 'Đừng quá bảo thủ, hãy mở lòng với sự thay đổi và những điều mới mẻ để cuộc sống thêm phong phú.'
  }
};

const DIA_CHI_TINH_CACH = {
  'Tý': { dac_diem: 'Nhanh nhẹn, thông minh, khéo léo', tinh_duyen: 'Bạn thích sự tự do nhưng cũng cần có người đồng hành tin cậy. Trong tình yêu, bạn biết tạo không khí vui vẻ và giữ lửa.', tam_hop: ['Thân', 'Thìn'], luc_hop: 'Sửu' },
  'Sửu': { dac_diem: 'Kiên nhẫn, cần cù, trung thực', tinh_duyen: 'Bạn là người chung thủy, đáng tin cậy. Tuy chậm trong tình cảm nhưng một khi yêu sẽ hết lòng vì người ấy.', tam_hop: ['Tỵ', 'Dậu'], luc_hop: 'Tý' },
  'Dần': { dac_diem: 'Dũng cảm, tự tin, có chí tiến thủ', tinh_duyen: 'Bạn mạnh mẽ, độc lập nhưng cũng rất lãng mạn. Bạn cần người bạn đời biết tôn trọng không gian cá nhân của mình.', tam_hop: ['Ngọ', 'Tuất'], luc_hop: 'Hợi' },
  'Mão': { dac_diem: 'Dịu dàng, tinh tế, nhạy cảm', tinh_duyen: 'Bạn dễ thương, ấm áp và biết quan tâm. Trong tình yêu, bạn rất lãng mạn và mong muốn được trân trọng.', tam_hop: ['Mùi', 'Hợi'], luc_hop: 'Tuất' },
  'Thìn': { dac_diem: 'Tham vọng, có tầm nhìn, khí chất', tinh_duyen: 'Bạn có yêu cầu cao ở người bạn đời. Cần tìm người có cùng tầm nhìn và hiểu được hoài bão của mình.', tam_hop: ['Tý', 'Thân'], luc_hop: 'Dậu' },
  'Tỵ': { dac_diem: 'Thông minh, bí ẩn, quyến rũ', tinh_duyen: 'Bạn có sức hút đặc biệt. Trong tình yêu, bạn sâu sắc, nồng nàn nhưng cũng cần không gian riêng tư.', tam_hop: ['Sửu', 'Dậu'], luc_hop: 'Thân' },
  'Ngọ': { dac_diem: 'Năng động, tự do, lạc quan', tinh_duyen: 'Bạn thích phiêu lưu và khám phá. Cần tìm người bạn đời năng động, cùng chia sẻ sở thích và đam mê.', tam_hop: ['Dần', 'Tuất'], luc_hop: 'Mùi' },
  'Mùi': { dac_diem: 'Hiền lành, nghệ sĩ, nhạy cảm', tinh_duyen: 'Bạn dịu dàng, biết quan tâm và tạo cảm giác ấm áp. Trong tình yêu, bạn mong muốn sự an toàn và ổn định.', tam_hop: ['Mão', 'Hợi'], luc_hop: 'Ngọ' },
  'Thân': { dac_diem: 'Hài hước, linh hoạt, thông minh', tinh_duyen: 'Bạn vui vẻ, hài hước và dễ gần. Trong tình yêu, bạn biết tạo niềm vui và giữ cho mối quan hệ luôn mới mẻ.', tam_hop: ['Tý', 'Thìn'], luc_hop: 'Tỵ' },
  'Dậu': { dac_diem: 'Tỉ mỉ, chỉn chu, hoàn hảo', tinh_duyen: 'Bạn yêu cầu cao và cầu toàn. Cần người bạn đời cũng trân trọng sự hoàn hảo và biết nâng niu mình.', tam_hop: ['Sửu', 'Tỵ'], luc_hop: 'Thìn' },
  'Tuất': { dac_diem: 'Trung thành, bảo vệ, thật thà', tinh_duyen: 'Bạn chung thủy, đáng tin và rất bảo vệ người mình yêu. Trong hôn nhân, bạn là người bạn đời lý tưởng.', tam_hop: ['Dần', 'Ngọ'], luc_hop: 'Mão' },
  'Hợi': { dac_diem: 'Hào phóng, chân thật, ngây thơ', tinh_duyen: 'Bạn chân thành, dễ tin người và rất hào phóng trong tình cảm. Cần người bạn đời trân trọng và không lợi dụng lòng tốt của mình.', tam_hop: ['Mão', 'Mùi'], luc_hop: 'Dần' }
};

const SO_CHU_DAO_DETAILS = {
  1: { kieu: 'Người lãnh đạo', dac_diem: 'Độc lập, quyết đoán, có tầm nhìn' },
  2: { kieu: 'Người hợp tác', dac_diem: 'Hòa thuận, nhạy cảm, biết lắng nghe' },
  3: { kieu: 'Người sáng tạo', dac_diem: 'Nghệ sĩ, thể hiện, giao tiếp tốt' },
  4: { kieu: 'Người thực tế', dac_diem: 'Cẩn thận, chu đáo, làm việc có hệ thống' },
  5: { kieu: 'Người tự do', dac_diem: 'Phiêu lưu, linh hoạt, yêu thích thay đổi' },
  6: { kieu: 'Người yêu thương', dac_diem: 'Quan tâm, chăm sóc, trọng gia đình' },
  7: { kieu: 'Người tư duy', dac_diem: 'Trí tuệ, phân tích, tìm tòi chân lý' },
  8: { kieu: 'Người tham vọng', dac_diem: 'Quyền lực, thành công, vật chất' },
  9: { kieu: 'Người nhân ái', dac_diem: 'Vị tha, từ bi, giúp đỡ xã hội' },
  11: { kieu: 'Người trực giác', dac_diem: 'Tâm linh cao, nhạy bén, có sứ mệnh' },
  22: { kieu: 'Người kiến tạo', dac_diem: 'Xây dựng, tầm nhìn lớn, lý tưởng cao' }
};

// ═══════════════════════════════════════════════════════════════════
//  HÀM TẠO PHÂN TÍCH CHI TIẾT
// ═══════════════════════════════════════════════════════════════════

function generateEnhancedAnalysis(canChi, menh, chi, soChuDao) {
  const menhInfo = MENH_NGU_HANH_DETAILS[menh];
  const chiInfo = DIA_CHI_TINH_CACH[chi];
  const soInfo = SO_CHU_DAO_DETAILS[soChuDao];
  
  const tuoiHopArr = [...chiInfo.tam_hop, chiInfo.luc_hop];
  const tuoiHopText = tuoiHopArr.join(', ');
  
  let analysis = `🔮 ${canChi} - Mệnh ${menh}\n\n`;
  analysis += `TÍNH CÁCH: ${menhInfo.tinhCachDay} `;
  analysis += `Với tuổi ${chi}, bạn là người ${chiInfo.dac_diem.toLowerCase()}. `;
  analysis += `Số chủ đạo ${soChuDao} (${soInfo.kieu}) cho thấy bạn ${soInfo.dac_diem.toLowerCase()}.\n\n`;
  analysis += `TÌNH DUYÊN: ${menhInfo.tinhDuyen} `;
  analysis += `${chiInfo.tinh_duyen} `;
  analysis += `Bạn hợp tuổi với: ${tuoiHopText}. `;
  
  const hopMenhText = menhInfo.hopMenh.join(' và ');
  analysis += `Về mặt mệnh, bạn đặc biệt hợp với Mệnh ${hopMenhText}.\n\n`;
  analysis += `SỰ NGHIỆP & TÀI LỘC: ${menhInfo.sukhi}\n\n`;
  analysis += `SỨC KHỎE: ${menhInfo.sucKhoe}\n\n`;
  analysis += `LỜI KHUYÊN: ${menhInfo.loiKhuyen}`;
  
  return analysis;
}

// ═══════════════════════════════════════════════════════════════════
//  HÀM CHÍNH - GENERATE 100 KHÁCH HÀNG VỚI PHÂN TÍCH NÂNG CẤP
// ═══════════════════════════════════════════════════════════════════

function generateMockCustomersV2() {
  const ss = SpreadsheetApp.openById('1uBQU-0ThDjebzHRWkU_EowLcAoj4j7fk0B-Wcki7vmo');
  let sheet = ss.getSheetByName('NốiDuyên_Data');
  if (!sheet) {
    sheet = ss.insertSheet('NốiDuyên_Data');
    const headers = [
      'Timestamp','Nguồn','Họ Tên','Giới Tính','Ngày Sinh','Giờ Sinh',
      'SĐT (Zalo)','Email','Ghi Chú / Mong Muốn','Can Chi','Mệnh',
      'Cung Hoàng Đạo','Số Chủ Đạo','Kiểu Người','Hợp Mệnh','Hợp Số',
      'Điểm Duyên','Tóm Tắt Tử Vi','Phân Tích Chi Tiết','Trạng Thái',
      'Gói Đăng Ký','Đã Ghép Đôi Với','Ghi Chú Admin'
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setBackground('#C2185B').setFontColor('#FFFFFF').setFontWeight('bold');
    sheet.setFrozenRows(1);
    Logger.log('✅ Đã tạo sheet NốiDuyên_Data với headers mới (có Phân Tích Chi Tiết).');
  }

  // Dữ liệu tên
  const hoNam = ['Nguyễn Văn', 'Trần Đức', 'Lê Hoàng', 'Phạm Minh', 'Hoàng Đình', 'Vũ Quốc', 'Đặng Xuân', 'Bùi Thanh', 'Đỗ Trọng', 'Ngô Quang'];
  const tenNam = ['Anh', 'Bảo', 'Cường', 'Dũng', 'Đạt', 'Hải', 'Hiếu', 'Hoàng', 'Hùng', 'Huy', 'Khang', 'Khôi', 'Kiên', 'Long', 'Minh'];
  const hoNu = ['Nguyễn Thị', 'Trần Thị', 'Lê Thị', 'Phạm Thị', 'Hoàng Thị', 'Vũ Thị', 'Đặng Thị', 'Bùi Thị', 'Đỗ Thị', 'Ngô Thị'];
  const tenNu = ['An', 'Anh', 'Châu', 'Chi', 'Diệp', 'Dung', 'Giang', 'Hà', 'Hạnh', 'Hiền', 'Hoa', 'Hương', 'Huyền', 'Khánh', 'Lan'];
  
  const quanHuyen = ['Quận 1', 'Quận 3', 'Quận 7', 'Quận Bình Thạnh', 'Quận Gò Vấp', 'Quận Tân Bình', 'TP Thủ Đức'];
  const gioSinh = ['ty', 'suu', 'dan', 'mao', 'thin', 'ti', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi'];
  const gioSinhLabel = {
    'ty': 'Giờ Tý (23h-1h)', 'suu': 'Giờ Sửu (1h-3h)', 'dan': 'Giờ Dần (3h-5h)',
    'mao': 'Giờ Mão (5h-7h)', 'thin': 'Giờ Thìn (7h-9h)', 'ti': 'Giờ Tỵ (9h-11h)',
    'ngo': 'Giờ Ngọ (11h-13h)', 'mui': 'Giờ Mùi (13h-15h)', 'than': 'Giờ Thân (15h-17h)',
    'dau': 'Giờ Dậu (17h-19h)', 'tuat': 'Giờ Tuất (19h-21h)', 'hoi': 'Giờ Hợi (21h-23h)'
  };
  
  const thienCan = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const diaChi = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const nguHanhNames = ['Kim', 'Thủy', 'Hoả', 'Thổ', 'Mộc'];
  
  const packages = ['Nối Duyên Combo', 'Nối Duyên Premium'];
  
  const numTypes = {
    1: 'Người lãnh đạo', 2: 'Người hợp tác', 3: 'Người sáng tạo',
    4: 'Người thực tế', 5: 'Người tự do', 6: 'Người yêu thương',
    7: 'Người tư duy', 8: 'Người tham vọng', 9: 'Người nhân ái',
    11: 'Người trực giác', 22: 'Người kiến tạo'
  };
  
  function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  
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
  
  const rows = [];
  const usedNames = new Set();
  
  for (let i = 0; i < 100; i++) {
    const isMale = i < 50;
    const gender = isMale ? 'Nam' : 'Nữ';
    
    let fullName;
    do {
      if (isMale) {
        fullName = rand(hoNam) + ' ' + rand(tenNam);
      } else {
        fullName = rand(hoNu) + ' ' + rand(tenNu);
      }
    } while (usedNames.has(fullName));
    usedNames.add(fullName);
    
    const year = randInt(1990, 2004);
    const month = randInt(1, 12);
    const maxDay = new Date(year, month, 0).getDate();
    const day = randInt(1, maxDay);
    const birthday = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    const gio = rand(gioSinh);
    const phone = `09${randInt(10000000, 99999999)}`;
    const quan = rand(quanHuyen);
    
    const canIndex = (year - 4) % 10;
    const chiIndex = (year - 4) % 12;
    const canChi = `${thienCan[canIndex]} ${diaChi[chiIndex]}`;
    const chi = diaChi[chiIndex];
    
    const napAmIndex = Math.floor(((year - 4) % 60) / 2) % 5;
    const menh = nguHanhNames[napAmIndex];
    
    const cungHoangDao = getCungHoangDao(month, day);
    const lpn = lifePathNumber(year, month, day);
    const numType = numTypes[lpn] || 'Người đặc biệt';
    
    const menhInfo = MENH_NGU_HANH_DETAILS[menh];
    const chiInfo = DIA_CHI_TINH_CACH[chi];
    const hopMenh = menhInfo.hopMenh.join(', ');
    const tuoiHopArr = [...chiInfo.tam_hop, chiInfo.luc_hop];
    const tuoiHop = tuoiHopArr.join(', ');
    const duyenScore = randInt(82, 99);
    const kieuNguoi = menhInfo.tinhCach + ', ' + chiInfo.dac_diem;
    
    // TÓM TẮT NGẮN
    const summary = `${canChi} | Mệnh ${menh} | ${menhInfo.tinhCach} | Hợp tuổi: ${tuoiHop}`;
    
    // PHÂN TÍCH CHI TIẾT (MỚI!)
    const detailedAnalysis = generateEnhancedAnalysis(canChi, menh, chi, lpn);
    
    const goi = rand(packages);
    const mongMuon = [
      `Muốn tìm người ${isMale ? 'nữ' : 'nam'} dịu dàng, biết lắng nghe. Khu vực ${quan}`,
      `Tìm người chân thành, hướng đến hôn nhân. Sống tại ${quan}`,
      `Mong tìm nửa kia hợp tử vi, cùng phát triển. Đang ở ${quan}`
    ];
    
    const row = [
      new Date(2026, randInt(0, 3), randInt(1, 28), randInt(8, 22), randInt(0, 59)).toLocaleString('vi-VN'),
      'register-form',
      fullName,
      gender,
      birthday,
      gioSinhLabel[gio],
      "'" + phone,
      `${fullName.replace(/\s+/g, '').toLowerCase()}@gmail.com`,
      rand(mongMuon),
      canChi,
      menh,
      cungHoangDao,
      lpn,
      kieuNguoi,
      hopMenh,
      tuoiHop,
      duyenScore,
      summary,
      detailedAnalysis,  // ← CỘT MỚI: Phân tích chi tiết
      'Đã thanh toán',
      goi,
      '',
      ''
    ];
    
    rows.push(row);
  }
  
  const startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, rows.length, rows[0].length).setValues(rows);
  sheet.getRange(startRow, 1, rows.length, rows[0].length).setBackground('#E3F2FD');
  
  Logger.log(`✅ Đã tạo thành công ${rows.length} khách hàng với phân tích tử vi nâng cấp!`);
  Logger.log(`   - Phân tích chi tiết: 150-300 chữ`);
  Logger.log(`   - Bao gồm: Tính cách, Tình duyên, Sự nghiệp, Sức khỏe, Lời khuyên`);
}