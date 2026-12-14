import assert from 'node:assert/strict';
import test from 'node:test';
import { detectLocale, getMessages, normalizeLocale } from './i18n.ts';

test('normalizeLocale maps regional language tags accurately', () => {
  assert.equal(normalizeLocale('zh-CN'), 'zh');
  assert.equal(normalizeLocale('zh-TW'), 'zh');
  assert.equal(normalizeLocale('en-US'), 'en');
  assert.equal(normalizeLocale('ja-JP'), 'ja');
  assert.equal(normalizeLocale('ko-KR'), 'ko');
  assert.equal(normalizeLocale('es-MX'), 'es');
  assert.equal(normalizeLocale('fr-FR'), null);
});

test('detectLocale prioritizes query param > stored preference > navigator language > en fallback', () => {
  assert.equal(
    detectLocale({ queryLang: 'ja', storedLang: 'zh', navigatorLang: 'en-US' }),
    'ja',
  );
  assert.equal(
    detectLocale({ queryLang: null, storedLang: 'zh', navigatorLang: 'en-US' }),
    'zh',
  );
  assert.equal(
    detectLocale({ queryLang: null, storedLang: null, navigatorLang: 'zh-CN' }),
    'zh',
  );
  assert.equal(
    detectLocale({ queryLang: null, storedLang: null, navigatorLang: 'de-DE' }),
    'en',
  );
});

test('getMessages returns complete non-empty strings for all supported locales', () => {
  for (const locale of ['zh', 'en', 'ja', 'ko', 'es'] as const) {
    const t = getMessages(locale);
    assert.ok(t.homeTitle.length > 0);
    assert.ok(t.copyCode.length > 0);
    assert.ok(t.slideToReveal.length > 0);
    assert.ok(t.remember30Min.length > 0);
    assert.ok(t.advancedDefaultLabel.length > 0);
    assert.ok(t.advancedUsingDefault.length > 0);
    assert.ok(t.advancedResetDefault.length > 0);
  }
});
