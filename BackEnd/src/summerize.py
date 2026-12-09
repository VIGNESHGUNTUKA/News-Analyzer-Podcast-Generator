import re


def _split_sentences(text):
    sentences = []
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        parts = re.split(r"(?<=[.!?])\s+", line)
        for part in parts:
            part = part.strip()
            if part:
                sentences.append(part)
    return sentences


def summarize(text, keyword_lis):
    sentences = _split_sentences(text)
    if not sentences:
        return ""

    sentence_score = {}
    for index, sentence in enumerate(sentences):
        lower_sent = sentence.lower()
        count = sum(1 for word in keyword_lis if word in lower_sent)
        sentence_score[index] = (count, sentence)

    # Sort by score descending, preserving earlier sentences on ties
    sorted_sent = sorted(
        sentence_score.items(),
        key=lambda item: (-item[1][0], item[0]),
    )

    # Take top 3 sentences and restore original order
    top_indices = sorted(idx for idx, _ in sorted_sent[:3])

    # Always include first sentence, then add top sentences without duplicates
    summary = [sentences[0]]
    for idx in top_indices:
        sent = sentences[idx]
        if sent not in summary:
            summary.append(sent)
        if len(summary) == 3:
            break

    return "\n".join(s.rstrip(".") + "." for s in summary) + "\n"
