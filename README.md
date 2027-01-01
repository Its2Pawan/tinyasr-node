# tinyasr-voice-js

Telegram [TinyASR](https://github.com/TelegramMessenger/TinyASR) voice-to-text for Node.js — auto downloads the model, Hindi, English and 75 languages.

**Preinstalled models:** the Hindi (`hi-mr-ur`, also used for Hinglish) and English (`en-ru-uk`) TinyASR model packs are bundled inside this package in the `models/` folder, so Hindi, Hinglish and English work with no model download on first use. Other packs are downloaded automatically.

No manual model or Python setup: on first use the package uses the bundled model pack (or downloads the TinyASR model pack from [huggingface.co/TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) into `~/.cache/tinyasr-voice-js/models/`) and creates a Python virtual environment in `~/.cache/tinyasr-voice-js/venv`, pip-installs `tinyasr`, and uses it to transcribe your audio.

## Install

```bash
npm install tinyasr-voice-js
```

Requirements: Node.js >= 16 and Python 3 (with `venv`) available as `python3` (override with the `PYTHON` environment variable).

## Usage

```js
const { transcribe } = require('tinyasr-voice-js');

async function main() {
  // Hindi (default)
  const hindi = await transcribe('voice.ogg', 'hi');
  console.log(hindi.text);

  // English
  const english = await transcribe('voice.ogg', 'en');
  console.log(english.text);

  // Hinglish (Hindi speech, Roman script)
  const hinglish = await transcribe('voice.ogg', 'hinglish');
  console.log(hinglish.text); // e.g. "mera naam pavan hai"
}

main().catch(console.error);
```

`transcribe(audio, lang)` returns a promise for `{ text }`.

### Languages

Hindi, Hinglish and English models are preinstalled. All 73 TinyASR languages are supported — other languages auto-download their model pack on first use. Examples: `hi` Hindi, `hinglish` Hindi in Roman script, `en` English, `es` Spanish, `fr` French, `de` German, `ar` Arabic, `ja` Japanese, `ko` Korean, `zh` Chinese, `ta` Tamil, `te` Telugu, `bn` Bengali, `pa` Punjabi, `gu` Gujarati, `ru` Russian, `uk` Ukrainian, `ur` Urdu.

See [docs/languages.md](docs/languages.md) for the full table of language codes and model packs.

### API

```js
const { transcribe, transcribeStream, createLiveTranscriber, ensureModel, ensureVenv, toHinglish } = require('tinyasr-voice-js');
```

- `transcribe(audio, lang = 'hi')` — transcribe an audio file, resolves to `{ text }`. `lang` may also be an options object: `transcribe(audio, { lang: 'en' })`.
- `ensureModel(lang)` — use the preinstalled bundled model pack for Hindi/English, or download the model pack for a language if needed; resolves to the local `.tzf` model path.
- `toHinglish(text)` — transliterate Devanagari Hindi text to Roman Hinglish, e.g. `toHinglish('मेरा नाम पवन है')` returns `'mera naam pavan hai'`. Using `transcribe(audio, 'hinglish')` runs the Hindi (`hi`) model and converts its Devanagari output with this function.
- `createLiveTranscriber(lang, { intervalMs })` / `transcribeStream(pcmStream, lang)` — real-time transcription of raw PCM16LE chunks (16 kHz mono), emitting/yielding partial transcripts and a final result. See [docs/api.md](docs/api.md#real-time--streaming).
- `ensureVenv()` — create the Python venv and install `tinyasr` if needed; returns the venv python path.

TypeScript declarations are included (`index.d.ts`).

## CLI

```bash
npx tinyasr voice.ogg --lang hi
npx tinyasr voice.ogg --lang en --json
```

## How it works

1. `ensureModel(lang)` maps the language to a pack (`hi`/`hinglish` -> `hi-mr-ur`, `en` -> `en-ru-uk`). The Hindi and English packs are preinstalled in the package's `models/` folder and are used first with no download; any other pack is downloaded as `models/<pack>.tzf.gz` from `huggingface.co/TelegramMessenger/TinyASR` into `~/.cache/tinyasr-voice-js/models/` (once per pack).
2. `ensureVenv()` creates `~/.cache/tinyasr-voice-js/venv` and pip-installs `tinyasr` (once).
3. `transcribe()` runs the bundled `helper.py` with that venv; the helper loads the TinyASR model, transcribes the audio and prints JSON, which Node returns as `{ text }`.

## Documentation

Full guides: [Getting started](docs/getting-started.md), [API reference](docs/api.md), [Languages](docs/languages.md), [Examples](docs/examples.md), [FAQ](docs/faq.md). AI agents: see [AGENT.md](AGENT.md) and [llms.txt](llms.txt).

## License

GPL-3.0-or-later. TinyASR itself is by Telegram Messenger; see the [TinyASR repository](https://github.com/TelegramMessenger/TinyASR) for model terms.

Author: Pawan Kumar (Its2Pawan) — Vibe Coder
