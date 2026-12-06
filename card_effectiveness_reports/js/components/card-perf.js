function renderCardPerformanceTab(char, lang) {
    const container = document.getElementById('card-performance-tab');
    if (!container) return;

    // メインタイトルを設定
    const mainTitleEl = document.getElementById('main-title');
    if (mainTitleEl) {
        mainTitleEl.textContent = UI_TEXT.card_perf.agg_title
            .replace('{character}', CURRENT_CHAR)
            .replace('{version}', DATA_VERSION);
    }

    const filterBarHtml = createFilterBarHtml();
    const graphDiv = '<div id="plotly-graph" class="plotly-graph-div" style="width:100%; height:800px;"></div>';
    const analysisReportsHtml = createAnalysisReportsHtml(lang);

    container.innerHTML = filterBarHtml + graphDiv + analysisReportsHtml;

    GRAPH_DIV = document.getElementById('plotly-graph');
    drawPlotlyGraph(char, lang);
    setupGraphFilters(lang);
    // カード一覧と共通の初回ピック率 / 採用ギャップデータを裏で先読みしておく
    // (fetch 完了前の初期数 hover では '-' 表示になるが、card-list.js 側の
    //  キャッシュが既にあれば即座に埋まる)
    ensureCardPickDetails();
    // Pレート / 合成Pスコア (カード総選挙データ) を先読みし、揃い次第ランキングとフィルタ再適用
    if (typeof ensureCardElectionData === 'function') {
        ensureCardElectionData().then(() => {
            cpLoadElectionAdopt();
            updatePrateRankings(lang);
            updateRankingExtras();      // Act4 / 傾向値ランキングに実質採用率を反映
            updateVisuals(null, []);
        }).catch(() => {
            cpLoadElectionAdopt();      // 空マップ → 実質採用率は N/A 表示
            updateRankingExtras();
        });
    }
    // 攻撃δ/防御δ (P-57) データを先読みし、揃い次第 δ ランキング (旧傾向値 Top40) を再描画
    ensureCardDeltaData().then(() => {
        updateRankingExtras();
    });
}

// --- 初回ピック率 / 採用ギャップ用データ (card-list.js の pick_details_{char}.json と共用) ---
let CP_pickDetailsCache = null;   // 読み込み済み: object / 失敗: false / 未ロード: null

// --- 攻撃δ / 防御δ (P-57) データ (data/card_delta_data.json・全キャラ 1 本) ---
// build_card_delta_data.py (Step 8.5) が生成。参戦 50 以上・初期カード除外済みのカードにのみ値がある。
// tn/td = 攻撃 (ターン) 参戦数 / 攻撃δ、hn/hd = 防御 (被弾) 参戦数 / 防御δ。
let CP_deltaCache = null;   // 読み込み済み: { キャラ: { cardId: { t, h, stab, ... } } } / 失敗: false / 未ロード: null
let CP_deltaSort = 'idx';   // Top40 の並び替え基準 (P-57 v4): idx = 指数 (δ) / sup = 上振れ貢献 E[Δ⁺] / mimp = 平均改善

function ensureCardDeltaData() {
    if (CP_deltaCache !== null) return Promise.resolve(CP_deltaCache);
    const vParam = (typeof DATA_VERSION !== 'undefined' && DATA_VERSION) ? `?v=${DATA_VERSION}` : `?_=${new Date().getTime()}`;
    return fetch(`data/card_delta_data.json${vParam}`)
        .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then(j => { CP_deltaCache = j.chars || {}; return CP_deltaCache; })
        .catch(() => { CP_deltaCache = false; return false; });
}

// 現行キャラのカード δ 行。データ未ロード / 該当なし (初期カード・参戦不足) は null
function _getCardDelta(cardId) {
    if (!CP_deltaCache || !CURRENT_CHAR || !cardId) return null;
    return (CP_deltaCache[CURRENT_CHAR] || {})[cardId] || null;
}


function ensureCardPickDetails() {
    if (CP_pickDetailsCache !== null) return Promise.resolve(CP_pickDetailsCache);
    const vParam = (typeof DATA_VERSION !== 'undefined' && DATA_VERSION) ? `?v=${DATA_VERSION}` : `?_=${new Date().getTime()}`;
    // (P-03) pick_details はキャラ別ファイルのみ取得。
    // キャッシュは card-list.js と同じ { キャラ名: { cardId: {...} } } 形で保持する。
    // (2026-11-23) 旧 all ファイルは per-char 10 キャラ分が常在するためフォールバックごと廃止・削除。
    const charAtFetch = CURRENT_CHAR;
    return fetch(`card_lists/pick_details_${charAtFetch}.json${vParam}`)
        .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then(j => { CP_pickDetailsCache = { [charAtFetch]: j }; return CP_pickDetailsCache; })
        .catch(() => { CP_pickDetailsCache = false; return false; });
}

function _getPickInfo(cardId) {
    // card-list.js 側で既に読み込んでいればそれを再利用する
    const shared = (typeof pickDetailsAllCache !== 'undefined') ? pickDetailsAllCache : null;
    const cache = shared || CP_pickDetailsCache || null;
    if (!cache || !CURRENT_CHAR || !cardId) return null;
    const charData = cache[CURRENT_CHAR] || {};
    return charData[cardId] || null;
}

// ピック詳細データ (card_lists/pick_details_{char}.json) が読み込み済みか
function _pickCacheReady() {
    const shared = (typeof pickDetailsAllCache !== 'undefined') ? pickDetailsAllCache : null;
    return !!(shared || CP_pickDetailsCache);
}

// カードの採用ギャップ係数 = 最終採用率 ÷ (提示率 × 初回ピック率)
// 取得不可 (データ未ロード / 初期カード / 0 除算) は null
function _cardGap(d) {
    if (!d) return null;
    // 初期カードは算出不可 (lookup_data.json の initial_decks を正とする)
    const isStarter = (typeof lbolIsStarterCard === 'function') ? lbolIsStarterCard(d.Card_ID) : (d.IsStarter === true);
    if (isStarter) return null;
    const info = _getPickInfo(d.Card_ID);
    if (!info || info.fpk == null || info.app == null || d.Adoption_Rate == null) return null;
    const pFirst = (info.app / 100) * (info.fpk / 100);
    if (!(pFirst > 0)) return null;
    return d.Adoption_Rate / pFirst;
}

// 選択式ピック統計フィルタの判定 (card-list.js applyFilterLogic と同じセマンティクス)
function _matchesPickStatsFilters(d, fpkSelVal, finalSelVal, gapSelVal, upgradeSelVal, copiesSelVal, prateSelVal, pscoreSelVal) {
    if (!d) return false;

    // 初回ピック率: ピック詳細データのないカードは card-list.js 同様「判定不能 → 通過」
    const minFpk = parseFloat(fpkSelVal);
    if (minFpk > 0 && _pickCacheReady()) {
        const info = _getPickInfo(d.Card_ID);
        if (info) {
            const fpkPct = (info.fpk != null) ? info.fpk : 0;
            if (fpkPct < minFpk) return false;
        }
    }

    // 最終採用率 (Adoption_Rate: 0-1 → %)
    const finalPct = (d.Adoption_Rate != null) ? d.Adoption_Rate * 100 : 0;
    if (finalSelVal === 'lt10') {
        if (!(finalPct < 10)) return false;
    } else if (parseFloat(finalSelVal) > 0) {
        if (finalPct < parseFloat(finalSelVal)) return false;
    }

    // 採用ギャップ: データなし (初期カードを含む) はいずれの具体条件にも一致しない
    if (gapSelVal !== 'all') {
        const gap = _cardGap(d);
        if (gap == null) return false;
        if (gapSelVal === 'ge1.2' && !(gap >= 1.2)) return false;
        else if (gapSelVal === 'stb' && !(gap >= 0.9 && gap < 1.1)) return false;
        else if (gapSelVal === 'mid' && !(gap >= 0.8 && gap < 1.2)) return false;
        else if (gapSelVal === 'lt0.8' && !(gap < 0.8)) return false;
    }

    // 強化率 (Avg_Upgrade_Rate: 0-1 → %)
    const minUpgrade = parseFloat(upgradeSelVal);
    if (minUpgrade > 0 || upgradeSelVal === 'lt20') {
        const upgradePct = (d.Avg_Upgrade_Rate != null) ? d.Avg_Upgrade_Rate * 100 : 0;
        if (upgradeSelVal === 'lt20') {
            if (!(upgradePct < 20)) return false;
        } else {
            if (upgradePct < minUpgrade) return false;
        }
    }

    // 採用時平均枚数 (Avg_Copies: 最低値 1.0)
    const minCopies = parseFloat(copiesSelVal);
    if (minCopies > 0) {
        const copiesVal = (d.Avg_Copies != null) ? d.Avg_Copies : 0;
        if (copiesVal < minCopies) return false;
    }

    // Pレート / 合成Pスコア (カード総選挙データ・実験的機能)。データのないカードは一致しない
    if ((parseFloat(prateSelVal) > 0) || (pscoreSelVal !== '0')) {
        const scores = (typeof ceCardScores === 'function') ? ceCardScores(d.Card_ID) : null;
        if (!scores) return false;
        if (parseFloat(prateSelVal) > 0 && !(scores.prate != null && scores.prate >= parseFloat(prateSelVal))) return false;
        if (pscoreSelVal !== '0') {
            const s = scores.score;
            if (s == null) return false;
            if (pscoreSelVal === 'lt0.8' && !(s < 0.8)) return false;
            if (pscoreSelVal === '0.8-1.2' && !(s >= 0.8 && s < 1.2)) return false;
            if (pscoreSelVal === 'ge1.2' && !(s >= 1.2)) return false;
            if (pscoreSelVal === 'ge1.4' && !(s >= 1.4)) return false;
            if (pscoreSelVal === 'ge1.6' && !(s >= 1.6)) return false;
        }
    }

    return true;
}

// 初回ピック率 / 採用ギャップ係数の行 (card-list.js のピック詳細データから計算)
//   採用ギャップ = 最終採用率 ÷ (提示率 × 初回ピック率)
//   ≥1.2 = 青 (後から採用) / <0.8 = 赤 (序盤のみで減衰) / 初期カードは非対応 ('-')
function createFirstPickGapHtml(sourceData) {
    const lang = (typeof LANG !== 'undefined') ? LANG : 'ja';
    if (!sourceData) return '';
    const pickInfo = _getPickInfo(sourceData.Card_ID);
    const fpkLabel = (lang === 'ja') ? '初回ピック率' : '1st Pick';
    const gapLabel = (lang === 'ja') ? '採用ギャップ係数' : 'Adoption Gap';

    // 初回ピック率行
    const fpkHtml = (pickInfo && pickInfo.fpk != null) ? `${Number(pickInfo.fpk).toFixed(1)}%` : 'N/A';

    // 採用ギャップ行
    let gapHtml = 'N/A';
    const isStarter = (typeof lbolIsStarterCard === 'function') ? lbolIsStarterCard(sourceData.Card_ID) : (sourceData.IsStarter === true);
    if (!isStarter && pickInfo && pickInfo.fpk != null && pickInfo.app != null && sourceData.Adoption_Rate != null) {
        const pFirst = (pickInfo.app / 100) * (pickInfo.fpk / 100);
        if (pFirst > 0) {
            const gapVal = sourceData.Adoption_Rate / pFirst;
            const gapColor = gapVal >= 1.2 ? '#2563eb' : (gapVal < 0.8 ? '#dc2626' : '#333');
            gapHtml = `<span style="color:${gapColor};font-weight:bold;">${gapVal.toFixed(2)}</span>`;
        }
    } else if (isStarter) {
        return `
            <div class="tooltip-row"><span>${fpkLabel}:</span><span>${fpkHtml}</span></div>
            <div class="tooltip-row"><span>${gapLabel}:</span><span>N/A (${(lang === 'ja') ? '初期カード' : 'Starter'})</span></div>
        `;
    }
    return `
        <div class="tooltip-row"><span>${fpkLabel}:</span><span>${fpkHtml}</span></div>
        <div class="tooltip-row"><span>${gapLabel}:</span><span>${gapHtml}</span></div>
    `;
}

function createFilterBarHtml() {
    const T = UI_TEXT.card_perf.filters;
    const C = UI_TEXT.common;
    return `
    <div id="custom-filters">
        <div id="filter-toggle-button" class="filter-toggle-button">${T.open}</div>
        <div id="filter-content" class="filter-content collapsed">

            <div class="filter-row">
                <div class="filter-group" id="filter-group-rarity">
                    <label>${C.rarity}:</label>
                    <select id="rarity-filter">
                        <option value="All">${C.filter_all}</option>
                        <option value="Common">Common</option>
                        <option value="Uncommon">Uncommon</option>
                        <option value="Rare">Rare</option>
                    </select>
                </div>

                <div class="filter-group" id="filter-group-medal">
                    <label>${T.medal_label}</label>
                    <select id="medal-filter">
                        <option value="All">${T.medal_all}</option>
                        <option value="Gold">${T.medal_gold}</option>
                        <option value="SilverOrBetter">${T.medal_silver}</option>
                        <option value="BronzeOrBetter">${T.medal_bronze}</option>
                        <option value="None">${T.medal_none}</option>
                    </select>
                </div>
                <div class="filter-group" id="filter-group-gap">
                    <label>${T.gap_select_label}${MI.icon('gap')}:</label>
                    <select id="gap-filter">
                        <option value="all">${T.select_any}</option>
                        <option value="ge1.2">${T.gap_ge1_2}</option>
                        <option value="stb">${T.gap_stb}</option>
                        <option value="mid">${T.gap_mid}</option>
                        <option value="lt0.8">${T.gap_lt0_8}</option>
                    </select>
                </div>
            </div>

            <div class="filter-row" id="filter-row-pickstats">
                <div class="filter-group">
                    <label>${T.fpk_label}${MI.icon('fpk')}:</label>
                    <select id="fpk-filter">
                        <option value="0">${T.select_any}</option>
                        <option value="10">10% ${T.select_over}</option>
                        <option value="20">20% ${T.select_over}</option>
                        <option value="30">30% ${T.select_over}</option>
                        <option value="40">40% ${T.select_over}</option>
                        <option value="50">50% ${T.select_over}</option>
                        <option value="60">60% ${T.select_over}</option>
                        <option value="70">70% ${T.select_over}</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>${T.final_label}${MI.icon('final')}:</label>
                    <select id="final-filter">
                        <option value="0">${T.select_any}</option>
                        <option value="lt10">10% ${T.select_under}</option>
                        <option value="10">10% ${T.select_over}</option>
                        <option value="20">20% ${T.select_over}</option>
                        <option value="30">30% ${T.select_over}</option>
                        <option value="40">40% ${T.select_over}</option>
                        <option value="50">50% ${T.select_over}</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>${T.copies_label}${MI.icon('avg')}:</label>
                    <select id="copies-filter">
                        <option value="0">${T.select_any}</option>
                        <option value="1.1">1.1 ${T.select_over}</option>
                        <option value="1.2">1.2 ${T.select_over}</option>
                        <option value="1.3">1.3 ${T.select_over}</option>
                        <option value="1.4">1.4 ${T.select_over}</option>
                        <option value="1.5">1.5 ${T.select_over}</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>${T.upgrade_label}${MI.icon('au')}:</label>
                    <select id="upgrade-filter">
                        <option value="0">${T.select_any}</option>
                        <option value="lt20">20% ${T.select_under}</option>
                        <option value="20">20% ${T.select_over}</option>
                        <option value="40">40% ${T.select_over}</option>
                        <option value="60">60% ${T.select_over}</option>
                        <option value="80">80% ${T.select_over}</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>※${T.prate_label}${MI.icon('prate')}:</label>
                    <select id="prate-filter">
                        <option value="0">${T.select_any}</option>
                        <option value="1100">1100 ${T.select_over}</option>
                        <option value="1200">1200 ${T.select_over}</option>
                        <option value="1300">1300 ${T.select_over}</option>
                        <option value="1400">1400 ${T.select_over}</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>※${T.pscore_label}${MI.icon('score')}:</label>
                    <select id="pscore-filter">
                        <option value="0">${T.select_any}</option>
                        <option value="lt0.8">${(LANG === 'ja') ? '0.8 未満' : '&lt; 0.8'}</option>
                        <option value="0.8-1.2">0.8〜1.2</option>
                        <option value="ge1.2">${(LANG === 'ja') ? '1.2 以上' : '1.2+'}</option>
                        <option value="ge1.4">${(LANG === 'ja') ? '1.4 以上' : '1.4+'}</option>
                        <option value="ge1.6">${(LANG === 'ja') ? '1.6 以上' : '1.6+'}</option>
                    </select>
                </div>
            </div>
            <div style="width: 100%; font-size: 0.85em; color: #64748b; padding-top: 4px;">
                ${T.prate_note}
            </div>
        </div>
    </div>`;
}


function drawPlotlyGraph(char, lang) {
    if (!GRAPH_DIV) {
        console.error("drawPlotlyGraph: The graph container div was not found.");
        return;
    }

    const cardNameCol = (lang === 'ja') ? 'Card_Name' : 'Card_Name_EN';
    const aggData = ALL_DATA.agg_data_for_graph;
    const sitData = ALL_DATA.sit_data;
    const orderedSituations = ALL_DATA.metadata.ordered_situations;

    if (!aggData) {
        console.error("Graph data (agg_data_for_graph) is missing.");
        GRAPH_DIV.innerHTML = UI_TEXT.common.no_data;
        return;
    }

    const traces = [];
    const aggTypes = [...new Set(ALL_DATA.agg_data_full.map(d => d.Type))].sort();
    const sizerefVal = aggData.length > 0 ? 2. * Math.max(...aggData.map(d => d.Total_Fights_With)) / (40.**2) : 1;

    aggTypes.forEach(cardType => {
        const dff = aggData.filter(d => d.Type === cardType);
        traces.push({
            x: dff.map(d => d.Weighted_Avg_HP_Deviation),
            y: dff.map(d => d.Weighted_Avg_Turn_Deviation),
            mode: 'markers+text', name: cardType, legendgroup: cardType,
            text: dff.map(d => d[cardNameCol]),
            textfont: { size: 9, color: "#555" }, textposition: 'middle right',
            marker: {
                color: TYPE_COLOR_MAP[cardType] || '#BDBDBD',
                size: dff.map(d => d.Total_Fights_With),
                sizemode: 'area', sizeref: sizerefVal, sizemin: 4, opacity: 0.7, line: { width: 0 }
            },
            customdata: dff, hoverinfo: 'none', visible: true
        });
    });

    orderedSituations.forEach(situation => {
        const [act, combatType] = situation;
        const sitDffBase = sitData.filter(d => d.Act === act && d.Combat_Type === combatType && d.IsStarter === false);
        const maxFightsInSituation = Math.max(...sitDffBase.map(d => d.Fights_With), 0);

        aggTypes.forEach(cardType => {
            const dff = sitDffBase.filter(d => d.Type === cardType);
            if (dff.length === 0) {
                traces.push({ x: [null], y: [null], mode: 'markers', visible: false, showlegend: false });
                return;
            }
            const bubbleSizes = dff.map(d => (maxFightsInSituation > 0) ? (d.Fights_With / maxFightsInSituation * 40) : 4);
            traces.push({
                x: dff.map(d => d.HP_Deviation), y: dff.map(d => d.Turn_Deviation),
                mode: 'markers+text', name: cardType, legendgroup: cardType,
                text: dff.map(d => d[cardNameCol]),
                textfont: { size: 10, color: "#444" }, textposition: 'middle right',
                marker: {
                    size: bubbleSizes, sizemin: 4, color: TYPE_COLOR_MAP[cardType] || '#BDBDBD',
                    opacity: 0.7, line: { width: 0 }
                },
                customdata: dff, hoverinfo: 'none', visible: false
            });
        });
    });

    const numAggTraces = aggTypes.length;
    const numSitTracesPerSituation = aggTypes.length;
    const totalSitTraces = orderedSituations.length * numSitTracesPerSituation;
    const aggVisibility = [...Array(numAggTraces).fill(true), ...Array(totalSitTraces).fill(false)];
    const sitVisibilityInitial = [...Array(numAggTraces).fill(false), ...Array(numSitTracesPerSituation).fill(true), ...Array(totalSitTraces - numSitTracesPerSituation).fill(false)];

    const aggTitle = UI_TEXT.card_perf.agg_title.replace('{character}', char).replace('{version}', DATA_VERSION);
    const sitTitle = UI_TEXT.card_perf.sit_title.replace('{character}', char).replace('{version}', DATA_VERSION);

    const situationButtons = orderedSituations.map((situation, i) => {
        const visibility = Array(numAggTraces + totalSitTraces).fill(false);
        const startIndex = numAggTraces + (i * numSitTracesPerSituation);
        for (let j = 0; j < numSitTracesPerSituation; j++) { visibility[startIndex + j] = true; }
        const situationLabel = `Act${situation[0]} - ${situation[1]}`;
        return { label: situationLabel, method: "update", args: [{ visible: visibility }, { "title.text": `${sitTitle}: ${situationLabel}` }] };
    });

    const layout = {
        height: 800,
        title: { text: aggTitle, x: 0.05, y: 0.98, xanchor: 'left', yanchor: 'top' },
        xaxis: { range: X_RANGE, title: UI_TEXT.card_perf.graph.xaxis },
        yaxis: { range: Y_RANGE, title: UI_TEXT.card_perf.graph.yaxis, scaleanchor: "x", scaleratio: 1 },
        hovermode: 'closest',
        legend: { orientation: "h", xanchor: "center", yanchor: "top", x: 0.5, y: -0.15 },
        dragmode: 'pan',
        modebar: { orientation: 'v' },
        updatemenus: [
            { type: "buttons", direction: "right", active: 0, x: 0, y: 1.08, xanchor: "left", yanchor: "top", buttons: [
                { label: UI_TEXT.card_perf.view.agg, method: "update", args: [{ visible: aggVisibility }, { "title.text": aggTitle, "updatemenus[1].visible": false }] },
                { label: UI_TEXT.card_perf.view.sit, method: "update", args: [{ visible: sitVisibilityInitial }, { "title.text": `${sitTitle}: ${`Act${orderedSituations[0][0]} - ${orderedSituations[0][1]}` || ''}`, "updatemenus[1].visible": true }] }
            ]},
            { type: "dropdown", direction: "down", active: 0, x: 0, y: 1.0, xanchor: "left", yanchor: "top", buttons: situationButtons, visible: false, showactive: true }
        ],
        margin: { l: 60, r: 20, t: 80, b: 120 },
        shapes: [
            ...[5, 10, 15].map(r => ({ type: "circle", xref: "x", yref: "y", x0: 50 - r, y0: 50 - r, x1: 50 + r, y1: 50 + r, line: { color: "LightGrey", width: 1, dash: "dot" }, layer: "below" })),
            { type: "line", xref: "x", yref: "y", x0: 50, y0: Y_RANGE[0], x1: 50, y1: Y_RANGE[1], line: { color: "grey", width: 1, dash: "dash" }, layer: "below" },
            { type: "line", xref: "x", yref: "y", x0: X_RANGE[0], y0: 50, x1: X_RANGE[1], y1: 50, line: { color: "grey", width: 1, dash: "dash" }, layer: "below" }
        ]
    };

    const config = { responsive: true, scrollZoom: true, displaylogo: false, modeBarButtonsToRemove: ['select2d', 'lasso2d'] };

    Plotly.newPlot(GRAPH_DIV, traces, layout, config);

    GRAPH_DIV.removeAllListeners('plotly_relayout');
    GRAPH_DIV.on('plotly_relayout', function(eventData) {
        if (eventData['updatemenus[0].active'] !== undefined) {
            setTimeout(() => {
                updateVisuals(null, null);
            }, 50);
        }
    });
}

function setupGraphFilters(lang) {
    const filterToggleButton = document.getElementById('filter-toggle-button');
    const filterContent = document.getElementById('filter-content');

    if (filterToggleButton && filterContent) {
        filterToggleButton.addEventListener('click', () => {
            const isCollapsed = filterContent.classList.contains('collapsed');
            if (isCollapsed) {
                filterContent.classList.remove('collapsed');
                filterToggleButton.textContent = UI_TEXT.card_perf.filters.close;
            } else {
                filterContent.classList.add('collapsed');
                filterToggleButton.textContent = UI_TEXT.card_perf.filters.open;
            }
        });
    }

    const rarityFilter = document.getElementById('rarity-filter');
    const medalFilter = document.getElementById('medal-filter');
    const infoBox = document.getElementById('info-box');

    let hideBoxTimeout = null;
    const HIDE_DELAY = 300;

    const startHideTimer = () => {
        clearTimeout(hideBoxTimeout);
        hideBoxTimeout = setTimeout(() => {
            if (infoBox) {
                infoBox.style.opacity = 0;
                infoBox.style.transform = 'translateX(20px)';
                infoBox.style.pointerEvents = 'none';
            }
            updateVisuals(null, []);
        }, HIDE_DELAY);
    };

    const cancelHideTimer = () => {
        clearTimeout(hideBoxTimeout);
    };

    const fpkFilter = document.getElementById('fpk-filter');
    const finalFilter = document.getElementById('final-filter');
    const gapFilter = document.getElementById('gap-filter');
    const upgradeFilter = document.getElementById('upgrade-filter');
    const copiesFilter = document.getElementById('copies-filter');

    const isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    let pinnedPoint = null;

    if (isMobile) {
        GRAPH_DIV.on('plotly_click', function(e) {
            if (!e.points || !e.points.length) return;
            const point = e.points[0];
            if (pinnedPoint && pinnedPoint.pointNumber === point.pointNumber && pinnedPoint.curveNumber === point.curveNumber) {
                infoBox.classList.remove('visible');
                pinnedPoint = null;
                updateVisuals(null, []);
                return;
            }
            pinnedPoint = { pointNumber: point.pointNumber, curveNumber: point.curveNumber };
            infoBox.innerHTML = createHoverText(point.customdata, lang);
            infoBox.classList.add('visible');
            updateVisuals(point.customdata[(lang === 'ja' ? 'Card_Name' : 'Card_Name_EN')], point.customdata[(lang === 'ja' ? 'Co_occurrence_Partners' : 'Co_occurrence_Partners_EN')] || []);
        });
        GRAPH_DIV.on('plotly_relayout', () => {
            if (pinnedPoint) { infoBox.classList.remove('visible'); pinnedPoint = null; updateVisuals(null, []); }
        });
    } else {
        GRAPH_DIV.on('plotly_hover', e => {
            if (!e.points || e.points.length === 0) return;
            cancelHideTimer();
            const point = e.points[0];
            infoBox.innerHTML = createHoverText(point.customdata, lang);
            infoBox.style.opacity = 1;
            infoBox.style.transform = 'translateX(0)';
            infoBox.style.pointerEvents = 'auto';
            const cardNameCol = (lang === 'ja' ? 'Card_Name' : 'Card_Name_EN');
            const nameKey = (lang === 'ja' ? 'JA' : 'EN');
            const cardLookup = ALL_DATA.lookup_tables.cards;
            const partnerIds = point.customdata.Co_occurrence_Partners || [];
            const partnerNames = partnerIds.map(id => cardLookup[id]?.[nameKey] || id);
            updateVisuals(point.customdata[cardNameCol], partnerNames);
        });

        GRAPH_DIV.on('plotly_unhover', () => {
            startHideTimer();
        });

        infoBox.addEventListener('mouseenter', () => {
            cancelHideTimer();
        });

        infoBox.addEventListener('mouseleave', () => {
            startHideTimer();
        });
    }

    [rarityFilter, medalFilter, fpkFilter, finalFilter, gapFilter, upgradeFilter, copiesFilter,
     document.getElementById('prate-filter'), document.getElementById('pscore-filter')]
        .forEach(f => f?.addEventListener('change', () => updateVisuals(null, [])));

    const analysisReports = document.getElementById('analysis-reports');
    if (analysisReports) {
        analysisReports.addEventListener('click', function(e) {
            const clickableCard = e.target.closest('.spotlight-card, .card-name-cell');
            if (!clickableCard) return;

            const cardNameToHighlight = clickableCard.dataset.cardName;
            let pointData = null;
            let pointIndex = -1;
            let traceIndex = -1;

            for (let i = 0; i < GRAPH_DIV.data.length; i++) {
                const trace = GRAPH_DIV.data[i];
                if (trace.customdata) {
                    const cardNameCol = (LANG === 'ja') ? 'Card_Name' : 'Card_Name_EN';
                    pointIndex = trace.customdata.findIndex(d => d[cardNameCol] === cardNameToHighlight);
                    if (pointIndex !== -1) {
                        pointData = trace.customdata[pointIndex];
                        traceIndex = i;
                        break;
                    }
                }
            }

            if (pointData) {
                if (isMobile) {
                    pinnedPoint = { pointNumber: pointIndex, curveNumber: traceIndex };
                    infoBox.innerHTML = createHoverText(pointData, lang);
                    infoBox.classList.add('visible');
                } else {
                    cancelHideTimer();
                    infoBox.innerHTML = createHoverText(pointData, lang);
                    infoBox.style.opacity = 1;
                    infoBox.style.transform = 'translateX(0)';
                    infoBox.style.pointerEvents = 'auto';
                }
                const cardNameCol = (LANG === 'ja') ? 'Card_Name' : 'Card_Name_EN';
                const nameKey = (LANG === 'ja') ? 'JA' : 'EN';
                const cardLookup = ALL_DATA.lookup_tables.cards;
                const partnerIds = pointData.Co_occurrence_Partners || [];
                const partnerNames = partnerIds.map(id => cardLookup[id]?.[nameKey] || id);
                updateVisuals(pointData[cardNameCol], partnerNames);

                GRAPH_DIV.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    }
}


function createHoverText(d, lang) {
    if (!d) return "";
    const cardNameCol = (lang === 'ja') ? 'Card_Name' : 'Card_Name_EN';
    const cardName = d[cardNameCol];

    const encodedName = encodeURIComponent(cardName.replace(/ /g, '_'));
    const wikiUrl = lang === 'ja'
        ? `https://wikiwiki.jp/tohokoyoya/${encodeURIComponent(cardName)}`
        : `https://lbol.miraheze.org/wiki/${encodedName}`;
    const wikiLinkHtml = `<a href="${wikiUrl}" target="_blank" style="font-size:10px;">(wiki)</a>`;

    const currentViewButtonIndex = GRAPH_DIV.layout.updatemenus[0].active;
    const isAggView = (currentViewButtonIndex === 0);

    let sourceData = d;
    const aggCardData = AGG_MAP.get(cardName);
    if (aggCardData) {
        sourceData = { ...aggCardData, ...d };
    }

    const safeToFixed = (val, digits) => (val != null ? val.toFixed(digits) : 'N/A');
    const safeToPercent = (val, digits) => (val != null ? (val * 100).toFixed(digits) : 'N/A');
    // 攻撃δ/防御δ (P-57) 表示: 符号付き小数 1 桁。色は対称閾値 (既定 ±30)。値なしは N/A
    const formatTendency = (val, pos = 30, neg = -30) => {
        if (val == null) return '<span style="color:#64748b;">N/A</span>';
        const color = val > pos ? "#2ca02c" : val < neg ? "#d62728" : "#333";
        return `<span style='color:${color};font-weight:bold;'>${(val > 0 ? '+' : '') + val.toFixed(1)}</span>`;
    };
    // ☆/⭐ は δ 基準の新閾値 (P-57)。分布に合わせ side 別:
    // 攻撃 |δ| ≥ 30 = ☆ / ≥ 50 = ⭐ (57 枚 / 2 枚)、防御 |δ| ≥ 20 = ☆ / ≥ 35 = ⭐ (57 枚 / 2 枚)
    // → 両 side とも上位 ~3.1% が ☆・~0.1% が ⭐ で対称
    const star = (val, side) => {
        if (val == null) return '';
        const a = Math.abs(val);
        const [thStar, thStar2] = (side === 'h') ? [20, 35] : [30, 50];
        return a >= thStar2 ? ' ⭐' : a >= thStar ? ' ☆' : '';
    }
    // Pレート / 合成Pスコア (カード総選挙データ・実験的機能)。データなしは N/A
    const electionScores = (typeof ceCardScores === 'function') ? ceCardScores(d.Card_ID) : null;
    const prateText = (electionScores && electionScores.prate != null) ? electionScores.prate : 'N/A';
    const pscoreText = (electionScores && electionScores.score != null) ? electionScores.score : 'N/A';
    const prateRowHtml = `<div class="tooltip-row"><span>${UI_TEXT.card_perf.filters.prate_label}:</span><span>${prateText} ${UI_TEXT.card_perf.filters.pscore_label}(${pscoreText})</span></div>`;

    let perfHtml = '';
    let turnPlotData, hpPlotData;
    let turnScalingParams, hpScalingParams;
    let turnHighlight, hpHighlight;

    const M = UI_TEXT.card_perf.metrics;
    const cpDelta = _getCardDelta(sourceData.Card_ID);   // 攻撃δ/防御δ (P-57・未ロード/対象外は null)
    // v2 では t/h オブジェクト {n, q, sh, ..., idx} に統一 (δ = t.idx / h.idx)
    const cpDeltaTd = (cpDelta && cpDelta.t) ? cpDelta.t.idx : null;
    const cpDeltaHd = (cpDelta && cpDelta.h) ? cpDelta.h.idx : null;

    if (isAggView) {
        turnPlotData = sourceData.Turn_Deviation_Situational_Values || [];
        hpPlotData = sourceData.HP_Deviation_Situational_Values || [];
        turnScalingParams = undefined;
        hpScalingParams = undefined;
        turnHighlight = sourceData.Weighted_Avg_Turn_Deviation;
        hpHighlight = sourceData.Weighted_Avg_HP_Deviation;

        perfHtml = `
            <div>${M.attack_perf}: ${safeToFixed(sourceData.Weighted_Avg_Turn_Deviation, 2)}</div>
            <div id="dist-plot-turn" class="dist-plot-container"></div>
            <div>${M.defense_perf}: ${safeToFixed(sourceData.Weighted_Avg_HP_Deviation, 2)}</div>
            <div id="dist-plot-hp" class="dist-plot-container"></div>
            <hr style='margin:5px 0;'>
            <div class="tooltip-row">
                <span>${M.atk_tendency}:</span>
                <span>${formatTendency(cpDeltaTd)}${star(cpDeltaTd, 't')}${window.MI ? MI.icon('atkd', { v: cpDeltaTd }) : ''}
                ${M.def_tendency}: ${formatTendency(cpDeltaHd)}${star(cpDeltaHd, 'h')}${window.MI ? MI.icon('defd', { v: cpDeltaHd }) : ''}</span>
            </div>
        `;    } else {
        const S = UI_TEXT.card_perf.situation;
        perfHtml = `
            <div>${S.attack_perf}: ${safeToFixed(d.Turn_Deviation, 2)}</div>
            <div>${S.defense_perf}: ${safeToFixed(d.HP_Deviation, 2)}</div>
        `;
    }

    let adoptionHtml = '';
    if (isAggView) {
         adoptionHtml = `
            <hr style='margin: 8px 0;'>
            <div class="tooltip-row"><span>${M.adoption_rate}:</span><span>${safeToPercent(sourceData.Adoption_Rate, 1)}%</span></div>
            ${createFirstPickGapHtml(sourceData, lang)}
            ${prateRowHtml}
            <div class="tooltip-row"><span>${M.stability}:</span><span>${safeToFixed(sourceData.Stability_Score, 1)}</span></div>
            <hr style='margin: 8px 0;'>
            ${M.avg_copies_when_adopted}: ${safeToFixed(sourceData.Avg_Copies, 2)}<br>
            ${M.avg_upgrade_rate}: ${safeToPercent(sourceData.Avg_Upgrade_Rate, 1)}%
        `;
    } else {
        const S = UI_TEXT.card_perf.situation;
        const V = UI_TEXT.card_perf.view;
        const sitAdoptionRate = (d.Total_Fights_In_Situation > 0)
            ? (d.Fights_With / d.Total_Fights_In_Situation)
            : null;

         adoptionHtml = `
            <hr style='margin: 8px 0;'>
            <b>${V.sit} Stats:</b><br>
            <div class="tooltip-row">
                <span>${S.adoption_rate}:</span>
                <span>${safeToPercent(sitAdoptionRate, 1)}% (${d.Fights_With || 0}回)</span>
            </div>
            <hr style='margin: 8px 0;'>
            <b>${V.agg} Stats (参考):</b><br>
            <div class="tooltip-row"><span>${M.adoption_rate}:</span><span>${safeToPercent(sourceData.Adoption_Rate, 1)}%</span></div>
            ${createFirstPickGapHtml(sourceData, lang)}
            ${prateRowHtml}
            <div class="tooltip-row"><span>${M.stability}:</span><span>${safeToFixed(sourceData.Stability_Score, 1)}</span></div>
        `;
    }

    const highlightCol = (lang === 'ja') ? 'Highlights_JA_Hover' : 'Highlights_EN_Hover';
    const highlightsHtml = sourceData[highlightCol] ? `<hr style='margin: 8px 0;'><b>${UI_TEXT.card_perf.highlights.title}: ${sourceData.Medal || ''}</b><br>${sourceData[highlightCol]}` : "";

    let coOccurrenceHtml = '';
    const cardLookup = ALL_DATA.lookup_tables.cards;
    const nameKey = (lang === 'ja') ? 'JA' : 'EN';
    const H = UI_TEXT.card_perf.highlights;

    const createCoOccurrenceHtml = (list) => {
        if (!list || list.length === 0) return '';
        return list.map(item => {
            const cardInfo = cardLookup[item.id] || {};
            const cardName = cardInfo[nameKey] || item.id;
            const synergyMark = item.synergy === true ? ' ★' : '';
            const rate = item.rate != null ? item.rate.toFixed(1) : 'N/A';
            return `${cardName} (${rate}%)${synergyMark}`;
        }).join('<br>');
    };

    if (isAggView) {
        const top20List = sourceData.Top_20_Co_occurrence;
        const hiddenSynergies = sourceData.Hidden_Synergies;

        let htmlParts = [];
        if (top20List && top20List.length > 0) {
            htmlParts.push(`<b>${H.top_20}:</b><br>${createCoOccurrenceHtml(top20List)}`);
        }
        if (hiddenSynergies && hiddenSynergies.length > 0) {
            // <hr>で区切り線を追加し、タイトルを<b>で太字にする
            htmlParts.push(`<hr><b>${H.hidden_synergy_candidates}</b><br>${createCoOccurrenceHtml(hiddenSynergies)}`);
        }


        coOccurrenceHtml = htmlParts.join('');

    } else {
        const S = UI_TEXT.card_perf.situation;
        const situationalCoOccurrence = d.Situational_Co_occurrence;
        if (situationalCoOccurrence && situationalCoOccurrence.length > 0) {
            coOccurrenceHtml = `<b>${S.top_20}:</b><br>${createCoOccurrenceHtml(situationalCoOccurrence)}`;
        } else {
            coOccurrenceHtml = `<b>${S.top_20}:</b><br><span style="font-size:11px; color:#999;">${UI_TEXT.common.no_data}</span>`;
        }
    }

    // 所有者アイコン (カード総選挙と同じ方式): 所有キャラ = アバター / 共通 (Neutral) = 色マナ絵文字
    //   card_election_data.json は renderCardPerformanceTab で先読み済み。未ロードの間はこの行を表示しない
    let ownerIconHtml = '';
    const ceCd = (typeof ceGetCharData === 'function') ? ceGetCharData() : null;
    const ceNm = (ceCd && ceCd.names && d.Card_ID) ? ceCd.names[d.Card_ID] : null;
    if (ceNm) {
        const ceOwner = ceNm[5], ceColor = ceNm[6] || '';
        const ownerIcon = (ceOwner && ceOwner !== 'Neutral' && typeof ceAvImg === 'function')
            ? `<span title="${ceOwner}">${ceAvImg(ceOwner)}</span>`
            : (ceColor ? `<span title="${lang === 'ja' ? '共通 (Neutral)' : 'Neutral'}">${ceColor}</span>` : '');
        if (ownerIcon) {
            const ownerLabel = (lang === 'ja') ? '所有者'
                : ((UI_TEXT.card_election && UI_TEXT.card_election.d_owner) || 'Owner');
            ownerIconHtml = ` <span style="white-space:nowrap;">${ownerLabel}: ${ownerIcon}</span>`;
        }
    }

    const tooltipHtml = `<div class='info-column'><b>${cardName}</b> ${wikiLinkHtml}<br>${UI_TEXT.common.type}: ${sourceData.Type}${ownerIconHtml}<br>${UI_TEXT.common.rarity}: ${sourceData.Rarity}<hr style='margin:5px 0;'>${perfHtml}${adoptionHtml}${highlightsHtml}</div><div class='info-column'>${coOccurrenceHtml}</div>`;


    if (isAggView) {
        setTimeout(() => {
            drawDistributionPlot('dist-plot-turn', turnPlotData, '#E57373', turnHighlight, turnScalingParams);
            drawDistributionPlot('dist-plot-hp', hpPlotData, '#64B5F6', hpHighlight, hpScalingParams);
        }, 0);
    }

    return tooltipHtml;
}

function drawDistributionPlot(divId, data, color, highlightValue, scalingParams) {
    const container = document.getElementById(divId);
    if (!container || !data || data.length === 0) {
        if(container) container.innerHTML = `<p style="font-size:10px; color:#999; text-align: center; margin: 20px 0;">${UI_TEXT.common.no_data}</p>`;
        return;
    }

    const trace = {
        x: data,
        type: 'box',
        orientation: 'h',
        name: ' ',
        marker: {
            color: color,
            outliercolor: 'rgba(219, 64, 82, 0.6)',
            line: {
                outliercolor: 'rgba(219, 64, 82, 1.0)',
                outlierwidth: 2
            }
        },
        boxpoints: 'outliers',
        jitter: 0.5,
        hoverinfo: 'none'
    };

    let xAxisLayout;
    let shapes = [];

    if (scalingParams && scalingParams.median !== undefined && scalingParams.iqr !== undefined && scalingParams.iqr > 0) {
        const { median, iqr } = scalingParams;
        const raw_for_dev = (dev_score) => median + (dev_score - 50) / 10 * iqr;
        xAxisLayout = {
            range: [raw_for_dev(25), raw_for_dev(75)],
            tickvals: [raw_for_dev(30), raw_for_dev(40), raw_for_dev(50), raw_for_dev(60), raw_for_dev(70)],
            ticktext: ['30', '40', '50', '60', '70'],
            showgrid: true,
            gridcolor: '#eee',
            zeroline: false,
            tickfont: { size: 9 }
        };
        if (highlightValue !== undefined && highlightValue !== null) {
            const highlightRawValue = raw_for_dev(highlightValue);
            shapes.push({
                type: 'line', x0: highlightRawValue, x1: highlightRawValue, y0: -0.4, y1: 0.4,
                line: { color: 'red', width: 2, dash: 'solid' }, layer: 'above'
            });
        }
    } else {
        xAxisLayout = {
            range: [25, 75],
            tickvals: [30, 40, 50, 60, 70],
            showgrid: true,
            gridcolor: '#eee',
            zeroline: false,
            tickfont: { size: 9 }
        };
        if (highlightValue !== undefined && highlightValue !== null) {
            shapes.push({
                type: 'line', x0: highlightValue, x1: highlightValue, y0: -0.4, y1: 0.4,
                line: { color: 'red', width: 2, dash: 'solid' }, layer: 'above'
            });
        }
    }

    const layout = {
        height: 60,
        margin: { l: 25, r: 25, b: 25, t: 5 },
        xaxis: xAxisLayout,
        yaxis: { showticklabels: false, showgrid: false },
        showlegend: false,
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        shapes: shapes
    };

    const config = { staticPlot: true, displayModeBar: false };
    Plotly.newPlot(divId, [trace], layout, config);
}


function updateVisuals(hoveredCardName, synergyPartners) {
    if (!GRAPH_DIV || !GRAPH_DIV.layout) return;

    const currentViewButtonIndex = GRAPH_DIV.layout.updatemenus[0].active;
    const isAggView = (currentViewButtonIndex === 0);

    const rarityValue = document.getElementById('rarity-filter').value;
    const medalValue = document.getElementById('medal-filter').value;
    // 選択式ピック統計フィルタ (card-list.js と同じセレクト方式)
    const fpkSelVal = document.getElementById('fpk-filter')?.value || '0';
    const finalSelVal = document.getElementById('final-filter')?.value || '0';
    const gapSelVal = document.getElementById('gap-filter')?.value || 'all';
    const upgradeSelVal = document.getElementById('upgrade-filter')?.value || '0';
    const copiesSelVal = document.getElementById('copies-filter')?.value || '0';
    const prateSelVal = document.getElementById('prate-filter')?.value || '0';
    const pscoreSelVal = document.getElementById('pscore-filter')?.value || '0';
    const pickStatsActive = (parseFloat(fpkSelVal) > 0) || (finalSelVal !== '0') || (gapSelVal !== 'all') || (parseFloat(upgradeSelVal) > 0) || (parseFloat(copiesSelVal) > 0) || (parseFloat(prateSelVal) > 0) || (pscoreSelVal !== '0');
    const cardNameCol = (LANG === 'ja') ? 'Card_Name' : 'Card_Name_EN';

    // (2026-11-25) O(n²) find を 1 回の Map 構築に置換 (トレース×ポイントの二重ループ内参照のため)
    const aggIndex = (function () {
        const m = new Map();
        (ALL_DATA.agg_data_full || []).forEach((row) => { if (row[cardNameCol] != null && !m.has(row[cardNameCol])) m.set(row[cardNameCol], row); });
        return m;
    })();

    const restyleUpdate = { 'marker.opacity': [], 'marker.line.width': [], 'marker.line.color': [], 'textfont.color': [] };
    const tracesToUpdate = [];

    for (let i = 0; i < GRAPH_DIV.data.length; i++) {
        const trace = GRAPH_DIV.data[i];
        if (!trace.customdata || trace.customdata.length === 0) continue;
        tracesToUpdate.push(i);
        const newOpacities = [], newLineWidths = [], newLineColors = [], newFontColors = [];

        for (let j = 0; j < trace.customdata.length; j++) {
            const d = trace.customdata[j];
            let opacity = 0.7, lineWidth = 0, lineColor = 'black', fontColor = '#555';

            let allFiltersMatch = true;

            if (isAggView) {
                const rarityMatch = (rarityValue === 'All' || d.Rarity === rarityValue);
                const medalMatch = (medalValue === 'All') || (medalValue === 'Gold' && d.Medal === '🥇') || (medalValue === 'SilverOrBetter' && ['🥇', '🥈'].includes(d.Medal)) || (medalValue === 'BronzeOrBetter' && ['🥇', '🥈', '🥉'].includes(d.Medal)) || (medalValue === 'None' && (d.Medal === '' || d.Medal == null));
                const pickStatsMatch = !pickStatsActive || _matchesPickStatsFilters(d, fpkSelVal, finalSelVal, gapSelVal, upgradeSelVal, copiesSelVal, prateSelVal, pscoreSelVal);
                allFiltersMatch = rarityMatch && medalMatch && pickStatsMatch;
            } else {
                const aggCardData = aggIndex.get(d[cardNameCol]);
                if (aggCardData) {
                    const rarityMatch = (rarityValue === 'All' || d.Rarity === rarityValue);
                    const medalMatch = (medalValue === 'All') || (medalValue === 'Gold' && aggCardData.Medal === '🥇') || (medalValue === 'SilverOrBetter' && ['🥇', '🥈'].includes(aggCardData.Medal)) || (medalValue === 'BronzeOrBetter' && ['🥇', '🥈', '🥉'].includes(aggCardData.Medal)) || (medalValue === 'None' && (aggCardData.Medal === '' || aggCardData.Medal == null));
                    const pickStatsMatch = !pickStatsActive || _matchesPickStatsFilters(aggCardData, fpkSelVal, finalSelVal, gapSelVal, upgradeSelVal, copiesSelVal, prateSelVal, pscoreSelVal);
                    allFiltersMatch = rarityMatch && medalMatch && pickStatsMatch;
                }
            }

            if (!allFiltersMatch) {
                opacity = 0.05;
                fontColor = '#ddd';
            }
            else if (hoveredCardName) {
                if (d[cardNameCol] === hoveredCardName) {
                    opacity = 1.0;
                    lineWidth = 3;
                    fontColor = '#333';
                } else if (synergyPartners && synergyPartners.includes(d[cardNameCol])) {
                    opacity = 0.9;
                    lineWidth = 1;
                    fontColor = '#333';
                } else {
                    opacity = 0.1;
                    fontColor = '#ccc';
                }
            }

            newOpacities.push(opacity);
            newLineWidths.push(lineWidth);
            newLineColors.push(lineColor);
            newFontColors.push(fontColor);
        }
        restyleUpdate['marker.opacity'].push(newOpacities);
        restyleUpdate['marker.line.width'].push(newLineWidths);
        restyleUpdate['marker.line.color'].push(newLineColors);
        restyleUpdate['textfont.color'].push(newFontColors);
    }
    if (tracesToUpdate.length > 0) {
        Plotly.restyle(GRAPH_DIV, restyleUpdate, tracesToUpdate);
    }
}


function createAnalysisReportsHtml(lang) {
    const cardNameCol = (lang === 'ja') ? 'Card_Name' : 'Card_Name_EN';
    // P-57: 旧傾向値フィルタ (Turn_Tendency/HP_Tendency が非 null) を廃止。
    // δ ランキングは card_delta_data.json 側のガード (参戦 50・初期カード除外) で決まる。
    // Act4 ランキングは Turn_Act_4/HP_Act_4 のフィルタで決まるため集合を広げても影響なし。
    const rankableAggData = ALL_DATA.agg_data_full.filter(d => d[cardNameCol]);

    if (!rankableAggData || rankableAggData.length === 0) {
        return `<div id='analysis-reports'><p>${UI_TEXT.common.no_data}</p></div>`;
    }

    // 注目度ランキングの代わりに Pレート / 合成Pスコア Top40 (採用率 5% 以上・カード総選挙データ)
    // データは ensureCardElectionData() 完了後に updatePrateRankings() が流し込む
    const prateRankingHtml = `<div id="prate-ranking-report" class="analysis-section"><h3>${UI_TEXT.card_perf.prate_ranking_title}</h3><p>${UI_TEXT.card_perf.prate_ranking_desc}</p><p class="ce-ranking-loading" style="color:#64748b;">Loading...</p></div>`;

    // createSitRankings is not defined and the report was moved to another tab.
    // const act1Rankings = createSitRankings(ALL_DATA.sit_data.filter(d => d.Act === 1), cardNameCol);
    // const act1PerfHtml = createRankedListHtml("act1-performers-report", UI_TEXT.card_list.act1_top_performers_title, UI_TEXT.card_list.act1_top_performers_desc, act1Rankings.topPerformers.slice(0, 20), "Score", ".1f");

    const act4Performers = rankableAggData
        .filter(d => d.Turn_Act_4 != null && d.HP_Act_4 != null)
        .map(d => ({ name: d[cardNameCol], value: d.Turn_Act_4 + d.HP_Act_4, cardId: d.Card_ID, finalFrac: d.Adoption_Rate }))
        .sort((a, b) => b.value - a.value);
    const act4PerfHtml = createRankedListHtml("act4-performers-report", UI_TEXT.card_list.act4_top_performers_title, UI_TEXT.card_list.act4_top_performers_desc, act4Performers.slice(0, 40), "Score", ".1f", lang);

    const tendencyPerfHtml = createTendencyRankingHtml(rankableAggData, cardNameCol, lang);

    // 選挙データ (実質採用率) 読み込み後の再描画用にコンテキストを保持
    _cpRankCtx = { rankableAggData, cardNameCol, lang };

    return `<div id='analysis-reports'>
                ${prateRankingHtml}
                ${act4PerfHtml}
                ${tendencyPerfHtml}
            </div>`;
}

// --- ランキング表の実質採用率 / 最終採用率 (2026-11-23・ユーザー要望) ---
// 実質採用率 = カード総選挙データ (Cards_log Add ベース) / 最終採用率 = ラン終了時デッキ残存 (agg Adoption_Rate)。
// 選挙データは遅延ロードのため、初期描画では '…' を表示し ensureCardElectionData() 完了後に updateRankingExtras() で再描画する。
let _cpElectionAdopt = null;   // Map cardId -> { adoptE: r[4](%), finalE: r[8](%) } / null = 未ロード
let _cpRankCtx = null;         // Act4 / 傾向値ランキングの再描画用コンテキスト
function cpLoadElectionAdopt() {
    const cd = (typeof ceGetCharData === 'function') ? ceGetCharData() : null;
    _cpElectionAdopt = new Map((cd ? cd.cards : []).map(r => [r[0], { adoptE: r[4], finalE: r[8] }]));
}
function cpAdoptCells(cardId, finalFrac) {
    const e = _cpElectionAdopt ? _cpElectionAdopt.get(cardId) : undefined;
    let adoptStr;
    if (_cpElectionAdopt === null) adoptStr = '…';                    // 選挙データ未ロード
    else if (e && e.adoptE != null) adoptStr = e.adoptE + '%';
    else adoptStr = 'N/A';
    const finalStr = (finalFrac != null) ? Math.round(finalFrac * 100) + '%' : 'N/A';
    return { adoptStr, finalStr };
}
function cpAdoptHeaders(lang) {
    const ceT = (key, ja) => {
        if (lang !== 'ja') {
            const en = (UI_TEXT.card_election && UI_TEXT.card_election[key] != null) ? UI_TEXT.card_election[key] : null;
            if (en != null) return en;
        }
        return ja;
    };
    return { adopt: ceT('col_adopt', '実質採用率'), final: ceT('col_finaladopt', '最終採用率') };
}
// 選挙データ読み込み後: Act4 / 傾向値ランキングを実質採用率つきで再描画する
function updateRankingExtras() {
    if (!_cpRankCtx) return;
    const { rankableAggData, cardNameCol, lang } = _cpRankCtx;
    const act4El = document.getElementById('act4-performers-report');
    if (act4El) {
        const act4Performers = rankableAggData
            .filter(d => d.Turn_Act_4 != null && d.HP_Act_4 != null)
            .map(d => ({ name: d[cardNameCol], value: d.Turn_Act_4 + d.HP_Act_4, cardId: d.Card_ID, finalFrac: d.Adoption_Rate }))
            .sort((a, b) => b.value - a.value);
        act4El.innerHTML = createRankedListHtml("act4-performers-report", UI_TEXT.card_list.act4_top_performers_title, UI_TEXT.card_list.act4_top_performers_desc, act4Performers.slice(0, 40), "Score", ".1f", lang);
    }
    const tendEl = document.getElementById('tendency-ranking-report');
    if (tendEl) tendEl.innerHTML = createTendencyRankingHtml(rankableAggData, cardNameCol, lang);
}

// Pレート / 合成Pスコア Top40 (採用率 5% 以上) — カード総選挙データから描画
function updatePrateRankings(lang) {
    const box = document.getElementById('prate-ranking-report');
    if (!box) return;
    const adoptionByCard = {};
    const perfByCard = {};
    const metaByCard = {};
    ALL_DATA.agg_data_full.forEach(d => {
        if (d.Card_ID) {
            adoptionByCard[d.Card_ID] = d.Adoption_Rate;
            metaByCard[d.Card_ID] = d;
            if (d.Weighted_Avg_Turn_Deviation != null && d.Weighted_Avg_HP_Deviation != null) {
                perfByCard[d.Card_ID] = d.Weighted_Avg_Turn_Deviation + d.Weighted_Avg_HP_Deviation;   // 攻撃性能 + 防御性能
            }
        }
    });
    const cd = (typeof ceGetCharData === 'function') ? ceGetCharData() : null;
    if (!cd) { box.innerHTML = `<h3>${UI_TEXT.card_perf.prate_ranking_title}</h3><p style="color:#64748b;">${UI_TEXT.common.no_data}</p>`; return; }

    const topN = 40;
    const entries = cd.cards
        .filter(r => r[1] != null && isFinite(r[1]) && (adoptionByCard[r[0]] != null && adoptionByCard[r[0]] >= 0.05))
        .map(r => {
            const nm = cd.names[r[0]] || [r[0]];
            const aggMeta = metaByCard[r[0]] || {};
            const medal = aggMeta.Medal || '';
            return { graphName: (lang === 'ja') ? nm[0] : (nm[1] || nm[0]),
                     medal, prate: r[1], score: r[7], cardId: r[0],
                     adoptE: r[4], adopt: adoptionByCard[r[0]], perf: perfByCard[r[0]] };
        });
    const prateTop = [...entries].sort((a, b) => b.prate - a.prate).slice(0, topN);
    const scoreTop = [...entries].filter(e => e.score != null).sort((a, b) => b.score - a.score).slice(0, topN);

    // 表形式 (spotlight-card クラスでクリック時のグラフハイライトに対応)
    // 列: # | カード名 | Pレート (or 合成Pスコア) | 実質採用率 | 最終採用率 | 性能
    //   実質採用率 = カード総選挙 (Cards_log Add ベース) / 最終採用率 = ラン終了時デッキ残存 (これまでの「採用率」列)
    const adoptPct = (e) => (e.adopt != null) ? Math.round(e.adopt * 100) + '%' : 'N/A';
    const adoptEPct = (e) => (e.adoptE != null) ? e.adoptE + '%' : 'N/A';
    const perfStr = (e) => (e.perf != null) ? e.perf.toFixed(1) : 'N/A';
    const perfLabel = (lang === 'ja') ? '性能' : 'Perf';
    const H = cpAdoptHeaders(lang);
    const nameHeader = (lang === 'ja') ? 'カード名' : 'Card';
    const tableHtml = (sorted, valueHeader, valueFmt, valueId) => {
        const splitPoint = Math.ceil(sorted.length / 2);
        const cols = [sorted.slice(0, splitPoint), sorted.slice(splitPoint)];
        const mkTable = (list, startIdx) => {
            const rows = list.map((e, i) => {
                const name = (e.medal ? e.medal + ' ' : '') + e.graphName;
                return `<tr>` +
                    `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:right; color:#64748b;">${startIdx + i}</td>` +
                    `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:left;"><strong class="spotlight-card" data-card-name="${e.graphName}" style="cursor:pointer; background:none; padding:0; display:inline;">${name}</strong></td>` +
                    `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:right; font-weight:bold;">${valueFmt(e)}</td>` +
                    `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:right;">${adoptEPct(e)}</td>` +
                    `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:right;">${adoptPct(e)}</td>` +
                    `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:right;">${perfStr(e)}</td>` +
                    `</tr>`;
            }).join('');
            return `<table style="border-collapse:collapse; font-size:0.88em; background:#fff;">` +
                `<tr>` +
                `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">#</th>` +
                `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9; text-align:left;">${nameHeader}</th>` +
                `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${valueHeader}${valueId && window.MI ? MI.icon(valueId) : ''}</th>` +
                `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${H.adopt}${window.MI ? MI.icon('adopt') : ''}</th>` +
                `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${H.final}${window.MI ? MI.icon('final') : ''}</th>` +
                `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${perfLabel}${window.MI ? MI.icon('perf') : ''}</th>` +
                `</tr>${rows}</table>`;
        };
        // 左右 2 列 (傾向値ランキングと同じ flex:1 + min-width 構成。窓が狭い場合のみ縦積み)
        return `<div style="display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start;">` +
            `<div style="flex:1; min-width:300px;">` + mkTable(cols[0], 1) + `</div>` +
            (cols[1].length ? `<div style="flex:1; min-width:300px;">` + mkTable(cols[1], splitPoint + 1) + `</div>` : '') +
            `</div>`;
    };

    box.innerHTML =
        `<div class="analysis-section"><h3>${UI_TEXT.card_perf.prate_ranking_title}</h3><p>${UI_TEXT.card_perf.prate_ranking_desc}</p>` +
        tableHtml(prateTop, UI_TEXT.card_perf.filters.prate_label, (e) => Math.round(e.prate), 'prate') + `</div>` +
        `<div class="analysis-section"><h3>${UI_TEXT.card_perf.pscore_ranking_title}</h3><p>${UI_TEXT.card_perf.pscore_ranking_desc}</p>` +
        tableHtml(scoreTop, UI_TEXT.card_perf.filters.pscore_label, (e) => e.score.toFixed(2), 'score') + `</div>`;
}

// --- 攻撃δ/防御δ (P-57) 補助: 分布バー / 詳細モーダル (プロトタイプ shine_demo2 準拠) ---

// 分布 Q0→Q4 バー (v2.1: Q2 を中央線に固定・左 = 緑 (上振れ) 右 = 赤 (下振れ)・同縮尺)
function _cpQbar(q, small) {
    const SCALE = 0.85;            // 半バー幅が表す片側の質量 (これ以上は行内で縮小)
    const HALF = 50 / SCALE;       // 質量 1.0 あたりの幅 (%)
    let c2 = q[2] * HALF / 2;
    let l1 = q[1] * HALF, l0 = q[0] * HALF;
    let r3 = q[3] * HALF, r4 = q[4] * HALF;
    const over = Math.max((c2 + l1 + l0) / 50, (c2 + r3 + r4) / 50, 1);
    c2 /= over; l1 /= over; l0 /= over; r3 /= over; r4 /= over;
    const parts = [
        [0, 50 - c2 - l1 - l0, l0],
        [1, 50 - c2 - l1, l1],
        [2, 50 - c2, 2 * c2],
        [3, 50 + c2, r3],
        [4, 50 + c2 + r3, r4],
    ];
    const segs = parts.map(p => (p[2] <= 0 ? '' :
        `<span class="seg cp-q${p[0]}" style="left:${p[1].toFixed(2)}%;width:${p[2].toFixed(2)}%" title="Q${p[0]}: ${(q[p[0]] * 100).toFixed(1)}%"></span>`)).join('');
    return `<span class="cp-dist2${small ? ' sm' : ''}"><span class="track">${segs}<span class="mid"></span></span></span>`;
}

const _cpDeltaFmt = (v, digits = 1) => (v == null ? '—' : ((v > 0 ? '+' : '') + v.toFixed(digits)));
const _cpDeltaPct = v => (v == null ? '—' : (v * 100).toFixed(1) + '%');
// 上振れ貢献 E[Δ⁺] = P(上振れ) × 上振れ幅。1 戦あたりの期待上振れ (下振れは 0 扱い)。
// sh は同点を 0.5 戦として数えるため、厳密には同点分を差し引く (プロトタイプ supVal 準拠)
function _cpSupVal(s) {
    if (!s || s.sh == null || s.pos == null) return null;
    return (s.sh - (s.zero || 0) / 2) * s.pos;
}

// 詳細行 (アコーディオン展開) の hstats — P-57 v3 (ユーザー指定の 11 項目)
function _cpDeltaStats(side, row) {
    const L = UI_TEXT.card_list;
    const s = row[side];
    if (!s) return '';
    const skew = (s.mimp != null && s.mdimp != null) ? s.mimp - s.mdimp : null;
    return `<div class="cp-dstats">` +
        `${L.delta_lb_shine} <b>${_cpDeltaPct(s.sh)}</b> ｜ ${L.delta_lb_idx} <b class="${s.idx > 0 ? 'up' : (s.idx < 0 ? 'dn' : '')}">${_cpDeltaFmt(s.idx)}</b>` +
        ` ｜ ${L.delta_lb_exu} <b class="up">${_cpDeltaPct(s.exu)}</b> ｜ ${L.delta_lb_exd} <b class="dn">${_cpDeltaPct(s.exd)}</b>` +
        ` ｜ ${L.delta_lb_pos} <b>${_cpDeltaFmt(s.pos)}</b> ｜ ${L.delta_lb_neg} <b>${s.neg == null ? '—' : _cpDeltaFmt(-s.neg)}</b>` +
        ` ｜ ${L.delta_lb_mimp} <b class="${s.mimp > 0 ? 'up' : (s.mimp < 0 ? 'dn' : '')}">${_cpDeltaFmt(s.mimp, 2)}</b>` +
        ` ｜ ${L.delta_lb_skew} <b class="${skew > 0 ? 'up' : (skew < 0 ? 'dn' : '')}">${_cpDeltaFmt(skew, 2)}</b>` +
        ` ｜ ${L.delta_lb_sds} ${s.sds == null ? '—' : s.sds.toFixed(1)}pt` +
        ` ｜ ${L.delta_lb_zero} ${(s.zero * 100).toFixed(1)}% ｜ ${L.delta_lb_n} ${s.n}</div>`;
}
// Top40 のカード名クリック → アコーディオン展開 (直後に詳細行を挿入/削除・委譲)
document.addEventListener('click', e => {
    const link = e.target.closest('.cp-delta-link');
    if (!link || !link.dataset.cardId) return;
    const tr = link.closest('tr');
    if (!tr) return;
    // 開閉トグル (直後の行が展開行 = 開いている)
    const next = tr.nextElementSibling;
    if (next && next.classList.contains('cp-delta-expand')) {
        next.remove();
        link.classList.remove('open');
        return;
    }
    const tbl = tr.closest('table');
    const side = (tbl && tbl.dataset.cpSide) || 't';
    const dl = _getCardDelta(link.dataset.cardId);
    if (!dl) return;
    const ex = document.createElement('tr');
    ex.className = 'cp-delta-expand';
    ex.innerHTML = `<td colspan="6">${_cpDeltaStats(side, dl)}</td>`;
    tr.after(ex);
    link.classList.add('open');
});
// Top40 の並び替えセレクト (P-57 v4: 指数 (δ) / 上振れ貢献 E[Δ⁺] / 平均改善)
document.addEventListener('change', e => {
    if (!e.target || e.target.id !== 'cp-delta-sort') return;
    CP_deltaSort = e.target.value;
    updateRankingExtras();
});

function createTendencyRankingHtml(aggData, cardNameCol, lang) {
    const L = UI_TEXT.card_list;
    const H = cpAdoptHeaders(lang);
    const headHtml = `<div id="tendency-ranking-report" class="analysis-section"><h3>${L.tendency_top_performers_title}</h3><p>${L.tendency_ranking_desc}</p>`;

    // 攻撃δ/防御δ (P-57) データ未ロード: Loading を出し、ロード後に updateRankingExtras で再描画
    if (!CP_deltaCache) return headHtml + `<p class="ce-ranking-loading" style="color:#64748b;">Loading...</p></div>`;
    if (CP_deltaCache === false) return headHtml + `<p>${UI_TEXT.common.no_data}</p></div>`;

    const ADOPTION_RATE_THRESHOLD = 0.05;
    const baseTendencyData = aggData.filter(d => d[cardNameCol] && d.Adoption_Rate >= ADOPTION_RATE_THRESHOLD);

    // δ データの取得: build_card_delta_data.py 側で参戦 50 以上・初期カード除外済み
    const withDelta = baseTendencyData.map(d => ({ d, dl: _getCardDelta(d.Card_ID) })).filter(x => x.dl);
    const fmtDelta = v => (v == null) ? 'N/A' : ((v > 0 ? '+' : '') + v.toFixed(1));
    const fmtVal2 = v => (v == null) ? '—' : ((v > 0 ? '+' : '') + v.toFixed(2));
    const tdStyle = 'padding:2px 8px; border:1px solid #e2e8f0;';
    // 並び替え (P-57 v4): idx = 指数 (δ) / sup = 上振れ貢献 E[Δ⁺] / mimp = 平均改善。
    // 指数列の値とヘッダは選択中の基準に切替 (プロトタイプの idxVal 方式)
    const sortLabel = (CP_deltaSort === 'sup') ? L.tendency_sort_sup : (CP_deltaSort === 'mimp') ? L.tendency_sort_mimp : L.tendency_sort_idx;
    // δ 選択時の列ヘッダは side 別 (攻撃 (δ) / 防御 (δ)) — sup/mimp は攻撃防御共通の指標名
    const idxHeaderFor = side => (CP_deltaSort === 'idx') ? (side === 't' ? L.tendency_col_idx_t : L.tendency_col_idx_h) : sortLabel;
    const sortHint = (CP_deltaSort === 'sup') ? (L.tendency_sup_hint || '') : (CP_deltaSort === 'mimp') ? (L.tendency_mimp_hint || '') : '';
    const sortVal = s => {
        if (CP_deltaSort === 'sup') { const v = _cpSupVal(s); return (v == null) ? -1e9 : v; }
        if (CP_deltaSort === 'mimp') return (s.mimp == null) ? -1e9 : s.mimp;
        return (s.idx == null) ? -1e9 : s.idx;
    };
    // 1 表 = 1 side。列: # | カード名 | 活躍率 | 指数 (並び替え基準) | 分布 Q0→Q4 | 最終採用率
    const mkTable = (side) => {
        const list = withDelta.filter(x => x.dl[side] != null)
            .sort((a, b) => sortVal(b.dl[side]) - sortVal(a.dl[side])).slice(0, 40);
        const rows = list.map((x, i) => {
            const d = x.d, s = x.dl[side];
            const cardName = d[cardNameCol];
            const cells = cpAdoptCells(d.Card_ID, d.Adoption_Rate);
            const shineHint = (L.tendency_shine_hint || '')
                .replace('{zero}', (s.zero * 100).toFixed(1))
                .replace('{n}', s.n)
                .replace('{sd}', s.sd == null ? '—' : s.sd.toFixed(2));
            const qtxt = s.q.map(q => Math.round(q * 100)).join(' / ');
            const cur = (CP_deltaSort === 'sup') ? _cpSupVal(s) : (CP_deltaSort === 'mimp') ? s.mimp : s.idx;
            const idxColor = cur > 0 ? '#1a7f37' : (cur < 0 ? '#c0392b' : '#333');
            const curTxt = (CP_deltaSort === 'idx') ? fmtDelta(cur) : fmtVal2(cur);
            // 並び替え基準が δ のときだけ MI ⓘ (定義ポップアップ) を出す
            const miIcon = (window.MI && CP_deltaSort === 'idx') ? MI.icon(side === 't' ? 'atkd' : 'defd') : '';
            const colTitle = sortHint ? ` title="${sortHint.replace(/"/g, '&quot;')}"` : '';
            return `<tr>` +
                `<td style="${tdStyle} text-align:right; color:#64748b;">${i + 1}</td>` +
                `<td class="cp-delta-name-cell" style="${tdStyle} text-align:left;"><strong class="cp-delta-link" data-card-id="${d.Card_ID}" title="${(L.tendency_click_hint || '').replace(/"/g, '&quot;')}">${cardName}</strong></td>` +
                `<td style="${tdStyle} text-align:right;" title="${shineHint}"><b>${_cpDeltaPct(s.sh)}</b></td>` +
                `<td style="${tdStyle} text-align:right; font-weight:bold; color:${idxColor};"${colTitle}>${curTxt}${miIcon}</td>` +
                `<td style="${tdStyle} text-align:center;">${_cpQbar(s.q)}<div class="cp-qtext">${qtxt}</div></td>` +
                `<td style="${tdStyle} text-align:right;">${cells.finalStr}</td>` +
                `</tr>`;
        }).join('');
        return `<table data-cp-side="${side}" style="border-collapse:collapse; font-size:0.88em; background:#fff; min-width:520px;">` +
            `<tr>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">#</th>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9; text-align:left;">${(lang === 'ja') ? 'カード名' : 'Card'}</th>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${L.tendency_col_shine}</th>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${idxHeaderFor(side)}</th>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${L.tendency_col_dist}</th>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${L.tendency_col_final}${window.MI ? MI.icon('final') : ''}</th>` +
            `</tr>${rows}</table>`;
    };
    const attackTable = mkTable('t');
    const defenseTable = mkTable('h');
    const sortOptions = [['idx', L.tendency_sort_idx], ['sup', L.tendency_sort_sup], ['mimp', L.tendency_sort_mimp]]
        .map(o => `<option value="${o[0]}"${CP_deltaSort === o[0] ? ' selected' : ''}>${o[1]}</option>`).join('');

    return `
        ${headHtml}
            <div style="display:flex; gap:14px; align-items:center; flex-wrap:wrap; font-size:12.5px; margin:0 0 6px;">
                <label>並び替え (${(lang === 'ja') ? '降順' : 'descending'})
                    <select id="cp-delta-sort" style="font-size:12.5px; padding:2px 4px;">${sortOptions}</select>
                </label>
                <span style="font-size:11.5px; color:#64748b;">${L.tendency_dist_note} ｜ ${L.tendency_click_hint}</span>
            </div>
            <div style="display: flex; gap: 24px; flex-wrap: wrap; align-items: flex-start;">
                <div style="flex: 1; min-width: 300px;">
                    <h4>${L.attack_tendency_top_10_title}${window.MI ? MI.icon('atkd') : ''}</h4>
                    ${attackTable}
                </div>
                <div style="flex: 1; min-width: 300px;">
                    <h4>${L.defense_tendency_top_10_title}${window.MI ? MI.icon('defd') : ''}</h4>
                    ${defenseTable}
                </div>
            </div>
        </div>
    `;
}

// ランキングを汎用テーブルで描画 (# | カード名 | 値 | 実質採用率 | 最終採用率)。
// rows = [{ name, value, cardId, finalFrac }] (2026-11-23・ユーザー要望で採用率 2 列を追加)
function createRankedListHtml(reportId, title, description, rows, valueLabel, valueFormatStr, lang) {
    if (!rows || rows.length === 0) return "";
    const nameHeader = (lang === 'ja') ? 'カード名' : 'Card';
    const H = cpAdoptHeaders(lang);
    const mkTable = (list, startIdx) => {
        const rowsHtml = list.map((row, i) => {
            const val = row.value;
            const valueStr = (valueFormatStr === ".0f") ? Math.round(val) : (valueFormatStr === ".2f" ? val.toFixed(2) : val.toFixed(1));
            const cells = cpAdoptCells(row.cardId, row.finalFrac);
            return `<tr>` +
                `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:right; color:#64748b;">${startIdx + i}</td>` +
                `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:left;"><strong class="spotlight-card" data-card-name="${row.name}" style="cursor:pointer; background:none; padding:0; display:inline;">${row.name}</strong></td>` +
                `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:right; font-weight:bold;">${valueStr}</td>` +
                `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:right;">${cells.adoptStr}</td>` +
                `<td style="padding:2px 8px; border:1px solid #e2e8f0; text-align:right;">${cells.finalStr}</td>` +
                `</tr>`;
        }).join('');
        return `<table style="border-collapse:collapse; font-size:0.88em; background:#fff;">` +
            `<tr>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">#</th>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9; text-align:left;">${nameHeader}</th>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${valueLabel}</th>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${H.adopt}${window.MI ? MI.icon('adopt') : ''}</th>` +
            `<th style="padding:3px 8px; border:1px solid #e2e8f0; background:#f1f5f9;">${H.final}${window.MI ? MI.icon('final') : ''}</th>` +
            `</tr>${rowsHtml}</table>`;
    };
    const splitPoint = Math.ceil(rows.length / 2);
    const col1Data = rows.slice(0, splitPoint);
    const col2Data = rows.slice(splitPoint);
    // 左右 2 列 (傾向値ランキングと同じ flex:1 + min-width 構成。窓が狭い場合のみ縦積み)
    const body = `<div style="display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start;">` +
        `<div style="flex:1; min-width:300px;">` + mkTable(col1Data, 1) + `</div>` +
        (col2Data.length ? `<div style="flex:1; min-width:300px;">` + mkTable(col2Data, splitPoint + 1) + `</div>` : '') +
        `</div>`;
    return `<div id="${reportId}" class="analysis-section"><h3>${title}</h3><p>${description}</p>${body}</div>`;
}

// These functions are no longer used as the reports are moved to card-list.js
// function createUpgradeRankingHtml(...) {}
// function createRemoveRankingHtml(...) {}
// function createSpotlightHtml(...) {}
// function createSitRankings(...) {}