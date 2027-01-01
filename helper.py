#!/usr/bin/env python3
"""TinyASR helper for tinyasr-voice-js.

Usage:
    python helper.py <model.tzf> <audio-file>

Loads the TinyASR model, transcribes the audio file and prints a
single JSON line to stdout: {"text": "..."}
Errors go to stderr with a non-zero exit code.
"""

import json
import sys


def load_model(model_path):
    try:
        from tinyasr import Model
    except ImportError:
        import tinyasr

        Model = tinyasr.Model  # noqa: N806
    return Model(model_path)


def extract_text(result):
    if result is None:
        return ""
    if isinstance(result, str):
        return result
    if isinstance(result, dict):
        return str(result.get("text", ""))
    text = getattr(result, "text", None)
    if text is not None:
        return str(text)
    return str(result)


def transcribe(model, audio_path):
    # tinyasr builds have exposed the entry point under a few names;
    # try the common ones in order.
    for name in ("transcribe", "recognize", "recognise", "predict"):
        method = getattr(model, name, None)
        if callable(method):
            return extract_text(method(audio_path))
    if callable(model):
        return extract_text(model(audio_path))
    raise RuntimeError("tinyasr Model has no transcribe/recognize method")


def main(argv):
    if len(argv) != 3:
        print("usage: helper.py <model.tzf> <audio-file>", file=sys.stderr)
        return 2
    model_path, audio_path = argv[1], argv[2]
    try:
        model = load_model(model_path)
        text = transcribe(model, audio_path)
    except Exception as exc:  # noqa: BLE001 - report any failure to Node
        print("tinyasr helper error: %s" % exc, file=sys.stderr)
        return 1
    print(json.dumps({"text": text}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
