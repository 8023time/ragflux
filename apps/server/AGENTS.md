# 后端开发规范

`apps/server` 是 NestJS monorepo，构建器为 rspack。三个进程共用 `libs/`。前后端契约放在仓库的 `packages/shared`，服务端 DTO 实现这些类型，不另定义一份。

## 进程

| 进程     | 目录          | 端口                     | 职责                                      |
| -------- | ------------- | ------------------------ | ----------------------------------------- |
| `api`    | `apps/api`    | `PORT`，默认 3001        | HTTP。全局前缀 `/api`，URI 版本 `v1`      |
| `relay`  | `apps/relay`  | `RELAY_PORT`，默认 3002  | 将 `t_outbox` 中的解析消息投递到 RabbitMQ |
| `worker` | `apps/worker` | `WORKER_PORT`，默认 3003 | 消费解析消息并执行文档入库                |

默认端口来自 `@ragflux/config` 的 `development.ports`，生产环境也不会自动改读 `production.ports`。只有 API 注册全局前缀、版本、CORS、校验管道、响应拦截器和异常过滤器。Relay 与 Worker 会监听端口，但没有业务 Controller。

API 不导入 `QueueModule`，也不执行文档入库流水线。需要主题常量时，从 `@libs/shared/queue/document-parse` 引用。Worker 不提供业务 HTTP 接口。

## 库

依赖只能向下：`libs/shared` 不依赖 `ai` 和 `rag`；`ai` 只依赖 `shared`；`rag` 可以依赖前两层。`libs` 不引用 `apps`。第三方 SDK 留在已经封装它的库里。

| 引入                  | 职责                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------- |
| `@libs/shared/<目录>` | `auth`、`common`、`config`、`database`、`mail`、`redis`、`storage`                     |
| `@libs/shared/queue`  | RabbitMQ。库根 `index.ts` 不导出 queue                                                 |
| `@libs/ai`            | OpenAI 兼容的对话、嵌入、视觉。`memory` 只裁剪已读出的消息，不访问数据库，也不调用模型 |
| `@libs/rag`           | 入库、切块、检索和基于检索的生成。模型选择在 `permission`                              |

`ai` 不写会话表。消息落库在 API 的 `chat` 模块。向量读写走 `VectorStoreService`，不通过 Prisma 契约写 `embedding`。

## 功能模块

业务放在 `apps/api/src/<功能>/`。登录、知识库等业务不放进 `libs/`。

```text
<feature>/
  <feature>.module.ts
  <feature>.controller.ts
  <feature>.service.ts
  <feature>.repository.ts   # 有表访问时才建
  dto/<接口>.dto.ts
  helper/<名称>.ts          # 仅本模块使用的常数、Redis 键、Cookie、对象键。常数不写进 Service、Repository、DTO
```

模型模块保持现有的三个 Controller：对话、嵌入和视觉。连通性测试放在对应 Controller 的 `POST /test`。文档与分块的 `@Controller()` 为空，路径写在方法上。新模块沿用单一 Controller，不要照这个例外拆分。

- 时长、次数上限、状态列表和只做字符串拼接的键放在 `helper/`。Service、Repository、DTO 引用这些常数。带判断或副作用的函数留在原文件。
- Controller 做路由、DTO 和调用 Service。用户编号取 `req.user.userId`，不从请求体读取。
- Service 写业务规则。普通 JSON 成功结果用 `ResponseService.success`。模块只导出 Service。其他模块调用这个 Service，不引用对方的 Repository。跨模块需要的查询写在资源所属的 Service 上。
- Repository 只读写数据库，并且只由本模块的 Service 使用。知识库、用户模型和会话的查询带 `userId`。文档、分块和消息按自身或父级编号查询，归属在 Service 里通过父资源确认。
- 请求 DTO 使用 `class-validator`，并 `implements` `@ragflux/shared/<领域>` 的请求类型。一个接口一个 DTO 文件。不添加 `@nestjs/swagger`。
- `apps/`、`libs/ai`、`libs/rag` 的新相对导入带 `.js`。修改 `libs/shared` 时跟随该文件已有写法。
- `apps/api` 里一个功能模块引用另一个功能模块时用 `@app/api/<模块>/...js`，不用 `../` 跨出去。本模块内的文件仍用相对路径。
- 业务主键由 `createId()` 生成，是 32 位十六进制，不用数据库自增。`t_outbox.id` 保持自增。新增的路径参数用 `ParseIdPipe`。删除知识库目前用 `DeleteDatasetDto` 的 `@Matches(businessIdPattern)`，分块更新的 `chunkId` 没有该管道；修改这两处时保持现有校验。

## HTTP

成功响应经过拦截器后为 HTTP 200，字段顺序是 `msg`、`code`、`data`，`code` 为 `0`。`ResponseService.error` 也是 HTTP 200，`code` 为 `1`。

`HttpException` 使用真实 HTTP 状态码，响应体 `code` 等于该状态码，没有 `data`。校验错误的 `msg` 为「参数校验失败」，原因在 `details`。不要把堆栈、密钥或第三方原始错误返回给客户端。

问答 SSE 由 Controller 直接写响应。响应头已发送后，拦截器不再包装 JSON。

修改现有模块时沿用该模块的失败方式。知识库缺失目前返回业务 `code: 1`；文档、分块、会话和模型缺失抛 `NotFoundException`。不要在同一次业务改动里统一这两套结果。

## 认证与配置

登录是邮箱验证码。验证码、60 秒冷却、错误次数和发送计数在 Redis。`shared/auth` 中的 argon2 函数当前没有被登录调用，用户表也没有密码列。不要在无关需求里接入密码登录。

access token 放在响应体，有效期 15 分钟。请求使用 `Authorization: Bearer`。`AuthGuard` 只接受 access token，并写入 `req.user.userId`。refresh token 放在名为 `refreshToken` 的 HttpOnly Cookie 中，读写只经过 `auth/helper/refresh-token.cookie.ts`。生产环境保持 `secure`，`sameSite` 保持 `lax`。

公开路由只有 `auth/send-code`、`auth/login`、`auth/refresh`。其余现有 Controller 在类上使用 `AuthGuard`。

运行时配置只在 `libs/shared/src/config` 增加。新变量写入 `config.loader.ts` 的 Zod schema，并同步 `apps/server/.env.example`。开发读取 `.env.dev`，生产读取 `.env.prod`。必填项缺失时进程启动失败。不要在业务代码里直接读取 `process.env`。

邮件只通过 `libs/shared/src/mail` 的 Resend 发送。不要新增 nodemailer 调用。

## 数据

表结构修改 `libs/shared/src/database/prisma/contract.prisma`，然后在 `apps/server` 执行 `pnpm prisma:emit`。不要手改生成的 `contract.json` 和 `contract.d.ts`。

共享类型修改 `packages/shared/lib/<领域>/index.ts` 后，执行 `pnpm --filter @ragflux/shared build`。类型命名以该包的 `AGENTS.md` 为准，不要为已有 View 再声明空的 `xxxResponse`。

业务数据在 PostgreSQL。验证码、冷却和文档解析锁在 Redis。文档解析由 API 在同一事务写 `t_document` 与 `t_outbox`，Relay 投递，Worker 执行 `RagService.runDocument`。不要把验证码放进队列。

## 注释

新建或修改的 Service、Repository 公开方法写 JSDoc，说明职责、参数、返回值，以及失败时抛出异常还是返回业务错误。新增路由用一行注释写明方法和路径。不要给未改动的文件补文件头，也不要给显而易见的赋值写注释。

## 验证

在仓库根目录按改动的进程运行：

```bash
pnpm --filter @ragflux/server lint
pnpm --filter @ragflux/server build:api
```

改了 Relay 或 Worker 时，把构建命令换成 `build:relay` 或 `build:worker`。改了表契约后还要在 `apps/server` 运行 `pnpm prisma:emit`。测试要求见根目录 `AGENTS.md`。

## 修改边界

- 不把业务规则写进 DTO、Repository 或 `libs/`。
- 日志不输出验证码、密码、Token、Cookie 或完整密钥。
- 不在无关改动里添加账号注销、人机验证、Swagger 或 MinerU。当前解析实现是 `parse-file.ts`。
- `nest-cli.json` 已关闭 spec 生成。不要随手打开。
