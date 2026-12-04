"""
Engine-independent narration text processing: display tokens, sentences,
normalisation + pronunciation into spoken units. Shared by the Kokoro and
Chatterbox engines (and safe to import without any ML dependencies).
"""
from __future__ import annotations

import json
import re
from dataclasses import dataclass, field

from .normalize import Spoken, normalize_tokens, split_core
from .pronounce import Dictionary

PAUSE_RE = re.compile(r"\[pause(?:\s+(\d+(?:\.\d+)?))?\]", re.I)
TOKEN_RE = re.compile(r"\[pause(?:\s+\d+(?:\.\d+)?)?\]|\S+", re.I)
NOT_SENTENCE_END = {"mr.", "mrs.", "ms.", "dr.", "st.", "jr.", "co.", "corp.", "inc.", "no.", "vs.", "e.g.", "i.e.", "u.s.", "u.k.", "approx."}


def emit(event: dict) -> None:
    print(json.dumps(event), flush=True)


@dataclass
class Tok:
    text: str
    start: int
    end: int


@dataclass
class Sentence:
    toks: list[Tok]
    pause_after: float | None = None


@dataclass
class Unit:
    toks: list[Tok]
    words: list[str]
    ipa: list[bool]
    punct: str = ""
    alt: list[str] = field(default_factory=list)  # plain-text form of each word, for engines that cannot read IPA

    def text_words(self) -> list[str]:
        return [self.alt[i] if (self.ipa[i] if i < len(self.ipa) else False) and i < len(self.alt) else w for i, w in enumerate(self.words)]


@dataclass
class WordOut:
    text: str
    start: float
    end: float
    charStart: int
    charEnd: int


def display_tokens(text: str) -> list[Tok]:
    return [Tok(m.group(0), m.start(), m.end()) for m in TOKEN_RE.finditer(text)]


def split_sentences(toks: list[Tok]) -> list[Sentence]:
    out: list[Sentence] = []
    cur: list[Tok] = []
    for idx, t in enumerate(toks):
        pm = PAUSE_RE.fullmatch(t.text)
        if pm:
            if cur:
                out.append(Sentence(cur, float(pm.group(1) or 0.5)))
                cur = []
            elif out:
                out[-1].pause_after = (out[-1].pause_after or 0) + float(pm.group(1) or 0.5)
            continue
        cur.append(t)
        core_trail = t.text.rstrip("\"”’)]")
        key = t.text.lstrip("\"“‘([«*_").lower()  # '“Mr.' (inside a quote) is still an abbreviation
        nxt = toks[idx + 1].text.lstrip("\"“‘([«*_") if idx + 1 < len(toks) else ""
        abbrev = key in NOT_SENTENCE_END and (key != "no." or nxt[:1].isdigit())  # "said no." ends a sentence
        if core_trail and core_trail[-1] in ".!?" and not abbrev:
            out.append(Sentence(cur))
            cur = []
    if cur:
        out.append(Sentence(cur))
    return out


def build_units(sent: Sentence, dictionary: Dictionary) -> list[Unit]:
    texts = [t.text for t in sent.toks]
    spoken: list[Spoken] = normalize_tokens(texts)
    units: list[Unit] = []
    i = 0
    while i < len(texts):
        m = dictionary.match(texts, i)
        if m:
            entry, k, suffix = m
            trail = split_core(texts[i + k - 1])[2]
            punct = spoken[i + k - 1].punct
            if entry.ipa:
                words, ipa = [entry.ipa + ("z" if suffix else "")], [True]
                plain = entry.say or " ".join(split_core(t)[1] for t in texts[i : i + k])
                alt = [plain.replace(" ", "-") + ("'s" if suffix else "")]
                units.append(Unit(sent.toks[i : i + k], words, ipa, punct, alt))
                i += k
                continue
            else:
                words = entry.say.split()
                if suffix:
                    words[-1] = words[-1] + suffix
                ipa = [False] * len(words)
            units.append(Unit(sent.toks[i : i + k], words, ipa, punct))
            _ = trail
            i += k
            continue
        sp = spoken[i]
        units.append(Unit([sent.toks[i]], sp.words, [False] * len(sp.words) if not sp.ipa else sp.ipa, sp.punct, sp.alt))
        i += 1
    return units


