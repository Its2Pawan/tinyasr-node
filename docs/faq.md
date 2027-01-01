# FAQ

## Does it download a model on first use?

Not for Hindi, Hinglish or English. The `hi-mr-ur` and `en-ru-uk` TinyASR packs are preinstalled inside the package in `models/`. Other packs are downloaded once from huggingface.co/TelegramMessenger/TinyASR into `~/.cache/tinyasr-voice-js/models/`.

## Why is the package large?

The two preinstalled model packs are about 31 MB (Hindi) and 32 MB (English) compressed, so the published package is about 65 MB. In return, Hindi/Hinglish/English transcription needs no model download.

## Why does it need Python?

TinyASR runs through the Python `tinyasr` package. On first use this package creates a virtual environment in `~/.cache/tinyasr-voice-js/venv` and pip-installs `tinyasr` there, then runs the bundled `helper.py` for each transcription. Python 3 with `venv` must be available as `python3`, or set the `PYTHON` environment variable.

## Where are models and the venv cached?

Under `~/.cache/tinyasr-voice-js/` by default, or `$XDG_CACHE_HOME/tinyasr-voice-js/` when `XDG_CACHE_HOME` is set. Bundled packs are decompressed into the cache `models/` folder on first use.

## Can it work offline?

Yes for Hindi/Hinglish/English once the Python venv has been created (that one-time `pip install tinyasr` needs network). The models themselves are already in the package.

## What audio formats work?

Voice-note style files such as `.ogg` and `.wav` are the intended input. If a file fails to transcribe, convert it to `.wav` or `.ogg` first and retry.

## How do I get Hinglish (Roman Hindi)?

Use `transcribe(audio, 'hinglish')`, or convert existing Devanagari text with `toHinglish(text)`. See [Languages](languages.md).

## Which languages are supported?

Hindi, Hinglish, Marathi and Urdu via the bundled `hi-mr-ur` pack, and English, Russian and Ukrainian via the bundled `en-ru-uk` pack. Other TinyASR packs (75 languages in total) can be requested by pack name and are downloaded once. See [Languages](languages.md).

## What is the license?

GPL-3.0-or-later. TinyASR itself is by Telegram Messenger; see the [TinyASR repository](https://github.com/TelegramMessenger/TinyASR) for model terms.
