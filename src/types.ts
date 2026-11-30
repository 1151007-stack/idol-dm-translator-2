export type ThemeId = 'bubble' | 'weverse' | 'rose' | 'lavender' | 'butter' | 'midnight';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  swatch: string;
  isDark: boolean;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'bubble', name: '泡泡藍', swatch: '#0284c7', isDark: false },
  { id: 'weverse', name: 'Weverse 薄荷', swatch: '#059669', isDark: false },
  { id: 'rose', name: '玫瑰粉', swatch: '#e11d48', isDark: false },
  { id: 'lavender', name: '應援紫', swatch: '#7c3aed', isDark: false },
  { id: 'butter', name: '奶油黃', swatch: '#b45309', isDark: false },
  { id: 'midnight', name: '夜場星海', swatch: '#0f172a', isDark: true },
];

export type ActiveTab = 'screenshot' | 'reply';

export interface IdolSubscription {
  id: string;
  nickname: string;
  platform: 'Bubble' | 'Weverse DM' | '其他';
  groupName?: string;
  startDate: string; // YYYY-MM-DD
}

export interface TranslatedBubble {
  speaker: 'idol' | 'fan' | 'date_divider' | string;
  timestamp: string;
  originalKorean: string;
  translatedZh: string;
  nuanceNote: string;
}

export interface ScreenshotTranslationResult {
  detectedPlatform: string;
  idolNameFound: string;
  overallTone: string;
  messages: TranslatedBubble[];
}

export type KoreanTone = 'polite_warm' | 'cute_aegyo' | 'casual_close' | 'formal_sincere';

export interface KoreanTranslationAlternative {
  label: string;
  korean: string;
}

export interface KoreanKeyPhrase {
  korean: string;
  meaning: string;
}

export interface ReplyTranslationResult {
  primaryKorean: string;
  romanizationHint: string;
  naturalExplanation: string;
  alternatives: KoreanTranslationAlternative[];
  keyPhrases: KoreanKeyPhrase[];
}
