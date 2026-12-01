"""
Pronunciation dictionaries.

A dictionary is a JSON file:
  {"name": "global", "entries": [
     {"match": "Barings", "say": "Bearings"},
     {"match": "Credit Suisse", "say": "Credit Swiss"},
     {"match": "Leeson", "ipa": "lˈiːsən"},
     {"match": "ING", "say": "I N G", "caseSensitive": true}
  ]}

"say" is a respelling fed to the phonemiser; "ipa" is fed to the voice
model verbatim. Entries may span several words. Possessives ("Leeson's")
match the base entry automatically.
"""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

from .normalize import split_core


@dataclass
class Entry:
    words: list[str]
    say: str | None
    ipa: str | None
    case_sensitive: bool


class Dictionary:
    def __init__(self, entries: list[Entry]):
        # Longest phrases first so "Credit Suisse" beats "Credit".
        self.entries = sorted(entries, key=lambda e: -len(e.words))

    @classmethod
    def load(cls, paths: list[str]) -> "Dictionary":
        entries: list[Entry] = []
        for p in paths:
            path = Path(p)
            if not path.exists():
                continue
            data = json.loads(path.read_text(encoding="utf-8"))
            for e in data.get("entries", []):
                if not e.get("match") or not (e.get("say") or e.get("ipa")):
                    continue
                entries.append(Entry(e["match"].split(), e.get("say"), e.get("ipa"), bool(e.get("caseSensitive", False))))
        # Later dictionaries override earlier ones for identical matches.
        dedup: dict[tuple[str, ...], Entry] = {}
        for e in entries:
            dedup[tuple(w.lower() for w in e.words)] = e
        return cls(list(dedup.values()))

    def match(self, tokens: list[str], i: int) -> tuple[Entry, int, str] | None:
        """Return (entry, number_of_tokens, possessive_suffix) for a match starting at token i."""
        for e in self.entries:
            k = len(e.words)
            if i + k > len(tokens):
                continue
            ok = True
            suffix = ""
            for j in range(k):
                core = split_core(tokens[i + j])[1]
                if j == k - 1:
                    for poss in ("'s", "’s", "'", "’"):
                        base = core[: -len(poss)] if core.endswith(poss) else None
                        if base and self._eq(base, e.words[j], e.case_sensitive):
                            suffix = "'s" if "s" in poss else ""
                            core = base
                            break
                if not self._eq(core, e.words[j], e.case_sensitive):
                    ok = False
                    break
            if ok:
                return e, k, suffix
        return None

    @staticmethod
    def _eq(a: str, b: str, cs: bool) -> bool:
        return a == b if cs else a.lower() == b.lower()
