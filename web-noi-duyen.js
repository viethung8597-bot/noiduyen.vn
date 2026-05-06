/* ======================================
   NỐI DUYÊN — Tử Vi Ghép Đôi
   Interactive JavaScript + Google Sheets
   ====================================== */

const GOOGLE_SHEET_URL = 'https://script.google.com/macros/s/AKfycby5l8lfkJS_uKYYiOMgjy5ax7_qt_-IKYnoxw8FHx-mr39NVXllHKtdJxTt2WP8DCqdrw/exec';

async function sendToGoogleSheet(data) {
    try {
        const res = await fetch(GOOGLE_SHEET_URL, {
            method: 'POST',
            mode: 'no-cors', // Thêm no-cors để tránh lỗi CORS trên trình duyệt
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify(data)
        });
        // Với mode: 'no-cors', response sẽ là opaque, không đọc được text()
        console.log('Google Sheet request sent (opaque response)');
        return true;
    } catch (error) {
        console.error('Error sending to Google Sheet:', error);
        return false;
    }
}

// Gửi dấu hiệu quan tâm (⭐ Star) lên sheet và mở bot với ưu đãi đặc biệt
async function sendStarInterest(phone) {
    try {
        fetch(GOOGLE_SHEET_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify({ action: 'star_interest', phone: phone })
        });
    } catch (e) { }
    window.open(`https://t.me/NoiDuyenBot?start=${phone}_STAR`, '_blank');
}

document.addEventListener('DOMContentLoaded', () => {

    // ===== TELEGRAM BOT USERNAME =====
    // Điền username của Bot bạn tạo từ @BotFather (bỏ dấu @)
    const TELEGRAM_BOT_USERNAME = 'NoiDuyenBot'; // <-- THAY ĐỔI TẠI ĐÂY

    // ===== NAV SCROLL =====
    const nav = document.getElementById('main-nav');
    window.addEventListener('scroll', () => {
        nav.classList.toggle('scrolled', window.scrollY > 80);
    });

    // ===== MOBILE MENU =====
    const menuBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('nav-links');
    menuBtn.addEventListener('click', () => {
        navLinks.classList.toggle('active');
    });
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => navLinks.classList.remove('active'));
    });

    // ===== COUNTER ANIMATION =====
    const counters = document.querySelectorAll('.stat-number');
    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const target = parseInt(el.dataset.target);
                animateCounter(el, target);
                counterObserver.unobserve(el);
            }
        });
    }, { threshold: 0.5 });
    counters.forEach(c => counterObserver.observe(c));

    function animateCounter(el, target) {
        let current = 0;
        const increment = target / 60;
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                el.textContent = target.toLocaleString('vi-VN');
                clearInterval(timer);
            } else {
                el.textContent = Math.floor(current).toLocaleString('vi-VN');
            }
        }, 25);
    }

    // ===== FADE IN ON SCROLL =====
    const fadeElements = document.querySelectorAll(
        '.problem-card, .step-card, .story-card, .pricing-card, .benefit-item'
    );
    fadeElements.forEach(el => el.classList.add('fade-in'));
    const fadeObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry, i) => {
            if (entry.isIntersecting) {
                setTimeout(() => entry.target.classList.add('visible'), i * 100);
                fadeObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });
    fadeElements.forEach(el => fadeObserver.observe(el));

    // ===== TOAST NOTIFICATION =====
    function showToast(message, type = 'success', duration = 4000) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast ${type}`;
        toast.style.display = 'block';
        setTimeout(() => {
            toast.style.display = 'none';
        }, duration);
    }

    // ===== TỬ VI ANALYSIS ENGINE =====
    function analyzeTuVi(birthday, birthTime, gender) {
        const date = new Date(birthday);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();

        // --- CAN CHI (Thiên Can - Địa Chi) ---
        const thienCan = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
        const diaChi = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

        const canIndex = (year - 4) % 10;
        const chiIndex = (year - 4) % 12;
        const canChi = `${thienCan[canIndex]} ${diaChi[chiIndex]}`;

        // --- NGŨ HÀNH ---
        // Nạp Âm Ngũ Hành (simplified)
        const napAmIndex = Math.floor(((year - 4) % 60) / 2) % 5;
        const nguHanhNames = ['Kim', 'Thuỷ', 'Hoả', 'Thổ', 'Mộc'];
        const menh = nguHanhNames[napAmIndex];

        // --- CUNG HOÀNG ĐẠO ---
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

        let cungHoangDao = 'Ma Kết';
        for (const sign of zodiacSigns) {
            const monthDay = month * 100 + day;
            const startMD = sign.start[0] * 100 + sign.start[1];
            const endMD = sign.end[0] * 100 + sign.end[1];
            if (monthDay >= startMD && monthDay <= endMD) {
                cungHoangDao = sign.name;
                break;
            }
        }

        // --- ĐẶC TRƯNG MỆNH ---
        const database = {
            'Kim': {
                core: "Sắc sảo, quyết đoán và trọng nghĩa khí. Bạn có tiêu chuẩn rất cao trong tình yêu và không dễ dàng mở lòng với ai — nhưng khi đã yêu thì yêu trọn vẹn, không nửa vời.",
                match_traits: "Người ôn hòa, biết lắng nghe, kiên nhẫn và có chiều sâu nội tâm (mệnh Thổ hoặc Thủy).",
                clash_traits: "Người nóng nảy, thích kiểm soát hoặc cái tôi quá lớn — dễ xảy ra xung đột không hồi kết.",
                advice: "Hãy hạ thấp 'bức tường' bảo vệ xuống một chút. Đừng để sự hoàn hảo trở thành rào cản ngăn người tốt bước vào cuộc đời bạn.",
                partners: "1991, 1993, 1999, 2001, 2004, 2005",
                warning: "Người mệnh Hỏa hoặc tuổi Ngọ, Dậu có cá tính mạnh — dễ gây xung đột và mệt mỏi lâu dài.",
                loveStyle: "Yêu chậm nhưng chắc. Bạn quan sát kỹ trước khi tin tưởng, nhưng một khi đã quyết định thì gắn bó trọn vẹn và rất khó tha thứ nếu bị phản bội.",
                weakPoint: "Dễ xây tường bảo vệ quá cao, khiến người yêu cảm thấy bị giữ khoảng cách. Thỉnh thoảng nên chủ động thể hiện tình cảm thay vì chờ đợi đối phương đoán.",
                luckyColors: "Trắng, Vàng kim, Bạc",
                luckyNumbers: "1, 6, 7",
                luckyDirection: "Tây & Tây Bắc",
                fortune: "Vận tình duyên 2025–2026 có nhiều biến động tích cực. Kim mệnh đang bước vào chu kỳ 'Kim thủy tương sinh' — là thời điểm vàng để gặp người hợp mệnh nếu hành động đúng thời điểm."
            },
            'Mộc': {
                core: "Giàu lòng vị tha, sáng tạo và thích sự bình yên. Bạn yêu bằng sự chân thành và bao dung vô điều kiện — luôn đặt hạnh phúc của người yêu lên trên bản thân.",
                match_traits: "Người tinh tế, sâu sắc và biết cách bảo vệ, che chở cho bạn (mệnh Thủy hoặc Hỏa).",
                clash_traits: "Người lạnh lùng, thực dụng quá mức hoặc thiếu sự lãng mạn — sẽ khiến bạn dần héo úa.",
                advice: "Đừng quá hy sinh quên mình. Hãy tìm người biết trân trọng sự nhạy cảm của bạn thay vì coi đó là điểm yếu để lợi dụng.",
                partners: "1996, 1997, 1998, 2002, 2004, 2005",
                warning: "Người mệnh Kim quá sắc lẹm hay chỉ trích — dần dần sẽ bào mòn sự tự tin của bạn.",
                loveStyle: "Yêu bằng cảm xúc và trực giác. Bạn không chỉ yêu người đó mà còn muốn hiểu toàn bộ con người họ — cả điểm mạnh lẫn điểm yếu. Rất nhạy với những tín hiệu tinh tế trong tình yêu.",
                weakPoint: "Đôi khi hy sinh bản thân quá nhiều dẫn đến kiệt sức cảm xúc. Cần học cách đặt ranh giới lành mạnh và nói 'không' khi cần thiết.",
                luckyColors: "Xanh lá, Xanh ngọc, Nâu đất",
                luckyNumbers: "3, 4, 8",
                luckyDirection: "Đông & Đông Nam",
                fortune: "2025–2026 là chu kỳ 'khai hoa kết trái' trong tình duyên với mệnh Mộc. Người mệnh Mộc sẽ gặp nhiều cơ duyên bất ngờ nếu chủ động tham gia các hoạt động xã hội mới."
            },
            'Thuỷ': {
                core: "Linh hoạt, nhạy bén và có tâm hồn sâu sắc như đại dương. Bạn rất giỏi thấu hiểu và đồng cảm với người khác — đôi khi hiểu người khác hơn cả hiểu chính mình.",
                match_traits: "Người vững chãi, thực tế và có thể làm chỗ dựa tinh thần vững chắc (mệnh Kim hoặc Mộc).",
                clash_traits: "Người khô khan, thiếu linh hoạt hoặc bảo thủ — sẽ khiến bạn ngột ngạt và không thể phát triển.",
                advice: "Sự nhạy cảm là món quà hiếm có, nhưng đừng để nó biến thành lo âu không cần thiết. Hãy học cách tin vào cảm xúc và quyết định của chính mình.",
                partners: "1992, 1993, 1997, 1999, 2001, 2007",
                warning: "Người mệnh Thổ cứng nhắc hoặc tuổi Tuất, Sửu — dễ tạo ra sự trì trệ và mâu thuẫn ngầm trong mối quan hệ.",
                loveStyle: "Yêu sâu sắc và đa chiều. Bạn không chỉ yêu người đó mà còn muốn kết nối ở tầng tâm hồn — tìm kiếm sự đồng điệu thật sự chứ không chỉ hình thức bên ngoài.",
                weakPoint: "Dễ bị cuốn vào vòng xoáy cảm xúc tiêu cực hoặc overthinking. Cần một người đủ vững vàng và kiên nhẫn để neo giữ bạn.",
                luckyColors: "Đen, Xanh navy, Tím",
                luckyNumbers: "1, 6, 9",
                luckyDirection: "Bắc & Đông Bắc",
                fortune: "Vận trình 2025–2026 mang đến những mối duyên sâu sắc và bền lâu cho mệnh Thủy. Hãy tin vào trực giác — nó sẽ dẫn bạn đến đúng người vào đúng thời điểm."
            },
            'Hoả': {
                core: "Nhiệt huyết, lôi cuốn và sống rất tình cảm. Khi yêu, bạn sẵn sàng đốt cháy tất cả để bảo vệ người mình yêu — là người yêu lý tưởng nhất trong 5 mệnh.",
                match_traits: "Người biết tiết chế, dịu dàng và đủ kiên nhẫn để hiểu sự nóng nảy nhất thời của bạn (mệnh Mộc hoặc Thổ).",
                clash_traits: "Người trầm mặc, ít nói hoặc hay dội gáo nước lạnh vào đam mê của bạn — dần dần làm tắt ngọn lửa bên trong.",
                advice: "Học cách 'giữ lửa ấm áp' thay vì 'đốt cháy thiêu rụi'. Một chút tĩnh lặng và lắng nghe sẽ giúp mối quan hệ bền vững hơn rất nhiều.",
                partners: "1994, 1995, 1998, 2002, 2003, 2008",
                warning: "Người mệnh Thủy quá lý trí hoặc tuổi Tý, Hợi — dễ khiến bạn cảm thấy bị gò bó và không được trân trọng.",
                loveStyle: "Yêu hết lòng, hết nhiệt. Bạn chủ động, lãng mạn và luôn tạo ra những khoảnh khắc đáng nhớ. Người được bạn yêu là người hạnh phúc nhất.",
                weakPoint: "Cảm xúc đôi khi lấn át lý trí — dễ ra quyết định vội vàng hoặc nói những điều không suy nghĩ kỹ khi đang tức giận. Cần học cách dừng lại và hít thở sâu.",
                luckyColors: "Đỏ, Cam, Hồng cánh sen",
                luckyNumbers: "2, 7, 9",
                luckyDirection: "Nam & Đông Nam",
                fortune: "2025–2026 là năm bùng nổ về tình duyên với mệnh Hỏa. Cơ hội gặp gỡ người đặc biệt rất cao — nhưng cần kiên nhẫn, đừng để nóng vội làm hỏng mối duyên đẹp."
            },
            'Thổ': {
                core: "Chân thành, đáng tin cậy và rất chung thủy. Bạn là bến đỗ bình yên nhất cho bất kỳ ai may mắn được yêu bởi bạn — kiểu người mà ai cũng muốn có bên cạnh lúc khó khăn.",
                match_traits: "Người năng động, ấm áp và biết cách mang lại màu sắc mới cho cuộc sống của bạn (mệnh Hỏa hoặc Kim).",
                clash_traits: "Người hời hợt, thích thay đổi hoặc không coi trọng giá trị gia đình — sẽ khiến bạn mất phương hướng.",
                advice: "Đừng quá an phận trong vùng an toàn. Hãy dũng cảm bước ra và thử những điều mới — tình yêu đẹp nhất thường đến từ những nơi bạn ít ngờ tới nhất.",
                partners: "1990, 1991, 1996, 1997, 2001, 2003",
                warning: "Người mệnh Mộc quá bay bổng hoặc tuổi Dần, Mão — dễ tạo ra sự bất ổn và cảm giác không an toàn kéo dài.",
                loveStyle: "Yêu kiên định và trọn vẹn theo thời gian. Bạn không thích những cuộc tình chớp nhoáng — bạn xây dựng mối quan hệ như xây nhà: từng viên gạch, từng ngày.",
                weakPoint: "Đôi khi quá cứng nhắc với quan điểm của mình và khó thích nghi khi đối phương thay đổi. Cần học cách linh hoạt và chấp nhận sự không hoàn hảo.",
                luckyColors: "Vàng đất, Nâu, Be kem",
                luckyNumbers: "2, 5, 8",
                luckyDirection: "Tây Nam & Đông Bắc",
                fortune: "Vận tình duyên 2025–2026 ổn định và cực kỳ thuận lợi cho mệnh Thổ. Đây là thời điểm chín muồi nhất để tiến thêm một bước quyết định trong chuyện tình cảm."
            }
        };

        const thienCanMeaning = {
            'Giáp': 'Cương trực, chí tiến thủ mạnh mẽ, không chịu khuất phục trước khó khăn',
            'Ất': 'Uyển chuyển, thích nghi tốt, tinh tế và khéo léo trong giao tiếp',
            'Bính': 'Rực rỡ, nhiệt tình, có sức hút tự nhiên — luôn là tâm điểm trong đám đông',
            'Đinh': 'Âm thầm mà bền vững, kiên trì theo đuổi mục tiêu dù không ồn ào',
            'Mậu': 'Trung dung, điềm tĩnh, là chỗ dựa vững chắc và đáng tin cậy cho người thân',
            'Kỷ': 'Khiêm tốn, chu đáo, biết nhìn xa trông rộng và sắp xếp mọi thứ có trật tự',
            'Canh': 'Quyết đoán, dứt khoát, không vòng vo — nói là làm',
            'Tân': 'Tinh tế, nhạy cảm, có thẩm mỹ cao và luôn chú trọng đến vẻ ngoài',
            'Nhâm': 'Trí tuệ linh hoạt, luôn tìm ra hướng đi mới kể cả trong tình huống khó',
            'Quý': 'Sâu sắc, nội tâm phong phú, giàu lòng trắc ẩn và thấu cảm'
        };

        const diaChiMeaning = {
            'Tý': 'Nhanh nhẹn, thông minh, có duyên giao tiếp và thu hút người xung quanh',
            'Sửu': 'Cần cù, bền bỉ, trung thành tuyệt đối — một khi đã yêu là yêu trọn đời',
            'Dần': 'Dũng cảm, tự tin, bản lĩnh — có sức hút lãnh đạo tự nhiên',
            'Mão': 'Dịu dàng, khéo léo, được nhiều người yêu mến và dễ tạo thiện cảm',
            'Thìn': 'Tham vọng lớn, quyết tâm cao — luôn hướng đến những điều xuất sắc',
            'Tỵ': 'Thông thái, bí ẩn, sâu sắc — người hiểu được bạn sẽ trân trọng bạn vô cùng',
            'Ngọ': 'Nhiệt huyết, yêu tự do, cần người bạn đời tôn trọng và hiểu cá tính độc đáo của bạn',
            'Mùi': 'Nhân hậu, giàu tình cảm, có năng khiếu nghệ thuật và khả năng đồng cảm sâu sắc',
            'Thân': 'Thông minh, hài hước, linh hoạt — luôn mang lại năng lượng vui vẻ cho người xung quanh',
            'Dậu': 'Tỉ mỉ, chỉn chu, tiêu chuẩn cao — chọn người yêu kỹ lưỡng nhưng khi chọn rồi thì rất trung thành',
            'Tuất': 'Trung thành, bảo vệ người thân, sẵn sàng hy sinh vì những người mình yêu thương',
            'Hợi': 'Hào phóng, thật thà, dễ gần — hậu vận tốt và phúc duyên dày'
        };

        const gioSinhMap = {
            'ty': 'Tý (23h–1h): Duyên ngầm cực lớn, giỏi giao tiếp, thu hút người xung quanh một cách tự nhiên.',
            'suu': 'Sửu (1h–3h): Thẳng thắn, yêu ghét rõ ràng — người được bạn yêu sẽ cảm nhận được sự chân thật hiếm có.',
            'dan': 'Dần (3h–5h): Cá tính mạnh, thích làm chủ cuộc chơi — cần người bạn đời đủ bản lĩnh để đồng hành.',
            'mao': 'Mão (5h–7h): Khéo léo, tinh tế, được nhiều người mến — có duyên gặp người tốt trong cuộc đời.',
            'thin': 'Thìn (7h–9h): Tham vọng lớn, cần người bạn đời có cùng chí hướng và không ngại tiến xa.',
            'ti': 'Tỵ (9h–11h): Thông minh, sâu sắc — đôi khi đa nghi nhưng khi tin rồi thì tin tuyệt đối.',
            'ngo': 'Ngọ (11h–13h): Yêu tự do, cần người thật sự hiểu và tôn trọng cá tính không thể gò bó của bạn.',
            'mui': 'Mùi (13h–15h): Tình cảm, hay lo lắng cho đối phương — trái tim ấm áp nhất trong 12 giờ sinh.',
            'than': 'Thân (15h–17h): Thông minh, hài hước, thích sự mới mẻ — mang lại niềm vui cho bất kỳ ai bên cạnh.',
            'dau': 'Dậu (17h–19h): Tỉ mỉ, chỉn chu, tiêu chuẩn cao khi chọn bạn đời — nhưng khi chọn rồi thì trọn vẹn.',
            'tuat': 'Tuất (19h–21h): Chung thủy tuyệt đối, sống vì gia đình — hiếm có người yêu tận tâm như bạn.',
            'hoi': 'Hợi (21h–23h): Hiền lành, dễ gần, hậu vận rất tốt — phúc duyên sẽ đến vào nửa sau cuộc đời.'
        };

        const canStr = thienCan[canIndex];
        const chiStr = diaChi[chiIndex];

        const res = database[menh];
        return {
            canChi, menh, canStr, chiStr,
            canMeaning: thienCanMeaning[canStr] || '',
            chiMeaning: diaChiMeaning[chiStr] || '',
            core: res.core,
            match: res.match_traits,
            clash: res.clash_traits,
            advice: res.advice,
            partners: res.partners,
            warning: res.warning,
            loveStyle: res.loveStyle,
            weakPoint: res.weakPoint,
            luckyColors: res.luckyColors,
            luckyNumbers: res.luckyNumbers,
            luckyDirection: res.luckyDirection,
            fortune: res.fortune,
            gioTrait: gioSinhMap[birthTime] || 'Tâm hồn phong phú, dễ kết nối với nhiều kiểu người.',
            score: Math.floor(Math.random() * 8) + 82,
            cungHoangDao: cungHoangDao,
            hopMenh: res.match_traits,
            duyenScore: Math.floor(Math.random() * 8) + 82,
            summary: `${canChi} | ${menh} | ${gioSinhMap[birthTime] || 'Tâm hồn phong phú.'}`
        };
    }

    // ===== TELEGRAM CONFIRMATION LOGIC =====
    let pendingFormAction = null;
    const tgModal = document.getElementById('telegram-confirm-modal');
    const tgYes = document.getElementById('btn-tg-yes');
    const tgNo = document.getElementById('btn-tg-no');
    const tgNote = document.getElementById('tg-note');

    if (tgNo && tgYes && tgModal) {
        tgNo.addEventListener('click', () => {
            window.open('https://telegram.org/dl', '_blank');
            tgNote.style.display = 'block';
        });

        tgYes.addEventListener('click', () => {
            tgModal.style.display = 'none';
            if (pendingFormAction) {
                pendingFormAction();
            }
        });
    }

    // ===== ĐO DUYÊN FORM =====
    const doDuyenForm = document.getElementById('doduyen-form');
    const doDuyenResult = document.getElementById('doduyen-result');

    doDuyenForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = document.getElementById('dd-name').value.trim();
        const gender = document.getElementById('dd-gender').value;
        const birthday = document.getElementById('dd-birthday').value;
        const birthTime = document.getElementById('dd-birthtime').value;
        const phone = document.getElementById('dd-phone').value.trim();
        const email = document.getElementById('dd-email').value.trim();
        const note = document.getElementById('dd-note').value.trim();

        if (!name || !gender || !birthday || !phone) {
            showToast('Vui lòng điền đầy đủ thông tin bắt buộc!', 'error');
            return;
        }

        pendingFormAction = async () => {
            const submitBtn = document.getElementById('doduyen-submit');
            submitBtn.querySelector('.btn-text').style.display = 'none';
            submitBtn.querySelector('.btn-loading').style.display = 'inline';
            submitBtn.disabled = true;

            const tuVi = analyzeTuVi(birthday, birthTime, gender);

            const sheetData = {
                timestamp: new Date().toLocaleString('vi-VN'),
                source: 'do-duyen-form',
                name,
                gender: gender === 'nam' ? 'Nam' : 'Nữ',
                birthday,
                birthTime: birthTime || 'Không rõ',
                phone,
                email: email || '',
                note: note || '',
                canChi: tuVi.canChi,
                menh: tuVi.menh,
                cungHoangDao: tuVi.cungHoangDao,
                lifePathNumber: '',
                numType: '',
                hopMenh: tuVi.hopMenh,
                numMatch: '',
                duyenScore: tuVi.duyenScore,
                tuViSummary: tuVi.summary,
                status: 'Khảo sát',
                package: 'Đo Duyên Miễn Phí'
            };

            await sendToGoogleSheet(sheetData);
            await new Promise(resolve => setTimeout(resolve, 2000));

            const xungHo = gender === 'nam' ? 'Anh' : 'Chị';

            document.getElementById('result-title').style.display = 'none';
            document.getElementById('result-content').innerHTML = `
            <div style="text-align:left; font-family: 'Inter', sans-serif; line-height: 1.6; color: #1a1a2e;">

                <!-- HEADER -->
                <div style="background: linear-gradient(135deg, #c0392b 0%, #ee0979 60%, #ff6b8b 100%); color: white; padding: 22px 20px 18px; border-radius: 14px; margin-bottom: 18px; box-shadow: 0 4px 20px rgba(238,9,121,0.35);">
                    <div style="font-size: 0.78rem; letter-spacing: 2px; text-transform: uppercase; opacity: 0.8; margin-bottom: 6px;">⭐ LÁ SỐ ĐỊNH MỆNH</div>
                    <h3 style="margin:0 0 6px 0; font-size: 1.5rem; font-weight: 800;">${xungHo} ${name}</h3>
                    <div style="display:flex; flex-wrap:wrap; gap: 8px; margin-top: 10px;">
                        <span style="background:rgba(255,255,255,0.2); padding: 4px 10px; border-radius: 20px; font-size: 0.85rem;">🌿 ${tuVi.canChi}</span>
                        <span style="background:rgba(255,255,255,0.2); padding: 4px 10px; border-radius: 20px; font-size: 0.85rem;">🔥 Mệnh ${tuVi.menh}</span>
                        <span style="background:rgba(255,255,255,0.2); padding: 4px 10px; border-radius: 20px; font-size: 0.85rem;">♈ ${tuVi.cungHoangDao}</span>
                    </div>
                </div>

                <!-- BẢN MỆNH & CÁ TÍNH -->
                <div style="background: #fff; border: 1px solid #f0e0f0; border-radius: 12px; padding: 18px; margin-bottom: 14px; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">
                    <h4 style="color: #c0392b; margin: 0 0 12px 0; font-size: 1rem; display:flex; align-items:center; gap:6px;">💎 Bản Mệnh &amp; Cá Tính</h4>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom: 12px;">
                        <div style="background:#fef9ff; padding:10px 12px; border-radius:8px; border-left:3px solid #9b59b6;">
                            <div style="font-size:0.78rem; color:#9b59b6; font-weight:700; margin-bottom:3px;">THIÊN CAN · ${tuVi.canStr}</div>
                            <div style="font-size:0.88rem; color:#4a4a6a;">${tuVi.canMeaning}</div>
                        </div>
                        <div style="background:#fff8f0; padding:10px 12px; border-radius:8px; border-left:3px solid #e67e22;">
                            <div style="font-size:0.78rem; color:#e67e22; font-weight:700; margin-bottom:3px;">ĐỊA CHI · ${tuVi.chiStr}</div>
                            <div style="font-size:0.88rem; color:#4a4a6a;">${tuVi.chiMeaning}</div>
                        </div>
                    </div>
                    <p style="margin: 0 0 8px 0; font-size: 0.92rem; color: #2d2d44;">${tuVi.core}</p>
                    <div style="background:#f8f0ff; padding: 8px 12px; border-radius: 8px; font-size:0.85rem; color:#6b3fa0;">
                        🕐 <strong>Giờ sinh:</strong> ${tuVi.gioTrait}
                    </div>
                </div>

                <!-- PHONG CÁCH YÊU ĐƯƠNG -->
                <div style="background: #fff; border: 1px solid #ffd6e0; border-radius: 12px; padding: 18px; margin-bottom: 14px; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">
                    <h4 style="color: #ee0979; margin: 0 0 12px 0; font-size: 1rem;">💗 Phong Cách Yêu Đương</h4>
                    <div style="margin-bottom: 10px;">
                        <div style="font-size:0.8rem; font-weight:700; color:#ee0979; margin-bottom:4px; text-transform:uppercase; letter-spacing:1px;">Cách ${xungHo} yêu</div>
                        <p style="margin:0; font-size:0.91rem; color:#333;">${tuVi.loveStyle}</p>
                    </div>
                    <div style="background:#fff5f7; padding: 10px 12px; border-radius:8px; border-left:3px solid #f06292;">
                        <div style="font-size:0.8rem; font-weight:700; color:#c2185b; margin-bottom:4px;">⚡ Điểm mù trong tình yêu</div>
                        <p style="margin:0; font-size:0.88rem; color:#555;">${tuVi.weakPoint}</p>
                    </div>
                </div>

                <!-- YẾU TỐ MAY MẮN -->
                <div style="background: #fff; border: 1px solid #d4edda; border-radius: 12px; padding: 18px; margin-bottom: 14px; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">
                    <h4 style="color: #1e7e34; margin: 0 0 12px 0; font-size: 1rem;">🍀 Yếu Tố May Mắn</h4>
                    <div style="display:grid; grid-template-columns: repeat(2,1fr); gap: 10px; text-align:center;">
                        <div style="background:#f0fff4; padding:12px 8px; border-radius:10px;">
                            <div style="font-size:1.2rem; margin-bottom:4px;">🎨</div>
                            <div style="font-size:0.75rem; color:#2f855a; font-weight:700; margin-bottom:2px;">Màu may mắn</div>
                            <div style="font-size:0.82rem; color:#333;">${tuVi.luckyColors}</div>
                        </div>
                        <div style="background:#fffbf0; padding:12px 8px; border-radius:10px;">
                            <div style="font-size:1.2rem; margin-bottom:4px;">🔢</div>
                            <div style="font-size:0.75rem; color:#b7791f; font-weight:700; margin-bottom:2px;">Số may mắn</div>
                            <div style="font-size:0.82rem; color:#333;">${tuVi.luckyNumbers}</div>
                        </div>
                        <div style="background:#f0f8ff; padding:12px 8px; border-radius:10px;">
                            <div style="font-size:1.2rem; margin-bottom:4px;">🧭</div>
                            <div style="font-size:0.75rem; color:#2c5282; font-weight:700; margin-bottom:2px;">Hướng tốt</div>
                            <div style="font-size:0.82rem; color:#333;">${tuVi.luckyDirection}</div>
                        </div>
                        <div style="background:#fdf2f8; padding:12px 8px; border-radius:10px;">
                            <div style="font-size:1.2rem; margin-bottom:4px;">💞</div>
                            <div style="font-size:0.75rem; color:#9d174d; font-weight:700; margin-bottom:2px;">Năm sinh hợp</div>
                            <div style="font-size:0.82rem; color:#333;">${tuVi.partners}</div>
                        </div>
                    </div>
                </div>

                <!-- VẬN TÌNH DUYÊN 2025–2026 (blurred) -->
                <div style="background: #fff; border: 1px solid #bee3f8; border-radius: 12px; padding: 18px; margin-bottom: 14px; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">
                    <h4 style="color: #2b6cb0; margin: 0 0 12px 0; font-size: 1rem;">🔮 Vận Tình Duyên 2025–2026</h4>
                    <p style="margin: 0 0 10px 0; font-size:0.91rem; color:#333;">${tuVi.fortune.split('.').slice(0, 2).join('.')}.</p>
                    <div style="position:relative; overflow:hidden; border-radius:8px;">
                        <p style="margin:0; font-size:0.91rem; color:#333; filter:blur(5px); user-select:none;">${tuVi.fortune.split('.').slice(2).join('.')} Đây là giai đoạn vô cùng quan trọng để ${xungHo} mở lòng đón nhận nhân duyên. Người phù hợp với ${xungHo} đang ở rất gần — chỉ cần một bước đúng hướng.</p>
                        <div style="position:absolute; inset:0; background:linear-gradient(to bottom, rgba(255,255,255,0.1), rgba(235,248,255,0.85)); display:flex; align-items:center; justify-content:center;">
                            <div style="background:white; padding:8px 16px; border-radius:20px; box-shadow:0 2px 10px rgba(0,0,0,0.15); font-size:0.82rem; color:#2b6cb0; font-weight:600;">🔒 Mở khóa qua Telegram</div>
                        </div>
                    </div>
                </div>

                <!-- ĐIỂM DUYÊN SỐ (blurred) -->
                <div style="background: #fff; border: 1px solid #f0e0f0; border-radius: 12px; padding: 18px; margin-bottom: 14px; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">
                    <h4 style="color: #6b3fa0; margin: 0 0 14px 0; font-size: 1rem; text-align:center;">✨ Chỉ Số Duyên Số Thiên Định</h4>
                    <div style="text-align:center; position:relative;">
                        <div style="font-size: 0.85rem; color:#888; margin-bottom:4px;">Tỉ lệ tương hợp thiên định của ${xungHo}</div>
                        <div style="position:relative; display:inline-block;">
                            <div style="font-size: 3.2rem; font-weight: 900; color: #6b3fa0; filter:blur(8px); user-select:none; letter-spacing:2px;">${tuVi.score}%</div>
                            <div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center;">
                                <span style="font-size:1.4rem; font-weight:900; color:#6b3fa0; letter-spacing:4px;">██ / 100</span>
                            </div>
                        </div>
                        <div style="margin-top: 10px; background:#f8f0ff; padding:8px 16px; border-radius:20px; display:inline-block; font-size:0.82rem; color:#6b3fa0; font-weight:600;">🔒 Chỉ số đầy đủ có trong bản phân tích Telegram</div>
                    </div>
                </div>

                <!-- ỨNG VIÊN HỢP MỆNH (blurred) -->
                <div style="background: #fff; border: 1px solid #ffd6a0; border-radius: 12px; padding: 18px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.06);">
                    <h4 style="color: #c05621; margin: 0 0 12px 0; font-size: 1rem;">👥 Ứng Viên Hợp Mệnh</h4>
                    <div style="position:relative; overflow:hidden; border-radius:10px; min-height:100px;">
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; filter:blur(8px); user-select:none; pointer-events:none;">
                            ${[1, 2, 3, 4].map(_ => `<div style="background:#fff8f0; padding:12px; border-radius:8px; border:1px solid #fbd38d;">
                                <div style="width:36px; height:36px; background:#fbd38d; border-radius:50%; margin-bottom:6px;"></div>
                                <div style="height:10px; background:#fed7aa; border-radius:4px; width:70%; margin-bottom:4px;"></div>
                                <div style="height:8px; background:#feebc8; border-radius:4px; width:50%;"></div>
                            </div>`).join('')}
                        </div>
                        <div style="position:absolute; inset:0; background:rgba(255,255,255,0.55); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px;">
                            <div style="font-size:1.8rem;">🔒</div>
                            <div style="font-weight:700; color:#c05621; font-size:0.95rem; text-align:center;">Hồ sơ ứng viên đã sẵn sàng!</div>
                            <div style="font-size:0.82rem; color:#666; text-align:center; max-width:240px;">Mở Telegram để xem danh sách người hợp mệnh với ${xungHo}</div>
                        </div>
                    </div>
                </div>

                <!-- CTA -->
                <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 14px; padding: 24px 20px; text-align:center; box-shadow: 0 6px 24px rgba(0,0,0,0.3);">
                    <div style="font-size:0.8rem; color:rgba(255,255,255,0.5); letter-spacing:2px; text-transform:uppercase; margin-bottom:8px;">Bước tiếp theo</div>
                    <p style="color:white; font-size:1.05rem; font-weight:700; margin:0 0 6px 0;">Bản phân tích đầy đủ đang chờ ${xungHo} 📩</p>
                    <p style="color:rgba(255,255,255,0.65); font-size:0.88rem; margin:0 0 20px 0;">Điểm duyên số · Vận 2025–2026 · Danh sách ứng viên hợp mệnh — tất cả gửi miễn phí qua Telegram</p>
                    <button onclick="sendStarInterest('${phone}')" style="display:block; width:100%; background:linear-gradient(135deg, #f6d365 0%, #fda085 100%); color:#1a1a2e; font-size:1.05rem; font-weight:800; padding:15px 20px; border-radius:12px; border:none; cursor:pointer; letter-spacing:0.5px; box-shadow:0 4px 16px rgba(253,160,133,0.5); margin-bottom:10px;">
                        ⭐ BẤM SAO — NHẬN ƯU ĐÃI VIP NGAY
                    </button>
                    <a href="https://t.me/${TELEGRAM_BOT_USERNAME}?start=${phone}" target="_blank"
                       style="display:block; background:linear-gradient(135deg, #0088cc, #00acee); color:white; font-size:0.95rem; font-weight:700; padding:13px 20px; border-radius:10px; text-decoration:none; letter-spacing:0.5px; box-shadow:0 3px 12px rgba(0,136,204,0.4);">
                        ✈️ Mở Telegram — Nhận kết quả đầy đủ
                    </a>
                    <div style="margin-top:10px; font-size:0.75rem; color:rgba(255,255,255,0.35);">⭐ Bấm sao để Nối Duyên ưu tiên ghép đôi &amp; gửi ưu đãi riêng · Miễn phí</div>
                </div>

            </div>
        `;

            doDuyenForm.style.display = 'none';
            doDuyenResult.style.display = 'block';
            doDuyenResult.scrollIntoView({ behavior: 'smooth', block: 'center' });

            showToast('🧧 Phân tích tử vi hoàn tất!', 'success', 4000);
        };

        if (tgModal) {
            tgNote.style.display = 'none';
            tgModal.style.display = 'flex';
        } else {
            pendingFormAction();
        }
    });

    window.resetDoDuyen = function () {
        doDuyenForm.style.display = 'flex';
        doDuyenResult.style.display = 'none';
        doDuyenForm.reset();
        const submitBtn = document.getElementById('doduyen-submit');
        submitBtn.querySelector('.btn-text').style.display = 'inline';
        submitBtn.querySelector('.btn-loading').style.display = 'none';
        submitBtn.disabled = false;
    };


    // ===== PAYMENT LOGIC + REGISTER FORM =====
    let pendingRegistrationData = null;
    const paymentModal = document.getElementById('payment-modal');
    const cancelPaymentBtn = document.getElementById('cancel-payment-btn');
    const confirmPaymentBtn = document.getElementById('confirm-payment-btn');
    const registerForm = document.getElementById('register-form');

    const packageNames = {
        'kham-pha': 'Khám Phá',
        'noi-duyen': 'Nối Duyên Combo',
        'premium': 'Nối Duyên Premium'
    };

    const packagePrices = {
        'kham-pha': 95000,
        'noi-duyen': 245000,
        'premium': 995000
    };

    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = document.getElementById('reg-name').value.trim();
        const gender = document.getElementById('reg-gender').value;
        const birthday = document.getElementById('reg-birthday').value;
        const birthTime = document.getElementById('reg-birthtime').value;
        const phone = document.getElementById('reg-phone').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const packageChoice = document.getElementById('reg-package').value;
        const locationChoice = document.getElementById('reg-location').value;
        const noteInput = document.getElementById('reg-note').value.trim();
        const note = noteInput ? `Khu vực gặp: ${locationChoice} - ${noteInput}` : `Khu vực gặp: ${locationChoice}`;

        if (!name || !gender || !birthday || !phone || !packageChoice || !locationChoice) {
            showToast('Vui lòng điền đầy đủ thông tin bắt buộc!', 'error');
            return;
        }

        pendingFormAction = async () => {
            const submitBtn = document.getElementById('register-submit');
            submitBtn.querySelector('.btn-text').style.display = 'none';
            submitBtn.querySelector('.btn-loading').style.display = 'inline';
            submitBtn.disabled = true;

            const tuVi = analyzeTuVi(birthday, birthTime, gender);

            pendingRegistrationData = {
                timestamp: new Date().toLocaleString('vi-VN'),
                source: 'register-form',
                name,
                gender: gender === 'nam' ? 'Nam' : 'Nữ',
                birthday,
                birthTime: birthTime || 'Không rõ',
                phone,
                email: email || '',
                note: note || '',
                canChi: tuVi.canChi,
                menh: tuVi.menh,
                cungHoangDao: tuVi.cungHoangDao,
                lifePathNumber: '',
                numType: '',
                hopMenh: tuVi.hopMenh,
                numMatch: '',
                duyenScore: tuVi.duyenScore,
                tuViSummary: tuVi.summary,
                status: 'Chờ Thanh Toán',
                package: packageNames[packageChoice] || packageChoice
            };

            // Initialize Payment Modal parameters
            const price = packagePrices[packageChoice];
            document.getElementById('pay-package-name').textContent = packageNames[packageChoice];
            document.getElementById('pay-amount').textContent = price.toLocaleString('vi-VN');

            // Setup VietQR
            const bankId = 'VCB'; // Vietcombank
            const accountNo = '0261003491045'; // Please change your account number
            const accountName = 'LE VIET HUNG'; // Please change your account name
            const payContent = `NOI DUYEN ${phone}`;
            document.getElementById('pay-content').textContent = payContent;

            const qrUrl = `https://img.vietqr.io/image/${bankId}-${accountNo}-compact2.jpg?amount=${price}&addInfo=${encodeURIComponent(payContent)}&accountName=${encodeURIComponent(accountName)}`;
            document.getElementById('vietqr-img').src = qrUrl;

            // Display Modal
            paymentModal.style.display = 'flex';
            submitBtn.disabled = false;
        };

        if (tgModal) {
            tgNote.style.display = 'none';
            tgModal.style.display = 'flex';
        } else {
            pendingFormAction();
        }
    });

    cancelPaymentBtn.addEventListener('click', () => {
        paymentModal.style.display = 'none';
        pendingRegistrationData = null;
    });

    confirmPaymentBtn.addEventListener('click', async () => {
        if (!pendingRegistrationData) return;

        confirmPaymentBtn.textContent = '⏳ Đang xác nhận...';
        confirmPaymentBtn.disabled = true;

        pendingRegistrationData.status = 'Đã Thanh Toán Khách Báo';

        // Gửi qua sheet
        await sendToGoogleSheet(pendingRegistrationData);
        await new Promise(r => setTimeout(r, 1500));

        const registeredPhone = pendingRegistrationData.phone;

        // Hoàn tất
        paymentModal.style.display = 'none';
        confirmPaymentBtn.innerHTML = '✅ Tôi Đã Chuyển Khoản';
        confirmPaymentBtn.disabled = false;
        pendingRegistrationData = null;

        const submitBtn = document.getElementById('register-submit');
        submitBtn.querySelector('.btn-text').textContent = '✅ Đăng Ký Thành Công!';
        submitBtn.style.background = '#25D366';

        showToast(`🧧 Thanh toán hoàn tất! Bạn sắp được chuyển hướng sang Telegram để nhận kết quả.`, 'success', 6000);

        setTimeout(() => {
            window.open(`https://t.me/${TELEGRAM_BOT_USERNAME}?start=${registeredPhone}`, '_blank');
            submitBtn.querySelector('.btn-text').textContent = '🧧 Đăng Ký Ghép Đôi';
            submitBtn.style.background = '';
            registerForm.reset();
        }, 3000);
    });

    // ===== FLOATING CTA =====
    const floatingCta = document.getElementById('floating-cta');
    const toggleFloat = document.getElementById('toggle-float');
    toggleFloat.addEventListener('click', () => {
        floatingCta.classList.toggle('active');
    });

    // ===== THREAD PARTICLES =====
    const canvas = document.getElementById('thread-particles');
    if (canvas) {
        for (let i = 0; i < 20; i++) {
            const p = document.createElement('div');
            p.style.cssText = `
                position: absolute;
                width: ${Math.random() * 4 + 2}px;
                height: ${Math.random() * 4 + 2}px;
                background: rgba(255, 107, 138, ${Math.random() * 0.5 + 0.2});
                border-radius: 50%;
                top: ${Math.random() * 100}%;
                left: ${Math.random() * 100}%;
                animation: float ${Math.random() * 4 + 3}s ease-in-out infinite;
                animation-delay: ${Math.random() * 2}s;
                pointer-events: none;
            `;
            canvas.appendChild(p);
        }
    }

    // ===== SMOOTH SCROLL =====
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                const offset = 80;
                const top = target.getBoundingClientRect().top + window.scrollY - offset;
                window.scrollTo({ top, behavior: 'smooth' });
            }
        });
    });

});
