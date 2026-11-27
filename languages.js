'use strict';

// `speech` is a BCP-47 tag used by the browser's speech synthesis / recognition.
const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', speech: 'en-US' },
  { code: 'es', name: 'Spanish', native: 'Español', speech: 'es-US' },
  { code: 'zh', name: 'Chinese (Simplified)', native: '简体中文', speech: 'zh-CN' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', native: '繁體中文', speech: 'zh-TW' },
  { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt', speech: 'vi-VN' },
  { code: 'tl', name: 'Tagalog', native: 'Tagalog', speech: 'fil-PH' },
  { code: 'ar', name: 'Arabic', native: 'العربية', speech: 'ar-SA', rtl: true },
  { code: 'ko', name: 'Korean', native: '한국어', speech: 'ko-KR' },
  { code: 'ru', name: 'Russian', native: 'Русский', speech: 'ru-RU' },
  { code: 'uk', name: 'Ukrainian', native: 'Українська', speech: 'uk-UA' },
  { code: 'fr', name: 'French', native: 'Français', speech: 'fr-FR' },
  { code: 'ht', name: 'Haitian Creole', native: 'Kreyòl ayisyen', speech: 'fr-FR' },
  { code: 'pt', name: 'Portuguese', native: 'Português', speech: 'pt-BR' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', speech: 'hi-IN' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', speech: 'bn-BD' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', speech: 'pa-IN' },
  { code: 'ur', name: 'Urdu', native: 'اردو', speech: 'ur-PK', rtl: true },
  { code: 'fa', name: 'Persian (Farsi)', native: 'فارسی', speech: 'fa-IR', rtl: true },
  { code: 'so', name: 'Somali', native: 'Soomaali', speech: 'so-SO' },
  { code: 'am', name: 'Amharic', native: 'አማርኛ', speech: 'am-ET' },
  { code: 'sw', name: 'Swahili', native: 'Kiswahili', speech: 'sw-KE' },
  { code: 'ne', name: 'Nepali', native: 'नेपाली', speech: 'ne-NP' },
  { code: 'my', name: 'Burmese', native: 'မြန်မာ', speech: 'my-MM' },
  { code: 'th', name: 'Thai', native: 'ไทย', speech: 'th-TH' },
  { code: 'ja', name: 'Japanese', native: '日本語', speech: 'ja-JP' },
  { code: 'de', name: 'German', native: 'Deutsch', speech: 'de-DE' },
];

function getLanguage(code) {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

module.exports = { LANGUAGES, getLanguage };
