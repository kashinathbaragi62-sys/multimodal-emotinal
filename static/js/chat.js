/**
 * Serene — Multimodal Chat Workspace (Step 4)
 * Connects the chat UI to /api/chat and /api/analyze-face, with browser
 * SpeechRecognition voice input and opt-in webcam facial expression analysis.
 */

document.addEventListener("DOMContentLoaded", () => {
    const chatMessages = document.getElementById("chatMessages");
    const chatForm = document.getElementById("chatForm");
    const messageInput = document.getElementById("messageInput");
    const sendBtn = document.getElementById("sendBtn");
    const clearChatBtn = document.getElementById("clearChatBtn");
    const starterChips = document.querySelectorAll(".starter-chip");

    const voiceBtn = document.getElementById("voiceBtn");
    const cameraQuickBtn = document.getElementById("cameraQuickBtn");
    const toggleWebcamBtn = document.getElementById("toggleWebcamBtn");
    const webcamStage = document.getElementById("webcamStage");
    const webcamPlaceholder = document.getElementById("webcamPlaceholder");
    const webcamStageText = document.getElementById("webcamStageText");
    const webcamVideo = document.getElementById("webcamVideo");
    const webcamCanvas = document.getElementById("webcamCanvas");
    const webcamLivePill = document.getElementById("webcamLivePill");
    const camStatusBadge = document.getElementById("camStatusBadge");

    const textEmotionValue = document.getElementById("textEmotionValue");
    const voiceStatusValue = document.getElementById("voiceStatusValue");
    const faceEmotionValue = document.getElementById("faceEmotionValue");
    const emotionBreakdown = document.getElementById("emotionBreakdown");

    const contextPanel = document.getElementById("contextPanel");
    const panelToggleBtn = document.getElementById("panelToggleBtn");
    const closePanelBtn = document.getElementById("closePanelBtn");
    const toastEl = document.getElementById("workspaceToast");

    let isSubmitting = false;
    let toastTimer = null;
    let conversationHistory = [];
    let pendingInputMode = "text";

    // Voice recognition state
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    let isListening = false;
    let voiceBaseText = "";

    // Webcam analysis state
    let webcamStream = null;
    let webcamIntervalId = null;
    let faceRequestInFlight = false;
    let latestFaceEmotion = null;

    function showToast(text) {
        if (!toastEl) return;
        toastEl.textContent = text;
        toastEl.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.hidden = true;
        }, 3200);
    }

    function formatTime() {
        return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }

    function scrollToBottom() {
        if (chatMessages) {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    }

    function appendMessage(role, text, options = {}) {
        if (!chatMessages) return null;

        const row = document.createElement("article");
        row.className = `message-row ${role === "user" ? "user-row" : "ai-row"}`;

        const avatar = document.createElement("div");
        avatar.className = `avatar ${role === "user" ? "avatar-user" : "avatar-ai"}`;
        avatar.setAttribute("aria-hidden", "true");
        avatar.textContent = role === "user" ? "You" : "S";

        const group = document.createElement("div");
        group.className = "message-group";

        const meta = document.createElement("div");
        meta.className = "message-meta";

        const author = document.createElement("strong");
        author.textContent = role === "user" ? "You" : "Serene";

        const time = document.createElement("span");
        time.textContent = formatTime();

        meta.appendChild(author);
        meta.appendChild(time);

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";

        const p = document.createElement("p");
        p.textContent = text;
        bubble.appendChild(p);

        if (options.tip) {
            const tipEl = document.createElement("div");
            tipEl.className = "support-tip";
            tipEl.textContent = options.tip;
            bubble.appendChild(tipEl);
        }

        group.appendChild(meta);
        group.appendChild(bubble);

        if (role === "user") {
            const badgeSlot = document.createElement("div");
            badgeSlot.className = "user-emotion-slot";
            if (options.inputMode === "voice") {
                const modeTag = document.createElement("span");
                modeTag.className = "input-mode-tag";
                modeTag.textContent = "Voice";
                badgeSlot.appendChild(modeTag);
            }
            group.appendChild(badgeSlot);
        }

        row.appendChild(avatar);
        row.appendChild(group);

        chatMessages.appendChild(row);
        scrollToBottom();
        return row;
    }

    function attachEmotionBadge(userRow, emotionData) {
        if (!userRow || !emotionData) return;
        const slot = userRow.querySelector(".user-emotion-slot");
        if (!slot) return;

        const pct = Math.round((emotionData.confidence || 0) * 100);
        const pill = document.createElement("span");
        pill.className = `emotion-pill emotion-${emotionData.emotion || "neutral"}`;
        pill.textContent = `Detected: ${emotionData.label || "Neutral"} (${pct}%)`;
        slot.appendChild(pill);
    }

    function updateEmotionPanel(emotionData) {
        if (!emotionData) return;

        const pct = Math.round((emotionData.confidence || 0) * 100);
        if (textEmotionValue) {
            textEmotionValue.textContent = `${emotionData.label} (${pct}%)`;
        }

        if (emotionBreakdown && emotionData.scores) {
            emotionBreakdown.querySelectorAll(".breakdown-row").forEach((row) => {
                const key = row.dataset.emotion;
                const score = Number(emotionData.scores[key] || 0);
                const percent = Math.round(score * 100);
                const fill = row.querySelector(".meter-fill");
                const label = row.querySelector("small");
                if (fill) fill.style.width = `${percent}%`;
                if (label) label.textContent = `${percent}%`;
            });
        }
    }

    function resetEmotionPanel() {
        if (textEmotionValue) textEmotionValue.textContent = "Awaiting message";
        if (emotionBreakdown) {
            emotionBreakdown.querySelectorAll(".breakdown-row").forEach((row) => {
                const fill = row.querySelector(".meter-fill");
                const label = row.querySelector("small");
                if (fill) fill.style.width = "0%";
                if (label) label.textContent = "0%";
            });
        }
    }

    function showTypingIndicator() {
        if (!chatMessages) return null;

        const row = document.createElement("article");
        row.className = "message-row ai-row";
        row.innerHTML = `
            <div class="avatar avatar-ai" aria-hidden="true">S</div>
            <div class="message-group">
                <div class="message-bubble">
                    <div class="typing-dots" aria-label="Serene is typing">
                        <span></span><span></span><span></span>
                    </div>
                </div>
            </div>
        `;
        chatMessages.appendChild(row);
        scrollToBottom();
        return row;
    }

    function autoResizeInput() {
        if (!messageInput) return;
        messageInput.style.height = "auto";
        messageInput.style.height = `${Math.min(messageInput.scrollHeight, 130)}px`;
    }

    function setComposerDisabled(disabled) {
        isSubmitting = disabled;
        if (sendBtn) sendBtn.disabled = disabled;
    }

    async function handleUserSubmission(rawText) {
        const text = rawText.trim();
        if (!text || isSubmitting) return;

        if (isListening && recognition) {
            recognition.stop();
        }

        const modeUsed = pendingInputMode;
        pendingInputMode = "text";

        setComposerDisabled(true);
        const userRow = appendMessage("user", text, { inputMode: modeUsed });

        if (messageInput) {
            messageInput.value = "";
            autoResizeInput();
        }

        if (textEmotionValue) {
            textEmotionValue.textContent = "Analyzing...";
        }

        const typingRow = showTypingIndicator();

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: text,
                    history: conversationHistory.slice(-8),
                    face_emotion: latestFaceEmotion,
                    input_mode: modeUsed,
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || "Unable to process message right now.");
            }

            if (typingRow) typingRow.remove();

            attachEmotionBadge(userRow, data.emotion);
            updateEmotionPanel(data.emotion);

            appendMessage("ai", data.reply, { tip: data.tip });

            conversationHistory.push(
                { role: "user", content: text },
                { role: "assistant", content: data.reply }
            );
        } catch (err) {
            if (typingRow) typingRow.remove();
            if (textEmotionValue) textEmotionValue.textContent = "Error";
            appendMessage(
                "ai",
                "I ran into a brief connection hiccup while processing that. Please try sending your message again."
            );
            showToast(err.message || "Connection issue");
        } finally {
            setComposerDisabled(false);
            if (messageInput) messageInput.focus();
        }
    }

    if (chatForm && messageInput) {
        chatForm.addEventListener("submit", (event) => {
            event.preventDefault();
            handleUserSubmission(messageInput.value);
        });

        messageInput.addEventListener("input", () => {
            autoResizeInput();
            if (!isListening && !messageInput.value.trim()) {
                pendingInputMode = "text";
            }
        });

        messageInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                handleUserSubmission(messageInput.value);
            }
        });
    }

    starterChips.forEach((chip) => {
        chip.addEventListener("click", () => {
            const prompt = chip.dataset.prompt || chip.textContent;
            pendingInputMode = "text";
            if (messageInput) {
                messageInput.value = prompt;
                autoResizeInput();
                messageInput.focus();
            }
        });
    });

    if (clearChatBtn && chatMessages) {
        clearChatBtn.addEventListener("click", () => {
            chatMessages.innerHTML = "";
            conversationHistory = [];
            pendingInputMode = "text";
            appendMessage(
                "ai",
                "Fresh slate. Whenever you're ready, share what's on your mind."
            );
            resetEmotionPanel();
            showToast("Conversation cleared");
        });
    }

    // ----------------------------------------------------------------------
    // Voice Input (Web Speech API)
    // ----------------------------------------------------------------------
    function setVoiceUiState(listening, statusLabel) {
        isListening = listening;
        if (voiceBtn) {
            voiceBtn.classList.toggle("listening", listening);
            voiceBtn.setAttribute("aria-pressed", String(listening));
        }
        if (voiceStatusValue && statusLabel) {
            voiceStatusValue.textContent = statusLabel;
        }
    }

    if (voiceBtn) {
        if (!SpeechRecognition) {
            voiceBtn.addEventListener("click", () => {
                if (voiceStatusValue) voiceStatusValue.textContent = "Browser unsupported";
                showToast("Voice input requires Chrome, Edge, or Safari speech recognition.");
            });
        } else {
            recognition = new SpeechRecognition();
            recognition.lang = "en-US";
            recognition.interimResults = true;
            recognition.continuous = true;

            recognition.onstart = () => {
                voiceBaseText = messageInput ? messageInput.value.trim() : "";
                setVoiceUiState(true, "Listening...");
                showToast("Listening — speak naturally, then click mic or Send.");
            };

            recognition.onresult = (event) => {
                let finalPart = "";
                let interimPart = "";

                for (let i = 0; i < event.results.length; i += 1) {
                    const transcript = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        finalPart += `${transcript} `;
                    } else {
                        interimPart += transcript;
                    }
                }

                const spoken = `${finalPart}${interimPart}`.trim();
                if (messageInput) {
                    messageInput.value = voiceBaseText
                        ? `${voiceBaseText} ${spoken}`.trim()
                        : spoken;
                    autoResizeInput();
                }
                if (spoken) {
                    pendingInputMode = "voice";
                }
            };

            recognition.onerror = (event) => {
                const reason = event.error === "not-allowed"
                    ? "Microphone permission denied"
                    : `Voice input stopped (${event.error})`;
                setVoiceUiState(false, event.error === "not-allowed" ? "Permission denied" : "Standby");
                showToast(reason);
            };

            recognition.onend = () => {
                const hasText = Boolean(messageInput && messageInput.value.trim());
                setVoiceUiState(false, hasText && pendingInputMode === "voice" ? "Transcript ready" : "Standby");
            };

            voiceBtn.addEventListener("click", () => {
                if (isListening) {
                    recognition.stop();
                } else {
                    try {
                        recognition.start();
                    } catch (_err) {
                        recognition.stop();
                    }
                }
            });
        }
    }

    // ----------------------------------------------------------------------
    // Webcam Facial Expression Analysis
    // ----------------------------------------------------------------------
    function setWebcamOffUi(messageText = "Camera is paused for your privacy.") {
        if (webcamIntervalId) {
            clearInterval(webcamIntervalId);
            webcamIntervalId = null;
        }
        if (webcamStream) {
            webcamStream.getTracks().forEach((track) => track.stop());
            webcamStream = null;
        }
        latestFaceEmotion = null;
        faceRequestInFlight = false;

        if (webcamVideo) {
            webcamVideo.srcObject = null;
            webcamVideo.hidden = true;
        }
        if (webcamPlaceholder) webcamPlaceholder.hidden = false;
        if (webcamLivePill) webcamLivePill.hidden = true;
        if (webcamStage) webcamStage.classList.remove("preview-active");
        if (webcamStageText) webcamStageText.textContent = messageText;

        if (cameraQuickBtn) {
            cameraQuickBtn.classList.remove("active");
            cameraQuickBtn.setAttribute("aria-pressed", "false");
        }
        if (camStatusBadge) {
            camStatusBadge.textContent = "Off";
            camStatusBadge.className = "status-badge status-off";
        }
        if (toggleWebcamBtn) toggleWebcamBtn.textContent = "Enable Camera";
        if (faceEmotionValue) faceEmotionValue.textContent = "Camera off";
    }

    async function captureAndAnalyzeFrame() {
        if (
            !webcamStream ||
            !webcamVideo ||
            !webcamCanvas ||
            faceRequestInFlight ||
            webcamVideo.readyState < 2
        ) {
            return;
        }

        faceRequestInFlight = true;
        try {
            const width = 320;
            const height = 240;
            webcamCanvas.width = width;
            webcamCanvas.height = height;

            const ctx = webcamCanvas.getContext("2d");
            if (!ctx) return;

            ctx.drawImage(webcamVideo, 0, 0, width, height);
            const dataUrl = webcamCanvas.toDataURL("image/jpeg", 0.72);

            const response = await fetch("/api/analyze-face", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ image: dataUrl }),
            });

            if (!response.ok) return;

            const result = await response.json();
            latestFaceEmotion = result;

            if (result.face_detected) {
                const pct = Math.round((result.confidence || 0) * 100);
                const summary = `${result.label} (${pct}%)`;
                if (faceEmotionValue) faceEmotionValue.textContent = summary;
                if (webcamLivePill) {
                    const cueText = result.cues && result.cues[0] ? ` · ${result.cues[0]}` : "";
                    webcamLivePill.textContent = `${summary}${cueText}`;
                    webcamLivePill.hidden = false;
                }
            } else {
                if (faceEmotionValue) faceEmotionValue.textContent = "No face detected";
                if (webcamLivePill) {
                    webcamLivePill.textContent = "No face in frame";
                    webcamLivePill.hidden = false;
                }
            }
        } catch (_err) {
            // Keep camera loop resilient across transient frame errors
        } finally {
            faceRequestInFlight = false;
        }
    }

    async function startWebcam() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            showToast("Webcam access is not supported in this browser.");
            return;
        }

        if (toggleWebcamBtn) toggleWebcamBtn.disabled = true;
        try {
            webcamStream = await navigator.mediaDevices.getUserMedia({
                video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: "user" },
                audio: false,
            });

            if (webcamVideo) {
                webcamVideo.srcObject = webcamStream;
                webcamVideo.hidden = false;
                await webcamVideo.play();
            }

            if (webcamPlaceholder) webcamPlaceholder.hidden = true;
            if (webcamStage) webcamStage.classList.add("preview-active");
            if (webcamLivePill) {
                webcamLivePill.textContent = "Analyzing expression...";
                webcamLivePill.hidden = false;
            }

            if (cameraQuickBtn) {
                cameraQuickBtn.classList.add("active");
                cameraQuickBtn.setAttribute("aria-pressed", "true");
            }
            if (camStatusBadge) {
                camStatusBadge.textContent = "Live";
                camStatusBadge.className = "status-badge status-ready";
            }
            if (toggleWebcamBtn) toggleWebcamBtn.textContent = "Pause Camera";
            if (faceEmotionValue) faceEmotionValue.textContent = "Analyzing...";

            setTimeout(captureAndAnalyzeFrame, 600);
            webcamIntervalId = setInterval(captureAndAnalyzeFrame, 2500);
            showToast("Camera enabled — facial expressions are analyzed privately.");
        } catch (err) {
            const denied = err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
            setWebcamOffUi(
                denied
                    ? "Camera permission was declined. You can still chat via text or voice."
                    : "No accessible camera was found on this device."
            );
            showToast(denied ? "Camera permission denied." : "Unable to access camera.");
        } finally {
            if (toggleWebcamBtn) toggleWebcamBtn.disabled = false;
        }
    }

    function toggleWebcam() {
        if (webcamStream) {
            setWebcamOffUi();
            showToast("Camera paused.");
        } else {
            startWebcam();
        }
    }

    if (toggleWebcamBtn) toggleWebcamBtn.addEventListener("click", toggleWebcam);
    if (cameraQuickBtn) cameraQuickBtn.addEventListener("click", toggleWebcam);

    window.addEventListener("beforeunload", () => {
        if (webcamStream) {
            webcamStream.getTracks().forEach((track) => track.stop());
        }
    });

    // ----------------------------------------------------------------------
    // Mobile Context Drawer
    // ----------------------------------------------------------------------
    function setPanelOpen(open) {
        if (!contextPanel || !panelToggleBtn) return;
        contextPanel.classList.toggle("open", open);
        panelToggleBtn.setAttribute("aria-expanded", String(open));
    }

    if (panelToggleBtn) {
        panelToggleBtn.addEventListener("click", () => {
            const isOpen = contextPanel && contextPanel.classList.contains("open");
            setPanelOpen(!isOpen);
        });
    }

    if (closePanelBtn) {
        closePanelBtn.addEventListener("click", () => setPanelOpen(false));
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && contextPanel && contextPanel.classList.contains("open")) {
            setPanelOpen(false);
        }
    });
});
