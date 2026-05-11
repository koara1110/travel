const monthSelect = document.getElementById("monthSelect");
const resultWrap = document.getElementById("resultWrap");
const resultTitle = document.getElementById("resultTitle");
const top5El = document.getElementById("top5");
const restList = document.getElementById("restList");
const monthFab = document.getElementById("monthFab");
const nowTopEl = document.getElementById("nowTop");

function parseStarScore(recommend) {
  if (!recommend || typeof recommend !== "string") return 0;
  return (recommend.match(/★/g) || []).length;
}

function riskLabelToScore(label) {
  if (label === "なし" || label === "安い" || label === "少ない") return 20;
  if (label === "低") return 35;
  if (label === "普通") return 60;
  if (label === "多い" || label === "高") return 80;
  if (label === "高い") return 90;
  return 60;
}

function computeTotalScore(data) {
  const rain = riskLabelToScore(data.rain);
  const typhoon = riskLabelToScore(data.typhoon);
  const crowd = riskLabelToScore(data.crowd);
  const hotel = riskLabelToScore(data.hotel);
  const stressNum = Number.parseInt(String(data.stress), 10);
  const stress = Number.isFinite(stressNum) ? stressNum : 60;

  const rainGood = 100 - rain;
  const typhoonGood = 100 - typhoon;
  const crowdGood = 100 - crowd;
  const hotelGood = 100 - hotel;
  const stressGood = 100 - stress;

  const raw = (rainGood + typhoonGood + crowdGood + hotelGood + stressGood) / 5;
  return Math.round(raw);
}

function getRiskLevelClass(label) {
  const s = riskLabelToScore(label);
  if (s <= 40) return "risk-low";
  if (s <= 70) return "risk-middle";
  return "risk-high";
}

function rankPrefecturesForMonth(month) {
  const monthKey = String(month);
  const rows = [];

  for (const pref of Object.keys(travelData)) {
    const data = travelData[pref]?.[monthKey];
    if (!data) continue;

    const starScore = parseStarScore(data.recommend);
    const stress = Number.parseInt(String(data.stress), 10);
    const stressSort = Number.isFinite(stress) ? stress : 999;
    const totalScore = computeTotalScore(data);

    rows.push({ pref, data, starScore, totalScore, stressSort });
  }

  rows.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.starScore !== a.starScore) return b.starScore - a.starScore;
    if (a.stressSort !== b.stressSort) return a.stressSort - b.stressSort;
    return a.pref.localeCompare(b.pref, "ja");
  });

  return rows;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function buildMetricChip(icon, label, value) {
  const levelClass = getRiskLevelClass(value);
  const wrap = el("div", `top-card__chip ${levelClass}`);
  wrap.appendChild(el("span", "top-card__chip-icon", icon));
  const inner = el("div", "top-card__chip-inner");
  inner.appendChild(el("span", "top-card__chip-label", label));
  const v = el("strong", "top-card__chip-value");
  v.textContent = value;
  inner.appendChild(v);
  wrap.appendChild(inner);
  return wrap;
}

function buildTopCard(rank, { pref, data }) {
  const card = el("article", `top-card top-card--rank-${rank}`);
  const head = el("div", "top-card__head");
  head.appendChild(el("span", "top-card__rank", String(rank)));
  const titles = el("div", "top-card__titles");
  titles.appendChild(el("h3", "top-card__pref", pref));
  const stars = el("p", "top-card__stars");
  const starScore = parseStarScore(data.recommend);
  const starsText = el("span", "top-card__stars-symbols", data.recommend);
  const starScoreText = el("span", "top-card__stars-score", `（${starScore}点）`);
  stars.appendChild(starsText);
  stars.appendChild(starScoreText);
  titles.appendChild(stars);
  head.appendChild(titles);

  const totalScore = computeTotalScore(data);
  const totalScoreEl = el("div", "top-card__total-score", `${totalScore}点`);
  head.appendChild(totalScoreEl);
  card.appendChild(head);

  const chips = el("div", "top-card__chips");
  chips.appendChild(buildMetricChip("☔", "雨", data.rain));
  chips.appendChild(buildMetricChip("🌀", "台風", data.typhoon));
  chips.appendChild(buildMetricChip("👥", "混雑", data.crowd));
  chips.appendChild(buildMetricChip("🏨", "ホテル", data.hotel));
  card.appendChild(chips);

  // 気温カード
  if (data.temperature) {
    const t = data.temperature;
    const tempCard = el("div", "top-card__temp");
    const tempHead = el("div", "top-card__temp-head");
    tempHead.appendChild(el("span", "top-card__temp-icon", "🌡"));
    tempHead.appendChild(el("span", "top-card__temp-label", "気温の目安"));
    tempCard.appendChild(tempHead);

    const tempMain = el("div", "top-card__temp-main");
    tempMain.appendChild(el("span", "top-card__temp-avg", `${t.avg}℃`));
    const range = el("span", "top-card__temp-range", `最高 ${t.max}℃ / 最低 ${t.min}℃`);
    tempMain.appendChild(range);
    tempCard.appendChild(tempMain);

    const tempComment = el("p", "top-card__temp-comment", t.comment);
    tempCard.appendChild(tempComment);

    card.appendChild(tempCard);
  }

  // 服装おすすめ
  if (data.fashion) {
    const f = data.fashion;
    const fashionCard = el("div", "top-card__fashion");
    const fHead = el("div", "top-card__fashion-head");
    fHead.appendChild(el("span", "top-card__fashion-icon", "👕"));
    fHead.appendChild(el("span", "top-card__fashion-label", "服装・持ち物"));
    fashionCard.appendChild(fHead);

    fashionCard.appendChild(el("p", "top-card__fashion-clothes", f.clothes));

    if (Array.isArray(f.items) && f.items.length > 0) {
      const list = el("ul", "top-card__fashion-items");
      f.items.forEach((item) => {
        list.appendChild(el("li", "top-card__fashion-item", item));
      });
      fashionCard.appendChild(list);
    }

    card.appendChild(fashionCard);
  }

  // イベントタグ
  if (Array.isArray(data.events) && data.events.length > 0) {
    const ev = el("div", "top-card__events");
    const label = el("div", "top-card__events-label", "イベント");
    const list = el("div", "top-card__events-tags");
    data.events.forEach((e) => {
      list.appendChild(el("span", "top-card__events-tag", e));
    });
    ev.appendChild(label);
    ev.appendChild(list);
    card.appendChild(ev);
  }

  // ベスト用途
  if (Array.isArray(data.bestFor) && data.bestFor.length > 0) {
    const bf = el("div", "top-card__bestfor");
    const label = el("div", "top-card__bestfor-label", "ベスト用途");
    const list = el("div", "top-card__bestfor-tags");
    data.bestFor.forEach((e) => {
      list.appendChild(el("span", "top-card__bestfor-tag", e));
    });
    bf.appendChild(label);
    bf.appendChild(list);
    card.appendChild(bf);
  }

  const insights = el("div", "top-card__insights");
  const avoidBlock = el("div", "top-card__insight");
  avoidBlock.appendChild(el("h4", "top-card__insight-title", "注意点"));
  const avoidP = el("p", "top-card__insight-text");
  avoidP.textContent = data.avoid;
  avoidBlock.appendChild(avoidP);
  insights.appendChild(avoidBlock);

  const secretBlock = el("div", "top-card__insight top-card__insight--accent");
  secretBlock.appendChild(el("h4", "top-card__insight-title", "穴場時期"));
  const secretP = el("p", "top-card__insight-text");
  secretP.textContent = data.secret;
  secretBlock.appendChild(secretP);
  insights.appendChild(secretBlock);

  card.appendChild(insights);
  return card;
}

function updateResult() {
  const month = monthSelect.value;
  const ranked = rankPrefecturesForMonth(month);

  resultWrap.classList.remove("hidden");
  resultTitle.textContent = `${month}月のおすすめ旅先`;

  top5El.textContent = "";
  restList.textContent = "";

  const top = ranked.slice(0, 5);
  const rest = ranked.slice(5);

  top.forEach((row, i) => {
    top5El.appendChild(buildTopCard(i + 1, row));
  });

  rest.forEach((row, i) => {
    const li = el("li", "rest-list__item");
    const rank = el("span", "rest-list__rank", String(6 + i));
    const name = el("span", "rest-list__name", row.pref);
    const meta = el("span", "rest-list__meta");
    const starsWrap = el("span", "rest-list__stars");
    const starScore = parseStarScore(row.data.recommend);
    const totalScore = computeTotalScore(row.data);
    const starsText = el("span", "rest-list__stars-symbols", row.data.recommend);
    const scoreText = el("span", "rest-list__stars-score", `（${starScore}点）`);
    const totalText = el("span", "rest-list__total-score", ` / 総合 ${totalScore}点`);
    starsWrap.appendChild(starsText);
    starsWrap.appendChild(scoreText);
    starsWrap.appendChild(totalText);
    meta.appendChild(starsWrap);
    li.appendChild(rank);
    li.appendChild(name);
    li.appendChild(meta);

    // ホバー時に表示する詳細（6位以下はコンパクトに）
    const tooltip = el("div", "rest-tooltip");
    tooltip.setAttribute("role", "tooltip");
    tooltip.appendChild(el("div", "rest-tooltip__title", `${row.pref}（${6 + i}位）`));

    const chipGrid = el("div", "rest-tooltip__chip-grid");
    chipGrid.appendChild(el("div", "rest-tooltip__chip", `☔ 雨：${row.data.rain}`));
    chipGrid.appendChild(el("div", "rest-tooltip__chip", `🌀 台風：${row.data.typhoon}`));
    chipGrid.appendChild(el("div", "rest-tooltip__chip", `👥 混雑：${row.data.crowd}`));
    chipGrid.appendChild(el("div", "rest-tooltip__chip", `🏨 ホテル：${row.data.hotel}`));
    tooltip.appendChild(chipGrid);

    const avoid = el("div", "rest-tooltip__block");
    avoid.appendChild(el("div", "rest-tooltip__block-title", "注意点"));
    avoid.appendChild(el("p", "rest-tooltip__block-text", row.data.avoid));
    tooltip.appendChild(avoid);

    const secret = el("div", "rest-tooltip__block rest-tooltip__block--accent");
    secret.appendChild(el("div", "rest-tooltip__block-title", "穴場時期"));
    secret.appendChild(el("p", "rest-tooltip__block-text", row.data.secret));
    tooltip.appendChild(secret);

    li.appendChild(tooltip);
    restList.appendChild(li);
  });
}

function updateNowTop() {
  if (!nowTopEl) return;
  const currentMonth = new Date().getMonth() + 1;
  const ranked = rankPrefecturesForMonth(currentMonth);
  const top3 = ranked.slice(0, 3);
  nowTopEl.textContent = "";
  top3.forEach((row, i) => {
    const card = buildTopCard(i + 1, row);
    card.classList.add("top-card--compact");
    nowTopEl.appendChild(card);
  });
}

for (let i = 1; i <= 12; i++) {
  const option = document.createElement("option");
  option.value = String(i);
  option.textContent = `${i}月`;
  monthSelect.appendChild(option);
}

monthSelect.addEventListener("change", updateResult);

const initialMonth = new Date().getMonth();
monthSelect.selectedIndex = initialMonth >= 0 && initialMonth <= 11 ? initialMonth : 0;
updateResult();
updateNowTop();

if (monthFab) {
  monthFab.addEventListener("click", () => {
    if (!monthSelect) return;
    const rect = monthSelect.getBoundingClientRect();
    const offset = window.scrollY + rect.top - 90;
    window.scrollTo({ top: offset, behavior: "smooth" });
    monthSelect.focus();
  });
}
