/**
 * Serene — Homepage Interactivity
 * Handles mobile navigation, interactive mood preview, and guided breathing orb.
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

    // 2. Interactive Mood State Preview
    const moodData = {
        anxious: {
            badge: "Anxious",
            text: "Worried & tense",
            voice: "Fast cadence",
            face: "Furrowed brow",
            user: "\"My thoughts won't slow down tonight and I feel like I'm falling behind on everything.\"",
            ai: "It sounds like you're carrying a lot of pressure right now. You don't have to solve everything tonight—let's take one slow breath together and break down just the next small step."
        },
        overwhelmed: {
            badge: "Overwhelmed",
            text: "High cognitive load",
            voice: "Heavy sighs",
            face: "Tired expression",
            user: "\"Everything hit at once today and I don't even know where to start.\"",
            ai: "When everything demands attention at once, feeling stuck is completely understandable. Let's pause the noise for a moment—what is the single heaviest thing on your mind?"
        },
        low: {
            badge: "Low Energy",
            text: "Subdued & quiet",
            voice: "Soft, slow tone",
            face: "Downcast gaze",
            user: "\"I just feel drained and kind of disconnected from everything today.\"",
            ai: "Thank you for sharing how drained you feel. You don't need to force cheerfulness here. We can just sit with this gently or talk through whatever feels manageable."
        },
        reflective: {
            badge: "Reflective",
            text: "Open & thoughtful",
            voice: "Steady, calm pace",
            face: "Relaxed focus",
            user: "\"I'm trying to make sense of how my week went and protect my peace better.\"",
            ai: "Taking time to check in with yourself is a meaningful habit. What moment stood out most this week—either something that energized you or drained you?"
        }
    };

    const moodPills = document.querySelectorAll(".mood-pill");
    const moodBadge = document.getElementById("previewMoodBadge");
    const signalText = document.getElementById("signalText");
    const signalVoice = document.getElementById("signalVoice");
    const signalFace = document.getElementById("signalFace");
    const userMsg = document.getElementById("previewUserMsg");
    const aiMsg = document.getElementById("previewAiMsg");

    moodPills.forEach((pill) => {
        pill.addEventListener("click", () => {
            const key = pill.dataset.mood;
            const entry = moodData[key];
            if (!entry) return;

            moodPills.forEach((p) => p.classList.remove("active"));
            pill.classList.add("active");

            if (moodBadge) moodBadge.textContent = entry.badge;
            if (signalText) signalText.textContent = entry.text;
            if (signalVoice) signalVoice.textContent = entry.voice;
            if (signalFace) signalFace.textContent = entry.face;
            if (userMsg) userMsg.textContent = entry.user;
            if (aiMsg) aiMsg.textContent = entry.ai;
        });
    });

    // 3. Guided 4-4-6 Breathing Exercise Widget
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

        // Inhale (4s)
        breathOrb.className = "breath-orb inhale";
        if (breathPhase) breathPhase.textContent = "Breathe in gently...";
        if (breathHint) breathHint.textContent = "Inhale slowly for 4 seconds";

        breathTimers.push(
            setTimeout(() => {
                if (!breathingActive) return;
                // Hold (4s)
                breathOrb.className = "breath-orb hold";
                if (breathPhase) breathPhase.textContent = "Hold softly...";
                if (breathHint) breathHint.textContent = "Rest in stillness for 4 seconds";

                breathTimers.push(
                    setTimeout(() => {
                        if (!breathingActive) return;
                        // Exhale (6s)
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
                if (breathPhase) breathPhase.textContent = "Need a quiet pause?";
                if (breathHint) breathHint.textContent = "Try a gentle 4-4-6 calming breath";
                breathToggle.textContent = "Breathe";
            }
        });
    }
});
