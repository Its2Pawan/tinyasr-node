# Getting started

## Install

```bash
npm install tinyasr-voice-js
```

## Requirements

- Node.js >= 16
- Python 3 with `venv`, available as `python3` (override with the `PYTHON` environment variable)

The Hindi (`hi-mr-ur`) and English (`en-ru-uk`) TinyASR model packs are preinstalled inside the package in `models/`, so those languages need no model download. On first use the package creates a Python virtual environment in `~/.cache/tinyasr-voice-js/venv` and pip-installs `tinyasr` into it (once).

## First transcription

```js
const { transcribe } = require('tinyasr-voice-js');

async function main() {
  const hindi = await transcribe('voice.ogg', 'hi');
  console.log(hindi.text);

  const hinglish = await transcribe('voice.ogg', 'hinglish');
  console.log(hinglish.text); // e.g. "mera naam pavan hai"

  const english = await transcribe('voice.ogg', 'en');
  console.log(english.text);
}

main().catch(console.error);
```

## CLI

```bash
npx tinyasr voice.ogg --lang hi
npx tinyasr voice.ogg --lang hinglish
npx tinyasr voice.ogg --lang en --json
```

Next: [API reference](api.md), [Languages](languages.md), [Examples](examples.md).
