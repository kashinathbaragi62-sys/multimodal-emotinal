# Emotional Support Chatbot

A modern **Multimodal Emotional Support Chatbot** web application built with **HTML, CSS, JavaScript**, and **Python Flask**.

## Planned Capabilities
- **Text-based Emotion Detection**
- **Voice Input** (speech-to-text)
- **Webcam-based Facial Expression Analysis**
- **AI-generated Supportive Responses**

## Current Project Structure (Step 4)
```text
Emotional-Support-Chatbot/
├── app.py                  # Flask backend (/, /chat, /api/chat, /api/analyze-face, /health)
├── requirements.txt        # Python dependencies
├── .env.example            # Environment variable template
├── modules/                # Backend modules
│   ├── __init__.py
│   ├── text_emotion.py     # Text emotion detection (happiness, sadness, anger, fear, stress)
│   ├── face_emotion.py     # OpenCV webcam facial expression analysis
│   └── chatbot.py          # Multimodal supportive response generator
├── static/
│   ├── css/
│   │   ├── style.css       # Homepage & shared design tokens
│   │   └── chat.css        # Chat workspace layout, webcam stage, voice & emotion UI
│   ├── js/
│   │   ├── main.js         # Homepage interactivity
│   │   └── chat.js         # Multimodal chat, SpeechRecognition voice & webcam capture
│   └── images/             # Static image assets
└── templates/
    ├── index.html          # Responsive homepage template
    └── chat.html           # Interactive multimodal chat workspace template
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
