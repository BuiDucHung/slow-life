# Slow Life — Lakeside Fishing Retreat

Game câu cá 3D trên trình duyệt dùng React, Three.js, TypeScript và Vite. Chơi một mình hoặc rủ tối đa 9 người bạn vào một phòng.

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

## Câu chung và ăn lẩu

- Để chơi trên cùng Wi-Fi, chạy `npm.cmd run lan` trên một máy. Lệnh này đóng gói game và chạy Vite Preview. Trên các máy khác, mở cùng địa chỉ **Network** mà Vite in ra. Giữ máy chủ chạy trong lúc chơi.
- Vào game, nhấn **N** hoặc chọn **Hội bạn câu** trong menu tạm dừng. Nhập tên riêng, dùng **BẾN CHUNG** hoặc cùng nhập tên phòng đã hẹn. Ai biết tên đều có thể vào nếu còn chỗ. Mỗi người nên dùng trình duyệt hoặc thiết bị riêng.
- Mở danh sách người đang online để đến bến của bạn bè. Khi kéo cá, nhấn **G** để gọi hỗ trợ. Người đứng trong phạm vi 9 m nhấn **G** khi đã thu dây để phụ kéo. Khi câu thành công trong Phiêu lưu, người hỗ trợ nhận 25 xu và 1 kim cương xanh.
- Bảng xếp hạng theo phòng ghi thành tích Phiêu lưu trong lúc kết nối. Có 5 hạng mục gồm cá nặng nhất, số cá, số cá quý, xu và cá nặng nhất tuần. Thành tích tuần tính từ thứ Hai theo giờ Việt Nam.
- Nhấn **L** để ghé làng cạnh Hồ Đà Lạt. Đi tới bàn lẩu và nhấn **E** hoặc chọn **Về làng ăn lẩu** trong phòng. Góp 1 cá từ Quý hiếm trở xuống và 1 phần rau để nấu 10 bát. Cả bàn có thể gắp cá, nâng ly rượu và chat. Nồi chung tồn tại tới khi người cuối cùng rời phòng. Nồi chơi đơn lưu riêng.
- Hai lệnh dev và preview đều mở WebSocket tại `/lake`. Hosting tĩnh chỉ hỗ trợ chơi đơn. Muốn chơi từ xa, cần triển khai máy chủ dùng `attachLake(httpServer)` trong `server.mjs` cùng trang game, cho phép chuyển tiếp WebSocket và giữ nguyên Host. Phòng hiện phù hợp cho nhóm quen biết. Máy chủ tin kết quả do trình duyệt gửi, chưa có tài khoản hay xác minh chống gian lận. Tệp `.scores.local` trên máy chủ lưu tên, mã định danh đã băm và điểm theo phòng. Tin nhắn chỉ hiện trong phiên chơi.
- Trình duyệt cần HTTPS hoặc localhost để xin quyền vị trí.

## Lái thuyền ra hồ

Nhấn **T** trong lúc chơi hoặc mở **Túi đồ → Bến thuyền**. Bạn có sẵn thúng tre. Chọn một mẫu để xem thuyền 3D rồi bấm **Mua thuyền** và **Lên thuyền**. Xuồng ba lá giá 80 xu, kayak 180 xu, ca nô 480 xu và du thuyền hai phao 950 xu. Trong Thư giãn bạn có thể thử cả năm mẫu miễn phí. Ca nô chạy nhanh nhất. Du thuyền hai phao giảm 40% tốc độ mất thăng bằng khi cá lớn kéo.

Dùng **W/S** để tiến lùi và **A/D** để rẽ. Di chuột nhìn quanh, nhấn **V** đổi góc nhìn. Tìm vùng nước trống, nhấn **E** thả neo, xoay về phía muốn câu rồi giữ và thả chuột trái như khi ở bến. Khi thuyền đang chạy, giữ chuột trái cũng tự thả neo trước khi tích lực. Sau khi thu dây, nhấn **E** lái tiếp hoặc **R** về bến. Trên điện thoại, dùng cần điều khiển bên trái và nút thả neo ở bên phải.

Mỗi người lái thuyền riêng. Bạn cùng phòng tại cùng điểm câu sẽ nhìn thấy nhau trên hồ. Đổi điểm câu hoặc về làng sẽ cất thuyền. Nếu tiếp tục chuyến đi đã lưu giữa hồ, thuyền sẽ neo tại vị trí đã lưu.

## Chợ cá và Thợ Kim Hoàn

**Chơi mới** bắt đầu ở chế độ Phiêu lưu. Nhấn **B** hoặc tới quầy trong làng và nhấn **E**. Có 4 loại cần, 4 màu áo, trang bị hỗ trợ và mồi lớn. Vào **Bán cá** để bán từng con theo cân nặng và độ hiếm. Cá trong bản lưu cũ có giá cơ bản vì bản cũ chỉ lưu số lượng. Cá giữ được từ Thư giãn có thể dùng nấu ăn.

Mỗi lần câu thành công trong Phiêu lưu nhận kim cương xanh. Cá từ Quý hiếm trở lên luôn cho thêm kim cương tím. Sau mỗi 4 con nhận ngọc huyền bí, mỗi 7 con nhận đá ngũ sắc. Bùa may mắn có thể rơi khi câu. Mỗi cần nâng riêng từ +0 đến +10. Tỷ lệ hiện trước khi nâng. Thất bại chỉ trừ chi phí và nguyên liệu, giữ nguyên cần và cấp. Cần tốt giúp quăng xa, giảm sức giật, tăng tốc độ thu dây. Tám vùng huyền thoại yêu cầu cần từ +3 đến +10 trong Phiêu lưu.

## Điểm câu và chế độ chơi

Chọn **Điểm câu** ở màn hình chính hoặc nhấn **M** khi đã thu dây. Chọn một trong 34 cảnh rồi bấm **Đến điểm câu**. Đổi điểm sẽ đưa bạn về bến và giữ sổ cá hiện tại. Chọn **Tiếp tục** để trở lại vị trí đã lưu.

- **Thư giãn** mở sẵn mọi địa điểm và mồi lớn. Trong **Cài đặt → Câu cá**, bạn có thể tắt nguy cơ rơi xuống nước, bật tự câu và thả khi ngồi, chọn cà phê, trà nóng hoặc soda, bật radio và hiện mèo. Tự câu ghi nhận từng con vào sổ. Thu dây bằng chuột phải hoặc nút Thu dây để dừng tự câu.
- **Phiêu lưu** bắt đầu với Đà Lạt và Miền Tây. Mỗi lần kéo cá lên bờ sẽ nhận xu, kể cả khi thả. Dùng xu để mở điểm mới, mua mồi và trang bị trong **Túi đồ**. Mỗi lần quăng hợp lệ dùng một phần mồi lớn nếu đã chọn. Khi hết mồi lớn, game tự chuyển về mồi thường.
- **Sổ cá** có 60 loài, gồm cả sinh vật tưởng tượng. Chọn **Tại đây** để xem các loài ở điểm hiện tại. Dùng mồi lớn và quăng xa ở Amazon để tìm cá sấu đen hoặc ra Biển khơi để thử sức với cá mập trắng và Megalodon. Mồi lớn tăng xác suất gặp loài hiếm.

## Chuyến câu đầu tiên

Chọn **Chơi mới** để đứng ở bến. Nhấn **E** để ngồi. Nhìn ra hồ, giữ chuột trái để lấy lực rồi thả khi vòng ngắm ở trên mặt nước. Khi chờ cá, nhân vật tự nhấp đồ uống và đặt xuống nếu phao chìm. Cá có thể rỉa mồi 2–3 lần. Nếu giật lúc phao còn nổi bạn sẽ hụt cá. Chờ phao chìm hẳn và có tiếng báo rồi nhấn chuột trái để giật cần. Đổi độ rung màn hình và cần trong **Cài đặt → Trải nghiệm**. Tay cầm có mô-tơ và điện thoại có thể rung nếu trình duyệt hỗ trợ. Giữ để thu dây, nhả khi lực căng gần vùng đỏ. Giữ vạch chỉ trong vùng xanh đến khi thu hết dây. Dây quá chùng hoặc quá căng lâu hơn một giây có thể làm mất cá.

Từ 10 kg nhân vật giữ cần bằng hai tay. Từ 30 kg nhân vật đứng lên và bị kéo về phía nước. Từ 100 kg, khi nguy cơ rơi đang bật, căng dây quá mức sẽ làm cạn thanh thăng bằng. Giữ **Space** để trụ và nhả lực vừa đủ cho dây về vùng xanh. **Chuột phải** buông cần để bỏ lượt câu trước khi ngã. Nếu rơi xuống, bạn sẽ thấy sinh vật bơi ngang rồi tự trở về bờ sau khoảng 5 giây. Lượt này không nhận xu hay ghi vào sổ.

Cả cá giữ lại lẫn cá thả về hồ đều được ghi vào sổ. Chọn **Tiếp tục** để trở về vị trí đã lưu. Khi chơi mới, game sẽ hỏi trước khi thay thế tiến trình cũ.

| Máy tính | Thao tác |
| --- | --- |
| WASD, Shift, Space | Di chuyển, chạy, nhảy |
| Chuột hoặc phím mũi tên | Nhìn quanh |
| Chuột trái | Tích lực, quăng, giật cần và thu dây |
| Chuột phải | Hủy hoặc thu dây |
| E | Ngồi, đứng dậy, mở cửa, bật đèn hoặc nghỉ trên giường |
| C | Uống khi ngồi nghỉ hoặc chờ cá |
| L, N, G | Về làng, hội bạn câu, gọi hoặc phụ kéo cá |
| V | Đổi góc nhìn thứ nhất và thứ ba |
| T, R | Mở bến thuyền, về bến sau khi thu dây |
| E trên thuyền | Thả neo để câu hoặc nhổ neo để lái tiếp |
| M, B, F | Chọn điểm câu, mở túi đồ, đổi mồi |
| Space khi gặp cá từ 100 kg | Giữ trụ để giảm mất thăng bằng |
| Tab | Mở hoặc đóng sổ cá |
| H | Ẩn hoặc hiện giao diện |
| Esc | Tạm dừng hoặc quay lại |

Trên màn hình cảm ứng, xoay ngang thiết bị. Dùng cần điều khiển trái để di chuyển và vuốt vùng trống bên phải để nhìn. Giữ **Quăng**, thả tay rồi chờ nút **Giật cần**. Giữ và nhả **Kéo cá** để chỉnh độ căng. Giữ **Giữ trụ** bên trái khi cá lớn kéo mạnh hoặc chọn **Buông cần**. Các nút tương tác hiện khi đến gần đồ vật.

Quay lưng về phía hồ rồi đi dọc bến và theo lối đá tới cabin. Công tắc đèn ở cạnh cửa. Bể trong cabin trưng bày tối đa ba loài đang giữ có kỷ lục cân nặng cao nhất. Đến sát giường để nghỉ. Gần đầu bến phía đối diện cabin có vòng đá lửa trại. Nhấn **E** tại đó để nhóm lửa và nướng một con cá giữ lại từ bậc Quý hiếm trở xuống. Sổ vẫn lưu kỷ lục sau khi nướng.

## Thời tiết và dữ liệu

- Mặc định **Theo điểm câu** dùng giờ và thời tiết thực cho Đà Lạt. Các điểm khác dùng giờ và thời tiết được dựng sẵn theo cảnh. Trong **Cài đặt → Thời tiết & thời gian**, chọn **Vị trí của tôi** để dùng vị trí do trình duyệt cấp quyền. Khi bị từ chối, game quay về thời tiết Đà Lạt. Tọa độ chỉ dùng trong bộ nhớ cho truy vấn thời tiết.
- Chọn **Tự điều chỉnh** để xem bình minh, hoàng hôn, ban đêm, sương hoặc mưa. Giờ trong chế độ này giữ ở mốc bạn chọn. Trên màn hình chính, cảnh giới thiệu dùng ánh sáng chiều.
- Game lấy dữ liệu khi vào chơi và làm mới mỗi 15 phút khi đang hoạt động. Khi mất kết nối thời tiết, game dùng báo cáo gần nhất nếu có, sau đó dùng mô phỏng. Cần tải được ứng dụng và tài nguyên trước khi chơi.
- Sổ cá, điểm câu, xu, trang bị, vị trí nhân vật, cửa, đèn, cài đặt và bản tin thời tiết Đà Lạt nằm trong localStorage của trình duyệt. Xóa dữ liệu trang sẽ xóa tiến trình trên trình duyệt đó. Game tự bổ sung các loài mới vào sổ cũ. Dùng đúng địa chỉ trang và cổng của phiên trước để thấy dữ liệu đã lưu.
- Có ba mức đồ họa. Chọn **Thấp** để giảm độ phân giải phản chiếu, mật độ cây cỏ và tắt bóng động.

## Kiểm tra

Chạy `npm.cmd test` để kiểm tra sổ cũ, 60 loài, phao rỉa mồi, cường hóa, bán cá, giữ trụ, rơi xuống nước, phòng WebSocket, nấu lẩu và lưu xếp hạng. Chạy `npm.cmd run build` để kiểm tra TypeScript và đóng gói.

## Nguồn

Dữ liệu thời tiết từ [Open-Meteo](https://open-meteo.com/) theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), được chuyển thành tham số môi trường trong game. Ảnh vật liệu CC0 từ [Poly Haven](https://polyhaven.com/), xem [danh sách nguồn](public/textures/CREDITS.txt). Bốn minh họa cá ban đầu và lớp tán thông tạo bằng OpenAI ImageGen. Ảnh điểm câu và 56 loài còn lại kết xuất từ mô hình Three.js trong game. Phông Cormorant Garamond và Be Vietnam Pro theo SIL OFL. Biểu tượng Lucide theo ISC. Âm thanh và nhạc tổng hợp bằng Web Audio API.
