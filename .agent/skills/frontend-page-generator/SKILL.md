---
name: frontend-page-generator
description: >-
  Use this skill when creating a new React page, layout, modal, table, or form
  using Ant Design and React Router in the frontend codebase.
---

# Frontend Page Generator Runbook

Runbook này hướng dẫn cách tạo màn hình (Page) và các Component liên quan bằng ReactJS, TypeScript và Ant Design theo kiến trúc quy định.

---

## 1. Cấu Trúc File Cho Một Màn Hình Mới

Khi tạo màn hình cho một feature (ví dụ: `projects` hoặc `profile`):

```text
code/frontend/src/
├── pages/
│   ├── projects/
│   │   ├── project-list-page.tsx     # Màn hình danh sách dự án
│   │   └── project-detail-page.tsx   # Màn hình chi tiết dự án
│   └── profile/
│       ├── profile-page.tsx          # Trang hồ sơ cá nhân độc lập
│       └── change-password-page.tsx  # Trang đổi mật khẩu độc lập
├── components/
│   ├── common/
│   │   └── user-avatar.tsx           # Component avatar đồng bộ uploads cục bộ
│   └── features/
│       └── projects/
│           ├── project-card.tsx      # Component hiển thị thẻ dự án
│           └── project-filter.tsx    # Bộ lọc dự án
├── services/
│   └── project.service.ts            # Các API calls liên quan đến project
└── types/
    └── project.types.ts              # Các interface dữ liệu Project
```

---

## 2. Các Bước Triển Khai Màn Hình

### Bước 1: Định Nghĩa Types & Service API
1. **Tra cứu Code Graph**: Mở file [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) để đối chiếu chính xác Endpoint REST, payload DTO từ Backend và các component liên đới.
2. Tạo `src/types/<feature>.types.ts` chứa:
   * Interface thực thể (`IProject`, `ITask`...).
   * Interface Request payload (`CreateProjectRequest`, `UpdateProjectRequest`...).
3. Tạo `src/services/<feature>.service.ts`:
   * Export các hàm gọi Axios chuẩn (`getProjects`, `getProjectById`, `createProject`...).

### Bước 2: Xây Dựng Component Nghiệp Vụ Chuẩn B2B Modern Enterprise
1. Đặt trong `src/components/features/<feature>/` hoặc `src/components/common/`.
2. Tên file `kebab-case` (ví dụ `project-card.tsx`), component function `PascalCase` (`ProjectCard`).
3. Dùng Ant Design chuẩn mực:
   * **Hiển thị bảng**: `<Table columns={columns} dataSource={data} loading={loading} />`. Cột hạn chót task chỉ hiển thị ngày kết thúc (`dueDate`). Ẩn hoàn toàn mã ID kỹ thuật thô (`#id`, mã task).
   * **Form nhập liệu**: `<Form form={form} layout="vertical" requiredMark={false} onFinish={handleSubmit}>` (bắt buộc `requiredMark={false}`).
   * **Ô nhập liệu**: Không chèn icon `prefix` trang trí (`UserOutlined`, `MailOutlined`, `LockOutlined`...) trong input Họ tên, SĐT, Email, Password.
   * **Thẻ & Tiêu đề**: `<Card title="Tiêu đề chuẩn">`. Tiêu đề là văn bản thuần túy, không chèn icon màu sắc sặc sỡ.
   * **Dọn nút thừa**: Không tạo nút "Làm mới", không tạo nút "Khôi phục ban đầu", không tạo nút "Quay lại hồ sơ".
   * **Avatar & Danh tính**: Sử dụng component `UserAvatar` để đồng bộ URL avatar cục bộ `/uploads/...`. `<UserAvatar>` đã tự động render cả icon và họ tên (`showName=true`). Tuyệt đối KHÔNG render thêm thẻ `<Text>{name}</Text>` song song với `UserAvatar` (tránh lỗi chữ rớt dòng từng ký tự theo chiều dọc). Nếu tự custom layout text thì phải đặt `showName={false}`. Cột danh tính trong Table phải có `width: 200-240px`.

### Bước 3: Xây Dựng Màn Hình Chính (Page)
1. Đặt trong `src/pages/<feature>/<feature>-page.tsx`.
2. Quản lý trạng thái bằng hooks:
   * State dữ liệu: `const [items, setItems] = useState<IProject[]>([]);`
   * State loading: `const [loading, setLoading] = useState<boolean>(false);`
3. Gọi API trong `useEffect` hoặc custom hook.
4. Thông báo cho người dùng bằng `message.success()` hoặc `notification.error()` của Ant Design.

### Bước 4: Đăng Ký Route & Cập Nhật Code Graph
1. Mở file [code/frontend/src/routes/index.tsx](file:///d:/project-htqlcv/code/frontend/src/routes/index.tsx).
2. Import Page theo dạng Lazy loading hoặc import thông thường.
3. Gắn Page vào cấu hình route với Layout phù hợp (`MainLayout` cho màn hình đã đăng nhập, `AuthLayout` cho màn hình xác thực).
4. Mở file [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) và cập nhật Page/Component mới vào bảng Tra Cứu Nhanh.

---

## 3. Checklist Chất Lượng Frontend (B2B Modern Enterprise)

- [ ] Đã tra cứu [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) trước khi code.
- [ ] File và thư mục đặt tên đúng chuẩn `kebab-case`.
- [ ] Không sử dụng mã màu hex cố định, dùng token theme antd hoặc CSS Variables.
- [ ] `<Form>` có thuộc tính `requiredMark={false}` (không có chú thích `(option)` / `(Tùy chọn)`).
- [ ] Các ô input không có icon `prefix` trang trí kiểu AI.
- [ ] Tiêu đề Card / Modal là text thuần túy, không có icon màu mè.
- [ ] Không có các nút thừa ("Làm mới", "Khôi phục ban đầu", "Quay lại hồ sơ").
- [ ] Không hiển thị ID thô (`#id`, mã task). Cột thời hạn task chỉ hiện `dueDate`.
- [ ] Hiển thị avatar qua `UserAvatar` để tự động map đường dẫn ảnh cục bộ.
- [ ] Không bọc trùng lặp thẻ Text tên người dùng cạnh `<UserAvatar />` (đã đặt `showName={false}` nếu custom layout ngoài; trong Table column dùng trực tiếp `<UserAvatar fullName={...} subtitle={...} />`; không để lỗi chữ rớt dòng theo chiều dọc).
- [ ] Xử lý đầy đủ 3 trạng thái: Loading, Empty Data, Error.
- [ ] Không import ngược từ `features/` vào `base/`.
- [ ] Đã cập nhật [docs/codegraph.md](file:///d:/project-htqlcv/docs/codegraph.md) sau khi thêm Page/Component.
- [ ] Chạy `npm run lint` (`oxlint`) đạt 0 warnings, 0 errors.
- [ ] Chạy `npm run build` (`tsc -b && vite build`) thành công 100%.
