# API reference

```js
const {
  transcribe,
  ensureModel,
  ensureVenv,
  toHinglish,
  PACKS,
  LANGUAGES,
  cacheDir,
} = require('tinyasr-voice-js');
```

TypeScript declarations are included (`index.d.ts`).

## `transcribe(audio, lang = 'hi')`

Transcribes an audio file and resolves to `{ text }`.

- `audio` — path to the audio file (for example a `.ogg` or `.wav` voice note). Throws if the file does not exist.
- `lang` — language code such as `'hi'`, `'hinglish'` or `'en'`, a TinyASR pack name such as `'hi-mr-ur'`, or an options object `{ lang: 'en' }` / `{ language: 'en' }`.

With `lang: 'hinglish'` the Hindi (`hi`) model runs and its Devanagari output is converted to Roman Hinglish with `toHinglish` before returning.

```js
const { text } = await transcribe('voice.ogg', 'hinglish');
```

## `ensureModel(lang)`

Makes the model pack for a language available locally and resolves to the path of the decompressed `.tzf` model file.

- Bundled packs in the package's `models/` folder (`hi-mr-ur` for Hindi/Hinglish, `en-ru-uk` for English) are used first, with no download.
- Any other pack is downloaded once from `https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/<pack>.tzf.gz`.
- Models are decompressed into `~/.cache/tinyasr-voice-js/models/` (or `$XDG_CACHE_HOME/tinyasr-voice-js/models/`).

## `ensureVenv()`

Creates the Python virtual environment in `~/.cache/tinyasr-voice-js/venv` and pip-installs `tinyasr` if needed. Returns the path to the venv's Python executable. Set the `PYTHON` environment variable to choose the system Python used to create the venv.

## `toHinglish(text)`

Transliterates Devanagari Hindi text to Roman Hinglish.

```js
toHinglish('मेरा नाम पवन है'); // 'mera naam pavan hai'
toHinglish('आप कैसे हो'); // 'aap kaise ho'
```

Handles vowels, consonants (including nukta forms), matras, anusvara/visarga, Devanagari digits, virama, schwa deletion and common-word spellings such as `nahin`, `hain`, `main` and `bhai`. Latin text and punctuation pass through unchanged.

## `PACKS`

Map of language code to TinyASR model pack:

All 73 TinyASR languages plus `hinglish` are mapped, for example `hi: 'hi-mr-ur'`, `en: 'en-ru-uk'`, `es: 'en-es-it-pt'`, `ja: 'ja'`. See [Languages](languages.md) for the full table. `LANGUAGES` maps each code to its English name, e.g. `LANGUAGES.hi === 'Hindi'`.

## `cacheDir()`

Returns the cache directory used for models and the Python venv: `$XDG_CACHE_HOME/tinyasr-voice-js`, or `~/.cache/tinyasr-voice-js` by default.

## How transcription runs

1. `ensureModel(lang)` resolves the pack, using the bundled `models/<pack>.tzf.gz` first when present.
2. `ensureVenv()` prepares the Python venv with `tinyasr` installed.
3. The bundled `helper.py` is run with that venv; it loads the TinyASR model, transcribes the audio and prints JSON, which Node returns as `{ text }` (converted with `toHinglish` for `lang: 'hinglish'`).

## Real-time / streaming

Chunks are raw PCM16LE audio (16 kHz mono by default, for example decoded Opus/microphone frames). Buffered audio is transcribed every `intervalMs` (default 2000) for partial results and once more at the end.

```js
const { createLiveTranscriber, transcribeStream } = require('tinyasr-voice-js');

const live = createLiveTranscriber('hinglish', { intervalMs: 1500 });
live.on('transcript', ({ text, partial }) => {
  console.log(partial ? 'partial:' : 'final:', text);
});
live.write(pcmChunk); // Buffer of PCM16LE 16 kHz mono audio
const { text } = await live.end();

for await (const result of transcribeStream(pcmReadableStream, 'en')) {
  console.log(result.partial ? 'partial:' : 'final:', result.text);
}
```

Options: `intervalMs`, `sampleRate` (default 16000), `channels` (default 1). `LiveTranscriber` emits `transcript`, `end` and `error` events.
