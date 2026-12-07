#!/usr/bin/env bash
# 用 TCR 上的镜像启动生产容器，不在服务器上编译
# 手动发布 main 标签：bash scripts/deploy.sh
# Release 已经检出目标提交，并传入 RAGFLUX_WEB_IMAGE、RAGFLUX_SERVER_IMAGE 时：
#   bash scripts/deploy.sh --no-fetch
#
# 只会改写已跟踪文件。apps/server/.env.prod 和 dockerStore/ 会被留下
# 数据库迁移不在这里执行。契约变更后进入 server 容器执行 pnpm prisma:apply

set -euo pipefail

cd "$(dirname "$0")/.."

if [[ "${1:-}" != "--no-fetch" ]]; then
  git fetch origin main
  git checkout --force main
  git reset --hard origin/main
fi

if [[ ! -f apps/server/.env.prod ]]; then
  echo "缺少 apps/server/.env.prod。按 apps/server/.env.example 在服务器上创建，不要提交进仓库。" >&2
  exit 1
fi

export RAGFLUX_WEB_IMAGE="${RAGFLUX_WEB_IMAGE:-ccr.ccs.tencentyun.com/ragflux/ragflux-web:main}"
export RAGFLUX_SERVER_IMAGE="${RAGFLUX_SERVER_IMAGE:-ccr.ccs.tencentyun.com/ragflux/ragflux-server:main}"

if [[ -n "${TCR_PASSWORD:-}" ]]; then
  if [[ -z "${TCR_USER:-}" ]]; then
    echo "设置了 TCR_PASSWORD 时必须同时设置 TCR_USER。" >&2
    exit 1
  fi
  printf '%s\n' "$TCR_PASSWORD" | docker login ccr.ccs.tencentyun.com -u "$TCR_USER" --password-stdin
  trap 'docker logout ccr.ccs.tencentyun.com >/dev/null 2>&1 || true' EXIT
fi

docker compose -f docker-compose.prod.yml pull web server
docker compose -f docker-compose.prod.yml up -d --remove-orphans --no-build
docker image prune -af
