# Config

服务端共享配置库。启动时按 `NODE_ENV` 只读取一个文件：`production` 读取 `apps/server/.env.prod`，其他环境读取 `apps/server/.env.dev`。读到的值用 Zod 校验，再整理成类型化的 `AppConfig`，通过 Nest `ConfigModule` 全局注入。

通过 `@libs/shared/config` 引入。变量模板见 `apps/server/.env.example`。

## 能力

| 导出              | 作用                                                                 |
| ----------------- | -------------------------------------------------------------------- |
| `AppConfigModule` | 按 `NODE_ENV` 加载 `.env.dev` 或 `.env.prod`，并注册 `loadAppConfig` |
| `loadAppConfig`   | 校验 `process.env` 并返回配置对象；校验失败时抛错，应用无法启动      |
| `AppConfig`       | `loadAppConfig` 的返回类型                                           |

`AppConfigModule` 把 `@nestjs/config` 设为全局模块，各应用导入一次即可注入 `ConfigService`。

## 配置结构

| 字段             | 来源                                                        | 说明                                                       |
| ---------------- | ----------------------------------------------------------- | ---------------------------------------------------------- |
| `environment`    | `NODE_ENV`                                                  | `development` 或 `production`                              |
| `isProduction`   | `NODE_ENV`                                                  | 是否为 `production`                                        |
| `server`         | `PORT` / `RELAY_PORT` / `WORKER_PORT`                       | API、Relay、Worker 端口                                    |
| `cors.origins`   | `globalConfig`                                              | 仅生产：`production.urls.web`（开发走 Vite 代理，无 CORS） |
| `database`       | `DB_*`                                                      | PostgreSQL 连接信息                                        |
| `storage`        | `STORAGE_PROVIDER` 与 `R2_*` / `MINIO_*`                    | Cloudflare R2 或 MinIO。默认 `r2`                          |
| `auth.secret`    | `JWT_SECRET`                                                | JWT 签名密钥                                               |
| `auth.expiresIn` | 代码固定                                                    | access `15m`，refresh `7d`                                 |
| `mail.resend`    | `RESEND_API_KEY` / `RESEND_FROM_EMAIL`                      | Resend 发信                                                |
| `redis`          | `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` / `REDIS_DB` | Redis 连接信息                                             |
| `queue.url`      | `RABBITMQ_URL`                                              | RabbitMQ 连接地址，默认 `amqp://127.0.0.1:5672`            |

未设置时的默认值：`NODE_ENV` 为 `development`，`PORT` 为 `3001`，`RELAY_PORT` 为 `3002`，`WORKER_PORT` 为 `3003`，`DB_HOST` 为 `localhost`，`DB_PORT` 为 `5432`，`DB_PASSWORD` 为空字符串，`REDIS_HOST` 为 `localhost`，`REDIS_PORT` 为 `6379`，`REDIS_PASSWORD` 为空字符串，`REDIS_DB` 为 `0`，`RABBITMQ_URL` 为 `amqp://127.0.0.1:5672`。端口与本地前端地址来自 `@ragflux/config` 的开发配置。

`DB_USER`、`DB_DATABASE`、`JWT_SECRET`、`RESEND_API_KEY` 必须非空。`STORAGE_PROVIDER=r2` 时全部 `R2_*` 必须非空；`STORAGE_PROVIDER=minio` 时 `MINIO_ENDPOINT`、`MINIO_ACCESS_KEY`、`MINIO_SECRET_KEY`、`MINIO_BUCKET` 必须非空。`RESEND_FROM_EMAIL` 必须是合法邮箱。缺项或格式不对时，错误信息会逐条列出变量名。对话、嵌入和视觉模型由用户登记外部接口，不读取环境变量。存储细节见 [storage](../storage/README.md)。

## 使用

在应用模块中导入：

```ts
import { Module } from '@nestjs/common';
import { AppConfigModule } from '@libs/shared/config';

@Module({
  imports: [AppConfigModule],
})
export class AppModule {}
```

读取配置：

```ts
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '@libs/shared/config';

constructor(private readonly configService: ConfigService<AppConfig, true>) {}

const port = this.configService.get('server.port', { infer: true });
const secret = this.configService.get('auth.secret', { infer: true });
```

启动入口里也可以直接取出整段配置：

```ts
const config = app.get(ConfigService<AppConfig>);
const { port } = config.getOrThrow<AppConfig['server']>('server');
```
