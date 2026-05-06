"""
NỐI DUYÊN BOT — Telegram Bot API
Tự động gửi tử vi chi tiết + menu lựa chọn cho khách hàng
Không dùng tài khoản cá nhân (Telethon)
"""
import os, re, time, requests, asyncio
from pathlib import Path
from datetime import datetime
from dotenv import load_dotenv
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, CommandHandler, CallbackQueryHandler, MessageHandler, filters, ContextTypes

# --- CẤU HÌNH ---
_env_path = Path(__file__).parent / ".env"
load_dotenv(dotenv_path=_env_path, override=True)

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "8639306353:AAFVwFEku8apvyrVSlXBn42qfbQTjwJrX3s")
WEB_APP_URL = os.getenv("WEB_APP_URL", "https://script.google.com/macros/s/AKfycby5l8lfkJS_uKYYiOMgjy5ax7_qt_-IKYnoxw8FHx-mr39NVXllHKtdJxTt2WP8DCqdrw/exec")

# Theo dõi row đã gửi tử vi — tránh gửi lặp
sent_rows: set = set()

# ═══════════════════════════════════════════
# GOOGLE SHEET API
# ═══════════════════════════════════════════

def api_get_leads():
    try:
        res = requests.get(f"{WEB_APP_URL}?action=get_leads", timeout=15)
        data = res.json()
        return data if isinstance(data, list) else []
    except Exception as e:
        print(f"❌ Lỗi get_leads: {e}")
        return []

def api_update_admin_note(row_index, note):
    try:
        requests.post(WEB_APP_URL, json={"action": "update_admin_note", "rowIndex": row_index, "note": note}, timeout=10)
    except Exception as e:
        print(f"❌ Lỗi update_note: {e}")

def api_update_payment(phone=None, chat_id=None):
    try:
        payload = {"action": "update_status", "type": "payment"}
        if phone: payload["phone"] = phone
        if chat_id: payload["chatId"] = str(chat_id)
        requests.post(WEB_APP_URL, json=payload, timeout=10)
    except Exception as e:
        print(f"❌ Lỗi update_payment: {e}")

def api_save_chat_id(phone, chat_id):
    try:
        requests.post(WEB_APP_URL, json={"action": "save_chat_id", "phone": phone, "chatId": str(chat_id)}, timeout=10)
    except Exception as e:
        print(f"❌ Lỗi save_chat_id: {e}")

# ═══════════════════════════════════════════
# MENU KEYBOARD
# ═══════════════════════════════════════════

def main_menu_keyboard():
    return InlineKeyboardMarkup([
        [InlineKeyboardButton("💰 Bảng giá 3 gói", callback_data="pricing"),
         InlineKeyboardButton("❓ Quy trình ghép đôi", callback_data="process")],
        [InlineKeyboardButton("💳 Thanh toán", callback_data="payment"),
         InlineKeyboardButton("🌹 Về Nối Duyên", callback_data="about")],
    ])

def payment_menu_keyboard():
    return InlineKeyboardMarkup([
        [InlineKeyboardButton("🧧 Gói Khám Phá — 95K cọc", callback_data="pay_190")],
        [InlineKeyboardButton("⭐ Gói Combo — 245K cọc", callback_data="pay_490")],
        [InlineKeyboardButton("💎 Gói Premium — 995K cọc", callback_data="pay_1990")],
        [InlineKeyboardButton("◀️ Quay lại Menu", callback_data="menu")],
    ])

def back_menu_keyboard():
    return InlineKeyboardMarkup([
        [InlineKeyboardButton("◀️ Quay lại Menu", callback_data="menu")],
    ])

# ═══════════════════════════════════════════
# NỘI DUNG TIN NHẮN
# ═══════════════════════════════════════════

def build_tuvi_message(row):
    """Tạo tin nhắn tử vi chi tiết chuyên nghiệp"""
    name = row.get("Họ Tên", "bạn")
    canChi = row.get("Can Chi", "—")
    menh = row.get("Mệnh", "—")
    cung = row.get("Cung Hoàng Đạo", "—")
    scd = row.get("Số Chủ Đạo", "—")
    kieu = row.get("Kiểu Người", "—")
    hopMenh = row.get("Hợp Mệnh", "—")
    hopSo = row.get("Hợp Số", "—")
    score = row.get("Điểm Duyên", "—")
    tomTat = row.get("Tóm Tắt Tử Vi", "")
    gender = str(row.get("Giới Tính", "")).lower()
    xh = "Anh" if "nam" in gender else "Chị"

    s = int(score) if str(score).isdigit() else 0
    if s >= 90: star = "⭐⭐⭐⭐⭐ XUẤT SẮC — Vận duyên cực vượng, rất dễ gặp tri kỷ!"
    elif s >= 80: star = "⭐⭐⭐⭐ RẤT TỐT — Duyên số tốt lành, chọn đúng người hợp mệnh là thành!"
    elif s >= 70: star = "⭐⭐⭐ TỐT — Duyên ổn định, cần tư vấn chọn đúng thời điểm."
    else: star = "⭐⭐ CẦN HỖ TRỢ — Nên được chuyên gia đồng hành."

    # Phân tích Ngũ Hành chi tiết (Đồng bộ với Web)
    tuvi_db = {
        "Kim": {
            "core": "Sắc sảo, quyết đoán và trọng nghĩa khí. Bạn có tiêu chuẩn rất cao trong tình yêu và không dễ dàng mở lòng với ai — nhưng khi đã yêu thì yêu trọn vẹn.",
            "loveStyle": "Yêu chậm nhưng chắc. Bạn quan sát kỹ trước khi tin tưởng, nhưng một khi đã quyết định thì gắn bó trọn vẹn.",
            "weakPoint": "Dễ xây tường bảo vệ quá cao, khiến người yêu cảm thấy bị giữ khoảng cách.",
            "luckyColors": "Trắng, Vàng kim, Bạc",
            "luckyNumbers": "1, 6, 7",
            "luckyDirection": "Tây & Tây Bắc",
            "partners": "1991, 1993, 1999, 2001, 2004, 2005"
        },
        "Mộc": {
            "core": "Giàu lòng vị tha, sáng tạo và thích sự bình yên. Bạn yêu bằng sự chân thành và bao dung vô điều kiện.",
            "loveStyle": "Yêu bằng cảm xúc và trực giác. Rất nhạy với những tín hiệu tinh tế trong tình yêu.",
            "weakPoint": "Đôi khi hy sinh bản thân quá nhiều dẫn đến kiệt sức cảm xúc.",
            "luckyColors": "Xanh lá, Xanh ngọc, Nâu đất",
            "luckyNumbers": "3, 4, 8",
            "luckyDirection": "Đông & Đông Nam",
            "partners": "1996, 1997, 1998, 2002, 2004, 2005"
        },
        "Thuỷ": {
            "core": "Linh hoạt, nhạy bén và có tâm hồn sâu sắc. Rất giỏi thấu hiểu và đồng cảm với người khác.",
            "loveStyle": "Yêu sâu sắc và đa chiều. Tìm kiếm sự đồng điệu thật sự ở tầng tâm hồn.",
            "weakPoint": "Dễ bị cuốn vào vòng xoáy cảm xúc tiêu cực hoặc overthinking.",
            "luckyColors": "Đen, Xanh navy, Tím",
            "luckyNumbers": "1, 6, 9",
            "luckyDirection": "Bắc & Đông Bắc",
            "partners": "1992, 1993, 1997, 1999, 2001, 2007"
        },
        "Hoả": {
            "core": "Nhiệt huyết, lôi cuốn và sống rất tình cảm. Sẵn sàng đốt cháy tất cả để bảo vệ người mình yêu.",
            "loveStyle": "Yêu hết lòng, hết nhiệt. Chủ động, lãng mạn và luôn tạo ra những khoảnh khắc đáng nhớ.",
            "weakPoint": "Cảm xúc đôi khi lấn át lý trí — dễ ra quyết định vội vàng khi đang tức giận.",
            "luckyColors": "Đỏ, Cam, Hồng",
            "luckyNumbers": "2, 7, 9",
            "luckyDirection": "Nam & Đông Nam",
            "partners": "1994, 1995, 1998, 2002, 2003, 2008"
        },
        "Thổ": {
            "core": "Chân thành, đáng tin cậy và rất chung thủy. Là bến đỗ bình yên nhất cho bất kỳ ai.",
            "loveStyle": "Yêu kiên định và trọn vẹn theo thời gian. Xây dựng mối quan hệ như xây nhà.",
            "weakPoint": "Đôi khi quá cứng nhắc với quan điểm của mình và khó thích nghi.",
            "luckyColors": "Vàng đất, Nâu, Be",
            "luckyNumbers": "2, 5, 8",
            "luckyDirection": "Tây Nam & Đông Bắc",
            "partners": "1990, 1991, 1996, 1997, 2001, 2003"
        }
    }
    
    # Mặc định lấy theo mệnh Thổ nếu không map được
    menh_clean = str(menh).strip().capitalize()
    if menh_clean not in tuvi_db:
        menh_clean = "Thổ"
        
    db_info = tuvi_db[menh_clean]

    msg = f"""🧧 {xh} {name} ơi! Đây là bản PHÂN TÍCH TỬ VI TÌNH DUYÊN chuyên sâu của {xh}:

━━━━━━━━━━━━━━━━━━━━━━━
🔮 LÁ SỐ ĐỊNH MỆNH
━━━━━━━━━━━━━━━━━━━━━━━
🌿 Bản Mệnh: {menh}
📅 Can Chi: {canChi}
♈ Hoàng Đạo: {cung}

━━━━━━━━━━━━━━━━━━━━━━━
💎 BẢN MỆNH & CÁ TÍNH
━━━━━━━━━━━━━━━━━━━━━━━
🎭 Cốt lõi: {db_info["core"]}

━━━━━━━━━━━━━━━━━━━━━━━
💗 PHONG CÁCH YÊU ĐƯƠNG
━━━━━━━━━━━━━━━━━━━━━━━
❤️ Cách yêu: {db_info["loveStyle"]}
⚡ Điểm mù: {db_info["weakPoint"]}

━━━━━━━━━━━━━━━━━━━━━━━
🍀 YẾU TỐ MAY MẮN
━━━━━━━━━━━━━━━━━━━━━━━
🎨 Màu sắc: {db_info["luckyColors"]}
🔢 Số hợp: {db_info["luckyNumbers"]}
🧭 Hướng: {db_info["luckyDirection"]}
💞 Năm sinh hợp: {db_info["partners"]}

━━━━━━━━━━━━━━━━━━━━━━━
✨ CHỈ SỐ DUYÊN SỐ: {score}/100
{star}
━━━━━━━━━━━━━━━━━━━━━━━

📖 Lời khuyên chuyên gia:
Với chỉ số duyên {score}/100, {xh} {name} đang ở giai đoạn rất thuận lợi để tìm kiếm nửa kia. Hệ thống Nối Duyên sẽ ưu tiên ghép {xh} với ứng viên hợp mệnh (Năm sinh: {db_info["partners"]}) — đảm bảo tương sinh tương hợp!

👇 Chọn mục bên dưới để tìm hiểu thêm:"""
    return msg

TEXT_PRICING = """💰 BẢNG GIÁ 3 GÓI NỐI DUYÊN
━━━━━━━━━━━━━━━━━━━━━━

1️⃣ GÓI KHÁM PHÁ — 190.000đ
✅ Phân tích Tử Vi & hợp mệnh chuyên sâu
✅ Ghép đôi 1 lần với ứng viên điểm cao nhất
✅ Tham gia cộng đồng 2.000+ thành viên
💳 Đặt cọc: chỉ 95.000đ

2️⃣ GÓI COMBO — 490.000đ ⭐ PHỔ BIẾN
✅ Toàn bộ gói Khám Phá
✅ 1 buổi hẹn Café lãng mạn do Nối Duyên setup
✅ Bàn riêng + hoa + nến + nước uống 2 người
✅ Duyên Card giảm giá 50+ địa điểm hẹn hò
💳 Đặt cọc: chỉ 245.000đ

3️⃣ GÓI PREMIUM — 1.990.000đ 💎
✅ Toàn bộ gói Combo
✅ Ghép đôi 3 lần/tháng trong 3 tháng
✅ Tư vấn hẹn hò 1-1 với chuyên gia
✅ Duyên Card VIP trọn đời
💳 Đặt cọc: chỉ 995.000đ

━━━━━━━━━━━━━━━━━━━━━━
🔥 70% khách chọn gói Combo vì hiệu quả nhất!
🌐 Chi tiết: noiduyen.vn/#pricing"""

TEXT_PROCESS = """❓ QUY TRÌNH GHÉP ĐÔI — NỐI DUYÊN
━━━━━━━━━━━━━━━━━━━━━━

Bước 1️⃣ ĐĂNG KÝ & ĐO DUYÊN (5 phút)
Điền ngày giờ sinh → Nhận phân tích Tử Vi ngay

Bước 2️⃣ ĐẶT CỌC 50%
Chuyển khoản → Hồ sơ được kích hoạt

Bước 3️⃣ PHÂN TÍCH & GHÉP ĐÔI (24-48h)
Đội ngũ so sánh 2.000+ hồ sơ → Tìm người hợp mệnh

Bước 4️⃣ NHẬN THÔNG TIN ĐỐI PHƯƠNG
Gửi hồ sơ qua Telegram: tên, năm sinh, mệnh, khu vực

Bước 5️⃣ HẸN GẶP (gói Combo & Premium)
Nối Duyên chọn quán Café & setup — bạn chỉ cần có mặt!

Bước 6️⃣ THANH TOÁN 50% CÒN LẠI
Sau buổi hẹn → hoàn tất. Không hài lòng → ghép tiếp!

━━━━━━━━━━━━━━━━━━━━━━
🔒 CAM KẾT: Hoàn tiền 100% nếu 30 ngày không ghép được!"""

TEXT_ABOUT = """🌹 VỀ NỐI DUYÊN — CHẮP CÁNH TÌNH DUYÊN
━━━━━━━━━━━━━━━━━━━━━━

Nối Duyên là dịch vụ ghép đôi dựa trên Tử Vi & Ngũ Hành, không phải app quẹt ngẫu nhiên.

📊 CON SỐ THỰC TẾ:
• 2.000+ thành viên đã tham gia
• 89% hài lòng sau buổi hẹn đầu tiên
• Nhiều cặp đôi đã tiến tới hôn nhân

🔮 THUẬT TOÁN GHÉP ĐÔI DỰA TRÊN:
1. Can Chi & Ngũ Hành — Tương sinh bản mệnh
2. Cung Hoàng Đạo — Hòa hợp tính cách
3. Thần Số Học — Định hướng cuộc đời
4. Vị trí & Sở thích — Thuận tiện thực tế

🔒 CAM KẾT:
✔ Chỉ đặt cọc 50% — an toàn, không rủi ro
✔ Hoàn tiền 100% nếu 30 ngày không ghép được
✔ Thông tin cá nhân bảo mật tuyệt đối

🌐 Website: noiduyen.vn
📞 Telegram: Nhắn trực tiếp tại đây!"""

def build_pay_text(pkg_name, price, deposit, name="bạn"):
    return f"""💳 THANH TOÁN — {pkg_name}
━━━━━━━━━━━━━━━━━━━━━━
💰 Giá gói: {price}
💳 Đặt cọc 50%: {deposit}

🏦 THÔNG TIN CHUYỂN KHOẢN:
• Ngân hàng: Vietcombank
• Số TK: 0261003491045
• Chủ TK: LE VIET HUNG
• Nội dung: NOIDUYEN [SĐT của bạn]

━━━━━━━━━━━━━━━━━━━━━━
✅ Sau khi chuyển xong, nhắn "Đã chuyển khoản" tại đây để xác nhận!

Nối Duyên sẽ kích hoạt hồ sơ và bắt đầu tìm ứng viên cho {name} trong vòng 24h! 🌹"""

TEXT_PAYMENT_SUCCESS = """✅ CẢM ƠN BẠN ĐÃ THANH TOÁN!
━━━━━━━━━━━━━━━━━━━━━━
Nối Duyên đã ghi nhận khoản cọc của bạn! 🎉

📋 CÁC BƯỚC TIẾP THEO:
1️⃣ Đội ngũ xác nhận CK trong 30 phút (giờ hành chính)
2️⃣ Bắt đầu phân tích & tìm ứng viên hợp mệnh
3️⃣ Kết quả ghép đôi gửi qua đây trong 24-48h

🌹 Hãy giữ thông báo Telegram để không bỏ lỡ nhé!
Chúc bạn sớm gặp được người "tâm đầu ý hợp"! ✨"""

# ═══════════════════════════════════════════
# HANDLERS
# ═══════════════════════════════════════════

async def cmd_start(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text(
        "🧧 Chào bạn! Mình là Bot Nối Duyên 💕\n\n"
        "Mình giúp bạn phân tích Tử Vi tình duyên & ghép đôi theo Ngũ Hành.\n\n"
        "👇 Chọn mục bên dưới để bắt đầu:",
        reply_markup=main_menu_keyboard()
    )

async def handle_callback(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()
    data = query.data

    if data == "menu":
        await query.edit_message_text("👇 Chọn mục bên dưới:", reply_markup=main_menu_keyboard())
    elif data == "pricing":
        await query.edit_message_text(TEXT_PRICING, reply_markup=InlineKeyboardMarkup([
            [InlineKeyboardButton("💳 Đăng ký & Thanh toán", callback_data="payment")],
            [InlineKeyboardButton("◀️ Quay lại Menu", callback_data="menu")],
        ]))
    elif data == "process":
        await query.edit_message_text(TEXT_PROCESS, reply_markup=back_menu_keyboard())
    elif data == "about":
        await query.edit_message_text(TEXT_ABOUT, reply_markup=back_menu_keyboard())
    elif data == "payment":
        await query.edit_message_text("💳 Chọn gói bạn muốn thanh toán:", reply_markup=payment_menu_keyboard())
    elif data == "pay_190":
        await query.edit_message_text(build_pay_text("GÓI KHÁM PHÁ", "190.000đ", "95.000đ"), reply_markup=back_menu_keyboard())
    elif data == "pay_490":
        await query.edit_message_text(build_pay_text("GÓI COMBO ⭐", "490.000đ", "245.000đ"), reply_markup=back_menu_keyboard())
    elif data == "pay_1990":
        await query.edit_message_text(build_pay_text("GÓI PREMIUM 💎", "1.990.000đ", "995.000đ"), reply_markup=back_menu_keyboard())

async def handle_message(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    """Xử lý tin nhắn tự do từ khách"""
    msg = (update.message.text or "").strip().lower()
    name = update.effective_user.first_name or "bạn"

    # Khách báo đã thanh toán
    if any(k in msg for k in ['đã ck', 'đã chuyển', 'ck xong', 'chuyển xong', 'đã thanh toán', 'xong rồi']):
        chat_id = update.effective_chat.id
        api_update_payment(chat_id=chat_id)
        await update.message.reply_text(TEXT_PAYMENT_SUCCESS, reply_markup=main_menu_keyboard())
        return

    # Mặc định: hiện menu
    await update.message.reply_text(
        f"Chào {name}! 🧧 Bạn đang quan tâm điều gì ạ?\n\n👇 Chọn mục bên dưới:",
        reply_markup=main_menu_keyboard()
    )

# ═══════════════════════════════════════════
# AUTO SEND TUVI — Quét lead mới & gửi tử vi
# ═══════════════════════════════════════════

async def auto_send_tuvi(ctx: ContextTypes.DEFAULT_TYPE):
    """Tự động gửi tử vi chi tiết cho lead mới có chat_id"""
    leads = api_get_leads()
    if not leads:
        return

    for row in leads:
        row_index = row.get("rowIndex")
        admin_note = str(row.get("Ghi Chú Admin", ""))
        phone_raw = str(row.get("SĐT (Telegram)", "")).replace("'", "").strip()

        # Bỏ qua nếu đã gửi hoặc đã xử lý
        if row_index in sent_rows:
            continue
        if "[Bot_TuVi]" in admin_note or "[Lỗi" in admin_note:
            continue
        if not phone_raw or len(phone_raw) < 9:
            continue

        # Chỉ gửi cho khách có Telegram chat_id (từ /start)
        # Vì bot API không thể gửi tin nhắn cho user chưa /start bot
        # Nên bot sẽ gửi qua webhook khi khách nhấn link Telegram từ website
        # Ở đây ta đánh dấu là đã xử lý để tránh lặp
        sent_rows.add(row_index)
        print(f"📋 Lead mới: {row.get('Họ Tên', '?')} ({phone_raw}) — Row {row_index}")

# ═══════════════════════════════════════════
# /start với SĐT — Gửi tử vi tự động
# ═══════════════════════════════════════════

async def cmd_start_with_phone(update: Update, ctx: ContextTypes.DEFAULT_TYPE):
    """Xử lý /start kèm SĐT từ website link (hỗ trợ _STAR flag)"""
    args = ctx.args
    if not args:
        await cmd_start(update, ctx)
        return

    raw_arg = args[0].strip()
    is_star = raw_arg.endswith("_STAR")
    user_phone = raw_arg[:-5] if is_star else raw_arg
    name = update.effective_user.first_name or "bạn"
    chat_id = update.effective_chat.id

    # Tìm trong Sheet
    leads = api_get_leads()
    found = None
    for row in leads:
        phone_val = ""
        for k, v in row.items():
            if "điện thoại" in k.lower() or "sđt" in k.lower() or "phone" in k.lower() or "telegram" in k.lower():
                phone_val = str(v)
                break
        sp = re.sub(r'\D', '', phone_val.replace("'", ""))
        cp = re.sub(r'\D', '', user_phone)
        if sp.lstrip('0') == cp.lstrip('0') and len(cp) >= 8:
            found = row
            break

    if not found:
        await update.message.reply_text(
            f"🧧 Chào {name}! Chưa tìm thấy hồ sơ với SĐT [{user_phone}].\n\n"
            f"👉 Vào website làm bài test Tử Vi miễn phí:\n🌐 noiduyen.vn\n\n"
            f"Điền form xong, nhấn lại link Telegram → kết quả hiện ngay! 🔮",
            reply_markup=main_menu_keyboard()
        )
        return

    admin_note = str(found.get("Ghi Chú Admin", ""))
    row_index = found.get("rowIndex")

    # Lưu chat_id lên Sheet (để dùng cho tính năng gửi tin nhắn chủ động sau này)
    api_save_chat_id(user_phone, chat_id)

    gender = str(found.get("Giới Tính", "")).lower()
    xh = "Anh" if "nam" in gender else "Chị"

    # Đã gửi tử vi rồi
    if "[Bot_TuVi]" in admin_note:
        if is_star:
            star_msg = (
                f"⭐ {xh} {name} đã bấm sao quan tâm!\n\n"
                f"🎁 ƯU ĐÃI RIÊNG DÀNH CHO {xh.upper()}:\n"
                f"• Ưu tiên ghép đôi trong 24h\n"
                f"• Phân tích tính cách nâng cao (miễn phí)\n"
                f"• Hỗ trợ chọn gói 1-1 từ chuyên gia\n\n"
                f"💳 Đặt cọc ngay để giữ suất ưu đãi:\n"
                f"• Gói Khám Phá: 95.000đ\n"
                f"• Gói Combo ⭐: 245.000đ  ← Phổ biến nhất!\n"
                f"• Gói Premium 💎: 995.000đ\n\n"
                f"🏦 Vietcombank — 0261003491045 — LE VIET HUNG\n"
                f"📝 Nội dung: NOIDUYEN {user_phone}\n\n"
                f"Sau khi chuyển xong nhắn 'Đã ck xong' tại đây nhé! 🌹"
            )
            await update.message.reply_text(star_msg, reply_markup=payment_menu_keyboard())
        else:
            await update.message.reply_text(
                f"🧧 Chào lại {name}! Kết quả Tử Vi đã gửi rồi nhé — xem lại tin phía trên.\n"
                f"Bạn cần hỏi thêm gì cứ nhắn mình! 👇",
                reply_markup=main_menu_keyboard()
            )
        return

    # Gửi tử vi chi tiết
    tuvi_msg = build_tuvi_message(found)
    await update.message.reply_text(tuvi_msg, reply_markup=main_menu_keyboard())

    # Nếu bấm sao → gửi thêm tin ưu đãi đặc biệt
    if is_star:
        star_msg = (
            f"\n⭐ {xh} vừa bấm SAO QUAN TÂM — Nối Duyên ưu tiên {xh} ngay!\n\n"
            f"🎁 Ưu đãi đặc biệt chỉ dành cho {xh}:\n"
            f"• Ghép đôi ưu tiên trong 24h (thay vì 48h)\n"
            f"• Tặng phân tích tính cách nâng cao trị giá 50K\n"
            f"• Tư vấn chọn gói 1-1 với chuyên gia (miễn phí)\n\n"
            f"👇 Chọn gói để đăng ký ngay:"
        )
        await update.message.reply_text(star_msg, reply_markup=payment_menu_keyboard())

    # Đánh dấu đã gửi trên Sheet
    new_note = (admin_note + " | " if admin_note else "") + "[Bot_TuVi]"
    api_update_admin_note(row_index, new_note)
    print(f"✅ Đã gửi tử vi cho {found.get('Họ Tên', '?')} ({user_phone}){' [STAR]' if is_star else ''}")

# ═══════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════

def main():
    print("🚀 Nối Duyên Bot đang khởi động...")
    print(f"   BOT_TOKEN : {BOT_TOKEN[:20]}...")
    print(f"   WEB_APP   : {WEB_APP_URL[:60]}...")

    app = Application.builder().token(BOT_TOKEN).build()

    # Handlers
    app.add_handler(CommandHandler("start", cmd_start_with_phone))
    app.add_handler(CallbackQueryHandler(handle_callback))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_message))

    print("✅ Bot đã sẵn sàng! Đang lắng nghe...")
    app.run_polling(allowed_updates=Update.ALL_TYPES)

if __name__ == '__main__':
    main()
