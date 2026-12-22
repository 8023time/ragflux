/** 整包预签名直传上限，与服务端 MAX_PUT_BYTES 一致。 */
export const MAX_PUT_BYTES = 32 * 1024 * 1024;

/** 单个文件上传上限。 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024;

/** 分片大小。除最后一片外不小于 5 MiB。 */
export const PART_SIZE_BYTES = 8 * 1024 * 1024;

/** 哈希计算切片大小。 */
export const HASH_CHUNK_SIZE = 2 * 1024 * 1024;

/** 同时上传的分片数。 */
export const PART_UPLOAD_CONCURRENCY = 3;

/** 单个分片失败后的重试次数。 */
export const PART_UPLOAD_RETRIES = 3;
