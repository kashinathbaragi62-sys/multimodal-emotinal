/**
 * Serene AI — Landing Page Interactivity
 * Handles mobile nav, personalized greeting, real /api/chat emotion preview,
 * and the guided 4-4-6 breathing exercise orb.
 */

document.addEventListener("DOMContentLoaded", () => {
    // 1. Mobile Navigation Toggle
    const navToggle = document.getElementById("navToggle");
    const primaryNav = document.getElementById("primaryNav");

    if (navToggle && primaryNav) {
        navToggle.addEventListener("click", () => {
            const isOpen = primaryNav.classList.toggle("open");
            navToggle.setAttribute("aria-expanded", String(isOpen));
        });

        primaryNav.querySelectorAll("a, button").forEach((item) => {
            item.addEventListener("click", () => {
                primaryNav.classList.remove("open");
                navToggle.setAttribute("aria-expanded", "false");
            });
        });
    }

    // 2. Personalized Greeting
    const landingGreeting = document.getElementById("landingGreeting");
    if (landingGreeting) {
        const hour = new Date().getHours();
        const period = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
        let userName = "";
        try {
            const settings = JSON.parse(localStorage.getItem("serene_settings_v1") || "{}");
            userName = (settings.userName || "").trim();
        } catch (_err) {
            userName = "";
        }
        landingGreeting.textContent = userName
            ? `${period}, ${userName} • Multimodal Emotion AI`
            : `${period} • Multimodal Emotion Intelligence`;
    }

    // 3. Live Flask /api/chat Tester on Landing Preview Card
    const moodPills = document.querySelectorAll(".mood-pill");
    const moodBadge = document.getElementById("previewMoodBadge");
    const signalText = document.getElementById("signalText");
    const signalConfidence = document.getElementById("signalConfidence");
    const signalCues = document.getElementById("signalCues");
    const userMsg = document.getElementById("previewUserMsg");
    const aiMsg = document.getElementById("previewAiMsg");

    moodPills.forEach((pill) => {
        pill.addEventListener("click", async () => {
            const prompt = pill.dataset.prompt;
            if (!prompt) return;

            moodPills.forEach((p) => p.classList.remove("active"));
            pill.classList.add("active");

            if (userMsg) userMsg.textContent = `"${prompt}"`;
            if (aiMsg) aiMsg.textContent = "Analyzing emotional cues via /api/chat...";
            if (signalText) signalText.textContent = "Analyzing...";
            if (signalConfidence) signalConfidence.textContent = "--";
            if (signalCues) signalCues.textContent = "...";

            try {
                const resp = await fetch("/api/chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ message: prompt, history: [] }),
                });
                const data = await resp.json();
                if (!resp.ok) throw new Error(data.error || "API error");

                const emo = data.emotion || {};
                const pct = Math.round((emo.confidence || 0) * 100);
                if (moodBadge) {
                    moodBadge.className = `emotion-pill emotion-${emo.emotion || "neutral"}`;
                    moodBadge.textContent = `${emo.label || "Neutral"} · ${pct}%`;
                }
                if (signalText) signalText.textContent = emo.label || "Neutral";
                if (signalConfidence) signalConfidence.textContent = `${pct}%`;
                if (signalCues) {
                    signalCues.textContent =
                        emo.cues && emo.cues.length ? emo.cues.join(", ") : "general tone";
                }
                if (aiMsg) aiMsg.textContent = data.reply;
            } catch (_err) {
                if (signalText) signalText.textContent = "Offline";
                if (aiMsg) {
                    aiMsg.textContent =
                        "Could not reach /api/chat. Start the Flask server to test live emotion detection.";
                }
            }
        });
    });

    // 4. Guided 4-4-6 Breathing Exercise Widget
    const breathOrb = document.getElementById("breathOrb");
    const breathPhase = document.getElementById("breathPhase");
    const breathHint = document.getElementById("breathHint");
    const breathToggle = document.getElementById("breathToggle");

    let breathingActive = false;
    let breathTimers = [];

    function clearBreathTimers() {
        breathTimers.forEach((id) => clearTimeout(id));
        breathTimers = [];
    }

    function runBreathCycle() {
        if (!breathingActive || !breathOrb) return;

        breathOrb.className = "breath-orb inhale";
        if (breathPhase) breathPhase.textContent = "Breathe in gently...";
        if (breathHint) breathHint.textContent = "Inhale slowly for 4 seconds";

        breathTimers.push(
            setTimeout(() => {
                if (!breathingActive) return;
                breathOrb.className = "breath-orb hold";
                if (breathPhase) breathPhase.textContent = "Hold softly...";
                if (breathHint) breathHint.textContent = "Rest in stillness for 4 seconds";

                breathTimers.push(
                    setTimeout(() => {
                        if (!breathingActive) return;
                        breathOrb.className = "breath-orb exhale";
                        if (breathPhase) breathPhase.textContent = "Breathe out slowly...";
                        if (breathHint) breathHint.textContent = "Release tension over 6 seconds";

                        breathTimers.push(setTimeout(runBreathCycle, 6000));
                    }, 4000)
                );
            }, 4000)
        );
    }

    if (breathToggle) {
        breathToggle.addEventListener("click", () => {
            breathingActive = !breathingActive;
            if (breathingActive) {
                breathToggle.textContent = "Pause";
                runBreathCycle();
            } else {
                clearBreathTimers();
                if (breathOrb) breathOrb.className = "breath-orb";
                if (breathPhase) breathPhase.textContent = "Need a quiet reset?";
                if (breathHint) breathHint.textContent = "Try a guided 4-4-6 calming breath";
                breathToggle.textContent = "Breathe";
            }
        });
    }
});
