// Time table page rendering (index2.html)

/**
 * Renders the time table page showing reference times for all levels
 */
function renderTimeTablePage()
{
    if (!getActiveLevels().length) {
        renderPlaceholderTable();
        return;
    }

    const hasIslands = activeGame === "cuphead";
    const personalTimes = getStoredPersonalTimes();
    let levelIndex = 0;
    let html = `
<table class="reference-table">
<colgroup>${hasIslands ? '<col class="reference-isle">' : ''}<col class="reference-boss"><col span="${ranks.length}"></colgroup>
<thead>
<tr>
    ${hasIslands ? `<th class="island sticky-col-1">${t("header.islands")}</th>` : ""}
    <th class="boss ${hasIslands ? "sticky-col-2" : "split-cell"}">${hasIslands ? t("header.levels") : t("personal.split")}</th>
    ${ranks.map(rank => `<th class="rank-col">${rank}</th>`).join("")}
</tr>
</thead>
<tbody>
`;

    const renderLevelRow = (boss, island = null, index = 0) =>
    {
        if (!boss.times && boss.fRankTime) {
            boss.times = generateRankTimes(boss.fRankTime, {
                wrTime: boss.wrTime,
                fallbackMultipliers: getActiveRankMultipliers()
            });
        }

        const personal = parseTime(personalTimes["personal-time-" + levelIndex++] || "");
        const currentRank = personal === null ? null : getRankIndexForTime(personal, boss.times);
        html += "<tr>";
        if (island && index === 0) {
            html += `
            <td rowspan="${island.levels.length}" class="island isle-artwork" style="background-color:${island.color}; color:${island.textcolor}; ${isleArtworkStyle(island.name, island.color)}">
                ${escapeAttribute(cupheadDisplayName(island.name))}
            </td>`;
        }

        const badge = currentRank === null ? "" : "<span class=\"reference-rank-badge\">" + ranks[currentRank] + "</span>";
        html += createBossCellMarkup(boss).replace("</span>", "</span>" + badge);
        boss.times.forEach((time, rankIndex) =>
        {
            const style = getRankStyle(rankIndex);
            const fontWeight = style.fontWeight || "inherit";
            if (rankIndex === currentRank) {
                const text = "<span class=\"reference-current-time\">" + formatTime(time) + "</span>";
                html += "<td class=\"rank-col rank-" + rankIndex + "\" style=\"background:" + style.background + ";color:" + style.color + "\">" + (rankIndex === 0 && boss.wrUrl ? "<a class=\"wr-link\" href=\"" + escapeAttribute(boss.wrUrl) + "\" target=\"_blank\" rel=\"noopener\">" + text + "</a>" : text) + "</td>";
                return;
            }
            if (rankIndex === 0 && boss.wrUrl) {
                html += `
            <td class="rank-col rank-0" style="background: ${style.background}; color: ${style.color}; font-weight: ${fontWeight};">
                <a class="wr-link" href="${escapeAttribute(boss.wrUrl)}" target="_blank" rel="noopener" title="${escapeAttribute(boss.wrPlayer ? boss.wrPlayer + ' — ' + formatTime(time) : formatTime(time))}" style="color: ${style.color}; font-weight: ${fontWeight};">
                    ${formatTime(time)}
                </a>
            </td>`;
            } else {
                html += `<td class="rank-col rank-${rankIndex}" style="background: ${style.background}; color: ${style.color}; font-weight: ${fontWeight};">${formatTime(time)}</td>`;
            }
        });
        html += "</tr>";
    };

    if (hasIslands) {
        for (const island of getActiveIslands()) {
            island.levels.forEach((boss, index) => renderLevelRow(boss, island, index));
        }
    } else {
        getActiveLevels().forEach(boss => renderLevelRow(boss));
        html += `<tr class="hollow-knight-total-row">
            <th class="split-cell total-label">${t("header.total")}</th>
            ${getActiveLevelRankTotals().map((time, rankIndex) => {
                const style = getRankStyle(rankIndex);
                return `<td class="rank-col rank-${rankIndex}" style="background:${style.background};color:${style.color}">${formatTime(time)}</td>`;
            }).join("")}
        </tr>`;
    }

    html += `
</tbody>
</table>
`;

    table.innerHTML = html;
    totals.hidden = !hasIslands;
    if (hasIslands) renderTimeTableTotals();


}

/**
 * Renders the totals table showing island times, residual, and sob for each rank
 */
function renderTimeTableTotals()
{
    let totalsHtml = `
<table class="reference-table">
<colgroup><col class="reference-total-label"><col span="${ranks.length}"></colgroup>
<thead>
<tr>
    <th class="island sticky-col-1">${t("header.isle-times")}</th>
    ${ranks.map(rank => `<th class="rank-col">${rank}</th>`).join("")}
</tr>
</thead>
<tbody>
`;

    const activeIslands = getActiveIslands();

    for (let i = 0; i < activeIslands.length; i++) {
        const rowStyle = totalsRowsStyles.find(r => r.name === activeIslands[i].name) || { background: "#333", color: "#fff" };
        totalsHtml += `
    <tr>
        <td class="island sticky-col-1 isle-artwork" style="background-color: ${rowStyle.background}; color: ${rowStyle.color}; ${isleArtworkStyle(activeIslands[i].name, rowStyle.background)}">${escapeAttribute(cupheadDisplayName(activeIslands[i].name))}</td>
        ${ranks.map((_, rankIndex) =>
        {
            const total = getIslandTotal(i, rankIndex);
            const style = getRankStyle(rankIndex);
            return `
            <td class="rank-${rankIndex}" style="background: ${style.background}; color: ${style.color}; font-weight: ${style.fontWeight || "inherit"};">
                ${formatTime(total)}
            </td>
            `;
        }).join("")}
    </tr>
    `;
    }

    const sobStyle = totalsRowsStyles.find(r => r.name === "Sob") || { background: "#333", color: "#fff" };

    totalsHtml += `
<tr data-tooltip="${escapeAttribute(t("tooltip.sob"))}">
    <td class="island sticky-col-1" style="background: ${sobStyle.background}; color: ${sobStyle.color};">${t("header.sob")}</td>
    ${ranks.map((_, rankIndex) =>
    {
        const total = getSobTotal(rankIndex);
        const style = getRankStyle(rankIndex);
        return `
        <td class="rank-${rankIndex}" style="background: ${style.background}; color: ${style.color}; font-weight: ${style.fontWeight || "inherit"};">
            ${formatTime(total)}
        </td>
        `;
    }).join("")}
</tr>
`;

    totalsHtml += `
</tbody>
</table>
`;

    totals.innerHTML = totalsHtml;

    // Set up tooltips for Residual and Sob rows
    const tooltipRows = totals.querySelectorAll("[data-tooltip]");
    let infoTooltip = document.querySelector(".info-tooltip");
    if (!infoTooltip) {
        infoTooltip = document.createElement("div");
        infoTooltip.className = "info-tooltip";
        infoTooltip.style.position = "fixed";
        infoTooltip.style.zIndex = "10000";
        infoTooltip.style.pointerEvents = "none";
        infoTooltip.style.opacity = "0";
        infoTooltip.style.transition = "opacity 0.15s ease";
        document.body.appendChild(infoTooltip);
    }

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
