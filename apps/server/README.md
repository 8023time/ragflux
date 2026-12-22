# Server

Ragflux 后端，是一个 NestJS monorepo。三个进程共用 `libs/` 里的三层库：`shared`、`ai`、`rag`。环境变量模板是 `.env.example`。开发复制为 `.env.dev`，生产复制为 `.env.prod`。`NODE_ENV=production` 时只读取 `.env.prod`，其他情况只读取 `.env.dev`。

## 应用

| 应用     | 目录          | 默认端口 | 说明                                                                  |
| -------- | ------------- | -------- | --------------------------------------------------------------------- |
| `api`    | `apps/api`    | `3001`   | HTTP 接口。全局前缀 `/api`，URI 版本默认 `v1`，路由形如 `/api/v1/...` |
| `relay`  | `apps/relay`  | `3002`   | 把 Outbox 里的解析消息投递到 RabbitMQ                                 |
| `worker` | `apps/worker` | `3003`   | 消费解析消息并执行文档入库                                            |

端口来自 `PORT`、`RELAY_PORT`、`WORKER_PORT`，未设置时用上表默认值。

API 启动时注册 `@libs/shared/common` 的响应拦截器与异常过滤器，并在生产环境按 `@ragflux/config` 的前端来源开启跨域（开发走 Vite 代理同源）。当前接入了配置、统一响应、数据库和一个空的认证模块。

## 库

| 库       | 引入                  | 说明                                                                                  |
| -------- | --------------------- | ------------------------------------------------------------------------------------- |
| `shared` | `@libs/shared/<目录>` | 基础设施：`auth`、`common`、`config`、`database`、`mail`、`queue`、`redis`、`storage` |
| `ai`     | `@libs/ai`            | 嵌入、对话、视觉、会话记忆                                                            |
| `rag`    | `@libs/rag`           | 入库、切块、检索、基于检索结果的生成                                                  |

## 开发

数据库、Redis 和 RabbitMQ 用开发 compose 启动，后端在本机运行。先把 `.env.example` 复制为 `.env.dev`。本地对象存储可把 `STORAGE_PROVIDER` 设为 `minio` 并启动 compose 中的 MinIO；生产默认继续使用 Cloudflare R2。

```bash
pnpm docker:dev
pnpm dev:server
```

或进入 `apps/server`：

```bash
pnpm dev
```

`pnpm dev` 会同时启动 API、Relay 和 Worker。只启动其中一个用 `pnpm dev:api`、`pnpm dev:relay` 或 `pnpm dev:worker`。

构建与运行：

```bash
pnpm build
pnpm start
```

数据库契约与迁移命令见 [libs/shared/src/database](libs/shared/src/database/README.md)。配置项见 [libs/shared/src/config](libs/shared/src/config/README.md)。
