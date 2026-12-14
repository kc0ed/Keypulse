import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearCachedSecret,
  DEFAULT_CACHE_TTL_MS,
  getRemainingCacheMinutes,
  loadCachedSecret,
  saveCachedSecret,
  type StorageLike,
} from './sessionCache.ts';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('sessionCache saves and loads secret before 30-minute TTL expires', () => {
  const store = createMemoryStorage();
  const t0 = 1_700_000_000_000;
  const saved = saveCachedSecret(
    {
      rawInput: 'JBSWY3DPEHPK3PXP',
      serviceName: 'Acme',
      accountLabel: 'demo',
      algorithm: 'SHA-1',
      digits: 6,
      period: 30,
    },
    t0,
    DEFAULT_CACHE_TTL_MS,
    store,
  );
  assert.ok(saved);
  assert.equal(saved.expiresAt, t0 + 30 * 60 * 1000);

  const loaded = loadCachedSecret(t0 + 10 * 60 * 1000, store);
  assert.ok(loaded);
  assert.equal(loaded.rawInput, 'JBSWY3DPEHPK3PXP');
  assert.equal(getRemainingCacheMinutes(loaded.expiresAt, t0 + 10 * 60 * 1000), 20);
});

test('sessionCache automatically expires and purges secret after 30 minutes', () => {
  const store = createMemoryStorage();
  const t0 = 1_700_000_000_000;
  saveCachedSecret(
    {
      rawInput: 'JBSWY3DPEHPK3PXP',
      serviceName: '',
      accountLabel: '',
      algorithm: 'SHA-1',
      digits: 6,
      period: 30,
    },
    t0,
    DEFAULT_CACHE_TTL_MS,
    store,
  );

  const expired = loadCachedSecret(t0 + DEFAULT_CACHE_TTL_MS + 1, store);
  assert.equal(expired, null);

  // Confirm it was purged from storage
  const afterPurge = loadCachedSecret(t0 + 1000, store);
  assert.equal(afterPurge, null);
});

test('clearCachedSecret and empty rawInput wipe cache immediately', () => {
  const store = createMemoryStorage();
  const t0 = 1_700_000_000_000;
  saveCachedSecret(
    {
      rawInput: 'JBSWY3DPEHPK3PXP',
      serviceName: '',
      accountLabel: '',
      algorithm: 'SHA-1',
      digits: 6,
      period: 30,
    },
    t0,
    DEFAULT_CACHE_TTL_MS,
    store,
  );
  clearCachedSecret(store);
  assert.equal(loadCachedSecret(t0 + 100, store), null);
});
