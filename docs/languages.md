# Languages

| Code | Model pack | Languages in pack | Preinstalled |
| ---- | ---------- | ----------------- | ------------ |
| `hi` | `hi-mr-ur` | Hindi, Marathi, Urdu | Yes |
| `hinglish` | `hi-mr-ur` | Hindi, transliterated to Roman (Hinglish) | Yes |
| `mr` | `hi-mr-ur` | Marathi | Yes |
| `ur` | `hi-mr-ur` | Urdu | Yes |
| `en` | `en-ru-uk` | English, Russian, Ukrainian | Yes |
| `ru` | `en-ru-uk` | Russian | Yes |
| `uk` | `en-ru-uk` | Ukrainian | Yes |

The Hindi and English packs are bundled in the package's `models/` folder (`models/hi-mr-ur.tzf.gz`, `models/en-ru-uk.tzf.gz`), so every code above works with no model download.

## Hinglish

`hinglish` runs the Hindi model and converts its Devanagari output to Roman script:

```js
const { transcribe, toHinglish } = require('tinyasr-voice-js');

const { text } = await transcribe('voice.ogg', 'hinglish');
// e.g. "mera naam pavan hai"

toHinglish('आप कैसे हो'); // 'aap kaise ho'
```

## Other TinyASR packs

TinyASR packs cover 75 languages in total. A pack name can be passed directly, for example `transcribe('voice.ogg', 'hi-mr-ur')` or `ensureModel('hi-mr-ur')`. Packs that are not bundled are downloaded once from [huggingface.co/TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) (`models/<pack>.tzf.gz`) into `~/.cache/tinyasr-voice-js/models/`.
