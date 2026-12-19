import assert from 'node:assert/strict';

import {
  SUBTITLE_STYLE_KEYS,
  SUBTITLE_TEMPLATES,
  getSubtitleTemplate,
  matchesSubtitleTemplate,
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

console.log('subtitle-templates: 9 assertions passed');