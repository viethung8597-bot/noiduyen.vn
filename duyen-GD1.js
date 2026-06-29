// ═══════════════════════════════════════════════════════════════════
// DUYÊN ECOSYSTEM — Google Apps Script v5 (Unified Backend)
// ═══════════════════════════════════════════════════════════════════
//
// KIẾN TRÚC: 1 Script xử lý toàn bộ data flow
//   noiduyen.vn (POST) ──→ doPost() ──→ KhachHang_data / DoiTac_data
//   Duyên App  (JSONP) ──→ doGet()  ──→ trả JSON user + match_status
//   Telegram Bot (POST) ─→ doPost() ──→ cập nhật trạng thái
//
// 3 BẢNG:
//   KhachHang_data  — Thông tin khách hàng + trạng thái nối duyên
//   DoiTac_data     — Đối tác kinh doanh (Duyên Card)
//   Transaction_log — Lịch sử coin (earn/spend)
//
// MATCH_STATUS (cột trong sheet):
//   1 = Đã đăng ký (có gói, chưa tìm)
//   2 = Đang tìm kiếm (hệ thống đang lọc ứng viên)
//   3 = Tìm thấy match (đã ghép đôi, chờ xác nhận)
//   4 = Đã chốt lịch hẹn
//
// COIN MAPPING (khi mua gói từ noiduyen.vn):
//   Khám Phá (190K)   → +20 coin
//   Combo (490K)       → +50 coin
//   Premium (1.990K)   → +250 coin
//
// DEPLOY: Extensions > Apps Script > Deploy as Web App
//   Execute as: Me | Access: Anyone
// ═══════════════════════════════════════════════════════════════════


// ══════════════════════════════════════════════════════
// HEADERS & SHEET SETUP
// ══════════════════════════════════════════════════════

var KHACHHANG_HEADERS = [
  // --- Thông tin cá nhân (từ form noiduyen.vn + Duyên App) ---
  "phone",            // A - SĐT (key chính, chuẩn hóa)
  "name",             // B
  "gender",           // C
  "dob",              // D - Ngày sinh (YYYY-MM-DD)
  "birthTime",        // E - Giờ sinh (ty, suu, dan...)
  "email",            // F
  "city",             // G
  "district",         // H
  "ward",             // I
  "street",           // J
  "note",             // K - Ghi chú / mong muốn / khu vực hẹn
  // --- Tử Vi (tính từ noiduyen.vn analyzeTuVi) ---
  "canChi",           // L
  "menh",             // M
  "cungHoangDao",     // N
  "lifePathNumber",   // O
  "numType",          // P - Kiểu người (Số chủ đạo)
  "hopMenh",          // Q
  "numMatch",         // R - Tuổi hợp (Tam Hợp / Lục Hợp)
  "duyenScore",       // S
  "tuViSummary",      // T
  // --- Trạng thái dịch vụ ---
  "source",           // U - Nguồn (do-duyen-form, register-form, app, bot)
  "package",          // V - Gói đăng ký (Khám Phá, Combo, Premium)
  "status",           // W - Trạng thái thanh toán (Mới, Chờ TT, Đã TT)
  "coins",            // X - Số dư Duyên Coin
  "match_status",     // Y - 0/1/2/3/4/5 (Hành trình Nối Duyên: 0=chưa ĐK, 1=chờ TT, 2=đã TT, 3=sàng lọc, 4=match, 5=hẹn)
  // --- Ghép đôi ---
  "matchedWith",      // Z  - Tên người đã ghép
  "matchPhone",       // AA - SĐT người đã ghép
  "matchScore",       // AB - Điểm hợp duyên cặp đôi
  // --- Duyên App fields ---
  "type",             // AC - customer / partner
  "referralCode",     // AD
  "isPaidND",         // AE - true/false (đã mua gói Nối Duyên)
  // --- Lịch sử giao dịch ---
  "coinHist",         // AF - Link xem lịch sử Coin (từ Transaction_log)
  "orders",           // AG - Link xem danh sách đơn hàng (từ Orders_log)
  // --- Metadata ---
  "registeredAt",     // AH
  "updatedAt",        // AI
  "adminNote"         // AJ - Ghi chú admin / bot marker
];

var DOITAC_HEADERS = [
  "phone",            // SĐT đối tác
  "name",             // Tên cửa hàng / đối tác
  "shopType",         // Loại (service/product)
  "shopCategory",     // Danh mục
  "shopDesc",         // Mô tả
  "shopDiscount",     // % giảm giá cho Duyên Card
  "city", "district", "ward", "street",
  "shopHours",        // Giờ mở cửa
  "bookingMethod",    // Phương thức đặt
  "slotsPerDay",      // Số slot/ngày
  "deliveryMethod",   // Giao hàng
  "returnPolicy",     // Chính sách đổi trả
  "status",           // Chờ duyệt / Active
  "registeredAt"
];

var TRANSACTION_HEADERS = [
  "timestamp",
  "phone",            // SĐT user
  "type",             // earn / spend
  "amount",           // +20, -50, etc.
  "balanceAfter",     // Số dư sau giao dịch
  "note",             // Mô tả giao dịch
  "source"            // app / bot / system
];

// Lấy hoặc tạo sheet với headers
function getOrCreateSheet(sheetName, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getKhachHangSheet() { return getOrCreateSheet("KhachHang_data", KHACHHANG_HEADERS); }
function getDoiTacSheet()    { return getOrCreateSheet("DoiTac_data", DOITAC_HEADERS); }
function getTxSheet()        { return getOrCreateSheet("Transaction_log", TRANSACTION_HEADERS); }

// Chạy 1 lần để tạo tất cả sheets
function setupAllSheets() {
  getKhachHangSheet();
  getDoiTacSheet();
  getTxSheet();
  getOrdersSheet();
  setupConfig();
  Logger.log("✅ Đã tạo: KhachHang_data, DoiTac_data, Transaction_log, Orders_log, Config_data");
}

// Debug: Kiểm tra tất cả sheets
function debugSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheets = ss.getSheets();
  Logger.log("📋 Tổng số sheets: " + sheets.length);
  for (var i = 0; i < sheets.length; i++) {
    var name = sheets[i].getName();
    var rows = sheets[i].getLastRow();
    Logger.log((i + 1) + ". " + name + " — " + rows + " rows");
  }
}

// Test: Ghi 1 dòng test vào Transaction_log
function testLogTransaction() {
  Logger.log("🧪 Testing logTransaction...");
  logTransaction("0912345678", "earn", 100, 100, "Test transaction", "test");
  Logger.log("✅ Ghi test transaction xong — kiểm tra Transaction_log sheet");
}

// Test toàn bộ: Tạo user mới → kiểm tra 3 sheets
function testFullFlow() {
  Logger.log("🚀 ===== TEST FULL FLOW =====");

  var testUser = {
    phone: "0987654321",
    name: "Test User Full",
    gender: "Male",
    dob: "2000-01-01",
    email: "test@example.com",
    package: "Khám Phá",
    source: "test",
    status: "Mới",
    type: "customer"
  };

  Logger.log("📝 Tạo user mới: " + JSON.stringify(testUser));
  var result = upsertUser(testUser);
  Logger.log("✅ Result: " + JSON.stringify(result));

  Logger.log("\n📊 Kiểm tra sheets sau khi tạo user:");
  debugSheets();
}


// ══════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ══════════════════════════════════════════════════════

function normPhone(p) {
  var s = String(p || "").trim();
  s = s.replace(/['\s\-\.]/g, "");
  s = s.replace(/^\+84/, "0").replace(/^84(?=\d{9})/, "0");
  s = s.replace(/\D/g, "");
  if (!s) return "";
  if (s.length === 9 && s.charAt(0) !== "0") s = "0" + s;
  if (s.length > 11) s = s.slice(-10); // Nếu quá dài (có mã quốc gia), lấy 10 số cuối
  return s;
}

function now() { return new Date().toISOString(); }

// Tạo formula hyperlink đến Transaction_log
function makeCoinHistLink() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var txSheet = ss.getSheetByName("Transaction_log");
  if (!txSheet) return "Xem lịch sử";
  var gid = txSheet.getSheetId();
  return 'Xem lịch sử'; // Content; formula sẽ được set riêng
}

// Tạo formula hyperlink đến Orders_log
function makeOrdersLink() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ordersSheet = ss.getSheetByName("Orders_log");
  if (!ordersSheet) return "Xem đơn hàng";
  var gid = ordersSheet.getSheetId();
  return 'Xem đơn hàng'; // Content; formula sẽ được set riêng
}

// Map gói → số coin bonus
function packageToCoins(pkg) {
  var s = String(pkg || "").toLowerCase();
  if (s.indexOf("premium") !== -1 || s.indexOf("vip") !== -1 || s.indexOf("1990") !== -1 || s.indexOf("1.990") !== -1) return 250;
  if (s.indexOf("combo") !== -1 || s.indexOf("490") !== -1) return 50;
  if (s.indexOf("khám phá") !== -1 || s.indexOf("kham pha") !== -1 || s.indexOf("190") !== -1) return 20;
  return 0;
}

// Chuẩn hóa tên gói
function normalizePackage(pkg) {
  var s = String(pkg || "").toLowerCase();
  if (s.indexOf("premium") !== -1 || s.indexOf("vip") !== -1 || s.indexOf("1990") !== -1) return "Nối Duyên Premium";
  if (s.indexOf("combo") !== -1 || s.indexOf("490") !== -1) return "Nối Duyên Combo";
  if (s.indexOf("khám phá") !== -1 || s.indexOf("kham pha") !== -1 || s.indexOf("190") !== -1) return "Khám Phá";
  if (s.indexOf("đo duyên") !== -1 || s.indexOf("miễn phí") !== -1 || s.indexOf("free") !== -1) return "Đo Duyên Miễn Phí";
  return String(pkg || "").trim();
}


// ══════════════════════════════════════════════════════
// FIND / UPSERT USER (KhachHang_data)
// ══════════════════════════════════════════════════════

function findUserByPhone(phone) {
  var sheet = getKhachHangSheet();
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var phoneNorm = normPhone(phone);
  Logger.log("🔍 findUserByPhone: Input phone=" + phone + " → Normalized=" + phoneNorm);
  if (phoneNorm.length < 8) {
    Logger.log("❌ Phone sau normalize quá ngắn: " + phoneNorm);
    return null;
  }

  var phoneIdx = headers.indexOf("phone");
  Logger.log("📋 phoneIdx=" + phoneIdx + ", totalRows=" + data.length);

  // Quét từ dưới lên → lấy record mới nhất
  for (var i = data.length - 1; i >= 1; i--) {
    var sheetPhone = String(data[i][phoneIdx]).trim();
    var sheetPhoneNorm = normPhone(sheetPhone);
    if (i === data.length - 1 || i === data.length - 2) {
      Logger.log("  Row " + (i + 1) + ": phone=" + sheetPhone + " → normalized=" + sheetPhoneNorm);
    }
    if (sheetPhoneNorm === phoneNorm) {
      Logger.log("✅ Tìm thấy match tại row " + (i + 1));
      var user = {};
      for (var j = 0; j < headers.length; j++) {
        if (headers[j] && data[i][j] !== "" && data[i][j] !== undefined) {
          user[headers[j]] = data[i][j];
        }
      }
      // Chuẩn hóa types
      user.phone = normPhone(phone);
      if (user.coins !== undefined) user.coins = Number(user.coins) || 0;
      if (user.match_status !== undefined) user.match_status = Number(user.match_status) || 0;
      if (user.duyenScore !== undefined) user.duyenScore = Number(user.duyenScore) || 0;
      if (user.lifePathNumber !== undefined) user.lifePathNumber = Number(user.lifePathNumber) || 0;
      user.isPaidND = String(user.isPaidND) === "true" || !!user.package;
      return { row: i + 1, user: user };
    }
  }
  Logger.log("❌ Không tìm thấy user với phone: " + phoneNorm);
  return null;
}

// Upsert: tìm theo SĐT → cập nhật nếu có, tạo mới nếu chưa
function upsertUser(userData) {
  var sheet = getKhachHangSheet();
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn() || KHACHHANG_HEADERS.length).getValues()[0];
  var phone = normPhone(userData.phone);
  if (!phone || phone.length < 8) return { status: "error", message: "SĐT không hợp lệ" };

  var existing = findUserByPhone(phone);

  if (existing) {
    // ── CẬP NHẬT user hiện tại ──
    var oldCoins = Number(existing.user.coins) || 0;
    var bonusCoins = 0;

    // Nếu có gói mới → cộng thêm coin
    if (userData.package) {
      var newPkg = normalizePackage(userData.package);
      var oldPkg = normalizePackage(existing.user.package || "");
      // Chỉ cộng coin khi gói thay đổi hoặc upgrade
      if (newPkg !== oldPkg) {
        bonusCoins = packageToCoins(userData.package);
      }
    }

    // Merge fields: chỉ cập nhật field nếu userData có giá trị mới
    var fieldsToUpdate = {};
    var skipFields = { phone: true, registeredAt: true, referralCode: true }; // Không ghi đè

    for (var key in userData) {
      if (skipFields[key]) continue;
      if (userData[key] !== undefined && userData[key] !== "" && userData[key] !== null) {
        if (key === "coins") {
          // Coins = old + bonus (không ghi đè từ form)
          fieldsToUpdate["coins"] = oldCoins + bonusCoins;
        } else if (key === "package") {
          fieldsToUpdate["package"] = normalizePackage(userData.package);
        } else {
          fieldsToUpdate[key] = userData[key];
        }
      }
    }

    // referralCode: chỉ ghi nếu user hiện tại CHƯA có (ô trống)
    if (!existing.user.referralCode) {
      var newCode = userData.referralCode || ("DUYEN" + phone.slice(-4));
      fieldsToUpdate["referralCode"] = newCode;
    }

    // Nếu có bonus coin nhưng field coins chưa set
    if (bonusCoins > 0 && !fieldsToUpdate["coins"]) {
      fieldsToUpdate["coins"] = oldCoins + bonusCoins;
    }

    // Auto-set isPaidND nếu có gói trả phí
    var finalPkg = fieldsToUpdate["package"] || existing.user.package || "";
    if (finalPkg && finalPkg !== "Đo Duyên Miễn Phí" && finalPkg !== "Đo Duyên Miễn Phí (AI Chatbot)") {
      fieldsToUpdate["isPaidND"] = "true";
    }

    fieldsToUpdate["updatedAt"] = now();

    // Ghi vào sheet
    for (var k in fieldsToUpdate) {
      var colIdx = headers.indexOf(k);
      if (colIdx >= 0) {
        sheet.getRange(existing.row, colIdx + 1).setValue(fieldsToUpdate[k]);
      }
    }

    // Log transaction nếu có bonus
    if (bonusCoins > 0) {
      logTransaction(phone, "earn", bonusCoins, (oldCoins + bonusCoins), "Mua gói " + (fieldsToUpdate["package"] || ""), "system");
    }

    SpreadsheetApp.flush();

    // Đọc lại user mới nhất
    var updated = findUserByPhone(phone);
    return { status: "updated", message: "Cập nhật thành công", user: updated ? updated.user : existing.user, coinsAdded: bonusCoins };

  } else {
    // ── TẠO MỚI ──
    var coinBonus = packageToCoins(userData.package);
    var initialCoins = coinBonus > 0 ? coinBonus : 0;
    var pkg = normalizePackage(userData.package);
    var isPaid = (pkg && pkg !== "Đo Duyên Miễn Phí");

    // Tự sinh referralCode nếu chưa có (user từ web form hoặc chatbot)
    if (!userData.referralCode) {
      userData.referralCode = "DUYEN" + phone.slice(-4);
    }

    var row = [];
    var coinHistColIdx = -1;
    var ordersColIdx = -1;

    for (var j = 0; j < headers.length; j++) {
      var h = headers[j];
      if (h === "phone") row.push(phone);
      else if (h === "coins") row.push(initialCoins);
      else if (h === "package") row.push(pkg);
      else if (h === "isPaidND") row.push(isPaid ? "true" : "false");
      else if (h === "match_status") row.push(Number(userData.match_status) || 0);
      else if (h === "type") row.push(userData.type || "customer");
      else if (h === "coinHist") { row.push("Xem lịch sử"); coinHistColIdx = j; }
      else if (h === "orders") { row.push("Xem đơn hàng"); ordersColIdx = j; }
      else if (h === "registeredAt") row.push(now());
      else if (h === "updatedAt") row.push(now());
      else if (h === "status") row.push(userData.status || (isPaid ? "Chờ TT" : "Khảo sát"));
      else if (h === "source") row.push(userData.source || "web");
      else row.push(userData[h] || "");
    }
    sheet.appendRow(row);

    // Set formula hyperlink sau khi append
    var lastRow = sheet.getLastRow();
    var txSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Transaction_log");
    var ordersSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Orders_log");

    if (txSheet && coinHistColIdx >= 0) {
      var gidTx = txSheet.getSheetId();
      sheet.getRange(lastRow, coinHistColIdx + 1).setFormula('=HYPERLINK("#gid=' + gidTx + '","Xem lịch sử")');
    }

    if (ordersSheet && ordersColIdx >= 0) {
      var gidOrders = ordersSheet.getSheetId();
      sheet.getRange(lastRow, ordersColIdx + 1).setFormula('=HYPERLINK("#gid=' + gidOrders + '","Xem đơn hàng")');
    }

    // Log transaction
    if (initialCoins > 0) {
      logTransaction(phone, "earn", initialCoins, initialCoins, "Đăng ký gói " + pkg, "system");
    }

    var newUser = findUserByPhone(phone);
    return { status: "created", message: "Đăng ký thành công", user: newUser ? newUser.user : { phone: phone }, coinsAdded: initialCoins };
  }
}

// Cập nhật 1 hoặc nhiều field cho user
function updateUser(phone, updates) {
  var sheet = getKhachHangSheet();
  var result = findUserByPhone(phone);
  if (!result) return { status: "error", message: "Không tìm thấy user" };

  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  updates["updatedAt"] = now();

  for (var k in updates) {
    var colIdx = headers.indexOf(k);
    if (colIdx >= 0) {
      sheet.getRange(result.row, colIdx + 1).setValue(updates[k]);
    }
  }
  SpreadsheetApp.flush();
  return { status: "ok", message: "Cập nhật OK" };
}


// ══════════════════════════════════════════════════════
// TRANSACTION LOG
// ══════════════════════════════════════════════════════

function logTransaction(phone, type, amount, balanceAfter, note, source) {
  var sheet = getTxSheet();
  sheet.appendRow([
    now(),
    normPhone(phone),
    type,         // "earn" or "spend"
    amount,
    balanceAfter,
    note || "",
    source || "app"
  ]);
  SpreadsheetApp.flush();
  Logger.log("💰 logTransaction: " + type + " " + amount + " coin cho " + phone + " (" + note + ")");
}


// ══════════════════════════════════════════════════════
// PARTNER (DoiTac_data)
// ══════════════════════════════════════════════════════

function registerPartner(data) {
  var sheet = getDoiTacSheet();
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn() || DOITAC_HEADERS.length).getValues()[0];
  var row = [];
  for (var j = 0; j < headers.length; j++) {
    var h = headers[j];
    if (h === "registeredAt") row.push(now());
    else if (h === "status") row.push("Chờ duyệt");
    else row.push(data[h] || "");
  }
  sheet.appendRow(row);
  return { status: "ok", message: "Đối tác đã đăng ký" };
}


// ══════════════════════════════════════════════════════
// doGet — JSONP cho Duyên App
// ══════════════════════════════════════════════════════

function doGet(e) {
  var action = e.parameter.action || "login";
  var callback = e.parameter.callback || "";
  var result;

  try {
    // ── EXTENSION ACTIONS (Orders, getUser, etc.) ──
    var extResult = doGet_extensions(e, action, callback);
    if (extResult !== null) return extResult;

    // ── LOGIN / GET_USER / GETUSERINFO: Duyên App & Chatbot gọi khi đăng nhập ──
    if (action === "login" || action === "get_user" || action === "getUserInfo") {
      var phone = e.parameter.phone;
      Logger.log("🔐 " + action + " called with phone: " + phone);
      if (!phone) {
        result = { status: "error", message: "Thiếu SĐT" };
      } else {
        var found = findUserByPhone(phone);
        if (found) {
          Logger.log("✅ " + action + ": Tìm thấy user");
          // Build clean user object cho App
          var u = found.user;
          // Map numeric match_status → string matchStatus cho App
          var msMap = { 0: null, 1: "pending", 2: "confirmed", 3: "waiting", 4: "matched", 5: "meeting" };
          var matchStatusStr = msMap[Number(u.match_status)] || null;
          result = {
            status: "found",
            user: {
              phone:          u.phone || "",
              name:           u.name || "",
              gender:         u.gender || "",
              dob:            u.dob || "",
              birthTime:      u.birthTime || "",
              email:          u.email || "",
              city:           u.city || "",
              district:       u.district || "",
              ward:           u.ward || "",
              street:         u.street || "",
              note:           u.note || "",
              // Tử Vi
              canChi:         u.canChi || "",
              menh:           u.menh || "",
              cungHoangDao:   u.cungHoangDao || "",
              lifePathNumber: Number(u.lifePathNumber) || 0,
              numType:        u.numType || "",
              hopMenh:        u.hopMenh || "",
              numMatch:       u.numMatch || "",
              duyenScore:     Number(u.duyenScore) || 0,
              tuViSummary:    u.tuViSummary || "",
              // Trạng thái dịch vụ
              source:         u.source || "",
              package:        u.package || "",
              status:         u.status || "",
              coins:          Number(u.coins) || 0,
              match_status:   Number(u.match_status) || 0,
              matchStatus:    matchStatusStr,
              // Ghép đôi
              matchedWith:    u.matchedWith || "",
              matchPhone:     u.matchPhone || "",
              matchScore:     u.matchScore || "",
              // App fields
              type:           u.type || "customer",
              referralCode:   u.referralCode || "",
              isPaidND:       u.isPaidND === true || u.isPaidND === "true" || Number(u.match_status) >= 2
            }
          };
        } else {
          Logger.log("❌ " + action + ": Không tìm thấy user");
          result = { status: "not_found" };
        }
      }
    }

    // ── REGISTER: Duyên App đăng ký user mới ──
    else if (action === "register" || action === "registerCustomer") {
      var data = JSON.parse(e.parameter.data || "{}");
      data.source = data.source || "app";
      result = upsertUser(data);
    }

    // ── REGISTER PARTNER ──
    else if (action === "registerPartner") {
      var pData = JSON.parse(e.parameter.data || "{}");
      // Lưu vào cả KhachHang (thông tin cá nhân) và DoiTac (thông tin shop)
      pData.type = "partner";
      pData.source = "app";
      upsertUser(pData);
      result = registerPartner(pData);
    }

    // ── UPDATE: Duyên App cập nhật fields ──
    else if (action === "update") {
      var uPhone = e.parameter.phone;
      var updates = JSON.parse(e.parameter.updates || "{}");
      // Security: user không được tự set match_status >= 2 hoặc isPaidND (chỉ admin qua confirmPayment)
      if (Number(updates.match_status) >= 2) delete updates.match_status;
      if (updates.isPaidND) delete updates.isPaidND;
      result = uPhone ? updateUser(uPhone, updates) : { status: "error", message: "Thiếu SĐT" };
    }

    // ── LOG TRANSACTION: Duyên App ghi coin tx ──
    else if (action === "logTx") {
      var txGData = JSON.parse(e.parameter.data || "{}");
      var txGPhone = normPhone(txGData.userPhone || "");
      var txGType = txGData.type || "earn";
      var txGAmt = Math.abs(Number(txGData.amount) || 0);
      var txGNote = txGData.note || "";
      var txGUser = txGPhone ? findUserByPhone(txGPhone) : null;
      var txGOld = txGUser ? (Number(txGUser.user.coins) || 0) : 0;
      var txGNew;
      if (txGType === "earn") {
        txGNew = txGOld + txGAmt;
        if (txGUser) updateUser(txGPhone, { coins: txGNew });
        logTransaction(txGPhone, "earn", txGAmt, txGNew, txGNote, "app");
        pushNotification(txGPhone, "💰 Cộng " + txGAmt + " Duyên Coin!", txGNote + " — Số dư hiện tại: " + txGNew + " coin.", "earn");
      } else {
        txGNew = txGOld - txGAmt;
        if (txGUser) updateUser(txGPhone, { coins: txGNew });
        logTransaction(txGPhone, "spend", -txGAmt, txGNew, txGNote, "app");
        pushNotification(txGPhone, "🛒 Trừ " + txGAmt + " Duyên Coin", txGNote + " — Số dư hiện tại: " + txGNew + " coin.", "spend");
      }
      result = { status: "ok", balanceAfter: txGNew };
    }

    // ── VERIFY_USER: noiduyen.vn kiểm tra user đã thanh toán chưa (JSONP) ──
    else if (action === "verify_user") {
      var vPhone = e.parameter.phone;
      var vFound = vPhone ? findUserByPhone(vPhone) : null;
      if (vFound) {
        var vIsPaid = vFound.user.isPaidND === true || vFound.user.isPaidND === "true" || Number(vFound.user.match_status) >= 2;
        if (vIsPaid) {
          result = { status: "success", name: vFound.user.name || "" };
        } else {
          result = { status: "not_paid" };
        }
      } else {
        result = { status: "not_found" };
      }
    }

    // ── ALL: Admin lấy toàn bộ users ──
    // ── APP: Lấy cấu hình động (giá gói, box, banner, version) ──
    else if (action === "getConfig") {
      result = getAppConfig();
    }

    // ── APP: Lấy thông báo của user ──
    else if (action === "getNotifications") {
      var nPhone = normPhone(e.parameter.phone || "");
      var nSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Notification_log");
      if (!nSheet || !nPhone) {
        result = { status: "ok", notifications: [] };
      } else {
        var nData = nSheet.getDataRange().getValues();
        var nH = nData[0];
        var notis = [];
        var iId = nH.indexOf("id"), iPh = nH.indexOf("phone"), iTi = nH.indexOf("title");
        var iMs = nH.indexOf("message"), iTy = nH.indexOf("type"), iCa = nH.indexOf("createdAt"), iR = nH.indexOf("read");
        for (var k = nData.length - 1; k >= 1 && notis.length < 20; k--) {
          if (normPhone(String(nData[k][iPh])) === nPhone) {
            notis.push({ id: nData[k][iId], title: nData[k][iTi], message: nData[k][iMs], type: nData[k][iTy], createdAt: nData[k][iCa], read: String(nData[k][iR]) === "true" });
          }
        }
        result = { status: "ok", notifications: notis };
      }
    }

    // ── APP: Đánh dấu thông báo đã đọc ──
    else if (action === "markNotificationRead") {
      var nSheet2 = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Notification_log");
      if (nSheet2 && e.parameter.id) {
        var nData2 = nSheet2.getDataRange().getValues();
        var idCol = nData2[0].indexOf("id") + 1;
        var readCol = nData2[0].indexOf("read") + 1;
        for (var m = 1; m < nData2.length; m++) {
          if (String(nData2[m][idCol - 1]) === String(e.parameter.id)) {
            nSheet2.getRange(m + 1, readCol).setValue("true");
            break;
          }
        }
      }
      result = { status: "ok" };
    }

    // ── APP: Ghi log lỗi từ app ──
    else if (action === "logError") {
      var eSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Error_log");
      if (!eSheet) {
        eSheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("Error_log");
        eSheet.appendRow(["time", "phone", "message", "source", "userAgent"]);
      }
      eSheet.appendRow([now(), e.parameter.phone || "", e.parameter.message || "", e.parameter.source || "", e.parameter.userAgent || ""]);
      result = { status: "ok" };
    }

    // ── APP: Lưu notification khi user cộng coin, mở box, v.v. ──
    else if (action === "saveNotification") {
      var phone = e.parameter.phone;
      var title = e.parameter.title || "";
      var message = e.parameter.message || "";
      var type = e.parameter.type || "info";
      if (!phone) { result = { status: "error", message: "Thiếu SĐT" }; }
      else {
        var nSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Notification_log");
        if (!nSheet) {
          nSheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("Notification_log");
          nSheet.appendRow(["id", "phone", "title", "message", "type", "createdAt", "read"]);
        }
        var notiId = "NOTI" + Date.now() + Math.floor(Math.random() * 1000);
        nSheet.appendRow([notiId, phone, title, message, type, now(), "false"]);
        SpreadsheetApp.flush();
        Logger.log("✅ pushNotification: " + notiId + " cho " + phone);
        result = { status: "ok", notiId: notiId };
      }
    }

    else if (action === "all") {
      var allSheet = getKhachHangSheet();
      var allData = allSheet.getDataRange().getValues();
      var allHeaders = allData[0];
      var users = [];
      for (var i = 1; i < allData.length; i++) {
        var obj = {};
        for (var j = 0; j < allHeaders.length; j++) {
          if (allHeaders[j]) obj[allHeaders[j]] = allData[i][j];
        }
        users.push(obj);
      }
      result = { status: "ok", count: users.length, users: users };
    }

    // ── APP: Lưu yêu cầu nạp coin ──
    else if (action === "saveTopupRequest") {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var trSheet = ss.getSheetByName("TopupRequest_log");
      if (!trSheet) {
        trSheet = ss.insertSheet("TopupRequest_log");
        trSheet.appendRow(["id", "userPhone", "amount", "price", "status", "createdAt", "approvedAt", "approvedBy", "note"]);
      }
      var reqId = "TR" + Date.now();
      var totalCoins = (Number(e.parameter.coins) || 0) + (Number(e.parameter.bonus) || 0);
      trSheet.appendRow([reqId, e.parameter.phone || "", totalCoins, Number(e.parameter.price) || 0, "Chờ duyệt", now(), "", "", e.parameter.label || ""]);
      result = { status: "ok", requestId: reqId };
    }

    // ── ADMIN: Duyệt yêu cầu nạp coin ──
    else if (action === "approveTopup") {
      var ss2 = SpreadsheetApp.getActiveSpreadsheet();
      var trSheet2 = ss2.getSheetByName("TopupRequest_log");
      if (!trSheet2) { result = { status: "error", message: "Sheet không tồn tại" }; }
      else {
        var trData = trSheet2.getDataRange().getValues();
        var trH = trData[0];
        var _id = trH.indexOf("requestId"), _st = trH.indexOf("status"), _ph = trH.indexOf("phone");
        var _co = trH.indexOf("coins"), _bo = trH.indexOf("bonus"), _lb = trH.indexOf("label");
        var _aa = trH.indexOf("approvedAt"), _ab = trH.indexOf("approvedBy");
        var found = false;
        for (var r = 1; r < trData.length; r++) {
          if (String(trData[r][_id]) === String(e.parameter.requestId)) {
            if (String(trData[r][_st]) === "Đã duyệt") {
              result = { status: "error", message: "Đã duyệt trước đó" }; found = true; break;
            }
            trSheet2.getRange(r + 1, _st + 1).setValue("Đã duyệt");
            if (_aa >= 0) trSheet2.getRange(r + 1, _aa + 1).setValue(now());
            if (_ab >= 0) trSheet2.getRange(r + 1, _ab + 1).setValue(e.parameter.approvedBy || "admin");
            var trPhone2 = String(trData[r][_ph]);
            var trCoins2 = Number(trData[r][_co]) + Number(trData[r][_bo]);
            var trUser2 = findUserByPhone(trPhone2);
            if (trUser2) {
              var trNewBal2 = (Number(trUser2.user.coins) || 0) + trCoins2;
              updateUser(trPhone2, { coins: trNewBal2 });
              logTransaction(trPhone2, "earn", trCoins2, trNewBal2, "Nạp coin: " + String(trData[r][_lb]), "admin");
            }
            result = { status: "ok", coinsAdded: trCoins2 }; found = true; break;
          }
        }
        if (!found) result = { status: "error", message: "Không tìm thấy request" };
      }
    }

    // ── ADMIN: Xác nhận thanh toán gói Nối Duyên (cộng coin + set match_status=2) ──
    else if (action === "confirmPayment") {
      var cpPhone = e.parameter.phone;
      if (!cpPhone) { result = { status: "error", message: "Thiếu SĐT" }; }
      else {
        var cpUser = findUserByPhone(cpPhone);
        if (!cpUser) { result = { status: "error", message: "Không tìm thấy user" }; }
        else {
          // Kiểm tra đã xác nhận chưa (chống cộng coin 2 lần)
          if (Number(cpUser.user.match_status) >= 2) {
            result = { status: "error", message: "Đã xác nhận trước đó" };
          } else {
            // Set match_status=2, isPaidND=true, status
            updateUser(cpPhone, { match_status: 2, isPaidND: "true", status: "Đã thanh toán (Admin)" });
            // Cộng coin theo gói
            var cpPkg = e.parameter.package || cpUser.user.package || "";
            var cpBonus = packageToCoins(cpPkg);
            if (cpBonus > 0) {
              var cpRefresh = findUserByPhone(cpPhone);
              var cpNewBal = (Number(cpRefresh.user.coins) || 0) + cpBonus;
              updateUser(cpPhone, { coins: cpNewBal });
              logTransaction(cpPhone, "earn", cpBonus, cpNewBal, "Thanh toán gói " + normalizePackage(cpPkg), "admin");
            }
            result = { status: "ok", message: "Đã xác nhận", coinsAdded: cpBonus };
          }
        }
      }
    }

    // ══════════════════════════════════════════════════════════════
    // 💕 MATCH ACTIONS — Đọc/xác nhận/thanh toán từ GhepDoi_Data
    // ══════════════════════════════════════════════════════════════

    // ── getMatchInfo: App lấy thông tin cặp đôi hiện tại ──────────
    else if (action === "getMatchInfo") {
      var gmiPhone = normPhone(e.parameter.phone || "");
      if (!gmiPhone) { result = { status: "error", message: "Thiếu phone" }; }
      else {
        var ss_gmi = SpreadsheetApp.getActiveSpreadsheet();
        var gmiSheet = ss_gmi.getSheetByName("GhepDoi_Data");
        if (!gmiSheet) { result = { status: "not_found" }; }
        else {
          var gmiData = gmiSheet.getDataRange().getValues();
          var found = false;
          for (var gi = gmiData.length - 1; gi >= 1; gi--) {
            var gr = gmiData[gi];
            var pNam = normPhone(String(gr[2] || ""));
            var pNu  = normPhone(String(gr[7] || ""));
            if (pNam !== gmiPhone && pNu !== gmiPhone) continue;
            var isNam = (pNam === gmiPhone);
            var cafe = { name: String(gr[19] || ""), address: String(gr[20] || ""), vibe: String(gr[21] || "") };
            result = {
              status:        "found",
              matchCode:     String(gr[1]  || ""),
              score:         String(gr[12] || ""),
              trinhTrang:    String(gr[14] || ""),
              myConfirm:     isNam ? String(gr[15] || "Pending") : String(gr[16] || "Pending"),
              theirConfirm:  isNam ? String(gr[16] || "Pending") : String(gr[15] || "Pending"),
              myPaid:        isNam ? String(gr[17] || "FALSE")   : String(gr[18] || "FALSE"),
              myReported:    isNam ? String(gr[17]) === "pending" : String(gr[18]) === "pending",
              bothPaid:      String(gr[17]) === "Nam \u0110\u00e3 TT 50%" && String(gr[18]) === "N\u1eef \u0110\u00e3 TT 50%",
              partner: {
                name:     isNam ? String(gr[8]  || "") : String(gr[3]  || ""),
                year:     isNam ? String(gr[9]  || "").split("|")[0].trim() : String(gr[4] || "").split("|")[0].trim(),
                menh:     isNam ? (String(gr[9]  || "").split("|")[1] || "").trim() : (String(gr[4] || "").split("|")[1] || "").trim(),
                district: isNam ? String(gr[10] || "") : String(gr[5] || ""),
              },
              cafe:     cafe,
              meetTime: String(gr[22] || ""),
            };
            found = true;
            break;
          }
          if (!found) result = { status: "not_found" };
        }
      }
    }

    // ── matchConfirm: User đồng ý hoặc từ chối gặp mặt ───────────
    else if (action === "matchConfirm") {
      var mcPhone     = normPhone(e.parameter.phone     || "");
      var mcCode      = String(e.parameter.matchCode    || "");
      var mcDecision  = String(e.parameter.decision     || ""); // "ok" | "no"
      if (!mcPhone || !mcCode || !mcDecision) {
        result = { status: "error", message: "Thiếu phone/matchCode/decision" };
      } else {
        var ss_mc = SpreadsheetApp.getActiveSpreadsheet();
        var mcSheet = ss_mc.getSheetByName("GhepDoi_Data");
        if (!mcSheet) { result = { status: "error", message: "Chưa có GhepDoi_Data" }; }
        else {
          var mcData = mcSheet.getDataRange().getValues();
          var mcFound = false;
          for (var mci = 1; mci < mcData.length; mci++) {
            if (String(mcData[mci][1]) !== mcCode) continue;
            var mcIsNam = normPhone(String(mcData[mci][2])) === mcPhone;
            var mcIsNu  = normPhone(String(mcData[mci][7])) === mcPhone;
            if (!mcIsNam && !mcIsNu) { result = { status: "error", message: "SĐT không khớp" }; mcFound = true; break; }
            var mcRow = mci + 1;
            var mcLabel = mcDecision === "ok" ? "✅ Đồng ý" : "❌ Từ chối";
            mcSheet.getRange(mcRow, mcIsNam ? 16 : 17).setValue(mcLabel); // P=16 hoặc Q=17
            mcSheet.getRange(mcRow, 25).setValue(new Date().toLocaleString("vi-VN"));

            var upd = mcSheet.getRange(mcRow, 1, 1, 25).getValues()[0];
            var namOK = String(upd[15]).includes("Đồng ý");
            var nuOK  = String(upd[16]).includes("Đồng ý");

            if (mcDecision === "no") {
              mcSheet.getRange(mcRow, 15).setValue("❌ Có bên từ chối");
              // Reset match_status về 2 cho người từ chối
              updateUser(mcPhone, { match_status: 2, matchedWith: "", matchPhone: "", matchScore: "" });
              // Thông báo bên kia
              var otherPhoneMC = mcIsNam ? normPhone(String(mcData[mci][7])) : normPhone(String(mcData[mci][2]));
              pushNotification(otherPhoneMC, "🌱 Chưa phù hợp lần này", "Đối phương chưa sẵn sàng. Nối Duyên sẽ sớm tìm ứng viên mới phù hợp hơn cho bạn!", "match");
              result = { status: "ok", result: "one_rejected" };
            } else if (namOK && nuOK) {
              mcSheet.getRange(mcRow, 15).setValue("🎉 Cả 2 đồng ý — Chờ thanh toán");
              // Tính phí còn lại
              var pkgNam = String(upd[6] || ""), pkgNu = String(upd[11] || "");
              var feeNamMC = _calcFee(pkgNam), feeNuMC = _calcFee(pkgNu);
              // Push thông báo yêu cầu thanh toán
              pushNotification(normPhone(String(upd[2])), "🎉 Đối phương cũng đồng ý!", "Tuyệt vời! Vào app > Hành Trình Duyên để hoàn tất thanh toán " + feeNamMC.toLocaleString() + "đ và xác nhận buổi hẹn.", "match");
              pushNotification(normPhone(String(upd[7])), "🎉 Đối phương cũng đồng ý!", "Tuyệt vời! Vào app > Hành Trình Duyên để hoàn tất thanh toán " + feeNuMC.toLocaleString() + "đ và xác nhận buổi hẹn.", "match");
              result = { status: "ok", result: "both_agreed", feeNam: feeNamMC, feeNu: feeNuMC };
            } else {
              var waitName = mcIsNam ? String(upd[3]) : String(upd[8]);
              mcSheet.getRange(mcRow, 15).setValue("⏳ " + waitName + " đã đồng ý — chờ đối phương");
              result = { status: "ok", result: "waiting_other_side" };
            }
            SpreadsheetApp.flush();
            mcFound = true;
            break;
          }
          if (!mcFound) result = { status: "error", message: "Không tìm thấy matchCode: " + mcCode };
        }
      }
    }

    // ── matchPayRequest: User báo đã chuyển khoản 50% còn lại ─────
    else if (action === "matchPayRequest") {
      var mpPhone = normPhone(e.parameter.phone || "");
      var mpCode  = String(e.parameter.matchCode || "");
      if (!mpPhone || !mpCode) { result = { status: "error", message: "Thiếu phone/matchCode" }; }
      else {
        var ss_mp = SpreadsheetApp.getActiveSpreadsheet();
        var mpSheet = ss_mp.getSheetByName("GhepDoi_Data");
        if (!mpSheet) { result = { status: "error", message: "Chưa có GhepDoi_Data" }; }
        else {
          var mpData = mpSheet.getDataRange().getValues();
          var mpFound = false;
          for (var mpi = 1; mpi < mpData.length; mpi++) {
            if (String(mpData[mpi][1]) !== mpCode) continue;
            var mpIsNam = normPhone(String(mpData[mpi][2])) === mpPhone;
            var mpIsNu  = normPhone(String(mpData[mpi][7])) === mpPhone;
            if (!mpIsNam && !mpIsNu) { result = { status: "error", message: "SĐT không khớp" }; mpFound = true; break; }
            var mpRow = mpi + 1;
            var colPay = mpIsNam ? 18 : 19; // R=18 Nam, S=19 Nữ (1-indexed)

            // Ghi "pending" vào cột R hoặc S (nằm trong Data Validation: FALSE/pending/Nam|Nữ Đã TT 50%)
            // Admin sẽ đổi từ "pending" → "Nam/Nữ Đã TT 50%" sau khi xác nhận CK
            mpSheet.getRange(mpRow, colPay).setValue("pending");
            mpSheet.getRange(mpRow, 15).setValue("⏳ Chờ admin xác nhận thanh toán");

            // Ghi chú vào cột X để admin dễ nhận biết
            var mpNowStr = new Date().toLocaleString("vi-VN");
            var mpWhoLabel = mpIsNam ? "Nam" : "Nữ";
            var mpName = mpIsNam ? String(mpData[mpi][3]) : String(mpData[mpi][8]);
            var mpPkg  = mpIsNam ? String(mpData[mpi][6]) : String(mpData[mpi][11]);
            var mpFee  = _calcFee(mpPkg);
            var mpNoteCell = String(mpSheet.getRange(mpRow, 24).getValue() || "");
            mpSheet.getRange(mpRow, 24).setValue(mpNoteCell + "[" + mpWhoLabel + " đã báo CK " + mpNowStr + " — " + mpFee.toLocaleString("vi-VN") + "đ — chờ xác nhận]");
            mpSheet.getRange(mpRow, 25).setValue(mpNowStr);

            // Ghi vào TopupRequest_log để admin thấy
            var trSheet2 = ss_mp.getSheetByName("TopupRequest_log");
            if (!trSheet2) { trSheet2 = ss_mp.insertSheet("TopupRequest_log"); trSheet2.appendRow(["id","userPhone","name","amount","bonus","note","status","matchCode"]); }
            trSheet2.appendRow(["TR" + Date.now(), mpPhone, mpName, mpFee, 0, "Phí 50% còn lại - " + mpCode, "Chờ duyệt", mpCode]);

            SpreadsheetApp.flush();
            pushNotification(mpPhone, "⏳ Đã ghi nhận chuyển khoản", "Admin sẽ xác nhận trong vòng 24h. Lịch hẹn sẽ được setup ngay sau khi xác nhận.", "match");
            result = { status: "ok", message: "Đã ghi nhận. Admin xác nhận trong 24h." };
            mpFound = true;
            break;
          }
          if (!mpFound) result = { status: "error", message: "Không tìm thấy matchCode: " + mpCode };
        }
      }
    }

    else {
      result = { status: "error", message: "Action không hợp lệ: " + action };
    }

  } catch (err) {
    result = { status: "error", message: err.toString() };
  }

  // JSONP response (bypass CORS cho Duyên App)
  if (callback) {
    return ContentService
      .createTextOutput(callback + "(" + JSON.stringify(result) + ")")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}


// ══════════════════════════════════════════════════════
// doPost — Nhận data từ noiduyen.vn / Telegram Bot
// ══════════════════════════════════════════════════════

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    // ── TỪ NOIDUYEN.VN: Form đo duyên / đăng ký gói ──
    if (data.source === "do-duyen-form" || data.source === "register-form") {
      var userData = {
        phone:          data.phone || "",
        name:           data.name || "",
        gender:         data.gender || "",
        dob:            data.birthday || "",
        birthTime:      data.birthTime || "",
        email:          data.email || "",
        note:           data.note || "",
        canChi:         data.canChi || "",
        menh:           data.menh || "",
        cungHoangDao:   data.cungHoangDao || "",
        lifePathNumber: data.lifePathNumber || "",
        numType:        data.numType || "",
        hopMenh:        data.hopMenh || "",
        numMatch:       data.numMatch || "",
        duyenScore:     data.duyenScore || "",
        tuViSummary:    data.tuViSummary || "",
        source:         data.source,
        package:        data.package || "",
        status:         data.status || "Mới",
        type:           "customer",
        referralCode:   data.referralCode || ""
      };

      var result = upsertUser(userData);
      return ContentService
        .createTextOutput(JSON.stringify(result))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ BOT: Cập nhật trạng thái thanh toán ──
    if (data.action === "update_status") {
      var phone = data.phone;
      var updates = {};

      if (data.type === "payment") {
        updates.status = "Đã thanh toán";
        updates.isPaidND = "true";
        if (!data.match_status) updates.match_status = 2;
        if (data.package) updates.package = normalizePackage(data.package);
      } else if (data.type === "package") {
        updates.package = normalizePackage(data.package);
      }

      if (phone) {
        var upResult = updateUser(phone, updates);
        // Nếu thanh toán → cộng coin theo gói
        if (data.type === "payment") {
          var pkgName = data.package;
          // Nếu không truyền package, đọc từ Sheet
          if (!pkgName) {
            var existUser = findUserByPhone(phone);
            if (existUser) pkgName = existUser.user.package;
          }
          var bonus = packageToCoins(pkgName);
          if (bonus > 0) {
            var found = findUserByPhone(phone);
            if (found) {
              var newBal = (Number(found.user.coins) || 0) + bonus;
              updateUser(phone, { coins: newBal });
              logTransaction(phone, "earn", bonus, newBal, "Thanh toán gói " + normalizePackage(pkgName), "admin");
            }
          }
        }
        return ContentService.createTextOutput(JSON.stringify(upResult)).setMimeType(ContentService.MimeType.JSON);
      }
      return ContentService.createTextOutput(JSON.stringify({ status: "error", message: "Thiếu SĐT" })).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ APP: Lưu yêu cầu nạp coin ──
    if (data.action === "saveTopupRequest") {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var trSheet = ss.getSheetByName("TopupRequest_log");
      if (!trSheet) {
        trSheet = ss.insertSheet("TopupRequest_log");
        trSheet.appendRow(["id", "userPhone", "amount", "price", "status", "createdAt", "approvedAt", "approvedBy", "note"]);
      }
      var reqId = "TR" + Date.now();
      var totalCoins = (Number(data.coins) || 0) + (Number(data.bonus) || 0);
      trSheet.appendRow([reqId, data.phone || "", totalCoins, Number(data.price) || 0, "Chờ duyệt", now(), "", "", data.label || ""]);
      return ContentService.createTextOutput(JSON.stringify({ status: "ok", requestId: reqId })).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ ADMIN: Duyệt yêu cầu nạp coin (cộng 1 lần duy nhất) ──
    if (data.action === "approveTopup") {
      var ss2 = SpreadsheetApp.getActiveSpreadsheet();
      var trSheet2 = ss2.getSheetByName("TopupRequest_log");
      if (!trSheet2) return ContentService.createTextOutput(JSON.stringify({ status: "error", message: "Sheet không tồn tại" })).setMimeType(ContentService.MimeType.JSON);

      var trData = trSheet2.getDataRange().getValues();
      var trHeaders = trData[0];
      var idCol = trHeaders.indexOf("requestId");
      var statusCol = trHeaders.indexOf("status");
      var phoneCol = trHeaders.indexOf("phone");
      var coinsCol = trHeaders.indexOf("coins");
      var bonusCol = trHeaders.indexOf("bonus");
      var labelCol = trHeaders.indexOf("label");
      var approvedAtCol = trHeaders.indexOf("approvedAt");
      var approvedByCol = trHeaders.indexOf("approvedBy");

      for (var r = 1; r < trData.length; r++) {
        if (String(trData[r][idCol]) === String(data.requestId)) {
          // Kiểm tra đã duyệt chưa — chỉ cộng 1 lần
          if (String(trData[r][statusCol]) === "Đã duyệt") {
            return ContentService.createTextOutput(JSON.stringify({ status: "error", message: "Đã duyệt trước đó" })).setMimeType(ContentService.MimeType.JSON);
          }
          // Cập nhật trạng thái
          trSheet2.getRange(r + 1, statusCol + 1).setValue("Đã duyệt");
          if (approvedAtCol >= 0) trSheet2.getRange(r + 1, approvedAtCol + 1).setValue(now());
          if (approvedByCol >= 0) trSheet2.getRange(r + 1, approvedByCol + 1).setValue(data.approvedBy || "admin");

          // Cộng coin cho user
          var trPhone = String(trData[r][phoneCol]);
          var trCoins = Number(trData[r][coinsCol]) + Number(trData[r][bonusCol]);
          var trLabel = String(trData[r][labelCol]);
          var trUser = findUserByPhone(trPhone);
          if (trUser) {
            var trNewBal = (Number(trUser.user.coins) || 0) + trCoins;
            updateUser(trPhone, { coins: trNewBal });
            logTransaction(trPhone, "earn", trCoins, trNewBal, "Nạp coin: " + trLabel, "admin");
          }
          return ContentService.createTextOutput(JSON.stringify({ status: "ok", coinsAdded: trCoins })).setMimeType(ContentService.MimeType.JSON);
        }
      }
      return ContentService.createTextOutput(JSON.stringify({ status: "error", message: "Không tìm thấy request" })).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ BOT: Cập nhật match_status ──
    if (data.action === "update_match") {
      var matchUpdates = {
        match_status: data.match_status || 2
      };
      if (data.matchedWith) matchUpdates.matchedWith = data.matchedWith;
      if (data.matchPhone) matchUpdates.matchPhone = data.matchPhone;
      if (data.matchScore) matchUpdates.matchScore = data.matchScore;

      var mResult = data.phone ? updateUser(data.phone, matchUpdates) : { status: "error" };
      return ContentService.createTextOutput(JSON.stringify(mResult)).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ BOT: Lưu admin note / chat_id ──
    if (data.action === "save_chat_id" || data.action === "update_admin_note" || data.action === "link_user_session") {
      var found2 = data.phone ? findUserByPhone(data.phone) : null;
      if (found2) {
        var currentNote = String(found2.user.adminNote || "");
        var newNote = currentNote;
        if (data.chatId) {
          var tag = "[TG:" + data.chatId + "]";
          if (newNote.indexOf("[TG:") === -1) newNote = (newNote ? newNote + " " : "") + tag;
        }
        if (data.note) newNote = (newNote ? newNote + " | " : "") + data.note;
        updateUser(data.phone, { adminNote: newNote });
        return ContentService.createTextOutput(JSON.stringify({ status: "ok", note: newNote })).setMimeType(ContentService.MimeType.JSON);
      }
      return ContentService.createTextOutput(JSON.stringify({ status: "not_found" })).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ DUYÊN APP: Lấy user by phone (POST fallback) ──
    if (data.action === "get_user_by_phone") {
      var foundUser = findUserByPhone(data.phone);
      if (foundUser) {
        return ContentService.createTextOutput(JSON.stringify({ status: "found", user: foundUser.user })).setMimeType(ContentService.MimeType.JSON);
      }
      return ContentService.createTextOutput(JSON.stringify({ status: "not_found" })).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ DUYÊN APP: Log coin tx ──
    if (data.action === "logTx") {
      var txPhone = normPhone(data.userPhone || data.phone || "");
      var txType = data.type || "earn";
      var txAmount = Math.abs(Number(data.amount) || 0);
      var txNote = data.note || "";
      // Tính balanceAfter từ Sheet để đảm bảo đúng
      var txUser = txPhone ? findUserByPhone(txPhone) : null;
      var txOldBal = txUser ? (Number(txUser.user.coins) || 0) : 0;
      var txNewBal;
      if (txType === "earn") {
        txNewBal = txOldBal + txAmount;
        if (txUser) updateUser(txPhone, { coins: txNewBal });
        logTransaction(txPhone, "earn", txAmount, txNewBal, txNote, "app");
        pushNotification(txPhone, "💰 Cộng " + txAmount + " Duyên Coin!", txNote + " — Số dư hiện tại: " + txNewBal + " coin.", "earn");
      } else {
        txNewBal = txOldBal - txAmount;
        if (txUser) updateUser(txPhone, { coins: txNewBal });
        logTransaction(txPhone, "spend", -txAmount, txNewBal, txNote, "app");
        pushNotification(txPhone, "🛒 Trừ " + txAmount + " Duyên Coin", txNote + " — Số dư hiện tại: " + txNewBal + " coin.", "spend");
      }
      return ContentService.createTextOutput(JSON.stringify({ status: "ok", balanceAfter: txNewBal })).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ DUYÊN APP: Save checkin ──
    if (data.action === "save_checkin") {
      var ciPhone = normPhone(data.phone || "");
      var ciAmount = Number(data.coin) || 1;
      var ciUser = ciPhone ? findUserByPhone(ciPhone) : null;
      var ciOldBal = ciUser ? (Number(ciUser.user.coins) || 0) : 0;
      var ciNewBal = ciOldBal + ciAmount;
      // Cập nhật số dư trong KhachHang_data
      if (ciUser) updateUser(ciPhone, { coins: ciNewBal });
      logTransaction(ciPhone, "earn", ciAmount, ciNewBal, "Điểm danh hàng ngày", "app");
      pushNotification(ciPhone, "📅 Điểm danh thành công!", "Bạn đã điểm danh hôm nay và nhận được +" + ciAmount + " Duyên Coin. Tích lũy mỗi ngày để mở những phần quà đặc biệt! 🎁", "checkin");
      return ContentService.createTextOutput(JSON.stringify({ status: "ok", balanceAfter: ciNewBal })).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ DUYÊN CARD: Claim deal ──
    if (data.action === "claim_deal") {
      logTransaction(data.userId || data.phone || "unknown", "spend", 0, 0, "Claim voucher: " + (data.partner || "") + " - " + (data.code || ""), "duyencard");
      return ContentService.createTextOutput(JSON.stringify({ status: "ok" })).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ DUYÊN CARD: Verify user ──
    if (data.action === "verify_user") {
      var vFound = findUserByPhone(data.phone);
      if (vFound) {
        var isPaid = vFound.user.isPaidND === true || vFound.user.isPaidND === "true";
        if (isPaid) return ContentService.createTextOutput(JSON.stringify({ status: "success", name: vFound.user.name })).setMimeType(ContentService.MimeType.JSON);
        return ContentService.createTextOutput(JSON.stringify({ status: "not_paid" })).setMimeType(ContentService.MimeType.JSON);
      }
      return ContentService.createTextOutput(JSON.stringify({ status: "not_found" })).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ PARTNER FORM (noiduyen.vn) ──
    if (data.action === "submit_partner") {
      var pSheet = getDoiTacSheet();
      pSheet.appendRow([
        data.phone || "", data.partner || "", "", data.category || "",
        data.desc || "", data.discount || "", "", "", "", "",
        "", "", "", "", "", "Chờ duyệt", now()
      ]);
      return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
    }

    // ── TỪ DUYÊN APP: Lưu đơn hàng mới ──
    if (data.action === "saveOrder") {
      var soPhone = data.phone;
      var soOrder = data.order || {};
      if (!soPhone || !soOrder.id) {
        return ContentService.createTextOutput(JSON.stringify({ status: "error", message: "Thiếu phone hoặc order.id" })).setMimeType(ContentService.MimeType.JSON);
      } else {
        var saveOrderResult = saveOrder(soPhone, soOrder);
        // Push notification cập nhật hành trình đơn hàng
        if (saveOrderResult.status === "ok") {
          var orderTypeLabel = soOrder.type === "box" ? "Duyên Box" : soOrder.type === "redeem" ? "Đổi quà" : "Mua hàng";
          var orderStatus = soOrder.status || "Đang xử lý";
          pushNotification(soPhone,
            "📦 Cập nhật đơn #" + soOrder.id,
            orderTypeLabel + " — Trạng thái: " + orderStatus + ". Duyên sẽ thông báo khi có cập nhật mới.",
            "order"
          );
        }
        return ContentService.createTextOutput(JSON.stringify(saveOrderResult)).setMimeType(ContentService.MimeType.JSON);
      }
    }

    // ── TỪ DUYÊN APP: Xác nhận địa chỉ đơn hàng ──
    if (data.action === "confirmOrderAddr") {
      var caPhone = data.phone;
      var caOrderId = data.orderId;
      var caShip = data.ship || {};
      if (!caPhone || !caOrderId) {
        return ContentService.createTextOutput(JSON.stringify({ status: "error", message: "Thiếu phone hoặc orderId" })).setMimeType(ContentService.MimeType.JSON);
      } else {
        var confirmResult = confirmOrderAddress(caPhone, caOrderId, caShip);
        return ContentService.createTextOutput(JSON.stringify(confirmResult)).setMimeType(ContentService.MimeType.JSON);
      }
    }

    // ── FALLBACK: Data từ noiduyen.vn không có source rõ ràng ──
    // (Trường hợp form cũ gửi trực tiếp không có action/source)
    if (data.phone || data.name) {
      var fallbackResult = upsertUser({
        phone:          data.phone || "",
        name:           data.name || "",
        gender:         data.gender || "",
        dob:            data.birthday || data.dob || "",
        birthTime:      data.birthTime || "",
        email:          data.email || "",
        note:           data.note || "",
        canChi:         data.canChi || "",
        menh:           data.menh || "",
        cungHoangDao:   data.cungHoangDao || "",
        lifePathNumber: data.lifePathNumber || "",
        numType:        data.numType || "",
        hopMenh:        data.hopMenh || "",
        numMatch:       data.numMatch || "",
        duyenScore:     data.duyenScore || "",
        tuViSummary:    data.tuViSummary || "",
        source:         data.source || "web",
        package:        data.package || "",
        status:         data.status || "Mới",
        type:           "customer",
        referralCode:   data.referralCode || ""
      });
      return ContentService.createTextOutput(JSON.stringify(fallbackResult)).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({ status: "ok", message: "No matching action" })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    Logger.log("doPost error: " + error.toString());
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: error.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}

// ═══════════════════════════════════════════════════════════════════
// DUYÊN GAS — PHẦN BỔ SUNG v5.1 (THÊM VÀO CUỐI FILE, KHÔNG SỬA GÌ CŨ)
// ═══════════════════════════════════════════════════════════════════
//
// Thêm 3 tính năng mới:
//   1. Orders_log  — Sheet mới lưu đơn hàng từ Duyên App
//   2. getUser     — Trả về {coins, orders, coinHist, matchStatus, isPaidND}
//   3. saveOrder   — Duyên App lưu đơn hàng mới lên Sheet
//   4. confirmOrderAddr — Xác nhận/cập nhật địa chỉ đơn quà tặng
//
// SAU KHI PASTE VÀO CUỐI FILE, cần thêm 2 dòng vào đầu try{} trong doGet():
//
//   var extResult = doGet_extensions(e, action, callback);
//   if (extResult !== null) return extResult;
//
// (Đặt ngay TRƯỚC dòng: if (action === "login" || action === "get_user") { )
// ═══════════════════════════════════════════════════════════════════


// ══════════════════════════════════════════════════════
// ORDERS LOG SHEET — Lưu đơn hàng từ Duyên App
// ══════════════════════════════════════════════════════

var ORDERS_HEADERS = [
  "orderId",          // ID đơn hàng (1000, 2000, 4000...)
  "userPhone",        // SĐT khách
  "date",             // Ngày tạo (dd/MM/yyyy)
  "type",             // purchase / redeem / box
  "items",            // JSON array [{name, qty, price}]
  "status",           // Đang xử lý / Đang chuẩn bị / Hoàn thành / Đã huỷ
  "shipName",         // Tên người nhận (chỉ purchase/redeem)
  "shipPhone",        // SĐT người nhận (chỉ purchase/redeem)
  "shipAddr",         // Địa chỉ đầy đủ (chỉ purchase/redeem)
  "shipCity",         // Tỉnh/TP (chỉ purchase/redeem)
  "shipDistrict",     // Quận/Huyện (chỉ purchase/redeem)
  "shipWard",         // Phường/Xã (chỉ purchase/redeem)
  "addressConfirmed", // true / false
  "coin",             // Coin đã tiêu (purchase/redeem)
  "coinReward",       // Coin thưởng khi giao thành công (purchase) — 0 cho redeem/box
  "total",            // Tổng tiền (VNĐ)
  "note",             // Ghi chú
  "createdAt",        // ISO timestamp
  "updatedAt"         // ISO timestamp
];

function getOrdersSheet() {
  return getOrCreateSheet("Orders_log", ORDERS_HEADERS);
}

// Thêm vào setupAllSheets nếu muốn tạo trước:
// Gọi thủ công: setupOrdersSheet()
function setupOrdersSheet() {
  getOrdersSheet();
  Logger.log("✅ Đã tạo Orders_log sheet");
}

// Test: Ghi 1 đơn hàng test vào Orders_log
function testSaveOrder() {
  Logger.log("🧪 Testing saveOrder...");
  try {
    var testOrder = {
      id: "TEST_" + new Date().getTime(),
      date: new Date().toLocaleDateString("vi-VN"),
      type: "purchase",
      items: [{name: "Test Item", qty: 1, price: 100000}],
      status: "Đang xử lý",
      ship: {
        name: "Test User",
        phone: "0912345678",
        addr: "123 Test St",
        city: "TP HCM",
        district: "Q1",
        ward: "P1"
      },
      coin: 10,
      total: 100000,
      note: "Test order"
    };
    Logger.log("📦 Test order object: " + JSON.stringify(testOrder));
    var result = saveOrder("0912345678", testOrder);
    Logger.log("✅ Result: " + JSON.stringify(result));
    Logger.log("✅ Ghi test order xong — kiểm tra Orders_log sheet");
  } catch (err) {
    Logger.log("❌ testSaveOrder ERROR: " + err.toString());
  }
}


// ══════════════════════════════════════════════════════
// LẤY ORDERS CỦA USER TỪ SHEET
// ══════════════════════════════════════════════════════

function getOrdersByPhone(phone) {
  var sheet = getOrdersSheet();
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];

  var headers   = data[0];
  var phoneNorm = normPhone(phone);
  var orders    = [];

  for (var i = 1; i < data.length; i++) {
    var row      = data[i];
    var phoneIdx = headers.indexOf("userPhone");
    if (normPhone(String(row[phoneIdx])) !== phoneNorm) continue;

    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      if (headers[j]) obj[headers[j]] = row[j];
    }

    // Parse items JSON string → array
    try {
      if (typeof obj.items === "string" && obj.items) {
        obj.items = JSON.parse(obj.items);
      }
    } catch (e) {
      obj.items = [];
    }

    // Build ship object (cấu trúc giống app)
    obj.ship = {
      name:     obj.shipName     || "",
      phone:    obj.shipPhone    || "",
      addr:     obj.shipAddr     || "",
      city:     obj.shipCity     || "",
      district: obj.shipDistrict || "",
      ward:     obj.shipWard     || ""
    };

    // Normalize types
    obj.id               = obj.orderId;
    obj.addressConfirmed = (obj.addressConfirmed === true || obj.addressConfirmed === "true");
    obj.coin             = Number(obj.coin)  || 0;
    obj.total            = Number(obj.total) || 0;

    orders.push(obj);
  }

  // Sắp xếp mới nhất lên đầu
  orders.sort(function(a, b) {
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

  return orders;
}


// ══════════════════════════════════════════════════════
// LẤY COIN HISTORY TỪ TRANSACTION_LOG
// ══════════════════════════════════════════════════════

function getCoinHistByPhone(phone) {
  var sheet = getTxSheet();
  var data  = sheet.getDataRange().getValues();
  if (data.length < 2) return [];

  var headers   = data[0];
  var phoneNorm = normPhone(phone);
  var hist      = [];

  var tsIdx     = headers.indexOf("timestamp");
  var phoneIdx  = headers.indexOf("phone");
  var typeIdx   = headers.indexOf("type");
  var amountIdx = headers.indexOf("amount");
  var noteIdx   = headers.indexOf("note");

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (normPhone(String(row[phoneIdx])) !== phoneNorm) continue;

    var ts      = row[tsIdx];
    var dateStr = ts ? new Date(ts).toLocaleDateString("vi-VN") : "";

    hist.push({
      date:   dateStr,
      desc:   row[noteIdx]   || "",
      amount: Number(row[amountIdx]) || 0,
      type:   row[typeIdx]   || "earn"
    });
  }

  // Mới nhất lên đầu (Transaction_log append từ trên xuống)
  hist.reverse();
  return hist;
}


// ══════════════════════════════════════════════════════
// LƯU ĐƠN HÀNG MỚI TỪ APP
// ══════════════════════════════════════════════════════

function saveOrder(phone, order) {
  try {
    Logger.log("🔧 saveOrder START: phone=" + phone + ", order type=" + typeof order);

    // Defensive checks
    if (!phone) {
      Logger.log("❌ Lỗi: phone không hợp lệ");
      return { status: "error", message: "Phone không hợp lệ" };
    }
    if (!order) {
      Logger.log("❌ Lỗi: order undefined");
      return { status: "error", message: "Order undefined" };
    }
    if (!order.id) {
      Logger.log("❌ Lỗi: order.id undefined");
      return { status: "error", message: "Order.id undefined" };
    }

    Logger.log("🔧 saveOrder START: phone=" + phone + ", orderId=" + order.id);

    var sheet   = getOrdersSheet();
    Logger.log("📋 Sheet lấy được: " + sheet.getName());

    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn() || ORDERS_HEADERS.length).getValues()[0];
    Logger.log("🔢 Headers count: " + headers.length);

    // ✅ KIỂM TRA DUPLICATE: nếu orderId đã tồn tại thì update, không thêm mới
    var data = sheet.getDataRange().getValues();
    var existingRowIdx = -1;
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] == order.id) {
        existingRowIdx = i + 1; // Row index (1-based)
        break;
      }
    }

    var ship    = order.ship || {};
    var itemsStr = "";

    try { itemsStr = JSON.stringify(order.items || []); } catch (e) {}

    var row = [];
    for (var j = 0; j < headers.length; j++) {
      var h = headers[j];
      switch (h) {
        case "orderId":          row.push(order.id       || ""); break;
        case "userPhone":        row.push(normPhone(phone));     break;
        case "date":             row.push(order.date     || ""); break;
        case "type":             row.push(order.type     || "purchase"); break;
        case "items":            row.push(itemsStr);             break;
        case "status":           row.push(order.status   || "Đang xử lý"); break;
        // ✅ CHỈ LƯU ADDRESS CHO PURCHASE & REDEEM (box không lưu địa chỉ)
        case "shipName":         row.push((order.type === "box" ? "" : (ship.name || ""))); break;
        case "shipPhone":        row.push((order.type === "box" ? "" : (ship.phone || ""))); break;
        case "shipAddr":         row.push((order.type === "box" ? "" : (ship.addr || ""))); break;
        case "shipCity":         row.push((order.type === "box" ? "" : (ship.city || ""))); break;
        case "shipDistrict":     row.push((order.type === "box" ? "" : (ship.district || ""))); break;
        case "shipWard":         row.push((order.type === "box" ? "" : (ship.ward || ""))); break;
        case "addressConfirmed": row.push(order.addressConfirmed ? "true" : "false"); break;
        case "coin":             row.push(order.coin     || 0);  break;
        case "coinReward":       row.push(order.coinReward || 0); break;
        case "total":            row.push(order.total    || 0);  break;
        case "note":             row.push(order.note     || ""); break;
        case "createdAt":        row.push(now());                break;
        case "updatedAt":        row.push(now());                break;
        default:                 row.push("");
      }
    }

    Logger.log("📝 Row values count: " + row.length);

    if (existingRowIdx > 0) {
      // ✅ UPDATE: đơn hàng đã tồn tại, cập nhật row hiện có
      // Nếu là BOX, preserve địa chỉ cũ (đã set bởi confirmOrderAddr)
      if (order.type === "box") {
        var existingRow = data[existingRowIdx - 1];
        var shipNameIdx = headers.indexOf("shipName");
        var shipPhoneIdx = headers.indexOf("shipPhone");
        var shipAddrIdx = headers.indexOf("shipAddr");
        var shipCityIdx = headers.indexOf("shipCity");
        var shipDistrictIdx = headers.indexOf("shipDistrict");
        var shipWardIdx = headers.indexOf("shipWard");

        if (shipNameIdx >= 0) row[shipNameIdx] = existingRow[shipNameIdx] || "";
        if (shipPhoneIdx >= 0) row[shipPhoneIdx] = existingRow[shipPhoneIdx] || "";
        if (shipAddrIdx >= 0) row[shipAddrIdx] = existingRow[shipAddrIdx] || "";
        if (shipCityIdx >= 0) row[shipCityIdx] = existingRow[shipCityIdx] || "";
        if (shipDistrictIdx >= 0) row[shipDistrictIdx] = existingRow[shipDistrictIdx] || "";
        if (shipWardIdx >= 0) row[shipWardIdx] = existingRow[shipWardIdx] || "";
      }
      sheet.getRange(existingRowIdx, 1, 1, row.length).setValues([row]);
      Logger.log("🔄 saveOrder UPDATE: Cập nhật đơn #" + order.id + " (row " + existingRowIdx + ")");
    } else {
      // ✅ INSERT: đơn hàng mới
      sheet.appendRow(row);
      Logger.log("➕ saveOrder INSERT: Thêm đơn mới #" + order.id);
    }

    SpreadsheetApp.flush();
    Logger.log("💾 saveOrder SUCCESS: Lưu đơn #" + order.id + " cho " + phone);
    return { status: "ok", message: "Đã lưu đơn #" + order.id };

  } catch (err) {
    Logger.log("❌ saveOrder ERROR: " + err.toString());
    return { status: "error", message: err.toString() };
  }
}


// ══════════════════════════════════════════════════════
// XÁC NHẬN ĐỊA CHỈ ĐƠN QUÀ TẶNG
// ══════════════════════════════════════════════════════

function confirmOrderAddress(phone, orderId, ship) {
  var sheet     = getOrdersSheet();
  var data      = sheet.getDataRange().getValues();
  if (data.length < 2) return { status: "error", message: "Sheet trống" };

  var headers   = data[0];
  var phoneNorm = normPhone(phone);
  var orderIdStr = String(orderId);

  var phoneIdx = headers.indexOf("userPhone");
  var orderIdx = headers.indexOf("orderId");

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (normPhone(String(row[phoneIdx])) !== phoneNorm) continue;
    if (String(row[orderIdx])            !== orderIdStr) continue;

    // Tìm thấy — cập nhật ship fields
    var updates = {
      "shipName":         ship.name      || "",
      "shipPhone":        ship.phone     || "",
      "shipAddr":         ship.addr      || "",
      "shipCity":         ship.city      || "",
      "shipDistrict":     ship.district  || "",
      "shipWard":         ship.ward      || "",
      "addressConfirmed": "true",
      "updatedAt":        now()
    };

    for (var k in updates) {
      var ci = headers.indexOf(k);
      if (ci >= 0) sheet.getRange(i + 1, ci + 1).setValue(updates[k]);
    }

    SpreadsheetApp.flush();
    pushNotification(phone, "✅ Đã xác nhận địa chỉ đơn #" + orderId, "Duyên đã ghi nhận địa chỉ giao hàng của bạn. Đơn hàng sẽ được chuẩn bị sớm nhé!", "order");
    return { status: "ok", message: "Đã xác nhận địa chỉ đơn #" + orderId };
  }

  return { status: "not_found", message: "Không tìm thấy đơn #" + orderId + " của SĐT " + phone };
}

// ══════════════════════════════════════════════════════
// doGet_extensions — Hàm mở rộng cho doGet() gốc
//
// CÁCH TÍCH HỢP:
// Thêm 2 dòng này vào ĐẦU khối try{} trong doGet() gốc,
// ngay TRƯỚC dòng: if (action === "login" || action === "get_user") {
//
//   var extResult = doGet_extensions(e, action, callback);
//   if (extResult !== null) return extResult;
//
// ══════════════════════════════════════════════════════

function doGet_extensions(e, action, callback) {
  var result = null;

  // ─────────────────────────────────────────────────────
  // getUser — Sync toàn bộ dữ liệu về App sau khi login
  // App gọi: sheetCall({ action: "getUser", phone: "..." })
  // Trả về: { status, coins, matchStatus, isPaidND, package,
  //           matchedWith, matchPhone, matchScore,
  //           orders: [...], coinHist: [...] }
  // ─────────────────────────────────────────────────────
  if (action === "getUser") {
    var phone = e.parameter.phone;
    if (!phone) {
      result = { status: "error", message: "Thiếu SĐT" };
    } else {
      var found = findUserByPhone(phone);
      if (!found) {
        result = { status: "not_found" };
      } else {
        var u = found.user;

        // Map match_status số → string cho App
        var msMap = { 0: null, 1: "pending", 2: "confirmed", 3: "waiting", 4: "matched", 5: "meeting" };
        var matchStatusStr = msMap[Number(u.match_status)] || null;

        var orders   = getOrdersByPhone(phone);
        var coinHist = getCoinHistByPhone(phone);

        result = {
          status:      "ok",
          coins:       Number(u.coins) || 0,
          match_status: Number(u.match_status) || 0,
          matchStatus: matchStatusStr,
          userStatus:  u.status || "",
          isPaidND:    (u.isPaidND === true || u.isPaidND === "true" || Number(u.match_status) >= 2),
          package:     u.package      || "",
          matchedWith: u.matchedWith  || "",
          matchPhone:  u.matchPhone   || "",
          matchScore:  u.matchScore   || "",
          orders:      orders,
          coinHist:    coinHist
        };
      }
    }
  }

  // ─────────────────────────────────────────────────────
  // saveOrder — Lưu đơn hàng mới từ App lên Sheet
  // App gọi: sheetCall({ action: "saveOrder", phone, order: {...} })
  // ─────────────────────────────────────────────────────
  else if (action === "saveOrder") {
    var soPhone = e.parameter.phone;
    var soOrder = {};
    var soParseErr = null;
    try { soOrder = JSON.parse(e.parameter.order || "{}"); } catch (err) {
      soParseErr = err.toString();
      Logger.log("❌ saveOrder doGet: JSON.parse thất bại — raw=" + String(e.parameter.order).slice(0, 300) + " err=" + soParseErr);
    }

    if (soParseErr) {
      result = { status: "error", message: "JSON parse thất bại: " + soParseErr };
    } else if (!soPhone || !soOrder.id) {
      result = { status: "error", message: "Thiếu phone hoặc order.id" };
    } else {
      result = saveOrder(soPhone, soOrder);
    }
  }

  // ─────────────────────────────────────────────────────
  // confirmOrderAddr — Xác nhận địa chỉ đơn quà tặng
  // App gọi: sheetCall({ action: "confirmOrderAddr", phone, orderId, ship: {...} })
  // ─────────────────────────────────────────────────────
  else if (action === "confirmOrderAddr") {
    var caPhone   = e.parameter.phone;
    var caOrderId = e.parameter.orderId;
    var caShip    = {};
    try { caShip = JSON.parse(e.parameter.ship || "{}"); } catch (err) {}

    if (!caPhone || !caOrderId) {
      result = { status: "error", message: "Thiếu phone hoặc orderId" };
    } else {
      result = confirmOrderAddress(caPhone, caOrderId, caShip);
    }
  }

  // ─────────────────────────────────────────────────────
  // save_checkin — Điểm danh hàng ngày từ App
  // App gọi: sheetCall({ action: "save_checkin", phone, coin: 1 })
  // ─────────────────────────────────────────────────────
  else if (action === "save_checkin") {
    var ciPhone = normPhone(e.parameter.phone || "");
    var ciAmount = Number(e.parameter.coin) || 1;
    var ciUser = ciPhone ? findUserByPhone(ciPhone) : null;
    var ciOldBal = ciUser ? (Number(ciUser.user.coins) || 0) : 0;
    var ciNewBal = ciOldBal + ciAmount;
    // Cập nhật số dư trong KhachHang_data
    if (ciUser) updateUser(ciPhone, { coins: ciNewBal });
    logTransaction(ciPhone, "earn", ciAmount, ciNewBal, "Điểm danh hàng ngày", "app");
    pushNotification(ciPhone, "📅 Điểm danh thành công!", "Bạn đã điểm danh hôm nay và nhận được +" + ciAmount + " Duyên Coin. Tích lũy mỗi ngày để mở những phần quà đặc biệt! 🎁", "checkin");
    result = { status: "ok", balanceAfter: ciNewBal };
  }

  // Trả null → doGet() gốc tiếp tục xử lý các action cũ
  if (result === null) return null;

  if (callback) {
    return ContentService
      .createTextOutput(callback + "(" + JSON.stringify(result) + ")")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

// ══════════════════════════════════════════════════════
// onEdit — Admin sửa Sheet → code tự xử lý
// KhachHang_data: đổi status → set match_status=2
// TopupRequest_log: đổi status → cộng coin
// ══════════════════════════════════════════════════════

function onEdit(e) {
  try {
    var sheet = e.range.getSheet();
    var name = sheet.getName();
    var row = e.range.getRow();
    var col = e.range.getColumn();
    var val = String(e.range.getValue()).trim();
    if (row <= 1) return;

    var h = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

    // ── KhachHang_data: status → "Đã thanh toán" → match_status=2 + cộng coin + thông báo ──
    if (name === "KhachHang_data" && col === h.indexOf("status") + 1) {
      if (val.indexOf("thanh toán") !== -1 || val.indexOf("Thanh Toán") !== -1 || val.indexOf("Thanh toán") !== -1) {
        var msC = h.indexOf("match_status") + 1;
        var phC = h.indexOf("phone") + 1;
        var pkC = h.indexOf("package") + 1;
        var coC = h.indexOf("coins") + 1;
        var paidC = h.indexOf("isPaidND") + 1;
        var phoneKH = String(sheet.getRange(row, phC).getValue()).trim();

        if (msC > 0 && Number(sheet.getRange(row, msC).getValue()) < 2) {
          sheet.getRange(row, msC).setValue(2);
          if (paidC > 0) sheet.getRange(row, paidC).setValue("true");

          // Cộng coin theo gói
          var pkgKH = String(sheet.getRange(row, pkC).getValue()).trim();
          var bonusKH = packageToCoins(pkgKH);
          if (bonusKH > 0 && phoneKH && coC > 0) {
            var oldC = Number(sheet.getRange(row, coC).getValue()) || 0;
            var newC = oldC + bonusKH;
            sheet.getRange(row, coC).setValue(newC);
            logTransaction(phoneKH, "earn", bonusKH, newC, "Thanh toán gói " + normalizePackage(pkgKH), "admin");
            pushNotification(phoneKH, "💳 Thanh toán thành công!", "Bạn đã đăng ký gói " + normalizePackage(pkgKH) + " thành công, được Duyên cộng +" + bonusKH + " coin vào ví. Vào Duyên Box xem quà tặng ngay nhé! 🎁", "payment");
          } else if (phoneKH) {
            pushNotification(phoneKH, "✅ Thanh toán đã được xác nhận", "Gói " + normalizePackage(pkgKH) + " đã kích hoạt. Chuyên viên sẽ bắt đầu tìm người hợp mệnh cho bạn.", "payment");
          }
        }
      }
    }

    // ── KhachHang_data: admin đổi match_status (3/4/5) → thông báo hành trình ──
    if (name === "KhachHang_data" && col === h.indexOf("match_status") + 1) {
      var newMS = Number(val) || 0;
      var phMS = String(sheet.getRange(row, h.indexOf("phone") + 1).getValue()).trim();
      if (phMS) {
        if (newMS === 3) pushNotification(phMS, "🔍 Đang sàng lọc hồ sơ", "Chuyên viên Tử Vi đang tìm người hợp mệnh nhất cho bạn. Sẽ thông báo ngay khi có kết quả!", "match");
        else if (newMS === 4) pushNotification(phMS, "💕 Duyên đã tìm thấy người phù hợp!", "Có 1 ứng viên độ hợp >85% đang chờ bạn. Xem thông tin chi tiết trong Hành Trình Nối Duyên ngay!", "match");
        else if (newMS === 5) pushNotification(phMS, "📅 Đã chốt lịch hẹn!", "Buổi hẹn hò đã được sắp xếp. Kiểm tra thời gian và địa điểm trong app nhé!", "match");
      }
    }

    // ── TopupRequest_log: status → "Đã duyệt" → cộng coin + thông báo ──
    if (name === "TopupRequest_log" && col === h.indexOf("status") + 1 && val === "Đã duyệt") {
      var pC = h.indexOf("userPhone");
      if (pC < 0) pC = h.indexOf("phone");
      var aC = h.indexOf("amount");
      if (aC < 0) aC = h.indexOf("coins");

      if (pC >= 0 && aC >= 0) {
        var phone = String(sheet.getRange(row, pC + 1).getValue()).trim();
        var amount = Number(sheet.getRange(row, aC + 1).getValue()) || 0;
        var bC = h.indexOf("bonus");
        if (bC >= 0) amount += Number(sheet.getRange(row, bC + 1).getValue()) || 0;
        var aaC = h.indexOf("approvedAt");
        if (aaC >= 0) sheet.getRange(row, aaC + 1).setValue(now());

        if (phone && amount > 0) {
          var u = findUserByPhone(phone);
          if (u) {
            var nb = (Number(u.user.coins) || 0) + amount;
            updateUser(phone, { coins: nb });
            logTransaction(phone, "earn", amount, nb, "Nạp coin (admin duyệt)", "admin");
            pushNotification(phone, "💰 Nạp coin thành công!", "Bạn đã nạp +" + amount + " coin vào ví. Vào Duyên Box đang có nhiều phần quà hấp dẫn lắm nè! 🎁", "topup");
          }
        }
      }
    }

    // ── GhepDoi_Data: Admin tick "Nam Dat TT 50%" / "Nu Da TT 50%" → check ca 2 da TT → set ms=5 ──
    if (name === "GhepDoi_Data" && (col === 18 || col === 19)) {
      var okNam = "Nam \u0110\u00e3 TT 50%";
      var okNu  = "N\u1eef \u0110\u00e3 TT 50%";
      if (val === okNam || val === okNu) {
        var gdRow2 = sheet.getRange(row, 1, 1, 25).getValues()[0];
        var namPaid2 = String(gdRow2[17]); // R
        var nuPaid2  = String(gdRow2[18]); // S
        var namDone  = (namPaid2 === okNam);
        var nuDone   = (nuPaid2  === okNu);
        var gdCode   = String(gdRow2[1]);
        var gdPNam   = normPhone(String(gdRow2[2]));
        var gdPNu    = normPhone(String(gdRow2[7]));
        var gdTNam   = String(gdRow2[3]);
        var gdTNu    = String(gdRow2[8]);
        var gdCafe2  = String(gdRow2[19]);
        var gdAddr2  = String(gdRow2[20]);
        var gdMeet2  = String(gdRow2[22]);
        var gdScore2 = String(gdRow2[12]);

        if (namDone && nuDone) {
          // Ca 2 da TT → set match_status = 5
          updateUser(gdPNam, { match_status: 5, matchedWith: gdTNu,  matchPhone: gdPNu,  matchScore: gdScore2 });
          updateUser(gdPNu,  { match_status: 5, matchedWith: gdTNam, matchPhone: gdPNam, matchScore: gdScore2 });
          sheet.getRange(row, 15).setValue("Cả 2 đã TT — Hẹn đã xác nhận");
          sheet.getRange(row, 25).setValue(new Date().toLocaleString("vi-VN"));
          pushNotification(gdPNam, "🎊 Buổi hẹn đã được xác nhận!", "☕ " + gdCafe2 + " | 📍 " + gdAddr2 + " | ⏰ " + gdMeet2 + " | Đối phương: " + gdTNu, "match");
          pushNotification(gdPNu,  "🎊 Buổi hẹn đã được xác nhận!", "☕ " + gdCafe2 + " | 📍 " + gdAddr2 + " | ⏰ " + gdMeet2 + " | Đối phương: " + gdTNam, "match");
          SpreadsheetApp.flush();
          Logger.log("[" + gdCode + "] Ca 2 da TT → match_status=5");
        } else {
          // Chi 1 ben
          sheet.getRange(row, 15).setValue("⏳ 1 bên đã TT — chờ bên còn lại");
          var paidPN = (col === 18) ? gdPNam : gdPNu;
          pushNotification(paidPN, "✅ Đã xác nhận thanh toán", "Đang chờ đối phương hoàn tất để chốt lịch hẹn.", "match");
          SpreadsheetApp.flush();
        }
      }
    }

    // ── Orders_log: admin đổi status đơn hàng → thông báo hành trình đơn ──
    if (name === "Orders_log" && col === h.indexOf("status") + 1) {
      var orderPhone = h.indexOf("userPhone");
      var orderIdCol = h.indexOf("orderId");
      var orderTypeCol = h.indexOf("type");
      if (orderPhone >= 0 && orderIdCol >= 0) {
        var oPhone = String(sheet.getRange(row, orderPhone + 1).getValue()).trim();
        var oId = String(sheet.getRange(row, orderIdCol + 1).getValue()).trim();
        var oType = orderTypeCol >= 0 ? String(sheet.getRange(row, orderTypeCol + 1).getValue()).trim() : "purchase";
        var oTypeLabel = oType === "box" ? "Duyên Box" : oType === "redeem" ? "Đổi quà" : "Đơn hàng";
        if (oPhone) {
          var statusMsgMap = {
            "Đang xử lý":    { title: "📦 " + oTypeLabel + " #" + oId + " đang xử lý",  msg: "Đơn hàng của bạn đang được xử lý. Duyên sẽ thông báo ngay khi chuẩn bị xong!" },
            "Đang chuẩn bị": { title: "🎁 " + oTypeLabel + " #" + oId + " đang chuẩn bị", msg: "Chúng mình đang đóng gói quà cho bạn cẩn thận. Sắp giao hàng rồi nhé!" },
            "Đang giao":     { title: "🚚 " + oTypeLabel + " #" + oId + " đang giao",    msg: "Đơn hàng đang trên đường đến với bạn. Chuẩn bị đón nhận nhé! 🎉" },
            "Hoàn thành":    { title: "✅ " + oTypeLabel + " #" + oId + " hoàn thành",   msg: "Đơn hàng đã giao thành công! Cảm ơn bạn đã tin tưởng Duyên 💕" },
            "Đã huỷ":        { title: "❌ " + oTypeLabel + " #" + oId + " đã huỷ",       msg: "Đơn hàng đã bị huỷ. Nếu cần hỗ trợ, hãy liên hệ Duyên nhé!" }
          };
          var sMsg = statusMsgMap[val];
          if (sMsg) {
            pushNotification(oPhone, sMsg.title, sMsg.msg, "order");
          } else {
            pushNotification(oPhone, "📦 Cập nhật " + oTypeLabel + " #" + oId, "Trạng thái đơn hàng đã cập nhật: " + val, "order");
          }
        }
      }
    }

  } catch (err) {
    Logger.log("onEdit: " + err);
  }
}


// ══════════════════════════════════════════════════════
// getAppConfig — Trả config động cho app (đọc từ Config_data)
// ══════════════════════════════════════════════════════
function getAppConfig() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Config_data");
    if (!sheet) { setupConfig(); sheet = ss.getSheetByName("Config_data"); }

    var data = sheet.getDataRange().getValues();
    var config = {};
    // Mỗi dòng: [key, value] — value là JSON hoặc text
    for (var i = 1; i < data.length; i++) {
      var key = String(data[i][0]).trim();
      var val = data[i][1];
      if (!key) continue;
      var sval = String(val).trim();
      // Thử parse JSON nếu bắt đầu bằng [ hoặc {
      if (sval.charAt(0) === "[" || sval.charAt(0) === "{") {
        try { config[key] = JSON.parse(sval); } catch (err) { config[key] = sval; }
      } else {
        config[key] = sval;
      }
    }
    return { status: "ok", config: config };
  } catch (err) {
    return { status: "error", message: err.toString(), config: {} };
  }
}

// ══════════════════════════════════════════════════════
// setupConfig — Tạo sheet Config_data với giá trị mặc định
// Chạy 1 lần để khởi tạo
// ══════════════════════════════════════════════════════
function setupConfig() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Config_data");
  if (sheet) { ss.deleteSheet(sheet); }
  sheet = ss.insertSheet("Config_data");
  sheet.appendRow(["key", "value", "ghi_chu"]);

  var rows = [
    ["appVersion", "1.0.0", "Tăng số này khi deploy bản mới → app tự reload"],
    ["bank", JSON.stringify({ name: "LE VIET HUNG", bank: "Vietcombank", number: "0261003491045" }), "Thông tin chuyển khoản"],
    ["coinPacks", JSON.stringify([
      { coins: 50, price: 100000, bonus: 0, label: "Gói Thử" },
      { coins: 130, price: 200000, bonus: 30, label: "Phổ biến", popular: true },
      { coins: 350, price: 500000, bonus: 100, label: "Tiết kiệm" },
      { coins: 800, price: 1000000, bonus: 300, label: "VIP", best: true }
    ]), "Các gói nạp coin"],
    ["banners", JSON.stringify([
      { title: "Mở Duyên Box", sub: "Hộp quà bất ngờ — Trúng quà xịn!", emoji: "🎁" },
      { title: "Nạp Coin — Bonus đến 37%", sub: "Càng nạp nhiều, bonus càng lớn", emoji: "🪙" },
      { title: "500+ Đối Tác Ưu Đãi", sub: "Dùng coin nhận giảm giá mọi nơi", emoji: "💳" }
    ]), "Banner quảng cáo trên trang chủ"],
    ["ndPackages", JSON.stringify([
      { name: "Gói Khám Phá", price: 95000, fullPrice: 190000, bonus: 20, code: "KP", desc: "Xem lá số Tử Vi + ghép đôi thực tế 1 lần (>80%)" },
      { name: "Gói Nối Duyên Combo", price: 245000, fullPrice: 490000, bonus: 50, code: "CB", desc: "Gồm Khám Phá + buổi hẹn trọn gói + Duyên Card" },
      { name: "Gói VIP Premium", price: 995000, fullPrice: 1990000, bonus: 250, code: "PR", desc: "Ghép ưu tiên 3 lần/tháng + chuyên gia 1-1 + VIP" }
    ]), "Gói Nối Duyên (thanh toán 50%)"],
    ["boxes", JSON.stringify([
      { id: "basic", name: "Duyên Box Mini", cost: 30, emoji: "📦", tagline: "Món quà nhỏ, niềm vui lớn" },
      { id: "love", name: "Duyên Box Yêu Thương", cost: 80, emoji: "🎁", popular: true, tagline: "Hộp quà bất ngờ cho đôi lứa" },
      { id: "vip", name: "Duyên Box VIP", cost: 200, emoji: "✨", tagline: "Trải nghiệm sang trọng" },
      { id: "svip", name: "Duyên Box Siêu VIP", cost: 500, emoji: "💎", tagline: "Chỉ dành cho người đặc biệt" }
    ]), "Danh sách Duyên Box"]
  ];
  rows.forEach(function (r) { sheet.appendRow(r); });
  sheet.setColumnWidth(2, 500);
  Logger.log("✅ Đã tạo Config_data với giá trị mặc định");
}

// ══════════════════════════════════════════════════════
// pushNotification — Ghi thông báo cho user
// ══════════════════════════════════════════════════════
function pushNotification(phone, title, message, type) {
  try {
    if (!phone) return;
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var nSheet = ss.getSheetByName("Notification_log");
    if (!nSheet) {
      nSheet = ss.insertSheet("Notification_log");
      nSheet.appendRow(["id", "phone", "title", "message", "type", "createdAt", "read"]);
    }
    nSheet.appendRow(["NOTI" + Date.now() + Math.floor(Math.random() * 1000), phone, title, message, type || "info", now(), "false"]);
  } catch (err) {
    Logger.log("pushNotification: " + err);
  }
}
// ── Helper: Tính phí 50% còn lại theo gói
function _calcFee(pkg) {
  var p = (pkg || "").toLowerCase();
  if (p.indexOf("premium") >= 0 || p.indexOf("1990") >= 0) return 995000;
  if (p.indexOf("combo")   >= 0 || p.indexOf("490")  >= 0) return 245000;
  return 395000; // Goi Kham Pha: 95k con lai + 300k setup
}