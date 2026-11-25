# `@ragflux/shared` 协作规范

本包只提供前后端共用的 TypeScript 类型。Web 与 Server 通过领域子路径复用这里的契约，不在应用里再声明一份。

本包不负责运行时校验、NestJS DTO、HTTP 客户端、数据库实体或页面状态。源码只有 `interface` 和 `type`，`dist/<领域>/index.mjs` 由构建生成，保持为空实现。

## 领域入口

每个领域一个 `lib/<领域>/index.ts`：`common`、`auth`、`model`、`dataset`、`document`、`chunk`、`retrieval`、`session`。

新增领域时同时更新 `package.json` 的 `exports` 和 `tsup.config.ts` 的 `entries`。不要增加根路径 `@ragflux/shared` 导出。

## 类型

命名使用领域名加后缀：

- `Request`：请求体或查询参数。
- `View`：接口返回的领域对象。
- `Result`：有独立业务含义的操作结果，例如 `TestModelResult`。
- `Response`：只在返回结构本身有独立语义时使用，例如 `LoginResponse`、`UploadUrlResponse`。`ApiResponse<T>` 是统一信封。

不要为已有类型声明没有额外语义的别名。列表直接使用 `ModelView[]`，删除结果直接使用 `null`，不要再包 `ListModelsResponse` 或 `DeleteModelResponse`。Server 的 `ResponseService.success<T>()` 使用这里已有的 payload 类型。

同一文件按请求、视图或结果、流式事件排列。SSE 使用带稳定 `type` 字段的可区分联合。新增事件分支时，同时修改 Server 的发送处和 Web 的处理处。

共享类型只描述 API 契约。不加入组件状态、数据库内部字段、运行时常量、环境变量或密钥。时间保持现有的字符串形式。用户、知识库、文档、分块、会话、消息和模型记录的 `id` 是 `createId()` 生成的 32 位十六进制字符串。供应商模型标识 `modelId` 不是这套编号。

对外导出的类型、字段约束和联合分支写 JSDoc。不使用 `any`，也不要为了单个调用方放宽字段。修改字段、可选性或联合分支前，先搜索 Web、Server 和现有调用。这类修改是契约变更。

## 导入

```ts
import type { AuthUser, LoginResponse } from "@ragflux/shared/auth";
import type { DocumentView } from "@ragflux/shared/document";
import type { ChatStreamEvent } from "@ragflux/shared/session";
```

不要从 `lib/` 或 `dist/` 的内部路径导入。Server DTO 可以实现这里的请求类型；`class-validator` 留在 Server。本包不依赖 NestJS、浏览器或 Node 专属库。

## 验证

```bash
pnpm --filter @ragflux/shared build
```

修改现有契约后，继续检查受影响的 Web 或 Server 构建。不要手改 `dist/`。
