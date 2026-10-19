# Quy Tắc Viết Code (Coding Convention)

Tài liệu này định nghĩa các quy tắc chung bắt buộc phải tuân thủ khi lập trình trong dự án. Mọi vi phạm sẽ bị chặn lại ở bước commit bởi Husky và ESLint.

## 1. Quy tắc đặt tên (Naming Conventions)

- **Tên File và Thư Mục (File & Folder Names)**: Bắt buộc sử dụng `kebab-case` (ví dụ: `user-profile.tsx`, `auth-controller.ts`). ESLint (plugin unicorn) sẽ tự động kiểm tra điều này.
- **Tên Component (React Component)**: Sử dụng `PascalCase` cho tên hàm component, nhưng **tên file chứa component vẫn phải là kebab-case**. (Ví dụ: file `base-button.tsx` chứa `export const BaseButton = ...`).
- **Tên Biến và Hàm (Variables & Functions)**: Bắt buộc sử dụng `camelCase` (ví dụ: `getUserData`, `isLoggedIn`).
- **Tên Hằng số (Constants)**: Sử dụng `UPPER_SNAKE_CASE` cho các hằng số toàn cục (ví dụ: `MAX_RETRY_COUNT`).
- **Tên Class / Interface / Type**: Sử dụng `PascalCase` (ví dụ: `class UserService`, `interface UserProfile`).

## 2. Quy tắc về kiểu dữ liệu (Typing)

- **Cấm sử dụng `any`**: Mọi biến, tham số, giá trị trả về đều phải được định nghĩa kiểu rõ ràng. Thay thế `any` bằng `unknown` nếu thực sự chưa xác định được kiểu, hoặc định nghĩa `interface/type` đầy đủ.
- **Không dùng Magic Number**: Không được dùng số trực tiếp trong code nếu số đó có ý nghĩa logic (ví dụ `if (status === 2)`). Hãy định nghĩa nó thành hằng số hoặc enum (ví dụ `if (status === Status.ACTIVE)`). Trừ các số cơ bản dùng cho tính toán như `0`, `1`, `-1`.

## 3. Quy tắc Kiến trúc và Phân chia (Boundaries)

- **Phân rã Ranh Giới (Module Boundaries)**: 
  - Code ở tầng tiện ích chung (như `utils`, `common`) tuyệt đối không được import code từ tầng nghiệp vụ (`features`, `modules`).
  - Các Component ở dạng `base/` không được import các file ở `features/`.
- Mọi vi phạm import sai chiều sẽ bị `eslint-plugin-boundaries` bắt lỗi.

## 4. Các quy tắc Code khác

- **Không Unused Imports**: Các thư viện, biến, hàm được import vào mà không dùng tới sẽ bị báo lỗi để code luôn sạch.
- **Không Hardcode màu sắc và Text (Frontend)**: Mọi mã màu (`#FFF`, `rgb(...)`) không được viết thẳng vào style nội tuyến hay CSS class thủ công, mà phải dùng biến từ theme (như CSS Variables hoặc class của Tailwind nếu có cấu hình).

## 5. Quy trình Commit

- Mỗi khi chạy `git commit`, Husky sẽ tự động:
  1. Chạy `tsc` (TypeScript Compiler) để kiểm tra lỗi cú pháp và kiểu dữ liệu.
  2. Chạy ESLint để rà soát toàn bộ các quy tắc trên.
  3. Chạy Prettier để format lại code.
- Nếu có bất kỳ lỗi Error nào từ TypeScript hoặc ESLint, lệnh commit sẽ bị huỷ bỏ (abort). Bạn phải sửa hết lỗi mới có thể đẩy code.
