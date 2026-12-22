/** 预签名地址有效期 */
export const LINK_EXPIRES_SECONDS = 300;
/** 整包预签名直传上限。更大的文件走分片。 */
export const MAX_PUT_BYTES = 32 * 1024 * 1024;
/** 单个文件上传上限。对象存储直传，不经过 API 请求体。 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024;
/** 分片大小。S3/R2/MinIO 要求除最后一片外至少 5 MiB。 */
export const PART_SIZE_BYTES = 8 * 1024 * 1024;
/** 分片序号上限，对齐 S3 multipart。 */
export const MAX_PART_COUNT = 10_000;
/** 一次最多签发的分片地址数 */
export const MAX_SIGN_PARTS = 100;
/** 未完成分片任务在 Redis 中的保留时间 */
export const MULTIPART_SESSION_TTL_SECONDS = 24 * 60 * 60;
/** 仍在解析流程中的文档状态 */
export const ACTIVE_STATUSES = ['pending', 'parsing', 'chunking', 'embedding'];
/** SHA-256 十六进制 */
export const FILE_HASH_PATTERN = /^[a-f0-9]{64}$/;
