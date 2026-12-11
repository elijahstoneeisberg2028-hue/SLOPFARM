"""Shared text rules for the voice pipeline (standard library only, so any Python can import it).

  for_tts(text)        -> what the voice model is asked to say: money, numbers and years spelled out,
                          plus the 'say' entries of pronounce.json ("$1,000" -> "one thousand dollars").
  words(text, extra)   -> the words a listener should hear, normalised the same way on both sides,
                          so "$1,000", "1000 dollars" and "a thousand dollars" all compare equal.
  same(heard, script)  -> True when the hearing check should pass.
  diff(heard, script)  -> the words that differ, for reports.
"""
import json, os, re, difflib

HERE = os.path.dirname(os.path.abspath(__file__))
try:
    DICT = json.load(open(os.path.join(HERE, 'pronounce.json'), encoding='utf-8'))
except Exception:
    DICT = {}
SAY = {k: v for k, v in DICT.get('say', {}).items()}
HEARD = {k.lower(): v.lower() for k, v in DICT.get('heard', {}).items()}

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
SCALES = ((10**12, 'trillion'), (10**9, 'billion'), (10**6, 'million'), (1000, 'thousand'))
SCALE_WORDS = {'thousand', 'million', 'billion', 'trillion'}


def say_num(n):
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if n < 1000:
        return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' ' + say_num(n % 100))
    for v, name in SCALES:
        if n >= v:
            return say_num(n // v) + ' ' + name + ('' if n % v == 0 else ' ' + say_num(n % v))


def say_year(n):
    """2010 -> twenty ten, 1999 -> nineteen ninety nine, 2008 -> two thousand eight."""
    hi, lo = divmod(n, 100)
    if lo == 0:
        return say_num(hi) + ' hundred'
    if 2000 <= n < 2010:
        return say_num(n)
    return say_num(hi) + ' ' + ('oh ' + ONES[lo] if lo < 10 else say_num(lo))


NUM = re.compile(r"(\$?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(%?)(\s*(?:thousand|million|billion|trillion)\b)?(\s*dollars?\b)?", re.I)


def spell(text):
    """Spell every number the way a person says it."""
    def rep(m):
        dollar, num, dec, pct, scale, dollars = m.groups()
        raw = num.replace(',', '')
        if not raw.isdigit():
            return m.group(0)
        n = int(raw)
        is_year = (not dollar and not pct and not scale and not dollars and ',' not in num and len(raw) == 4 and 1100 <= n <= 2099)
        out = say_year(n) if is_year else say_num(n)
        if dec:
            if dollar and len(dec) == 2:  # $4.50 -> four dollars fifty
                return f"{out} dollars {say_num(int(dec))}" if int(dec) else f"{out} dollars"
            out += ' point ' + ' '.join(ONES[int(c)] for c in dec)
        if pct:
            out += ' percent'
        if scale:
            out += ' ' + scale.strip().lower()
        if dollar or dollars:
            out += ' dollar' if (n == 1 and not dec and not scale) else ' dollars'
        return out
    return NUM.sub(rep, text)


def for_tts(text):
    t = re.sub(r"\*+", '', text)
    for k, v in SAY.items():
        t = re.sub(r"\b" + re.escape(k) + r"\b", v, t)
    return spell(t)


def words(text, extra=None):
    """Lower-case words with numbers spelled out and known mishearings mapped back."""
    t = re.sub(r"(\d) ,(\d{3})", r"\1,\2", re.sub(r"\*+", '', text))  # the transcriber writes "$10 ,000"
    t = spell(t)
    t = t.lower().replace('’', "'").replace('…', ' ').replace('é', 'e').replace('-', ' ').replace('—', ' ')
    t = re.sub(r"[^a-z0-9' ]", ' ', t)
    t = ' ' + ' '.join(t.split()) + ' '
    t = re.sub(r" a (hundred|thousand|million|billion) ", r" one \1 ", t)
    t = re.sub(r" (\w+) hundred and ", r" \1 hundred ", t)
    t = t.replace(' two thousand and ten ', ' twenty ten ').replace(' two thousand ten ', ' twenty ten ')
    aliases = {**HEARD, **{k.lower(): v.lower() for k, v in (extra or {}).items()}}
    for k in sorted(aliases, key=len, reverse=True):
        t = t.replace(' ' + k + ' ', ' ' + aliases[k] + ' ')
    return [w.strip("'") for w in t.split() if w.strip("'")]


def same(heard, script, extra=None):
    return words(heard, extra) == words(script, extra)


def diff(heard, script, extra=None):
    h, s = words(heard, extra), words(script, extra)
    out = []
    for op, a, b, c, d in difflib.SequenceMatcher(None, s, h, autojunk=False).get_opcodes():
        if op != 'equal':
            out.append(f"{' '.join(s[a:b]) or '-'} -> {' '.join(h[c:d]) or '-'}")
    return out


if __name__ == '__main__':
    import sys
    for t in sys.argv[1:]:
        print(for_tts(t), '|', ' '.join(words(t)))
