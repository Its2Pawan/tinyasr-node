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

export interface LiveOptions extends TranscribeOptions {
  /** Milliseconds between partial transcripts. Default 2000. */
  intervalMs?: number;
  /** PCM sample rate. Default 16000. */
  sampleRate?: number;
  /** PCM channel count. Default 1. */
  channels?: number;
  onError?: (err: Error) => void;
}

export interface LiveResult {
  text: string;
  partial: boolean;
}

export class LiveTranscriber {
  constructor(lang?: string, options?: LiveOptions);
  on(event: 'transcript', listener: (result: LiveResult) => void): this;
  on(event: 'end', listener: (result: LiveResult) => void): this;
  on(event: 'error', listener: (err: Error) => void): this;
  /** Feed a Buffer of raw PCM16LE audio (16 kHz mono by default). */
  write(chunk: Buffer): this;
  end(): Promise<LiveResult>;
}

/** Create a real-time transcriber emitting partial and final transcripts. */
export function createLiveTranscriber(
  lang?: string | LiveOptions,
  options?: LiveOptions
): LiveTranscriber;

/**
 * Transcribe a live PCM16LE stream (Readable or async iterable of
 * Buffers), yielding partial results and a final result.
 */
export function transcribeStream(
  stream: AsyncIterable<Buffer>,
  lang?: string | LiveOptions,
  options?: LiveOptions
): AsyncGenerator<LiveResult>;
