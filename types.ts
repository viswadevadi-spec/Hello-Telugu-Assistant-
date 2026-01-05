export enum AppMode {
  TRANSLATOR = 'translator',
  VOICE = 'voice',
  IMAGE = 'image',
  CHAT = 'chat'
}

export enum Language {
  ENGLISH = 'English',
  TELUGU = 'Telugu'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  translation?: {
    english?: string;
    telugu?: string;
  };
}

export interface TranslationResult {
  originalText: string;
  translatedText: string;
  sourceLanguage: Language;
  targetLanguage: Language;
}

export interface ImageResult {
  extractedText: string;
  translatedText: string;
}

export interface TTSRequest {
  text: string;
  language: Language; // The language of the text to be spoken
}
