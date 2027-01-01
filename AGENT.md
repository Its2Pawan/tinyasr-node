# AGENT.md — guide for AI agents working in this repo

`tinyasr-voice-js` is a Node.js CommonJS wrapper around Telegram TinyASR speech-to-text, published on npm from this repository (`Its2Pawan/tinyasr-node`). Hindi/Hinglish and English model packs are preinstalled in `models/`.

## Repository map

| Path | Purpose |
| ---- | ------- |
| `index.js` | Main entry. Exports `transcribe`, `transcribeStream`, `createLiveTranscriber`, `LiveTranscriber`, `ensureModel`, `ensureVenv`, `toHinglish`, `PACKS`, `LANGUAGES`, `cacheDir`. Real-time: `createLiveTranscriber`/`transcribeStream` accept raw PCM16LE chunks (16 kHz mono default), buffer them, transcribe partials every `intervalMs` (default 2000) via a temp WAV + `transcribe`, and emit/yield `{text, partial}` with a final result on end. `PACKS` maps all 73 TinyASR language codes plus `hinglish` to their packs (38 packs on HuggingFace); only `hi-mr-ur` and `en-ru-uk` are bundled, other packs auto-download on first use. Full table: `docs/languages.md`. |
| `index.d.ts` | TypeScript declarations. Keep in sync with `index.js` exports. |
| `helper.py` | Python helper run by `transcribe`: loads the tinyasr `Model`, prints JSON `{"text": ...}`. |
| `bin/tinyasr.js` | CLI (`tinyasr <audio> [--lang hi\|hinglish\|en] [--json]`). |
| `models/hi-mr-ur.tzf.gz` | Preinstalled Hindi/Marathi/Urdu pack (~31 MB). |
| `models/en-ru-uk.tzf.gz` | Preinstalled English/Russian/Ukrainian pack (~32 MB). |
| `package.json` | npm manifest. `files` must include `models` or the packs will not ship. |
| `docs/` | Human documentation: getting started, API, languages, examples, FAQ. |
| `llms.txt` | Machine-readable summary for LLMs. |
| `.github/workflows/publish.yml` | npm publish workflow (manual dispatch + release published). |
| `.github/FUNDING.yml` | Sponsor button config. |

## How it works

1. `ensureModel(lang)` maps a language code to a pack via `PACKS` (`hi`/`hinglish`/`mr`/`ur` -> `hi-mr-ur`, `en`/`ru`/`uk` -> `en-ru-uk`; a pack name may also be passed directly). It uses the bundled `models/<pack>.tzf.gz` first if it exists (no download), otherwise downloads `https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/<pack>.tzf.gz`. Either way the pack is decompressed to `~/.cache/tinyasr-voice-js/models/<pack>.tzf` (`$XDG_CACHE_HOME` respected).
2. `ensureVenv()` creates `~/.cache/tinyasr-voice-js/venv` and pip-installs `tinyasr` once (marker file `.tinyasr-installed`). `PYTHON` env var overrides the system Python.
3. `transcribe(audio, lang)` spawns the venv Python with `helper.py <model.tzf> <audio>` and parses the last stdout line as JSON. For `lang: 'hinglish'` it runs the Hindi model and converts the result with `toHinglish` (Devanagari -> Roman transliteration, implemented in `index.js`).

## Model provenance

Bundled packs were downloaded from `https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/`:

- `hi-mr-ur.tzf.gz` — 31,845,582 bytes — sha256 `e3e961db0dfb0fc7508b70015280a1e7aae97d5a458840ca08b7d475e59a94ed`
- `en-ru-uk.tzf.gz` — 33,400,935 bytes — sha256 `5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53`

Do not replace or recompress them without updating these hashes. Each file must stay under GitHub's 100 MB limit.

## Rules for changes

- Keep `index.js`, `index.d.ts`, `README.md` and `docs/` in sync when the API changes.
- Bump `version` in `package.json` for every npm release; npm will not accept republishing an existing version.
- Never commit secrets. Publishing uses the `NPM_TOKEN` GitHub Actions secret (granular token, all packages, read/write, bypass 2FA). Never print or commit its value.
- Do not commit `package-lock.json` unless intentionally adding it (the package has no runtime dependencies), and never commit `__pycache__/` or cache/venv folders.
- The npm tarball is controlled by the `files` field in `package.json`; verify with `npm pack --dry-run` before publishing (expect `models/*.tzf.gz` included, ~65 MB package).

## Verify before committing

```bash
node --check index.js && node --check bin/tinyasr.js
python3 -m py_compile helper.py
node -e "const m=require('./index.js'); console.log(m.PACKS, m.toHinglish('मेरा नाम पवन है'))"
rm -rf /tmp/tinytest && XDG_CACHE_HOME=/tmp/tinytest node -e "const m=require('./index.js'); (async()=>{ for (const l of ['hi','en','hinglish']) console.log(l, await m.ensureModel(l)); })()"
npm pack --dry-run
```

## Publish a release

1. Bump `version` in `package.json`, commit and push to `main`.
2. Run the **Publish to npm** workflow: GitHub repo -> Actions -> Publish to npm -> Run workflow (branch `main`), or publish a GitHub release.
3. Verify at `https://registry.npmjs.org/tinyasr-voice-js` that `dist-tags.latest` is the new version. Note npm may briefly show a `0.0.0-stage` placeholder while the package is being processed.

## License

GPL-3.0-or-later. Author: Pawan Kumar (Its2Pawan) — Vibe Coder.
