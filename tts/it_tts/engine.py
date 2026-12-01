"""
Kokoro-82M (timestamped ONNX export) narration engine.

The timestamped export returns a duration for every phoneme token, which
gives exact word boundaries for subtitles instead of estimates.
"""
from __future__ import annotations

import hashlib
import json
import re
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import onnxruntime as ort

SAMPLE_RATE = 24000
PUNCT = set(";:,.!?—…\"()“” ")


@dataclass
class WordTime:
    start: float
    end: float


class KokoroEngine:
    def __init__(self, model_dir: str | Path):
        self.dir = Path(model_dir)
        model = self.dir / "model.onnx"
        if not model.exists():
            raise FileNotFoundError(f"Kokoro model not found at {model}. Run `npm run setup` to download it.")
        opts = ort.SessionOptions()
        opts.inter_op_num_threads = 1
        self.session = ort.InferenceSession(str(model), sess_options=opts, providers=["CPUExecutionProvider"])
        outs = [o.name for o in self.session.get_outputs()]
        self.timed = "durations" in outs
        vocab = json.loads((self.dir / "tokenizer.json").read_text(encoding="utf-8"))["model"]["vocab"]
        self.vocab: dict[str, int] = vocab
        from kokoro_onnx.tokenizer import Tokenizer  # espeak-ng phonemiser bundled via espeakng-loader

        self.tokenizer = Tokenizer(vocab=vocab)
        self._voices: dict[str, np.ndarray] = {}
        self.model_id = hashlib.sha1(f"{model.stat().st_size}".encode()).hexdigest()[:8]

    # ------------------------------------------------------------ voices
    def available_voices(self) -> list[str]:
        return sorted(p.stem for p in (self.dir / "voices").glob("*.bin"))

    def _load_voice(self, name: str) -> np.ndarray:
        if name not in self._voices:
            path = self.dir / "voices" / f"{name}.bin"
            if not path.exists():
                raise FileNotFoundError(f"Voice '{name}' not found in {path.parent}. Available: {', '.join(self.available_voices())}")
            self._voices[name] = np.fromfile(path, dtype=np.float32).reshape(-1, 1, 256)
        return self._voices[name]

    def voice(self, spec: str) -> np.ndarray:
        """'bm_george' or a blend 'bm_george:0.7,bm_lewis:0.3'."""
        parts = [p.strip() for p in spec.split(",") if p.strip()]
        if len(parts) == 1 and ":" not in parts[0]:
            return self._load_voice(parts[0])
        acc = None
        total = 0.0
        for p in parts:
            name, _, w = p.partition(":")
            weight = float(w or 1)
            v = self._load_voice(name) * weight
            acc = v if acc is None else acc + v
            total += weight
        return (acc / total).astype(np.float32)

    # ------------------------------------------------------------ phonemes
    def phonemize(self, text: str, lang: str) -> str:
        ph = self.tokenizer.phonemize(text, lang)
        return re.sub(r"\s+", " ", ph).strip()

    def clean(self, phonemes: str) -> str:
        return "".join(ch for ch in phonemes if ch in self.vocab)

    # ------------------------------------------------------------ synthesis
    def synth(self, phonemes: str, voice: np.ndarray, speed: float) -> tuple[np.ndarray, np.ndarray]:
        """Return (waveform, token boundaries in samples). Boundaries has len(tokens)+3 entries incl. pads."""
        ids = [self.vocab[ch] for ch in phonemes]
        if len(ids) > 510:
            raise ValueError("Sentence too long for one pass (over 510 phonemes); split it with a full stop.")
        style = voice[min(len(ids), len(voice)) - 1]
        feeds = {
            "input_ids": np.array([[0, *ids, 0]], dtype=np.int64),
            "style": np.asarray(style, dtype=np.float32).reshape(1, 256),
            "speed": np.array([speed], dtype=np.float32),
        }
        outs = self.session.run(None, feeds)
        wav = np.asarray(outs[0], dtype=np.float32).ravel()
        if self.timed:
            frames = np.maximum(1.0, np.round(np.asarray(outs[1], dtype=np.float64).ravel()))
            spf = len(wav) / frames.sum()
            bounds = np.concatenate([[0.0], np.cumsum(frames)]) * spf
        else:
            # Untimed export: spread evenly (estimated timings).
            bounds = np.linspace(0, len(wav), len(ids) + 3)
        return wav, bounds
