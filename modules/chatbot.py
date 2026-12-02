"""Supportive response generation module for Serene.

Generates compassionate, emotion-aware replies tailored to the detected
emotional state, conversation context, and safety cues. Optionally upgrades
to an external OpenAI-compatible API if OPENAI_API_KEY is configured in the
environment.
"""

from __future__ import annotations

import os
import re
from typing import Dict, List, Optional

import requests

from modules.text_emotion import EmotionAnalysis

CRISIS_PATTERNS = (
    r"\bsuicid(e|al)\b",
    r"\bkill myself\b",
    r"\bend my life\b",
    r"\bwant to die\b",
    r"\bself[- ]?harm\b",
    r"\bhurt myself\b",
    r"\bno reason to live\b",
)

TOPIC_PATTERNS: Dict[str, tuple[str, ...]] = {
    "sleep": ("sleep", "insomnia", "night", "awake", "tired", "exhausted"),
    "work_study": ("work", "job", "boss", "deadline", "deadlines", "exam", "exams", "school", "study", "workload"),
    "relationships": ("friend", "friends", "family", "partner", "mom", "dad", "relationship", "argument", "fight"),
    "loneliness": ("alone", "lonely", "isolated", "nobody", "no one"),
}

TOPIC_NUDGES: Dict[str, str] = {
    "sleep": "When rest is hard to come by, everything feels heavier.",
    "work_study": "Performance pressure and deadlines can make it feel like you're never allowed to pause.",
    "relationships": "Navigating tension or hurt with people close to us takes a real emotional toll.",
    "loneliness": "Carrying heavy feelings by yourself can make the quiet feel even louder.",
}

EMOTION_RESPONSES: Dict[str, List[str]] = {
    "happiness": [
        "It's wonderful to hear that warmth in your message. Holding space for good moments matters just as much as navigating hard ones—what part of this brought you the biggest smile?",
        "I'm genuinely glad things are feeling brighter right now. Savoring moments like this helps build resilience—would you like to share what made today feel so good?",
        "That sounds really uplifting. Taking a moment to appreciate what went well can anchor that positive energy—what are you feeling most proud or grateful for right now?",
    ],
    "sadness": [
        "I'm really sorry you're carrying this heaviness right now. You don't have to rush to feel better or pretend everything is fine—I'm here to listen if you want to let more of it out.",
        "That sounds deeply draining, and it makes complete sense that you're feeling low. Be gentle with yourself today; even small acts of care count. What feels heaviest on your heart right now?",
        "Thank you for trusting me with how low things feel. Sadness can feel isolating, even when you're trying to push through. Would you like to talk through what brought this on, or just take a quiet pause together?",
    ],
    "anger": [
        "It sounds like something really crossed a line, and it's completely understandable to feel angry and frustrated. Your feelings are valid—what happened that triggered this most strongly?",
        "Hearing how frustrating that was, I can understand why your patience is wearing thin. You deserve a safe place to vent without judgment. Do you want to unpack what feels most unfair right now?",
        "Anger often shows up when our boundaries or values feel ignored. Before carrying it all alone, let's slow down for one breath—what part of the situation is bothering you the most?",
    ],
    "fear": [
        "Feeling afraid or on edge can make your mind race toward worst-case scenarios. Right here in this moment, you are safe to take one slow breath. What worry is standing out loudest right now?",
        "It takes courage to admit when you're scared or anxious. When fear feels overwhelming, grounding in what's right in front of you can help—would you like to try naming what you can control today versus what can wait?",
        "I hear how unsettling and scary this feels. You don't have to face every 'what if' all at once—let's take it piece by piece together. What is the main thing making you feel uneasy?",
    ],
    "stress": [
        "It sounds like there's a lot weighing on your shoulders right now. You don't have to solve everything in this single moment—what is just one small thing we could take off your mental plate first?",
        "Being stretched thin and under constant pressure is exhausting. Let's pause the rush for a second: drop your shoulders, take a slow exhale, and tell me what's creating the biggest pressure right now.",
        "When demands pile up, feeling overwhelmed is a natural signal that you've been carrying too much for too long. Want to list what's on your mind so we can sort through it one step at a time?",
    ],
    "neutral": [
        "I'm here and listening. Sometimes it helps just to put thoughts into words without filtering them—how has your day been feeling beneath the surface?",
        "Thank you for checking in. Whether today feels steady, busy, or a little unclear, we can go at whatever pace feels right for you. What's on your mind right now?",
        "I'm glad you're here. Take a moment to check in with yourself—is there anything weighing on you, or something you'd like to reflect on together?",
    ],
}

GROUNDING_TIPS: Dict[str, str] = {
    "fear": "Grounding idea: Name 3 steady things you can see around you right now and take one slow exhale.",
    "stress": "Gentle reset: Try unclenching your jaw, dropping your shoulders, and focusing on just the next 15 minutes.",
    "anger": "Cool-down cue: A slow 4-second inhale and 6-second exhale can give your nervous system space before deciding your next move.",
    "sadness": "Kind reminder: You don't need to fix everything today—one glass of water or five minutes of rest is enough for this moment.",
}


def _contains_crisis_signal(text: str) -> bool:
    lowered = text.lower()
    return any(re.search(pattern, lowered) for pattern in CRISIS_PATTERNS)


def _detect_topic_nudge(text: str) -> Optional[str]:
    tokens = set(re.findall(r"[a-z']+", text.lower()))
    for topic, keywords in TOPIC_PATTERNS.items():
        if any(kw in tokens for kw in keywords):
            return TOPIC_NUDGES[topic]
    return None


def _select_non_repeating_reply(
    emotion: str,
    history: Optional[List[Dict[str, str]]] = None,
) -> str:
    candidates = EMOTION_RESPONSES.get(emotion, EMOTION_RESPONSES["neutral"])
    recent_ai_messages = {
        (item.get("content") or "").strip()
        for item in (history or [])
        if item.get("role") == "assistant"
    }

    for candidate in candidates:
        if not any(candidate[:50] in prev for prev in recent_ai_messages):
            return candidate

    turn_index = len(history or []) % len(candidates)
    return candidates[turn_index]


def _generate_via_openai(
    message: str,
    emotion_result: EmotionAnalysis,
    history: Optional[List[Dict[str, str]]] = None,
    face_emotion: Optional[Dict[str, object]] = None,
) -> Optional[str]:
    """Optional external LLM enhancement when OPENAI_API_KEY is configured."""
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        return None

    base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    face_context = ""
    if face_emotion and face_emotion.get("face_detected"):
        face_label = face_emotion.get("label", "Neutral")
        face_conf = float(face_emotion.get("confidence") or 0.0)
        face_context = f" Detected webcam facial cue: {face_label} (confidence: {face_conf:.0%})."

    system_prompt = (
        "You are Serene, a warm, empathetic, non-judgmental emotional support companion. "
        f"Detected user text emotion: {emotion_result.label} "
        f"(confidence: {emotion_result.confidence:.0%})."
        f"{face_context} "
        "Validate the user's feelings concisely in 2-4 supportive sentences, ask one gentle "
        "open-ended follow-up question, and avoid clinical diagnoses."
    )

    messages = [{"role": "system", "content": system_prompt}]
    for item in (history or [])[-6:]:
        role = item.get("role")
        content = (item.get("content") or "").strip()
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": message})

    try:
        resp = requests.post(
            f"{base_url}/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={"model": model, "messages": messages, "temperature": 0.7, "max_tokens": 220},
            timeout=12,
        )
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"].strip()
    except Exception:
        return None


def _build_face_context_note(
    text_emotion: str,
    face_emotion: Optional[Dict[str, object]],
) -> tuple[str, str]:
    """Blend optional facial expression cues with text emotion safely."""
    if not face_emotion or not face_emotion.get("face_detected"):
        return text_emotion, ""

    face_name = str(face_emotion.get("emotion") or "neutral")
    face_conf = float(face_emotion.get("confidence") or 0.0)
    if face_name not in EMOTION_RESPONSES or face_conf < 0.5:
        return text_emotion, ""

    if text_emotion == "neutral" and face_name != "neutral":
        notes = {
            "happiness": "I also notice a warm smile on camera.",
            "stress": "Even though your message was brief, I notice some tension on camera.",
            "fear": "Your expression on camera looks a bit uneasy or tense.",
            "sadness": "You seem a little quiet or weighed down on camera.",
        }
        return face_name, notes.get(face_name, "")

    if text_emotion in ("sadness", "stress", "fear", "anger") and face_name == "happiness":
        return (
            text_emotion,
            "Even if you're putting on a brave smile, it's completely okay to acknowledge what feels hard.",
        )

    return text_emotion, ""


def generate_supportive_response(
    message: str,
    emotion_result: EmotionAnalysis,
    history: Optional[List[Dict[str, str]]] = None,
    face_emotion: Optional[Dict[str, object]] = None,
) -> Dict[str, str]:
    """Generate a supportive, context-aware reply for the user's message.

    Args:
        message: User's input text.
        emotion_result: Output from detect_text_emotion().
        history: Prior conversation turns to avoid repetitive replies.
        face_emotion: Optional latest facial expression reading from webcam.

    Returns:
        Dictionary with `reply`, `tip`, `source`, and `effective_emotion`.
    """
    if _contains_crisis_signal(message):
        return {
            "reply": (
                "I hear how much pain you are in right now, and I care about your safety. "
                "Please reach out to someone who can support you immediately—if you are in the US or Canada, "
                "call or text 988 (Suicide & Crisis Lifeline), text HOME to 741741, or contact your local "
                "emergency services or a trusted person near you right away. You do not have to go through this alone."
            ),
            "tip": "If you are outside North America, please contact your local emergency number or visit findahelpline.com for free, confidential support.",
            "source": "safety_protocol",
            "effective_emotion": emotion_result.emotion,
        }

    effective_emotion, face_note = _build_face_context_note(
        emotion_result.emotion,
        face_emotion,
    )

    llm_reply = _generate_via_openai(
        message,
        emotion_result,
        history=history,
        face_emotion=face_emotion,
    )
    if llm_reply:
        return {
            "reply": llm_reply,
            "tip": GROUNDING_TIPS.get(effective_emotion, ""),
            "source": "openai_api",
            "effective_emotion": effective_emotion,
        }

    core_reply = _select_non_repeating_reply(effective_emotion, history=history)
    topic_nudge = _detect_topic_nudge(message)

    parts = [part for part in (face_note, topic_nudge, core_reply) if part]
    full_reply = " ".join(parts)

    show_tip = emotion_result.confidence >= 0.5 or effective_emotion != "neutral"
    tip = GROUNDING_TIPS.get(effective_emotion, "") if show_tip else ""

    return {
        "reply": full_reply,
        "tip": tip,
        "source": "adaptive_support_engine",
        "effective_emotion": effective_emotion,
    }
