import test from 'node:test';
import assert from 'node:assert/strict';
import { OneTimePassStore, validateCreatePassInput } from './passesStore';

test('validateCreatePassInput rejects invalid secrets, names, and out-of-bounds limits', () => {
  assert.equal(validateCreatePassInput({}).ok, false);
  assert.equal(
    validateCreatePassInput({ serviceName: 'Netflix', secret: 'INVALID_0189!' }).ok,
    false,
  );
  assert.equal(
    validateCreatePassInput({ serviceName: 'Netflix', secret: 'JBSWY3DPEHPK3PXP', maxUses: 99 }).ok,
    false,
  );

  const valid = validateCreatePassInput({
    serviceName: 'Netflix',
    customerNote: 'Use on login screen',
    secret: 'jbsw-y3dp ehpk 3pxp',
    maxUses: 1,
    expiresInMinutes: 15,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.secret, 'JBSWY3DPEHPK3PXP');
    assert.equal(valid.data.maxUses, 1);
    assert.equal(valid.data.expiresInMinutes, 15);
  }
});

test('OneTimePassStore hides secret, allows single claim, and blocks second claim', async () => {
  const store = new OneTimePassStore();
  const now = 1_700_000_010_000; // 20s remaining in 30s window
  const validated = validateCreatePassInput({
    serviceName: 'ChatGPT Plus',
    customerNote: 'Enter within 30 seconds',
    secret: 'JBSWY3DPEHPK3PXP',
    maxUses: 1,
    expiresInMinutes: 10,
  });
  assert.equal(validated.ok, true);
  if (!validated.ok) return;

  const { pass, ownerToken } = store.create(validated.data, now);
  assert.equal(pass.status, 'ready');
  assert.equal(pass.usesRemaining, 1);
  assert.equal('secret' in pass, false);

  // Reading public info must NOT consume the one-time pass
  const infoBefore = store.getPublicInfo(pass.id, now + 1000);
  assert.equal(infoBefore?.status, 'ready');
  assert.equal(infoBefore?.usesRemaining, 1);

  // First claim succeeds and returns a valid 6-digit code
  const firstClaim = await store.claim(pass.id, now + 2000);
  assert.equal(firstClaim.ok, true);
  if (firstClaim.ok) {
    assert.match(firstClaim.data.code, /^\d{6}$/);
    assert.equal(firstClaim.data.usesRemaining, 0);
    assert.equal(firstClaim.data.nextCode, null); // >10s left, so no nextCode needed
    assert.equal('secret' in firstClaim.data, false);
  }

  // Second claim is rejected as already used
  const secondClaim = await store.claim(pass.id, now + 3000);
  assert.equal(secondClaim.ok, false);
  if (!secondClaim.ok) {
    assert.equal(secondClaim.code, 'used');
  }

  // Wrong revoke token is rejected; valid ownerToken succeeds
  assert.equal(store.revoke(pass.id, 'wrong-token').ok, false);
  assert.equal(store.revoke(pass.id, ownerToken).ok, true);
  assert.equal(store.getPublicInfo(pass.id, now + 4000)?.status, 'revoked');
});

test('OneTimePassStore includes nextCode when <= 10 seconds remain and blocks expired passes', async () => {
  const store = new OneTimePassStore();
  const baseWindow = 1_700_000_010_000;
  const validated = validateCreatePassInput({
    serviceName: 'Steam',
    secret: 'GEZDGNBVGY3TQOJQ',
    maxUses: 2,
    expiresInMinutes: 5,
  });
  assert.equal(validated.ok, true);
  if (!validated.ok) return;

  const { pass } = store.create(validated.data, baseWindow);

  // Claim with 4 seconds left in the 30-second window (unixSeconds % 30 == 26)
  const nearExpiryNow = Math.floor(baseWindow / 30_000) * 30_000 + 26_000;
  const claimRes = await store.claim(pass.id, nearExpiryNow);
  assert.equal(claimRes.ok, true);
  if (claimRes.ok) {
    assert.equal(claimRes.data.remainingSeconds, 4);
    assert.match(claimRes.data.nextCode ?? '', /^\d{6}$/);
  }

  // After 5-minute expiry, claiming fails with expired
  const afterExpiry = baseWindow + 6 * 60 * 1000;
  const expiredClaim = await store.claim(pass.id, afterExpiry);
  assert.equal(expiredClaim.ok, false);
  if (!expiredClaim.ok) {
    assert.equal(expiredClaim.code, 'expired');
  }
});
