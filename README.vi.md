# TakeGrain

[English](README.md) · **Tiếng Việt**

Sản xuất video cùng AI trên máy của bạn. Chọn một trong 61 phong cách, mượn từng kỹ thuật, phối thành ý tưởng mới rồi lưu công thức bạn thích. Bạn cũng có thể đưa MP4 của mình vào dự án, xem bản dựng trên web local, quản lý tài nguyên, lên lịch và đọc số liệu kênh.

**Dùng cùng AI** · [Hướng dẫn cho AI](docs/AI.md) · [Quản lý video có sẵn](#quản-lý-video-có-sẵn) · [Xem lịch đăng](#xem-lịch-đăng)

![24 phong cách trong TakeGrain: màu nước, bản vẽ kỹ thuật, pixel, phim câm, cắt giấy, biểu đồ, màn hình sản phẩm và nhiều nữa](docs/images/styles.webp)

**61 phong cách để bắt đầu**: 18 phim và tài liệu, 17 vẽ tay, 11 đồ họa, 10 dạng 3D và 5 cho màn hình, số liệu. Mỗi phong cách có sẵn prompt để sao chép. Hai trong số đó, POP. và BLOOM., còn là phim hoàn chỉnh kèm đủ mã.

## TakeGrain làm được gì

| TakeGrain làm | TakeGrain không làm |
|---|---|
| Gợi ý phong cách và kỹ thuật cho ý tưởng của bạn, kèm lý do | Cắt dựng clip của bạn |
| Viết prompt và phân cảnh để bạn đưa cho AI hoặc phần mềm dựng đang dùng | Tạo giọng đọc, hình ảnh hay clip |
| Xếp MP4 của bạn vào dự án, kèm ghi chú, phiên bản và danh sách việc | Chấm video hay, dở hoặc đã đủ để đăng |
| Lên lịch đăng và đọc số liệu kênh do bạn nhập vào | Tự đăng bài khi bạn chưa nối tài khoản và chưa duyệt |

Không cần tài khoản hay API key. Bạn dùng trợ lý AI của mình.

## Bắt đầu cùng AI

Bạn cần [Node.js 22 trở lên](https://nodejs.org/). Nếu chưa dùng Git, chọn **Code**, rồi **Download ZIP**, giải nén và mở thư mục có `ph.mjs`. Nếu có Git, chạy hai lệnh sau.

```sh
git clone https://github.com/wblekhoa/takegrain.git
cd takegrain
```

Mở thư mục vừa tải trong công cụ AI có thể đọc tệp và chạy lệnh trên máy. Dán đoạn này vào chat. Bạn có thể thay quảng cáo nước hoa bằng ý tưởng của mình.

> Đọc AGENTS.md, README.vi.md và docs/AI.md. Kiểm tra Node và chạy node ph.mjs doctor --check. Giữ kho hiện có. Nếu chưa có kho, khởi tạo hai phim mẫu. Mở web local và cho tôi địa chỉ thực tế. Chỉ tôi nơi quản lý video, tài nguyên và lịch đăng. Dùng style recipe để đề xuất công thức quảng cáo nước hoa 20 giây khổ dọc, giải thích lựa chọn và đề xuất một cảnh thử. Chưa cài gói, đồng bộ nguồn, render hoặc đăng bài.

TakeGrain dùng AI mà bạn đang mở. Bạn có thể tự dùng giao diện và dòng lệnh mà không cần API key hay `npm install`.

### Chọn cách bắt đầu

Chạy `node ph.mjs doctor --check` để xem cấu hình mà vẫn giữ nguyên dữ liệu. Đọc trường `state` trong kết quả.

| Trạng thái | Bước tiếp theo |
|---|---|
| `uninitialized` · muốn thử ngay | Chạy `npm start` để tạo kho có POP. và BLOOM. |
| `uninitialized` · muốn kho trống | Chạy `node ph.mjs init --empty` rồi `npm start`. |
| `ready` | Kiểm tra đường dẫn `data` rồi chạy `npm start` để dùng tiếp kho đó. |

Nếu TakeGrain báo không nhận ra thư mục, giữ nguyên thư mục đó và chọn một đường dẫn mới bằng `node ph.mjs use`. Mục `preview.missingPackages` chỉ liệt kê gói tùy chọn để dựng lại cảnh 3D. Bạn vẫn xem được phim có sẵn, tìm ý tưởng và phối prompt khi thiếu các gói này.

## Mở lại

Nếu trình duyệt chưa mở, dán nguyên địa chỉ `http://127.0.0.1:…/takegrain` mà terminal in ra. Các bản clone trên cùng máy có thể dùng chung kho mặc định. Kiểm tra trường `data` bằng `node ph.mjs doctor --check` trước khi nhập video.

- **macOS** · bấm đúp `TakeGrain.command`. Chạy `node ph.mjs open --desktop` một lần để đặt lối tắt lên Desktop.
- **Windows** · bấm đúp `TakeGrain.cmd`.
- **Terminal** · chạy `npm start`. TakeGrain chạy nền cho tới khi bạn gõ `node ph.mjs stop`. Muốn chạy ngay trong terminal, dùng `npm run serve` rồi Ctrl+C. Mở địa chỉ TakeGrain in ra trên máy.

Giao diện dùng tiếng Anh. Chọn **VI** ở cuối thanh bên, hoặc góc trên bên phải trên điện thoại, để đổi sang tiếng Việt. TakeGrain nhớ lựa chọn này trên trình duyệt.

Trang **Explore** mở đầu tiên. Gõ ý tưởng hoặc chọn một ảnh gợi ý. Trang **What’s inside** cho biết mỗi thư viện chứa gì.

Trong **Library → Styles**, tìm BLOOM., mở phim rồi chọn **Use as a template**. Đổi một vai trò rồi chọn **Copy for AI**. Bản xem thử là 360×640, 30 fps. Mã cảnh, âm nhạc và công thức nằm trong [hai dự án mẫu](examples/projects/demo).

## Hai phim hoàn chỉnh để mổ xẻ

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/films-still.webp">
  <img src="docs/images/films.webp" width="1200" alt="Vài đoạn trong phim POP. và BLOOM.: robot đồ chơi, quả bóng lăn trên đường ray, bông hoa mỉm cười và bảng chốt nhiều màu">
</picture>

**POP.** và **BLOOM.** là hai phim đồ chơi 3D dài 35 giây, kèm đủ mã cảnh, âm nhạc và công thức. Đây là ví dụ về cách làm, video của bạn không cần giống chúng. 59 phong cách còn lại gồm prompt và hình minh họa: bạn dựng phim bằng AI hoặc phần mềm của mình.

## Từ ý tưởng đến dự án

1. Trong **Khám phá**, nhập “Quảng cáo nước hoa 20 giây, khổ dọc, chai thủy tinh, không chữ” và chọn **Lập kế hoạch**.
2. Mở **Công thức** để xem lý do chọn thẻ. Sửa tên, tỷ lệ, thời lượng và hành động từng cảnh. Bản xem trước chưa tạo tệp.
3. Chọn **Tạo dự án**. Trong **Tổng quan**, đánh dấu từng việc đã làm hoặc chọn **Sửa cảnh**. Mở lại ở **Tất cả video**. Bước tiếp theo là việc đầu tiên chưa đánh dấu.
4. Muốn AI viết phân cảnh chi tiết hơn, dùng **Sao chép cho AI** ở phần **Tiến độ sản xuất** và dán vào trợ lý đang mở repo này.

TakeGrain tự ghép thẻ và phác thảo tối đa bốn cảnh trên máy. Trợ lý AI của bạn có thể [viết storyboard riêng](docs/AI.md#project-assistant) với thời lượng khác nhau cho từng cảnh. Danh sách việc do bạn và trợ lý cập nhật. Đánh dấu xong không tự dựng, duyệt hay đăng phim.

## Từ ý tưởng đến công thức

Trong **Khám phá**, mở **Bắt đầu cùng AI**. Bấm **Thử ý tưởng mẫu** để xem ngay gợi ý. Hoặc nhập ý tưởng của bạn ở ô phía trên, đọc lại yêu cầu rồi chọn **Sao chép cho AI**. Dán vào trợ lý đang mở thư mục TakeGrain. Nút sao chép chỉ đưa văn bản vào bộ nhớ tạm.

Trong **Khám phá**, nhập “Quảng cáo nước hoa cao cấp 20 giây, khổ dọc, không chữ”. Sang **Phong cách**, mở **Công thức đề xuất** để xem lý do chọn từng thẻ. Chọn **Thêm vào bộ phối**, kiểm tra vai trò, sửa prompt rồi chọn **Sao chép cho AI**. Công thức được chọn trên máy bằng quy tắc và tài nguyên có sẵn.

Trong **Kho có gì > Chất lượng tài nguyên**, bấm **Kỹ thuật** hoặc **Phong cách** để lọc các mục có prompt. Bản cài với hai phim mẫu có 118 kỹ thuật, 61 phong cách và 56 mẫu dựng ngắn kèm prompt. 1.740 kỹ thuật còn lại chỉ có tên và liên kết tới nguồn. Số mục thực tế tùy kho đang mở.

## Quản lý video có sẵn

1. Mở **Tất cả video**, kéo thả một tệp MP4 thông thường (tối đa 4 GiB) hoặc bấm **Chọn video**. Cần đủ dung lượng cho một bản sao.
2. TakeGrain giữ nguyên tệp gốc, tạo dự án nháp và đọc kích thước, tỷ lệ, tốc độ khung hình trung bình cùng thời lượng. Nhập lại đúng tệp đã nhập sẽ mở lựa chọn cho dự án cũ.
3. Chọn hoặc tạo kênh, điền chủ đề, nội dung và giờ kèm múi giờ rồi lưu nháp. Mở **Lịch đăng** và chọn bài để quay lại video. Nếu chưa muốn lên lịch, đóng hộp thoại. Sau này mở **Tổng quan > Lên lịch đăng** trong dự án.

Nếu trình duyệt không phát được, thử MP4 mã hóa H.264. Với dự án có sẵn hoặc tư liệu thô, xem [hướng dẫn cho AI](docs/AI.md#register-an-existing-mp4).

## Xem lịch đăng

Mở **Quản lý kênh > Hồ sơ**, tạo kênh thủ công và chọn múi giờ. Vào **Soạn bài**, lưu nháp kèm ngày giờ. Kiểm tra **Lịch bài**, đóng hộp thoại rồi mở **Lịch đăng** để xem theo tuần hoặc tháng. Lịch bài dùng giờ của kênh, Lịch đăng dùng giờ Việt Nam (UTC+7). Bản nháp có thể hiện trên lịch khi số bài sắp đăng vẫn bằng 0.

Thêm MP4 vào dự án không tự tạo bài đăng. Lưu nháp hoặc duyệt trên máy không tải video lên mạng. Với kênh thủ công, bạn đặt lịch riêng trên nền tảng. Nhập số liệu ở **Quản lý kênh > Dữ liệu**, sau đó mở **Hiệu quả nội dung**. [Mẫu CSV và cách nối dịch vụ](docs/COMMUNICATIONS.md).

## Thử theo nhu cầu

| Tôi muốn | Lệnh từ thư mục ứng dụng |
|---|---|
| Kiểm tra nơi lưu và công cụ, chỉ đọc | `node ph.mjs doctor --check` |
| Xem dự án | `node ph.mjs list --summary` |
| Phối chất liệu và camera khi ngoại tuyến | `node ph.mjs style mix "Nước hoa" glass-product motion-3d-camera-orbit` |
| Kiểm tra chất lượng và các nhóm nghi trùng | `node ph.mjs resources audit` |
| Tìm kỹ thuật có hướng dẫn riêng | `node ph.mjs find "transition" --kind technique --min-level 2` |
| Tìm kỹ thuật hoặc kho mã trong 21 nguồn | `node ph.mjs find "Three.js"` |
| Xem công thức gốc | `node ph.mjs style show BLOOM.` |
| Phối công thức và giải thích lý do | `node ph.mjs style recipe "Quảng cáo nước hoa 20 giây dọc không chữ"` |
| Gợi ý theo đề bài | `node ph.mjs style suggest "đồ chơi 3D nảy theo nhạc"` |
| Phối hai phim | `node ph.mjs style mix "Quán cà phê" POP.=Camera "BLOOM.=Chất liệu"` |
| Tạo thư mục, brief và bản nháp | `node ph.mjs new morning "Cà phê sáng"` |
| Xây kênh hoặc lên kế hoạch truyền thông | `node ph.mjs guide channels` |
| Xem hồ sơ, lịch và đề bài cho AI | `node ph.mjs channels list` |
| Thử phát hiện lịch quá sát | `node ph.mjs channels review` |
| Thống kê bản trùng, chỉ đọc | `node ph.mjs duplicates` |

**Muốn TakeGrain nhớ một video?** Trong Workbench, ghi chi tiết bạn thích rồi chọn **Good · Save recipe**. Cần FFmpeg và ffprobe. TakeGrain lưu bản phim và công thức theo nội dung tệp. Giữ `source/brief.json`, `source/prompt.txt` và `source/style-recipe.json` cùng dự án để AI khôi phục được cách dựng. Thiếu thông tin thì TakeGrain đánh dấu phần còn thiếu.

## Dữ liệu của bạn

Lần đầu mở hoặc chạy `doctor`, TakeGrain tạo **`~/TakeGrain/Data`** trong thư mục cá nhân của hệ điều hành. Muốn bắt đầu không có hai dự án mẫu, chạy `node ph.mjs init --empty` trước lần đầu. Lệnh này không xoá dữ liệu đã có.

- `projects/` chứa từng video, kịch bản, footage và kết quả. `output/` chứa bản lưu học từ đánh giá. `shared/video/references/` chứa danh mục tham khảo cá nhân.
- Dùng `node ph.mjs use "/đường/dẫn/tuyệt/đối/kho-mới"` với một đường dẫn chưa tồn tại hoặc kho TakeGrain đã khởi tạo. Đóng các tab TakeGrain cũ trước khi đổi kho để tránh tải tài nguyên của phiên mới. Mở lại TakeGrain và kiểm tra `doctor`. Lệnh này chọn kho, không chuyển hay sao chép dự án cũ. Biến `PH_DATA_DIR` đặt đường dẫn riêng cho một phiên và được ưu tiên hơn hồ sơ.
- Người dùng chung tài khoản máy nên chọn kho riêng cho từng người. Các bản clone cùng tài khoản dùng chung vị trí mặc định. Sao lưu thư mục dữ liệu riêng. Khi cập nhật mã, chạy `git pull --ff-only`, rồi `node ph.mjs stop`, rồi `npm start`. Đừng để dữ liệu cá nhân vào repo.

## Phạm vi bản cài

Có sẵn giao diện desktop chạy qua trình duyệt, quản lý dự án, kiểm tra bản nháp, tìm kiếm, phối và học phong cách, hai phim kèm mã, 21 thẻ nguồn, hướng dẫn YouTube và quản lý kênh. Tra thêm 59 phong cách từ [Lemo OpusCar](https://github.com/lemomo-ai/lemo-opuscar), 1.858 kỹ thuật, 56 phong cách dựng và 22 mẫu từ [EditAtlas](https://edit.trysometh.ing/). Đây là chỉ mục tên và liên kết kèm gợi ý thực hành của TakeGrain. Nội dung đầy đủ nằm tại nguồn. Ví dụ, thử `node ph.mjs find "Limited animation"`. Mỗi công cụ có điều kiện cài đặt riêng.

Bản mới không mang theo tài khoản, lịch thật, media khách hàng hay bộ sưu tập riêng của studio. Render 3D cần công cụ bổ sung. Mở **Channels** để nhập CSV, lập lịch và lấy đề bài cho AI. Tùy chọn kết nối YouTube để đọc số liệu và Buffer để theo dõi, đặt lịch, đối chiếu trạng thái. Mỗi người tự cấp quyền riêng. Xem [hướng dẫn AI và render thử](docs/AI.md), [cách kết nối và ví dụ nhập liệu](docs/COMMUNICATIONS.md) và [cấu trúc dữ liệu](docs/product/logic/workspace.md).

## Đồng bộ phong cách, kỹ thuật và prompt từ GitHub

Nhờ AI “Bật đồng bộ phong cách, tìm mẫu đất sét và thử phối với POP.” hoặc chạy lệnh dưới đây. Cần mạng cho lần tải đầu tiên.

```sh
node ph.mjs sources enable
```

Mở lại TakeGrain, vào **Library → Styles → Style source**. Chọn [C++ 3D Styles](https://github.com/petergpt/cpp-3d-styles), [Lemo Opuscar](https://github.com/lemomo-ai/lemo-opuscar) hoặc [MG Styles](https://github.com/Vincentwei1021/mg-styles-15). Bấm vào ảnh để đọc cách làm, mở nguồn hoặc phối với phim mẫu. Các mục có sẵn của Lemo giữ mô tả tiếng Việt. Tìm theo tên gốc, mã hoặc từ khóa như “gỗ” và “đất sét”.

- `node ph.mjs sources status` xem số mục, phiên bản và thời điểm kiểm tra của từng nguồn.
- `node ph.mjs sources sync` tải ngay một lần. Tải lại trang để xem kết quả.
- `node ph.mjs sources disable` tắt tự cập nhật và giữ các ảnh đã tải.

Tự cập nhật mặc định tắt. Khi đã bật, TakeGrain kiểm tra nguồn đến hạn sau 24 giờ lúc mở máy chủ và mỗi giờ trong lúc chạy. TakeGrain đọc danh mục và poster công khai, giữ bản hợp lệ gần nhất nếu mất mạng. Dữ liệu này dùng chung cho các bản cài của cùng tài khoản máy tại `~/.cache/production-house/style-sources/`. TakeGrain không tải phim hay chạy mã của các repo. Kiểm tra điều kiện sử dụng tại nguồn trước khi phát hành.

### Tra cứu và phối nhiều nguồn

Trong **Techniques → GitHub source**, chọn một hoặc nhiều repo. Bật **Has a sample prompt** để tìm theo nội dung prompt. Mở thẻ để sao chép bản gốc hoặc bấm **Use as a template** để phối. Trong **Styles**, dùng bộ lọc **Style source**. Thẻ chỉ có hướng dẫn chữ được liệt kê trong **Look up by name**.

Ví dụ, nhờ AI “Dùng POP. làm mẫu chính, lấy bố cục so sánh sản phẩm từ OpenMontage, chọn một chuyển cảnh từ Video Shotcraft và tìm hiệu ứng âm thanh phù hợp.” AI có thể tra cứu như sau.

```sh
node ph.mjs style list --sources --prompts
node ph.mjs find "product comparison"
node ph.mjs style show directorskill-video-text-to-video
node ph.mjs style mix "So sánh hai sản phẩm" POP. recipe:openmontage-product-comparison
```

Xem [danh sách nguồn và quy tắc tránh trùng](docs/product/logic/workspace.md#github-source). `node ph.mjs style list --sources --stats` cho biết từng nguồn bổ sung có bao nhiêu mục mới, trùng hoặc vượt giới hạn. Số lượng có thể khác nhau giữa các kho cá nhân.

## Ảnh repo trong Tools & lessons

TakeGrain dùng được ngay khi ngoại tuyến với hình minh họa có sẵn. Nếu muốn xem ảnh từ GitHub, hãy nhờ AI đọc [danh sách nguồn](shared/video/repo-covers.json) và chạy lệnh sau trên máy đã có Chrome và Playwright.

```sh
node tools/capture-repo-covers.mjs cpp-3d-styles
```

Bỏ tên cuối để lấy tất cả ảnh trong danh sách. Lệnh chỉ tải ảnh công khai từ GitHub hoặc trang được README của dự án dẫn tới. Ảnh động được chụp tại khung đã chọn. Một số repo dùng thẻ chia sẻ của GitHub. Ảnh lưu ở `~/.cache/production-house/repo-covers/`, riêng trên máy. Tải lại Tools & lessons sau khi chạy. Nếu thiếu ảnh, TakeGrain vẫn mở được bài học.

## Kiểm tra trước khi chia sẻ

- `npm test` kiểm tra luồng khởi tạo, phối mẫu, máy chủ, kênh và lịch. Lệnh này chỉ cần Node.js.
- `npm run test:ui` mở Chrome ở chế độ ẩn và kiểm tra 15 màn hình hoặc trạng thái trên kho mẫu tạm ở hai độ rộng. Cần Chrome và Playwright. Nếu bạn muốn cài riêng Playwright cho bước này, dùng `npm install --no-save --package-lock=false playwright`. Lệnh kiểm tra tự dừng máy chủ thử nghiệm, không mở kho cá nhân.
- Trước khi đẩy thay đổi, đọc `git diff --cached` và chạy `npm run privacy` để kiểm tra nội dung đã stage. Kiểm tra tự động chỉ phát hiện một số loại dữ liệu riêng. Giữ thông báo bản quyền trong [vendor](vendor) và [bộ YouTube](tooling/vendor/youtube-agent-skill/LICENSE).

## Bản quyền và nguồn

Phát hành theo giấy phép [MIT](LICENSE) © 2026 Lê Khoa. Nội dung từ nguồn khác giữ điều khoản gốc. Xem [nguồn bên ngoài và điều khoản](docs/THIRD-PARTY.md).
