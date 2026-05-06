document.addEventListener('DOMContentLoaded', () => {
    // 1. Khởi tạo Telegram Mini App (nếu chạy trong Telegram)
    let tg = null;
    let userId = "WEB_USER_" + Math.floor(Math.random() * 10000);
    let isVerified = false;

    try {
        if (window.Telegram && window.Telegram.WebApp) {
            tg = window.Telegram.WebApp;
            tg.expand(); // Mở full màn hình

            if (tg.initDataUnsafe && tg.initDataUnsafe.user) {
                userId = "TG_" + tg.initDataUnsafe.user.id;
            }
        }
    } catch (e) {
        console.log("Not running inside Telegram");
    }
    const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycby5l8lfkJS_uKYYiOMgjy5ax7_qt_-IKYnoxw8FHx-mr39NVXllHKtdJxTt2WP8DCqdrw/exec';

    // --- MODAL QUẢN LÝ ---
    const verifyModal = document.getElementById('verification-modal');
    const voucherModal = document.getElementById('voucher-modal');
    const partnerModal = document.getElementById('partner-modal');

    let pendingDealClaim = null; // Lưu lại deal đang định lấy mã

    document.getElementById('close-verify-modal').addEventListener('click', () => {
        verifyModal.style.display = 'none';
        pendingDealClaim = null;
    });

    document.getElementById('close-voucher-modal').addEventListener('click', () => {
        voucherModal.style.display = 'none';
    });

    document.getElementById('close-partner-modal').addEventListener('click', () => {
        partnerModal.style.display = 'none';
    });

    document.getElementById('open-partner-modal').addEventListener('click', () => {
        partnerModal.style.display = 'flex';
    });

    // --- LOGIC XÁC THỰC (LOGIN) ---
    const btnLogin = document.getElementById('btn-login');
    const loginPhone = document.getElementById('login-phone');
    const loginError = document.getElementById('login-error');

    btnLogin.addEventListener('click', () => {
        const phone = loginPhone.value.trim();
        if (phone.length < 9) {
            loginError.textContent = "Vui lòng nhập SĐT hợp lệ!";
            loginError.style.display = 'block';
            return;
        }

        btnLogin.textContent = "Đang kiểm tra...";

        fetch(WEB_APP_URL, {
            method: 'POST',
            body: JSON.stringify({ action: 'verify_user', phone: phone })
        })
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    isVerified = true;
                    userId = "PHONE_" + phone;
                    document.getElementById('user-status').textContent = data.name.split(' ').pop();

                    verifyModal.style.display = 'none';
                    if (tg) tg.HapticFeedback.notificationOccurred('success');

                    // Mở modal lấy mã cho deal đang đợi
                    if (pendingDealClaim) {
                        openVoucherModal(pendingDealClaim.partner, pendingDealClaim.title);
                    }
                } else if (data.status === 'not_paid') {
                    loginError.textContent = "SĐT này đã đăng ký nhưng chưa thanh toán gói Nối Duyên!";
                    loginError.style.display = 'block';
                    btnLogin.textContent = "Xác Thực SĐT";
                    if (tg) tg.HapticFeedback.notificationOccurred('error');
                } else {
                    loginError.textContent = "Không tìm thấy SĐT này trong hệ thống. Vui lòng đăng ký trước!";
                    loginError.style.display = 'block';
                    btnLogin.textContent = "Xác Thực SĐT";
                    if (tg) tg.HapticFeedback.notificationOccurred('error');
                }
            })
            .catch(err => {
                loginError.textContent = "Lỗi kết nối máy chủ. Thử lại sau.";
                loginError.style.display = 'block';
                btnLogin.textContent = "Xác Thực SĐT";
            });
    });

    // 2. Mock Data (30 Deals for all categories)
    const mockDeals = [
        { id: 'deal1', partner: 'The Lover Café', title: 'Giảm 20% Tổng Bill Nước', desc: 'Không gian lãng mạn, yên tĩnh, phù hợp cho buổi hẹn hò đầu tiên.', category: 'cafe', img: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=500&q=80', discount: '-20%' },
        { id: 'deal2', partner: 'Steakhouse La Romance', title: 'Tặng 2 Ly Rượu Vang', desc: 'Tặng ngay 2 ly vang đỏ Chile khi gọi set menu Couple.', category: 'food', img: 'https://images.unsplash.com/photo-1544025162-811114215b22?auto=format&fit=crop&w=500&q=80', discount: 'Free Wine' },
        { id: 'deal3', partner: 'Rose & Love Florist', title: 'Giảm 15% Bó Hoa Hồng', desc: 'Giao hoa tận bàn hẹn hò, thiết kế theo yêu cầu riêng.', category: 'gift', img: 'https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=500&q=80', discount: '-15%' },
        { id: 'deal4', partner: 'Zen Spa Couple', title: 'Giảm 30% Massage Đôi', desc: 'Thư giãn cuối tuần cùng nhau với gói Massage 90 phút.', category: 'spa', img: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=500&q=80', discount: '-30%' },
        { id: 'deal5', partner: 'Da Lat Dream Hotel', title: 'Giảm 500K Tiền Phòng', desc: 'Giảm trực tiếp 500.000đ khi đặt phòng Deluxe hạng sang.', category: 'travel', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=500&q=80', discount: '-500K' },
        { id: 'deal6', partner: 'LovenJoy Store', title: 'Giảm 25% Đồ Chơi Tình Yêu', desc: 'Sản phẩm cao cấp, an toàn, hâm nóng tình cảm lứa đôi. Đóng gói bảo mật tuyệt đối.', category: 'love-product', img: 'https://images.unsplash.com/photo-1518192167132-21cface00c4b?auto=format&fit=crop&w=500&q=80', discount: '-25%' },
        { id: 'deal7', partner: 'Tơ Hồng Wedding', title: 'Giảm 2 Triệu Gói Chụp Ảnh', desc: 'Tặng kèm 1 ảnh cổng cao cấp khi book gói chụp Pre-Wedding.', category: 'wedding', img: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=500&q=80', discount: '-2Tr' },
        { id: 'deal8', partner: 'BabyCare Kids', title: 'Mua 1 Tặng 1 Đồ Chơi Bé', desc: 'Đồ chơi giáo dục cao cấp Montessori cho bé từ 1-3 tuổi.', category: 'kids', img: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=500&q=80', discount: 'M1T1' },
        { id: 'deal9', partner: 'Sunset Chill Rooftop', title: 'Tặng 1 Mocktail Trái Cây', desc: 'View ngắm trọn thành phố hoàng hôn, lý tưởng để tỏ tình.', category: 'cafe', img: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=500&q=80', discount: 'Free' },
        { id: 'deal10', partner: 'Phú Quốc Resort', title: 'Tặng Bữa Tối Bãi Biển', desc: 'Booking 3 đêm nhận ngay 1 bữa tối BBQ lãng mạn trên bãi biển.', category: 'travel', img: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=500&q=80', discount: 'Free Dinner' },
        { id: 'deal11', partner: 'Mộc Workshop', title: 'Giảm 10% Làm Gốm Đôi', desc: 'Trải nghiệm tự tay làm cốc gốm đôi lãng mạn cuối tuần.', category: 'cafe', img: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=500&q=80', discount: '-10%' },
        { id: 'deal12', partner: 'Sushi Hokkaido', title: 'Giảm 15% Menu Sashimi', desc: 'Không gian chuẩn Nhật Bản riêng tư, thưởng thức Sashimi tươi ngon.', category: 'food', img: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=500&q=80', discount: '-15%' },
        { id: 'deal13', partner: 'Liti Florist', title: 'Tặng Thiệp Thiết Kế', desc: 'Tặng thiệp thiết kế riêng trị giá 50k khi mua bó hoa từ 500k.', category: 'gift', img: 'https://images.unsplash.com/photo-1582737672288-03ab683b5d2e?auto=format&fit=crop&w=500&q=80', discount: 'Free' },
        { id: 'deal14', partner: 'Amore Beauty', title: 'Gội Đầu Dưỡng Sinh Đôi', desc: 'Gói chăm sóc tóc và massage vai gáy cho 2 người giảm 20%.', category: 'spa', img: 'https://images.unsplash.com/photo-1519824145371-29681801cd4e?auto=format&fit=crop&w=500&q=80', discount: '-20%' },
        { id: 'deal15', partner: 'Vinpearl Safari', title: 'Vé Combo Đôi Giảm 10%', desc: 'Vé tham quan Safari và vui chơi cho 2 người lớn.', category: 'travel', img: 'https://images.unsplash.com/photo-1534346808759-577e1dcf6905?auto=format&fit=crop&w=500&q=80', discount: '-10%' },
        { id: 'deal16', partner: 'Naughty Couple', title: 'Tặng Gel Bôi Trơn Durex', desc: 'Tặng ngay 1 gel bôi trơn khi mua combo Bao cao su gia đình.', category: 'love-product', img: 'https://images.unsplash.com/photo-1584305574647-0cc929a2bbde?auto=format&fit=crop&w=500&q=80', discount: 'Gift' },
        { id: 'deal17', partner: 'Thế Giới Nhẫn Cưới', title: 'Giảm 10% Cặp Nhẫn Kim Cương', desc: 'Ưu đãi cho cặp nhẫn cưới Platinum đính kim cương tự nhiên.', category: 'wedding', img: 'https://images.unsplash.com/photo-1605100804763-247f67b2828e?auto=format&fit=crop&w=500&q=80', discount: '-10%' },
        { id: 'deal18', partner: 'Con Cưng Bầu', title: 'Giảm 5% Sữa Bầu Mặc Định', desc: 'Giảm ngay 5% cho các dòng sữa bầu dinh dưỡng.', category: 'kids', img: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=500&q=80', discount: '-5%' },
        { id: 'deal19', partner: 'Acoustic Coffee', title: 'Free 1 Bài Hát Tỏ Tình', desc: 'Ban nhạc sẽ hát tặng bài hát bạn chọn để tỏ tình với người ấy.', category: 'cafe', img: 'https://images.unsplash.com/photo-1493225457124-a1a2a5ea3f42?auto=format&fit=crop&w=500&q=80', discount: 'Free' },
        { id: 'deal20', partner: 'El Gaucho Steak', title: 'Tặng 1 Bánh Kem Kỷ Niệm', desc: 'Set up bàn tiệc và tặng 1 bánh kem nhỏ kỷ niệm ngày yêu.', category: 'food', img: 'https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=500&q=80', discount: 'Free Cake' },
        { id: 'deal21', partner: 'Tiệm Bánh Mơ', title: 'Giảm 20% Bánh Sinh Nhật', desc: 'Bánh kem tạo hình riêng cho các cặp đôi.', category: 'gift', img: 'https://images.unsplash.com/photo-1562440499-64c9a111f713?auto=format&fit=crop&w=500&q=80', discount: '-20%' },
        { id: 'deal22', partner: 'Korean Jjimjilbang', title: 'Vé Cặp Đôi 299K', desc: 'Xông hơi chuẩn Hàn Quốc nguyên ngày, thư giãn cuối tuần.', category: 'spa', img: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=500&q=80', discount: '299K' },
        { id: 'deal23', partner: 'Sapa Eco Lodge', title: 'Giảm 300K/Đêm', desc: 'Khu nghỉ dưỡng sinh thái, hồ bơi vô cực ngắm thung lũng mây.', category: 'travel', img: 'https://images.unsplash.com/photo-1481540306169-2aee37947087?auto=format&fit=crop&w=500&q=80', discount: '-300K' },
        { id: 'deal24', partner: 'Victoria Secret', title: 'Giảm 10% Váy Ngủ', desc: 'Các mẫu váy ngủ quyến rũ, hâm nóng tình cảm lứa đôi.', category: 'love-product', img: 'https://images.unsplash.com/photo-1590736704728-f4730bb30770?auto=format&fit=crop&w=500&q=80', discount: '-10%' },
        { id: 'deal25', partner: 'Rạp Chiếu Phim CGV', title: 'Combo Bắp Nước 99K', desc: 'Combo My Combo cho 2 người khi mua 2 vé xem phim.', category: 'cafe', img: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=500&q=80', discount: '99K' },
        { id: 'deal26', partner: 'Tổ Ấm Xinh', title: 'Giảm 15% Chăn Ga Gối Đệm', desc: 'Mua bộ chăn ga gối đệm cho phòng cưới giảm ngay 15%.', category: 'wedding', img: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=500&q=80', discount: '-15%' },
        { id: 'deal27', partner: 'Nhi Đồng Hospital', title: 'Tặng Gói Khám Dinh Dưỡng', desc: 'Khi đăng ký gói tiêm chủng trọn gói cho bé.', category: 'kids', img: 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?auto=format&fit=crop&w=500&q=80', discount: 'Free' },
        { id: 'deal28', partner: 'The Pizza Company', title: 'Mua 1 Tặng 1 Pizza', desc: 'Áp dụng cho bánh cỡ vừa và lớn ngày thứ 3 và thứ 5.', category: 'food', img: 'https://images.unsplash.com/photo-1604381536136-df5313907953?auto=format&fit=crop&w=500&q=80', discount: 'M1T1' },
        { id: 'deal29', partner: 'Teddy Store', title: 'Giảm 50K Gấu Bông', desc: 'Gấu bông khổng lồ tặng nàng các dịp kỷ niệm.', category: 'gift', img: 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?auto=format&fit=crop&w=500&q=80', discount: '-50K' },
        { id: 'deal30', partner: 'Secret Game', title: 'Giảm 20% Boardgame Cặp Đôi', desc: 'Bộ bài Truth or Dare dành riêng cho các cặp đôi.', category: 'love-product', img: 'https://images.unsplash.com/photo-1611996575749-79a3a250f564?auto=format&fit=crop&w=500&q=80', discount: '-20%' }
    ];

    const dealsList = document.getElementById('deals-list');

    // Hàm render danh sách deal
    function renderDeals(category = 'all') {
        dealsList.innerHTML = '';

        const filteredDeals = category === 'all'
            ? mockDeals
            : mockDeals.filter(d => d.category === category);

        if (filteredDeals.length === 0) {
            dealsList.innerHTML = '<div style="text-align:center; padding: 40px; color: #868e96;">Chưa có ưu đãi trong mục này.</div>';
            return;
        }

        filteredDeals.forEach(deal => {
            const card = document.createElement('div');
            card.className = 'deal-card';
            card.innerHTML = `
                <div class="deal-img" style="background-image: url('${deal.img}')">
                    <span class="deal-badge">${deal.discount}</span>
                </div>
                <div class="deal-content">
                    <div class="deal-partner">${deal.partner}</div>
                    <h3 class="deal-title">${deal.title}</h3>
                    <p class="deal-desc">${deal.desc}</p>
                    <div class="deal-footer">
                        <button class="btn-claim" data-id="${deal.id}" data-partner="${deal.partner}" data-title="${deal.title}">Nhận Mã Ngay</button>
                    </div>
                </div>
            `;
            dealsList.appendChild(card);
        });

        // Gắn sự kiện click cho các nút "Nhận Mã"
        document.querySelectorAll('.btn-claim').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const partner = e.target.getAttribute('data-partner');
                const title = e.target.getAttribute('data-title');

                if (!isVerified) {
                    pendingDealClaim = { partner, title };
                    verifyModal.style.display = 'flex';
                } else {
                    openVoucherModal(partner, title);
                }
            });
        });
    }

    // 3. Xử lý logic Modal & Lấy mã
    const voucherCodeEl = document.getElementById('voucher-code');
    const btnCopy = document.getElementById('btn-copy');

    function openVoucherModal(partner, title) {
        document.getElementById('modal-partner').textContent = partner;
        document.getElementById('modal-deal').textContent = title;
        voucherCodeEl.textContent = "ĐANG TẠO...";
        btnCopy.textContent = "Sao chép mã";
        voucherModal.style.display = 'flex';

        setTimeout(() => {
            const prefix = partner.replace(/\s+/g, '').substring(0, 4).toUpperCase();
            const randomCode = Math.floor(1000 + Math.random() * 9000);
            const code = `ND-${prefix}-${randomCode}`;

            voucherCodeEl.textContent = code;
            if (tg) tg.HapticFeedback.notificationOccurred('success');

            fetch(WEB_APP_URL, {
                method: 'POST',
                body: JSON.stringify({ action: 'claim_deal', userId: userId, partner: partner, code: code })
            }).catch(e => console.log('Lỗi lưu mã:', e));

        }, 1000);
    }

    btnCopy.addEventListener('click', () => {
        const code = voucherCodeEl.textContent;
        if (code !== "ĐANG TẠO...") {
            navigator.clipboard.writeText(code).then(() => {
                btnCopy.textContent = "✅ Đã copy";
                setTimeout(() => btnCopy.textContent = "Sao chép mã", 2000);
            });
        }
    });

    // 4. Xử lý Filters
    const chips = document.querySelectorAll('.cat-chip');
    chips.forEach(chip => {
        chip.addEventListener('click', (e) => {
            chips.forEach(c => c.classList.remove('active'));
            e.target.classList.add('active');
            renderDeals(e.target.getAttribute('data-cat'));
        });
    });

    // 5. Submit Form Đối Tác
    document.getElementById('partner-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = document.getElementById('btn-submit-partner');
        btn.textContent = "Đang gửi...";
        btn.disabled = true;

        // Lấy thông tin file ảnh (nếu cần xử lý upload thì phải qua Base64, ở đây giả lập trước)
        const imgInput = document.getElementById('p-img');
        let fileName = imgInput.files.length > 0 ? imgInput.files[0].name : 'Chưa có ảnh';

        const payload = {
            action: 'submit_partner',
            partner: document.getElementById('p-name').value,
            title: document.getElementById('p-title').value,
            desc: document.getElementById('p-desc').value,
            category: document.getElementById('p-cat').value,
            discount: document.getElementById('p-discount').value,
            img: fileName // Gửi tạm tên file lên Sheet để đối soát
        };

        fetch(WEB_APP_URL, {
            method: 'POST',
            body: JSON.stringify(payload)
        })
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    document.getElementById('success-msg').style.display = 'block';
                    document.getElementById('error-msg').style.display = 'none';
                    document.getElementById('partner-form').reset();
                } else {
                    document.getElementById('error-msg').style.display = 'block';
                }
                btn.textContent = "Gửi Xét Duyệt";
                btn.disabled = false;
            })
            .catch(err => {
                document.getElementById('error-msg').style.display = 'block';
                btn.textContent = "Gửi Xét Duyệt";
                btn.disabled = false;
            });
    });

    // Render initial deals
    renderDeals('all');
});
