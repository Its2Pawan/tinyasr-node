export interface TranscribeOptions {
  /** Language code such as 'hi' or 'en', or a TinyASR pack name. */
  lang?: string;
  language?: string;
}

export interface TranscribeResult {
  text: string;
}

/** Language code -> TinyASR model pack for all 73 supported languages plus hinglish, e.g. hi -> hi-mr-ur, es -> en-es-it-pt. */
export const PACKS: Record<string, string>;

/** Language code -> English language name. */
export const LANGUAGES: Record<string, string>;

/** Directory where models and the Python venv are cached. */
export function cacheDir(): string;

/**
 * Download (once) the TinyASR model pack for `lang` into
 * ~/.cache/tinyasr-voice-js/models and return its local path.
 */
export function ensureModel(lang?: string): Promise<string>;

/**
 * Create (once) the Python venv with `tinyasr` installed and
 * return the path to its python executable.
 */
export function ensureVenv(): string;

/** Transliterate Devanagari Hindi text to Roman Hinglish. */
export function toHinglish(text: string): string;

/**
 * Transcribe an audio file. `lang` defaults to 'hi';
 * use 'en' for English. Returns `{ text }`.
 */
export function transcribe(
  audio: string,
  lang?: string | TranscribeOptions
): Promise<TranscribeResult>;
