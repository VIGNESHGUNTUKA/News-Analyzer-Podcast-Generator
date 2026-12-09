from datetime import datetime
import os
import re
import edge_tts
import asyncio

from config import OUTPUT_DIR


def _sanitize_category(cate):
    if isinstance(cate, (list, tuple)):
        raw = "_".join(str(c) for c in cate)
    else:
        raw = str(cate)
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", raw).strip("_")
    return cleaned or "General"


def generate_audio(translated_summary, cate, language, lang_code, voice):
    if not translated_summary or not translated_summary.strip():
        raise ValueError("Summary text is empty; cannot generate audio.")

    timestamp = datetime.now().strftime("%d%m%Y_%H%M%S")
    cat_slug = _sanitize_category(cate)

    podcast_dir = os.path.join(OUTPUT_DIR, "Podcast")
    os.makedirs(podcast_dir, exist_ok=True)

    filename = f"{cat_slug}NewsPodcast_{language}_{timestamp}.mp3"
    filepath = os.path.join(podcast_dir, filename)

    try:
        communicate = edge_tts.Communicate(
            translated_summary,
            voice
        )
        asyncio.run(communicate.save(filepath))
    except Exception as exc:
        print(f"edge-tts failed ({exc}); falling back to gTTS...")
        from gtts import gTTS
        tts = gTTS(text=translated_summary, lang=lang_code or "en")
        tts.save(filepath)

    print(f"Podcast generated successfully: {filename}")
    return filename
