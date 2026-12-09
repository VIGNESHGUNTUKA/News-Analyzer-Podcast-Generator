import os
import time
import requests
from deep_translator import GoogleTranslator, MyMemoryTranslator

MAX_CHUNK_CHARS = 3500

LANG_NAMES = {
    "te": "Telugu",
    "hi": "Hindi",
    "ta": "Tamil",
    "en": "English",
}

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


def _translate_gemini(chunk, lang_code):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None
    target_lang = LANG_NAMES.get(lang_code, lang_code)
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": (
                            f"Translate the following English news podcast script into natural {target_lang}. "
                            f"Return ONLY the translated text without any extra commentary:\n\n{chunk}"
                        )
                    }
                ]
            }
        ]
    }
    resp = requests.post(url, json=payload, timeout=25)
    resp.raise_for_status()
    data = resp.json()
    return data["candidates"][0]["content"]["parts"][0]["text"].strip()


def _translate_clients5(chunk, lang_code):
    resp = requests.post(
        "https://clients5.google.com/translate_a/t",
        params={
            "client": "dict-chrome-ex",
            "sl": "en",
            "tl": lang_code,
        },
        data={"q": chunk},
        headers={"User-Agent": "Mozilla/5.0"},
        timeout=15,
    )
    resp.raise_for_status()
    data = resp.json()
    if isinstance(data, list) and data:
        first = data[0]
        if isinstance(first, str):
            return first
        if isinstance(first, list) and first:
            return "".join(str(x) for x in first if x)
    return None


def _translate_gtx(chunk, lang_code):
    resp = requests.post(
        "https://translate.googleapis.com/translate_a/single",
        params={
            "client": "gtx",
            "sl": "en",
            "tl": lang_code,
            "dt": "t",
        },
        data={"q": chunk},
        headers={"User-Agent": "Mozilla/5.0"},
        timeout=15,
    )
    resp.raise_for_status()
    data = resp.json()
    return "".join(part[0] for part in data[0] if part and part[0])


def _translate_chunk(chunk, lang_code):
    # 0. Optional: Gemini API if GEMINI_API_KEY is configured (immune to shared-IP 429s)
    if os.getenv("GEMINI_API_KEY"):
        try:
            result = _translate_gemini(chunk, lang_code)
            if result:
                return result
        except Exception as exc:
            print(f"Gemini translation failed ({exc}); falling back...")

    # 1. clients5 POST endpoint
    try:
        result = _translate_clients5(chunk, lang_code)
        if result:
            return result
    except Exception as exc:
        print(f"clients5 translation failed ({exc}); trying GoogleTranslator...")

    # 2. deep_translator GoogleTranslator
    try:
        result = GoogleTranslator(source="en", target=lang_code).translate(chunk)
        if result:
            return result
    except Exception as exc:
        print(f"GoogleTranslator failed ({exc}); trying GTX POST fallback...")

    # 3. Google Translate GTX POST endpoint
    try:
        result = _translate_gtx(chunk, lang_code)
        if result:
            return result
    except Exception as exc:
        print(f"GTX translation failed ({exc}); trying MyMemory fallback...")

    # 4. MyMemoryTranslator (paced to avoid burst 429)
    target_locale = MYMEMORY_LOCALE_MAP.get(lang_code, lang_code)
    mymemory = MyMemoryTranslator(source="en-US", target=target_locale)
    subchunks = _chunk_text(chunk, max_chars=450)
    results = []
    for idx, sub in enumerate(subchunks):
        if not sub.strip():
            continue
        if idx > 0:
            time.sleep(0.35)
        results.append(mymemory.translate(sub))
    return "\n".join(results)


def translation(summary, lang_code):
    if not summary or not summary.strip():
        return summary
    if lang_code == "en":
        return summary

    chunks = _chunk_text(summary)
    translated_chunks = [_translate_chunk(chunk, lang_code) for chunk in chunks if chunk.strip()]
    return "\n".join(translated_chunks)
