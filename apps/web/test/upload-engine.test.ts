import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { sha256Hex } from '../src/utils/sha256.ts';
import { normalizeEtag, partByteRange, retryDelayMs } from '../src/utils/upload-engine.ts';

describe('sha256', () => {
  it('matches the known digest of abc', () => {
    assert.equal(
      sha256Hex(new TextEncoder().encode('abc')),
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});

describe('upload engine helpers', () => {
  it('slices the last part without dropping remainder bytes', () => {
    assert.deepEqual(partByteRange(10, 2, 8), { start: 8, end: 10 });
  });

  it('normalizes etag quotes and grows retry delay', () => {
    assert.equal(normalizeEtag('"etag-1"'), 'etag-1');
    assert.equal(retryDelayMs(0), 400);
    assert.equal(retryDelayMs(1), 800);
    assert.equal(retryDelayMs(10), 4000);
  });
});
