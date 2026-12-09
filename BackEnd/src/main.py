from config import STOP_WORDS
from userchoice import category_selection, language_selection, voice_selection
from textcleaner import cleaner
from frequencyanalizer import freq, most_freq_word, top_5_words
from keywordextractor import extract_keyword
from categorydetector import detect_category
from ReportForManualNews import generate_report_for_manual
from summerize import summarize
from translator import translation
from texttospeech import generate_audio
from newscollector import collect_news
from newsbreif import articles_to_text
from ReportForAutomaticNews import generate_report_for_automatic


def select_mode():
    while True:
        raw = input("SELECT THE MODE:\n1.PASTE THE NEWS\n2.AUTOMATIC NEWS\n").strip()
        if raw in ("1", "2"):
            return int(raw)
        print("Invalid Choice. Please enter 1 or 2.")


def main():
    user_name = input("ENTER YOUR NAME: ").upper()
    mode = select_mode()

    if mode == 1:
        print("Paste your article below.\nType END on a new line when finished.")
        lines = []
        while True:
            line = input()
            if line == "END":
                break
            lines.append(line)

        data = "\n".join(lines).strip()
        if not data:
            print("No article text entered. Exiting.")
            return

        cleaned = cleaner(data)
        words = cleaned.lower().split()
        dictionary = freq(words, STOP_WORDS)
        freq_word, _ = most_freq_word(dictionary)
        sorted_words = top_5_words(dictionary)
        keyword_lis = extract_keyword(sorted_words)
        winner = detect_category(keyword_lis)
        category = "_".join(winner)

        summary = summarize(data, keyword_lis)
        if not summary.strip():
            print("Could not extract a summary from the provided text.")
            return

        language, lang_code = language_selection()
        voice = voice_selection(language)
        translated_summary = translation(summary, lang_code)

        podcast_filename = generate_audio(translated_summary, winner, language, lang_code, voice)
        report_path = generate_report_for_manual(
            len(words),
            len(dictionary),
            keyword_lis[:5],
            winner,
            freq_word,
            language,
            translated_summary,
            podcast_filename=podcast_filename,
        )

        print(f"{category} REPORT GENERATED SUCCESSFULLY!\nCHECK {report_path} FOR REPORT")
    else:
        category = category_selection(user_name)
        language, lang_code = language_selection()
        voice = voice_selection(language)

        articles, result = collect_news(category)
        if result > 20:
            result = 20

        if result != 0:
            summary = articles_to_text(articles, category, result)
            translated_summary = translation(summary, lang_code)
            podcast_filename = generate_audio(translated_summary, category, language, lang_code, voice)
            report_path = generate_report_for_automatic(
                category,
                language,
                len(articles),
                translated_summary,
                podcast_filename=podcast_filename,
            )
            print(f"{category} REPORT GENERATED SUCCESSFULLY!\nCHECK {report_path} FOR REPORT")
        else:
            print("THERE IS NO ARTICLES FOR SELECTED CATEGORY")


if __name__ == "__main__":
    main()
