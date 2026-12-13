# Slow Life — Lakeside Fishing Retreat

Game câu cá góc nhìn thứ nhất trên trình duyệt, dùng React, Three.js, TypeScript và Vite. Cảnh 3D, âm thanh, điều khiển và tiến trình chạy trên thiết bị.

## Chạy trên máy

Dùng Node.js 22 LTS, npm và trình duyệt hỗ trợ WebGL 2. Mở PowerShell trong thư mục dự án.

```powershell
npm.cmd ci
npm.cmd run dev
```

Mở địa chỉ Vite in ra, thường là http://localhost:5173/. Để chạy bản đóng gói, dùng hai lệnh dưới đây.

```powershell
npm.cmd run build
npm.cmd run preview
```

Có thể đưa toàn bộ nội dung thư mục `dist` lên thư mục gốc của hosting tĩnh qua HTTPS. Muốn thử trên điện thoại cùng mạng Wi-Fi, chạy `npm.cmd run dev -- --host 0.0.0.0` và mở địa chỉ Network do Vite cung cấp. Trình duyệt cần HTTPS hoặc localhost để xin quyền vị trí.

## Chuyến câu đầu tiên

Chọn **Chơi mới** để đứng ở bến. Nhìn ra hồ, giữ chuột trái để lấy lực rồi thả khi vòng ngắm ở trên mặt nước. Lúc phao chìm và có tiếng báo, nhấn chuột trái để giật cần. Giữ để thu dây, nhả khi lực căng gần vùng đỏ. Giữ vạch chỉ trong vùng xanh đến khi thu hết dây. Dây quá chùng hoặc quá căng lâu hơn một giây có thể làm mất cá.

Cả cá giữ lại lẫn cá thả về hồ đều được ghi vào sổ. Chọn **Tiếp tục** để trở về vị trí đã lưu. Khi chơi mới, game sẽ hỏi trước khi thay thế tiến trình cũ.

| Máy tính | Thao tác |
| --- | --- |
| WASD, Shift, Space | Di chuyển, chạy, nhảy |
| Chuột hoặc phím mũi tên | Nhìn quanh |
| Chuột trái | Tích lực, quăng, giật cần và thu dây |
| Chuột phải | Hủy hoặc thu dây |
| E | Ngồi, đứng dậy, mở cửa, bật đèn hoặc nghỉ trên giường |
| Tab | Mở hoặc đóng sổ cá |
| H | Ẩn hoặc hiện giao diện |
| Esc | Tạm dừng hoặc quay lại |

Trên màn hình cảm ứng, xoay ngang thiết bị. Dùng cần điều khiển trái để di chuyển và vuốt vùng trống bên phải để nhìn. Giữ **Quăng**, thả tay rồi chờ nút **Giật cần**. Giữ và nhả **Kéo cá** để chỉnh độ căng. Các nút tương tác hiện khi đến gần đồ vật.

Quay lưng về phía hồ rồi đi dọc bến và theo lối đá tới cabin. Công tắc đèn ở cạnh cửa. Ở trong nhà, đến sát giường để nghỉ và nghe âm thanh xung quanh.

## Thời tiết và dữ liệu

- Mặc định game lấy giờ và thời tiết Đà Lạt. Trong **Cài đặt → Thời tiết & thời gian**, chọn **Vị trí của tôi** để dùng vị trí do trình duyệt cấp quyền. Khi bị từ chối, game quay về Đà Lạt. Tọa độ chỉ dùng trong bộ nhớ cho truy vấn thời tiết.
- Chọn **Tự điều chỉnh** để xem bình minh, hoàng hôn, ban đêm, sương hoặc mưa. Giờ trong chế độ này giữ ở mốc bạn chọn. Trên màn hình chính, cảnh giới thiệu dùng ánh sáng chiều.
- Game lấy dữ liệu khi vào chơi và làm mới mỗi 15 phút khi đang hoạt động. Khi mất kết nối thời tiết, game dùng báo cáo gần nhất nếu có, sau đó dùng mô phỏng. Cần tải được ứng dụng và tài nguyên trước khi chơi.
- Sổ cá, vị trí nhân vật, cửa, đèn, cài đặt và bản tin thời tiết Đà Lạt nằm trong localStorage của trình duyệt. Xóa dữ liệu trang sẽ xóa tiến trình trên trình duyệt đó.
- Có ba mức đồ họa. Chọn **Thấp** để giảm độ phân giải phản chiếu, mật độ cây cỏ và tắt bóng động.

## Nguồn

Dữ liệu thời tiết từ [Open-Meteo](https://open-meteo.com/) theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), được chuyển thành tham số môi trường trong game. Ảnh vật liệu CC0 từ [Poly Haven](https://polyhaven.com/), xem [danh sách nguồn](public/textures/CREDITS.txt). Minh họa cá và lớp tán thông tạo bằng OpenAI ImageGen. Phông Cormorant Garamond và Be Vietnam Pro theo SIL OFL. Biểu tượng Lucide theo ISC. Âm thanh tổng hợp bằng Web Audio API.
