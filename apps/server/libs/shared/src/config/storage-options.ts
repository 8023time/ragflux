/** 对象存储后端。r2 为默认生产存储，minio 用于本地或自建 S3 兼容服务。 */
export type StorageProvider = 'r2' | 'minio';

/** 解析后的对象存储连接信息。forcePathStyle 对 R2 与 MinIO 都开启。 */
export interface StorageClientOptions {
  provider: StorageProvider;
  region: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicBaseUrl: string;
  forcePathStyle: true;
}

/** 从环境变量选出当前存储后端。缺项时抛出，由配置加载器转成启动失败。
 * @param env 已通过基础类型校验的环境变量
 * @returns S3 客户端配置
 */
export function resolveStorageOptions(env: {
  STORAGE_PROVIDER: StorageProvider;
  R2_REGION?: string;
  R2_ENDPOINT?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET_NAME?: string;
  R2_PUBLIC_BASE_URL?: string;
  MINIO_REGION?: string;
  MINIO_ENDPOINT?: string;
  MINIO_ACCESS_KEY?: string;
  MINIO_SECRET_KEY?: string;
  MINIO_BUCKET?: string;
  MINIO_PUBLIC_BASE_URL?: string;
}): StorageClientOptions {
  if (env.STORAGE_PROVIDER === 'minio') {
    const endpoint = required(env.MINIO_ENDPOINT, 'MINIO_ENDPOINT');
    const bucketName = required(env.MINIO_BUCKET, 'MINIO_BUCKET');
    return {
      provider: 'minio',
      region: env.MINIO_REGION?.trim() || 'us-east-1',
      endpoint,
      accessKeyId: required(env.MINIO_ACCESS_KEY, 'MINIO_ACCESS_KEY'),
      secretAccessKey: required(env.MINIO_SECRET_KEY, 'MINIO_SECRET_KEY'),
      bucketName,
      publicBaseUrl: (env.MINIO_PUBLIC_BASE_URL ?? '').trim() || `${endpoint.replace(/\/$/, '')}/${bucketName}`,
      forcePathStyle: true,
    };
  }

  return {
    provider: 'r2',
    region: required(env.R2_REGION, 'R2_REGION'),
    endpoint: required(env.R2_ENDPOINT, 'R2_ENDPOINT'),
    accessKeyId: required(env.R2_ACCESS_KEY_ID, 'R2_ACCESS_KEY_ID'),
    secretAccessKey: required(env.R2_SECRET_ACCESS_KEY, 'R2_SECRET_ACCESS_KEY'),
    bucketName: required(env.R2_BUCKET_NAME, 'R2_BUCKET_NAME'),
    publicBaseUrl: required(env.R2_PUBLIC_BASE_URL, 'R2_PUBLIC_BASE_URL'),
    forcePathStyle: true,
  };
}

function required(value: string | undefined, name: string): string {
  const text = value?.trim() ?? '';
  if (!text) {
    throw new Error(`请设置 ${name}`);
  }
  return text;
}
