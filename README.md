# 🫧 IQ Games Design for Pippi Anh Tu

25 game 3D cho bé, chơi ngay trên trình duyệt. Bé chỉ cần chạm vào bong bóng có hình mình thích: bong bóng nổ "pop" và game mở ra.

![Trang chủ](docs/home.jpg)

## Chạy thử

Cần [Node.js](https://nodejs.org) 18 trở lên. Không phải cài thêm gói nào.

**Windows:** nhấp đúp `start_iq_games.vbs`. Server chạy ngầm và báo khi đã sẵn sàng.

> Script này sẽ tắt chương trình đang dùng cổng 3001 trước khi khởi động.

**Mọi hệ điều hành:**

```
npm start
```

Sau đó mở <http://localhost:3001>. Muốn dùng cổng khác thì đặt biến môi trường `PORT`.

Chơi được khi không có mạng: thư viện 3D, font chữ và CSS đều nằm sẵn trong `public/assets/vendor/`.

## Các game

| Bong bóng | Game | Nhóm |
| --- | --- | --- |
| Snake | Rắn ăn trái cây, tìm cổng cầu vồng | Arcade |
| Explore | Lái xe tự do trong thế giới khối vuông | Racing |
| Racing | Chọn ô tô, xe máy, ngựa, UFO, tên lửa hoặc tàu hoả để đua và né khủng long | Racing |
| Fishing | Câu cá, sưu tập các loài cá | Sports |
| Football | Sút bóng vào khung thành | Sports |
| Golf | Đánh golf mini | Sports |
| Sky | Bay cùng bướm và khinh khí cầu | Exploration |
| Ocean | Lặn ngắm san hô, cá voi | Exploration |
| Nature | Dạo chơi bên hồ, gặp thỏ và nai | Exploration |
| Bakery | Nướng và trang trí bánh | Creative |
| Robots | Lắp ráp robot | Creative |
| Shapes | Khám phá hình khối 3D | Learning |
| Honey | Cắt dây cho mật ong rơi trúng miệng gấu, có bong bóng, đệm lò xo và gió (50 màn) | Arcade |
| Toy Box | Ghép bóng, phân loại, xâu hạt, mê cung, đếm, xem đồng hồ (30 màn) | Learning |
| Numbers | Bạn số cao bằng giá trị của mình: gộp lại, cắt đôi, mở cửa (30 màn) | Learning |
| Reef | Cá cô giáo dạy ghép hình, phân loại, quy luật, đếm. Không điểm, không đồng hồ (30 bài) | Learning |
| Class | Chữ cái, số, hình khối, quy luật. Tự chỉnh độ khó hoặc bé tự chọn môn, có phòng đồ chơi | Learning |
| Rolly | Lăn bóng qua mê cung, đẩy, kéo và ghép khối (40 màn) | Logic |
| Puzzles | Quy luật, tìm hình khác biệt, ghép khối, lưới hình, nhập môn cờ vua (50 màn) | Logic |
| Daily | 5 thử thách ngắn mỗi ngày, độ khó theo bé, sưu tập nhãn dán | Logic |
| Castle | Chú tốt đi tới lâu đài: ghép đôi, lật thẻ nhớ, mê cung, tháp vòng (20 màn) | Logic |
| Pipes | Nối các chấm cùng màu, lấp đầy bảng từ 4×4 đến 8×8 (60 màn) | Logic |
| Karts | Xếp mũi tên cho xe chạy, có sao, cọc tiêu, đèn giao thông (72 màn) | Coding |
| Lights | Ra lệnh cho robot thắp sáng ô xanh, có nhảy và lặp (42 màn) | Coding |
| Critters | Kéo khối lệnh: tuần tự, lặp, điều kiện (36 màn), tự làm game và kể chuyện | Coding |

## Cấu trúc thư mục

```
├── public/                  Mọi thứ trình duyệt được phép tải
│   ├── index.html           Trang chủ
│   ├── assets/
│   │   ├── bubbles/         Hình trong bong bóng, mỗi game một file SVG
│   │   ├── css/             iq-ui.css (giao diện chung), toy-kit.css, bubble-motion.css (chuyển động), home.css
│   │   ├── js/              iq-ui.js (lớp dùng chung), toy-kit.js, toy-quiz.js (bộ dựng game câu đố), home.js
│   │   ├── vendor/          Three.js, GSAP, confetti, font Fredoka, CSS Tailwind đã build
│   │   └── images/          Hình Pippi và các bé mèo trên banner
│   └── games/<nhóm>/        Mỗi game là một file HTML độc lập
├── src/                     Server (Node.js thuần)
│   ├── server.js            Điểm khởi động, phục vụ file và /api/games
│   ├── scan-games.js        Quét public/games để lập danh sách
│   ├── catalog.js           Tên, emoji, mô tả và nút cài đặt của từng game
│   ├── version.js           Gắn số phiên bản vào file JS, CSS để Cloudflare và trình duyệt lấy bản mới ngay
│   ├── inject.js            Chèn nút HOME, favicon và giao diện chung vào từng game
│   └── paths.js
├── styles/, tailwind.config.js   Nguồn để build CSS Tailwind
├── art/                     Hình gốc cỡ lớn (favicon và banner được làm từ đây), không đưa lên web
├── docs/ux-roadmap.md       Các cải thiện UX/UI đã làm
└── start_iq_games.vbs       Khởi động nhanh trên Windows
```

Chỉ `public/` được đưa ra trình duyệt. Đừng để file riêng tư trong đó.

## Thêm game mới

1. Đặt file vào `public/games/<nhóm>/ten_game.html`, rồi tải lại trang chủ. Game hiện ra ngay với emoji của nhóm.
2. Thêm tên ngắn (một từ), emoji và mô tả vào `GAME_META` trong `src/catalog.js`, rồi khởi động lại server.
3. Vẽ hình `public/assets/bubbles/ten_game.svg`, trùng tên với file game, `viewBox="0 0 200 200"`. Hình sẽ được cắt tròn.

Để hình chuyển động, bọc phần cần động trong `<g class="m-...">`:

| Kiểu | Lớp |
| --- | --- |
| Nhún, bay, nhảy | `m-bob` `m-float` `m-hop` `m-jump` `m-rise` |
| Lắc, vẫy, bay phấp phới | `m-sway` `m-wave` `m-flag` `m-flutter` |
| Di chuyển | `m-drive` `m-swim` `m-drift` `m-roll` |
| Xoay, phập phồng, lửa cháy | `m-spin` `m-pulse` `m-flicker` |

Không đặt thuộc tính `transform` trên cùng thẻ với lớp `m-...`, hãy đặt ở một thẻ `<g>` bọc ngoài.

## Giao diện chung trong game

Mọi game tự có nút 🏠, nút ⚙️ và bảng cài đặt, không cần thêm gì vào file game. Khi bảng ⚙️ mở, game tạm dừng.

- **Đưa nút của game vào ⚙️:** thêm `ui: { settings: [['#sound-btn', 'Sound']] }` vào `GAME_META`. Thêm `true` ở cuối nếu bấm xong thì đóng bảng.
- **Màn hình bắt đầu:** dùng khung `.iq-start` với `.iq-art` (tự điền hình bong bóng), nút `<button class="iq-play" data-icon="play">`, và `data-gesture="swipe"` để hiện bàn tay minh hoạ. Có `tap` `swipe` `side` `stick` `look` `drag` `pull`. Thêm `data-keys="arrows space"` để hiện phím, chỉ khi máy có chuột.
- **Lưu sao:** gọi `window.IQ?.progress(số_sao, tối_đa)`. Trang chủ đổi thành 1–3 sao: có sao, đạt nửa, đạt đủ.
- **Giảm hiệu ứng:** bỏ qua pháo giấy khi `window.IQ?.calm` là `true`.
- **Điều khiển hướng:** `const stick = IQ.stick(canvas, { look(dx, dy) {} })`, rồi đọc `stick.x`, `stick.y` (−1 đến 1) mỗi khung hình. Chạm chỗ nào thì chỗ đó là tâm; ngón thứ hai hoặc chuột phải để xoay camera.

## Làm game câu đố mới bằng toy-kit

13 game mới dùng chung `toy-kit.js` (biến `Kit`): sân khấu 3D, đồ chơi, âm thanh, giọng đọc, chọn màn, sao và màn hình thắng. `toy-quiz.js` (biến `Quiz`) có sẵn câu hỏi quy luật, đếm, chữ cái, hình khối. Khung tối thiểu:

```html
<link rel="stylesheet" href="/assets/css/toy-kit.css">
<script src="/assets/vendor/three.min.js"></script>
<script src="/assets/vendor/confetti.js"></script>
<script src="/assets/js/toy-kit.js"></script>
<script src="/assets/js/toy-quiz.js"></script>
<script>
  Kit.start({
    title: 'My Game', gesture: 'tap', sky: ['#8fd8ff', '#fff4d0'],
    groups: [{ icon: '🧶', name: 'Patterns', count: 5 }],
    // at: số thứ tự màn trong nhóm, index: số thứ tự trong cả game
    async start(group, at, index) {
      const misses = await Quiz.ask(Quiz.pattern(Kit.random(index + 1), at));
      Kit.done(Kit.starsFor(misses));
    }
  });
</script>
```

Số màn chính là hạt giống của `Kit.random`, nên một màn luôn giống nhau. Hãy kiểm tra màn tự sinh luôn có lời giải.

Nếu dùng lớp Tailwind mới trong game, build lại CSS:

```
npm install
```

```
npm run build:css
```

## Trang chủ hoạt động thế nào

- Các bong bóng trôi nhẹ và **lần lượt** "sống dậy" để mời bé chơi, vì máy tính bảng không có thao tác rê chuột.
- Chạm giữ một bong bóng để nghe đọc tên game.
- Xúc xắc 🎲 chọn game ngẫu nhiên.
- Sao dưới bong bóng là kết quả cao nhất, lưu trên chính trình duyệt đó.
- Màu viền cho biết nhóm game.
- ⚙️ dành cho phụ huynh: bật/tắt tiếng và nhắc nghỉ mắt 20 giây sau mỗi 20 phút chơi (mặc định tắt).
- Muốn chơi lại từ đầu: ⚙️ → 🗑️, rồi **giữ** nút Hold 2 giây. Sao, màn chơi, nhãn dán và quà bị xoá trên trình duyệt đó. Cài đặt tiếng, xe đua đã chọn, game và câu chuyện bé tự làm vẫn còn. Game mới nên đặt tên khoá lưu bắt đầu bằng `iq_` để nút này xoá được.
- Máy đã bật chế độ giảm chuyển động (*reduced motion*) thì trang đứng yên.
