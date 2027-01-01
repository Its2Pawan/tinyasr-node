# tinyasr-voice-js

Telegram [TinyASR](https://github.com/TelegramMessenger/TinyASR) voice-to-text for Node.js — auto downloads the model, Hindi, English and 75 languages.

No manual model or Python setup: on first use the package downloads the TinyASR model pack from [huggingface.co/TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) into `~/.cache/tinyasr-voice-js/models/`, creates a Python virtual environment in `~/.cache/tinyasr-voice-js/venv`, pip-installs `tinyasr`, and uses it to transcribe your audio.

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
}

main().catch(console.error);
```

`transcribe(audio, lang)` returns a promise for `{ text }`.

### Languages

| Code | Model pack | Languages in pack |
| ---- | ---------- | ----------------- |
| `hi` | `hi-mr-ur` | Hindi, Marathi, Urdu |
| `en` | `en-ru-uk` | English, Russian, Ukrainian |

`mr`, `ur`, `ru` and `uk` are accepted too, as is a TinyASR pack name directly (for example `ensureModel('hi-mr-ur')`). TinyASR packs cover 75 languages in total.

### API

```js
const { transcribe, ensureModel, ensureVenv } = require('tinyasr-voice-js');
```

- `transcribe(audio, lang = 'hi')` — transcribe an audio file, resolves to `{ text }`. `lang` may also be an options object: `transcribe(audio, { lang: 'en' })`.
- `ensureModel(lang)` — download the model pack for a language if needed; resolves to the local `.tzf` model path.
- `ensureVenv()` — create the Python venv and install `tinyasr` if needed; returns the venv python path.

TypeScript declarations are included (`index.d.ts`).

## CLI

```bash
npx tinyasr voice.ogg --lang hi
npx tinyasr voice.ogg --lang en --json
```

## How it works

1. `ensureModel(lang)` maps the language to a pack (`hi` -> `hi-mr-ur`, `en` -> `en-ru-uk`) and downloads `models/<pack>.tzf.gz` from `huggingface.co/TelegramMessenger/TinyASR` into `~/.cache/tinyasr-voice-js/models/` (once per pack).
2. `ensureVenv()` creates `~/.cache/tinyasr-voice-js/venv` and pip-installs `tinyasr` (once).
3. `transcribe()` runs the bundled `helper.py` with that venv; the helper loads the TinyASR model, transcribes the audio and prints JSON, which Node returns as `{ text }`.

## License

GPL-3.0-or-later. TinyASR itself is by Telegram Messenger; see the [TinyASR repository](https://github.com/TelegramMessenger/TinyASR) for model terms.

Author: Pawan Kumar (Its2Pawan) — Vibe Coder
