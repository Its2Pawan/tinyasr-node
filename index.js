'use strict';

/**
 * tinyasr-voice-js
 * Telegram TinyASR voice-to-text for Node.js.
 *
 * The Hindi (hi-mr-ur) and English (en-ru-uk) model packs are
 * preinstalled in the bundled models/ folder, so they need no
 * download. On first use for a language this package:
 *   1. uses the bundled models/<pack>.tzf.gz if present, otherwise
 *      downloads the TinyASR model pack from
 *      huggingface.co/TelegramMessenger/TinyASR (models/<pack>.tzf.gz)
 *      into ~/.cache/tinyasr-voice-js/models/
 *   2. creates a Python virtual environment in
 *      ~/.cache/tinyasr-voice-js/venv and pip-installs `tinyasr`
 *   3. runs helper.py with that venv to transcribe your audio.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const zlib = require('zlib');
const { spawn, spawnSync } = require('child_process');
const { EventEmitter } = require('events');

const MODEL_BASE_URL =
  'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models';

// Language code -> TinyASR model pack (all packs published at
// huggingface.co/TelegramMessenger/TinyASR). hi-mr-ur and en-ru-uk
// are preinstalled in models/; other packs auto-download on first use.
const PACKS = {
  af: 'nl-sv-no-da-is-af', am: 'am', ar: 'ar', as: 'gu-bn-pa-si-or-as',
  az: 'tr-az', ba: 'tt-ba', be: 'be', bg: 'bg-sr-hr-bs-sl-mk',
  bn: 'bn', bs: 'bg-sr-hr-bs-sl-mk', cs: 'pl-cs-sk', da: 'nl-sv-no-da-is-af',
  de: 'fr-de', el: 'el', en: 'en-ru-uk', es: 'en-es-it-pt',
  et: 'hu-fi-et', fa: 'fa', fi: 'hu-fi-et', fr: 'fr-de',
  gu: 'gu-bn-pa-si-or-as', he: 'he', hi: 'hi-mr-ur', hinglish: 'hi-mr-ur',
  hr: 'bg-sr-hr-bs-sl-mk', hu: 'hu-fi-et', hy: 'ka-hy', id: 'id-ms',
  is: 'nl-sv-no-da-is-af', it: 'en-es-it-pt', ja: 'ja', ka: 'ka-hy',
  kk: 'kk-ky', km: 'en-km', kn: 'ta-te-kn-ml', ko: 'ko',
  ku: 'ku', ky: 'kk-ky', lo: 'th-lo', lt: 'lt-lv',
  lv: 'lt-lv', mk: 'bg-sr-hr-bs-sl-mk', ml: 'ta-te-kn-ml', mn: 'mn',
  mr: 'hi-mr-ur', ms: 'id-ms', my: 'my', nl: 'nl-sv-no-da-is-af',
  no: 'nl-sv-no-da-is-af', or: 'gu-bn-pa-si-or-as', pa: 'gu-bn-pa-si-or-as', pl: 'pl-cs-sk',
  pt: 'en-es-it-pt', ro: 'ro-sq', ru: 'en-ru-uk', si: 'gu-bn-pa-si-or-as',
  sk: 'pl-cs-sk', sl: 'bg-sr-hr-bs-sl-mk', sq: 'ro-sq', sr: 'bg-sr-hr-bs-sl-mk',
  sv: 'nl-sv-no-da-is-af', ta: 'ta-te-kn-ml', te: 'ta-te-kn-ml', tg: 'tg',
  th: 'th-lo', tk: 'tk', tr: 'tr-az', tt: 'tt-ba',
  uk: 'en-ru-uk', ur: 'hi-mr-ur', uz: 'uz', vi: 'vi',
  yue: 'yue', zh: 'zh',
};

// Language code -> English language name.
const LANGUAGES = {
  af: 'Afrikaans', am: 'Amharic', ar: 'Arabic', as: 'Assamese',
  az: 'Azerbaijani', ba: 'Bashkir', be: 'Belarusian', bg: 'Bulgarian',
  bn: 'Bengali', bs: 'Bosnian', cs: 'Czech', da: 'Danish',
  de: 'German', el: 'Greek', en: 'English', es: 'Spanish',
  et: 'Estonian', fa: 'Persian', fi: 'Finnish', fr: 'French',
  gu: 'Gujarati', he: 'Hebrew', hi: 'Hindi', hr: 'Croatian',
  hu: 'Hungarian', hy: 'Armenian', id: 'Indonesian', is: 'Icelandic',
  it: 'Italian', ja: 'Japanese', ka: 'Georgian', kk: 'Kazakh',
  km: 'Khmer', kn: 'Kannada', ko: 'Korean', ku: 'Kurdish',
  ky: 'Kyrgyz', lo: 'Lao', lt: 'Lithuanian', lv: 'Latvian',
  mk: 'Macedonian', ml: 'Malayalam', mn: 'Mongolian', mr: 'Marathi',
  ms: 'Malay', my: 'Burmese', nl: 'Dutch', no: 'Norwegian',
  or: 'Odia', pa: 'Punjabi', pl: 'Polish', pt: 'Portuguese',
  ro: 'Romanian', ru: 'Russian', si: 'Sinhala', sk: 'Slovak',
  sl: 'Slovenian', sq: 'Albanian', sr: 'Serbian', sv: 'Swedish',
  ta: 'Tamil', te: 'Telugu', tg: 'Tajik', th: 'Thai',
  tk: 'Turkmen', tr: 'Turkish', tt: 'Tatar', uk: 'Ukrainian',
  ur: 'Urdu', uz: 'Uzbek', vi: 'Vietnamese', yue: 'Cantonese',
  zh: 'Chinese', hinglish: 'Hindi in Roman script',
};

function cacheDir() {
  const base =
    process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache');
  return path.join(base, 'tinyasr-voice-js');
}

function packFor(lang) {
  const key = String(lang || 'hi').toLowerCase();
  if (PACKS[key]) return PACKS[key];
  // Allow passing a pack name directly, e.g. ensureModel('hi-mr-ur').
  if (/^[a-z]{2}(-[a-z]{2})+$/.test(key)) return key;
  throw new Error(
    'tinyasr-voice-js: unknown language "' + lang + '". ' +
      'Known codes: ' + Object.keys(PACKS).join(', ') +
      ' (or pass a TinyASR pack name such as "hi-mr-ur").'
  );
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, (res) => {
      if (
        res.statusCode >= 300 &&
        res.statusCode < 400 &&
        res.headers.location
      ) {
        res.resume();
        download(res.headers.location, dest).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(
          new Error(
            'tinyasr-voice-js: model download failed with HTTP ' +
              res.statusCode + ' for ' + url
          )
        );
        return;
      }
      const tmp = dest + '.part';
      const out = fs.createWriteStream(tmp);
      // The published pack is gzipped (<pack>.tzf.gz); store the
      // decompressed .tzf model that tinyasr loads.
      const gunzip = zlib.createGunzip();
      res.pipe(gunzip).pipe(out);
      out.on('finish', () => {
        fs.renameSync(tmp, dest);
        resolve(dest);
      });
      out.on('error', reject);
      gunzip.on('error', reject);
      res.on('error', reject);
    });
    request.on('error', reject);
  });
}

/**
 * Make sure the model pack for `lang` is available locally.
 * Bundled models/<pack>.tzf.gz (preinstalled Hindi and English
 * packs) are used first with no download; other packs are
 * downloaded once into the cache.
 * Returns the path to the local .tzf model file.
 */
async function ensureModel(lang) {
  const pack = packFor(lang);
  const dir = path.join(cacheDir(), 'models');
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, pack + '.tzf');
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return dest;
  const bundled = path.join(__dirname, 'models', pack + '.tzf.gz');
  if (fs.existsSync(bundled) && fs.statSync(bundled).size > 0) {
    // Preinstalled model: decompress the bundled pack, no download.
    await new Promise((resolve, reject) => {
      const tmp = dest + '.part';
      const out = fs.createWriteStream(tmp);
      const gunzip = zlib.createGunzip();
      fs.createReadStream(bundled).pipe(gunzip).pipe(out);
      out.on('finish', () => { fs.renameSync(tmp, dest); resolve(); });
      out.on('error', reject);
      gunzip.on('error', reject);
    });
    return dest;
  }
  await download(MODEL_BASE_URL + '/' + pack + '.tzf.gz', dest);
  return dest;
}

function venvPython() {
  const venv = path.join(cacheDir(), 'venv');
  return process.platform === 'win32'
    ? path.join(venv, 'Scripts', 'python.exe')
    : path.join(venv, 'bin', 'python');
}

function runSync(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      'tinyasr-voice-js: command failed (' + result.status + '): ' +
        command + ' ' + args.join(' ')
    );
  }
}

/**
 * Make sure the Python venv with the `tinyasr` package exists.
 * Returns the path to the venv's python executable.
 */
function ensureVenv() {
  const python = venvPython();
  const marker = path.join(cacheDir(), '.tinyasr-installed');
  if (fs.existsSync(python) && fs.existsSync(marker)) return python;
  fs.mkdirSync(cacheDir(), { recursive: true });
  if (!fs.existsSync(python)) {
    const systemPython =
      process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
    runSync(systemPython, ['-m', 'venv', path.join(cacheDir(), 'venv')]);
  }
  runSync(python, ['-m', 'pip', 'install', '--upgrade', 'pip']);
  runSync(python, ['-m', 'pip', 'install', 'tinyasr']);
  fs.writeFileSync(marker, new Date().toISOString() + '\n');
  return python;
}


// --- Hinglish: Devanagari -> Roman transliteration -------------------

const DEVANAGARI_VOWELS = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo',
  'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ऍ': 'e',
};

const DEVANAGARI_CONSONANTS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh',
  'ष': 'sh', 'स': 's', 'ह': 'h',
  'क़': 'q', 'ख़': 'kh', 'ग़': 'gh', 'ज़': 'z', 'फ़': 'f',
  'ड़': 'd', 'ढ़': 'dh',
};

const DEVANAGARI_MATRAS = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e',
};

const DEVANAGARI_SIGNS = {
  'ं': 'n', 'ँ': 'n', 'ः': 'h', 'ॐ': 'om', '।': '.', '॥': '.',
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

// Common words whose everyday Hinglish spelling differs from a
// letter-by-letter transliteration.
const HINGLISH_WORDS = {
  'नहीं': 'nahin', 'हैं': 'hain', 'मैं': 'main', 'हूँ': 'hun',
  'हूं': 'hun', 'धन्यवाद': 'dhanyavad', 'अच्छा': 'achha',
  'कृपया': 'kripya', 'भाई': 'bhai', 'स्कूल': 'school', 'ज्ञान': 'gyan', 'ज्ञानी': 'gyani',
};

function isDevanagariLetter(ch) {
  return Boolean(
    DEVANAGARI_VOWELS[ch] || DEVANAGARI_CONSONANTS[ch] || DEVANAGARI_MATRAS[ch]
  );
}

function transliterateWord(word) {
  const wrapped = word.match(
    /^([^\u0900-\u097F]*)([\u0900-\u097F]+)([^\u0900-\u097F]*)$/
  );
  if (wrapped && HINGLISH_WORDS[wrapped[2]]) {
    return wrapped[1] + HINGLISH_WORDS[wrapped[2]] + wrapped[3];
  }
  const chars = [...word];
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const withNukta = ch + (chars[i + 1] || '');
    const consonant =
      DEVANAGARI_CONSONANTS[withNukta] || DEVANAGARI_CONSONANTS[ch];
    if (consonant) {
      if (DEVANAGARI_CONSONANTS[withNukta]) i++; // consume nukta
      const next = chars[i + 1];
      if (next && DEVANAGARI_MATRAS[next]) {
        let vowel = DEVANAGARI_MATRAS[next];
        const rest = chars.slice(i + 2);
        const wordFinal = !rest.some(isDevanagariLetter);
        // Everyday Hinglish shortens final long vowels: मेरा -> mera,
        // हिंदी -> hindi.
        if (wordFinal && vowel === 'aa') vowel = 'a';
        if (wordFinal && vowel === 'ee') vowel = 'i';
        out += consonant + vowel;
        i++; // consume matra
      } else if (next === '्') {
        out += consonant; // virama: no inherent vowel
        i++;
      } else {
        const rest = chars.slice(i + 1);
        const wordFinal = !rest.some(isDevanagariLetter);
        // Schwa deletion: drop the inherent 'a' at the end of a word
        // (नाम -> naam) and before a syllable with a matra
        // (करना -> karna), but keep it in the first syllable.
        let nextHasMatra = false;
        if (rest.length >= 2 && DEVANAGARI_CONSONANTS[rest[0]]) {
          const afterNext = rest[1] === '़' ? rest[2] : rest[1];
          nextHasMatra = Boolean(afterNext && DEVANAGARI_MATRAS[afterNext]);
        }
        const dropSchwa = wordFinal || (out !== '' && nextHasMatra);
        out += consonant + (dropSchwa ? '' : 'a');
      }
    } else if (DEVANAGARI_VOWELS[ch]) {
      out += DEVANAGARI_VOWELS[ch];
    } else if (DEVANAGARI_MATRAS[ch]) {
      out += DEVANAGARI_MATRAS[ch];
    } else if (DEVANAGARI_SIGNS[ch]) {
      out += DEVANAGARI_SIGNS[ch];
    } else if (ch !== '्' && ch !== '़') {
      out += ch; // Latin text, digits and punctuation pass through
    }
  }
  return out;
}

/**
 * Transliterate Devanagari Hindi text to Roman Hinglish.
 * Example: toHinglish('मेरा नाम पवन है') === 'mera naam pavan hai'
 */
function toHinglish(text) {
  if (!text) return '';
  return String(text)
    .split(/(\s+)/)
    .map((part) => (/^\s+$/.test(part) ? part : transliterateWord(part)))
    .join('');
}

/**
 * Transcribe an audio file.
 *
 * @param {string} audio Path to the audio file (e.g. .ogg/.wav voice note).
 * @param {string|{lang?: string, language?: string}} [lang]
 *        Language code such as 'hi' (default), 'en' or 'hinglish'
 *        (Hindi speech returned in Roman script), or an options object.
 * @returns {Promise<{text: string}>}
 */
async function transcribe(audio, lang) {
  if (!audio) throw new Error('tinyasr-voice-js: audio file path is required');
  const audioPath = path.resolve(String(audio));
  if (!fs.existsSync(audioPath)) {
    throw new Error('tinyasr-voice-js: audio file not found: ' + audioPath);
  }
  let language = 'hi';
  if (typeof lang === 'string') language = lang;
  else if (lang && typeof lang === 'object') {
    language = lang.lang || lang.language || language;
  }

  const hinglish = String(language).toLowerCase() === 'hinglish';
  const modelPath = await ensureModel(hinglish ? 'hi' : language);
  const python = ensureVenv();
  const helper = path.join(__dirname, 'helper.py');

  return new Promise((resolve, reject) => {
    const child = spawn(python, [helper, modelPath, audioPath], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(
          new Error(
            'tinyasr-voice-js: helper.py exited with code ' + code +
              (stderr.trim() ? ': ' + stderr.trim() : '')
          )
        );
        return;
      }
      try {
        const lines = stdout.trim().split(/\r?\n/).filter(Boolean);
        const parsed = JSON.parse(lines[lines.length - 1]);
        const rawText = String(parsed.text || '');
        resolve({ text: hinglish ? toHinglish(rawText) : rawText });
      } catch (err) {
        reject(
          new Error(
            'tinyasr-voice-js: could not parse helper.py output: ' +
              stdout.trim()
          )
        );
      }
    });
  });
}


// --- Real-time / streaming transcription ------------------------------
// Chunks are raw PCM16LE audio (16 kHz mono by default, e.g. decoded
// Discord/Opus or microphone frames). Buffered audio is transcribed
// periodically for partial results and once more at the end.

function wavBuffer(pcm, sampleRate, channels) {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * 2;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(channels * 2, 32);
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function transcribePcm(pcm, lang, options) {
  const sampleRate = options.sampleRate || 16000;
  const channels = options.channels || 1;
  const tmp = path.join(
    os.tmpdir(),
    'tinyasr-live-' + process.pid + '-' + Date.now() + '-' +
      Math.random().toString(36).slice(2) + '.wav'
  );
  fs.writeFileSync(tmp, wavBuffer(pcm, sampleRate, channels));
  try {
    return await transcribe(tmp, lang);
  } finally {
    try { fs.unlinkSync(tmp); } catch (_) {}
  }
}

/**
 * Live transcriber for real-time audio.
 *
 * const live = createLiveTranscriber('hinglish');
 * live.on('transcript', ({ text, partial }) => console.log(text, partial));
 * live.write(pcmChunk); // Buffer of PCM16LE 16 kHz mono audio
 * const { text } = await live.end();
 */
class LiveTranscriber extends EventEmitter {
  constructor(lang, options) {
    super();
    this.lang = lang || 'hi';
    this.options = options || {};
    this.intervalMs = this.options.intervalMs || 2000;
    this.chunks = [];
    this.bytes = 0;
    this.lastBytes = 0;
    this.running = false;
    this.ended = false;
    this.timer = setInterval(() => this._partial(), this.intervalMs);
    if (this.timer.unref) this.timer.unref();
  }

  write(chunk) {
    if (this.ended) throw new Error('tinyasr-voice-js: write after end');
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    this.chunks.push(buf);
    this.bytes += buf.length;
    return this;
  }

  async _partial() {
    if (this.running || this.ended || this.bytes === this.lastBytes) return;
    this.running = true;
    const snapshot = Buffer.concat(this.chunks);
    this.lastBytes = this.bytes;
    try {
      const { text } = await transcribePcm(snapshot, this.lang, this.options);
      if (!this.ended) this.emit('transcript', { text, partial: true });
    } catch (err) {
      this.emit('error', err);
    } finally {
      this.running = false;
    }
  }

  async end() {
    this.ended = true;
    clearInterval(this.timer);
    while (this.running) await new Promise((r) => setTimeout(r, 50));
    const { text } = await transcribePcm(
      Buffer.concat(this.chunks), this.lang, this.options
    );
    const result = { text, partial: false };
    this.emit('transcript', result);
    this.emit('end', result);
    return result;
  }
}

function createLiveTranscriber(lang, options) {
  if (lang && typeof lang === 'object') {
    options = lang;
    lang = options.lang || options.language || 'hi';
  }
  return new LiveTranscriber(lang, options);
}

/**
 * Transcribe a live PCM16LE stream (Readable or async iterable of
 * Buffers), yielding partial results and a final result:
 *
 * for await (const { text, partial } of transcribeStream(stream, 'en')) {
 *   console.log(partial ? 'partial:' : 'final:', text);
 * }
 */
async function* transcribeStream(stream, lang, options) {
  if (lang && typeof lang === 'object') {
    options = lang;
    lang = options.lang || options.language || 'hi';
  }
  options = options || {};
  const intervalMs = options.intervalMs || 2000;
  const chunks = [];
  let bytes = 0;
  let lastBytes = 0;
  let lastRun = Date.now();
  for await (const chunk of stream) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    chunks.push(buf);
    bytes += buf.length;
    if (Date.now() - lastRun >= intervalMs && bytes !== lastBytes) {
      lastRun = Date.now();
      lastBytes = bytes;
      try {
        const { text } = await transcribePcm(
          Buffer.concat(chunks), lang || 'hi', options
        );
        yield { text, partial: true };
      } catch (err) {
        if (options.onError) options.onError(err);
      }
    }
  }
  const { text } = await transcribePcm(
    Buffer.concat(chunks), lang || 'hi', options
  );
  yield { text, partial: false };
}

module.exports = {
  ensureModel,
  ensureVenv,
  transcribe,
  transcribeStream,
  createLiveTranscriber,
  LiveTranscriber,
  toHinglish,
  PACKS,
  LANGUAGES,
  cacheDir,
};
