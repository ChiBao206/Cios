import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  getLabels,
  getLanguageOption,
  isValidLanguage,
} from '../mobile/src/i18n/translations.ts';

test('default language is Vietnamese and all 14 world languages are complete', () => {
  assert.equal(DEFAULT_LANGUAGE, 'vi');
  assert.equal(LANGUAGE_OPTIONS.length, 14);
  assert.equal(LANGUAGE_OPTIONS[0].code, 'vi');
  assert.equal(LANGUAGE_OPTIONS[0].isDefault, true);

  const viKeys = Object.keys(TRANSLATIONS.vi).sort();
  for (const opt of LANGUAGE_OPTIONS) {
    assert.equal(isValidLanguage(opt.code), true, `Expected ${opt.code} to be valid`);
    const entry = TRANSLATIONS[opt.code];
    assert.ok(entry, `Missing TRANSLATIONS entry for ${opt.code}`);
    assert.deepEqual(Object.keys(entry).sort(), viKeys);
    assert.ok(entry.tabs.settings.length > 0);
    assert.ok(entry.settings.faqItems.length > 0);
  }
});

test('invalid language codes safely fall back to Vietnamese', () => {
  assert.equal(isValidLanguage('xx'), false);
  assert.equal(isValidLanguage(null), false);
  // @ts-expect-error verifying runtime defense against bad persisted values
  assert.equal(getLabels('xx').tabs.home, TRANSLATIONS.vi.tabs.home);
  assert.equal(getLanguageOption('vi').nativeName, 'Tiếng Việt');
});
