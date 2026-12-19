import assert from 'node:assert/strict';

import {
  MAX_CUSTOM_SUBTITLE_TEMPLATES,
  SUBTITLE_STYLE_KEYS,
  SUBTITLE_TEMPLATES,
  explicitSubtitleColor,
  getSubtitleTemplate,
  matchesSubtitleTemplate,
  normalizeCustomSubtitleTemplates,
  normalizeSubtitleStylePatch,
  pickSubtitleStyle,
} from '../src/core/subtitleTemplates.ts';

assert.equal(SUBTITLE_TEMPLATES.length, 4);
assert.equal(new Set(SUBTITLE_TEMPLATES.map((item) => item.id)).size, 4);
assert.ok(getSubtitleTemplate('cinema'));
assert.equal(getSubtitleTemplate('missing'), undefined);

for (const template of SUBTITLE_TEMPLATES) {
  const subtitles = { ...template.patch };
  assert.equal(matchesSubtitleTemplate(subtitles, template), true, template.id);
  const changed = { ...subtitles, fontSize: subtitles.fontSize + 1 };
  assert.equal(matchesSubtitleTemplate(changed, template), false, template.id);
  for (const key of SUBTITLE_STYLE_KEYS) {
    assert.ok(key in template.patch, `${template.id}.${key}`);
  }
}

// A partial style change that still matches all template fields stays active.
const cinema = getSubtitleTemplate('cinema');
assert.equal(
  matchesSubtitleTemplate(
    { ...cinema.patch, listeningFontSize: 26, scrollMode: 'page' },
    cinema
  ),
  true
);

assert.equal(
  matchesSubtitleTemplate(
    { ...cinema.patch, translationColor: 'pink' },
    cinema
  ),
  false
);
assert.equal(explicitSubtitleColor('auto'), undefined);
assert.equal(explicitSubtitleColor('yellow'), '#FFE27A');
assert.equal(explicitSubtitleColor('unknown'), undefined);
assert.deepEqual(
  pickSubtitleStyle({
    ...cinema.patch,
    listeningFontSize: 26,
    scrollMode: 'page',
  }),
  cinema.patch
);

const normalizedPatch = normalizeSubtitleStylePatch({
  fontSize: 999,
  backgroundOpacity: -1,
  landscapePosition: 2,
  mode: 'bad',
  originalFont: 'bad',
  originalWeight: 'bad',
  originalColor: 'bad',
  translationColor: 'cyan',
});
assert.equal(normalizedPatch.fontSize, 28);
assert.equal(normalizedPatch.backgroundOpacity, 0);
assert.equal(normalizedPatch.landscapePosition, 1);
assert.equal(normalizedPatch.mode, 'bilingual');
assert.equal(normalizedPatch.originalFont, 'default');
assert.equal(normalizedPatch.originalWeight, 'bold');
assert.equal(normalizedPatch.originalColor, 'auto');
assert.equal(normalizedPatch.translationColor, 'cyan');

assert.deepEqual(normalizeCustomSubtitleTemplates('bad'), []);
assert.equal(MAX_CUSTOM_SUBTITLE_TEMPLATES, 8);
const custom = normalizeCustomSubtitleTemplates([
  { id: 'dup', name: '  我的  ', patch: { ...cinema.patch, originalColor: 'pink' } },
  { id: 'dup', name: '', patch: { fontSize: 'oops' } },
  null,
]);
assert.equal(custom.length, 2);
assert.equal(custom[0].name, '我的');
assert.equal(custom[0].patch.originalColor, 'pink');
assert.notEqual(custom[1].id, 'dup');
assert.equal(custom[1].name, '自定义模板 2');
assert.equal(custom[1].patch.fontSize, 20);
assert.equal(
  normalizeCustomSubtitleTemplates(
    Array.from({ length: MAX_CUSTOM_SUBTITLE_TEMPLATES + 3 }, (_, index) => ({
      id: `t${index}`,
      name: `n${index}`,
      patch: cinema.patch,
    }))
  ).length,
  MAX_CUSTOM_SUBTITLE_TEMPLATES
);

console.log('subtitle-templates: color and custom preset assertions passed');