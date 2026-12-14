(() => {
    const key = "trainingTableTheme";
    const root = document.documentElement;
    root.dataset.theme = localStorage.getItem(key) === "light" ? "light" : "dark";
    document.addEventListener("DOMContentLoaded", () => {
        const flag = document.getElementById("lang-toggle-btn");
        if (!flag) return;
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "theme-toggle";
        function refresh() {
            const light = root.dataset.theme === "light";
            toggle.dataset.i18nAriaLabel = light ? "ui.dark-mode" : "ui.light-mode";
            toggle.setAttribute("aria-label", t(toggle.dataset.i18nAriaLabel));
            const image = document.createElement("img");
            image.src = "assets/icons/" + (light ? "dark mode.png" : "light mode.png");
            image.alt = "";
            toggle.replaceChildren(image);
        }
        toggle.addEventListener("click", () => {
            root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
            localStorage.setItem(key, root.dataset.theme);
            refresh();
            if (typeof window.redrawCurveGraph === "function") window.redrawCurveGraph();
        });
        flag.after(toggle);
        refresh();
    });
})();
