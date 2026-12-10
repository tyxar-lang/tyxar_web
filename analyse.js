(() => {
    "use strict";

    // Tyxar Traffic configuration
    const ENDPOINT =
        "https://wkqwgpautvtavwkbpcpa.supabase.co/functions/v1/traffic";

    const API_KEY =
        "sb_publishable_ggrinviPAGeKXcVrXlB6Bg_uaRZKAnB";

    const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes
    const ACTIVITY_UPDATE_INTERVAL = 10 * 1000;

    const LAST_ACTIVITY_KEY = "tyxar_traffic_last_activity";
    const OPT_OUT_KEY = "tyxar_traffic_opt_out";

    // Allow visitors to opt out.
    function isOptedOut() {
        try {
            return localStorage.getItem(OPT_OUT_KEY) === "true";
        } catch {
            return true;
        }
    }

    function getDeviceType() {
        const ua = navigator.userAgent;

        if (/iPad|Tablet|PlayBook/i.test(ua)) {
            return "tablet";
        }

        if (
            /Android/i.test(ua) &&
            !/Mobile/i.test(ua)
        ) {
            return "tablet";
        }

        if (/Mobile|iPhone|Android|iPod/i.test(ua)) {
            return "mobile";
        }

        // Detect newer iPads which identify as Macintosh.
        if (
            navigator.platform === "MacIntel" &&
            navigator.maxTouchPoints > 1
        ) {
            return "tablet";
        }

        return "desktop";
    }

    function getReferrerHost() {
        try {
            if (!document.referrer) return "";

            const host = new URL(document.referrer).hostname;

            // Don't count navigation within Tyxar as an external referral.
            if (host === location.hostname) return "";

            return host;
        } catch {
            return "";
        }
    }

    function sendEvent(eventType) {
        if (isOptedOut()) return;

        const data = {
            event_type: eventType,
            path: location.pathname,
            referrer_host: getReferrerHost(),
            device_type: getDeviceType()
        };

        fetch(ENDPOINT, {
            method: "POST",
            mode: "cors",
            credentials: "omit",
            keepalive: true,
            headers: {
                "Content-Type": "application/json",
                "apikey": API_KEY
            },
            body: JSON.stringify(data)
        }).catch(() => {
            // Analytics failures must never affect the website.
        });
    }

    // Start or continue the current tab's session.
    function initialiseSession() {
        let lastActivity = 0;

        try {
            lastActivity = Number(
                sessionStorage.getItem(LAST_ACTIVITY_KEY)
            );
        } catch {
            return false;
        }

        const now = Date.now();
        const isNewSession =
            !lastActivity ||
            now - lastActivity > SESSION_TIMEOUT;

        try {
            sessionStorage.setItem(
                LAST_ACTIVITY_KEY,
                String(now)
            );
        } catch {
            return false;
        }

        return isNewSession;
    }

    // Update activity without writing on every interaction.
    let lastActivityUpdate = 0;

    function updateActivity() {
        if (isOptedOut()) return;

        const now = Date.now();

        if (
            now - lastActivityUpdate <
            ACTIVITY_UPDATE_INTERVAL
        ) {
            return;
        }

        lastActivityUpdate = now;

        try {
            sessionStorage.setItem(
                LAST_ACTIVITY_KEY,
                String(now)
            );
        } catch {
            // Storage may be unavailable.
        }
    }

    // Public opt-out controls.
    window.TyxarTraffic = {
        optOut() {
            try {
                localStorage.setItem(OPT_OUT_KEY, "true");
                sessionStorage.removeItem(LAST_ACTIVITY_KEY);
            } catch { }
        },

        optIn() {
            try {
                localStorage.removeItem(OPT_OUT_KEY);
            } catch { }
        }
    };

    if (isOptedOut()) return;

    const newSession = initialiseSession();

    // Every page load counts as a page view.
    sendEvent("page_view");

    // A reload within 30 minutes does not create a new session.
    if (newSession) {
        sendEvent("session_start");
    }

    // Track meaningful activity in this tab.
    [
        "pointerdown",
        "keydown",
        "scroll",
        "touchstart"
    ].forEach(eventName => {
        window.addEventListener(
            eventName,
            updateActivity,
            { passive: true }
        );
    });

})();