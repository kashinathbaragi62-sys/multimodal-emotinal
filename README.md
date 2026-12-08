# Emotional Support Chatbot

A modern **Multimodal Emotional Support Chatbot** web application built with **HTML, CSS, JavaScript**, and **Python Flask**.

## Planned Capabilities
- **Text-based Emotion Detection**
- **Voice Input** (speech-to-text)
- **Webcam-based Facial Expression Analysis**
- **AI-generated Supportive Responses**

## Current Project Structure (Upgraded AI Studio)
```text
Emotional-Support-Chatbot/
├── app.py                  # Flask backend (/, /chat, /api/chat, /api/analyze-face, /health)
├── Procfile                # Gunicorn production entrypoint
├── render.yaml             # Render Blueprint configuration
├── requirements.txt        # Python dependencies (with Linux headless OpenCV pin)
├── .env.example            # Environment variable template
├── modules/                # Backend modules
│   ├── __init__.py
│   ├── text_emotion.py     # Text emotion detection (happiness, sadness, anger, fear, stress)
│   ├── face_emotion.py     # OpenCV webcam facial expression analysis
│   └── chatbot.py          # Multimodal supportive response generator
├── static/
│   ├── css/
│   │   ├── theme.css       # Dark-first glassmorphism & light theme design system
│   │   ├── style.css       # Landing page styles
│   │   └── chat.css        # AI Studio sidebar, chat, analytics charts, history & settings
│   ├── js/
│   │   ├── theme.js        # Shared dark/light theme persistence
│   │   ├── main.js         # Landing page live /api/chat preview & breathing orb
│   │   └── chat.js         # Dashboard, AI chat, analytics SVG charts, voice & webcam
│   └── images/             # Static image assets
└── templates/
    ├── index.html          # Modern dark glassmorphism landing page
    └── chat.html           # Full AI Dashboard, Chat, Analytics, History & Settings workspace
```

## Running Locally
```bash
pip install -r requirements.txt
python app.py
```
Then open `http://127.0.0.1:5000` in your browser.

## Deployment (Render / Railway)
The repository includes production deployment configs:
- `Procfile`: Runs Flask via `gunicorn` bound to `$PORT`
- `render.yaml`: One-click Render Blueprint (`healthCheckPath: /health`)
- `requirements.txt`: Uses `opencv-python-headless` on Linux containers to avoid missing GUI/OpenGL libraries

> **Tip:** Deploy over HTTPS (`https://...`) so browser voice input (`SpeechRecognition`) and webcam permissions work reliably.
