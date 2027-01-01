# Languages

tinyasr-voice-js supports every TinyASR model pack published at [huggingface.co/TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) — 38 packs covering 73 languages, plus Hinglish.

The Hindi (`hi-mr-ur`) and English (`en-ru-uk`) packs are **preinstalled** inside the package in `models/`, so Hindi, Hinglish, Marathi, Urdu, English, Russian and Ukrainian need no model download. Every other language **auto-downloads** its pack on first use from `https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/<pack>.tzf.gz` into `~/.cache/tinyasr-voice-js/models/` (once per pack).

```js
const { transcribe } = require('tinyasr-voice-js');

await transcribe('voice.ogg', 'hi');       // Hindi (preinstalled)
await transcribe('voice.ogg', 'hinglish'); // Hindi in Roman script (preinstalled)
await transcribe('voice.ogg', 'en');       // English (preinstalled)
await transcribe('voice.ogg', 'es');       // Spanish (auto-downloads en-es-it-pt pack)
await transcribe('voice.ogg', 'ja');       // Japanese (auto-downloads ja pack)
```

A pack name can also be passed directly, for example `transcribe('voice.ogg', 'fr-de')` or `ensureModel('ta-te-kn-ml')`.

## Hinglish

`hinglish` runs the Hindi model and converts its Devanagari output to Roman script:

```js
const { transcribe, toHinglish } = require('tinyasr-voice-js');

const { text } = await transcribe('voice.ogg', 'hinglish');
// e.g. "mera naam pavan hai"

toHinglish('आप कैसे हो'); // 'aap kaise ho'
```

## All supported languages

| Code | Language | Model pack | Preinstalled |
| ---- | -------- | ---------- | ------------ |
| `af` | Afrikaans | `nl-sv-no-da-is-af` | Auto-download |
| `am` | Amharic | `am` | Auto-download |
| `ar` | Arabic | `ar` | Auto-download |
| `as` | Assamese | `gu-bn-pa-si-or-as` | Auto-download |
| `az` | Azerbaijani | `tr-az` | Auto-download |
| `ba` | Bashkir | `tt-ba` | Auto-download |
| `be` | Belarusian | `be` | Auto-download |
| `bg` | Bulgarian | `bg-sr-hr-bs-sl-mk` | Auto-download |
| `bn` | Bengali | `bn` | Auto-download |
| `bs` | Bosnian | `bg-sr-hr-bs-sl-mk` | Auto-download |
| `cs` | Czech | `pl-cs-sk` | Auto-download |
| `da` | Danish | `nl-sv-no-da-is-af` | Auto-download |
| `de` | German | `fr-de` | Auto-download |
| `el` | Greek | `el` | Auto-download |
| `en` | English | `en-ru-uk` | Yes |
| `es` | Spanish | `en-es-it-pt` | Auto-download |
| `et` | Estonian | `hu-fi-et` | Auto-download |
| `fa` | Persian | `fa` | Auto-download |
| `fi` | Finnish | `hu-fi-et` | Auto-download |
| `fr` | French | `fr-de` | Auto-download |
| `gu` | Gujarati | `gu-bn-pa-si-or-as` | Auto-download |
| `he` | Hebrew | `he` | Auto-download |
| `hi` | Hindi | `hi-mr-ur` | Yes |
| `hinglish` | Hindi in Roman script | `hi-mr-ur` | Yes |
| `hr` | Croatian | `bg-sr-hr-bs-sl-mk` | Auto-download |
| `hu` | Hungarian | `hu-fi-et` | Auto-download |
| `hy` | Armenian | `ka-hy` | Auto-download |
| `id` | Indonesian | `id-ms` | Auto-download |
| `is` | Icelandic | `nl-sv-no-da-is-af` | Auto-download |
| `it` | Italian | `en-es-it-pt` | Auto-download |
| `ja` | Japanese | `ja` | Auto-download |
| `ka` | Georgian | `ka-hy` | Auto-download |
| `kk` | Kazakh | `kk-ky` | Auto-download |
| `km` | Khmer | `en-km` | Auto-download |
| `kn` | Kannada | `ta-te-kn-ml` | Auto-download |
| `ko` | Korean | `ko` | Auto-download |
| `ku` | Kurdish | `ku` | Auto-download |
| `ky` | Kyrgyz | `kk-ky` | Auto-download |
| `lo` | Lao | `th-lo` | Auto-download |
| `lt` | Lithuanian | `lt-lv` | Auto-download |
| `lv` | Latvian | `lt-lv` | Auto-download |
| `mk` | Macedonian | `bg-sr-hr-bs-sl-mk` | Auto-download |
| `ml` | Malayalam | `ta-te-kn-ml` | Auto-download |
| `mn` | Mongolian | `mn` | Auto-download |
| `mr` | Marathi | `hi-mr-ur` | Yes |
| `ms` | Malay | `id-ms` | Auto-download |
| `my` | Burmese | `my` | Auto-download |
| `nl` | Dutch | `nl-sv-no-da-is-af` | Auto-download |
| `no` | Norwegian | `nl-sv-no-da-is-af` | Auto-download |
| `or` | Odia | `gu-bn-pa-si-or-as` | Auto-download |
| `pa` | Punjabi | `gu-bn-pa-si-or-as` | Auto-download |
| `pl` | Polish | `pl-cs-sk` | Auto-download |
| `pt` | Portuguese | `en-es-it-pt` | Auto-download |
| `ro` | Romanian | `ro-sq` | Auto-download |
| `ru` | Russian | `en-ru-uk` | Yes |
| `si` | Sinhala | `gu-bn-pa-si-or-as` | Auto-download |
| `sk` | Slovak | `pl-cs-sk` | Auto-download |
| `sl` | Slovenian | `bg-sr-hr-bs-sl-mk` | Auto-download |
| `sq` | Albanian | `ro-sq` | Auto-download |
| `sr` | Serbian | `bg-sr-hr-bs-sl-mk` | Auto-download |
| `sv` | Swedish | `nl-sv-no-da-is-af` | Auto-download |
| `ta` | Tamil | `ta-te-kn-ml` | Auto-download |
| `te` | Telugu | `ta-te-kn-ml` | Auto-download |
| `tg` | Tajik | `tg` | Auto-download |
| `th` | Thai | `th-lo` | Auto-download |
| `tk` | Turkmen | `tk` | Auto-download |
| `tr` | Turkish | `tr-az` | Auto-download |
| `tt` | Tatar | `tt-ba` | Auto-download |
| `uk` | Ukrainian | `en-ru-uk` | Yes |
| `ur` | Urdu | `hi-mr-ur` | Yes |
| `uz` | Uzbek | `uz` | Auto-download |
| `vi` | Vietnamese | `vi` | Auto-download |
| `yue` | Cantonese | `yue` | Auto-download |
| `zh` | Chinese | `zh` | Auto-download |
