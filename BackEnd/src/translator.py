import requests
from deep_translator import GoogleTranslator, MyMemoryTranslator

MAX_CHUNK_CHARS = 4500

MYMEMORY_LOCALE_MAP = {
    "te": "te-IN",
    "hi": "hi-IN",
    "ta": "ta-IN",
}


def _chunk_text(text, max_chars=MAX_CHUNK_CHARS):
    if len(text) <= max_chars:
        return [text]

    chunks = []
    current = ""
    for paragraph in text.split("\n"):
        candidate = f"{current}\n{paragraph}" if current else paragraph
        if len(candidate) <= max_chars:
            current = candidate
        else:
            if current:
                chunks.append(current)
                current = ""
            while len(paragraph) > max_chars:
                chunks.append(paragraph[:max_chars])
                paragraph = paragraph[max_chars:]
            current = paragraph

    if current:
        chunks.append(current)
    return chunks


def _translate_gtx(chunk, lang_code):
    resp = requests.get(
        "https://translate.googleapis.com/translate_a/single",
        params={
            "client": "gtx",
            "sl": "en",
            "tl": lang_code,
            "dt": "t",
            "q": chunk,
        },
        timeout=15,
    )
    resp.raise_for_status()
    data = resp.json()
    return "".join(part[0] for part in data[0] if part and part[0])


def _translate_chunk(chunk, lang_code):
    # 1. Primary: deep_translator GoogleTranslator
    try:
        result = GoogleTranslator(source="en", target=lang_code).translate(chunk)
        if result:
            return result
    except Exception as exc:
        print(f"GoogleTranslator failed ({exc}); trying GTX fallback...")

    # 2. Fallback 1: Google Translate GTX JSON endpoint
    try:
        result = _translate_gtx(chunk, lang_code)
        if result:
            return result
    except Exception as exc:
        print(f"GTX translation failed ({exc}); trying MyMemory fallback...")

    # 3. Fallback 2: MyMemoryTranslator (max ~500 chars per request)
    target_locale = MYMEMORY_LOCALE_MAP.get(lang_code, lang_code)
    mymemory = MyMemoryTranslator(source="en-US", target=target_locale)
    subchunks = _chunk_text(chunk, max_chars=450)
    return "\n".join(mymemory.translate(sub) for sub in subchunks if sub.strip())


def translation(summary, lang_code):
    if not summary or not summary.strip():
        return summary
    if lang_code == "en":
        return summary

    chunks = _chunk_text(summary)
    translated_chunks = [_translate_chunk(chunk, lang_code) for chunk in chunks if chunk.strip()]
    return "\n".join(translated_chunks)
