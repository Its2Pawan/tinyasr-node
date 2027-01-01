#!/usr/bin/env node
'use strict';

const { transcribe } = require('../index.js');

function usage() {
  console.log('Usage: tinyasr <audio-file> [--lang hi|en] [--json]');
  console.log('');
  console.log('Transcribe a voice/audio file with Telegram TinyASR.');
  console.log('The model pack is downloaded automatically on first use.');
}

async function main(argv) {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('-h') || args.includes('--help')) {
    usage();
    return args.length === 0 ? 1 : 0;
  }
  let lang = 'hi';
  let json = false;
  let audio = null;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--lang' || arg === '-l') lang = args[++i];
    else if (arg.startsWith('--lang=')) lang = arg.slice('--lang='.length);
    else if (arg === '--json') json = true;
    else if (!audio) audio = arg;
    else throw new Error('unexpected argument: ' + arg);
  }
  if (!audio) {
    usage();
    return 1;
  }
  const result = await transcribe(audio, lang);
  console.log(json ? JSON.stringify(result) : result.text);
  return 0;
}

main(process.argv)
  .then((code) => { process.exitCode = code; })
  .catch((err) => {
    console.error(err && err.message ? err.message : err);
    process.exitCode = 1;
  });
