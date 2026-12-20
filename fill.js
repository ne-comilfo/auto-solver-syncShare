globalThis.__syncshareFillPage = () => {
  const TOAST_ID = "syncshare-stat-fill-result";
  const STATUS = {
    selected: { text: "Выбрано", color: "#286747", background: "#EAF4EC" },
    already: { text: "Уже соответствует", color: "#286747", background: "#EAF4EC" },
    changed: { text: "Изменено", color: "#94612C", background: "#FAF0E3" },
    tie: { text: "Ничья", color: "#826817", background: "#F8F3DE" },
    noAnswers: { text: "Пока нет ответов", color: "#9B4A4A", background: "#F9ECEB" },
    unsupported: { text: "Не поддерживается", color: "#9B4A4A", background: "#F9ECEB" },
    unavailable: { text: "Нет подходящего варианта", color: "#9B4A4A", background: "#F9ECEB" },
    failed: { text: "Не удалось применить", color: "#9B4A4A", background: "#F9ECEB" }
  };

  function clearStatus(button) {
    const next = button.nextElementSibling;
    if (next?.dataset.syncshareFillStatus) next.remove();
  }

  function markStatus(button, status) {
    clearStatus(button);
    const badge = document.createElement("div");
    const { text, color, background } = STATUS[status];
    badge.dataset.syncshareFillStatus = status;
    badge.textContent = text;
    badge.style.cssText = [
      "all:initial", "display:inline-flex", "align-items:center", "vertical-align:middle",
      "margin-left:6px", "padding:2px 6px", "border-radius:5px", "white-space:nowrap",
      "font:500 12px/1.3 system-ui,sans-serif", "pointer-events:none",
      `color:${color}`, `background:${background}`
    ].join(";");
    button.after(badge);
  }

  function createResultPanel(isError = false) {
    document.getElementById(TOAST_ID)?.remove();
    const panel = document.createElement("div");
    panel.id = TOAST_ID;
    panel.setAttribute("role", "status");
    panel.style.cssText = [
      "position:fixed", "right:16px", `bottom:${document.getElementById("syncshare-stat-fill-button") ? "72px" : "16px"}`, "z-index:2147483647",
      "width:260px", "max-width:calc(100vw - 32px)", "box-sizing:border-box", "overflow:visible",
      "padding:10px 12px", "border-radius:8px", "font:14px/1.4 system-ui,sans-serif",
      `color:${isError ? "#9B4A4A" : "#27343B"}`, "background:#fff",
      "border:1px solid #E5E8EB", "box-shadow:0 4px 16px rgba(0,0,0,.14)"
    ].join(";");
    const close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Закрыть результат");
    close.style.cssText = [
      "all:initial", "position:absolute", "top:-10px", "right:-10px",
      "display:grid", "place-items:center", "width:20px", "height:20px",
      "box-sizing:border-box", "border:1px solid #E5E8EB", "border-radius:50%", "background:#fff",
      "color:#75818A", "cursor:pointer",
      "box-shadow:0 2px 6px rgba(0,0,0,.12)"
    ].join(";");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 12 12");
    icon.setAttribute("width", "12");
    icon.setAttribute("height", "12");
    icon.setAttribute("aria-hidden", "true");
    const cross = document.createElementNS("http://www.w3.org/2000/svg", "path");
    cross.setAttribute("d", "M2 2l8 8M10 2L2 10");
    cross.setAttribute("fill", "none");
    cross.setAttribute("stroke", "currentColor");
    cross.setAttribute("stroke-width", "1.6");
    cross.setAttribute("stroke-linecap", "round");
    icon.appendChild(cross);
    close.appendChild(icon);
    close.addEventListener("click", () => panel.remove());
    close.addEventListener("focus", () => { close.style.outline = "2px solid #75818A"; });
    close.addEventListener("blur", () => { close.style.outline = "none"; });
    panel.appendChild(close);
    return panel;
  }

  function mountResultPanel(panel) {
    document.body.appendChild(panel);
  }

  function showResult(message, isError = false) {
    const panel = createResultPanel(isError);
    const content = document.createElement("div");
    content.textContent = message;
    content.style.paddingRight = "12px";
    panel.appendChild(content);
    mountResultPanel(panel);
  }

  function showSummary(processed, applied, changed, attention, answerWord) {
    const panel = createResultPanel();
    const heading = document.createElement("div");
    heading.textContent = `Обработано: ${processed} ${answerWord}`;
    heading.style.cssText = "padding:0 12px 6px 0;border-bottom:1px solid #E5E8EB;font:600 14px/1.35 system-ui,sans-serif";
    panel.appendChild(heading);

    const table = document.createElement("table");
    table.setAttribute("aria-label", "Итоги заполнения");
    table.style.cssText = "width:100%;margin:0;border-collapse:collapse;table-layout:fixed;background:transparent";
    const rows = [
      ["Применено", applied, "#286747"],
      ["Изменено", changed, "#94612C"],
      ["Требуют внимания", attention, "#9B4A4A"]
    ];
    rows.forEach(([label, count, activeColor], index) => {
      const row = document.createElement("tr");
      if (index < rows.length - 1) row.style.borderBottom = "1px solid #F0F1F2";
      const color = count === 0 ? "#75818A" : activeColor;
      const name = document.createElement("th");
      name.scope = "row";
      name.textContent = label;
      name.style.cssText = `padding:5px 0;text-align:left;font:500 13px/1.35 system-ui,sans-serif;color:${color}`;
      const value = document.createElement("td");
      value.textContent = String(count);
      value.style.cssText = `width:40px;padding:5px 0;text-align:center;font:700 13px/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:${color}`;
      row.append(name, value);
      table.appendChild(row);
    });
    panel.appendChild(table);
    mountResultPanel(panel);
  }

  function fail(message) {
    showResult(message, true);
    return { ok: false, applied: 0, message };
  }

  if (typeof chrome.dom?.openOrClosedShadowRoot !== "function") {
    return fail("Chrome не поддерживает доступ к меню SyncShare.");
  }

  const getShadowRoot = (element) => {
    try {
      return chrome.dom.openOrClosedShadowRoot(element);
    } catch {
      return null;
    }
  };

  const globalRoot = getShadowRoot(document.body);
  if (!globalRoot) {
    return fail("Меню SyncShare ещё не загружено. Обновите страницу и попробуйте снова.");
  }

  const menus = Array.from(globalRoot.querySelectorAll("ul.syncshare-cm"));
  if (menus.length === 0) {
    return fail("SyncShare пока не показал статистику на этой странице.");
  }

  function isGreenColor(cssColor) {
    const match = cssColor.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (!match) return false;
    const [, red, green, blue] = match.map(Number);
    return green > red + 8 && green > blue + 8;
  }

  function isGreenBadge(badge) {
    const style = getComputedStyle(badge);
    return isGreenColor(style.color) || isGreenColor(style.backgroundColor);
  }

  function getStatisticsRows(menu) {
    const sections = Array.from(menu.children).filter((node) => node.matches("li.menu-item"));
    const statistics = sections.find((section) => {
      const label = section.querySelector(":scope > .item-label")?.textContent?.trim();
      return label === "Статистика" || label === "Submissions";
    });
    const list = statistics?.querySelector(":scope > ul.sub-menu");
    if (!list) return [];

    return Array.from(list.children).flatMap((row) => {
      if (!row.matches("li.menu-item")) return [];
      const label = row.querySelector(":scope > .item-label")?.textContent ?? "";
      if (/\[\s*image\s*\]/i.test(label)) return [];
      const badge = Array.from(row.children)
        .find((node) => node.matches(".postfix"))
        ?.querySelector(":scope > .content");
      const countText = badge?.textContent?.trim();
      if (!countText || !/^\d+$/.test(countText)) return [];
      return [{ row, count: Number(countText), green: isGreenBadge(badge) }];
    });
  }

  function getEmptyMenuStatus(menu) {
    const label = menu.querySelector(":scope > li.menu-item > .item-label")?.textContent?.trim();
    if (label === "Пока нет ответов" || label === "No answer yet") return "noAnswers";
    if (label === "Не поддерживается" || label === "Question unsupported") return "unsupported";
    return null;
  }

  function findSyncShareButtons() {
    const buttons = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    for (let host = walker.currentNode; host; host = walker.nextNode()) {
      const root = getShadowRoot(host);
      if (!root) continue;
      for (const element of root.children) {
        if (element.matches("span.icon") && element.style.cursor === "pointer") {
          buttons.push({ button: element, host });
        }
      }
    }
    return buttons;
  }

  function normalizeLabel(text) {
    return text.replace(/\s+/g, " ").trim()
      .replace(/^(?:[a-zа-я]|\d+)\s*[.)]\s*/i, "")
      .toLocaleLowerCase();
  }

  function findRadioByLabel(host, row) {
    const label = normalizeLabel(row.querySelector(":scope > .item-label")?.textContent ?? "");
    if (!label) return null;
    const scope = host.querySelector('input[type="radio"]')
      ? host
      : host.closest(".answer, .que, .question") ?? host;
    const matches = Array.from(scope.querySelectorAll('input[type="radio"]')).filter((input) => {
      const labelledBy = (input.getAttribute("aria-labelledby") ?? "").trim()
        .split(/\s+/).filter(Boolean)
        .map((id) => input.ownerDocument.getElementById(id)?.textContent ?? "").join(" ");
      const candidates = [
        ...Array.from(input.labels ?? []).map((element) => element.textContent ?? ""),
        input.getAttribute("aria-label") ?? "",
        labelledBy
      ];
      return candidates.some((text) => normalizeLabel(text) === label);
    });
    return matches.length === 1 ? matches[0] : null;
  }

  function findCheckboxByState(host, row) {
    const checkboxes = host.querySelectorAll('input[type="checkbox"]');
    if (checkboxes.length !== 1) return null;
    const label = normalizeLabel(row.querySelector(":scope > .item-label")?.textContent ?? "");
    if (/^(true|yes|selected|checked|да|выбрано|отмечено)$/.test(label)) {
      return { input: checkboxes[0], checked: true };
    }
    if (/^(false|no|not selected|unchecked|нет|не выбрано|не отмечено)$/.test(label)) {
      return { input: checkboxes[0], checked: false };
    }
    return null;
  }

  const buttons = findSyncShareButtons();
  if (buttons.length === 0) {
    return fail("На этой странице не найдены иконки SyncShare.");
  }
  buttons.forEach(({ button }) => clearStatus(button));
  const inputs = Array.from(document.querySelectorAll('input[type="radio"], input[type="checkbox"]'));
  const counts = Object.fromEntries(Object.keys(STATUS).map((status) => [status, 0]));
  let changedInputs = 0;

  function record(button, status) {
    counts[status]++;
    try {
      markStatus(button, status);
    } catch {
      // Ошибка отрисовки не должна останавливать обработку остальных значков.
    }
  }

  for (const { button, host } of buttons) {
    try {
      button.click();
      const visibleMenus = menus.filter((menu) => !menu.hidden && getComputedStyle(menu).display !== "none");
      if (visibleMenus.length !== 1) {
        record(button, "failed");
        continue;
      }

      const menu = visibleMenus[0];
      const emptyStatus = getEmptyMenuStatus(menu);
      if (emptyStatus) {
        record(button, emptyStatus);
        continue;
      }

      const rows = getStatisticsRows(menu);
      if (rows.length === 0) {
        record(button, "unavailable");
        continue;
      }

      const greenRows = rows.filter((entry) => entry.green);
      const pool = greenRows.length ? greenRows : rows;
      const maximum = Math.max(...pool.map((entry) => entry.count));
      const winners = pool.filter((entry) => entry.count === maximum);
      if (winners.length !== 1) {
        record(button, "tie");
        continue;
      }

      const winner = winners[0].row;
      const radio = findRadioByLabel(host, winner);
      const checkbox = radio ? null : findCheckboxByState(host, winner);
      if (radio?.checked || (checkbox && checkbox.input.checked === checkbox.checked)) {
        record(button, "already");
        continue;
      }

      const hasSubmenu = Boolean(winner.querySelector(":scope > ul.sub-menu"));
      if (hasSubmenu && !radio && !checkbox) {
        record(button, "failed");
        continue;
      }

      const before = inputs.map((input) => input.checked);
      if (radio && !radio.disabled) radio.click();
      if (checkbox && !checkbox.input.disabled) checkbox.input.click();
      if (!hasSubmenu && ((!radio && !checkbox) || (radio && !radio.checked) || (checkbox && checkbox.input.checked !== checkbox.checked))) {
        winner.click();
      }
      const delta = inputs.filter((input, index) => input.checked !== before[index]).length;
      const selected = radio ? radio.checked : checkbox ? checkbox.input.checked === checkbox.checked : delta > 0;
      if (selected && delta) {
        changedInputs += delta;
        const replaced = inputs.some((input, index) => before[index] && !input.checked);
        record(button, replaced ? "changed" : "selected");
      } else {
        record(button, "failed");
      }
    } catch {
      record(button, "failed");
    }
  }

  const applied = counts.selected + counts.changed;
  const ready = counts.selected + counts.already;
  const attention = buttons.length - ready - counts.changed;
  const answerWord = buttons.length % 10 === 1 && buttons.length % 100 !== 11 ? "ответ" :
    buttons.length % 10 >= 2 && buttons.length % 10 <= 4 && (buttons.length % 100 < 12 || buttons.length % 100 > 14) ? "ответа" : "ответов";
  showSummary(buttons.length, ready, counts.changed, attention, answerWord);
  return {
    ok: attention === 0, applied, changed: changedInputs, already: counts.already,
    failed: counts.failed, skipped: counts.noAnswers + counts.unsupported + counts.unavailable,
    ties: counts.tie, counts
  };
};
