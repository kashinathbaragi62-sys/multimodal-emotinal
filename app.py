import os
from pathlib import Path

from flask import Flask, jsonify, render_template, request

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    env_path = Path(__file__).resolve().parent / ".env"
    if env_path.is_file():
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val

from modules.chatbot import generate_supportive_response, get_active_ai_provider
from modules.face_emotion import analyze_facial_expression
from modules.text_emotion import detect_text_emotion

app = Flask(__name__)


@app.route("/")
def index():
    """Render the main Emotional Support Chatbot homepage."""
    return render_template("index.html")


@app.route("/chat")
def chat():
    """Render the interactive multimodal chat workspace."""
    return render_template("chat.html")


@app.route("/api/chat", methods=["POST"])
def api_chat():
    """Detect emotion from user text (and optional face cues) and return a supportive reply."""
    payload = request.get_json(silent=True) or {}
    message = payload.get("message", "")

    if not isinstance(message, str) or not message.strip():
        return jsonify({"error": "Please enter a non-empty message."}), 400

    cleaned_message = message.strip()
    if len(cleaned_message) > 2000:
        return jsonify({"error": "Message must be 2000 characters or fewer."}), 400

    history = payload.get("history", [])
    if not isinstance(history, list):
        history = []

    face_emotion = payload.get("face_emotion")
    if not isinstance(face_emotion, dict):
        face_emotion = None

    input_mode = payload.get("input_mode", "text")
    if input_mode not in ("text", "voice"):
        input_mode = "text"

    emotion_result = detect_text_emotion(cleaned_message)
    support = generate_supportive_response(
        cleaned_message,
        emotion_result,
        history=history,
        face_emotion=face_emotion,
    )

    return jsonify(
        {
            "reply": support["reply"],
            "tip": support["tip"],
            "source": support["source"],
            "emotion": emotion_result.to_dict(),
            "multimodal": {
                "effective_emotion": support["effective_emotion"],
                "input_mode": input_mode,
                "face_used": bool(face_emotion and face_emotion.get("face_detected")),
            },
        }
    )


@app.route("/api/analyze-face", methods=["POST"])
def api_analyze_face():
    """Analyze a base64-encoded webcam frame for facial expression cues."""
    payload = request.get_json(silent=True) or {}
    image_data = payload.get("image", "")

    if not isinstance(image_data, str) or not image_data.strip():
        return jsonify({"error": "Missing webcam image payload."}), 400

    try:
        result = analyze_facial_expression(image_data)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    return jsonify(result.to_dict())


@app.route("/health")
def health():
    """Basic health and AI provider status check endpoint."""
    provider = get_active_ai_provider()
    return jsonify(
        {
            "status": "ok",
            "service": "Emotional-Support-Chatbot",
            "ai_provider": provider,
            "gemini_configured": provider == "gemini",
        }
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host="0.0.0.0", port=port, debug=debug)
