---
id: production-house-logic-workspace
type: logic
product: production-house
title: "Tách dữ liệu và tích hợp"
status: active
updated: 2027-01-01
summary: "Ranh giới dữ liệu, quyền chạy công cụ, nhận diện phim và bằng chứng lịch."
tags: [area/video, area/publish]
export: []
reqPrefix: PH-DATA
relations:
  specifiedBy: [production-house-ux-workspace]
  implements: [tools/library-map.mjs, test/library-map.test.mjs, tools/resource-quality.mjs, tools/style-sources.mjs, test/style-sources.test.mjs, workspace.mjs, studio.mjs, tools/catalog.mjs, tools/channels.mjs, test/workspace.test.mjs, test/channels.test.mjs, test/first-run.test.mjs, test/idea-lookup.test.mjs, test/explore.test.mjs]
---

# Tách dữ liệu và tích hợp

### PH-DATA-001 · Vị trí và quyền

**Live** · CLI phân tích lệnh chuyển tiếp trước khi mở kho để tránh chép phim khi gõ sai tên lệnh hoặc cờ danh sách. `doctor --check` trả `web.routes`, `preview.optional` và `sampleProjects` theo manifest. Kiểm tra bằng `test/onboarding.test.mjs`. Máy chủ in đường dẫn `/takegrain`, vẫn nhận địa chỉ cũ.

POST `/__production-house/import-video` kiểm tra phiên, workspace và origin, nhận một MP4 tối đa 4 GiB mỗi lần. Ghi tạm ngoài danh sách dự án, đọc chỉ mục tối đa 32 MiB, lấy track hình đầu tiên, tính cả xoay và fps trung bình. Chỉ chuyển vào `projects/local/video-<24 ký tự đầu SHA-256>` sau khi có manifest, brief và bản ứng viên. Kiểm tra lại hash trước khi dùng lại bản sao. PH-COM-001 lưu `videoProject` nội bộ và tra khóa video khi dựng lịch. Chặn gửi Buffer nếu bài gắn dự án thiếu URL video.

**Live** · `doctor --check` xác định kho mà không tạo thư mục, chép phim hoặc lưu hồ sơ. Kho chưa khởi tạo trả `uninitialized` với hai số đếm `null`. Kho hợp lệ trả `ready`. Sai cờ của `init` hay `doctor` và thư mục không được nhận diện đều báo lỗi. Giữ hành vi tạo mẫu của `doctor`. Kiểm tra bằng `test/onboarding.test.mjs`.

`PH_DATA_DIR` → hồ sơ theo đường dẫn tuyệt đối của app trong `~/.config/production-house/` → `~/TakeGrain/Data`, hoặc `~/Production House/Data` nếu kho cũ đã có và chưa có kho mới. Chỉ kho được đánh dấu mới được dùng lại ở chế độ mặc định. Từ chối đường dẫn lồng nhau và liên kết thay thế thư mục cốt lõi. Khởi tạo bằng đổi tên thư mục tạm. Hồ sơ studio có quyền nạp mã bên ngoài khi được chọn rõ ràng. Ở chế độ dữ liệu, registry, công cụ và giao diện đến từ ứng dụng. QA cần chạy mã dự án trả về unknown. Xem trước cảnh là lệnh riêng chạy mã, chỉ dành cho nguồn tin cậy.

`127.0.0.1` phục vụ trình duyệt cục bộ. Lối tắt nhận diện máy chủ bằng SHA-256 của hai đường dẫn. Bộ nhớ trình duyệt cho nội dung dùng cùng định danh, yêu cầu API mang định danh sai bị từ chối. Đây là tách dữ liệu theo cấu hình, không cung cấp xác thực nhiều người trên một máy chủ dùng chung.

**PH-DATA-001 · Live** · Mọi tuyến chỉ nhận Host `127.0.0.1:<cổng>`, Host khác nhận 403 `forbidden_host`. Mở trang bằng `localhost` được chuyển sang `127.0.0.1`. Kiểm tra bằng `test/first-run.test.mjs`.

**PH-DATA-001 · Live** · `new` khai `productionRecipe: short-film` (Phim ngắn) khi hợp đồng kiểm tra đang dùng có loại này. Loại này cần bản dựng, chỉ xét kịch bản và giọng đọc khi `video.json` có khai `script` hoặc `voiceStatus`. Dự án chưa khai loại vẫn được đoán như trước. Danh sách công cụ của video chỉ gồm tệp có thật trong ứng dụng hoặc studio đã kết nối. Kiểm tra bằng `test/first-run.test.mjs`.

**PH-DATA-001 · Live** · `node ph.mjs stop` tắt máy chủ nền của đúng kho đang chọn. Máy chủ chỉ nhận POST `/__production-house/stop` có `x-ph-workspace` đúng và không có Origin, nên trang web không gọi được. `instance` trả thêm `x-ph-started`. Máy chủ bận không kịp trả lời thì lệnh báo đúng như vậy. Bản TakeGrain ở thư mục khác phải tắt từ thư mục đó. `open` nhắc khi tệp ứng dụng mới hơn máy chủ đang chạy. Kiểm tra bằng `test/launcher.test.mjs`.

### PH-DATA-002 · Tái sử dụng

Một bản xem thử cho mỗi mẫu trong Git. Khởi tạo sao chép sang kho để sửa độc lập. Đánh giá tốt đóng gói phim, poster, công thức và trường thiếu dưới `output/ph-style-<sha256>`. Khi mẫu trùng mã băm, thẻ gốc giữ vai trò và nhận ghi chú. Báo cáo trùng so kích thước, định danh ổ và inode rồi SHA-256. Mặc định giới hạn 2 GB dữ liệu đọc, `--deep` mở rộng phạm vi và `--all-bytes` gỡ hạn mức. Số byte lặp theo logic có thể khác dung lượng thật.

**PH-DATA-002 · Live** · `resources audit` chỉ đọc kho đã khởi tạo. Báo các nhóm cùng loại trùng mã, tên chuẩn hóa, nội dung prompt hoặc mã băm phim. Không tự xóa. L1 là chỉ mục, L2 có mô tả riêng hoặc prompt, L3 có thêm tệp minh họa cục bộ, L4 có phim với công thức và tiêu chí kiểm tra, L5 có thêm đánh giá tốt đã lưu. `find` lọc trước khi chia trang. Kiểm thử trong `test/style-sources.test.mjs` và `test/first-run.test.mjs`.

**PH-DATA-002 · Live** · Trang tổng quan gọi `video-knowledge.json?quality=1` để tính độ phủ và nhóm nghi trùng trên cùng danh mục với CLI. Hai thanh đếm theo loại technique và style, gồm cả phim mẫu có prompt. Không cộng thư viện art và registry riêng. Bản sạch tải 117 bài kỹ thuật, 59 bài phong cách và 56 bài dựng ngắn theo ID từ hai tệp guides trong shared/video. Bài phong cách giữ prompt nguồn nếu đã có. Kiểm thử trong `test/first-run.test.mjs` và `tools/check-ui.mjs`.

**PH-DATA-002 · Live** · `style recipe` và Phong cách dùng chung `brief-recipe.mjs` để chọn các thẻ trong kho, ưu tiên lựa chọn trực tiếp và giải thích từng vai trò. Kiểm tra các ràng buộc chữ, âm thanh, máy cố định và 3D. Thiếu dữ kiện trả `needs-detail`. Không tự tạo dự án, render hay đăng. Kiểm thử bằng `test/first-run.test.mjs` và `tools/check-ui.mjs`.

**PH-DATA-002 · Live** · Lời từ chối ở đầu brief ("Avoid kids, ...") được tính, trừ khi nêu một rủi ro như lừa đảo, nợ. Danh sách kết bằng "and" hoặc "và" bị từ chối cả nhóm khi các mục cùng loại. Công thức bỏ mọi lớp có tên trong danh sách. `tools/cli-language.mjs` in kết quả `style`, `project` và `find` theo ngôn ngữ của yêu cầu, dữ liệu lưu không đổi. Kiểm thử trong `test/first-run.test.mjs`.

**PH-DATA-002 · Live** · Công thức trả `fit`: `named` là thẻ người dùng gọi tên, `close` có chung chủ đề, cảm xúc hoặc mục đích, `general` là phong cách dùng chung. `why` chỉ nêu từ trong brief khớp với nhãn của thẻ. `missing` nêu chủ đề và cảm xúc trong brief mà thẻ không có. Thẻ thuộc chủ đề hoặc cảm xúc bị từ chối không được chọn. Phong cách gắn với một chủ đề riêng cần chủ đề đó trong brief. Lời đọc là yêu cầu âm thanh, không phải người nói trước máy. Kiểm tra bằng `test/first-run.test.mjs`.

**PH-DATA-002 · Live** · `find` đọc cả câu tả hai thứ tiếng của thẻ. Từ gõ có dấu chỉ khớp đúng trọn từ đó, hai cách đặt dấu (xoá, xóa) là một. Ô tìm trên web dùng chung quy tắc này, riêng từ cuối được khớp phần đầu vì người dùng có thể đang gõ dở. Khi không thẻ nào chứa đủ các từ, lệnh trả thẻ cùng nghĩa theo nhãn, rồi tới thẻ khớp nhiều từ nhất, kèm `partial` và `matched`. Từ đệm và phần bị từ chối không được tính. Thẻ có tên trùng từ tìm đứng trước. Kiểm tra bằng `test/first-run.test.mjs`.

### PH-DATA-004 · Bản đồ thư viện

**Live** · `tools/library-map.mjs` gấp kho thành ba tầng: bản đồ mã ngắn, danh sách thẻ theo mã, thẻ đầy đủ. Mã có chữ đầu M (cảm xúc), T (chủ đề), U (mục đích), C (nhóm kỹ thuật). Dữ kiện vẫn nằm ở `shared/video/style-index.json`, `technique-guides.json` và danh mục. `docs/LIBRARY-MAP.md` (tối đa 8 KB) và `docs/LIBRARY-CARDS.md` được sinh bằng `npm run map`, kiểm thử báo lỗi khi hai tệp cũ hơn dữ liệu. `node ph.mjs map` nhận mã, lời thường hoặc một hay nhiều mã thẻ, chỉ đọc và không tạo kho. Thẻ thiếu phần nào của yêu cầu ghi rõ bằng `lacks`. Chủ đề, cảm xúc và nhóm kỹ thuật bị từ chối ghi ở `Left out`. Yêu cầu không có mã nào thì tìm theo chính lời tả của thẻ. Thẻ đủ mọi mã đứng trước, sau đó chủ đề và cảm xúc nặng hơn mục đích, mã hiếm nặng hơn mã phổ biến. Kiểm tra bằng `test/library-map.test.mjs`.

### PH-DATA-003 · Kế hoạch sản xuất

**Live** · `project plan` đọc công thức của kho hiện tại. Thiếu dữ kiện thì hỏi thêm. Bản cục bộ chia 1 đến 4 cảnh theo chủ đề, mặc định 30 giây, 16:9, 30 fps. `project create --json` đối chiếu dấu vân tay của đề xuất và nhận tối đa 60 cảnh có mốc kết thúc tăng dần đến đúng thời lượng. Tạo nháp qua thư mục tạm, lưu brief, công thức và kế hoạch trong source. Chỉ chấp nhận dự án do trợ lý tạo khi cập nhật. Khóa ghi và kiểm tra revision chung cho web và CLI. Sửa cảnh mở lại cảnh, dựng và kiểm tra bản xuất. Không đổi trạng thái duyệt hoặc đăng. Kiểm tra bằng `test/onboarding.test.mjs`, `test/social.test.mjs` và `tools/check-ui.mjs`.

### PH-COM-001 · Lịch và số liệu

Xem [hợp đồng đầu vào](../../COMMUNICATIONS.md). So khoảng cách theo nền tảng, tài khoản và bề mặt đăng. Mỗi bài có ID duy nhất trong nhóm. Bản đo cần nguồn và thời điểm hợp lệ của một bài đã đăng. Giữ lần đo gần nhất, phân biệt thiếu với số không. Lệnh review chỉ phân tích, xem [kết nối và lịch mới](channels.md). `npm test` kiểm các luồng này và máy chủ mẫu.

### PH-UI-001 · WAVE trên máy

PH đóng gói WAVE Core 0.23.0 (nguồn sinh 8bfab1ff) và các mẫu Card, Toolbar, Sidebar Rail, Modal, Chip, Tooltip. Đã đối chiếu với WAVE 6d91b990. Trình duyệt tải Core, các mẫu, rồi mới tới CSS của PH. `smoke.test.mjs` kiểm tra các biến CSS bắt buộc có định nghĩa trong bộ tệp đóng gói. Không cần checkout WAVE cho chế độ độc lập. Dùng font hệ thống khi máy không có Google Sans Flex hoặc Plus Jakarta Sans. Bộ biểu tượng đầy đủ có thể đọc từ WAVE_ROOT.

Khi chưa có bài ở chế độ cục bộ, dựng lịch trống mà không đọc quy tắc đăng của studio. Nếu kho có quy tắc riêng, tệp phải hợp lệ. Kiểm bằng smoke.test.mjs, rà WAVE trên CSS và các tệp giao diện sản phẩm đã thay đổi, thử hai chế độ ở 1.100 và 1.440 px. Kiểm cả máy không có mạng, tên video dài và vai trò sau khi phục hồi công thức.

Nhãn nổi của thanh bên dùng chung một phần tử bên ngoài vùng cuộn. Khi trình duyệt hỗ trợ Popover, nhãn nằm trên lớp trên cùng. Biểu đồ dành chỗ cho số sau khi định dạng tiếng Việt, kể cả giá trị thập phân ở giữa trục. Màn hình không có kênh hướng dẫn nhập dữ liệu. Màn hình có kênh giữ riêng số liệu theo bài và theo ngày.

**PH-UI-001 · Live** · `tools/check-ui.mjs` chạy Chrome với kho mẫu tạm, kiểm tra hai độ rộng, khoảng cách trạng thái, nhãn khi dùng bàn phím, phối mẫu và các kiểu kết nối kênh. Chỉ cho phép yêu cầu đọc tới máy chủ thử nghiệm.

**PH-UI-001 · Live** · Trong thư viện, khung xem trước chung dùng tỷ lệ 16:9, căn giữa và giữ đủ ảnh. Nhóm dọc riêng và trình phát giữ tỷ lệ gốc. Vị trí ghim tiêu đề nhóm lấy từ chiều cao thực của thanh lọc, kể cả khi xuống dòng hoặc ẩn. Chi tiết phim mẫu giữ tiêu đề khi cuộn, tách prompt, công thức và hướng dẫn. Thanh bên và tab trình duyệt hiện tên TakeGrain, dùng chung biểu tượng SVG L4 C. Dải lụa chuyển nhẹ từ lam sang tím và để hở góc dưới trái. Liên kết lấy tên từ chữ cạnh logo. Kiểm tra bằng `tools/check-ui.mjs`.

**PH-UI-001 · Live** · WAVE Card 2.4.1 dùng viền trên 1 px ở thân thẻ khi có văn bản. Nhóm gợi ý có mô tả dùng `data-card-text`, thông báo chờ dùng `role="status"`. Kiểm tra bằng `tools/check-ui.mjs` trên gợi ý, thông tin phiên bản và video.

**PH-UI-001 · Live** · Biểu tượng của nút là thuộc tính `data-lead`, gắn bằng `leadIcon()` trong `projector/ui-states.mjs`, nên đổi chữ trên nút không làm mất biểu tượng. Hình lấy từ bộ miễn phí Iconsax, nằm sẵn trong `server/iconsax-glyphs.mjs`, nên máy nào cũng thấy giống nhau. `server/brand-icons.mjs` gắn mỗi việc với một hình. Menu dùng nét mảnh, trang đang mở dùng bản đậm. Hộp thoại đóng bằng `closeButton()`. Kiểm tra bằng `test/ui-icons.test.mjs` và `tools/check-ui.mjs`.

**PH-UI-001 · Live** · Quy tắc chuyển động nằm ở khối Motion trong `projector/styles.css`, dùng thời lượng và đường cong của WAVE. Đóng hộp thoại hoặc bảng chỉ dùng CSS (`@starting-style`, `allow-discrete`), nên trạng thái đổi ngay còn hình ảnh mờ dần. Việc CSS không làm được nằm trong `projector/ui-states.mjs`: `glideMenu`, `foldHeight`, `fadePictures` và `afterLeave` để dọn sau khi đóng. `data-motion` trên thẻ html giữ khung màn hình đầu tiên đứng yên, sau đó phần đang tải hiện vào một lần. Kiểm tra bằng phần motion trong `tools/check-ui.mjs`.

**PH-UI-001 · Live** · Dải ghim của mọi thư viện do `pinBar` trong `projector/ui-states.mjs` lo. Hàm này ghi chiều cao thanh lọc vào `--anchor-top` để tên nhóm dừng ngay bên dưới, và gắn `data-pinned` cho phần đang ghim. Kiểm tra bằng phần pinned strip trong `tools/check-ui.mjs`.

**PH-UI-001 · Live** · `tooling/production-house/server/thumbnail-art.mjs` khai báo minh họa theo loại và mã, trả danh sách qua `library-covers.json`. Khi bổ sung phong cách, kiểm tra chủ thể ở chiều rộng 300 px. Chỉ dùng minh họa khi thiếu ảnh phù hợp. Kiểm tra cả khung ngang và dọc. Tuyến `thumbnail.svg` chỉ chọn hình có sẵn, không đọc đường dẫn từ tham số. Ảnh thật của studio thuộc kho riêng.

`tooling/production-house/projector/knowledge-library.mjs` dùng chung thứ tự chọn ảnh cho thẻ, gợi ý phối và chi tiết. Ảnh gốc, poster phim hoặc demo và khung hình liên kết đứng trước minh họa. Khung mở đầu gần như đơn sắc của video liên kết có thể dùng minh họa thay thế. Prompt có độ lệch chuẩn độ sáng dưới 10 trên thang 255 ở cỡ 48 × 27 px chuyển sang tra cứu gọn khi ảnh tải xong. Phép đo này chỉ phát hiện ảnh gần như đồng màu. Kiểm tra bằng `npm test` và `npm run test:ui` trên kho mẫu.

**PH-UI-001 · Live** · Máy chủ dùng ảnh phỏng vấn do AI tạo trong `projector/live-testimonial.webp` cho các phiên bản Live Testimonial và công thức Live Testimonial Clip. Bỏ qua video liên kết khi chọn bìa, kể cả khi ảnh mẫu bị thiếu. Lớp minh họa gồm nhãn, thẻ tên và phụ đề theo tỷ lệ ảnh. Chỉ hiển thị khi ảnh phỏng vấn tải thành công. Kiểm tra vị trí chữ trong thẻ và hộp thoại bằng `tools/check-ui.mjs`. `smoke.test.mjs` kiểm tra nội dung ảnh trả về và việc không tạo bộ nhớ đệm khung hình. `tools/verify-repo.mjs` kiểm tra đúng mã SHA-256 của ảnh.

**PH-UI-001 · Live** · Tools & lessons lấy ba khung từ bảng ảnh 6 × 4 của video liên kết nếu đã chọn được khung phù hợp. Với tài liệu thiếu hình, dùng sơ đồ trong `tooling/production-house/server/lesson-art.mjs`. Trình phát chung giới hạn cả hai chiều theo vùng còn lại dưới tiêu đề, căn giữa và giữ nguyên tỷ lệ. Kiểm tra trong `smoke.test.mjs` và `tools/check-ui.mjs`.

**PH-UI-001 · Live** · `tools/capture-repo-covers.mjs` đọc danh sách nguồn và khung hình trong `shared/video/repo-covers.json` khi người dùng chạy lệnh. Với kho có ảnh trong README, ưu tiên khung mô tả rõ công cụ ở kích thước thẻ. Nếu chỉ có chữ, có thể dùng thẻ chia sẻ của GitHub. Mở Tools & lessons không tự tải ảnh bên ngoài. `tooling/production-house/server/repo-covers.mjs` chỉ phục vụ JPEG đã lưu trên máy theo mã nguồn đã khai báo. Giao diện so khớp mã tài nguyên và đường dẫn repo, chuyển về minh họa khi thiếu ảnh. Kiểm tra bằng `smoke.test.mjs` và `tools/check-ui.mjs`.

**PH-UI-001 · Live** · `tools/style-sources.mjs` đọc cây Git theo HEAD từng nguồn được hỗ trợ, tải các tệp theo cùng phiên bản và so mã Git từng tệp. Chỉ phân tích dữ liệu, kể cả mảng JSON của MG. Ghi nguyên tử theo từng nguồn sau khi kiểm tra mã, liên kết và ảnh. Nguồn lỗi giữ bản trước. Mặc định tắt, `sources enable` bật kiểm tra lúc mở máy chủ và mỗi giờ cho nguồn đã quá 24 giờ. `sources sync` chạy một lần. Kho có mã trùng được bảo toàn. Lemo ghép theo mã và đường dẫn repo. Kiểm chứng bằng `test/style-sources.test.mjs` và `npm run test:ui`.

**PH-UI-001 · Live** · Ý tưởng gõ vào Styles được đọc thành chủ đề, cảm xúc và mục đích trong `tooling/production-house/projector/style-intent.mjs`, rồi so với nhãn của từng style trong `shared/video/style-index.json`. Cụm dài nhất được đọc trước. Từ đứng sau “không”, “đừng”, “tránh” loại nhãn đó, kể cả khi cách vài từ đệm (“không muốn video buồn”). Hai ngoại lệ: “cách tránh lừa đảo” vẫn là chủ đề lừa đảo, và khi gõ không dấu, “dung” chỉ là lời từ chối trước “lam”, “qua”, “co”, “bi”, “nen”, còn “tranh” luôn được hiểu là bức tranh. Chủ đề và cảm xúc nặng hơn mục đích, nhãn hiếm nặng hơn nhãn phổ biến, và ba thẻ đầu tránh lặp cùng một nhãn. Cụm hiếm trùng với phần “hợp …” trong mô tả được cộng điểm. Khi ba thẻ đầu đều là cảnh cụ thể, thẻ thứ ba nhường cho một kiểu dùng được cho nhiều chủ đề (`broad`). Từ dễ nhầm khi gõ không dấu chỉ được đọc khi có dấu. Style mới đồng bộ chưa có nhãn được đọc từ tên và mô tả gốc. Chỉ khớp mục đích thì đánh dấu `partial`. `style suggest` trả thêm `about` và `why`. Kiểm tra bằng `test/idea-lookup.test.mjs`.

**PH-UI-001 · Live** · Gợi ý phong cách so theo cụm từ. Một âm tiết tiếng Việt đứng riêng trong mô tả thẻ không tính là khớp, từ khóa của thẻ thì có. Đề bài có dấu được so theo dấu, đề bài không dấu được so không dấu. Khi không có thẻ khớp, `style suggest` trả ba điểm bắt đầu chung kèm `reason` và `match: null`. Kiểm tra bằng `test/first-run.test.mjs`.

**PH-UI-001 · Live** · Prompt góp ý và hướng dẫn trên màn hình chỉ nêu lệnh có trong ứng dụng. Trên dữ liệu cục bộ, góp ý về bài đăng trỏ vào `publish/publish-plan.json` của video. AI chỉ sửa giờ của bài chưa duyệt và chưa gửi. Việc duyệt và đặt lịch là của chủ. Studio đã kết nối giữ nguyên prompt cũ. Trang nhận chế độ qua `data-studio`. Số ở Has a sample prompt không đổi sau khi đọc prompt. Kiểm tra bằng `test/first-run.test.mjs`.

**PH-UI-001 · Live** · Địa chỉ không có phần sau dấu # mở Explore, `#catalog` mở All videos. `tooling/production-house/projector/explore-view.mjs` vẽ Explore và What’s inside. Mỗi ảnh ở Explore là một phong cách mà chính nhãn đó tìm ra, không ảnh nào lặp lại. Ảnh nguồn đứng trước hình vẽ. Sáu nhãn có ảnh chọn bằng mắt, khai theo tên phong cách, thiếu thì lấy theo thứ tự tìm kiếm. What’s inside đếm từ dữ liệu đang tải. Showcase và Sound có tệp riêng, đọc lỗi thì không ghi số và không bị coi là trống. Nhóm ở By group lấy cùng danh sách và cách đếm với hàng lọc đầu trang của từng thư viện, nên tổng các nhóm bằng số của thư viện. Kiểm tra bằng `test/explore.test.mjs` và `tools/check-ui.mjs`.

**PH-UI-001 · Live** · Mẫu dựng ngắn (`editstyle`) nằm trong Techniques. Địa chỉ cũ `scope=styles` có `kind=editstyle` hoặc `job=template` được chuyển sang đó. Gợi ý theo ý tưởng vẫn xét cả các mẫu này. Trang bỏ phần tiêu đề viết bằng chữ Trung, Nhật, Hàn khi còn phần khác để đọc, dữ liệu gốc giữ nguyên. Trong lời giới thiệu và bản nháp phối, câu nào nhắc tới liên kết, tên tệp hoặc lệnh thì `splitText` chuyển trọn câu đó sang bản sao. Văn bản gốc của nguồn không bị cắt: phần có tên tệp được gập lại dưới nhãn Bản gốc, prompt gốc hiện nguyên văn. Ảnh ở Explore gắn `pick` vào địa chỉ để phong cách vừa chọn đứng đầu gợi ý, thứ tự còn lại giữ nguyên. Ô tìm chung đếm Showcase và Sound bằng chính bộ lọc của hai trang đó (`searchShowcase`, `searchSounds`). Địa chỉ cũ hỏi một loại thuộc hai thư viện đó, như `kind=still` hoặc `kind=music`, được chuyển sang đúng trang. Mỗi phong cách có một câu tả hình ảnh bằng hai thứ tiếng (`vi`, `en` trong `shared/video/style-index.json`), và prompt phối dùng câu đó. `composePrompt` trả `draft` để hiển thị, `sources` để ghép khi sao chép, và `text` đầy đủ cho dòng lệnh.

**PH-UI-001 · Live** · Câu tiếng Anh viết thẳng trong mã, qua `t`, `plural` và `dataText` của `tooling/production-house/projector/i18n.mjs`. Các bảng `vi-*.mjs` ghép từng câu với bản tiếng Việt, câu thiếu thì hiện tiếng Anh. Ngôn ngữ đọc một lần khi tải trang từ `ph-lang` trong bộ nhớ trình duyệt. Dữ liệu và thông báo máy chủ có thể tới bằng một trong hai ngôn ngữ, `dataText` đổi những câu có trong bảng và giữ nguyên phần còn lại. Giá trị lưu trong tệp, như trạng thái, chặng và vai trò, không đổi. Kiểm tra bằng `test/language.test.mjs` và hành trình đổi ngôn ngữ trong `tools/check-ui.mjs`.

**PH-UI-001 · Live** · `tooling/production-house/projector/sound-player.mjs` vẽ sóng âm từ chính tệp khi thẻ gần vào khung nhìn và chỉ tạo phần tử audio ở lần bấm nghe đầu tiên. Ảnh ở What’s inside lấy từ mẫu, ảnh nguồn, ảnh bìa liên kết hoặc poster của từng thư viện (`pictureOf`).

<a id="nguon-github"></a>

### GitHub source

**PH-UI-001 · Live** · `tools/repo-feeds.mjs` và `tools/style-sources.mjs` đọc các phần đã chọn từ những repo trong `shared/video/repo-covers.json`. Kiểm tra bằng `test/style-sources.test.mjs`, `node ph.mjs sources sync`, `node ph.mjs style list --sources --stats` và `npm run test:ui`. Dữ liệu mẫu dưới đây là phạm vi tích hợp, số lượng thực lấy theo phiên bản đang lưu.

| Kho | Dữ liệu nhận |
|---|---|
| C++ 3D Styles, Lemo Opuscar, MG Styles | Ba danh mục gốc, poster và liên kết. Prompt MG gắn vào chính thẻ phim. |
| DirectorSKILL | Phong cách đạo diễn từ chỉ mục và mẫu khung hình, chuyển động từ tệp mẫu. |
| OpenAI Skills, OpenMontage | Mẫu ảnh, brief sản xuất, ví dụ video và phong cách. Đọc một bản của hướng dẫn có nhiều bản sao. |
| Everything AI Filmmaking, REA Video | Quy trình đạo diễn và phân tích cảnh có storyboard. |
| Video Shotcraft, Open Design | Thẻ cú máy và phim motion mẫu. Dùng poster trong repo nếu có. |
| Three.js, Spark, ManimGL | Ví dụ WebGL, Gaussian splatting và cảnh toán học. Giữ liên kết tới mã nguồn. |
| Blender Skills, Taste Skill | Hình ảnh 3D, kỹ thuật, hiệu ứng và mở cảnh chọn từ chỉ mục. |
| iArt Motion Skills, LottieFiles, Motionmaxxing | Chuyển động, nhịp, chữ, phản hồi và chuyển cảnh. |
| Remotion, Snapcn, HyperFrames | Hướng dẫn dựng, thành phần UI có tệp công khai và danh mục khối HTML. |
| Earshot | Công thức âm thanh theo lớp, không tải mẫu âm thanh. |

**Bảy kho tiếp tục tra cứu tại nguồn** trong đợt rà soát 29 repo. Codex và OpenAI Plugins chủ yếu phục vụ vận hành hoặc đóng gói tích hợp có sẵn. Blender MCP và Sculta cần môi trường dựng hình. ComfyUI có workflow kèm yêu cầu model và node riêng. Motion và GSAP là thư viện chạy animation, các ví dụ rời chưa được ánh xạ thành thẻ hướng dẫn. Giữ liên kết gốc để tra cứu.

**Tránh lặp**. Kho hiện tại, phim đã học, registry, bộ art và ba danh mục gốc được xét trước 19 nguồn bổ sung. So mã, tên chuẩn hóa theo công dụng, liên kết GitHub bỏ phiên bản đối với tệp một mục, prompt và mô tả đủ dài. Các mục cùng tệp vẫn có thể là những công thức khác nhau. Tên hiệu ứng âm thanh có thể giống tên hiệu ứng hình. Phương pháp này không nhận ra mọi cách diễn đạt đồng nghĩa. Không ghi ngược vào kho riêng. Không cắt danh mục tổng ở 5.000 thẻ. Vẫn kiểm tra kích thước từng nguồn, tối đa 1.500 dòng mỗi nguồn và cấu trúc từng thẻ. Giữ `overLimit` bằng 0 để tương thích. Xem `sources status` để biết số mục gốc trước khi lọc.

**Dữ liệu ngoài**. Mỗi lần đồng bộ đọc tệp theo phiên bản cụ thể. Không chạy JavaScript, Python, plugin hoặc lệnh trong prompt của repo. Bản lỗi không thay bản hợp lệ. Kiểm tra điều kiện sử dụng của từng dự án khi dùng tư liệu.
