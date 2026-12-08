/**
 * Serene AI — Shared Theme Controller
 * Defaults to dark mode and persists user choice in localStorage.
 */

(() => {
    const STORAGE_KEY = "serene_theme";

    function getSavedTheme() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            return stored === "light" || stored === "dark" ? stored : "dark";
        } catch (_err) {
            return "dark";
        }
    }

    function applyTheme(theme) {
        const next = theme === "light" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);

        try {
            localStorage.setItem(STORAGE_KEY, next);
        } catch (_err) {
            // Ignore storage restrictions
        }

        document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
            const label = btn.querySelector("[data-theme-label]");
            const iconSun = btn.querySelector(".icon-sun");
            const iconMoon = btn.querySelector(".icon-moon");
            const isDark = next === "dark";

            btn.setAttribute("aria-pressed", String(!isDark));
            if (label) {
                label.textContent = isDark ? "Light Mode" : "Dark Mode";
            }
            if (iconSun) iconSun.hidden = !isDark;
            if (iconMoon) iconMoon.hidden = isDark;
        });

        document.querySelectorAll("input[data-theme-checkbox]").forEach((input) => {
            input.checked = next === "dark";
        });

        window.dispatchEvent(new CustomEvent("serene:themechange", { detail: { theme: next } }));
    }

    // Apply immediately before paint
    applyTheme(getSavedTheme());

    document.addEventListener("DOMContentLoaded", () => {
        applyTheme(getSavedTheme());

        document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const current = document.documentElement.getAttribute("data-theme") || "dark";
                applyTheme(current === "dark" ? "light" : "dark");
            });
        });

        document.querySelectorAll("input[data-theme-checkbox]").forEach((input) => {
            input.addEventListener("change", () => {
                applyTheme(input.checked ? "dark" : "light");
            });
        });
    });

    window.SereneTheme = {
        get: getSavedTheme,
        set: applyTheme,
    };
})();
