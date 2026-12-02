"""Webcam-based facial expression analysis module using OpenCV.

Decodes base64 webcam frames and detects the primary face, smile, eyes, and
upper-face/brow edge cues using OpenCV Haar cascades and lightweight intensity
heuristics. Maps observed visual cues to emotional states (`happiness`,
`stress`, `fear`, `sadness`, `neutral`) without requiring external model
downloads.
"""

from __future__ import annotations

import base64
from dataclasses import dataclass
from typing import Dict, List, Optional

import cv2
import numpy as np

FACE_CASCADE_PATH = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
SMILE_CASCADE_PATH = cv2.data.haarcascades + "haarcascade_smile.xml"
EYE_CASCADE_PATH = cv2.data.haarcascades + "haarcascade_eye.xml"

_FACE_CASCADE = cv2.CascadeClassifier(FACE_CASCADE_PATH)
_SMILE_CASCADE = cv2.CascadeClassifier(SMILE_CASCADE_PATH)
_EYE_CASCADE = cv2.CascadeClassifier(EYE_CASCADE_PATH)

FACE_EMOTION_LABELS: Dict[str, str] = {
    "happiness": "Happiness",
    "stress": "Stress",
    "fear": "Fear",
    "sadness": "Sadness",
    "neutral": "Neutral",
    "no_face": "No face detected",
}


@dataclass(frozen=True)
class FaceAnalysis:
    """Structured output from analyzing a single webcam frame."""

    face_detected: bool
    emotion: str
    label: str
    confidence: float
    cues: List[str]
    box: Optional[Dict[str, float]] = None

    def to_dict(self) -> Dict[str, object]:
        return {
            "face_detected": self.face_detected,
            "emotion": self.emotion,
            "label": self.label,
            "confidence": self.confidence,
            "cues": self.cues,
            "box": self.box,
        }


def _decode_base64_image(image_data: str) -> Optional[np.ndarray]:
    """Decode a base64 or data-URI image string into a BGR numpy array."""
    if not image_data or not isinstance(image_data, str):
        return None

    encoded = image_data.strip()
    if "," in encoded and encoded.lower().startswith("data:image"):
        encoded = encoded.split(",", 1)[1]

    try:
        raw_bytes = base64.b64decode(encoded, validate=True)
    except Exception:
        return None

    if not raw_bytes:
        return None

    buffer = np.frombuffer(raw_bytes, dtype=np.uint8)
    frame = cv2.imdecode(buffer, cv2.IMREAD_COLOR)
    return frame


def analyze_facial_expression(image_data: str) -> FaceAnalysis:
    """Analyze a base64-encoded webcam frame for facial expression cues.

    Args:
        image_data: Base64 string or data URI (`data:image/jpeg;base64,...`).

    Returns:
        FaceAnalysis describing whether a face was found, the estimated
        expression, confidence score, visual cues, and normalized face box.

    Raises:
        ValueError: If `image_data` cannot be decoded into a valid image.
    """
    frame = _decode_base64_image(image_data)
    if frame is None:
        raise ValueError("Invalid or unreadable image payload.")

    img_h, img_w = frame.shape[:2]
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    gray_eq = cv2.equalizeHist(gray)

    faces = _FACE_CASCADE.detectMultiScale(
        gray_eq,
        scaleFactor=1.15,
        minNeighbors=5,
        minSize=(48, 48),
    )

    if len(faces) == 0:
        return FaceAnalysis(
            face_detected=False,
            emotion="no_face",
            label=FACE_EMOTION_LABELS["no_face"],
            confidence=0.0,
            cues=["no frontal face in frame"],
            box=None,
        )

    # Pick the largest face in frame
    x, y, w, h = max(faces, key=lambda rect: int(rect[2]) * int(rect[3]))
    norm_box = {
        "x": round(float(x) / img_w, 3),
        "y": round(float(y) / img_h, 3),
        "w": round(float(w) / img_w, 3),
        "h": round(float(h) / img_h, 3),
    }

    face_roi = gray_eq[y : y + h, x : x + w]
    resized_roi = cv2.resize(face_roi, (160, 160), interpolation=cv2.INTER_AREA)

    # Upper region for eyes & brow bridge; lower region for mouth/smile
    upper_roi = resized_roi[20:88, 12:148]
    brow_roi = resized_roi[26:62, 48:112]
    lower_roi = resized_roi[88:152, 24:136]

    eyes = _EYE_CASCADE.detectMultiScale(
        upper_roi,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(16, 16),
    )

    smiles = _SMILE_CASCADE.detectMultiScale(
        lower_roi,
        scaleFactor=1.35,
        minNeighbors=18,
        minSize=(26, 16),
    )

    # Compute local contrast / edge metrics on brow and mouth regions
    brow_sobel_x = cv2.Sobel(brow_roi, cv2.CV_64F, 1, 0, ksize=3)
    brow_tension = float(np.mean(np.abs(brow_sobel_x)))

    mouth_laplacian = cv2.Laplacian(lower_roi, cv2.CV_64F)
    mouth_detail = float(np.std(mouth_laplacian))
    lower_brightness = float(np.mean(lower_roi))
    upper_brightness = float(np.mean(upper_roi))

    cues: List[str] = []
    if len(eyes) >= 2:
        cues.append("eyes clearly visible")
    elif len(eyes) == 1:
        cues.append("partial eye alignment")

    # Classify expression from Haar detections + facial region contrast heuristics
    if len(smiles) > 0:
        cues.append("smile detected")
        smile_area_ratio = max(int(sw) * int(sh) for (_, _, sw, sh) in smiles) / float(
            lower_roi.shape[0] * lower_roi.shape[1]
        )
        confidence = round(min(0.92, 0.68 + smile_area_ratio * 0.9), 2)
        return FaceAnalysis(
            face_detected=True,
            emotion="happiness",
            label=FACE_EMOTION_LABELS["happiness"],
            confidence=confidence,
            cues=cues,
            box=norm_box,
        )

    # Strong vertical gradient between brows without smile often correlates with furrowing/tension
    if brow_tension >= 28.0:
        cues.append("brow tension / furrowing")
        if len(eyes) >= 2 and upper_brightness > lower_brightness + 14.0:
            cues.append("heightened upper-face contrast")
            confidence = round(min(0.84, 0.56 + (brow_tension - 28.0) / 80.0), 2)
            return FaceAnalysis(
                face_detected=True,
                emotion="fear",
                label=FACE_EMOTION_LABELS["fear"],
                confidence=confidence,
                cues=cues,
                box=norm_box,
            )

        confidence = round(min(0.86, 0.58 + (brow_tension - 28.0) / 70.0), 2)
        return FaceAnalysis(
            face_detected=True,
            emotion="stress",
            label=FACE_EMOTION_LABELS["stress"],
            confidence=confidence,
            cues=cues,
            box=norm_box,
        )

    # Low mouth contrast and subdued upper-face contrast without smile
    if mouth_detail < 20.0 and brow_tension < 18.0:
        cues.append("subdued facial expression")
        return FaceAnalysis(
            face_detected=True,
            emotion="sadness",
            label=FACE_EMOTION_LABELS["sadness"],
            confidence=0.58,
            cues=cues,
            box=norm_box,
        )

    cues.append("relaxed / steady expression")
    return FaceAnalysis(
        face_detected=True,
        emotion="neutral",
        label=FACE_EMOTION_LABELS["neutral"],
        confidence=0.72,
        cues=cues,
        box=norm_box,
    )
