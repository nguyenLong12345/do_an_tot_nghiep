---
name: quality-and-commit
description: >-
  Use this skill when verifying code quality, running type checks, running ESLint and Prettier,
  or formatting Conventional Commits before pushing changes.
---

# Quality & Commit Runbook

Runbook này hướng dẫn quy trình kiểm thử tĩnh, rà soát chất lượng mã nguồn và định dạng commit chuẩn xác trước khi hoàn thành một công việc.

---

## 1. Quy Trình Kiểm Thử & Tự Động Rà Soát (Pre-commit Verification)

Trước khi coi một task là hoàn thành hoặc trước khi commit, bắt buộc thực hiện kiểm tra qua 3 cổng:

### Cổng 1: Kiểm Tra Cú Pháp & Quy Chuẩn (Linting Check)
Đảm bảo tuân thủ naming convention (`kebab-case`), không unused imports, không có biến thừa, không vi phạm module boundaries.

* **Backend**:
  Chạy trong thư mục `code/backend`:
  ```bash
  npm run lint
  ```
  *(Sử dụng ESLint kết hợp cấu hình TypeScript của NestJS)*

* **Frontend**:
  Chạy trong thư mục `code/frontend`:
  ```bash
  npm run lint
  ```
  *(Sử dụng Oxlint - bộ linter hiệu năng cao, kiểm tra toàn diện 0 warnings, 0 errors)*

### Cổng 2: Kiểm Tra Kiểu Dữ Liệu TypeScript & Biên Dịch (Build Check)
Đảm bảo không phát sinh bất kỳ lỗi kiểu dữ liệu hoặc xung đột biên dịch nào.

* **Backend**:
  Chạy trong thư mục `code/backend`:
  ```bash
  npm run build
  ```
  *(Biên dịch NestJS qua `nest build` - đảm bảo type check và build dist)*

* **Frontend**:
  Chạy trong thư mục `code/frontend`:
  ```bash
  npm run build
  ```
  *(Chạy `tsc -b && vite build` - kiểm tra nghiêm ngặt kiểu dữ liệu TypeScript và build bundle)*

### Cổng 3: Định Dạng Mã Nguồn Bằng Prettier (Nếu Cần)
Tự động format code theo cấu hình `.prettierrc` của dự án:
```bash
npx prettier --write "src/**/*.{ts,tsx,json,css,scss}"
```

---

## 2. Tiêu Chuẩn Conventional Commits

Thông điệp commit (commit message) phải rõ ràng, ngắn gọn và tuân thủ định dạng:

```text
<type>(<scope>): <mô tả ngắn bằng tiếng Anh hoặc tiếng Việt>
```

### Các Loại Type Chuẩn:
* `feat`: Thêm tính năng mới (ví dụ: `feat(tasks): implement kanban drag and drop`).
* `fix`: Sửa lỗi (ví dụ: `fix(auth): handle expired reset password token`).
* `refactor`: Tái cấu trúc code mà không thay đổi hành vi bên ngoài (ví dụ: `refactor(projects): simplify project member query`).
* `style`: Chỉnh sửa giao diện, khoảng trắng, định dạng code.
* `docs`: Thêm hoặc cập nhật tài liệu (ví dụ: `docs: update srs for sprint 1`).
* `chore`: Cập nhật cấu hình, dependencies, script build.

### Ví Dụ Hợp Lệ:
* `feat(auth): add jwt authentication and roles guard`
* `feat(kanban): connect socket.io for realtime task movement`
* `fix(deadline): prevent member from modifying due date directly`
* `refactor(common): extract date formatting helper to date-helper.ts`

---

## 3. Xử Lý Khi Husky Abort Commit

Nếu commit bị Husky từ chối:
1. Đọc kỹ log thông báo từ terminal: Lỗi đến từ `tsc`, `eslint`, hay `prettier`.
2. Sửa triệt để nguyên nhân gốc rễ (root cause) thay vì dùng `// @ts-ignore` hay `eslint-disable`.
3. Kiểm tra xem có vi phạm quy tắc `any` hay import sai ranh giới module không.
4. Chạy lại kiểm tra độc lập trước khi commit lại.
