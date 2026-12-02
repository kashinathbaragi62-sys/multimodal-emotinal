"""Text-based emotion detection module for the Emotional Support Chatbot.

Identifies core emotional states — happiness, sadness, anger, fear, stress,
and neutral — using weighted phrase matching, lexicon scoring, negation
handling, and intensity modifiers.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Dict, List

EMOTIONS = ("happiness", "sadness", "anger", "fear", "stress")

EMOTION_LABELS: Dict[str, str] = {
    "happiness": "Happiness",
    "sadness": "Sadness",
    "anger": "Anger",
    "fear": "Fear",
    "stress": "Stress",
    "neutral": "Neutral",
}

NEGATIONS = {
    "not", "no", "never", "neither", "nor", "hardly", "barely",
    "dont", "don't", "do not", "didnt", "didn't", "did not",
    "isnt", "isn't", "is not", "arent", "aren't", "are not",
    "wasnt", "wasn't", "cant", "can't", "cannot", "wont", "won't",
    "without", "stop", "stopped",
}

INTENSIFIERS: Dict[str, float] = {
    "very": 1.35,
    "really": 1.3,
    "extremely": 1.55,
    "incredibly": 1.45,
    "deeply": 1.4,
    "terribly": 1.45,
    "awfully": 1.35,
    "so": 1.25,
    "super": 1.3,
    "too": 1.2,
    "completely": 1.45,
    "totally": 1.35,
    "utterly": 1.5,
    "overwhelmingly": 1.5,
    "constantly": 1.3,
    "always": 1.2,
}

DOWNTONERS: Dict[str, float] = {
    "slightly": 0.6,
    "somewhat": 0.7,
    "kinda": 0.7,
    "kind": 0.75,
    "little": 0.65,
    "bit": 0.65,
    "mildly": 0.6,
}

# Multi-word phrases checked before single-token matching.
PHRASE_LEXICON: Dict[str, Dict[str, float]] = {
    # Happiness
    "so happy": {"happiness": 2.4},
    "really happy": {"happiness": 2.3},
    "feel great": {"happiness": 2.1},
    "feeling good": {"happiness": 1.9},
    "over the moon": {"happiness": 2.5},
    "on cloud nine": {"happiness": 2.5},
    "made my day": {"happiness": 2.2},
    "at peace": {"happiness": 1.8},
    "looking forward": {"happiness": 1.6},
    "proud of myself": {"happiness": 2.1},
    "good news": {"happiness": 1.9},
    "thankful for": {"happiness": 1.8},

    # Sadness
    "feel alone": {"sadness": 2.2},
    "so lonely": {"sadness": 2.4},
    "feel empty": {"sadness": 2.3},
    "broken heart": {"sadness": 2.5},
    "heartbroken": {"sadness": 2.5},
    "let down": {"sadness": 1.8},
    "give up": {"sadness": 2.1},
    "miss them": {"sadness": 1.8},
    "cry all": {"sadness": 2.3},
    "feel worthless": {"sadness": 2.6},
    "low energy": {"sadness": 1.6},
    "no motivation": {"sadness": 1.8},
    "not okay": {"sadness": 1.9, "stress": 0.7},

    # Anger
    "fed up": {"anger": 2.2},
    "pissed off": {"anger": 2.5},
    "sick of": {"anger": 2.1},
    "tired of": {"anger": 1.7},
    "drives me crazy": {"anger": 2.1},
    "lost my temper": {"anger": 2.4},
    "so unfair": {"anger": 2.0},
    "makes me mad": {"anger": 2.3},
    "hate this": {"anger": 2.1},
    "hate how": {"anger": 1.9},

    # Fear
    "panic attack": {"fear": 2.8, "stress": 1.0},
    "scared of": {"fear": 2.3},
    "afraid of": {"fear": 2.3},
    "terrified of": {"fear": 2.7},
    "heart is racing": {"fear": 2.1, "stress": 1.2},
    "something bad": {"fear": 1.9},
    "freaking out": {"fear": 2.3, "stress": 1.1},
    "cant breathe": {"fear": 2.4, "stress": 1.2},
    "can't breathe": {"fear": 2.4, "stress": 1.2},
    "what if": {"fear": 1.4, "stress": 0.9},

    # Stress
    "burnt out": {"stress": 2.5, "sadness": 0.6},
    "burned out": {"stress": 2.5, "sadness": 0.6},
    "burn out": {"stress": 2.3},
    "too much": {"stress": 1.8},
    "falling behind": {"stress": 2.1},
    "under pressure": {"stress": 2.3},
    "on edge": {"stress": 2.0, "fear": 0.8},
    "cant sleep": {"stress": 1.9},
    "can't sleep": {"stress": 1.9},
    "cant focus": {"stress": 1.8},
    "can't focus": {"stress": 1.8},
    "running out of time": {"stress": 2.2},
    "heavy workload": {"stress": 2.2},
    "thoughts are racing": {"stress": 2.2, "fear": 0.9},
    "wont slow down": {"stress": 2.0},
    "won't slow down": {"stress": 2.0},
    "losing my mind": {"stress": 2.1, "fear": 0.9},
}

WORD_LEXICON: Dict[str, Dict[str, float]] = {
    # Happiness
    "happy": {"happiness": 2.0},
    "joy": {"happiness": 2.1},
    "joyful": {"happiness": 2.1},
    "glad": {"happiness": 1.7},
    "excited": {"happiness": 1.9},
    "grateful": {"happiness": 1.9},
    "thankful": {"happiness": 1.8},
    "blessed": {"happiness": 1.8},
    "relieved": {"happiness": 1.7},
    "calm": {"happiness": 1.3},
    "peaceful": {"happiness": 1.6},
    "content": {"happiness": 1.5},
    "proud": {"happiness": 1.8},
    "wonderful": {"happiness": 2.0},
    "amazing": {"happiness": 1.9},
    "great": {"happiness": 1.5},
    "good": {"happiness": 1.1},
    "awesome": {"happiness": 1.9},
    "hopeful": {"happiness": 1.6},
    "love": {"happiness": 1.7},
    "loved": {"happiness": 1.8},
    "smile": {"happiness": 1.4},
    "smiling": {"happiness": 1.5},
    "cheerful": {"happiness": 1.8},
    "delighted": {"happiness": 2.0},
    "optimistic": {"happiness": 1.6},

    # Sadness
    "sad": {"sadness": 2.1},
    "unhappy": {"sadness": 1.9},
    "depressed": {"sadness": 2.5},
    "depressing": {"sadness": 2.2},
    "lonely": {"sadness": 2.2},
    "alone": {"sadness": 1.7},
    "isolated": {"sadness": 2.0},
    "cry": {"sadness": 1.8},
    "crying": {"sadness": 2.1},
    "tears": {"sadness": 1.9},
    "grief": {"sadness": 2.4},
    "grieving": {"sadness": 2.4},
    "heartbreak": {"sadness": 2.4},
    "hopeless": {"sadness": 2.4},
    "empty": {"sadness": 2.0},
    "numb": {"sadness": 1.9},
    "miserable": {"sadness": 2.3},
    "down": {"sadness": 1.4},
    "low": {"sadness": 1.2},
    "hurt": {"sadness": 1.7},
    "hurting": {"sadness": 1.9},
    "disappointed": {"sadness": 1.7},
    "regret": {"sadness": 1.6},
    "miss": {"sadness": 1.2},
    "broken": {"sadness": 2.0},
    "drained": {"sadness": 1.4, "stress": 1.1},

    # Anger
    "angry": {"anger": 2.3},
    "mad": {"anger": 2.1},
    "furious": {"anger": 2.6},
    "enraged": {"anger": 2.7},
    "rage": {"anger": 2.5},
    "frustrated": {"anger": 1.9, "stress": 0.7},
    "frustrating": {"anger": 1.8, "stress": 0.6},
    "annoyed": {"anger": 1.7},
    "annoying": {"anger": 1.6},
    "irritated": {"anger": 1.8},
    "resentful": {"anger": 2.0},
    "hate": {"anger": 2.0},
    "hated": {"anger": 2.0},
    "outraged": {"anger": 2.5},
    "betrayed": {"anger": 2.0, "sadness": 0.9},
    "unfair": {"anger": 1.8},
    "infuriating": {"anger": 2.4},
    "livid": {"anger": 2.6},
    "upset": {"anger": 1.2, "sadness": 1.0},

    # Fear
    "afraid": {"fear": 2.2},
    "scared": {"fear": 2.3},
    "terrified": {"fear": 2.7},
    "frightened": {"fear": 2.3},
    "fear": {"fear": 2.2},
    "fearful": {"fear": 2.2},
    "anxious": {"fear": 1.8, "stress": 1.1},
    "anxiety": {"fear": 1.9, "stress": 1.2},
    "panic": {"fear": 2.5, "stress": 0.8},
    "panicking": {"fear": 2.6, "stress": 0.8},
    "worried": {"fear": 1.6, "stress": 1.0},
    "worry": {"fear": 1.5, "stress": 0.9},
    "worrying": {"fear": 1.6, "stress": 0.9},
    "nervous": {"fear": 1.8, "stress": 0.7},
    "dread": {"fear": 2.3},
    "dreading": {"fear": 2.2},
    "insecure": {"fear": 1.6, "sadness": 0.7},
    "unsafe": {"fear": 2.4},
    "phobia": {"fear": 2.3},
    "trembling": {"fear": 2.1},

    # Stress
    "stressed": {"stress": 2.4},
    "stress": {"stress": 2.2},
    "stressful": {"stress": 2.2},
    "overwhelmed": {"stress": 2.5},
    "overwhelming": {"stress": 2.3},
    "exhausted": {"stress": 2.1, "sadness": 0.7},
    "exhausting": {"stress": 2.0},
    "tired": {"stress": 1.4, "sadness": 0.6},
    "burnout": {"stress": 2.5},
    "pressure": {"stress": 2.0},
    "pressured": {"stress": 2.1},
    "deadlines": {"stress": 2.0},
    "deadline": {"stress": 1.9},
    "workload": {"stress": 2.1},
    "hectic": {"stress": 1.9},
    "swamped": {"stress": 2.2},
    "stretched": {"stress": 1.6},
    "tense": {"stress": 1.9, "fear": 0.5},
    "restless": {"stress": 1.7, "fear": 0.6},
    "overthinking": {"stress": 2.0, "fear": 0.8},
    "insomnia": {"stress": 2.0},
    "headache": {"stress": 1.5},
    "exams": {"stress": 1.5},
    "exam": {"stress": 1.4},
}

# Opposite emotion attenuation when an emotion word is negated (e.g. "not happy").
NEGATION_REDIRECT: Dict[str, Dict[str, float]] = {
    "happiness": {"sadness": 1.25, "stress": 0.45},
    "sadness": {"happiness": 0.65},
    "anger": {"happiness": 0.45},
    "fear": {"happiness": 0.55},
    "stress": {"happiness": 0.55},
}


@dataclass(frozen=True)
class EmotionAnalysis:
    """Structured result from text emotion detection."""

    emotion: str
    label: str
    confidence: float
    scores: Dict[str, float]
    cues: List[str]

    def to_dict(self) -> Dict[str, object]:
        return {
            "emotion": self.emotion,
            "label": self.label,
            "confidence": self.confidence,
            "scores": self.scores,
            "cues": self.cues,
        }


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-z']+", text.lower())


def detect_text_emotion(text: str) -> EmotionAnalysis:
    """Analyze user text and classify its primary emotional state.

    Args:
        text: Raw user input message.

    Returns:
        EmotionAnalysis containing the primary emotion, display label,
        confidence (0.0 to 1.0), normalized per-emotion scores, and matched cues.
    """
    cleaned = (text or "").strip()
    if not cleaned:
        return EmotionAnalysis(
            emotion="neutral",
            label=EMOTION_LABELS["neutral"],
            confidence=1.0,
            scores={emotion: 0.0 for emotion in EMOTIONS},
            cues=[],
        )

    lowered = cleaned.lower()
    raw_scores: Dict[str, float] = {emotion: 0.0 for emotion in EMOTIONS}
    matched_cues: List[str] = []

    # 1. Phrase matching (captures multi-word emotional expressions)
    for phrase, weights in PHRASE_LEXICON.items():
        pattern = rf"\b{re.escape(phrase)}\b"
        if re.search(pattern, lowered):
            matched_cues.append(phrase)
            for emotion, weight in weights.items():
                raw_scores[emotion] += weight

    # 2. Token-level scoring with negation & intensifier windows
    tokens = _tokenize(cleaned)
    for idx, token in enumerate(tokens):
        base_weights = WORD_LEXICON.get(token)
        if not base_weights:
            continue

        window_start = max(0, idx - 3)
        preceding = tokens[window_start:idx]

        # Check negation within up to 3 preceding tokens
        negated = any(word in NEGATIONS or word.replace("'", "") in NEGATIONS for word in preceding)

        # Compute modifier multiplier from up to 2 preceding tokens
        multiplier = 1.0
        for mod in tokens[max(0, idx - 2):idx]:
            if mod in INTENSIFIERS:
                multiplier *= INTENSIFIERS[mod]
            elif mod in DOWNTONERS:
                multiplier *= DOWNTONERS[mod]

        if negated:
            matched_cues.append(f"not {token}")
            for emotion, weight in base_weights.items():
                redirects = NEGATION_REDIRECT.get(emotion, {})
                for target_emotion, factor in redirects.items():
                    raw_scores[target_emotion] += weight * factor
        else:
            matched_cues.append(token)
            for emotion, weight in base_weights.items():
                raw_scores[emotion] += weight * multiplier

    # 3. Punctuation emphasis gently amplifies the leading non-zero emotion
    exclamation_count = min(cleaned.count("!"), 3)
    total_signal = sum(raw_scores.values())

    if total_signal <= 0.0:
        return EmotionAnalysis(
            emotion="neutral",
            label=EMOTION_LABELS["neutral"],
            confidence=0.65,
            scores={emotion: 0.0 for emotion in EMOTIONS},
            cues=[],
        )

    if exclamation_count > 0:
        top_emotion = max(EMOTIONS, key=lambda e: raw_scores[e])
        raw_scores[top_emotion] *= 1.0 + (0.08 * exclamation_count)
        total_signal = sum(raw_scores.values())

    # Normalize scores into 0.0 - 1.0 distribution
    normalized: Dict[str, float] = {
        emotion: round(raw_scores[emotion] / total_signal, 3)
        for emotion in EMOTIONS
    }

    primary_emotion = max(EMOTIONS, key=lambda e: raw_scores[e])
    dominance = raw_scores[primary_emotion] / total_signal
    strength_bonus = min(raw_scores[primary_emotion] / 4.5, 1.0) * 0.25
    confidence = round(min(0.98, max(0.35, dominance * 0.75 + strength_bonus)), 2)

    # Deduplicate cues preserving order
    unique_cues = list(dict.fromkeys(matched_cues))[:6]

    return EmotionAnalysis(
        emotion=primary_emotion,
        label=EMOTION_LABELS[primary_emotion],
        confidence=confidence,
        scores=normalized,
        cues=unique_cues,
    )
