# Examples

## Hindi, Hinglish and English

```js
const { transcribe } = require('tinyasr-voice-js');

async function main() {
  console.log((await transcribe('voice.ogg', 'hi')).text);
  console.log((await transcribe('voice.ogg', 'hinglish')).text);
  console.log((await transcribe('voice.ogg', 'en')).text);
}

main().catch(console.error);
```

## Options object

```js
const { text } = await transcribe('voice.ogg', { lang: 'en' });
```

## Warm up the model and venv

Do the one-time setup at startup so the first transcription is fast:

```js
const { ensureModel, ensureVenv, transcribe } = require('tinyasr-voice-js');

await ensureModel('hi'); // bundled pack, no download
ensureVenv(); // creates venv + pip-installs tinyasr once
const { text } = await transcribe('voice.ogg', 'hinglish');
```

## CLI

```bash
npx tinyasr voice.ogg --lang hi
npx tinyasr voice.ogg --lang hinglish
npx tinyasr voice.ogg --lang en --json
```

## Bot-style voice handler

Download the voice file with your bot framework, then transcribe the local file:

```js
const { transcribe } = require('tinyasr-voice-js');

async function onVoiceMessage(localFilePath) {
  const { text } = await transcribe(localFilePath, 'hinglish');
  return text; // reply with the Hinglish transcript
}
```

## Transliterate existing Hindi text

```js
const { toHinglish } = require('tinyasr-voice-js');

toHinglish('नमस्ते दोस्तों, आप कैसे हैं?');
// 'namaste doston, aap kaise hain?'
```
