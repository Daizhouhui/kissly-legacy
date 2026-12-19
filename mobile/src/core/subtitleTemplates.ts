import type { SubtitlePrefs } from './types';

export type SubtitleTemplateId = 'default' | 'compact' | 'cinema' | 'focus';

export type SubtitleStylePatch = Pick<
  SubtitlePrefs,
  | 'fontSize'
  | 'landscapeFontSize'
  | 'mode'
  | 'backgroundOpacity'
  | 'originalFont'
  | 'translationFont'
  | 'originalWeight'
  | 'translationWeight'
  | 'landscapePosition'
>;

export type SubtitleTemplate = {
  id: SubtitleTemplateId;
  name: string;
  description: string;
  patch: SubtitleStylePatch;
};

export const SUBTITLE_STYLE_KEYS: readonly (keyof SubtitleStylePatch)[] = [
  'fontSize',
  'landscapeFontSize',
  'mode',
  'backgroundOpacity',
  'originalFont',
  'translationFont',
  'originalWeight',
  'translationWeight',
  'landscapePosition',
];

/**
 * Curated one-tap subtitle looks. Applying a template only touches style
 * fields; listening sizes, scroll mode and sentence segmentation stay as-is.
 */
export const SUBTITLE_TEMPLATES: readonly SubtitleTemplate[] = [
  {
    id: 'default',
    name: '默认',
    description: '双语 + 中等字号',
    patch: {
      fontSize: 20,
      landscapeFontSize: 24,
      mode: 'bilingual',
      backgroundOpacity: 0.55,
      originalFont: 'default',
      translationFont: 'default',
      originalWeight: 'bold',
      translationWeight: 'normal',
      landscapePosition: 1,
    },
  },
  {
    id: 'compact',
    name: '精简',
    description: '小字号 + 轻背景',
    patch: {
      fontSize: 18,
      landscapeFontSize: 20,
      mode: 'bilingual',
      backgroundOpacity: 0.3,
      originalFont: 'default',
      translationFont: 'default',
      originalWeight: 'normal',
      translationWeight: 'normal',
      landscapePosition: 1,
    },
  },
  {
    id: 'cinema',
    name: '影院',
    description: '大字号 + 高对比',
    patch: {
      fontSize: 22,
      landscapeFontSize: 28,
      mode: 'bilingual',
      backgroundOpacity: 0.25,
      originalFont: 'default',
      translationFont: 'default',
      originalWeight: 'bold',
      translationWeight: 'medium',
      landscapePosition: 0.9,
    },
  },
  {
    id: 'focus',
    name: '专注原文',
    description: '仅原文 + 衬线字体',
    patch: {
      fontSize: 20,
      landscapeFontSize: 24,
      mode: 'original',
      backgroundOpacity: 0.15,
      originalFont: 'serif',
      translationFont: 'default',
      originalWeight: 'medium',
      translationWeight: 'regular',
      landscapePosition: 1,
    },
  },
];

export function getSubtitleTemplate(
  id: SubtitleTemplateId
): SubtitleTemplate | undefined {
  return SUBTITLE_TEMPLATES.find((template) => template.id === id);
}

export function matchesSubtitleTemplate(
  subtitles: Pick<SubtitlePrefs, keyof SubtitleStylePatch>,
  template: SubtitleTemplate
): boolean {
  return SUBTITLE_STYLE_KEYS.every((key) => {
    const current = subtitles[key];
    const expected = template.patch[key];
    if (typeof expected === 'number' && typeof current === 'number') {
      return Math.abs(current - expected) < 0.001;
    }
    return current === expected;
  });
}