(() => {
    "use strict";

    const ENDPOINT = "https://wkqwgpautvtavwkbpcpa.supabase.co/functions/v1/traffic-stats";
    const API_KEY = "sb_publishable_ggrinviPAGeKXcVrXlB6Bg_uaRZKAnB";

    const number = value => new Intl.NumberFormat().format(Number(value || 0));
    const byId = id => document.getElementById(id);

    function clear(node) {
        while (node.firstChild) node.removeChild(node.firstChild);
    }

    function emptyMessage(node, message) {
        clear(node);
        const p = document.createElement("p");
        p.className = "analytics-muted";
        p.textContent = message;
        node.appendChild(p);
    }

    function renderBars(containerId, items, formatter = item => item.name) {
        const container = byId(containerId);
        clear(container);

        if (!items || !items.length) {
            emptyMessage(container, "No data recorded in this period.");
            return;
        }

        const max = Math.max(1, ...items.map(item => Number(item.page_views || 0)));

        items.forEach(item => {
            const row = document.createElement("div");
            row.className = "analytics-row";

            const label = document.createElement("span");
            label.className = "analytics-row-label";
            label.textContent = formatter(item);

            const value = document.createElement("strong");
            value.className = "analytics-row-value";
            value.textContent = number(item.page_views);

            const bar = document.createElement("div");
            bar.className = "analytics-bar";
            const fill = document.createElement("span");
            fill.style.width = `${Math.max(0, Number(item.page_views || 0) / max * 100)}%`;
            bar.appendChild(fill);

            row.append(label, value, bar);
            container.appendChild(row);
        });
    }

    function renderDaily(items) {
        const container = byId("daily-chart");
        clear(container);

        if (!items || !items.length) {
            emptyMessage(container, "No data recorded in this period.");
            return;
        }

        const max = Math.max(1, ...items.map(item => Number(item.page_views || 0)));
        items.forEach(item => {
            const row = document.createElement("div");
            row.className = "analytics-row";

            const label = document.createElement("span");
            label.className = "analytics-row-label";
            const date = new Date(`${item.name}T00:00:00`);
            label.textContent = Number.isNaN(date.getTime())
                ? item.name
                : date.toLocaleDateString(undefined, { day: "numeric", month: "short" });

            const value = document.createElement("strong");
            value.className = "analytics-row-value";
            value.textContent = number(item.page_views);

            const bar = document.createElement("div");
            bar.className = "analytics-bar";
            const fill = document.createElement("span");
            fill.style.width = `${Math.max(0, Number(item.page_views || 0) / max * 100)}%`;
            bar.appendChild(fill);

            row.append(label, value, bar);
            container.appendChild(row);
        });
    }

    async function loadAnalytics() {
        const status = byId("analytics-status");
        const updated = byId("analytics-updated");
        status.textContent = "";
        status.classList.remove("analytics-error");
        updated.textContent = "Refreshing…";

        try {
            const response = await fetch(ENDPOINT, {
                method: "GET",
                mode: "cors",
                credentials: "omit",
                cache: "no-store",
                headers: { "apikey": API_KEY }
            });

            if (!response.ok) throw new Error(`Analytics request failed (${response.status})`);

            const data = await response.json();
            if (!data.ok) throw new Error(data.error || "Could not load analytics.");

            byId("total-page-views").textContent = number(data.totals.page_views);
            byId("total-sessions").textContent = number(data.totals.sessions);

            renderDaily(data.daily);
            renderBars("top-pages", data.pages, item => item.name);
            renderBars("top-referrers", data.referrers, item => item.name);
            renderBars("device-breakdown", data.devices, item => item.name);

            const generated = new Date(data.generated_at);
            updated.textContent = `Updated ${generated.toLocaleString()}`;
        } catch (error) {
            updated.textContent = "Analytics unavailable";
            status.textContent = error.message || "Unable to load analytics.";
            status.classList.add("analytics-error");
            ["daily-chart", "top-pages", "top-referrers", "device-breakdown"]
                .forEach(id => emptyMessage(byId(id), "Analytics data could not be loaded."));
        }
    }

    document.addEventListener("DOMContentLoaded", () => {
        byId("analytics-refresh").addEventListener("click", loadAnalytics);
        loadAnalytics();
    });
})();
