import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  hasCompleteParts,
  normalizeEtag,
  partByteRange,
  partCountForSize,
} from '../apps/api/src/document/helper/upload-parts.ts';
import { resolveStorageOptions } from '../libs/shared/src/config/storage-options.ts';

describe('upload parts', () => {
  it('counts parts with 8MiB slices and keeps the last part smaller', () => {
    assert.equal(partCountForSize(8 * 1024 * 1024), 1);
    assert.equal(partCountForSize(8 * 1024 * 1024 + 1), 2);
    assert.deepEqual(partByteRange(8 * 1024 * 1024 + 10, 2), {
      start: 8 * 1024 * 1024,
      end: 8 * 1024 * 1024 + 10,
    });
  });

  it('rejects incomplete or duplicated multipart lists', () => {
    assert.equal(
      hasCompleteParts(2, [
        { partNumber: 1, etag: '"a"' },
        { partNumber: 2, etag: 'b' },
      ]),
      true,
    );
    assert.equal(hasCompleteParts(2, [{ partNumber: 1, etag: '"a"' }]), false);
    assert.equal(
      hasCompleteParts(2, [
        { partNumber: 1, etag: 'a' },
        { partNumber: 1, etag: 'b' },
      ]),
      false,
    );
    assert.equal(normalizeEtag('"abc"'), 'abc');
  });
});

describe('storage options', () => {
  it('keeps R2 as the default provider and forces path-style addressing', () => {
    const options = resolveStorageOptions({
      STORAGE_PROVIDER: 'r2',
      R2_REGION: 'auto',
      R2_ENDPOINT: 'https://example.r2.cloudflarestorage.com',
      R2_ACCESS_KEY_ID: 'id',
      R2_SECRET_ACCESS_KEY: 'secret',
      R2_BUCKET_NAME: 'ragflux',
      R2_PUBLIC_BASE_URL: 'https://storage.example.com',
    });
    assert.equal(options.provider, 'r2');
    assert.equal(options.forcePathStyle, true);
    assert.equal(options.bucketName, 'ragflux');
  });

  it('builds MinIO options with path-style endpoint defaults', () => {
    const options = resolveStorageOptions({
      STORAGE_PROVIDER: 'minio',
      MINIO_ENDPOINT: 'http://127.0.0.1:9000',
      MINIO_ACCESS_KEY: 'minio',
      MINIO_SECRET_KEY: 'minio-secret',
      MINIO_BUCKET: 'ragflux',
    });
    assert.equal(options.provider, 'minio');
    assert.equal(options.region, 'us-east-1');
    assert.equal(options.forcePathStyle, true);
    assert.equal(options.publicBaseUrl, 'http://127.0.0.1:9000/ragflux');
  });

  it('fails when the selected provider is missing credentials', () => {
    assert.throws(() => resolveStorageOptions({ STORAGE_PROVIDER: 'minio' }), /MINIO_ENDPOINT/);
    assert.throws(() => resolveStorageOptions({ STORAGE_PROVIDER: 'r2' }), /R2_REGION/);
  });
});
