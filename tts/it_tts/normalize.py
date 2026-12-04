"""
Text normalisation for narration (British English conventions).

Converts display tokens into the words a narrator would actually say:
currency, years, dates, ordinals, percentages, decimals, fractions,
abbreviations and acronyms. Works per display token so that every spoken
word can be traced back to the exact on-screen word it came from.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

from num2words import num2words

MONTHS = {
    "january", "february", "march", "april", "may", "june", "july",
    "august", "september", "october", "november", "december",
}
MAGNITUDES = {"thousand", "million", "billion", "trillion"}
# Nouns a sum can describe: "$56 billion pay" is read "fifty-six billion dollar pay", not "dollars pay".
ATTRIBUTIVE_NOUNS = {
    "pay", "deal", "package", "bill", "fine", "jet", "plane", "bet", "fortune", "loss", "fee", "payout", "payday",
    "settlement", "stake", "investment", "commitment", "award", "bonus", "bribe", "gift", "house", "mansion", "yacht",
    "company", "fund", "scheme", "fraud", "hole", "question", "mistake", "trade", "bailout", "salary", "loan", "debt",
    "penalty", "contract", "lawsuit", "verdict", "judgment", "judgement", "prize", "sale", "purchase", "empire", "budget",
    "cheque", "check", "valuation", "offer", "price", "tax", "rescue", "heist", "theft", "scandal", "gamble", "error",
    "donation", "ransom", "claim", "suit", "windfall", "jackpot", "takeover", "merger", "buyout",
}
SHORT_MAG = {"k": "thousand", "m": "million", "mn": "million", "bn": "billion", "b": "billion", "tn": "trillion", "t": "trillion"}
CURRENCY = {
    "£": ("pound", "pounds", "penny", "pence"),
    "$": ("dollar", "dollars", "cent", "cents"),
    "€": ("euro", "euros", "cent", "cents"),
    "¥": ("yen", "yen", "sen", "sen"),
}
ABBREVIATIONS = {
    "mr.": "Mister", "mrs.": "Missus", "ms.": "Miz", "dr.": "Doctor", "st.": "Saint", "jr.": "Junior",
    "ltd": "Limited", "ltd.": "Limited", "co.": "Company", "corp.": "Corporation", "inc.": "Incorporated",
    "vs": "versus", "vs.": "versus", "approx.": "approximately", "etc.": "et cetera", "&": "and",
    "no.": "number", "e.g.": "for example", "i.e.": "that is", 
}
# All-caps words that should be read as words, not spelled out.
LETTER_IPA = {
    "A": "eɪ", "B": "biː", "C": "siː", "D": "diː", "E": "iː", "F": "ɛf", "G": "dʒiː", "H": "eɪtʃ", "I": "aɪ",
    "J": "dʒeɪ", "K": "keɪ", "L": "ɛl", "M": "ɛm", "N": "ɛn", "O": "əʊ", "P": "piː", "Q": "kjuː", "R": "ɑː",
    "S": "ɛs", "T": "tiː", "U": "juː", "V": "viː", "W": "dˈʌbəljuː", "X": "ɛks", "Y": "waɪ", "Z": "zɛd",
}


LETTER_TEXT = {
    "A": "ay", "B": "bee", "C": "see", "D": "dee", "E": "ee", "F": "eff", "G": "gee", "H": "aitch", "I": "eye",
    "J": "jay", "K": "kay", "L": "el", "M": "em", "N": "en", "O": "oh", "P": "pee", "Q": "cue", "R": "ar",
    "S": "ess", "T": "tee", "U": "you", "V": "vee", "W": "double-you", "X": "ex", "Y": "why", "Z": "zed",
}


def spell_text(letters: str, plural: bool = False) -> list[str]:
    """Plain-text spelling for engines that read text: spaced capitals ("I N G") are voiced as letter names."""
    out = list(letters.upper())
    if plural:
        out[-1] += "s"
    return out


def spell(letters: str, plural: bool = False) -> tuple[list[str], list[bool]]:
    """Spell an acronym letter by letter in IPA: secondary stress, primary on the last letter."""
    out = []
    for i, ch in enumerate(letters.upper()):
        ipa = LETTER_IPA[ch]
        if "ˈ" not in ipa:
            ipa = ("ˈ" if i == len(letters) - 1 else "ˌ") + ipa
        out.append(ipa)
    if plural:
        out[-1] += "z"
    return out, [True] * len(out)


ACRONYM_WORDS = {"NATO", "NASA", "OPEC", "UNESCO", "UNICEF", "LIBOR", "SONIA", "NASDAQ", "FIFA", "AIDS", "COVID", "SIMEX", "TARP", "ESMA"}

TRAIL_PUNCT = ",.;:!?—–…\"”’)]"
LEAD_PUNCT = "\"“‘([«"


@dataclass
class Spoken:
    words: list[str] = field(default_factory=list)  # words to synthesise
    ipa: list[bool] = field(default_factory=list)  # parallel: word is already IPA
    alt: list[str] = field(default_factory=list)  # parallel: plain-text form for engines without IPA input
    punct: str = ""  # punctuation spoken after the unit (affects prosody)


def _num(n: str | int | float, to: str = "cardinal") -> str:
    return num2words(n, lang="en_GB" if to != "year" else "en", to=to).replace(",", "")


def year_words(y: int) -> str:
    if 2000 <= y <= 2009:
        return _num(y)  # "two thousand and five"
    return num2words(y, to="year")


def number_words(raw: str) -> str:
    raw = raw.replace(",", "")
    if re.fullmatch(r"\d+", raw):
        return _num(int(raw))
    if re.fullmatch(r"\d*\.\d+", raw):
        whole, frac = raw.split(".")
        head = _num(int(whole)) if whole else "zero"
        return head + " point " + " ".join(_num(int(d)) for d in frac)
    return raw


def split_core(token: str) -> tuple[str, str, str]:
    """Split leading punctuation, core, trailing punctuation."""
    i, j = 0, len(token)
    while i < j and token[i] in LEAD_PUNCT:
        i += 1
    while j > i and token[j - 1] in TRAIL_PUNCT:
        j -= 1
    return token[:i], token[i:j], token[j:]


def spoken_punct(trail: str) -> str:
    """Keep the punctuation that shapes prosody."""
    for ch in trail:
        if ch in ".!?":
            return ch
    if any(ch in trail for ch in "—–"):
        return ","
    for ch in trail:
        if ch in ",;:":
            return ","
    if "…" in trail:
        return "…"
    return ""


def normalize_tokens(tokens: list[str]) -> list[Spoken]:
    """Normalise a sentence's display tokens into spoken units (one per token)."""
    out: list[Spoken] = []
    n = len(tokens)
    i = 0
    pending_currency: str | None = None  # currency noun to append after a magnitude word
    pending_one = ""  # its singular, for attributive use ("billion dollar pay")
    while i < n:
        tok = tokens[i]
        lead, core, trail = split_core(tok)
        sp = Spoken(punct=spoken_punct(trail))
        nxt_core = split_core(tokens[i + 1])[1].lower() if i + 1 < n else ""
        lower = core.lower()

        if not core:
            # pure punctuation token such as an em dash
            sp.punct = spoken_punct(tok)
            out.append(sp)
            i += 1
            continue

        if lower in ("u.s", "u.k", "u.s.", "u.k.") or core in ("U.S", "U.K"):
            sp.words, sp.ipa = spell(lower.replace(".", ""))
            sp.alt = spell_text(lower.replace(".", ""))
            if trail.startswith(".") and i < n - 1:  # "U.S. officials": the dot belongs to the abbreviation, not a sentence stop
                sp.punct = spoken_punct(trail[1:])
            out.append(sp)
            i += 1
            continue

        key = lower if lower in ABBREVIATIONS else lower + trail[:1]
        if key == "no." and not nxt_core[:1].isdigit():
            key = ""  # "said no." is the word "no"; only "No. 5" means "number"
        if key in ABBREVIATIONS:
            sp.words = ABBREVIATIONS[key].split()
            if key != lower and i < n - 1:  # "Mr. Huang": the abbreviation's dot is not a pause
                sp.punct = spoken_punct(trail[1:])
            out.append(sp)
            i += 1
            continue

        # Currency: £827, $1.3bn, €20m, £20,000, $1.60
        m = re.fullmatch(r"([£$€¥])(\d[\d,]*(?:\.\d+)?)([a-zA-Z]{0,2})", core)
        if m:
            sym, amount, suf = m.groups()
            one, many, sub1, subn = CURRENCY[sym]
            amt = amount.replace(",", "")
            mag = SHORT_MAG.get(suf.lower()) if suf else None
            attributive = not sp.punct and nxt_core in ATTRIBUTIVE_NOUNS
            if mag:
                sp.words = (number_words(amt) + f" {mag} {one if attributive else many}").split()
            elif nxt_core in MAGNITUDES:
                sp.words = number_words(amt).split()
                pending_currency = many
                pending_one = one
            elif "." in amt and len(amt.split(".")[1]) == 2 and sym != "¥":
                whole, cents = amt.split(".")
                w = int(whole)
                words = f"{_num(w)} {one if w == 1 else many}"
                if int(cents):
                    words += f" {_num(int(cents))}"
                sp.words = words.split()
            else:
                val = float(amt)
                sp.words = (number_words(amt) + " " + (one if val == 1 or attributive else many)).split()
            out.append(sp)
            i += 1
            continue

        if lower in MAGNITUDES and pending_currency:
            sp.words = [lower, pending_one if (not sp.punct and nxt_core in ATTRIBUTIVE_NOUNS) else pending_currency]
            pending_currency = None
            out.append(sp)
            i += 1
            continue

        # Percentages
        m = re.fullmatch(r"(\d[\d,]*(?:\.\d+)?)%", core)
        if m:
            sp.words = (number_words(m.group(1)) + " percent").split()
            out.append(sp)
            i += 1
            continue

        # Ordinals: 17th, 23rd, 1st
        m = re.fullmatch(r"(\d+)(st|nd|rd|th)", lower)
        if m:
            sp.words = _num(int(m.group(1)), "ordinal").split()
            out.append(sp)
            i += 1
            continue

        # Day before month: "17 January" -> "the seventeenth of January"
        if re.fullmatch(r"\d{1,2}", core) and nxt_core in MONTHS and 1 <= int(core) <= 31:
            sp.words = ["the", *_num(int(core), "ordinal").split(), "of"]
            out.append(sp)
            i += 1
            continue

        # Month before day: "January 17" -> handled when we see the number after a month
        prev_core = split_core(tokens[i - 1])[1].lower() if i > 0 else ""
        if re.fullmatch(r"\d{1,2}", core) and prev_core in MONTHS and 1 <= int(core) <= 31:
            sp.words = _num(int(core), "ordinal").split()
            out.append(sp)
            i += 1
            continue

        # Decades: 1990s
        m = re.fullmatch(r"(1[1-9]|20)(\d)0s", core)
        if m:
            y = int(core[:4])
            w = year_words(y)
            w = re.sub(r"ty$", "ties", w) if w.endswith("ty") else w + "s"
            sp.words = w.split()
            out.append(sp)
            i += 1
            continue

        # Year ranges: 1992–1995 / 1992-95
        m = re.fullmatch(r"(1[1-9]\d\d|20\d\d)[–-](1[1-9]\d\d|20\d\d|\d\d)", core)
        if m:
            a, b = m.groups()
            if len(b) == 2:
                b = a[:2] + b
            sp.words = (year_words(int(a)) + " to " + year_words(int(b))).split()
            out.append(sp)
            i += 1
            continue

        # Years
        if re.fullmatch(r"1[1-9]\d\d|20\d\d", core) and nxt_core not in {"%", "percent"}:
            sp.words = year_words(int(core)).split()
            out.append(sp)
            i += 1
            continue

        # Hyphenated numbers: 28-year-old, 6½-year
        if re.match(r"^\d", core) and "-" in core:
            parts = core.split("-")
            words: list[str] = []
            for p in parts:
                words.extend(normalize_tokens([p])[0].words if re.match(r"^\d", p) else [p])
            sp.words = ["-".join(words)] if all(" " not in w for w in words) else words
            out.append(sp)
            i += 1
            continue

        # Fractions: 6½
        m = re.fullmatch(r"(\d*)½", core)
        if m:
            sp.words = ((_num(int(m.group(1))) + " and a half") if m.group(1) else "a half").split()
            out.append(sp)
            i += 1
            continue

        # Long digit strings (account numbers): read digit by digit
        if re.fullmatch(r"\d{5,}", core):
            sp.words = [_num(int(d)) for d in core]
            out.append(sp)
            i += 1
            continue

        # Plain numbers / decimals
        if re.fullmatch(r"\d[\d,]*(?:\.\d+)?", core):
            sp.words = number_words(core).split()
            out.append(sp)
            i += 1
            continue

        # Short acronyms: spell out (ING -> I N G)
        if re.fullmatch(r"[A-Z]{2,4}s?", core) and core.rstrip("s") not in ACRONYM_WORDS:
            plural = core.endswith("s") and len(core) > 2
            letters = core[:-1] if plural else core
            sp.words, sp.ipa = spell(letters, plural)
            sp.alt = spell_text(letters, plural)
            out.append(sp)
            i += 1
            continue

        sp.words = [core.replace("’", "'")]
        out.append(sp)
        i += 1
    return out
