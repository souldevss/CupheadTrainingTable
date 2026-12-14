// Personal times page rendering (index.html)

/**
 * Calculates the brightness of a hex color (0-255)
 * @param {string} hex - Hex color string (e.g., "#ffffff" or "#fff")
 * @returns {number} Brightness value (0-255)
 */
function getBrightness(hex)
{
    const hexValue = hex.replace("#", "");
    const r = parseInt(hexValue.substr(0, 2), 16);
    const g = parseInt(hexValue.substr(2, 2), 16);
    const b = parseInt(hexValue.substr(4, 2), 16);
    return (r * 299 + g * 587 + b * 114) / 1000;
}

/**
 * Renders the personal times page with input fields for user's times
 */
function renderPersonalTimesPage()
{
    if (!getActiveLevels().length) {
        renderPlaceholderTable();
        return;
    }

    const storedTimes = getStoredPersonalTimes();
    let levelCounter = 0;
    const hasIslands = activeGame === "cuphead";
    const rowStyle = getPersonalRankStyle(null);
    const renderLevelRow = boss => {
        const index = levelCounter++;
        const inputId = `personal-time-${index}`;
        return `<tr>${createBossCellMarkup(boss)}
        <td class="personal-time-col">
            <div class="time-input-wrapper" data-time-wrapper="${index}">
                <input
                    id="${inputId}"
                    class="time-input"
                    type="text"
                    inputmode="decimal"
                    autocomplete="off"
                    placeholder="0:00.00"
                    value="${escapeAttribute(storedTimes[inputId] || "")}"
                    data-level-index="${index}"
                >
                <span class="time-rank-display" data-rank-output="${index}" style="background: ${rowStyle.background}; color: ${rowStyle.color};">-</span>
            </div>
        </td></tr>`;
    };

    document.querySelector(".board-layout").classList.toggle("training-board", hasIslands);
    let html;
    if (hasIslands) {
        const groups = [];
        for (const island of getActiveIslands()) {
            if (groups.length && (activeCategory.id === "DLC" || island.name === "Inkwell Hell")) groups.at(-1).push(island);
            else groups.push([island]);
        }
        const renderIsle = island => `<table class="training-isle">
<colgroup><col><col class="training-time-width"></colgroup>
<thead><tr><th colspan="2" class="isle-artwork" style="background-color:${island.color}; color:${island.textcolor}; ${isleArtworkStyle(island.name, island.color)}">${escapeAttribute(cupheadDisplayName(island.name))}</th></tr></thead>
<tbody>${island.levels.map(renderLevelRow).join("")}</tbody></table>`;
        html = groups.map(group => `<div class="training-isle-group">${group.map(renderIsle).join("")}</div>`).join("");
    } else {
        html = `<table class="personal-table">
<thead><tr><th class="boss split-cell">${t("personal.split")}</th><th class="personal-time-col"></th></tr></thead>
<tbody>${getActiveLevels().map(renderLevelRow).join("")}</tbody></table>`;
    }

    table.innerHTML = html;
    renderPersonalTotals();
    syncAllPersonalRanks();
    renderRankChart();

    const personalInputs = [...table.querySelectorAll(".time-input")];

    personalInputs.forEach(input => {
        let loopAudio = null;

        const startLoopSound = () => {
            if (loopAudio) {
                loopAudio.pause();
                loopAudio.currentTime = 0;
            }
            loopAudio = new Audio(APP_SOUND_URLS.loop);
            loopAudio.loop = true;
            loopAudio.volume = 0.01;
            loopAudio.play().catch(() => {});
        };

        const stopLoopSound = () => {
            if (loopAudio) {
                loopAudio.pause();
                loopAudio.currentTime = 0;
            }
            playSound(APP_SOUND_URLS.loopEnd, 0.1);
        };

        input.addEventListener("focus", () => {
            startLoopSound();
        });

        input.addEventListener("blur", stopLoopSound);

        input.addEventListener("input", () => {
            storedTimes[input.id] = input.value;
            localStorage.setItem(getPersonalTimesStorageKey(), JSON.stringify(storedTimes));
            syncPersonalRank(input);
            renderPersonalTotals();
            renderRankChart();
        });
    });
}

/**
 * Renders the personal totals table showing user's times and ranks for each island
 */
function renderPersonalTotals()
{
    totals.hidden = false;
    const totalsData = getPersonalTotalsData();
    if (activeGame !== "cuphead") {
        const { total, thresholds } = totalsData[0];
        const rank = total === null ? null : getRankIndexForTime(total, thresholds);
        const style = getInterpolatedRankStyle(total, thresholds);
        totals.innerHTML = `<table class="personal-totals-table hollow-knight-personal-total"><tbody>
            <tr class="hollow-knight-total-row">
                <th class="total-label">${t("header.total")}</th>
                <td class="personal-time-col">
                    <div class="time-input-wrapper total-time-wrapper">
                        <span>${total === null ? "—" : formatTime(total)}</span>
                        <span class="time-rank-display" style="background:${style.background};color:${style.color}">${rank === null ? "—" : ranks[rank]}</span>
                    </div>
                </td>
            </tr></tbody></table>`;
        return;
    }
    let totalsHtml = `
<table class="personal-totals-table">
<thead>
<tr>
    <th class="island sticky-col-1">${t("header.total")}</th>
    <th class="personal-time-col"></th>
</tr>
</thead>
<tbody>
`;

    totalsData.filter(row => row.name !== "Residual").forEach(row =>
    {
        const rowStyle = totalsRowsStyles.find(r => r.name === row.name) || { background: "#333", color: "#fff" };
        const rankIndex = row.total === null ? null : getRankIndexForTime(row.total, row.thresholds);
        const rankStyle = getPersonalRankStyle(rankIndex);

        let tooltipAttr = "";
        if (row.name === "Residual") {
            tooltipAttr = `data-tooltip="${escapeAttribute(t("tooltip.residual"))}"`;
        } else if (row.name === "Sob") {
            tooltipAttr = `data-tooltip="${escapeAttribute(t("tooltip.sob"))}"`;
        }

        totalsHtml += `
    <tr ${tooltipAttr}>
        <td class="island sticky-col-1 isle-artwork" style="background-color: ${rowStyle.background}; color: ${rowStyle.color}; ${isleArtworkStyle(row.name, rowStyle.background)}">${escapeAttribute(cupheadDisplayName(row.name))}</td>
        <td class="personal-time-col" style="background: ${rankStyle.background}; color: ${rankStyle.color};">
            <div class="time-input-wrapper" style="background: transparent !important; justify-content: space-between; padding: 1px 6px;">
                <span>${row.total === null ? "-" : formatTime(row.total)}</span>
                <span class="time-rank-display" style="background: ${rankStyle.background}; color: ${rankStyle.color};">
                    ${rankIndex === null ? "-" : ranks[rankIndex]}
                </span>
            </div>
        </td>
    </tr>
    `;
    });

    totalsHtml += `
</tbody>
</table>
`;

    totals.innerHTML = totalsHtml;

    const tooltipRows = totals.querySelectorAll("[data-tooltip]");
    let infoTooltip = document.querySelector(".info-tooltip");
    if (!infoTooltip) infoTooltip = document.createElement("div");
    infoTooltip.className = "info-tooltip";
    infoTooltip.style.position = "fixed";
    infoTooltip.style.zIndex = "10000";
    infoTooltip.style.pointerEvents = "none";
    infoTooltip.style.opacity = "0";
    infoTooltip.style.transition = "opacity 0.15s ease";
    if (!infoTooltip.isConnected) document.body.appendChild(infoTooltip);

    tooltipRows.forEach(row => {
        row.addEventListener("mouseenter", () => {
            infoTooltip.textContent = row.dataset.tooltip;
            infoTooltip.style.opacity = "1";
        });

        row.addEventListener("mousemove", (e) => {
            infoTooltip.style.left = `${e.clientX + 12}px`;
            infoTooltip.style.top = `${e.clientY + 12}px`;
        });

        row.addEventListener("mouseleave", () => {
            infoTooltip.style.opacity = "0";
        });
    });
}

/**
 * Renders the rank distribution chart showing statistics about user's performance
 */
function renderRankChart()
{
    if (!rankChart) return;
    const entries = getPersonalTimeEntries().filter(e => e.seconds !== null);
    const groups = ranks.map((rank, index) => ({
        rank, style: getRankStyle(index),
        bosses: entries.filter(e => getRankIndexForTime(e.seconds,e.level.times) === index)
    })).filter(g => g.bosses.length);
    rankChart.innerHTML = '<div class="rank-chart-header"><h2>' + t("personal.rank-distribution") +
        '</h2><span>' + entries.length + ' / ' + getTotalLevelCount() + '</span></div>' +
        (groups.length ? groups.map(group => '<div class="rank-chart-row"><span class="rank-chart-badge" style="background:' +
            group.style.background + ';color:' + group.style.color + '">' + group.rank + '</span><span>' +
            group.bosses.length + '</span><div class="rank-chart-bosses">' +
            group.bosses.map(e => '<img src="' + escapeAttribute(e.level.icon) + '" alt="' +
                escapeAttribute(cupheadDisplayName(e.level.name)) + '" title="' + escapeAttribute(cupheadDisplayName(e.level.name)) + '">').join('') +
            '</div></div>').join('') : '<div class="rank-chart-empty">' + t("personal.no-times") + '</div>');
    if (!rankChartPie) return;
    let end = 0;
    const slices = groups.map(group => {
        const start = end;
        end += group.bosses.length / entries.length * 100;
        return group.style.background + ' ' + start + '% ' + end + '%';
    });
    rankChartPie.innerHTML = groups.length ? '<div class="rank-chart-pie" role="img" aria-label="' +
        escapeAttribute(t("personal.rank-distribution")) + '" style="background:conic-gradient(' + slices.join(',') + ')"></div>' : '';
}
function renderPlaceholderTable()
{
    table.innerHTML = `
    <div class="placeholder-table">
        <h2>${activeCategory.title}</h2>
        <p>${activeCategory.description}</p>
        <table>
            <thead>
                <tr>
                    <th>${t("personal.placeholder.section")}</th>
                    <th>${t("personal.placeholder.status")}</th>
                    <th>${t("personal.placeholder.times")}</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>${activeCategory.label}</td>
                    <td>${t("personal.placeholder.label")}</td>
                    <td>${t("personal.placeholder.coming")}</td>
                </tr>
            </tbody>
        </table>
    </div>
    `;
    totals.innerHTML = "";

    if (rankChart) {
        rankChart.innerHTML = "";
    }

    if (rankChartPie) {
        rankChartPie.innerHTML = "";
    }
}

if (isPersonalTimesPage) {
    document.addEventListener("keydown", event => {
        if (event.key !== "Enter" && event.key !== "NumpadEnter") return;
        const inputs = [...table.querySelectorAll(".time-input")];
        if (!inputs.length) return;
        const index = inputs.indexOf(document.activeElement);
        if (document.activeElement instanceof HTMLInputElement && index < 0) return;
        event.preventDefault();
        const next = inputs[(index + 1) % inputs.length];
        if (index >= 0) inputs[index].dispatchEvent(new Event("blur", { bubbles: true }));
        next.focus();
        next.select();
    });
}
