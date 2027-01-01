'use strict';

/**
 * tinyasr-voice-js
 * Telegram TinyASR voice-to-text for Node.js.
 *
 * On first use for a language this package:
 *   1. downloads the TinyASR model pack from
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

const MODEL_BASE_URL =
  'https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models';

// Language code -> TinyASR model pack.
// A pack covers several related languages (75 languages in total
// across all packs published by TelegramMessenger/TinyASR).
const PACKS = {
  hi: 'hi-mr-ur',
  mr: 'hi-mr-ur',
  ur: 'hi-mr-ur',
  en: 'en-ru-uk',
  ru: 'en-ru-uk',
  uk: 'en-ru-uk',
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
 * Make sure the model pack for `lang` is downloaded.
 * Returns the path to the local .tzf model file.
 */
async function ensureModel(lang) {
  const pack = packFor(lang);
  const dir = path.join(cacheDir(), 'models');
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, pack + '.tzf');
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return dest;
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

/**
 * Transcribe an audio file.
 *
 * @param {string} audio Path to the audio file (e.g. .ogg/.wav voice note).
 * @param {string|{lang?: string, language?: string}} [lang]
 *        Language code such as 'hi' (default) or 'en', or an options object.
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

  const modelPath = await ensureModel(language);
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
        resolve({ text: String(parsed.text || '') });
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

module.exports = { ensureModel, ensureVenv, transcribe, PACKS, cacheDir };
