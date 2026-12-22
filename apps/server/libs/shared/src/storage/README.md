# Storage

服务端对象存储库。通过 S3 兼容接口访问 Cloudflare R2 或 MinIO。业务代码只注入 `StorageService`，不区分后端。

通过 `@libs/shared/storage` 引入。连接信息来自 `@libs/shared/config` 的 `storage`。

## 后端选择

`STORAGE_PROVIDER` 为 `r2`（默认）或 `minio`。

| 后端    | 必填变量                                                                                                       | 说明                                                                                            |
| ------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `r2`    | `R2_REGION`、`R2_ENDPOINT`、`R2_ACCESS_KEY_ID`、`R2_SECRET_ACCESS_KEY`、`R2_BUCKET_NAME`、`R2_PUBLIC_BASE_URL` | 生产默认                                                                                        |
| `minio` | `MINIO_ENDPOINT`、`MINIO_ACCESS_KEY`、`MINIO_SECRET_KEY`、`MINIO_BUCKET`                                       | 本地或自建。`MINIO_REGION` 默认 `us-east-1`，`MINIO_PUBLIC_BASE_URL` 缺省时拼 `endpoint/bucket` |

客户端始终 `forcePathStyle: true`，预签名地址形如 `endpoint/bucket/key`。R2 与 MinIO 都按这个形式签发整包 PUT、分片 PUT 和预览/下载 GET。

## 浏览器直传与 CORS

前端用预签名地址直接 PUT，不经过 API。存储桶需要允许前端来源，并暴露 `ETag`：

- 允许方法：`GET`、`PUT`、`HEAD`
- 允许来源：开发 `http://localhost:3000`，生产前端域名
- 暴露响应头：`ETag`

分片上传完成后，浏览器用响应头里的 `ETag` 调用合并接口。未暴露 `ETag` 时合并会失败。

本地 MinIO 可在开发 compose 中启动，控制台端口 `9001`。首次使用前创建存储桶 `MINIO_BUCKET`。

## 能力

| 方法                                                                                     | 作用                     |
| ---------------------------------------------------------------------------------------- | ------------------------ |
| `get` / `put` / `delete` / `head` / `copy`                                               | 服务端读写、探测和复制   |
| `presignPut`                                                                             | 小文件整包直传           |
| `createMultipart` / `presignPart` / `listParts` / `completeMultipart` / `abortMultipart` | 大文件分片直传与断点续传 |
| `presignGet`                                                                             | 预览和下载               |
