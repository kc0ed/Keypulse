import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOtpAuthUri,
  decodeBase32,
  formatTotpCode,
  generateTotpDetails,
  getIssuerMonogram,
  getTimeWindowInfo,
  normalizeSecret,
  parseOtpAuthUri,
  validateAccountForm,
  validateBase32Secret,
} from './totp';

// Official RFC 6238 Appendix B test secret: ASCII "12345678901234567890"
const RFC_SHA1_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

test('RFC 6238 SHA-1 test vectors match exact specification outputs', async () => {
  const vectors: Array<[number, string]> = [
    [59, '94287082'],
    [1111111109, '07081804'],
    [1111111111, '14050471'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
  ];

  for (const [unixSeconds, expected] of vectors) {
    const result = await generateTotpDetails({
      secret: RFC_SHA1_SECRET,
      algorithm: 'SHA-1',
      digits: 8,
      period: 30,
      nowMs: unixSeconds * 1000,
    });
    assert.equal(result.code, expected, `Failed RFC 6238 vector at T=${unixSeconds}`);
  }
});

test('generateTotpDetails computes nextCode for the immediately following time window', async () => {
  const t0 = await generateTotpDetails({
    secret: 'JBSWY3DPEHPK3PXP',
    nowMs: 1_700_000_010_000,
  });
  const t1 = await generateTotpDetails({
    secret: 'JBSWY3DPEHPK3PXP',
    nowMs: 1_700_000_040_000,
  });
  assert.equal(t0.nextCode, t1.code);
  assert.equal(t0.counter + 1, t1.counter);
  assert.equal(t0.code.length, 6);
  assert.equal(t0.hmacHex.length, 40); // SHA-1 = 20 bytes = 40 hex chars
});

test('Base32 normalization, validation, and decoding handle spaces, dashes, and lowercase', () => {
  assert.equal(normalizeSecret('jbsw-y3dp ehpk 3pxp===='), 'JBSWY3DPEHPK3PXP');
  assert.equal(validateBase32Secret('jbsw y3dp ehpk 3pxp').valid, true);
  assert.equal(validateBase32Secret('').valid, false);
  assert.equal(validateBase32Secret('NOT_VALID_0189!').valid, false);
  assert.equal(validateBase32Secret('ABCD').valid, false);

  const decoded = decodeBase32('JBSWY3DPEHPK3PXP');
  assert.equal(new TextDecoder().decode(decoded), 'Hello!\xde\xad\xbe\xef'.slice(0, 6) + new TextDecoder().decode(decoded.slice(6)));
  assert.equal(decoded.length, 10);
});

test('parseOtpAuthUri and buildOtpAuthUri round-trip cleanly', () => {
  const uri = 'otpauth://totp/GitHub:alex%40studio.dev?secret=JBSWY3DPEHPK3PXP&issuer=GitHub&algorithm=SHA256&digits=8&period=60';
  const parsed = parseOtpAuthUri(uri);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.issuer, 'GitHub');
    assert.equal(parsed.data.label, 'alex@studio.dev');
    assert.equal(parsed.data.secret, 'JBSWY3DPEHPK3PXP');
    assert.equal(parsed.data.algorithm, 'SHA-256');
    assert.equal(parsed.data.digits, 8);
    assert.equal(parsed.data.period, 60);

    const rebuilt = buildOtpAuthUri(parsed.data);
    const reparsed = parseOtpAuthUri(rebuilt);
    assert.equal(reparsed.ok, true);
    if (reparsed.ok) {
      assert.deepEqual(reparsed.data, parsed.data);
    }
  }

  assert.equal(parseOtpAuthUri('https://example.com').ok, false);
  assert.equal(parseOtpAuthUri('otpauth://hotp/Test?secret=JBSWY3DPEHPK3PXP').ok, false);
});

test('getTimeWindowInfo calculates remaining seconds and urgency thresholds accurately', () => {
  const normal = getTimeWindowInfo(30_000, 30);
  assert.equal(normal.remainingSeconds, 30);
  assert.equal(normal.urgency, 'normal');

  const warning = getTimeWindowInfo(52_000, 30);
  assert.equal(warning.remainingSeconds, 8);
  assert.equal(warning.urgency, 'warning');

  const critical = getTimeWindowInfo(57_000, 30);
  assert.equal(critical.remainingSeconds, 3);
  assert.equal(critical.urgency, 'critical');
});

test('formatTotpCode splits 6- and 8-digit codes into balanced halves', () => {
  assert.deepEqual(formatTotpCode('482910'), ['482', '910']);
  assert.deepEqual(formatTotpCode('12345678'), ['1234', '5678']);
});

test('validateAccountForm enforces required service name, valid secret, and period bounds', () => {
  const invalid = validateAccountForm({
    issuer: '   ',
    label: '',
    secret: '!!!',
    algorithm: 'SHA-1',
    digits: 6,
    period: 5,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.issuer);
  assert.ok(invalid.errors.secret);
  assert.ok(invalid.errors.period);

  const valid = validateAccountForm({
    issuer: 'Linear',
    label: 'work@team.co',
    secret: 'JBSWY3DPEHPK3PXP',
    algorithm: 'SHA-1',
    digits: 6,
    period: 30,
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
  assert.equal(getIssuerMonogram('AWS Console'), 'AC');
  assert.equal(getIssuerMonogram('GitHub'), 'GH');
  assert.equal(getIssuerMonogram('Stripe'), 'ST');
});
