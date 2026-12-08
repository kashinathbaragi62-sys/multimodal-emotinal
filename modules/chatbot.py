"""Intelligent AI Emotional Support and Personal Guidance Assistant module.

Integrates Google Gemini API as the primary reasoning engine (preserving full
conversation context plus text & facial emotion signals as supplementary
context) and provides a structured problem-oriented guidance fallback when no
external Gemini API key is configured.
"""

from __future__ import annotations

import json
import os
import re
import ssl
import urllib.error
import urllib.request
from typing import Dict, List, Optional, Tuple

from modules.text_emotion import EmotionAnalysis

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"
GEMINI_FALLBACK_MODELS = (
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-flash-latest",
    "gemini-3.8-flash",
)

CRISIS_PATTERNS = (
    r"\bsuicid(e|al)\b",
    r"\bkill myself\b",
    r"\bend my life\b",
    r"\bwant to die\b",
    r"\bself[- ]?harm\b",
    r"\bhurt myself\b",
    r"\bno reason to live\b",
)

GEMINI_SYSTEM_INSTRUCTION = """You are Serene AI, an intelligent, warm, practical AI Emotional Support and Personal Guidance Assistant.

CORE PURPOSE:
- Understand the user's complete message, conversation history, and underlying real-world problem — do NOT merely echo or comfort the detected emotion.
- Determine whether the user needs emotional support, practical advice, step-by-step planning, decision-making help, or grounded motivation.
- Provide specialized, actionable support for:
  1) Student Life: exam stress, study planning, poor academic performance/backlogs, placement/interview/DSA prep, career confusion, college/hostel/professor/project issues, time management/procrastination, lack of motivation, confidence building.
  2) Personal Life: family conflict/expectations, friendship trouble, relationship difficulties, loneliness, financial/budget concerns, personal growth, tough decisions.

EMOTION CONTEXT RULES:
- Treat detected text emotion and webcam facial expression ONLY as supplementary context — never as a medical diagnosis and never overriding the true meaning of the user's words.
- If the message expresses happiness or a win even when a stress signal is detected (e.g., "I got placed, even though prep was stressful!"), celebrate the real meaning and acknowledge the journey naturally.
- Avoid generic motivational clichés, robotic empathy, or repeating breathing exercises unless the user is actively panicking.
- Use clear, simple, natural English with concrete examples tailored to their exact details.

RESPONSE STRUCTURE (use when giving advice/guidance; for casual greetings or pure celebration, reply warmly and naturally):
Understanding: <Acknowledge their actual situation and feelings in 1-2 natural sentences.>

Guidance: <Explain the realistic perspective and what approach helps here.>

Action Plan:
1. <Specific, practical step tailored to their problem>
2. <Specific, practical step tailored to their problem>
3. <Specific, practical step tailored to their problem>
(3 to 5 clear steps)

Follow-up: <Ask one thoughtful, relevant question to continue helping.>
"""

# Problem domains ordered from most specific to broader personal themes.
PROBLEM_RULES: List[Tuple[str, Tuple[str, ...]]] = [
    ("exam_stress", (
        "exam", "exams", "test", "tests", "midterm", "finals", "viva", "quiz",
        "board", "semester", "syllabus", "revision", "revise", "paper tomorrow",
    )),
    ("placement_prep", (
        "placement", "placements", "interview", "interviews", "dsa", "leetcode",
        "coding", "resume", "cv", "internship", "internships", "job", "jobs",
        "aptitude", "offer", "recruiter", "rejected", "rejection",
    )),
    ("academic_performance", (
        "fail", "failed", "failing", "backlog", "backlogs", "cgpa", "gpa",
        "grades", "grade", "marks", "score", "scores", "low marks", "results",
    )),
    ("study_planning", (
        "study plan", "timetable", "schedule", "chapters", "notes", "topics",
        "concentrate", "concentration", "memorize", "cant study", "can't study",
        "study", "studying",
    )),
    ("career_confusion", (
        "career", "future", "stream", "branch", "masters", "mba", "gate",
        "passion", "switch", "field", "path", "confused about life", "after graduation",
    )),
    ("college_problems", (
        "college", "university", "professor", "teacher", "lecturer", "faculty",
        "attendance", "assignment", "assignments", "project", "hostel", "roommate",
        "campus", "ragging", "classmates",
    )),
    ("time_management", (
        "procrastinate", "procrastinating", "procrastination", "time management",
        "deadline", "deadlines", "behind", "pending", "distracted", "phone",
        "scrolling", "balance", "routine", "sleep schedule",
    )),
    ("financial_concerns", (
        "money", "financial", "finance", "broke", "fees", "fee", "loan",
        "debt", "rent", "expenses", "budget", "afford", "stipend", "salary",
    )),
    ("family_problems", (
        "family", "parents", "mom", "mother", "dad", "father", "brother",
        "sister", "sibling", "home", "relatives", "expectations", "strict",
    )),
    ("relationship_difficulties", (
        "relationship", "partner", "boyfriend", "girlfriend", "breakup", "broke up",
        "ex", "dating", "trust", "ignoring me", "cheated", "love life",
    )),
    ("friendship_problems", (
        "friend", "friends", "friendship", "best friend", "left out", "group",
        "gossip", "toxic", "betrayed", "argument with friend",
    )),
    ("loneliness", (
        "lonely", "loneliness", "alone", "isolated", "no one", "nobody",
        "disconnected", "no friends", "invisible",
    )),
    ("decision_making", (
        "decide", "decision", "choice", "choices", "dilemma", "option", "options",
        "confused between", "should i", "stuck between",
    )),
    ("motivation_confidence", (
        "motivation", "motivated", "unmotivated", "confident", "confidence",
        "self doubt", "self-doubt", "imposter", "stage fear", "public speaking",
        "worthless", "not good enough", "give up",
    )),
]

POSITIVE_OUTCOME_CUES = (
    "placed", "selected", "passed", "cleared", "got the job", "got an offer",
    "won", "achieved", "proud", "grateful", "good news", "happy", "excited",
    "succeeded", "accepted", "promoted", "topped",
)


def get_active_ai_provider() -> str:
    """Report which AI backend provider is currently configured (never reveals keys)."""
    if (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip():
        return "gemini"
    if (os.getenv("OPENAI_API_KEY") or "").strip():
        return "openai"
    return "local_guidance"


def _contains_crisis_signal(text: str) -> bool:
    lowered = text.lower()
    return any(re.search(pattern, lowered) for pattern in CRISIS_PATTERNS)


def _build_face_context_note(
    text_emotion: str,
    face_emotion: Optional[Dict[str, object]],
) -> Tuple[str, str]:
    """Blend optional facial expression cues with text emotion safely."""
    if not face_emotion or not face_emotion.get("face_detected"):
        return text_emotion, ""

    face_name = str(face_emotion.get("emotion") or "neutral")
    face_conf = float(face_emotion.get("confidence") or 0.0)
    valid_emotions = {"happiness", "sadness", "anger", "fear", "stress", "neutral"}
    if face_name not in valid_emotions or face_conf < 0.5:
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
            "Even if you're putting on a brave smile on camera, it's completely okay to talk honestly about what feels hard.",
        )

    return text_emotion, ""


def _format_multimodal_context(
    emotion_result: EmotionAnalysis,
    face_emotion: Optional[Dict[str, object]],
) -> str:
    cues = ", ".join(emotion_result.cues) if emotion_result.cues else "none"
    parts = [
        f"Text Emotion Signal: {emotion_result.label} ({emotion_result.confidence:.0%}; cues: {cues})"
    ]
    if face_emotion and face_emotion.get("face_detected"):
        face_label = str(face_emotion.get("label") or "Neutral")
        face_conf = float(face_emotion.get("confidence") or 0.0)
        face_cues = ", ".join(str(c) for c in (face_emotion.get("cues") or [])) or "none"
        parts.append(
            f"Webcam Facial Signal: {face_label} ({face_conf:.0%}; cues: {face_cues})"
        )
    else:
        parts.append("Webcam Facial Signal: inactive or no face detected")
    return " | ".join(parts)


def _post_json(
    url: str,
    headers: Dict[str, str],
    payload: Dict[str, object],
    timeout: int = 18,
) -> Dict[str, object]:
    """POST JSON using stdlib urllib + OS default CA store (Windows & Linux safe)."""
    encoded = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=encoded, headers=headers, method="POST")
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _generate_via_gemini(
    message: str,
    emotion_result: EmotionAnalysis,
    history: Optional[List[Dict[str, str]]] = None,
    face_emotion: Optional[Dict[str, object]] = None,
) -> Optional[str]:
    """Call Google Gemini API when GEMINI_API_KEY or GOOGLE_API_KEY is configured."""
    api_key = (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip()
    if not api_key:
        return None

    configured_model = (os.getenv("GEMINI_MODEL") or DEFAULT_GEMINI_MODEL).strip()
    candidate_models = [configured_model] + [
        m for m in GEMINI_FALLBACK_MODELS if m != configured_model
    ]

    contents: List[Dict[str, object]] = []
    for item in (history or [])[-10:]:
        role = item.get("role")
        content = (item.get("content") or "").strip()
        if not content:
            continue
        gemini_role = "model" if role == "assistant" else "user"
        contents.append({"role": gemini_role, "parts": [{"text": content}]})

    context_line = _format_multimodal_context(emotion_result, face_emotion)
    enriched_user_prompt = (
        f"[Supplementary Emotion Context — NOT a diagnosis: {context_line}]\n\n"
        f"User message: {message}"
    )
    contents.append({"role": "user", "parts": [{"text": enriched_user_prompt}]})

    payload: Dict[str, object] = {
        "system_instruction": {"parts": [{"text": GEMINI_SYSTEM_INSTRUCTION}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.65,
            "topP": 0.9,
            "maxOutputTokens": 1024,
        },
    }

    for model in candidate_models:
        endpoint = (
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        )
        try:
            data = _post_json(
                endpoint,
                headers={
                    "Content-Type": "application/json",
                    "x-goog-api-key": api_key,
                },
                payload=payload,
                timeout=18,
            )
            candidates = data.get("candidates") or []
            if not candidates:
                return None
            parts = (candidates[0].get("content") or {}).get("parts") or []
            text_chunks = [
                p.get("text", "")
                for p in parts
                if isinstance(p, dict) and p.get("text") and not p.get("thought")
            ]
            reply = "\n".join(text_chunks).strip()
            return reply or None
        except urllib.error.HTTPError as exc:
            if exc.code in (404, 429, 500, 502, 503, 504):
                continue
            return None
        except Exception:
            continue

    return None


def _generate_via_openai(
    message: str,
    emotion_result: EmotionAnalysis,
    history: Optional[List[Dict[str, str]]] = None,
    face_emotion: Optional[Dict[str, object]] = None,
) -> Optional[str]:
    """Optional OpenAI-compatible fallback if OPENAI_API_KEY is configured."""
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        return None

    base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    context_line = _format_multimodal_context(emotion_result, face_emotion)

    messages = [{"role": "system", "content": GEMINI_SYSTEM_INSTRUCTION}]
    for item in (history or [])[-8:]:
        role = item.get("role")
        content = (item.get("content") or "").strip()
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content})
    messages.append(
        {
            "role": "user",
            "content": f"[Supplementary Emotion Context: {context_line}]\n\nUser message: {message}",
        }
    )

    try:
        data = _post_json(
            f"{base_url}/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            payload={"model": model, "messages": messages, "temperature": 0.65, "max_tokens": 600},
            timeout=15,
        )
        return data["choices"][0]["message"]["content"].strip()
    except Exception:
        return None


def _detect_problem_domain(message: str, history: Optional[List[Dict[str, str]]] = None) -> str:
    """Identify the primary student or personal-life problem domain from text + history."""
    lowered = message.lower()

    # Check if text celebrates a positive outcome even if stress words appear ("placed after stressful prep")
    has_positive = any(re.search(rf"\b{re.escape(cue)}\b", lowered) for cue in POSITIVE_OUTCOME_CUES)
    if has_positive and not any(w in lowered for w in ("not happy", "not proud", "failed", "rejected")):
        # If there's no active problem request ("should i", "how to", "help"), treat as positive share
        if not any(w in lowered for w in ("but ", "however", "confused", "worried", "problem", "how do i", "what should")):
            return "positive_achievement"

    for domain, keywords in PROBLEM_RULES:
        for kw in keywords:
            if re.search(rf"\b{re.escape(kw)}\b", lowered):
                return domain

    # Check recent user turns for follow-up continuity
    for item in reversed(history or []):
        if item.get("role") == "user":
            prev_text = (item.get("content") or "").lower()
            for domain, keywords in PROBLEM_RULES:
                if any(re.search(rf"\b{re.escape(kw)}\b", prev_text) for kw in keywords):
                    return domain
            break

    return "general_guidance"


def _extract_urgency(message: str) -> bool:
    lowered = message.lower()
    return any(w in lowered for w in ("tomorrow", "tonight", "today", "hours", "right now", "urgent", "morning"))


def _build_structured_reply(
    understanding: str,
    guidance: str,
    steps: List[str],
    follow_up: str,
) -> str:
    numbered = "\n".join(f"{idx}. {step}" for idx, step in enumerate(steps, start=1))
    return (
        f"Understanding: {understanding}\n\n"
        f"Guidance: {guidance}\n\n"
        f"Action Plan:\n{numbered}\n\n"
        f"Follow-up: {follow_up}"
    )


def _generate_contextual_guidance(
    message: str,
    emotion_result: EmotionAnalysis,
    effective_emotion: str,
    face_note: str,
    history: Optional[List[Dict[str, str]]] = None,
) -> str:
    """Dynamic, problem-focused structured fallback when no Gemini key is set."""
    domain = _detect_problem_domain(message, history=history)
    urgent = _extract_urgency(message)
    lowered = message.lower()
    prior_turns = len([m for m in (history or []) if m.get("role") == "user"])

    # Handle brief check-in with facial tension detected
    if face_note and len(message.split()) <= 7 and domain == "general_guidance":
        return _build_structured_reply(
            understanding=f"{face_note} Even a short message can hide a lot going on underneath.",
            guidance="You do not have to explain everything perfectly—starting with whatever feels heaviest right now makes it much easier to sort through together.",
            steps=[
                "Pick one word or short phrase for what is weighing on you (for example: exams, family, work, or feeling drained).",
                "Separate what needs action today from what can wait until tomorrow.",
                "Tell me the specific situation so we can map out practical options step by step.",
            ],
            follow_up="Is what's weighing on you right now related to studies, career/work, or something personal?",
        )

    if domain == "positive_achievement":
        mixed_stress_note = (
            " Even though the journey involved real pressure, you followed through and earned this moment."
            if emotion_result.emotion in ("stress", "fear")
            else ""
        )
        return _build_structured_reply(
            understanding=f"That sounds like a genuinely meaningful win.{mixed_stress_note}",
            guidance="Taking time to recognize progress helps lock in confidence and prevents burnout from making every milestone feel invisible.",
            steps=[
                "Write down 2 specific habits or efforts that helped you reach this result so you can repeat them later.",
                "Share the good news with one person who supported you along the way.",
                "Give yourself guilt-free rest before jumping straight into the next big target.",
            ],
            follow_up="What part of this milestone are you proudest of, and what is your next goal from here?",
        )

    if domain == "exam_stress":
        if urgent:
            return _build_structured_reply(
                understanding=f"{face_note + ' ' if face_note else ''}Facing an exam on a tight deadline naturally triggers pressure—when time is short, trying to master every detail at once backfires.",
                guidance="Right before an exam, your highest return comes from selective revision of high-weight topics and active recall rather than passive rereading.",
                steps=[
                    "Spend 10 minutes listing the top 3–4 chapters or past-paper questions most likely to appear.",
                    "Study in focused 35-minute blocks with a 5-minute break—solve or write answers out loud instead of just reading notes.",
                    "Stop cramming at least 45 minutes before bed so sleep can consolidate what you already reviewed.",
                    "In the exam hall, answer the questions you know fastest first to build momentum before tackling harder ones.",
                ],
                follow_up="Which subject is your exam on, and how many hours of realistic study time do you have left?",
            )
        return _build_structured_reply(
            understanding=f"{face_note + ' ' if face_note else ''}Exam stress usually builds up when the syllabus feels huge and unorganized.",
            guidance="Turning a vague pile of chapters into a concrete 5-day or weekly revision checklist immediately lowers anxiety because your brain sees a clear finish line.",
            steps=[
                "Divide your syllabus into three buckets: High-Weight/Easy, High-Weight/Hard, and Low-Weight.",
                "Schedule two 50-minute focus blocks per day dedicated solely to practicing past questions or derivations.",
                "Keep a 'mistake notebook' for formulas or concepts you repeatedly miss and review it every night for 15 minutes.",
                "Protect 7 hours of sleep—memory recall drops sharply when you study exhausted.",
            ],
            follow_up="Which topic or subject is giving you the toughest time right now so we can sketch a revision plan for it?",
        )

    if domain == "placement_prep":
        if "reject" in lowered:
            return _build_structured_reply(
                understanding="Getting rejected in interviews or placements stings, especially after putting in weeks of preparation.",
                guidance="Placement outcomes have real noise and timing luck—one rejection measures fit on a single day, not your overall engineering capability.",
                steps=[
                    "Write down the exact round where you got stuck (aptitude, DSA coding, or HR/project explanation) while it is still fresh.",
                    "Fix one targeted gap over the next 48 hours—for example, solve 5 medium problems on the topic you missed or refine your 90-second project pitch.",
                    "Ask a peer or senior for a 20-minute mock interview focused strictly on your weak round.",
                    "Keep applying consistently so your confidence never depends on a single company.",
                ],
                follow_up="Which stage of the interview process felt hardest for you—coding/DSA, core concepts, or explaining your projects?",
            )
        return _build_structured_reply(
            understanding=f"{face_note + ' ' if face_note else ''}Preparing for placements while juggling college work can easily make you feel behind everyone else.",
            guidance="Consistent depth in core DSA patterns, 1–2 solid projects you can defend thoroughly, and mock interviews beat trying to memorize 500 random problems.",
            steps=[
                "Focus on core DSA patterns first (Arrays/Hashing, Two Pointers, Sliding Window, Trees, Graphs, DP basics)—2 quality problems a day beats 10 rushed ones.",
                "Prepare a crisp 2-minute explanation for each resume project: problem solved, architecture, your exact contribution, and one challenge you fixed.",
                "Review OS, DBMS, OOPs, and SQL fundamentals 30 minutes daily using short notes.",
                "Do at least one timed mock test or peer interview every weekend to normalize time pressure.",
            ],
            follow_up="Are you targeting software/coding roles, core roles, or analytics—and what timeline do you have before drives start?",
        )

    if domain == "academic_performance":
        return _build_structured_reply(
            understanding=f"{face_note + ' ' if face_note else ''}Seeing low marks or backlogs after trying—or realizing a semester slipped away—can hit your confidence hard.",
            guidance="Grades reflect a past strategy or circumstance, not a permanent limit. Most academic turnarounds start by diagnosing *how* marks were lost rather than just studying longer.",
            steps=[
                "Audit your last exam honestly: did you lose marks from missing syllabus coverage, weak conceptual clarity, or poor exam time management?",
                "Talk to your professor or TA during office hours with 2–3 specific questions—showing initiative changes how faculty support you.",
                "Set a realistic semester recovery goal (e.g., clearing a backlog or raising internals by 15%) instead of comparing yourself to top rankers.",
                "Build a weekly accountability check with one reliable classmate to compare notes and solve weekly problem sets.",
            ],
            follow_up="Which specific subject or exam pulled your score down, and was it understanding the material or exam-day execution?",
        )

    if domain == "study_planning":
        return _build_structured_reply(
            understanding="Struggling to organize your study plan or focus usually comes from starting a session without knowing the exact task.",
            guidance="A good study plan schedules concrete outputs (e.g., 'solve 10 integrals' or 'summarize Chapter 3') rather than vague hours like 'study physics.'",
            steps=[
                "Pick just 2 priority subjects per day—switching between 5 subjects kills deep focus.",
                "Use 45-minute study blocks with your phone in another room, followed by a 10-minute screen-free break.",
                "End every session by writing a 3-bullet summary from memory without looking at the textbook.",
                "Keep Sundays (or one evening) as a catch-up buffer so falling behind one day does not ruin the whole week.",
            ],
            follow_up="What subjects or deadlines are you currently trying to fit into your week?",
        )

    if domain == "career_confusion":
        return _build_structured_reply(
            understanding="Feeling unsure about your career direction is very common—especially when everyone around you seems to have a clear path.",
            guidance="Career clarity rarely comes from overthinking alone; it comes from low-cost experiments where you test real work for 2–3 weeks.",
            steps=[
                "List 2–3 paths you are considering (e.g., software development, data/AI, higher studies, product/management).",
                "Spend 10 hours over two weeks doing one hands-on mini-project or mock task in your top option to see if you enjoy the daily work.",
                "Message 2 alumni or seniors working in those roles and ask what their actual day-to-day looks like and what they wish they knew earlier.",
                "Commit to one primary direction for the next 90 days—progress builds clarity far faster than staying undecided.",
            ],
            follow_up="Which two career paths are you currently torn between, and what attracts or worries you about each?",
        )

    if domain == "college_problems":
        return _build_structured_reply(
            understanding=f"{face_note + ' ' if face_note else ''}College stress isn't just about classes—hostel friction, group project freeloaders, or tough professors can drain your energy every day.",
            guidance="Handling college friction works best when you address concrete logistics early and protect a small daily routine outside campus politics.",
            steps=[
                "Pinpoint the exact issue (attendance shortage, project teamwork, hostel environment, or faculty communication) and write down the facts calmly.",
                "For group projects or roommate conflicts, state clear expectations early ('Here is what I will finish by Friday—which part are you taking?').",
                "For attendance or academic disputes, bring documented work and speak politely in person before deadlines pass.",
                "Create one quiet study spot outside your room (library or café) if your living space is noisy or tense.",
            ],
            follow_up="Is this issue mainly with coursework/professors, project teammates, or your living situation?",
        )

    if domain == "time_management":
        return _build_structured_reply(
            understanding="Procrastination and missed deadlines are rarely laziness—most of the time your brain avoids tasks that feel huge, boring, or scary to fail at.",
            guidance="You don't need perfect willpower; you need to shrink the starting friction so getting started feels almost effortless.",
            steps=[
                "Shrink your next task to a tiny 10-minute starter step (e.g., 'create the project folder and write 5 lines', not 'finish assignment').",
                "Put distracting apps behind Friction—log out or leave your phone across the room during your first 40-minute sprint.",
                "Pick your Top 3 'Must-Win' tasks each morning and ignore secondary chores until those are done.",
                "Schedule your hardest mental work during your natural peak-energy hours.",
            ],
            follow_up="What is the single deadline or task you have been putting off the most today?",
        )

    if domain == "financial_concerns":
        return _build_structured_reply(
            understanding="Financial pressure creates constant background anxiety because money affects daily choices, studies, and peace of mind.",
            guidance="Even when income is tight, gaining exact visibility over numbers reduces panic and shows you which levers you can pull right now.",
            steps=[
                "Write down your exact monthly essentials (rent, food, fees, travel) versus discretionary spending—clarity beats guessing.",
                "Identify any immediate relief options: student fee installment plans, campus scholarships, emergency grants, or part-time tutoring/freelance skills.",
                "Pause non-essential subscriptions or impulse buys for 30 days to build a small safety buffer.",
                "If family money pressure is involved, plan one calm, honest conversation around realistic budgets rather than carrying silent guilt.",
            ],
            follow_up="Is your main worry covering immediate expenses/fees, managing debt, or increasing your monthly income?",
        )

    if domain == "family_problems":
        return _build_structured_reply(
            understanding=f"{face_note + ' ' if face_note else ''}Family tension and heavy parental expectations hurt deeply because you care about your family while still needing space to be yourself.",
            guidance="You may not be able to change your parents' mindset overnight, so focus on calm communication, clear boundaries, and protecting your emotional steadiness.",
            steps=[
                "Avoid having serious discussions right in the middle of an argument—wait until emotions cool down before explaining your side.",
                "Use calm 'I' statements ('I feel overwhelmed when...' instead of 'You never listen') so they feel less defensive.",
                "When disagreements are about career or grades, come prepared with a concrete plan showing responsibility rather than just pushing back.",
                "Take short physical breaks (a walk or quiet time in your room) when home tension spikes.",
            ],
            follow_up="Is the tension mostly about career/academic expectations, personal freedom, or a recent argument at home?",
        )

    if domain == "relationship_difficulties":
        return _build_structured_reply(
            understanding=f"{face_note + ' ' if face_note else ''}Relationship conflict or heartbreak takes over your focus and makes everything else feel heavier.",
            guidance="Healthy relationships rely on honest two-way effort and respect—clarity comes from observing actions consistently, not decoding mixed signals late at night.",
            steps=[
                "Give yourself 24 hours before sending emotional or angry texts you might regret.",
                "Identify what you specifically need right now (an honest talk, space, or closure) and state it directly without blame.",
                "Lean on a trusted friend or routine outside the relationship so one person's mood doesn't control your entire day.",
                "If you're going through a breakup, mute social media updates temporarily to give your mind room to heal.",
            ],
            follow_up="Are you trying to resolve an ongoing conflict together, or deciding whether it is healthier to step back?",
        )

    if domain == "friendship_problems":
        return _build_structured_reply(
            understanding=f"{face_note + ' ' if face_note else ''}Feeling left out, betrayed, or drained by friends hurts because friendships are supposed to be where you feel safe.",
            guidance="Notice which friends leave you feeling respected versus anxious or used—real friendships can survive an honest conversation about boundaries.",
            steps=[
                "Check whether this was a one-time misunderstanding or a repeated pattern of disrespect.",
                "If the friendship matters, raise the issue privately and calmly ('When X happened, I felt sidelined').",
                "If someone repeatedly ignores your boundaries or gossips, invest more energy in clubs, study groups, or hobbies where you can meet supportive peers.",
            ],
            follow_up="Do you want advice on how to bring this up with them directly, or on creating healthy distance?",
        )

    if domain == "loneliness":
        return _build_structured_reply(
            understanding=f"{face_note + ' ' if face_note else ''}Feeling lonely—even when surrounded by people in classes or online—is genuinely exhausting.",
            guidance="Loneliness fades through small, repeated shared moments rather than waiting to suddenly find a best friend overnight.",
            steps=[
                "Reach out to one familiar person today with a simple, low-pressure message ('Hey, how has your week been?').",
                "Spend 1–2 hours around people in structured spaces—a library study table, campus club, gym, or volunteer group—where conversation happens naturally.",
                "Cut back on passive late-night social scrolling, which tends to amplify isolation.",
            ],
            follow_up="Has this loneliness been building up after moving/changing routines, or do you feel disconnected from people already around you?",
        )

    if domain == "decision_making":
        return _build_structured_reply(
            understanding="Being stuck between major choices creates mental fatigue because every option feels like closing another door.",
            guidance="Most decisions become clear when you test them against your actual priorities and remember which choices are reversible.",
            steps=[
                "Write down your top options side by side with 3 columns: Best Realistic Outcome, Worst Downside, and Can I Pivot Later?.",
                "Score each option against your top two personal priorities right now (growth, stability, peace of mind, or finances).",
                "Set a clear decision deadline—say 48 hours—so indecision stops draining your focus.",
            ],
            follow_up="What are the specific options you are weighing right now, and which downside scares you the most?",
        )

    if domain == "motivation_confidence":
        return _build_structured_reply(
            understanding=f"{face_note + ' ' if face_note else ''}Self-doubt and low motivation often show up when your goals feel huge compared to how drained you feel today.",
            guidance="Confidence is built through small, kept promises to yourself—action creates motivation far more reliably than waiting to 'feel ready.'",
            steps=[
                "Stop measuring yourself against everyone else's highlight reel; compare yourself only to where you were a month ago.",
                "Choose one tiny, achievable task you can complete in 15 minutes today and mark it done.",
                "Replace harsh self-talk ('I'm bad at this') with specific skill language ('I haven't practiced this topic enough yet').",
            ],
            follow_up="In which area—studies, speaking up, interviews, or personal goals—does your confidence drop the most?",
        )

    # General problem-understanding fallback (also adapts across follow-up turns)
    if prior_turns > 0:
        return _build_structured_reply(
            understanding=f"{face_note + ' ' if face_note else ''}Thank you for sharing more context—building a clear picture helps us move from feeling stuck to taking real action.",
            guidance="Let's narrow this down to what is within your control over the next 24 to 48 hours.",
            steps=[
                "Identify the single biggest stressor or obstacle inside what you just described.",
                "Write down one realistic action you can take today, even if it only solves 20% of the issue.",
                "Decide whether you need someone's help, a conversation, or uninterrupted focus time to move it forward.",
            ],
            follow_up="Which part of this situation feels most urgent for you to solve first?",
        )

    return _build_structured_reply(
        understanding=f"{face_note + ' ' if face_note else ''}I'm here to help you think through whatever is on your mind—whether it is college, career pressure, relationships, or a tough decision.",
        guidance="Instead of trying to carry everything mentally at once, breaking the problem into clear parts makes practical solutions much easier to spot.",
        steps=[
            "Share the specific situation in plain words (what happened and why it is bothering you right now).",
            "Mention what outcome you are hoping for or what decision you need to make.",
            "From there, we can build a concrete step-by-step action plan together.",
        ],
        follow_up="What specific situation—academic, career, or personal—would you like help working through right now?",
    )


def generate_supportive_response(
    message: str,
    emotion_result: EmotionAnalysis,
    history: Optional[List[Dict[str, str]]] = None,
    face_emotion: Optional[Dict[str, object]] = None,
) -> Dict[str, str]:
    """Generate a problem-aware, supportive response using Gemini API or contextual fallback.

    Args:
        message: User's input text.
        emotion_result: Output from detect_text_emotion().
        history: Prior conversation turns for multi-turn context.
        face_emotion: Optional latest facial expression reading from webcam.

    Returns:
        Dictionary with `reply`, `tip`, `source`, and `effective_emotion`.
    """
    if _contains_crisis_signal(message):
        return {
            "reply": (
                "Understanding: I hear how much pain you are carrying right now, and your safety matters more than anything else.\n\n"
                "Guidance: Please don't try to sit through this alone—reaching out to trained crisis support or someone physically near you right now can give you immediate care.\n\n"
                "Action Plan:\n"
                "1. Call or text 988 (US & Canada Suicide & Crisis Lifeline) or text HOME to 741741.\n"
                "2. If outside North America, visit findahelpline.com or call your local emergency number immediately.\n"
                "3. Message or call one trusted friend, family member, or counselor to let them know you need support right now.\n\n"
                "Follow-up: Is there someone safe near you that you can reach out to right now?"
            ),
            "tip": "Free, confidential crisis support is available 24/7 at findahelpline.com.",
            "source": "safety_protocol",
            "effective_emotion": emotion_result.emotion,
        }

    effective_emotion, face_note = _build_face_context_note(
        emotion_result.emotion,
        face_emotion,
    )

    gemini_reply = _generate_via_gemini(
        message,
        emotion_result,
        history=history,
        face_emotion=face_emotion,
    )
    if gemini_reply:
        return {
            "reply": gemini_reply,
            "tip": "",
            "source": "gemini_api",
            "effective_emotion": effective_emotion,
        }

    openai_reply = _generate_via_openai(
        message,
        emotion_result,
        history=history,
        face_emotion=face_emotion,
    )
    if openai_reply:
        return {
            "reply": openai_reply,
            "tip": "",
            "source": "openai_api",
            "effective_emotion": effective_emotion,
        }

    contextual_reply = _generate_contextual_guidance(
        message,
        emotion_result,
        effective_emotion,
        face_note,
        history=history,
    )
    return {
        "reply": contextual_reply,
        "tip": "",
        "source": "contextual_guidance_fallback",
        "effective_emotion": effective_emotion,
    }
