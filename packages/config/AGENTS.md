# `@ragflux/config` 协作规范

本包导出跨应用共享的静态配置，包名 `@ragflux/config`。环境变量的读取、校验和运行时组装在 `apps/server/libs/shared/src/config`，不在本包，也不存在 `apps/server/libs/config`。

当前导出：

- `globalConfig`：应用名、开发环境地址与端口、生产环境主机与端口。
- `GlobalConfig`：由 `globalConfig` 推导的类型。

源码入口只有 `lib/index.ts`。`dist/` 由 `tsup` 生成，不要手改。

## 修改规则

1. 只放公开、非敏感的静态值。密钥、数据库密码和模型凭据不进入本包。
2. 不读取 `process.env`，不加载 `.env`，不做运行时校验。
3. 各字段有明确消费方：`development.ports` 被 Vite 端口、前端 `port` 和 Server 端口默认值使用；`development.urls.api` 是 Vite 代理目标；`production.urls.api` 是前端生产 `apiBase`；`production.urls.web` 是 Server 的 CORS 来源。修改前检查这些消费处。
4. Server 的端口默认值固定取 `development.ports`，即使用于生产也是如此。`production.ports` 当前没有被应用代码读取。`production.urls.web` 被 Server 的 CORS 来源读取。
5. 生产 API 地址使用 `production.urls.api`。不要把部署环境专属密钥写进这里。
6. 保持 `strict` 和现有 ESM 导出结构。消费方从包入口导入：

```ts
import { globalConfig } from "@ragflux/config";
```

不要从 `lib/` 或 `dist/` 导入，也不要在应用里复制同一组地址或端口。

## 验证

```bash
pnpm --filter @ragflux/config build
```

改了字段或环境语义后，再检查 Web 与 Server 中的消费处是否仍然类型正确。
