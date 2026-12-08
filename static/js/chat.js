/**
 * Serene AI — Multimodal Emotional Support Studio
 * Preserves all existing Flask /api/chat & /api/analyze-face integrations,
 * SpeechRecognition voice input, and OpenCV webcam facial cue detection,
 * while powering Dashboard, Emotion Analytics, Chat History, and Settings.
 */

document.addEventListener("DOMContentLoaded", () => {
    // ----------------------------------------------------------------------
    // Storage Keys & Constants
    // ----------------------------------------------------------------------
    const SETTINGS_KEY = "serene_settings_v1";
    const SESSIONS_KEY = "serene_chat_sessions_v1";
    const EMOTION_HISTORY_KEY = "serene_emotion_history_v1";

    const DEFAULT_SETTINGS = {
        userName: "",
        voiceLang: "en-US",
        autoSendVoice: false,
        camInterval: 2500,
        showTips: true,
    };

    const VIEW_META = {
        dashboard: {
            title: "Dashboard",
            subtitle: "Multimodal Emotional Intelligence Overview",
        },
        chat: {
            title: "AI Chat",
            subtitle: "Real-Time Text, Voice & Webcam Support Studio",
        },
        analytics: {
            title: "Emotion Analytics",
            subtitle: "Live Charts & Telemetry from Real Detections",
        },
        history: {
            title: "Chat History",
            subtitle: "Saved Conversation Sessions & Emotion Summaries",
        },
        settings: {
            title: "Settings",
            subtitle: "Personalization, Appearance & Sensor Controls",
        },
    };

    const EMOTION_COLORS = {
        happiness: "#34d399",
        sadness: "#60a5fa",
        anger: "#fb7185",
        fear: "#c084fc",
        stress: "#fbbf24",
        neutral: "#94a3b8",
    };

    const EMOTION_LABELS = {
        happiness: "Happiness",
        sadness: "Sadness",
        anger: "Anger",
        fear: "Fear",
        stress: "Stress",
        neutral: "Neutral",
    };

    // ----------------------------------------------------------------------
    // DOM References
    // ----------------------------------------------------------------------
    const appSidebar = document.getElementById("appSidebar");
    const sidebarScrim = document.getElementById("sidebarScrim");
    const openSidebarBtn = document.getElementById("openSidebarBtn");
    const closeSidebarBtn = document.getElementById("closeSidebarBtn");
    const sidebarLinks = document.querySelectorAll(".sidebar-link[data-view-target]");
    const viewSections = document.querySelectorAll(".app-view[data-view]");
    const topbarViewTitle = document.getElementById("topbarViewTitle");
    const topbarViewSubtitle = document.getElementById("topbarViewSubtitle");
    const topbarEmotionChip = document.getElementById("topbarEmotionChip");
    const topbarEmotionIcon = document.getElementById("topbarEmotionIcon");
    const topbarEmotionLabel = document.getElementById("topbarEmotionLabel");
    const navChatCount = document.getElementById("navChatCount");
    const navHistoryCount = document.getElementById("navHistoryCount");
    const sidebarMicState = document.getElementById("sidebarMicState");
    const sidebarCamState = document.getElementById("sidebarCamState");

    // Dashboard elements
    const dashboardGreeting = document.getElementById("dashboardGreeting");
    const dashboardQuickForm = document.getElementById("dashboardQuickForm");
    const dashboardQuickInput = document.getElementById("dashboardQuickInput");
    const dashboardEnableCamBtn = document.getElementById("dashboardEnableCamBtn");
    const dashBreathOrb = document.getElementById("dashBreathOrb");
    const dashBreathTitle = document.getElementById("dashBreathTitle");
    const dashBreathHint = document.getElementById("dashBreathHint");
    const dashBreathBtn = document.getElementById("dashBreathBtn");
    const kpiEmotionIcon = document.getElementById("kpiEmotionIcon");
    const kpiEmotionLabel = document.getElementById("kpiEmotionLabel");
    const kpiEmotionSource = document.getElementById("kpiEmotionSource");
    const kpiConfidence = document.getElementById("kpiConfidence");
    const kpiConfidenceFoot = document.getElementById("kpiConfidenceFoot");
    const kpiDetectionCount = document.getElementById("kpiDetectionCount");
    const kpiSessionsFoot = document.getElementById("kpiSessionsFoot");
    const kpiModalityStatus = document.getElementById("kpiModalityStatus");
    const kpiModalityDetail = document.getElementById("kpiModalityDetail");
    const dashRecentStream = document.getElementById("dashRecentStream");
    const dashSpectrum = document.getElementById("dashSpectrum");

    // Chat elements (preserving all existing IDs)
    const chatMessages = document.getElementById("chatMessages");
    const chatForm = document.getElementById("chatForm");
    const messageInput = document.getElementById("messageInput");
    const sendBtn = document.getElementById("sendBtn");
    const clearChatBtn = document.getElementById("clearChatBtn");
    const newSessionBtn = document.getElementById("newSessionBtn");
    const starterChips = document.querySelectorAll(".starter-chip");

    const voiceBtn = document.getElementById("voiceBtn");
    const cameraQuickBtn = document.getElementById("cameraQuickBtn");
    const toggleWebcamBtn = document.getElementById("toggleWebcamBtn");
    const webcamStage = document.getElementById("webcamStage");
    const webcamPlaceholder = document.getElementById("webcamPlaceholder");
    const webcamStageText = document.getElementById("webcamStageText");
    const webcamVideo = document.getElementById("webcamVideo");
    const webcamCanvas = document.getElementById("webcamCanvas");
    const faceReticle = document.getElementById("faceReticle");
    const webcamLivePill = document.getElementById("webcamLivePill");
    const camStatusBadge = document.getElementById("camStatusBadge");

    const textEmotionValue = document.getElementById("textEmotionValue");
    const voiceStatusValue = document.getElementById("voiceStatusValue");
    const faceEmotionValue = document.getElementById("faceEmotionValue");
    const emotionBreakdown = document.getElementById("emotionBreakdown");

    const contextPanel = document.getElementById("contextPanel");
    const panelToggleBtn = document.getElementById("panelToggleBtn");
    const closePanelBtn = document.getElementById("closePanelBtn");

    // Analytics elements
    const exportAnalyticsBtn = document.getElementById("exportAnalyticsBtn");
    const clearAnalyticsBtn = document.getElementById("clearAnalyticsBtn");
    const spotlightIconWrap = document.getElementById("spotlightIconWrap");
    const spotlightEmotionTitle = document.getElementById("spotlightEmotionTitle");
    const spotlightEmotionMeta = document.getElementById("spotlightEmotionMeta");
    const spotlightConfidenceValue = document.getElementById("spotlightConfidenceValue");
    const spotlightSourceBadge = document.getElementById("spotlightSourceBadge");
    const donutChartSvg = document.getElementById("donutChartSvg");
    const donutCenterCount = document.getElementById("donutCenterCount");
    const donutCenterLabel = document.getElementById("donutCenterLabel");
    const donutLegend = document.getElementById("donutLegend");
    const timelineChartWrap = document.getElementById("timelineChartWrap");
    const timelineChartSvg = document.getElementById("timelineChartSvg");
    const timelineTooltip = document.getElementById("timelineTooltip");
    const timelineEmpty = document.getElementById("timelineEmpty");
    const analyticsSpectrum = document.getElementById("analyticsSpectrum");
    const emotionHistoryList = document.getElementById("emotionHistoryList");

    // Chat History elements
    const chatHistoryList = document.getElementById("chatHistoryList");
    const historyNewSessionBtn = document.getElementById("historyNewSessionBtn");
    const clearAllSessionsBtn = document.getElementById("clearAllSessionsBtn");

    // Settings elements
    const settingUserName = document.getElementById("settingUserName");
    const settingVoiceLang = document.getElementById("settingVoiceLang");
    const settingAutoSendVoice = document.getElementById("settingAutoSendVoice");
    const settingCamInterval = document.getElementById("settingCamInterval");
    const settingShowTips = document.getElementById("settingShowTips");
    const aiEngineStatusBadge = document.getElementById("aiEngineStatusBadge");
    const aiEngineStatusText = document.getElementById("aiEngineStatusText");
    const resetSettingsBtn = document.getElementById("resetSettingsBtn");
    const wipeAllDataBtn = document.getElementById("wipeAllDataBtn");

    const toastEl = document.getElementById("workspaceToast");

    // ----------------------------------------------------------------------
    // Application State
    // ----------------------------------------------------------------------
    let settings = loadJson(SETTINGS_KEY, { ...DEFAULT_SETTINGS });
    let sessions = loadJson(SESSIONS_KEY, []);
    let emotionHistory = loadJson(EMOTION_HISTORY_KEY, []);
    let activeSessionId = null;
    let conversationHistory = [];
    let latestTextScores = null;
    let latestDetection = emotionHistory.length ? emotionHistory[emotionHistory.length - 1] : null;

    let isSubmitting = false;
    let toastTimer = null;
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
    let lastLoggedFaceAt = 0;
    let lastLoggedFaceName = "";

    // Breathing timer state
    let breathingActive = false;
    let breathTimers = [];

    // ----------------------------------------------------------------------
    // Utility Helpers
    // ----------------------------------------------------------------------
    function loadJson(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            if (Array.isArray(fallback)) {
                return Array.isArray(parsed) ? parsed : fallback;
            }
            return parsed && typeof parsed === "object" ? { ...fallback, ...parsed } : fallback;
        } catch (_err) {
            return fallback;
        }
    }

    function saveJson(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (_err) {
            // Ignore quota errors cleanly
        }
    }

    function showToast(text) {
        if (!toastEl) return;
        toastEl.textContent = text;
        toastEl.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.hidden = true;
        }, 3200);
    }

    function formatTime(isoOrDate = new Date()) {
        const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
        return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }

    function formatDateTime(iso) {
        const d = new Date(iso);
        return d.toLocaleString([], {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    function getDisplayUserName() {
        return (settings.userName || "").trim() || "You";
    }

    function getEmotionIconSvg(emotion) {
        switch (emotion) {
            case "happiness":
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
            case "sadness":
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>';
            case "anger":
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>';
            case "fear":
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
            case "stress":
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>';
            default:
                return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>';
        }
    }

    function createEmotionPill(emotion, label, confidencePct) {
        const key = EMOTION_LABELS[emotion] ? emotion : "neutral";
        const pill = document.createElement("span");
        pill.className = `emotion-pill emotion-${key}`;

        const iconWrap = document.createElement("span");
        iconWrap.setAttribute("aria-hidden", "true");
        iconWrap.style.display = "inline-flex";
        iconWrap.innerHTML = getEmotionIconSvg(key);

        const textSpan = document.createElement("span");
        textSpan.textContent =
            typeof confidencePct === "number"
                ? `${label || EMOTION_LABELS[key]} · ${confidencePct}%`
                : label || EMOTION_LABELS[key];

        pill.appendChild(iconWrap);
        pill.appendChild(textSpan);
        return pill;
    }

    // ----------------------------------------------------------------------
    // Navigation & Sidebar Drawer
    // ----------------------------------------------------------------------
    function setSidebarOpen(open) {
        if (!appSidebar || !sidebarScrim) return;
        appSidebar.classList.toggle("open", open);
        sidebarScrim.hidden = !open;
    }

    function switchView(viewName, updateUrl = true) {
        const target = VIEW_META[viewName] ? viewName : "dashboard";

        viewSections.forEach((section) => {
            const isActive = section.dataset.view === target;
            section.hidden = !isActive;
            section.classList.toggle("active", isActive);
        });

        sidebarLinks.forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.viewTarget === target);
        });

        if (topbarViewTitle) topbarViewTitle.textContent = VIEW_META[target].title;
        if (topbarViewSubtitle) topbarViewSubtitle.textContent = VIEW_META[target].subtitle;

        setSidebarOpen(false);

        if (updateUrl) {
            try {
                const url = new URL(window.location.href);
                url.searchParams.set("view", target);
                window.history.replaceState({}, "", url.toString());
            } catch (_err) {
                // Ignore URL errors
            }
        }

        if (target === "analytics") renderAnalytics();
        if (target === "history") renderChatHistory();
        if (target === "dashboard") renderDashboard();
        if (target === "chat" && messageInput) {
            setTimeout(() => messageInput.focus(), 120);
        }
    }

    sidebarLinks.forEach((btn) => {
        btn.addEventListener("click", () => switchView(btn.dataset.viewTarget));
    });

    document.querySelectorAll("[data-view-jump]").forEach((btn) => {
        btn.addEventListener("click", () => switchView(btn.dataset.viewJump));
    });

    if (openSidebarBtn) openSidebarBtn.addEventListener("click", () => setSidebarOpen(true));
    if (closeSidebarBtn) closeSidebarBtn.addEventListener("click", () => setSidebarOpen(false));
    if (sidebarScrim) sidebarScrim.addEventListener("click", () => setSidebarOpen(false));

    // ----------------------------------------------------------------------
    // Personalized Greeting & Settings Management
    // ----------------------------------------------------------------------
    function updateGreeting() {
        if (!dashboardGreeting) return;
        const hour = new Date().getHours();
        const period = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
        const name = (settings.userName || "").trim();
        dashboardGreeting.textContent = name
            ? `${period}, ${name}! How are you feeling right now?`
            : `${period}! How are you feeling right now?`;
    }

    function syncSettingsControls() {
        if (settingUserName) settingUserName.value = settings.userName || "";
        if (settingVoiceLang) settingVoiceLang.value = settings.voiceLang || "en-US";
        if (settingAutoSendVoice) settingAutoSendVoice.checked = Boolean(settings.autoSendVoice);
        if (settingCamInterval) settingCamInterval.value = String(settings.camInterval || 2500);
        if (settingShowTips) settingShowTips.checked = settings.showTips !== false;
        updateGreeting();
    }

    function persistSettings() {
        saveJson(SETTINGS_KEY, settings);
        updateGreeting();
    }

    if (settingUserName) {
        settingUserName.addEventListener("input", () => {
            settings.userName = settingUserName.value.trim().slice(0, 40);
            persistSettings();
        });
    }

    if (settingVoiceLang) {
        settingVoiceLang.addEventListener("change", () => {
            settings.voiceLang = settingVoiceLang.value;
            if (recognition) recognition.lang = settings.voiceLang;
            persistSettings();
            showToast(`Voice language set to ${settings.voiceLang}`);
        });
    }

    if (settingAutoSendVoice) {
        settingAutoSendVoice.addEventListener("change", () => {
            settings.autoSendVoice = settingAutoSendVoice.checked;
            persistSettings();
        });
    }

    if (settingCamInterval) {
        settingCamInterval.addEventListener("change", () => {
            settings.camInterval = Number(settingCamInterval.value) || 2500;
            persistSettings();
            if (webcamStream) {
                clearInterval(webcamIntervalId);
                webcamIntervalId = setInterval(captureAndAnalyzeFrame, settings.camInterval);
                showToast(`Webcam scan interval updated to ${(settings.camInterval / 1000).toFixed(1)}s`);
            }
        });
    }

    if (settingShowTips) {
        settingShowTips.addEventListener("change", () => {
            settings.showTips = settingShowTips.checked;
            persistSettings();
        });
    }

    if (resetSettingsBtn) {
        resetSettingsBtn.addEventListener("click", () => {
            settings = { ...DEFAULT_SETTINGS };
            persistSettings();
            syncSettingsControls();
            if (window.SereneTheme) window.SereneTheme.set("dark");
            showToast("Preferences reset to defaults");
        });
    }

    if (wipeAllDataBtn) {
        wipeAllDataBtn.addEventListener("click", () => {
            sessions = [];
            emotionHistory = [];
            latestDetection = null;
            latestTextScores = null;
            saveJson(SESSIONS_KEY, sessions);
            saveJson(EMOTION_HISTORY_KEY, emotionHistory);
            startNewSession(false);
            resetEmotionPanel();
            renderAllTelemetry();
            showToast("All local chat history & analytics cleared");
        });
    }

    // ----------------------------------------------------------------------
    // Dashboard Breathing Orb & Quick Launch
    // ----------------------------------------------------------------------
    function clearBreathTimers() {
        breathTimers.forEach((id) => clearTimeout(id));
        breathTimers = [];
    }

    function runDashBreathCycle() {
        if (!breathingActive || !dashBreathOrb) return;
        dashBreathOrb.className = "dash-breath-orb inhale";
        if (dashBreathTitle) dashBreathTitle.textContent = "Breathe in slowly...";
        if (dashBreathHint) dashBreathHint.textContent = "Inhale gently for 4 seconds";

        breathTimers.push(
            setTimeout(() => {
                if (!breathingActive) return;
                dashBreathOrb.className = "dash-breath-orb hold";
                if (dashBreathTitle) dashBreathTitle.textContent = "Hold softly...";
                if (dashBreathHint) dashBreathHint.textContent = "Rest in stillness for 4 seconds";

                breathTimers.push(
                    setTimeout(() => {
                        if (!breathingActive) return;
                        dashBreathOrb.className = "dash-breath-orb exhale";
                        if (dashBreathTitle) dashBreathTitle.textContent = "Breathe out slowly...";
                        if (dashBreathHint) dashBreathHint.textContent = "Release tension over 6 seconds";
                        breathTimers.push(setTimeout(runDashBreathCycle, 6000));
                    }, 4000)
                );
            }, 4000)
        );
    }

    if (dashBreathBtn) {
        dashBreathBtn.addEventListener("click", () => {
            breathingActive = !breathingActive;
            if (breathingActive) {
                dashBreathBtn.textContent = "Pause Breathing";
                runDashBreathCycle();
            } else {
                clearBreathTimers();
                if (dashBreathOrb) dashBreathOrb.className = "dash-breath-orb";
                if (dashBreathTitle) dashBreathTitle.textContent = "Mindful Breathing Reset";
                if (dashBreathHint) dashBreathHint.textContent = "4s inhale • 4s hold • 6s exhale";
                dashBreathBtn.textContent = "Start Breathing";
            }
        });
    }

    if (dashboardQuickForm && dashboardQuickInput) {
        dashboardQuickForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const text = dashboardQuickInput.value.trim();
            if (!text) return;
            dashboardQuickInput.value = "";
            switchView("chat");
            handleUserSubmission(text);
        });
    }

    if (dashboardEnableCamBtn) {
        dashboardEnableCamBtn.addEventListener("click", () => {
            switchView("chat");
            if (!webcamStream) {
                startWebcam();
            }
        });
    }

    // ----------------------------------------------------------------------
    // Session Persistence & Chat Rendering
    // ----------------------------------------------------------------------
    function getOrCreateActiveSession() {
        let session = sessions.find((s) => s.id === activeSessionId);
        if (!session) {
            session = {
                id: `sess_${Date.now()}`,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                title: "New Support Session",
                messages: [],
                dominantEmotion: "neutral",
            };
            activeSessionId = session.id;
            sessions.unshift(session);
        }
        return session;
    }

    function computeDominantEmotion(messages) {
        const counts = {};
        messages.forEach((m) => {
            if (m.role === "user" && m.emotion && m.emotion.emotion) {
                const key = m.emotion.emotion;
                counts[key] = (counts[key] || 0) + 1;
            }
        });
        let top = "neutral";
        let max = 0;
        Object.entries(counts).forEach(([emo, count]) => {
            if (count > max) {
                max = count;
                top = emo;
            }
        });
        return top;
    }

    function persistTurnToSession(userMsgObj, aiMsgObj) {
        const session = getOrCreateActiveSession();
        if (session.messages.length === 0) {
            session.title = userMsgObj.content.slice(0, 56) + (userMsgObj.content.length > 56 ? "..." : "");
        }
        session.messages.push(userMsgObj, aiMsgObj);
        session.updatedAt = new Date().toISOString();
        session.dominantEmotion = computeDominantEmotion(session.messages);
        sessions = [session, ...sessions.filter((s) => s.id !== session.id)].slice(0, 25);
        saveJson(SESSIONS_KEY, sessions);
        updateNavCounts();
    }

    function updateNavCounts() {
        if (navChatCount) {
            const active = sessions.find((s) => s.id === activeSessionId);
            navChatCount.textContent = String(active ? active.messages.length : 0);
        }
        if (navHistoryCount) {
            navHistoryCount.textContent = String(sessions.length);
        }
    }

    function renderWelcomeMessage() {
        if (!chatMessages) return;
        chatMessages.innerHTML = "";
        appendMessage(
            "ai",
            "Welcome to your private support studio. Type how you're feeling, tap the microphone to speak aloud, or enable the camera so I can understand your emotional context more completely.",
            { timeLabel: "Ready" }
        );
    }

    function startNewSession(switchToChat = true) {
        activeSessionId = null;
        conversationHistory = [];
        pendingInputMode = "text";
        renderWelcomeMessage();
        resetEmotionPanel();
        updateNavCounts();
        if (switchToChat) switchView("chat");
    }

    function resumeSession(sessionId) {
        const session = sessions.find((s) => s.id === sessionId);
        if (!session || !chatMessages) return;

        activeSessionId = session.id;
        conversationHistory = [];
        chatMessages.innerHTML = "";

        session.messages.forEach((msg) => {
            const row = appendMessage(msg.role, msg.content, {
                tip: msg.tip,
                inputMode: msg.inputMode,
                source: msg.source,
                timeLabel: formatTime(msg.timestamp),
            });
            if (msg.role === "user" && msg.emotion) {
                attachEmotionBadge(row, msg.emotion);
                if (msg.emotion.scores) latestTextScores = msg.emotion.scores;
            }
            conversationHistory.push({ role: msg.role, content: msg.content });
        });

        if (latestTextScores) updateEmotionPanel({ label: EMOTION_LABELS[session.dominantEmotion] || "Neutral", confidence: 0.75, scores: latestTextScores });
        updateNavCounts();
        switchView("chat");
        showToast("Resumed saved conversation");
    }

    function scrollToBottom() {
        if (chatMessages) {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    }

    function appendInlineFormattedText(parent, rawLine) {
        const parts = rawLine.split(/(\*\*[^*]+\*\*)/g);
        parts.forEach((part) => {
            if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
                const strong = document.createElement("strong");
                strong.textContent = part.slice(2, -2);
                parent.appendChild(strong);
            } else if (part) {
                parent.appendChild(document.createTextNode(part));
            }
        });
    }

    function renderFormattedReply(bubble, text) {
        const lines = String(text || "").split(/\r?\n/);
        const wrapper = document.createElement("div");
        wrapper.className = "structured-reply";

        let currentSection = null;
        let currentList = null;

        function ensureSection(label, extraClass = "") {
            currentList = null;
            const sec = document.createElement("div");
            sec.className = `reply-section ${extraClass}`.trim();
            if (label) {
                const heading = document.createElement("span");
                heading.className = "reply-section-label";
                heading.textContent = label;
                sec.appendChild(heading);
            }
            wrapper.appendChild(sec);
            currentSection = sec;
            return sec;
        }

        lines.forEach((raw) => {
            const line = raw.trim();
            if (!line) {
                currentList = null;
                return;
            }

            const sectionMatch = line.match(
                /^(?:\*\*)?(Understanding|Guidance|Action Plan|Follow-up)(?:\*\*)?:\s*(.*)$/i
            );
            if (sectionMatch) {
                const label = sectionMatch[1];
                const remainder = sectionMatch[2].trim();
                const isFollowUp = label.toLowerCase() === "follow-up";
                const sec = ensureSection(label, isFollowUp ? "reply-followup" : "");
                if (remainder) {
                    const p = document.createElement("p");
                    appendInlineFormattedText(p, remainder);
                    sec.appendChild(p);
                }
                return;
            }

            const numMatch = line.match(/^\d+\.\s+(.+)$/);
            if (numMatch) {
                if (!currentSection) ensureSection("");
                if (!currentList || currentList.tagName !== "OL") {
                    currentList = document.createElement("ol");
                    currentList.className = "reply-list";
                    currentSection.appendChild(currentList);
                }
                const li = document.createElement("li");
                appendInlineFormattedText(li, numMatch[1]);
                currentList.appendChild(li);
                return;
            }

            const bulletMatch = line.match(/^[-*]\s+(.+)$/);
            if (bulletMatch) {
                if (!currentSection) ensureSection("");
                if (!currentList || currentList.tagName !== "UL") {
                    currentList = document.createElement("ul");
                    currentList.className = "reply-list";
                    currentSection.appendChild(currentList);
                }
                const li = document.createElement("li");
                appendInlineFormattedText(li, bulletMatch[1]);
                currentList.appendChild(li);
                return;
            }

            currentList = null;
            if (!currentSection) ensureSection("");
            const p = document.createElement("p");
            appendInlineFormattedText(p, line);
            currentSection.appendChild(p);
        });

        bubble.appendChild(wrapper);
    }

    function getSourceBadgeLabel(source) {
        if (source === "gemini_api") return "Gemini AI";
        if (source === "openai_api") return "OpenAI";
        if (source === "safety_protocol") return "Crisis Support";
        if (source === "contextual_guidance_fallback") return "Guidance Fallback";
        return "";
    }

    function appendMessage(role, text, options = {}) {
        if (!chatMessages) return null;

        const row = document.createElement("article");
        row.className = `message-row ${role === "user" ? "user-row" : "ai-row"}`;

        const avatar = document.createElement("div");
        avatar.className = `avatar ${role === "user" ? "avatar-user" : "avatar-ai"}`;
        avatar.setAttribute("aria-hidden", "true");
        avatar.innerHTML =
            role === "user"
                ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
                : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.5L18.5 9l-4.6 1.5L12 15l-1.9-4.5L5.5 9l4.6-1.5L12 3z"/></svg>';

        const group = document.createElement("div");
        group.className = "message-group";

        const meta = document.createElement("div");
        meta.className = "message-meta";

        const author = document.createElement("strong");
        author.textContent = role === "user" ? getDisplayUserName() : "Serene AI";

        const time = document.createElement("span");
        time.textContent = options.timeLabel || formatTime();

        meta.appendChild(author);
        meta.appendChild(time);

        if (role === "ai" && options.source) {
            const label = getSourceBadgeLabel(options.source);
            if (label) {
                const badge = document.createElement("span");
                badge.className = "engine-badge";
                badge.textContent = label;
                meta.appendChild(badge);
            }
        }

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";

        if (role === "ai") {
            renderFormattedReply(bubble, text);
        } else {
            const p = document.createElement("p");
            p.textContent = text;
            bubble.appendChild(p);
        }

        if (options.tip && settings.showTips !== false) {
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
                modeTag.textContent = "Voice Input";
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
        const pill = createEmotionPill(
            emotionData.emotion || "neutral",
            `Detected: ${emotionData.label || "Neutral"}`,
            pct
        );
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
            <div class="avatar avatar-ai" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.5L18.5 9l-4.6 1.5L12 15l-1.9-4.5L5.5 9l4.6-1.5L12 3z"/></svg>
            </div>
            <div class="message-group">
                <div class="message-meta"><strong>Serene AI</strong><span>Thinking...</span></div>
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
        if (sendBtn) {
            sendBtn.disabled = disabled;
            const spinner = sendBtn.querySelector(".send-spinner");
            const arrow = sendBtn.querySelector(".send-arrow");
            if (spinner) spinner.hidden = !disabled;
            if (arrow) arrow.hidden = disabled;
        }
    }

    // ----------------------------------------------------------------------
    // Real-Time Emotion Telemetry Recording & Visualization (No Dummy Data)
    // ----------------------------------------------------------------------
    function recordEmotionEvent({ emotion, label, confidence, source, cues, snippet }) {
        const entry = {
            id: `emo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            emotion: EMOTION_LABELS[emotion] ? emotion : "neutral",
            label: label || EMOTION_LABELS[emotion] || "Neutral",
            confidence: Number(confidence || 0),
            source,
            cues: Array.isArray(cues) ? cues : [],
            snippet: snippet || "",
        };

        latestDetection = entry;
        emotionHistory.push(entry);
        if (emotionHistory.length > 60) {
            emotionHistory = emotionHistory.slice(-60);
        }
        saveJson(EMOTION_HISTORY_KEY, emotionHistory);
        renderAllTelemetry();
    }

    function updateTopbarAndModalityIndicators() {
        if (topbarEmotionChip && topbarEmotionLabel && topbarEmotionIcon) {
            if (latestDetection) {
                const key = latestDetection.emotion;
                const pct = Math.round((latestDetection.confidence || 0) * 100);
                topbarEmotionChip.className = `live-emotion-chip emotion-pill emotion-${key}`;
                topbarEmotionIcon.innerHTML = getEmotionIconSvg(key);
                topbarEmotionLabel.textContent = `${latestDetection.label} · ${pct}%`;
            } else {
                topbarEmotionChip.className = "live-emotion-chip emotion-pill emotion-neutral";
                topbarEmotionIcon.innerHTML = getEmotionIconSvg("neutral");
                topbarEmotionLabel.textContent = "Awaiting input";
            }
        }

        const micLabel = isListening ? "Listening" : "Standby";
        const camLabel = webcamStream ? "Live" : "Off";

        if (sidebarMicState) {
            sidebarMicState.textContent = micLabel;
            sidebarMicState.className = `dot-status ${isListening ? "dot-live" : ""}`;
        }
        if (sidebarCamState) {
            sidebarCamState.textContent = camLabel;
            sidebarCamState.className = `dot-status ${webcamStream ? "dot-on" : ""}`;
        }
        if (kpiModalityStatus && kpiModalityDetail) {
            const activeCount = 1 + (isListening ? 1 : 0) + (webcamStream ? 1 : 0);
            kpiModalityStatus.textContent = `${activeCount} / 3 Active`;
            kpiModalityDetail.textContent = `Text Ready · Voice ${micLabel} · Cam ${camLabel}`;
        }
    }

    function renderSpectrumBars(container, scores, emptyText) {
        if (!container) return;
        if (!scores) {
            container.innerHTML = `<div class="empty-inline">${emptyText}</div>`;
            return;
        }

        container.innerHTML = "";
        ["happiness", "sadness", "anger", "fear", "stress"].forEach((key) => {
            const pct = Math.round(Number(scores[key] || 0) * 100);
            const row = document.createElement("div");
            row.className = "breakdown-row";
            row.dataset.emotion = key;

            const nameEl = document.createElement("span");
            nameEl.textContent = EMOTION_LABELS[key];

            const track = document.createElement("div");
            track.className = "meter-track";
            const fill = document.createElement("div");
            fill.className = "meter-fill";
            fill.style.width = `${pct}%`;
            track.appendChild(fill);

            const valEl = document.createElement("small");
            valEl.textContent = `${pct}%`;

            row.appendChild(nameEl);
            row.appendChild(track);
            row.appendChild(valEl);
            container.appendChild(row);
        });
    }

    function renderDashboard() {
        updateGreeting();
        updateNavCounts();
        updateTopbarAndModalityIndicators();

        if (kpiDetectionCount) {
            kpiDetectionCount.textContent = String(emotionHistory.length);
        }
        if (kpiSessionsFoot) {
            kpiSessionsFoot.textContent = `${sessions.length} saved chat session${sessions.length === 1 ? "" : "s"}`;
        }

        if (latestDetection) {
            const pct = Math.round((latestDetection.confidence || 0) * 100);
            if (kpiEmotionIcon) kpiEmotionIcon.innerHTML = getEmotionIconSvg(latestDetection.emotion);
            if (kpiEmotionLabel) kpiEmotionLabel.textContent = latestDetection.label;
            if (kpiEmotionSource) {
                kpiEmotionSource.textContent = `via ${latestDetection.source} · ${formatTime(latestDetection.timestamp)}`;
            }
            if (kpiConfidence) kpiConfidence.textContent = `${pct}%`;
            if (kpiConfidenceFoot) {
                kpiConfidenceFoot.textContent = latestDetection.cues.length
                    ? `Cues: ${latestDetection.cues.slice(0, 2).join(", ")}`
                    : "Real-time signal confidence";
            }
        } else {
            if (kpiEmotionIcon) kpiEmotionIcon.innerHTML = getEmotionIconSvg("neutral");
            if (kpiEmotionLabel) kpiEmotionLabel.textContent = "Awaiting Input";
            if (kpiEmotionSource) kpiEmotionSource.textContent = "Send a message or enable camera";
            if (kpiConfidence) kpiConfidence.textContent = "--";
            if (kpiConfidenceFoot) kpiConfidenceFoot.textContent = "No active detection yet";
        }

        if (dashRecentStream) {
            if (!emotionHistory.length) {
                dashRecentStream.innerHTML =
                    '<div class="empty-inline">No emotion detections recorded yet. Start chatting or turn on your webcam to populate live telemetry.</div>';
            } else {
                dashRecentStream.innerHTML = "";
                emotionHistory
                    .slice(-5)
                    .reverse()
                    .forEach((item) => {
                        const row = document.createElement("div");
                        row.className = "stream-item";

                        const left = document.createElement("div");
                        left.className = "stream-left";
                        const pct = Math.round((item.confidence || 0) * 100);
                        left.appendChild(createEmotionPill(item.emotion, item.label, pct));

                        const snip = document.createElement("span");
                        snip.className = "stream-snippet";
                        snip.textContent =
                            item.snippet || (item.cues.length ? item.cues.join(", ") : item.source);
                        left.appendChild(snip);

                        const right = document.createElement("div");
                        right.className = "stream-right";
                        right.textContent = `${item.source} · ${formatTime(item.timestamp)}`;

                        row.appendChild(left);
                        row.appendChild(right);
                        dashRecentStream.appendChild(row);
                    });
            }
        }

        renderSpectrumBars(
            dashSpectrum,
            latestTextScores,
            "Send any message in AI Chat to view live NLP emotion distribution bars."
        );
    }

    function renderDonutChart() {
        if (!donutChartSvg || !donutLegend) return;
        donutChartSvg.innerHTML = "";
        donutLegend.innerHTML = "";

        const counts = {};
        emotionHistory.forEach((item) => {
            counts[item.emotion] = (counts[item.emotion] || 0) + 1;
        });

        const total = emotionHistory.length;
        if (donutCenterCount) donutCenterCount.textContent = String(total);
        if (donutCenterLabel) donutCenterLabel.textContent = total === 1 ? "Detection" : "Detections";

        const radius = 78;
        const circumference = 2 * Math.PI * radius;

        // Background track ring
        const bgCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        bgCircle.setAttribute("cx", "110");
        bgCircle.setAttribute("cy", "110");
        bgCircle.setAttribute("r", String(radius));
        bgCircle.setAttribute("fill", "none");
        bgCircle.setAttribute("stroke", "rgba(148, 163, 184, 0.16)");
        bgCircle.setAttribute("stroke-width", "24");
        donutChartSvg.appendChild(bgCircle);

        if (total === 0) {
            donutLegend.innerHTML =
                '<div class="empty-inline">No detections yet to chart.</div>';
            return;
        }

        let offset = 0;
        Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .forEach(([emo, count]) => {
                const fraction = count / total;
                const arcLen = fraction * circumference;
                const pct = Math.round(fraction * 100);
                const color = EMOTION_COLORS[emo] || EMOTION_COLORS.neutral;

                const slice = document.createElementNS("http://www.w3.org/2000/svg", "circle");
                slice.setAttribute("cx", "110");
                slice.setAttribute("cy", "110");
                slice.setAttribute("r", String(radius));
                slice.setAttribute("fill", "none");
                slice.setAttribute("stroke", color);
                slice.setAttribute("stroke-width", "24");
                slice.setAttribute("stroke-dasharray", `${arcLen} ${circumference - arcLen}`);
                slice.setAttribute("stroke-dashoffset", String(-offset));
                slice.setAttribute("class", "donut-slice");

                const legendItem = document.createElement("div");
                legendItem.className = "legend-item";
                legendItem.innerHTML = `
                    <span class="legend-label">
                        <span class="legend-swatch" style="background:${color}"></span>
                        <span>${EMOTION_LABELS[emo] || emo}</span>
                    </span>
                    <span class="legend-val">${count} (${pct}%)</span>
                `;

                const highlight = (active) => {
                    slice.setAttribute("stroke-width", active ? "29" : "24");
                    legendItem.classList.toggle("active", active);
                    if (donutCenterCount && donutCenterLabel) {
                        donutCenterCount.textContent = active ? `${pct}%` : String(total);
                        donutCenterLabel.textContent = active
                            ? EMOTION_LABELS[emo] || emo
                            : total === 1
                            ? "Detection"
                            : "Detections";
                    }
                };

                slice.addEventListener("mouseenter", () => highlight(true));
                slice.addEventListener("mouseleave", () => highlight(false));
                legendItem.addEventListener("mouseenter", () => highlight(true));
                legendItem.addEventListener("mouseleave", () => highlight(false));

                donutChartSvg.appendChild(slice);
                donutLegend.appendChild(legendItem);
                offset += arcLen;
            });
    }

    function renderTimelineChart() {
        if (!timelineChartSvg || !timelineEmpty) return;
        timelineChartSvg.innerHTML = "";

        const items = emotionHistory.slice(-20);
        if (!items.length) {
            timelineEmpty.hidden = false;
            return;
        }
        timelineEmpty.hidden = true;

        const w = 560;
        const h = 220;
        const padX = 28;
        const padY = 24;
        const innerW = w - padX * 2;
        const innerH = h - padY * 2;

        // Horizontal grid lines (0%, 50%, 100%)
        [0, 0.5, 1].forEach((ratio) => {
            const y = padY + innerH * (1 - ratio);
            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            line.setAttribute("x1", String(padX));
            line.setAttribute("x2", String(w - padX));
            line.setAttribute("y1", String(y));
            line.setAttribute("y2", String(y));
            line.setAttribute("stroke", "rgba(148, 163, 184, 0.16)");
            line.setAttribute("stroke-dasharray", "4 4");
            timelineChartSvg.appendChild(line);

            const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
            txt.setAttribute("x", "2");
            txt.setAttribute("y", String(y + 4));
            txt.setAttribute("fill", "rgba(148, 163, 184, 0.7)");
            txt.setAttribute("font-size", "10");
            txt.textContent = `${Math.round(ratio * 100)}%`;
            timelineChartSvg.appendChild(txt);
        });

        // Gradient definition
        const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
        defs.innerHTML = `
            <linearGradient id="timelineLineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#8b5cf6"/>
                <stop offset="100%" stop-color="#3b82f6"/>
            </linearGradient>
            <linearGradient id="timelineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="rgba(139, 92, 246, 0.34)"/>
                <stop offset="100%" stop-color="rgba(59, 130, 246, 0.01)"/>
            </linearGradient>
        `;
        timelineChartSvg.appendChild(defs);

        const coords = items.map((item, idx) => {
            const x =
                items.length === 1
                    ? padX + innerW / 2
                    : padX + (idx / (items.length - 1)) * innerW;
            const y = padY + innerH * (1 - Math.max(0, Math.min(1, item.confidence || 0)));
            return { x, y, item };
        });

        if (coords.length > 1) {
            const linePoints = coords.map((p) => `${p.x},${p.y}`).join(" ");
            const areaPoints = `${coords[0].x},${padY + innerH} ${linePoints} ${
                coords[coords.length - 1].x
            },${padY + innerH}`;

            const area = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
            area.setAttribute("points", areaPoints);
            area.setAttribute("fill", "url(#timelineAreaGrad)");
            timelineChartSvg.appendChild(area);

            const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
            polyline.setAttribute("points", linePoints);
            polyline.setAttribute("fill", "none");
            polyline.setAttribute("stroke", "url(#timelineLineGrad)");
            polyline.setAttribute("stroke-width", "3");
            polyline.setAttribute("stroke-linecap", "round");
            polyline.setAttribute("stroke-linejoin", "round");
            timelineChartSvg.appendChild(polyline);
        }

        coords.forEach(({ x, y, item }) => {
            const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            dot.setAttribute("cx", String(x));
            dot.setAttribute("cy", String(y));
            dot.setAttribute("r", "6");
            dot.setAttribute("fill", EMOTION_COLORS[item.emotion] || EMOTION_COLORS.neutral);
            dot.setAttribute("stroke", "#070914");
            dot.setAttribute("stroke-width", "2");
            dot.style.cursor = "pointer";

            dot.addEventListener("mouseenter", () => {
                if (!timelineTooltip || !timelineChartWrap) return;
                const pct = Math.round((item.confidence || 0) * 100);
                timelineTooltip.textContent = `${item.label} (${pct}%) · ${item.source} · ${formatTime(
                    item.timestamp
                )}`;
                const leftPct = (x / w) * 100;
                const topPct = (y / h) * 100;
                timelineTooltip.style.left = `clamp(8px, calc(${leftPct}% - 55px), calc(100% - 190px))`;
                timelineTooltip.style.top = `max(6px, calc(${topPct}% - 38px))`;
                timelineTooltip.hidden = false;
            });

            dot.addEventListener("mouseleave", () => {
                if (timelineTooltip) timelineTooltip.hidden = true;
            });

            timelineChartSvg.appendChild(dot);
        });
    }

    function renderAnalytics() {
        if (latestDetection) {
            const pct = Math.round((latestDetection.confidence || 0) * 100);
            if (spotlightIconWrap) {
                spotlightIconWrap.innerHTML = getEmotionIconSvg(latestDetection.emotion);
                spotlightIconWrap.style.color =
                    EMOTION_COLORS[latestDetection.emotion] || EMOTION_COLORS.neutral;
            }
            if (spotlightEmotionTitle) spotlightEmotionTitle.textContent = latestDetection.label;
            if (spotlightEmotionMeta) {
                spotlightEmotionMeta.textContent = latestDetection.cues.length
                    ? `Detected cues: ${latestDetection.cues.join(", ")}`
                    : "Captured from live emotional signal analysis";
            }
            if (spotlightConfidenceValue) spotlightConfidenceValue.textContent = `${pct}%`;
            if (spotlightSourceBadge) {
                spotlightSourceBadge.textContent = `${latestDetection.source} · ${formatDateTime(
                    latestDetection.timestamp
                )}`;
            }
        } else {
            if (spotlightIconWrap) {
                spotlightIconWrap.innerHTML = getEmotionIconSvg("neutral");
                spotlightIconWrap.style.color = "";
            }
            if (spotlightEmotionTitle) spotlightEmotionTitle.textContent = "No Detection Yet";
            if (spotlightEmotionMeta) {
                spotlightEmotionMeta.textContent =
                    "Send a message in AI Chat or enable your webcam to observe live emotion metrics.";
            }
            if (spotlightConfidenceValue) spotlightConfidenceValue.textContent = "--";
            if (spotlightSourceBadge) spotlightSourceBadge.textContent = "Waiting for sensor";
        }

        renderDonutChart();
        renderTimelineChart();
        renderSpectrumBars(
            analyticsSpectrum,
            latestTextScores,
            "Awaiting first analyzed text message."
        );

        if (emotionHistoryList) {
            if (!emotionHistory.length) {
                emotionHistoryList.innerHTML =
                    '<div class="empty-inline">No emotion events logged yet.</div>';
            } else {
                emotionHistoryList.innerHTML = "";
                emotionHistory
                    .slice()
                    .reverse()
                    .forEach((item) => {
                        const row = document.createElement("div");
                        row.className = "log-row";

                        const info = document.createElement("div");
                        info.className = "log-info";
                        const pct = Math.round((item.confidence || 0) * 100);
                        info.appendChild(createEmotionPill(item.emotion, item.label, pct));

                        const txt = document.createElement("div");
                        txt.className = "log-text";
                        const title = document.createElement("strong");
                        title.textContent = item.snippet || `${item.source} scan`;
                        const sub = document.createElement("span");
                        sub.textContent = item.cues.length
                            ? `Cues: ${item.cues.join(", ")}`
                            : "Analyzed cleanly";
                        txt.appendChild(title);
                        txt.appendChild(sub);
                        info.appendChild(txt);

                        const meta = document.createElement("div");
                        meta.className = "log-meta";
                        meta.textContent = `${item.source} · ${formatTime(item.timestamp)}`;

                        row.appendChild(info);
                        row.appendChild(meta);
                        emotionHistoryList.appendChild(row);
                    });
            }
        }
    }

    function renderChatHistory() {
        if (!chatHistoryList) return;
        if (!sessions.length) {
            chatHistoryList.innerHTML = `
                <div class="glass-card empty-state-card">
                    <h3>No saved sessions yet</h3>
                    <p>Your conversations and detected emotion summaries will appear here automatically as you chat.</p>
                    <button type="button" class="btn btn-primary btn-sm" id="emptyGoChatBtn">Go to AI Chat</button>
                </div>
            `;
            const goBtn = document.getElementById("emptyGoChatBtn");
            if (goBtn) goBtn.addEventListener("click", () => switchView("chat"));
            return;
        }

        chatHistoryList.innerHTML = "";
        sessions.forEach((sess) => {
            const card = document.createElement("article");
            card.className = `glass-card session-card ${
                sess.id === activeSessionId ? "current-session" : ""
            }`;

            const head = document.createElement("div");
            head.className = "session-card-head";

            const h3 = document.createElement("h3");
            h3.textContent = sess.title || "Support Session";
            head.appendChild(h3);

            const emo = sess.dominantEmotion || "neutral";
            head.appendChild(createEmotionPill(emo, EMOTION_LABELS[emo] || "Neutral"));

            const meta = document.createElement("div");
            meta.className = "session-card-meta";
            meta.textContent = `${sess.messages.length} messages · Updated ${formatDateTime(
                sess.updatedAt
            )}`;

            const actions = document.createElement("div");
            actions.className = "session-card-actions";

            const resumeBtn = document.createElement("button");
            resumeBtn.type = "button";
            resumeBtn.className = "btn btn-primary btn-sm";
            resumeBtn.textContent = sess.id === activeSessionId ? "Open Chat" : "Resume";
            resumeBtn.addEventListener("click", () => resumeSession(sess.id));

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "btn btn-danger-soft btn-sm";
            delBtn.textContent = "Delete";
            delBtn.addEventListener("click", () => {
                sessions = sessions.filter((s) => s.id !== sess.id);
                saveJson(SESSIONS_KEY, sessions);
                if (activeSessionId === sess.id) {
                    startNewSession(false);
                }
                renderAllTelemetry();
                renderChatHistory();
                showToast("Session deleted");
            });

            actions.appendChild(resumeBtn);
            actions.appendChild(delBtn);

            card.appendChild(head);
            card.appendChild(meta);
            card.appendChild(actions);
            chatHistoryList.appendChild(card);
        });
    }

    function renderAllTelemetry() {
        updateNavCounts();
        updateTopbarAndModalityIndicators();
        renderDashboard();
        renderAnalytics();
    }

    if (exportAnalyticsBtn) {
        exportAnalyticsBtn.addEventListener("click", () => {
            const payload = {
                exportedAt: new Date().toISOString(),
                emotionHistory,
                sessionsCount: sessions.length,
            };
            const blob = new Blob([JSON.stringify(payload, null, 2)], {
                type: "application/json",
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `serene-emotion-telemetry-${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast("Telemetry JSON exported");
        });
    }

    if (clearAnalyticsBtn) {
        clearAnalyticsBtn.addEventListener("click", () => {
            emotionHistory = [];
            latestDetection = null;
            latestTextScores = null;
            saveJson(EMOTION_HISTORY_KEY, emotionHistory);
            resetEmotionPanel();
            renderAllTelemetry();
            showToast("Emotion analytics cleared");
        });
    }

    if (clearAllSessionsBtn) {
        clearAllSessionsBtn.addEventListener("click", () => {
            sessions = [];
            saveJson(SESSIONS_KEY, sessions);
            startNewSession(false);
            renderAllTelemetry();
            renderChatHistory();
            showToast("All saved chat history cleared");
        });
    }

    // ----------------------------------------------------------------------
    // Chat Submission -> Flask /api/chat
    // ----------------------------------------------------------------------
    async function handleUserSubmission(rawText) {
        const text = rawText.trim();
        if (!text || isSubmitting) return;

        if (isListening && recognition) {
            recognition.stop();
        }

        const modeUsed = pendingInputMode;
        pendingInputMode = "text";

        setComposerDisabled(true);
        const nowIso = new Date().toISOString();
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
                    history: conversationHistory.slice(-10),
                    face_emotion: latestFaceEmotion,
                    input_mode: modeUsed,
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || "Unable to process message right now.");
            }

            if (typingRow) typingRow.remove();

            const emo = data.emotion || {};
            if (emo.scores) latestTextScores = emo.scores;

            attachEmotionBadge(userRow, emo);
            updateEmotionPanel(emo);

            appendMessage("ai", data.reply, { tip: data.tip, source: data.source });

            conversationHistory.push(
                { role: "user", content: text },
                { role: "assistant", content: data.reply }
            );

            persistTurnToSession(
                {
                    role: "user",
                    content: text,
                    timestamp: nowIso,
                    inputMode: modeUsed,
                    emotion: emo,
                },
                {
                    role: "assistant",
                    content: data.reply,
                    tip: data.tip || "",
                    source: data.source || "",
                    timestamp: new Date().toISOString(),
                }
            );

            const sourceTag =
                data.multimodal && data.multimodal.face_used
                    ? modeUsed === "voice"
                        ? "Voice + Face"
                        : "Text + Face"
                    : modeUsed === "voice"
                    ? "Voice NLP"
                    : "Text NLP";

            recordEmotionEvent({
                emotion: emo.emotion || "neutral",
                label: emo.label || "Neutral",
                confidence: emo.confidence || 0,
                source: sourceTag,
                cues: emo.cues || [],
                snippet: text.slice(0, 56),
            });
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

    if (clearChatBtn) {
        clearChatBtn.addEventListener("click", () => {
            startNewSession(false);
            showToast("Started fresh conversation");
        });
    }

    if (newSessionBtn) {
        newSessionBtn.addEventListener("click", () => {
            startNewSession(true);
            showToast("New session ready");
        });
    }

    if (historyNewSessionBtn) {
        historyNewSessionBtn.addEventListener("click", () => {
            startNewSession(true);
            showToast("New session ready");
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
        updateTopbarAndModalityIndicators();
    }

    if (voiceBtn) {
        if (!SpeechRecognition) {
            voiceBtn.addEventListener("click", () => {
                if (voiceStatusValue) voiceStatusValue.textContent = "Browser unsupported";
                showToast("Voice input requires Chrome, Edge, or Safari speech recognition.");
            });
        } else {
            recognition = new SpeechRecognition();
            recognition.lang = settings.voiceLang || "en-US";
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
                const reason =
                    event.error === "not-allowed"
                        ? "Microphone permission denied"
                        : `Voice input stopped (${event.error})`;
                setVoiceUiState(
                    false,
                    event.error === "not-allowed" ? "Permission denied" : "Standby"
                );
                showToast(reason);
            };

            recognition.onend = () => {
                const hasText = Boolean(messageInput && messageInput.value.trim());
                setVoiceUiState(
                    false,
                    hasText && pendingInputMode === "voice" ? "Transcript ready" : "Standby"
                );
                if (settings.autoSendVoice && hasText && pendingInputMode === "voice" && !isSubmitting) {
                    handleUserSubmission(messageInput.value);
                }
            };

            voiceBtn.addEventListener("click", () => {
                if (isListening) {
                    recognition.stop();
                } else {
                    try {
                        recognition.lang = settings.voiceLang || "en-US";
                        recognition.start();
                    } catch (_err) {
                        recognition.stop();
                    }
                }
            });
        }
    }

    // ----------------------------------------------------------------------
    // Webcam Facial Expression Analysis (OpenCV /api/analyze-face)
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
        if (faceReticle) faceReticle.hidden = true;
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

        updateTopbarAndModalityIndicators();
    }

    function updateFaceReticle(box) {
        if (!faceReticle) return;
        if (!box || typeof box.x !== "number") {
            faceReticle.hidden = true;
            return;
        }
        // Mirror horizontally to match scaleX(-1) on #webcamVideo
        const mirroredLeft = Math.max(0, Math.min(1, 1 - box.x - box.w));
        faceReticle.style.left = `${(mirroredLeft * 100).toFixed(1)}%`;
        faceReticle.style.top = `${(box.y * 100).toFixed(1)}%`;
        faceReticle.style.width = `${(box.w * 100).toFixed(1)}%`;
        faceReticle.style.height = `${(box.h * 100).toFixed(1)}%`;
        faceReticle.hidden = false;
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
                updateFaceReticle(result.box);

                const now = Date.now();
                if (result.emotion !== lastLoggedFaceName || now - lastLoggedFaceAt >= 10000) {
                    lastLoggedFaceName = result.emotion;
                    lastLoggedFaceAt = now;
                    recordEmotionEvent({
                        emotion: result.emotion,
                        label: result.label,
                        confidence: result.confidence || 0,
                        source: "Webcam",
                        cues: result.cues || [],
                        snippet: "Live facial expression scan",
                    });
                }
            } else {
                if (faceEmotionValue) faceEmotionValue.textContent = "No face detected";
                if (webcamLivePill) {
                    webcamLivePill.textContent = "No face in frame";
                    webcamLivePill.hidden = false;
                }
                if (faceReticle) faceReticle.hidden = true;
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

            updateTopbarAndModalityIndicators();
            setTimeout(captureAndAnalyzeFrame, 600);
            webcamIntervalId = setInterval(captureAndAnalyzeFrame, Number(settings.camInterval) || 2500);
            showToast("Camera enabled — facial expressions are analyzed privately.");
        } catch (err) {
            const denied =
                err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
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
    // Mobile Sensors Drawer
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
        if (event.key === "Escape") {
            if (contextPanel && contextPanel.classList.contains("open")) {
                setPanelOpen(false);
            }
            if (appSidebar && appSidebar.classList.contains("open")) {
                setSidebarOpen(false);
            }
        }
    });

    async function loadAiEngineStatus() {
        if (!aiEngineStatusBadge || !aiEngineStatusText) return;
        try {
            const resp = await fetch("/health");
            if (!resp.ok) return;
            const data = await resp.json();
            if (data.ai_provider === "gemini") {
                aiEngineStatusBadge.textContent = "Gemini Active";
                aiEngineStatusBadge.className = "status-badge status-ready";
                aiEngineStatusText.textContent = "Google Gemini API is connected on the Flask backend.";
            } else if (data.ai_provider === "openai") {
                aiEngineStatusBadge.textContent = "OpenAI Active";
                aiEngineStatusBadge.className = "status-badge status-ready";
                aiEngineStatusText.textContent = "OpenAI-compatible API fallback is active.";
            } else {
                aiEngineStatusBadge.textContent = "Key Needed";
                aiEngineStatusBadge.className = "status-badge status-off";
                aiEngineStatusText.textContent =
                    "GEMINI_API_KEY not set — currently using local structured guidance fallback.";
            }
        } catch (_err) {
            aiEngineStatusBadge.textContent = "Unknown";
        }
    }

    // ----------------------------------------------------------------------
    // Initialize App State
    // ----------------------------------------------------------------------
    syncSettingsControls();
    renderAllTelemetry();
    renderChatHistory();
    loadAiEngineStatus();

    let initialView = "dashboard";
    try {
        const params = new URLSearchParams(window.location.search);
        const requested = params.get("view");
        if (requested && VIEW_META[requested]) {
            initialView = requested;
        }
    } catch (_err) {
        initialView = "dashboard";
    }
    switchView(initialView, false);
});
