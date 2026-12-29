# ClubFlow implementation brief

## PA#3 prompts

Record the original wording of prompts here in chronological order. Record the work and checks in `AI-LOG.md`.

### 2026-11-25 · Tạ Đức Dũng · Task planning

> bạn tôi vừa push requirements đồ án lên, chia task thử cho tôi đi

> tạo một branch mới, đẩy plan này lên cho tôi đi

### 2026-11-26 · Trịnh Duy Nhân · Shared foundation and documentation

> phân tích, liệt kê nhiệm vụ của Nhân trong PA3-PLAN.md và những phần cần thực hiện, những phần có liên quan đến phần cũng Dũng

> cập nhật AGENTS.md, chuẩn bị dữ liêu và API README, không commit

> cập nhật readme và các tài liệu liên quan

> cập nhật brief thành brief cho PA3

> commit phần tài liệu và nêu chi tiết hơn những phần cần thống nhất: đã có những đề xuất gì, những điểm mơ hồ

### 2026-11-27 · Trịnh Duy Nhân · Shared API decisions

> sửa theo đề xuất

> cập nhật 2 nội dung này

> gộp các AI-LOG vào các nhóm cho phù hợp

> gộp các AI-LOG mới cập nhật 2 ngày gần đây vào các nhóm cho phù hợp

### 2026-11-27 · Trịnh Duy Nhân · Seed validation and organization

> kiểm tra và chỉnh sửa dữ liệu mẫu đã đúng contract chưa

> PLEASE IMPLEMENT THIS PLAN:
> ### Hoàn thiện dữ liệu mẫu theo quy ước hiện có
>
> **Thay đổi**
>
> - Chuyển nội dung seed sang `mock/data/seed.mjs`; giữ `mock/data.mjs` làm entry point re-export `createSeedData()` để giữ đường import đã được tài liệu hóa.
> - Giữ nguyên dữ liệu nghiệp vụ và lịch Draft hiện tại; không tự sửa các conflict hoặc mở rộng availability của interviewer trong seed.
> - Cập nhật API README để phân biệt dữ liệu lưu nội bộ với response API. Ghi thay đổi vị trí fixture trong `## Changes`.
> - Ghi prompt và kết quả kiểm tra thực tế vào `brief.md`, `AI-LOG.md`.
>
> **Kiểm tra**
>
> - Chạy lại kiểm tra ID duy nhất, tham chiếu, alias, ngày nộp, trạng thái, qualification, availability và thời lượng.
> - Xác nhận blocker ban đầu vẫn là A01, A02, A04; hai lần tạo seed không chia sẻ dữ liệu mutable.
> - Kiểm tra đường import cũ hoạt động và `git diff --check` đạt.
>
> **Giới hạn và mặc định**
>
> - Chỉ chỉnh tổ chức fixture; chưa thêm trường response, token, PDF hay handler khi chưa có contract tương ứng.
> - Chưa xác nhận API end-to-end hoặc phân quyền bằng kiểm tra seed.
> - Không commit hoặc push.

### 2026-11-27 · Trịnh Duy Nhân · C1/C3/C4 resource contracts

> tạo contract C1, C3, C4

Planning choices: allow a separate Draft alongside the existing Published campaign; allow constrained Published edits before schedule confirmation. The approved plan defines two resource documents, seed-preserving checker examples and documentation-only changes.

> Please implement the plan.

### 2026-11-27 · API contract review

> kiểm tra các contract api đánh giá mức độ phù hợp với yêu cầu project và tài liệu PA3

### 2026-11-28 · Campaign publication and room selection

> cập nhật 2 phương án 1

### 2026-11-28 · Trịnh Duy Nhân · C1/C3 campaign mock

> làm mok C1/C3

> tên nhánh là pa3/mock-c1-c3, push từ nhánh contracts-nhan, push lên

### 2026-11-29 · Tạ Đức Dũng · Contract review and revision

> (screenshot of Nhân's chat message, no typed text) "m coi thu doc tren api-contracts xem ok chua / h t cut tay r / mai moi reset / tuan nay dl nhieu vl"

> oke sửa theo ý bạn đi

### 2026-11-29 · Trịnh Duy Nhân · Contract branch review

> switch và pull từ nhánh pa3/contract-fixes-dung, kiểm tra contract, đánh giá chi tiết, giải thích các đánh giá

> phân tích kĩ phạm vi classroom checker

> tiến độ task hiện tại

> những tài liệu đã chỉnh sửa, commit của nhánh này

### 2026-11-29 · API README walkthrough

> phân tích, giải thích của README api

> phân biệt mock mode, có mode nào bị dư thừa
> giải thích các access của endpoint
> giải thích vai trò các C, sự liên kết của các C

> kiểm tra nội dung 02.campaign.md:
>
> - &#x20;phần Response Schemas, Write fields and lifecycle
> - phần executable examples là các mẫu json trả về hợp lệ cho từng endpoints phải không

> nội dung 02-campaign.md đã hoàn chỉnh chưa

> làm rõ hơn nội dung cần chốt giữa C3 và C4

> gỡ trong C4 trước

> kiểm tra 03-interview-setup.md, có những điểm nào cần thống nhất

> kiểm tra 05-schedule.md và cập nhật theo đề xuất

### 2026-11-29 · Trịnh Duy Nhân · C4 interview setup mock

> Triển khai mock C4 Interview Setup cho ClubFlow PA#3 theo AGENTS.md và docs/api/03-interview-setup.md. Dùng Node built-ins và cách đăng ký route hiện có để thêm GET/PUT/api/executive/campaigns/:campaignId/interview-setup.\
>
> Lưu cấu hình theo từng campaign. Kiểm tra quyền Executive, dữ liệu đầu vào, khóa sau Confirmed và bốn MOCK_MODE theo contract. PUT bị từ chối phải giữ nguyên dữ liệu. Tạo slot khi chưa có đơn. Khi đã có đơn, giữ nguyên slot và từ chối đổi ngày phỏng vấn. Đồng bộ cấu hình với lịch Draft, giữ các assignment và kiểm tra lại bằng logic C8 nếu đã có.\
>
> Xác minh luồng C3 tạo Draft → C4 lưu ngày → C3 publish. Nếu chưa có mock runner, kiểm tra trực tiếp handler với seed và báo phần còn chờ HTTP hoặc C8.\
>
> Giữ các thay đổi hiện có. Không commit hoặc push.

### 2026-11-29 · Trịnh Duy Nhân · C8/C9 schedule mock

> Hoàn tất mock C3/C4 đang sửa và triển khai mock C8/C9. Dùng seed để kiểm tra sinh và sửa lịch, phát hiện xung đột, điều kiện xác nhận và khóa ghi sau xác nhận. Kiểm tra trực tiếp handler bằng Node nếu chưa có runner. Giữ các thay đổi hiện có. Không commit hoặc push.

### 2026-11-29 · Trịnh Duy Nhân · C4 and C8/C9 pre-push review

> kiểm tra nội dung C4, C8/C9 có thể push lên chưa

### 2026-11-29 · Trịnh Duy Nhân · C4 branch push

> push C4 lên nhánh pa3/nhan-mock trước

### 2026-11-29 · Trịnh Duy Nhân · C9 duplicate stored rows

> Sửa lỗi C9 trong schedule.mjs theo 05-schedule.md. Kiểm tra `storedSchedule.rows` trước khi gộp theo `applicationId`: mỗi đơn Shortlisted phải có đúng một dòng. Nếu A01 có hai dòng, GET phải trả `canConfirm: false` và thêm A01 vào `blockingApplicationIds`; POST confirm phải trả `409 SCHEDULE_CONFIRMATION_BLOCKED` với `error.applicationIds: ["A01"]` và giữ nguyên Draft. Dùng chung logic kiểm tra cho GET và confirm. Kiểm thử trực tiếp bằng seed: thêm dòng trùng, xác minh bị chặn, rồi sửa qua C8 PUT và xác nhận thành công. Giữ nguyên contract và các thay đổi hiện có. Không commit, push hoặc mở PR.

### 2026-11-29 · C1/C3/C4 React UI

> Triển khai UI C1/C3/C4 trong `client/` theo `AGENTS.md`, dùng prototype PA#2 làm tham chiếu giao diện và `docs/api/02-campaigns.md`, `docs/api/03-interview-setup.md` làm nguồn contract.

### 2026-11-29 - C1/C3/C4 UI review request

> kiểm tra UI C1/C3/C4 theo prototype PA2

### 2026-11-29 · C1/C3/C4 prototype comparison and safeguards

> Sửa và đối chiếu prototype PA#2 tại index.html, schedule.html và styles.css.
>
> - Ngăn mất dữ liệu chưa lưu khi chuyển C3 ↔ C4 hoặc rời trang. Theo dõi thay đổi và cho người dùng chọn ở lại hoặc bỏ thay đổi.
> - Hiển thị trạng thái chỉ đọc sau khi lịch Confirmed; khóa các thao tác chỉnh sửa, thêm/xóa, lưu và công bố. Chỉ dùng thông tin từ endpoint đã được tài liệu hóa. Nếu contract chưa cung cấp trạng thái cần thiết, báo rõ phần bị chặn; không suy đoán từ status Published và không tự sửa contract/mock.
> - Khôi phục sidebar C3 theo hành trình PA#2: Tạo chiến dịch → Duyệt đơn ứng tuyển → Xếp lịch phỏng vấn. Giữ lối vào C4 riêng, không tạo link giả khi route chưa có. Đặt khối kiểm tra/công bố trong cột editor ở desktop như prototype.
> - Bổ sung chỉ tiêu, mô tả và yêu cầu cho từng vị trí trong preview; lấy từ form hiện tại, không gọi thêm API.
> - Khi validation thất bại, đưa focus tới trường lỗi đầu tiên và giữ liên kết aria giữa trường với thông báo lỗi, kể cả các dòng động.
> - Thay các câu dành cho người dùng có thuật ngữ “API”, “C4”, “PUT” bằng hướng dẫn nghiệp vụ dễ hiểu.
>
> Giữ nguyên các thay đổi hiện có. Không sửa docs/api/, mock/ hoặc các file dùng chung thuộc Dũng. Không thêm dependency, commit hoặc push.

### 2026-11-30 · C1/C3/C4 route date and field-error mapping

> **[P2] C3 mất ngày đã nhập khi sang C4:** tạo mới chỉ lưu nội dung; link thiết lập không truyền `interviewDate`, nên phải chọn lại ngày.
>
> **[P2] C4 ghép lỗi API sai checkbox:** dùng index danh mục thay vì index mảng đã chọn; có thể đánh dấu nhầm phòng hoặc vị trí.
>
> Điều chỉnh nhận xét trước: link `href` bỏ qua hộp thoại React Router, nhưng **vẫn có cảnh báo `beforeunload`**; chưa đủ cơ sở coi đây là lỗi mất dữ liệu.

### 2026-11-30 · C8/C9 schedule UI

> Triển khai UI C8/C9 của Nhân trong `client/` theo `AGENTS.md` và `docs/api/05-schedules.md`. Dùng `schedule.html` của PA#2 làm tham chiếu giao diện. Hoàn thành màn hình lịch nháp và luồng xác nhận, tích hợp với C4 và nền React/API client của Dũng.
>
> Nếu nền chung chưa sẵn sàng, làm trước các component thuộc phạm vi Nhân và ghi rõ điểm tích hợp còn chờ. Giữ nguyên contract, mock và các file Dũng sở hữu. Khi chạy được app, kiểm tra luồng sửa lịch → bị chặn xác nhận → sửa lỗi → xác nhận thành công → chỉ đọc. Báo rõ phần đã xác minh. Không commit, push hoặc mở PR.

### 2026-11-30 - C8/C9 UI review request

> kiểm tra UI C8/C9

### 2026-11-30 · C8/C9 review follow-up

> **[P2] Ẩn lỗi chi tiết API:** chỉ render lỗi `rows.<index>.*`, bỏ qua `rows`, `interviewDate`, `schedule`… Người dùng có thể không biết nguyên nhân lưu/xác nhận thất bại.
>
> **[P2] “Gán khung giờ” lưu luôn các đơn khác:** sửa A01 rồi gán A04 sẽ gửi toàn bộ bản nháp, lưu cả A01 dù chưa bấm “Lưu thay đổi”.
>
> **[P2] Tạo lại ghi đè lịch đã chỉnh:** thao tác thay toàn bộ lịch đã lưu ngay, thiếu cảnh báo hoặc xác nhận thay thế.
>
> **Chưa xác minh trên trình duyệt:** checkout thiếu nền Vite/router/package và mock runner, nên chưa kiểm tra được 360/768/1280 px hay luồng xác nhận thực tế.

### 2026-11-30 - C8/C9 UI re-review request

> kiểm tra lại

### 2026-11-30 · Tạ Đức Dũng · Remaining C2/C5–C7/C10/C11 work and integration

> (screenshot of Nhân's chat message, no typed text) "t vua tao pr / m coi voi lam not di / 10h toi nay nop a / Khan truong"

> (answers to the assistant's form) scope: do all of Dũng's remaining work, integrate Nhân's modules, plus a short PR #3 review; commits: commit in contract → mock → UI order on `pa3/dung-frontend` and push, no merge; contract checker path: not available.

### 2026-11-30 · Tạ Đức Dũng · Submission readiness and Nhân's remaining tasks

> đủ để nộp bài chưa

> nhân bảo tôi làm luôn việc của nhân, nên bạn làm luôn đi

## PA#4 and PA#5 prompts

### 2026-12-02 · Tạ Đức Dũng · Rubric review and task planning

> sắp tới tôi sẽ phải vấn đáp pa4 và pa5, chia việc cho bọn tôi làm với nhé

> bạn thấy được pa4 và pa5 yêu cầu làm gì không

> Đọc PA4 trước đi, xong rồi thì bảo tôi gửi PA5

> PA5 đây

> lên plan chia việc cho tôi và Nhân, sau đó push lên github đi

> mới chia cho pa4 thôi à

### 2026-12-02 · CI contract review, setup and audit

> đọc các contract, lên ý tưởng dựng gateway ci

> dựng format và lint trước, không commit và push

> kiểm tra ci dựng hiện tại đã phù hợp với contract và các task của nhân chưa

### 2026-12-03 · Prompt log synchronization

> đưa các log ai ghi prompt vào brief.md, theo thứ tự thời gian

> gộp các log cùng một đầu việc vào chung một mục. Cột **“Asked for”** chỉ ghi ngắn gọn mình đã yêu cầu gì, không chép nguyên văn prompt.
>
> Cụ thể, thay vì viết nguyên prompt vào **“Asked for”**, tìm các mục cùng chủ đề hoặc cùng task rồi gộp lại thành một mục duy nhất với phần **“Asked for”** mô tả ngắn yêu cầu.

### 2026-12-03 · Format and lint checks

> kiểm tra các format check và lint cho các file

> sửa tệp định dạng prettier

> push lên

> giải thích từng file, tại sao lại báo lỗi lint, khi push lên thì ci không còn báo lỗi lint

### 2026-12-03 · PA#4 rules and self-assessment

> cập nhật AGENTS.md và self_assessment theo yêu cầu PA4

### 2026-12-03 · Backend architecture and database documentation

> đọc tài liệu, api contract, đề xuất schema, migration và seed, không sửa, viết code, commit

> cụ thể schema đề xuất, vẽ quan hệ bảng, các thuộc tính của từng bảng, fk, pk, thuộc tính dùng index

> ý nghĩa của từng bảng

> cần có tài liệu về architect và database không, không chỉnh sửa, tạo file, đề xuất tên, location

> cập nhật các tài liệu này

> thêm sơ lược về các bảng: ý nghĩa của các bảng

> kiểm tra contract database, các bảng hiện tại đã hợp lí cho logic, có các bảng thừa, có khả năng gộp bảng không

> vẽ sơ đồ các bảng cùng với fk

> có thể thêm vào database.md không, chưa thêm

> mỗi sơ đồ erd thêm vào sau sơ đồ quan hệ

> ý tôi là er và erd, không phải vẽ chi tiết các bảng

> sửa lại sơ đồ ban đầu và thêm erd

> khôi phục sơ đồ gốc chưa đúng

> những bảng có thế gộp lại được

> gộp bảng

> chi tiết bảng cho erd

> push lên nhánh

### 2026-12-03 · Trịnh Duy Nhân · PostgreSQL demo seed

> tạo seed cho tài liệu database hiện tại, giải thích các quyết định

### 2026-12-04 · PostgreSQL demo seed verification

> kiểm tra seed

> liệt kê các kịch bản kiểm tra

> chi tiết về kiểm tra các đơn, lịch và dữ liệu ban đầu, 5 cv mẫu

> về lí do chọn kịch bản cho những trường hợp gì, có trường hợp bị bỏ sót không

> đề xuất cập nhật seed mới

> cập nhật theo đề xuất

### 2026-12-05 · Tạ Đức Dũng · Express skeleton, sign-in and test harness

> (screenshot of Nhân's chat message, no typed text) "t ms tao pr r / m len m coi voi lm may task cua m ik / xong t lam tiep"

> (answers to the assistant's form) order: push the skeleton, sign-in and test harness first so Nhân can start his routes, then continue with the rest; commits: commit as I go on `pa4/dung-server` (based on PR #5's head) and push; open a PR to Nhân's branch, no merge.

### 2026-12-05 · Trịnh Duy Nhân · Review the R1 publication contract before testing

```text
Làm phần 1 của ClubFlow PA#4 thuộc trách nhiệm của Nhân: đọc hợp đồng API cho C1/C3/C4 và viết test HTTP R1 trước khi triển khai.\
\
Đọc AGENTS.md, rubric PA#4 chính thức, REQUIREMENTS.md §12, PA4-PA5-PLAN.md và các tệp docs/api/README.md, docs/api/02-campaigns.md, docs/api/03-interview-setup.md. Kiểm tra scaffold Express, migrations, seed và bộ test HTTP hiện có trên nhánh đang dùng.\
\
1\. Đối chiếu hợp đồng C1/C3/C4 với rubric. Kiểm tra mỗi ví dụ thực thi có cặp request và expected response, và mỗi tệp tự tạo đủ trạng thái qua API từ một seed mới. Nếu cần sửa hợp đồng, nêu chính xác chỗ cần đổi và dừng để tác giả review, commit thay đổi trước khi viết test.\
2\. Nếu hợp đồng đã đủ, thêm test HTTP thật có tên tiếng Anh bắt đầu bằng R1. Dùng bộ test hiện có, PostgreSQL dành riêng cho test và APP_TODAY. Tạo trạng thái bổ sung qua API.\
3\. Kiểm tra ba trường hợp từ chối publish: thiếu trường bắt buộc, ngày đóng trước ngày mở và vị trí thiếu quota hợp lệ. Kiểm tra phản hồi 400 theo error envelope chung, lỗi đúng trường và campaign vẫn là Draft. Thêm luồng hợp lệ sửa dữ liệu, publish thành công và đọc được campaign qua API công khai. Route chưa tồn tại phải làm test fail.\
4\. Chạy các test R1 và báo lỗi thực tế. Phân biệt lỗi do route chưa có, hành vi sai và lỗi môi trường. Kiểm tra \`git diff -- server/test docs/api\`, sau đó dừng để tác giả review và commit test đỏ.\
\
Trong bước này, đừng triển khai route, sửa seed, sửa assertion hiện có, ghi AI-LOG.md hoặc brief.md, commit hay push.
```

> đề xuất chỉnh sửa hợp đồng

> thực hiện lại với thay đổi sau khi merge pr 6

> thực hiện lại

> cập nhật thêm

> thực hiện phần 1 với yêu cầu ban đầu

> push lên

### 2026-12-05 · Trịnh Duy Nhân · Verify C1/C3/C4 contracts and write the red R1 tests

```text
Làm phần 1 của ClubFlow PA#4 thuộc trách nhiệm của Nhân: kiểm tra lại hợp đồng API cho C1/C3/C4 và viết test HTTP R1 trước khi triển khai.\
\
Đọc AGENTS.md, rubric PA#4 chính thức, REQUIREMENTS.md §12, PA4-PA5-PLAN.md và các tệp docs/api/README.md, docs/api/02-campaigns.md, docs/api/03-interview-setup.md. Kiểm tra scaffold Express, migrations, seed và bộ test HTTP hiện có trên nhánh đang dùng.\
\
1\. Đối chiếu hợp đồng C1/C3/C4 với rubric. Kiểm tra mỗi ví dụ thực thi có cặp request và expected response, và mỗi tệp tự tạo đủ trạng thái qua API từ một seed mới. Nếu cần sửa hợp đồng, nêu chính xác chỗ cần đổi và dừng để tác giả review, commit thay đổi trước khi viết test.\
2\. Nếu hợp đồng đã đủ, thêm test HTTP thật có tên tiếng Anh bắt đầu bằng R1. Dùng bộ test hiện có, PostgreSQL dành riêng cho test và APP_TODAY. Tạo trạng thái bổ sung qua API.\
3\. Kiểm tra ba trường hợp từ chối publish: thiếu trường bắt buộc, ngày đóng trước ngày mở và vị trí thiếu quota hợp lệ. Kiểm tra phản hồi 400 theo error envelope chung, lỗi đúng trường và campaign vẫn là Draft. Thêm luồng hợp lệ sửa dữ liệu, publish thành công và đọc được campaign qua API công khai. Route chưa tồn tại phải làm test fail.\
4\. Chạy các test R1 và báo lỗi thực tế. Phân biệt lỗi do route chưa có, hành vi sai và lỗi môi trường. Kiểm tra \`git diff -- server/test docs/api\`, sau đó dừng để tác giả review và commit test đỏ.\
\
Trong bước này, đừng triển khai route, sửa seed, sửa assertion hiện có, ghi AI-LOG.md hoặc brief.md, commit hay push.
```

### 2026-12-05 · Trịnh Duy Nhân · Request the C1/C3/C4 implementation

```text
Triển khai C1, C3 và C4 của ClubFlow PA#4 theo AGENTS.md, rubric chính thức, REQUIREMENTS.md §12 và các hợp đồng API đã commit trong docs/api/02-campaigns.md và 03-interview-setup.md.\
\
\- C1: Làm API danh sách và chi tiết campaign công khai. Chỉ trả campaign Published, tính trạng thái tuyển theo APP_TODAY và làm đúng contract về bộ lọc, dữ liệu trả về và 404.\
\- C3/R1: Làm API Executive tạo, đọc, sửa và publish campaign. Khi publish thiếu hoặc sai dữ liệu, trả 400 kèm lỗi từng trường và giữ campaign ở Draft.\
\- C4: Làm API Executive đọc và lưu thiết lập phỏng vấn. Kiểm tra ngày, khung giờ, thời lượng, phòng, interviewer và các ràng buộc khi đã có đơn. Khóa các thao tác ghi C3/C4 sau khi lịch Confirmed.\
\
Dùng middleware, error envelope và PostgreSQL pool hiện có. Tách route khỏi truy cập dữ liệu, dùng truy vấn có tham số và transaction cho thao tác ghi nhiều bảng. Phối hợp với Dũng nếu cần sửa phần dùng chung.\
\
Chạy npm test trong server, format:check và lint ở root. Dùng Classroom checker chạy từng file 02 và 03, seed và restart trước mỗi file. Kiểm tra git diff -- server/test docs/api và báo kết quả cùng phần chưa xác minh.\
\
Nếu cần đổi test, contract hoặc seed để pass, dừng và báo điểm không khớp. Ngoài phạm vi: C8/C9. Chưa commit
```

### 2026-12-05 · Trịnh Duy Nhân · Prepare the campaign branch

> vậy tạo nhánh và push lên

> đề xuất tên nhánh khác, bắt đầu là pa4/ với không có codex

> tạo và push lên

### 2026-12-05 · Trịnh Duy Nhân · Verify the committed R1 test before implementation

```text
Triển khai C1, C3 và C4 của ClubFlow PA#4 theo AGENTS.md, rubric chính thức, REQUIREMENTS.md §12 và các hợp đồng API đã commit trong docs/api/02-campaigns.md và 03-interview-setup.md.\
\
Trước khi sửa code, xác minh tác giả đã commit test HTTP R1 và chạy lại để thấy test đỏ đúng lý do. Nếu chưa đủ điều kiện, dừng và báo rõ.\
\
\- C1: Làm API danh sách và chi tiết campaign công khai. Chỉ trả campaign Published, tính trạng thái tuyển theo APP_TODAY và làm đúng contract về bộ lọc, dữ liệu trả về và 404.\
\- C3/R1: Làm API Executive tạo, đọc, sửa và publish campaign. Khi publish thiếu hoặc sai dữ liệu, trả 400 kèm lỗi từng trường và giữ campaign ở Draft.\
\- C4: Làm API Executive đọc và lưu thiết lập phỏng vấn. Kiểm tra ngày, khung giờ, thời lượng, phòng, interviewer và các ràng buộc khi đã có đơn. Khóa các thao tác ghi C3/C4 sau khi lịch Confirmed.\
\
Dùng middleware, error envelope và PostgreSQL pool hiện có. Tách route khỏi truy cập dữ liệu, dùng truy vấn có tham số và transaction cho thao tác ghi nhiều bảng. Phối hợp với Dũng nếu cần sửa phần dùng chung.\
\
Chạy npm test trong server, format:check và lint ở root. Dùng Classroom checker chạy từng file 02 và 03, seed và restart trước mỗi file. Kiểm tra git diff -- server/test docs/api và báo kết quả cùng phần chưa xác minh.\
\
Nếu cần đổi test, contract hoặc seed để pass, dừng và báo điểm không khớp. Ngoài phạm vi: C8/C9, AI-LOG.md, brief.md, commit và push.
```

> commit cho tôi

> triển khai lại C1 C3 C4

### 2026-12-05 · Trịnh Duy Nhân · Audit campaign edge cases and reconcile the documentation

> kiểm tra lại, còn sót những trường hợp khác không. Không sửa code

> cập nhật thêm các trường hợp kèm với tài liệu

> cập nhật code

> đối chiếu lại tài liệu vừa chỉnh, không viết các trường hợp thừa, kiểm tra ở các contract khác

### 2026-12-05 · Trịnh Duy Nhân · Cover and fix campaign write ID limits

> cập nhật code

> chỉnh phần C3

> commit test

> chỉnh C3

### 2026-12-05 · Trịnh Duy Nhân · Push the ID tests and replay the contract

> push lên

> đối chiếu với contract, chạy lại

> push lên

### 2026-12-05 · Trịnh Duy Nhân · Red HTTP tests for R5, R6 and S3

```text
Theo AGENTS.md và docs/api/05-schedules.md, viết test HTTP tiếng Anh cho R5, R6 và S3, chạy trên PostgreSQL test với APP_TODAY.\
\
\- R5: Chỉ xếp đơn Shortlisted, chọn tổ hợp hợp lệ đầu tiên theo thứ tự contract và trả lý do Unassigned khi không xếp được.\
\- R6: Kiểm tra riêng xung đột applicant, interviewer và phòng. Hai dòng phải chỉ ra nhau, và xung đột phải hết sau khi sửa.\
\- S3: Gọi một route đọc lịch C8 với Origin http\://attacker.example. Yêu cầu 200 và không có Access-Control-Allow-Origin: \* hay phản chiếu origin đó.\
\
Nếu contract cần sửa, báo điểm lệch và dừng để tác giả commit contract trước. Chạy test, báo lý do đỏ và kiểm tra git diff -- server/test docs/api. Dừng để tác giả commit test. Không triển khai route, sửa seed, ghi AI-LOG.md hay brief.md, commit hoặc push.
```

### 2026-12-05 · Trịnh Duy Nhân · Extend the schedule tests

> cập nhật các test

### 2026-12-06 · Trịnh Duy Nhân · Implement C8 draft scheduling and CSV export

```text
Sau khi xác minh commit test đỏ R5/R6/S3, triển khai C8 theo AGENTS.md và docs/api/05-schedules.md: đọc, sinh, lưu lịch Draft và xuất CSV.\
\
Khi sinh lịch, chỉ xếp đơn Shortlisted theo thứ tự contract, dùng thời lượng của campaign và trả lý do Unassigned. Khi lưu, kiểm tra lại điều kiện của interviewer, thời gian rảnh và xung đột applicant/interviewer/phòng. Dùng transaction cho thao tác ghi lịch. Giữ CORS tắt khi dùng proxy cùng origin.\
\
Chạy các test R5/R6/S3 và kiểm tra git diff -- server/test docs/api. Nếu cần đổi test, contract hoặc seed để pass, dừng và báo. Không ghi AI-LOG.md hay brief.md, commit hoặc push.
```

### 2026-12-06 · Trịnh Duy Nhân · Review C1/C3/C4 against the Express contracts

```text
Review diff PA#4 của C1/C3/C4 theo AGENTS.md và docs/api/02-campaigns.md, 03-interview-setup.md. Kiểm tra campaign công khai, trạng thái tuyển theo APP_TODAY, lỗi publish 400 theo từng trường, Draft giữ nguyên khi bị từ chối và quy tắc đổi thiết lập khi đã có đơn. Chạy R1 và replay 02/03 từ seed riêng nếu có môi trường. Chỉ báo lỗi có căn cứ, kèm vị trí và ảnh hưởng.
```

### 2026-12-06 · Trịnh Duy Nhân · Write red HTTP tests for R7

```text
Khi C8 đã chạy được, viết test HTTP R7 theo AGENTS.md và docs/api/05-schedules.md. Bắt đầu từ seed mới và tạo trạng thái bổ sung qua API.\
\
Kiểm tra xác nhận trả 409 đúng mã lỗi và kèm blockers khi tuyển còn mở, còn đơn chưa duyệt hoặc còn đơn Shortlisted thiếu lịch hợp lệ. Sau đó sửa lịch qua API, xác nhận thành công, kiểm tra lịch vẫn đọc được và các thao tác ghi campaign, thiết lập, đơn/duyệt đơn và lịch bị từ chối theo contract.\
\
Chạy test để thấy đỏ đúng lý do, kiểm tra git diff -- server/test docs/api rồi dừng để tác giả commit. Không triển khai C9, sửa seed, ghi AI-LOG.md hay brief.md, commit hoặc push.
```

### 2026-12-06 · Trịnh Duy Nhân · Implement C9 and verify confirmed reads

```text
Sau khi xác minh commit test đỏ R7, triển khai C9. Kiểm tra điều kiện xác nhận và cập nhật trạng thái trong cùng transaction. Trả 409 kèm blockers theo contract. Phối hợp với Dũng để các thao tác ghi cùng campaign tuân thủ khóa sau xác nhận, kể cả khi request chạy đồng thời.\
\
Chạy npm test trong server, format:check và lint ở root. Seed và restart trước khi replay 05-schedules.md. Kiểm chứng C6/C10/C11 sau một lần xác nhận hợp lệ qua API. Kiểm tra git diff -- server/test docs/api và báo phần chưa xác minh.\
\
Nếu cần đổi test, contract hoặc seed để pass, dừng và báo. Không ghi AI-LOG.md hay brief.md, commit hoặc push.
```

### 2026-12-06 · Trịnh Duy Nhân · Review C9 confirmation and campaign write locks

```text
Review C9 theo docs/api/05-schedules.md. Kiểm tra 409 và blockers khi tuyển còn mở, còn đơn chưa duyệt hoặc còn đơn Shortlisted thiếu lịch hợp lệ. Kiểm tra xác nhận thành công, đọc và xuất lịch sau xác nhận, cùng khóa ghi C3/C4/C5/C7/C8/C9. Đối chiếu các đường ghi đồng thời với cơ chế khóa theo campaign. Chạy R7 và báo lỗi theo mức độ ảnh hưởng.
```

### 2026-12-06 · Trịnh Duy Nhân · Review R7 concurrent writes and CSV assertions

```text
P3 thiếu ca ghi đồng thời: R7 gửi các yêu cầu ghi sau khi xác nhận đã hoàn tất. Nếu một handler bỏ khóa campaign nhưng vẫn kiểm tra trạng thái `Confirmed`, R7 vẫn có thể qua.&#x20;
P3 kiểm tra csv chưa đủ: R7 chỉ kiểm tra 200 và kiểu text/csv. CSV sai tên tệp, thiếu cột hoặc thiếu dòng vẫn có thể qua. Kiểm tra HTTP bổ sung đã xác minh các phần này.
```

### 2026-12-06 · Trịnh Duy Nhân · Review CSV escaping cases

> review lại

```text
**P3 — Kiểm tra CSV chưa bao phủ ký tự cần escape.** Dữ liệu hiện tại cho phép dựng dòng kỳ vọng bằng `join(',')`. Nếu một tiêu đề có dấu phẩy, dấu ngoặc kép hoặc xuống dòng, phép so sánh có thể báo lỗi dù CSV đúng hợp đồng. Với dữ liệu hiện tại, lỗi hồi quy làm mất escape cũng có thể lọt qua.
```

### 2026-12-06 · Trịnh Duy Nhân · Record the campaign contract requests and evidence

> cập nhật các log và brief cho các yêu cầu, bỏ qua các câu hỏi và không push, commit

### 2026-12-06 · Tạ Đức Dũng · Final check of the merged pa4/docs before submission

> (screenshot of Nhân's chat messages, no typed text) "ms merge lên pa4/docs r / xem thử ok chưa / có j sửa thêm r nộp luôn i" · (my reply) "oke"

### 2026-12-29 — Tạ Đức Dũng — PA#6: redesign the interface

> xong hết rồi, bây giờ có một vấn đề là UI đang quá xấu. Hãy đi research các skill làm UI rồi enhance lại UI sao cho nó vừa đẹp, vừa UX tốt. Coi xem những app tương tự mà thế giới làm có UI như nào, chọn ra style có UX tốt nhất và là UI theo nó

### 2026-12-29 — Tạ Đức Dũng — PA#6: colours and dark theme

> màu này theo bạn đã tối ưu nhất cho app chưa, rồi sáng tối đâu

### 2026-12-29 — Tạ Đức Dũng — PA#6: small interface defects

> (screenshot of three dropdowns whose arrows touch the right border) mấy cái mũi tên đi xuống đang bị sát quá nè. Bây giờ nhé, duyệt qua lại một lượt rồi tối ưu lại mấy lỗi UI nhỏ nhỏ như này đi. Lên github xem có skill nào để tối ưu mấy chuyện này không

### 2026-12-29 — Tạ Đức Dũng — PA#6: reopen a Draft from the home page

> nhưng từ đây mở được trang chiến dịch mùa đông không, lỡ thầy hỏi vậy thì sao

> nhân ok rồi, sửa đi

## Handoff for future implementation prompts

This section is the prepared handoff. The prompts above record work already requested. For each new task, name the feature, allowed files and expected checks, and refer to this handoff.

### Project and ownership

Build the ClubFlow PA#3 main flow from the visitor viewing a published campaign to the applicant seeing a published result. Use the Classroom PA#3 rubric, `REQUIREMENTS.md`, `AGENTS.md` and the API contract in `docs/api/`. Reuse the PA#2 pages as design and sample-data references.

Use React with Vite in `client/`, React Router, bundled plain CSS and accessible native form controls with React state. Ask before adding any other dependency. Nhân owns C1, C3, C4, C8 and C9. Dũng owns C2, C5–C7, C10 and C11, the shared frontend and the mock runner. Coordinate shared contracts and cross-feature data with the other owner before wiring the screens.

### Main flow

| Step | Role | What must work |
| --- | --- | --- |
| C1 | Visitor | Show the published campaign, instructions, dates, departments, positions, quotas, descriptions and requirements. Apply takes a signed-out visitor to sign-in. |
| C2 | All roles | Sign in with a demo account and land on the corresponding home. Redirect signed-out users from protected routes and return them to their requested route after sign-in. Clear the session on sign-out. Show a not-found screen for unknown routes. |
| C3 | Executive | Create a campaign with editable department and position rows. Save a draft, preview and publish. Show field messages for invalid data and preserve the draft. |
| C4 | Executive | Assign qualified interviewers to positions, enter availability, select rooms and set one interview duration of 15, 20 or 30 minutes. |
| C5 | Applicant | Submit an application with student details, a PDF CV up to 5 MB, a statement up to 300 words and availability from club slots. Reopen the existing application for the same position. A second position creates a separate application. A closed campaign refuses submission and preserves input. |
| C6 | Applicant | Show only the signed-in applicant's applications, each with its own screening status. Show time and room after confirmation, and Pass or Fail after publication. |
| C7 | Executive | Review applications with computed statistics, search, filter, sort, pagination and CSV export. Show CV, statement and an Executive-only note in a detail panel alongside the list. Keep list filters when closing the panel. Shortlist or reject only the selected application. |
| C8 | Executive | Generate and edit the draft schedule. Show Proposed, Conflict with the affected applications, or Unassigned with a reason. Support Edit, Resolve, Assign Slot, Save Changes and export. Recheck qualification, availability and overlaps after each edit. |
| C9 | Executive | Confirm only after applications close, all applications are reviewed and every shortlisted application has one valid interview. Identify blocking applications. Keep campaign configuration, screening and schedule read-only after confirmation. |
| C10 | Interviewer | Show only assigned confirmed interviews and their CVs. Allow one assessment per interview. |
| C11 | Executive and Applicant | Record and publish Pass or Fail per application. Show the result and an in-app notification to the application owner. |

Use one timeline everywhere: applications 2026-10-20 through 2026-11-05 and interviews on 2026-11-10. A01/A02 belong to the same student and different positions. Keep their decisions independent. Use separate people for applicants and interviewers. The PA#2 draft illustrates a real A01/A02 overlap, A03 Proposed and A04 Unassigned. Fix the blockers before showing a confirmed schedule. Derive counts from API data. Keep the list and review panel readable at every width, omit verification claims and omit template footers.

### Contract and integration

- Use the resource contracts in `docs/api/` as the source for methods, paths, fields, roles and responses. The proposed table in the API README is a route index. Wait for the resource contract before implementing a consumer. If a needed endpoint or response is missing, stop that part and report what is missing.
- During frontend tasks, leave `docs/api/` and `mock/` untouched. Handle contract and mock authoring as explicitly scoped tasks. Keep the order contract, mock, then UI in Git and record later API changes under `## Changes`. Commit and push only when asked.
- Call only relative `/api` paths through the shared client. Send the Bearer token on protected calls. Proxy `/api` to the mock in Vite development and preview. Keep business records in the API. Render loading, error with Retry, empty and success on each data screen. Retry works without a reload after switching the mock back to normal.
- Validate forms before sending. Show API `400` field errors beside the matching controls, including dynamic rows, with accessible associations. Preserve valid input on refusal and prevent duplicate submissions while busy.

### Review and evidence

1. Walk C1–C11 using the Executive, Applicant and Interviewer demo accounts and the public visitor entry. Check independent decisions for A01/A02, refusal before schedule confirmation, read-only state afterward and private data boundaries.
2. Start the mock in `normal`, `slow`, `error` and `empty` via `MOCK_MODE`. Check loading, visible errors, Retry after restart, empty list messages and zero counts. Use the request log to check repeated requests and compare the frontend's request paths with the contract.
3. Open and reload every browser route listed in `FRONTEND.md` directly on the production preview. Check 360, 768 and 1280 px with no page overflow or clipping. Check long Vietnamese names, 44 px standalone controls at 360 px, visible keyboard focus, meaningful landmarks, one logical `h1`, ordered headings, labelled inputs and links versus buttons. Validate the rendered HTML of the main screens in the W3C checker.
4. Run the Classroom contract checker against a fresh normal-mode mock. Build a fresh `client/dist/` and check the preview with external network access off. Record actual results and remaining gaps in `AI-LOG.md`, `FRONTEND.md` and `SELF_ASSESSMENT_REPORT.md`.

### 2026-12-07 — Trịnh Duy Nhân — Prepare the PA#5 hand-in

> Cập nhật self accessment của PA5, chốt commit `final`, chạy ba gate từ bản sao sạch để tạo `checks/gates-final.txt`, chụp Actions thật vào `checks/ci-runs.png`, rồi đóng ZIP PA#5 kèm `.git` và bản build dùng cho PA#6.

### 2026-12-07 — Tạ Đức Dũng — Review PR #11 and submit PA#4 and PA#5

> (screenshot of Nhân's chat messages, no typed text) "moi tao pr len ay / kt thu r nop nhe thay / ca pa4 pa5 luon nhe"

### 2026-12-27 — Tạ Đức Dũng — PA#6: read the requirements, split the work and do Dũng's part

> kiểm tra pa6 xem yêu cầu làm cái gì rồi làm đi

> tôi mở sẵn browse tài khoản trường rồi đó, sẵn gg classroom luôn rồi, xài browse này đi

> chưa cài, tự cài dùm tôi đi · chia việc cho tôi và nhân trước, xong sau đó làm phần của tôi trước rồi push lên đi

### 2026-12-27 — Tạ Đức Dũng — PA#6: slides, demo script and oral study notes

> làm luôn slide cho nhân đi, xong viết kịch bản demo với tài liệu ôn vấn đáp cho tôi

### 2026-12-27 — Tạ Đức Dũng — PA#6: publish the recording and hand in

> nhân ok rồi, đăng video lên youtube với điền form nộp bài luôn cho tôi đi
