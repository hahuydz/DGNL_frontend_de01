# BÀI LÀM – ĐÁNH GIÁ NĂNG LỰC FRONTEND (K24)

- **Mã đề:** 01
- **Họ tên: HÀ Quang Huy**
- **Lớp: CNTT3**
- **Link repository:https://github.com/hahuydz/DGNL_frontend_de01 **
- **Hệ điều hành (Windows/macOS):**
- **Mã commit P2 đã nộp trước phút 90 (gõ `git log --oneline -1`):**
- **Phiên bản Node.js (gõ `node -v`):**

## 4.1. Giao diện danh sách sản phẩm

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục officemart_admin. Đánh dấu `[x]` vào các mục đã làm để tự kiểm tra.

- [x] 4.1.1. Bố cục trang
- [x] 4.1.2. Bảng sản phẩm
- [x] 4.1.3. Định dạng dữ liệu
- [ ] 4.1.4. Hiển thị trên điện thoại

## 4.2. Thêm, sửa, xoá sản phẩm qua API

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục officemart_admin.

- [ ] 4.2.1. Tải danh sách
- [ ] 4.2.2. Form thêm sản phẩm
- [ ] 4.2.3. Gửi form
- [ ] 4.2.4. Sửa sản phẩm
- [ ] 4.2.5. Xoá sản phẩm

## 4.3. Tìm kiếm, lọc và phân trang

> Pha 2 – mức AI-2 (được dùng AI, ghi nhật ký ở Mục 4.3.5).

> Mục 4.3.1 đến 4.3.3 và ý c của Mục 4.3.4 chấm trực tiếp trên mã nguồn.

- [x] 4.3.1. Tìm kiếm và lọc
- [x] 4.3.2. Phân trang
- [x] 4.3.3. Đồng bộ URL

### 4.3.4. Phản biện mã do AI sinh

#### a) Thao tác làm danh sách hiển thị sai

Các bước thao tác:

```text
1. Chạy API chậm bằng `npm run api:cham`.
2. Chạy `npx vitest run src/ai/useProductSearch_ai.experiment.test.jsx`.
3. Bài test mount hook AI với q="ban", đổi ngay sang q="chuot", chờ response chuột nhanh rồi chờ response bàn chậm.
```

Kết quả hiển thị:

```text
Response q="chuot" hiển thị trước (tên bắt đầu bằng "Chuột"). Sau đó response q="ban" về muộn và hook AI đổi danh sách sang sản phẩm tên bắt đầu bằng "Bàn", dù tham số hiện tại vẫn là q="chuot".
Test thực nghiệm chạy thật với API mock chế độ cham và PASS khi xác nhận lần ghi đè sai này. Đo riêng API: q="ban" khoảng 2860 ms, q="chuot" khoảng 111 ms.
```

Kết quả đúng:

```text
Sau khi q hiện tại là "chuot", danh sách vẫn chỉ thuộc kết quả tìm kiếm "chuot"; response cũ của "ban" không được phép cập nhật giao diện.
```

#### b) Vì sao hook hiển thị sai

Trong `useProductSearch_ai.js`, mỗi lần `params` đổi, `load()` chạy request mới nhưng không hủy request trước và cũng không kiểm tra request nào còn mới nhất. Mỗi request gọi `setData`/`setTotal` khi hoàn tất, nên response `ban` chậm có thể ghi đè response `chuot` nhanh; `finally` của request cũ còn có thể tắt loading khi request mới chưa xong.

#### c) Hook đã sửa

> Chấm trực tiếp trên file src/hooks/useProductSearch.js và trang danh sách.

Hook mới debounce q 400 ms, truyền `AbortController.signal` cho axios, hủy request khi query/filter/page đổi hoặc component unmount, và bỏ qua mọi cập nhật state nếu signal đã bị hủy. Lỗi, loading, empty và retry được giữ trên trang.

### 4.3.5. Nhật ký dùng AI (giữ – sửa – loại bỏ)

> Ghi ít nhất 2 lần dùng AI có ảnh hưởng đến mã nộp. Không dùng AI trong Pha 2 thì xoá bảng và ghi "Không sử dụng AI trong Pha 2".

| Lần | Câu lệnh chính gửi cho AI | Đoạn mã hoặc ý AI đưa ra (file) | Quyết định (giữ/sửa/loại bỏ) | Lý do | Bằng chứng kiểm chứng (chạy thử gì, kết quả) |
|---|---|---|---|---|---|
| 1 | Prompt gốc ghi trong hook AI: “Viết custom hook tải danh sách sản phẩm theo từ khoá, danh mục, trạng thái và trang.” | Hook `useProductSearch_ai.js`: gọi API trong `useEffect`, cập nhật data/total khi request hoàn tất. | Loại bỏ làm hook chính; giữ nguyên file để đối chứng | Không abort hoặc nhận diện response cũ nên có race condition. | `npm run api:cham` + `npx vitest run src/ai/useProductSearch_ai.experiment.test.jsx`: PASS; q=ban về sau q=chuot và ghi đè dữ liệu. |
| 2 | “Tạo file: `src/hooks/useProductSearch.js`”; “Hủy request cũ khi tham số tìm kiếm hoặc bộ lọc thay đổi bằng `AbortController`”; “Sử dụng signal để truyền tín hiệu hủy đến request API nếu axiosClient hỗ trợ”; “Cleanup đúng khi component unmount”; “Không để request đã bị hủy cập nhật state.” | Hook mới `src/hooks/useProductSearch.js`: debounce q, truyền signal, bỏ qua response bị hủy; `src/App.jsx`: query URL điều khiển filter và page. | Giữ | Đáp ứng request mới nhất, đồng bộ URL/UI và giới hạn thay đổi trong mục 4.3. | `npx vitest run src/App.test.jsx src/hooks/useProductSearch.test.jsx tu_kiem_tra/tu_kiem_tra.test.jsx`: PASS, 11 tests; kiểm tra debounce 400 ms, abort, URL, Back/Forward, filter, error/empty và page sai. |

## Ghi chú (không tính điểm)

Từ khóa chỉ có khoảng trắng được trim và không gửi tham số `q` rỗng đến API. `page` không phải số nguyên dương (ví dụ `abc`, `0`, `-3`) được chuẩn hóa về 1; nếu page lớn hơn số trang cuối, URL được thay bằng trang cuối sau khi API trả `total`. API trả `total=120`; mỗi request dùng `limit=10`.

Thực nghiệm race condition được kiểm chứng bằng test tự động mount hook AI với API chậm thật, không phải thao tác trực tiếp trên trình duyệt. Nếu cần quan sát bằng UI, tạm thời đổi hook đang import trong `src/App.jsx` sang `src/ai/useProductSearch_ai.js`, chạy `npm run api:cham`, gõ `ban`, rồi đổi nhanh thành `chuot`; sau khi ghi nhận, khôi phục import `src/hooks/useProductSearch.js`.
