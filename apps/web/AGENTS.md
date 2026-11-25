# 前端开发规范

`apps/web` 是 `@ragflux/web`。路径别名 `@/` 指向 `src/`。

## 技术栈

React 19、TypeScript、Vite 8、Tailwind CSS 4、Mantine 9、axios、TanStack Query 5、react-router 7、Zustand 5、Zod 4、`@mantine/form`、lucide-react、`@microsoft/fetch-event-source`。包管理是 pnpm。

不要引入 `motion`、shadcn、Radix 或 CSS Modules。`@mantine/hooks` 已安装但 `src` 没有使用，新代码继续直接使用组件自己的 props 和现有 hook。

`tsconfig.app.json` 已开启 `strict`、`noImplicitOverride` 和 `noUncheckedIndexedAccess`。`exactOptionalPropertyTypes` 未开启（与 Mantine/axios 的第三方类型不兼容，全是噪音不是 bug）。不要为了一次需求修改编译选项。`verbatimModuleSyntax`、`noUnusedLocals` 和 `noUnusedParameters` 也是开启的，类型使用 `import type`。

## 目录

新文件放进已有目录。`src/common` 不存在，不要新建。

- `api/api-paths.ts`：接口地址，前缀使用 `appConfig.apiBase`。
- `services/*-service.ts`：默认导出的请求对象。
- `hooks/use-*-request.ts`：React Query。`use-*-params.ts` 和 `use-auth-bootstrap.ts` 不是请求 hook。
- `stores/`：只有 `auth-store` 和 `user-info-store`。
- `configs/global-info.ts`：由 `@ragflux/config` 得出的前端配置。
- `pages/<模块>/`：路由页 `XxxPage.tsx`。页面编排 hook 放在该目录。
- `pages/<模块>/components/`：展示组件，数据通过 props 进入。
- `layout/`：`RootLayout` 和顶栏。
- `components/`：跨页面组件。`components/ui/` 只有通知封装 `message.tsx`。
- `routes.tsx`：路由表和登录守卫。

## 数据流

新的接口按这条链路编写：

页面/编排 hook → `src/hooks/use-*-request.ts` → `src/services/*-service.ts` → `src/utils/request.ts` → `axios`。

页面、布局和 `pages/**/components` 不直接 import `services`。新的展示组件不调用请求 hook。`DatasetList`、`ChatBody`、`LoginForm`、`SessionSidebar` 和用户设置 `Sidebar` 已经直接调用请求 hook；修改这些文件时保持局部一致，不要借机重排全站分层。

`request.ts` 会调用 `userService.refresh()`。保持这个调用，不要为了消除循环再包一层。访问令牌刷新统一走 `utils/refresh-token.ts` 的 `refreshAccessToken()`（单飞，内部调用 `userService.refresh()`）。

这两类请求不走 axios：

- 对话 SSE 在 `services/chat-service.ts`，使用 `fetchEventSource`。
- 对象存储上传在 `document-service.ts` 的 `putToStorage`，请求预签名 URL，不附加登录头。

## HTTP 与登录

axios 不设置 `baseURL`，`withCredentials: true`。地址写在 `api-paths.ts`。开发环境用相对路径 `/api/v1`（Vite 代理转发到后端），生产环境用绝对地址 `globalConfig.production.urls.api`（后端 CORS 放行）。

拦截器把 `{ code, msg, data }` 交给调用方。`code` 是数字且不是 `0` 时抛出 `ApiError`，并默认用 `message` 提示。调用方自行提示时传入 `skipGlobalErrorToast`。走 axios 的 service 方法返回 `Promise<ApiResponse<T>>`。SSE 的 `stream` 保持 `Promise<void>`。

访问令牌只放在 `user-info-store` 的内存状态中，不写入 `localStorage`。用户信息键定义在 `src/constants/authorization.ts`，读写集中在 `authorization-util.ts` 和 `user-info-store`。刷新令牌只存在 HttpOnly Cookie 中，前端不读取。拦截器负责添加 `Authorization: Bearer`。发码、登录和刷新使用 `skipAuth: true`。

401 刷新的单飞放在 `utils/refresh-token.ts` 的 `refreshAccessToken()`；axios 的排队与重放只放在 `request.ts`；SSE 的刷新重试只放在 `chat-service.ts`。不要在页面里再写一套。

`useAuthBootstrap` 先刷新再请求 `me`，之后 `auth-store.booted` 才为 true。`RequireAuth` 和 `GuestOnly` 在此之前只显示加载。未登录进入 `/login`，已登录打开 `/login` 进入 `/chat`。登录成功后的跳转保持 `LoginForm` 的现有目标。

服务端状态使用 `App.tsx` 里现有的 `QueryClient`。新的 queryKey 继续用请求 hook 文件中的 `const enum`。接口缓存不要放进 Zustand，也不要给现有 store 添加 `persist`。

## 界面与命名

按钮、输入、下拉、弹窗、分页和上传使用 Mantine。布局和间距使用 Tailwind。通知使用 `components/ui/message`，不要把该目录扩成组件库。

主题只经过 `ThemeProvider` 和 `THEME_STORAGE_KEY`（`ragflux-theme`），`MantineProvider` 使用同一个值。

表单使用 `@mantine/form` 的 `useForm` 和 `schemaResolver`，错误交给 Mantine 控件的 `error`。schema 放在旁边的 `schemas/` 或当前 hook 中，与邻近文件一致。

新路由页命名为 `XxxPage.tsx` 并默认导出，登记到 `Routes` 和 `routes.tsx`，沿用现有的 lazy 与 `errorElement`。布局使用 `XxxLayout.tsx`。新组件文件使用 PascalCase；新 hook、service、store 和 util 使用 kebab-case。不要为了统一命名而重命名无关文件。

## 类型

从 `@ragflux/shared/<领域>` 使用 `import type`。包没有根路径导出。请求和响应 payload 使用共享类型，不要在 `src/types` 再声明一份。`src/types` 只放 axios 模块增强。

## 验证

```bash
pnpm --filter @ragflux/web lint
pnpm --filter @ragflux/web build
```

`build` 包含 `tsc -b`。只改样式或文案时至少运行 lint。测试要求见根目录 `AGENTS.md`。

## 修改边界

- 保持现有的 HTTP 客户端、QueryClient 和登录态存储。
- 访问令牌、刷新令牌、验证码和模型密钥不进入 `localStorage`、日志或示例。
- 不为单个页面增加状态库或组件库。
- `index.html` 的首屏脚本读取 `color-mode`，运行时主题键是 `ragflux-theme`。不要在无关改动里改这个脚本，也不要新增第三套主题键。
