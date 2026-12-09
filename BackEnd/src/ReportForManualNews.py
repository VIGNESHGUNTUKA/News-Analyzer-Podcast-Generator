from datetime import datetime
import os
import re

from config import OUTPUT_DIR


def _sanitize_category(category):
    if isinstance(category, (list, tuple)):
        raw = "_".join(str(c) for c in category)
        display = ", ".join(str(c) for c in category)
    else:
        raw = str(category)
        display = raw
    slug = re.sub(r"[^A-Za-z0-9_-]+", "_", raw).strip("_") or "General"
    return slug, display


def generate_report_for_manual(total, unique, top, category, freq, language, translated_summary, podcast_filename=None):
    timestamp = datetime.now().strftime("%d%m%Y_%H%M%S")
    cat_slug, cat_display = _sanitize_category(category)

    report_dir = os.path.join(OUTPUT_DIR, "Report")
    os.makedirs(report_dir, exist_ok=True)

    report_filename = f"{cat_slug}NewsReport_{language}_{timestamp}.txt"
    report_path = os.path.join(report_dir, report_filename)
    podcast_ref = podcast_filename or f"{cat_slug}NewsPodcast_{language}_{timestamp}.mp3"

    with open(report_path, "w", encoding="utf-8") as file:
        file.write("NEWS ANALYSER REPORT\n")
        file.write("================================================\n\n")

        file.write(f"CATEGORY:\n{cat_display}\n")

        file.write("\nTOP KEYWORDS:\n")
        for i, word in enumerate(top, start=1):
            file.write(f"{i}. {word}\n")

        file.write(
            f"\nSTATISTICS:\n"
            f"TOTAL WORDS: {total}\n"
            f"UNIQUE WORDS: {unique}\n"
        )

        file.write(f"\nMOST FREQUENT WORD:\n{freq}\n")

        file.write(f"\nSUMMARY:\n{translated_summary}\n")

        file.write("\nPODCAST FILE:\n")
        file.write(f"{podcast_ref}\n")

        file.write("\n================================================\n")
        file.write("Report Generated Successfully")

    return report_path
