1. Source tổng
├── docs/
│   ├── codegraph.md        # Bản đồ quan hệ mã nguồn toàn diện (End-to-End Code Graph)
│   ├── srs.md/             # tài liệu đặc tả phần mềm
│   ├── convention.md/                # quy tắc code
│   ├── backlogs/         # chứa backlog
│   │   ├── sprint1/           # chứa các user story, task
│   │   ├── sprint2/           # chứa các user story, task
│   │   └── sprint3/           # chứa các user story, task (Roadmap, Milestones, Project Documents)
│   ├── DB-erd/                # thiết kế db
│   └── UI/UX style guideline/              # style front end
│
├── code/            # chứa code của dự án
│   ├── front end/            
│   └── backend/              
│
├── .agent          # chứa các rule, workflow và skill của AI 
├── test          # chứa các file test case

2. React JS
frontend/
├── .husky/                 # Thư mục chứa các script chặn commit (pre-commit hook) để đảm bảo code đã chuẩn convention, đáp ứng đúng lint, build không lỗi,... trước khi được đẩy lên
│   └── pre-commit          # Script chạy tsc và eslint trước khi cho phép git commit
│
├── public/                 # Tài nguyên tĩnh không qua build (favicon, robots.txt, ảnh landing page)
│
├── src/
│   ├── assets/             # Tài nguyên tĩnh đi qua build (images, svg, local fonts)
│   ├── pages/              # Thay thế cho app/ của Next.js (Chứa các trang màn hình)
│   │   ├── Auth/           # Ví dụ: LoginPage.tsx, RegisterPage.tsx
│   │   └── Dashboard/      # Ví dụ: DashboardPage.tsx
│   ├── components/         # Chứa các component giao diện
│   │   ├── base/           # Các component base tự custom (BaseButton, BaseTable...)
│   │   └── features/       # Component theo nghiệp vụ
│   ├── routes/             # Nơi cấu hình react-router-dom
│   │   └── index.tsx       # Định nghĩa các đường dẫn (path) nối tới các Pages
│   ├── layouts/            # Chứa bộ khung UI (Header, Sidebar, Footer)
│   │   ├── MainLayout.tsx  # Layout cho user đã đăng nhập
│   │   └── AuthLayout.tsx  # Layout cho trang đăng nhập/đăng ký
│   ├── lib/                # Cấu hình axios, utils chung
│   ├── hooks/              # Custom React Hooks
│   ├── store/              # Global State (Zustand/Redux)
│   ├── types/              # Định nghĩa TypeScript
│   ├── App.tsx             # Component gốc bao bọc toàn bộ ứng dụng (chứa Router Provider)
│   ├── main.tsx            # Điểm neo vào file index.html
│   ├── styles/           # Cấu hình CSS như theme, global 
│   ├── providers/           # Các provider của react
│   ├── schemas/           # Các validator trên front end (Sử dụng zod)
│   ├── services/           # Các hàm gọi api đến backend
│   ├── utils/           # Chứa các hàm xử lí nghiệp vụ sử dụng chung
│   └── constants/              # Định nghĩa các hằng số
│
├── index.html              
├── eslint.config.mjs          # Cấu hình linter khắt khe để đảm bảo chất lượng mã nguồn. Cơ bản sẽ phải kiểm tra những điều sau: eslint-plugin-boundaries (để phân chia ranh giới các phần vào đúng folder), áp dụng quy tắc đặt tên của dự án (kebab-case), không hard code hard text hard mã màu, unusedImports, không lạm dụng any, không sử dụng Magic number
├── .prettierrc             # Cấu hình Prettier
├── tsconfig.json           # Cấu hình TypeScript (Bật Strict Mode)
├── vite.config.ts          # Cấu hình Vite
├── package.json
├── .gitignore           # Cấu hình những thứ không push lên git
└── .env             # Cấu hình biến môi trường, có thể tạo thêm các biến thể như .env.local, .env.development,...

3. NestJS
backend /
├── .husky/                 # Thư mục chứa các script chặn commit (pre-commit hook) để đảm bảo code đã chuẩn convention, đáp ứng đúng lint, build không lỗi,... trước khi được đẩy lên
├── src/
│   ├── main.ts                       # Entry point (Khởi tạo app, setup Global Pipes/Filters/Swagger)
│   ├── app.module.ts                 # Root Module (Gắn kết mọi thứ lại với nhau)
│   │
│   ├── common/                       # [TẦNG DÙNG CHUNG] (Cross-cutting concerns)
│   │   ├── constants/                # Hằng số (Messages, ErrorCodes)
│   │   ├── decorators/               # Custom Decorators (VD: @CurrentUser(), @Roles())
│   │   ├── exceptions/               # Custom Exceptions (Business exceptions)
│   │   ├── filters/                  # Bắt lỗi toàn cục (AllExceptionsFilter)
│   │   ├── guards/                   # Chắn cổng bảo mật (JwtAuthGuard, RolesGuard)
│   │   ├── interceptors/             # Ghi log request, biến đổi Response cho đồng nhất
│   │   ├── i18n/             # chứa các text đa ngôn ngữ
│   │   └── utils/                    # Các hàm tiện ích (BcryptHelper, DateHelper)
│   │
│   ├── config/                       # Cấu hình môi trường (Load từ .env)
│   │   └── app.config.ts
│   │
│   ├── database/                     # Cấu hình kết nối DB
│   │   ├── entities/
│   │   ├── migrations/
│   │   ├── seeds/
│   │   └── typeorm.config.ts
│   │   
│   │
│   └── modules/                      # 📦 [TẦNG NGHIỆP VỤ LÕI] - Gói theo Feature
│       │
│       ├── auth/                     # Module Đăng nhập / Phân quyền
│       │   ├── dto/                  # login.dto.ts, register.dto.ts
│       │   ├── strategies/           # jwt.strategy.ts (Xác thực token)
│       │   ├── auth.controller.ts    
│       │   ├── auth.service.ts       
│       │   └── auth.module.ts        # Định nghĩa các Provider và Controller của Auth
│       │
│       ├── users/
│       ├── roles/
│       ├── permissions/
│       ├── projects/
│       ├── project-members/
│       ├── roadmaps/
│       ├── milestones/
│       ├── tasks/
│       ├── task-comments/
│       ├── notifications/
│       ├── activity-logs/
│       ├── reports/
│       ├── dashboard/
│       └── uploads/                  # Xử lý upload tài liệu đính kèm dự án & avatar người dùng
│
├── .env                              # Biến môi trường
├── nest-cli.json                     # Cấu hình của Nest CLI
├── package.json
├── eslint.config.mjs                 # Khuyên dùng bộ ESLint chặt chẽ như Frontend
├── .prettierrc
├── .gitignore           # Cấu hình những thứ không push lên git
└── tsconfig.json                     # (Bật strict mode)
