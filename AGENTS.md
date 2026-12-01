# Ragflux 全局开发规范

## 适用范围

本文件只约束仓库级事项。进入子目录后同时遵守该目录及其父级的 `AGENTS.md`，更具体的文件优先。前端、后端、`@ragflux/shared` 和 `@ragflux/config` 的写法分别写在对应目录，这里不重复。

这些文件被 `.gitignore` 的 `**/AGENTS.md` 忽略。不要为了把它们提交进仓库而修改忽略规则，除非用户明确要求。

## 仓库

pnpm workspace（`pnpm@10.25.0`）加 Turbo。包只有这些：

| 路径              | 包名              | 职责                                                  |
| ----------------- | ----------------- | ----------------------------------------------------- |
| `apps/web`        | `@ragflux/web`    | Vite + React 前端                                     |
| `apps/server`     | `@ragflux/server` | NestJS。进程为 `api`、`relay`、`worker`，库在 `libs/` |
| `packages/shared` | `@ragflux/shared` | 前后端共享类型，没有运行时逻辑                        |
| `packages/config` | `@ragflux/config` | 公开的应用名、地址和端口                              |

`web` 与 `server` 都依赖两个共享包，彼此不依赖。共享包不依赖应用。`apps/server/libs` 不引用 `apps/`。

根脚本以根目录 `package.json` 为准：`dev`、`dev:web`、`dev:server`、`build` 及各包的 `build:*`、`start`、`docker:dev`、`docker:prod`、`format`、`format:check`、`lint`、`commit`。没有 `test` 脚本，`turbo.json` 也没有 test 任务。不要改用 npm 或 yarn。

`pnpm commit` 只在本地调用 commitizen。`.husky/pre-commit` 只运行 `pnpm lint`。仓库没有生效的 commit-msg 钩子。

## 变更边界

- 先读相关实现和调用方，再修改。改动限于当前需求，不顺手重构、不统一现有的两套写法。
- 修改共享类型或 `globalConfig` 的字段时，检查 Web 和 Server 的消费处，并重新构建该包。消费方读取的是 `dist/`。
- 公开地址和端口只放在 `@ragflux/config`。密钥和数据库凭据只放在 Server 的环境变量里。模型地址和密钥由用户登记，存在用户模型表里。
- 不提交 `.env`、`.env.dev`、`.env.prod`、令牌和个人数据。
- 格式化用 oxfmt，静态检查用 oxlint。不要引入 Prettier、ESLint，或再加一套测试框架。

## 验证

仓库没有测试运行器，也没有 `*.test.*` / `*.spec.*`。不要新增测试框架、测试脚本或测试文件，除非用户明确要求。

按改动范围执行已有命令：

- 前端：`pnpm --filter @ragflux/web lint`。涉及类型或构建时再运行 `pnpm --filter @ragflux/web build`。
- 后端：`pnpm --filter @ragflux/server lint`。改了会被编译的代码时，再运行对应的 `build:api`、`build:relay` 或 `build:worker`。
- 共享类型：`pnpm --filter @ragflux/shared build`。
- 静态配置：`pnpm --filter @ragflux/config build`。

只改注释时，确认引用的路径和命令仍然存在。命令无法运行时说明原因，不要换成仓库里没有的工具。
