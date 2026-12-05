(() => {
    'use strict';

    const DATA_BASE = 'data/mods_dev/';
    const $ = (id) => document.getElementById(id);
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    }[ch]));
    const fmt = (n) => Number(n || 0).toLocaleString('ja-JP');
    const pct = (n, d) => (d ? (n / d) * 100 : 0);
    const fmtPct = (n, d) => {
        const value = pct(n, d);
        const digits = value > 0 && value < 1 ? 2 : 1;
        return `${value.toFixed(digits).replace(/\.0+$/, '')}%`;
    };
    const lower = (value) => String(value || '').toLowerCase();

    // ---------------------------------------------------------------- i18n
    const I18N = {
        ja: {
            'title': 'MOD / JadeBox 調査 (Dev)',
            'h1': 'MOD / JadeBox 調査 <span class="md-dev-badge">DEV</span>',
            'sub': '生ログ全件から MOD / JadeBox の使用状況を集計した開発者向けページです。既存の統計・ラン検索・JSON には影響しません。ナビにはリンクしていません。',
            'meta_loading': '読み込み中...',
            'load_fail': '読み込み失敗',
            'fetch_fail': 'の取得に失敗しました',
            'file_hint': '\n\nfile:// で直接開いています。HTTPサーバー経由で開いてください。\n例: T:\\run_logs_test_ver2 で `python -m http.server 8777` を実行し、http://127.0.0.1:8777/card_effectiveness_reports/mods_dev.html を開く。',
            'tab_search': 'ラン検索',
            'tab_ranking': 'MOD使用内訳',
            'tab_jadebox': 'JadeBox / オプション',
            'tab_trend': '推移 (テスト)',
            'trend_metric_runs': 'ラン数',
            'trend_metric_players': 'プレイヤー数',
            'trend_bucket': '区切り',
            'bucket_week': '週',
            'bucket_month': '月',
            'trend_note': 'テスト実装: ランID先頭のタイムスタンプを集計した推移グラフです。縦軸はラン数（またはその期間に 1 ラン以上遊んだプレイヤー数）。未来の日付 (時計ずれ) のランは除外します。',
            'trend_wait': 'Plotly を読み込み中...',
            'trend_excluded': '除外した未来日付ラン',
            'trend_summary': '{den} ラン集計・期間 {from} 〜 {to}・{buckets} 区間・除外 {ex} 件',
            'trend_mod_head': 'MOD別累計推移 (テスト)',
            'trend_mod_note': 'MODを選ぶと、その MOD の累計ラン数 / 累計プレイヤー数の推移を 1 本の線で表示します (期間内の累計)。複数選択で比較できます。',
            'trend_cmetric_players': '累計プレイヤー',
            'trend_cmetric_runs': '累計ラン',
            'trend_from': '開始',
            'trend_to': '終了',
            'trend_mod_none': 'MODを選択すると累計推移を表示します',
            'trend_char_head': 'キャラMOD別累計推移 (テスト)',
            'trend_char_note': 'キャラクターを提供している MOD を選ぶと、その MOD のキャラで遊んだランの推移を 1 本の線で表示します (累計 = 期間内の累積 / 区間 = その週・月の値)。複数選択で比較できます。A/B などの別プレイヤータイプは、推定された提供元 MOD 単位でまとめられます。選択肢と凡例は MOD の GUID 表記です (ホバーで MOD 名)。※提供元 MOD が推定できなかったキャラのランは集計対象外です。',
            'trend_char_none': 'キャラMODを選択すると累計推移を表示します',
            'label_page_size': '表示件数',
            'btn_reset': '条件をクリア',
            'cond_none': '条件なし（全ラン）',
            'label_q': 'ランID検索',
            'ph_q': '2026-... / _L7_TrueEnd など',
            'note_intro': 'このページは生ログ全件を対象にしているため、MOD使用ランは常に含まれます。MOD / JadeBox フィルターを選ぶと、その条件で自動的に絞り込みます。',
            'sum_char': 'キャラクター',
            'sum_version': 'バージョン',
            'sum_basic': '難易度・レベル・結果',
            'sub_diff': '難易度',
            'sub_level': 'レベル',
            'sub_result': '結果',
            'sum_mod': 'MOD',
            'sum_jb': 'JadeBox',
            'sum_opts': 'ゲーム内オプション',
            'hint_opts': 'Packs / Requests / フラグ',
            'label_mode': '含む条件',
            'label_mode_pack': 'Packの含む条件',
            'label_mode_req': 'Requestの含む条件',
            'opt_or': 'OR（いずれか）',
            'opt_and': 'AND（すべて）',
            'sub_inc_mod': '含むMOD',
            'sub_exc_mod': '除外MOD（NOT）',
            'ph_mod_inc': 'MOD名 / GUID / 別名で検索',
            'ph_mod_exc': '除外するMODを検索',
            'sub_inc_jb': '含むJadeBox',
            'sub_exc_jb': '除外JadeBox（NOT）',
            'ph_jb_inc': 'JadeBox名 / IDで検索',
            'ph_jb_exc': '除外するJadeBoxを検索',
            'sub_inc_pack': '含むPack',
            'sub_exc_pack': '除外Pack（NOT）',
            'ph_pack_inc': 'Pack IDで検索',
            'ph_pack_exc': '除外するPackを検索',
            'sub_inc_req': '含むRequest',
            'sub_exc_req': '除外Request（NOT）',
            'ph_req_inc': 'Request名で検索',
            'ph_req_exc': '除外するRequestを検索',
            'sub_other': 'その他',
            'opt_unspecified': '指定なし',
            'opt_unrecorded': '未記録',
            'th_id': 'ランID',
            'th_diff': '難易度',
            'th_result': '結果',
            'th_char': 'キャラクター',
            'th_mods': '使用MOD',
            'th_opts': 'JadeBox・オプション',
            'scope_all': '全ラン',
            'scope_filtered': '現在のフィルター',
            'ph_rank_search': 'MOD名 / GUIDで検索',
            'rank_top_20': '上位20',
            'rank_top_50': '上位50',
            'rank_top_100': '上位100',
            'rank_top_all': '全件',
            'rank_note': '棒の長さは表示中の最大値に対する相対値です。ランモードの％は分母（全ランまたは現在のフィルター結果）に対する使用率、プレイヤーモードの％はそのMODを使ったことがあるプレイヤーの割合（全プレイヤー中・現在のフィルターとは独立）です。行をクリックすると、そのMODを検索フィルター (OR) に追加してラン検索へ移動します。',
            'label_jb_select': '内訳を見るJadeBox',
            'opt_jb_all': 'すべて（JadeBox情報あり）',
            'btn_jb_filter': 'このJadeBoxで絞り込む',
            'jb_note': 'JadeBox は 1.7.2 以降のログにのみ記録されています（482ラン）。古いランは「JadeBox不明」として扱われ、JadeBox使用率の分母から除外されます。JadeBoxごとの個別設定値はログに存在しないため、ゲーム内オプションは Packs / Requests / GameMode / Difficulty で表示します。',
            'h_jb_rank': 'JadeBox使用率',
            'h_jb_detail': 'JadeBox別内訳',
            'loading': 'データ読み込み中...',
            'loading_sub': 'data/mods_dev/master.json + runs.json（約7MB）',
            // dynamic
            'unit_runs': '件',
            'filtered_tag': '（フィルター中）',
            'cond_q': 'ランID',
            'cond_pn': 'プレイヤー',
            'label_pn': 'プレイヤー名検索',
            'ph_pn': 'Reft2 など',
            'sum_player': 'プレイヤー',
            'ph_player_inc': 'プレイヤー名で検索',
            'sub_exc_player': '除外プレイヤー（NOT）',
            'ph_player_exc': '除外するプレイヤーを検索',
            'cond_player': 'プレイヤー',
            'cond_not_player': 'NOT プレイヤー',
            'sub_impact': 'Active MOD 検出',
            'sum_active_mod': 'Active MOD 検出',
            'legend_tristate': 'チェックで選択。右端のボタンで OR（いずれか）→ 📌 AND（すべて）→ ✖ NOT（除外）を切替',
            'sub_pack': 'Pack',
            'sub_req': 'Request',
            'f_map_irregular': 'マップ非定型 (StsMap影響)',
            'f_double_boss': 'Act3ボス2回 (Double Boss)',
            'f_boss_over': 'Act4ボスHP > 999 (LBOL MP影響)',
            'f_vanilla_all': 'バニラキャラ全てを含める',
            'f_mod_all': 'MODキャラ全てを含める',
            'cond_vanilla_all': 'バニラキャラ全て',
            'cond_mod_all': 'MODキャラ全て',
            'clear_section': 'このセクションの条件をクリア',
            'cond_map_irregular': 'マップ非定型',
            'cond_double_boss': 'Act3ボス2回',
            'cond_boss_over': 'Act4ボスHP>999',
            'chip_map_irregular': 'マップ非定型 (StsMapがマップ構造を変更)',
            'chip_double_boss': 'Act3にボスが2回 (Double Boss JadeBox)',
            'chip_boss_over': 'Act4ボスHP>999 (LBOL MPの影響)',
            'impact_head': 'Active MOD 検出',
            'impact_select': '影響を見るMOD',
            'impact_pick': 'MODを選択',
            'impact_map': 'マップ非定型率',
            'impact_double': 'Act3ボス2回率',
            'impact_boss': 'Act4ボスHP>999率',
            'impact_on': 'このMODあり',
            'impact_off': 'このMODなし',
            'impact_runs': 'ラン数',
            'impact_none': 'MODを選択すると、マップ非定型率・Act3ボス2回率・Act4ボスHP>999率を比較します(全ラン基準)。バニラのマップ非定型率とAct3ボス2回率はほぼ0%、Act4ボスHP>999は0.3%程度です。',
            'impact_no_boss': 'データなし',
            'preset_head': 'フィルターの保存',
            'preset_name_ph': 'プリセット名を入力',
            'preset_save': '保存',
            'preset_none': '保存済みのフィルターはありません',
            'preset_del': '削除',
            'url_copy': 'URLをコピー',
            'url_copied': 'コピーしました',
            'url_copy_fail': 'コピー失敗',
            'url_note': 'フィルター設定はURLに自動反映されます。URLを共有すると同じ絞り込みを再現できます。',
            'cond_char': 'キャラ',
            'cond_ver': 'ver',
            'cond_diff': '難易度',
            'cond_level': 'レベル',
            'cond_result': '結果',
            'cond_mod': 'MOD',
            'cond_not_mod': 'NOT MOD',
            'cond_jb': 'JadeBox',
            'cond_not_jb': 'NOT JadeBox',
            'cond_pack': 'Pack',
            'cond_not_pack': 'NOT Pack',
            'cond_req': 'Request',
            'cond_not_req': 'NOT Request',
            'cond_gm': 'GameMode',
            'cond_bonus': 'HasClearBonus',
            'cond_random': 'ShowRandomResult',
            'cond_autoseed': 'IsAutoSeed',
            'empty_runs': '該当するランがありません',
            'empty_mods': '該当するMODがありません',
            'empty_jb': 'JadeBox情報があるランがありません',
            'req_short': '難題',
            'th_player': 'プレイヤー',
            'ph_char_search': 'キャラ名で検索',
            'char_mod_legend': 'キャラクター関連MOD（MOD名 / GUID にキャラ名を含む）',
            'char_rank_head': 'キャラクター使用内訳',
            'char_rank_note': '全ラン対象（フィルター非連動）。行クリックでそのキャラをキャラクターフィルター (OR) に追加してラン検索へ移動します。👤はそのキャラで遊んだプレイヤー数です。',
            'char_rank_legend_vanilla': 'バニラキャラ (10種)',
            'char_rank_legend_mod': 'MODキャラ',
            'char_rank_summary': 'バニラ {vt}種 {vn}ラン ({vp}) ／ MOD {mt}種 {mn}ラン ({mp})',
            'badge_vanilla': 'バニラ',
            'badge_mod': 'MOD',
            'char_rank_title': '{id}：{n}ラン・{p}プレイヤー（{type}）',
            'char_src': '提供元MOD（推定）',
            'pager_prev': '前',
            'pager_next': '次',
            'pager_page': 'ページ',
            'hint_types': '種',
            'hint_mods_detected': '種を検出',
            'none_recorded': '(未記録)',
            'meta_generated': '生成',
            'meta_unknown': '不明',
            'meta_runs': `全 {runs} ラン / MOD {mods} 種 / JadeBox {jbs} 種`,
            'meta_jb_cov': 'JadeBox情報あり: {n} ラン',
            'rank_denom': '分母: {den} ラン / 表示: {vis} 件',
            'rank_denom_players': 'プレイヤー: {den} 名 / 表示: {vis} 件',
            'mode_runs': 'ラン',
            'mode_players': 'プレイヤー',
            'mt_players': '使用プレイヤー',
            'jb_denom': 'JadeBox情報あり: {n} / {total} ラン',
            'jb_detail_all': 'JadeBox情報ありの全ラン',
            'stat_runs': 'ラン',
            'stat_te_rate': 'TrueEnd率',
            'bk_result': '結果内訳',
            'bk_level': 'レベル内訳',
            'bk_diff': '難易度内訳',
            'bk_pack': 'Pack内訳',
            'bk_req': 'Requests内訳',
            'bk_note': 'Pack / Requests は未記録のランがあるため、各内訳の合計は100%にならない場合があります。',
            'bk_item': '項目',
            'bk_count': '件数',
            'bk_none': 'データなし',
            'mt_aliases': '別名',
            'mt_none': '(なし)',
            'mt_used': '使用ラン',
        },
        en: {
            'title': 'MOD / JadeBox Research (Dev)',
            'h1': 'MOD / JadeBox Research <span class="md-dev-badge">DEV</span>',
            'sub': 'Developer page aggregating MOD / JadeBox usage from all raw logs. Does not affect existing stats, the run finder, or JSON files. Not linked from the navigation.',
            'meta_loading': 'Loading...',
            'load_fail': 'Load failed',
            'fetch_fail': 'could not be loaded',
            'file_hint': "\n\nOpened via file://. Please serve it over HTTP.\ne.g. run `python -m http.server 8777` in T:\\run_logs_test_ver2 and open http://127.0.0.1:8777/card_effectiveness_reports/mods_dev.html",
            'tab_search': 'Run Search',
            'tab_ranking': 'MOD Usage Breakdown',
            'tab_jadebox': 'JadeBox / Options',
            'tab_trend': 'Trend (test)',
            'trend_metric_runs': 'Runs',
            'trend_metric_players': 'Players',
            'trend_bucket': 'Bucket',
            'bucket_week': 'Week',
            'bucket_month': 'Month',
            'trend_note': 'Test implementation: trend graph aggregated from the timestamp at the start of each run ID. Y axis = run count (or players who played at least 1 run in the bucket). Runs with future dates (clock skew) are excluded.',
            'trend_wait': 'Loading Plotly...',
            'trend_excluded': 'future-dated runs excluded',
            'trend_summary': '{den} runs, {from} to {to}, {buckets} buckets, {ex} excluded',
            'trend_mod_head': 'Cumulative trend per MOD (test)',
            'trend_mod_note': 'Select MODs to plot their cumulative run / player count over time (cumulative within the selected period). Multiple MODs can be compared.',
            'trend_cmetric_players': 'Cumulative players',
            'trend_cmetric_runs': 'Cumulative runs',
            'trend_from': 'From',
            'trend_to': 'To',
            'trend_mod_none': 'Select MODs to see their cumulative trend',
            'trend_char_head': 'Cumulative trend per character MOD (test)',
            'trend_char_note': 'Select MODs that provide playable characters to plot the runs / players played with their characters (cumulative = running total within the period / per bucket = value of that week or month). Multiple MODs can be compared. A/B variants are grouped by their inferred source MOD. Checklist entries and legends show the MOD GUID (hover for the MOD name). Runs with characters whose source MOD could not be inferred are excluded.',
            'trend_char_none': 'Select character MODs to see their cumulative trend',
            'label_page_size': 'Rows',
            'btn_reset': 'Clear filters',
            'cond_none': 'No filters (all runs)',
            'label_q': 'Run ID search',
            'ph_q': 'e.g. 2026-... / _L7_TrueEnd',
            'note_intro': 'This page covers every raw log, so runs using MODs are always included. Selecting a MOD / JadeBox filter narrows the results automatically.',
            'sum_char': 'Character',
            'sum_version': 'Version',
            'sum_basic': 'Difficulty / Level / Result',
            'sub_diff': 'Difficulty',
            'sub_level': 'Level',
            'sub_result': 'Result',
            'sum_mod': 'MOD',
            'sum_jb': 'JadeBox',
            'sum_opts': 'In-game options',
            'hint_opts': 'Packs / Requests / flags',
            'label_mode': 'Match mode',
            'label_mode_pack': 'Pack match mode',
            'label_mode_req': 'Request match mode',
            'opt_or': 'OR (any)',
            'opt_and': 'AND (all)',
            'sub_inc_mod': 'Include MODs',
            'sub_exc_mod': 'Exclude MODs (NOT)',
            'ph_mod_inc': 'Search MOD name / GUID / alias',
            'ph_mod_exc': 'Search MODs to exclude',
            'sub_inc_jb': 'Include JadeBoxes',
            'sub_exc_jb': 'Exclude JadeBoxes (NOT)',
            'ph_jb_inc': 'Search JadeBox name / ID',
            'ph_jb_exc': 'Search JadeBoxes to exclude',
            'sub_inc_pack': 'Include Packs',
            'sub_exc_pack': 'Exclude Packs (NOT)',
            'ph_pack_inc': 'Search Pack ID',
            'ph_pack_exc': 'Search Packs to exclude',
            'sub_inc_req': 'Include Requests',
            'sub_exc_req': 'Exclude Requests (NOT)',
            'ph_req_inc': 'Search Request name',
            'ph_req_exc': 'Search Requests to exclude',
            'sub_other': 'Other',
            'opt_unspecified': 'Any',
            'opt_unrecorded': 'Not recorded',
            'th_id': 'Run ID',
            'th_diff': 'Difficulty',
            'th_result': 'Result',
            'th_char': 'Character',
            'th_mods': 'MODs Used',
            'th_opts': 'JadeBox / Options',
            'scope_all': 'All runs',
            'scope_filtered': 'Current filter',
            'ph_rank_search': 'Search MOD name / GUID',
            'rank_top_20': 'Top 20',
            'rank_top_50': 'Top 50',
            'rank_top_100': 'Top 100',
            'rank_top_all': 'All',
            'rank_note': 'Bar length is relative to the largest value shown. In Runs mode the % is the share of the denominator (all runs or the current filter result); in Players mode it is the share of players who have ever used the MOD (out of all players — independent of the current filter). Clicking a row adds that MOD to the search filter (OR) and switches to Run Search.',
            'label_jb_select': 'JadeBox to inspect',
            'opt_jb_all': 'All (runs with JadeBox info)',
            'btn_jb_filter': 'Filter by this JadeBox',
            'jb_note': 'JadeBoxes are recorded only in logs from 1.7.2 or later (482 runs). Older runs are treated as "JadeBox unknown" and excluded from the JadeBox usage denominator. Per-JadeBox setting values do not exist in the logs, so in-game options are shown as Packs / Requests / GameMode / Difficulty.',
            'h_jb_rank': 'JadeBox Usage',
            'h_jb_detail': 'JadeBox Breakdown',
            'loading': 'Loading data...',
            'loading_sub': 'data/mods_dev/master.json + runs.json (~7MB)',
            'unit_runs': 'runs',
            'filtered_tag': '(filtered)',
            'cond_q': 'Run ID',
            'cond_pn': 'Player',
            'label_pn': 'Player search',
            'ph_pn': 'e.g. Reft2',
            'sum_player': 'Player',
            'ph_player_inc': 'Search player name',
            'sub_exc_player': 'Exclude players (NOT)',
            'ph_player_exc': 'Search players to exclude',
            'cond_player': 'Player',
            'cond_not_player': 'NOT Player',
            'sub_impact': 'Active mod detection',
            'sum_active_mod': 'Active mod detection',
            'legend_tristate': 'Check to select; the button on the right cycles OR (any) → 📌 AND (all) → ✖ NOT (exclude)',
            'sub_pack': 'Pack',
            'sub_req': 'Request',
            'f_map_irregular': 'Irregular map (StsMap effect)',
            'f_double_boss': 'Act3 double boss (Double Boss)',
            'f_boss_over': 'Act4 boss HP > 999 (LBOL MP effect)',
            'f_vanilla_all': 'Include all vanilla characters',
            'f_mod_all': 'Include all MOD characters',
            'cond_vanilla_all': 'all vanilla chars',
            'cond_mod_all': 'all MOD chars',
            'clear_section': "Clear this section's filters",
            'cond_map_irregular': 'Irregular map',
            'cond_double_boss': 'Act3 double boss',
            'cond_boss_over': 'Act4 boss HP>999',
            'chip_map_irregular': 'Irregular map (StsMap changed the map structure)',
            'chip_double_boss': 'Two boss battles in Act 3 (Double Boss JadeBox)',
            'chip_boss_over': 'Act4 boss HP > 999 (LBOL MP effect)',
            'impact_head': 'Active mod detection',
            'impact_select': 'MOD to inspect',
            'impact_pick': 'Pick a MOD',
            'impact_map': 'Irregular map rate',
            'impact_double': 'Act3 double-boss rate',
            'impact_boss': 'Act4 boss HP > 999 rate',
            'impact_on': 'With MOD',
            'impact_off': 'Without MOD',
            'impact_runs': 'runs',
            'impact_none': 'Pick a MOD to compare the irregular-map rate, the Act3 double-boss rate and the act4-boss-HP-over-999 rate (based on all runs). The vanilla irregular-map and Act3 double-boss rates are ~0%, and the vanilla boss-HP-over-999 rate is ~0.3%.',
            'impact_no_boss': 'No data',
            'preset_head': 'Saved filters',
            'preset_name_ph': 'Preset name',
            'preset_save': 'Save',
            'preset_none': 'No saved filters yet',
            'preset_del': 'Delete',
            'url_copy': 'Copy URL',
            'url_copied': 'Copied',
            'url_copy_fail': 'Copy failed',
            'url_note': 'Filter settings are kept in the URL. Share the URL to reproduce the same filtering.',
            'cond_char': 'Char',
            'cond_ver': 'ver',
            'cond_diff': 'Diff',
            'cond_level': 'Level',
            'cond_result': 'Result',
            'cond_mod': 'MOD',
            'cond_not_mod': 'NOT MOD',
            'cond_jb': 'JadeBox',
            'cond_not_jb': 'NOT JadeBox',
            'cond_pack': 'Pack',
            'cond_not_pack': 'NOT Pack',
            'cond_req': 'Request',
            'cond_not_req': 'NOT Request',
            'cond_gm': 'GameMode',
            'cond_bonus': 'HasClearBonus',
            'cond_random': 'ShowRandomResult',
            'cond_autoseed': 'IsAutoSeed',
            'empty_runs': 'No runs match the filters',
            'empty_mods': 'No MODs match',
            'empty_jb': 'No runs with JadeBox info',
            'req_short': 'Request',
            'th_player': 'Player',
            'ph_char_search': 'Search character',
            'char_mod_legend': 'Character-related MODs (name / GUID contains a character name)',
            'char_rank_head': 'Character Usage',
            'char_rank_note': 'All runs (independent of filters). Clicking a row adds the character to the Character filter (OR) and switches to Run Search. 👤 = players who have played that character.',
            'char_rank_legend_vanilla': 'Vanilla characters (10)',
            'char_rank_legend_mod': 'MOD characters',
            'char_rank_summary': 'Vanilla {vt} chars, {vn} runs ({vp}) / MOD {mt} chars, {mn} runs ({mp})',
            'badge_vanilla': 'Vanilla',
            'badge_mod': 'MOD',
            'char_rank_title': '{id}: {n} runs, {p} players ({type})',
            'char_src': 'Source MOD (inferred)',
            'pager_prev': 'Prev',
            'pager_next': 'Next',
            'pager_page': 'Page',
            'hint_types': 'types',
            'hint_mods_detected': 'mods detected',
            'none_recorded': '(not recorded)',
            'meta_generated': 'Generated',
            'meta_unknown': 'unknown',
            'meta_runs': '{runs} runs / {mods} MODs / {jbs} JadeBoxes',
            'meta_jb_cov': 'With JadeBox info: {n} runs',
            'rank_denom': 'Denominator: {den} runs / shown: {vis}',
            'rank_denom_players': 'Players: {den} / shown: {vis}',
            'mode_runs': 'Runs',
            'mode_players': 'Players',
            'mt_players': 'Players',
            'jb_denom': 'With JadeBox info: {n} / {total} runs',
            'jb_detail_all': 'All runs with JadeBox info',
            'stat_runs': 'runs',
            'stat_te_rate': 'TrueEnd rate',
            'bk_result': 'Result',
            'bk_level': 'Level',
            'bk_diff': 'Difficulty',
            'bk_pack': 'Packs',
            'bk_req': 'Requests',
            'bk_note': 'Some runs have no Packs/Requests recorded, so breakdown totals may not reach 100%.',
            'bk_item': 'Item',
            'bk_count': 'Count',
            'bk_none': 'No data',
            'mt_aliases': 'Aliases',
            'mt_none': '(none)',
            'mt_used': 'Used in',
        },
    };

    // Default language is EN (audience: mod developers). v2 key resets the
    // saved preference of browsers that had 'ja' stored under the old key.
    const LANG_KEY = 'mods_dev_lang_v2';
    let lang = 'en';
    try {
        const saved = localStorage.getItem(LANG_KEY);
        if (saved === 'en' || saved === 'ja') lang = saved;
        else localStorage.removeItem('mods_dev_lang');
    } catch (e) { /* localStorage unavailable */ }

    const t = (key, params) => {
        let text = (I18N[lang] && I18N[lang][key]) ?? I18N.ja[key] ?? key;
        if (params) {
            for (const [name, value] of Object.entries(params)) {
                text = text.replaceAll(`{${name}}`, value);
            }
        }
        return text;
    };

    function applyI18n() {
        document.title = t('title');
        document.documentElement.lang = lang;
        for (const el of document.querySelectorAll('[data-i18n]')) {
            el.textContent = t(el.dataset.i18n);
        }
        for (const el of document.querySelectorAll('[data-i18n-html]')) {
            el.innerHTML = t(el.dataset.i18nHtml);
        }
        for (const el of document.querySelectorAll('[data-i18n-ph]')) {
            el.placeholder = t(el.dataset.i18nPh);
        }
        for (const el of document.querySelectorAll('[data-i18n-title]')) {
            el.title = t(el.dataset.i18nTitle);
        }
        for (const button of document.querySelectorAll('.md-lang-btn')) {
            button.classList.toggle('active', button.dataset.lang === lang);
        }
    }

    function setLang(next) {
        if (next !== 'ja' && next !== 'en') return;
        if (next === lang) return;
        lang = next;
        try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
        applyI18n();
        if (!master) return;
        setMeta();
        buildStaticControls();
        buildFilterLists();
        applyFilters();
    }

    // ---------------------------------------------------------- filter presets
    const PRESET_KEY = 'mods_dev_presets_v1';
    let presets = {};
    try {
        presets = JSON.parse(localStorage.getItem(PRESET_KEY) || '{}');
        if (typeof presets !== 'object' || !presets || Array.isArray(presets)) presets = {};
    } catch (e) { presets = {}; }

    function serializeState() {
        return {
            q: state.q,
            pn: state.pn,
            players: [...state.players],
            playerAnd: [...state.playerAnd],
            playerExclude: [...state.playerExclude],
            chars: [...state.chars],
            versions: [...state.versions],
            diffs: [...state.diffs],
            levels: [...state.levels],
            results: [...state.results],
            modInclude: [...state.modInclude],
            modAnd: [...state.modAnd],
            modExclude: [...state.modExclude],
            jbInclude: [...state.jbInclude],
            jbAnd: [...state.jbAnd],
            jbExclude: [...state.jbExclude],
            packInclude: [...state.packInclude],
            packAnd: [...state.packAnd],
            packExclude: [...state.packExclude],
            reqInclude: [...state.reqInclude],
            reqAnd: [...state.reqAnd],
            reqExclude: [...state.reqExclude],
            gameMode: state.gameMode,
            bonus: state.bonus,
            random: state.random,
            autoseed: state.autoseed,
            mapIrregular: state.mapIrregular,
            doubleBoss: state.doubleBoss,
            bossOver999: state.bossOver999,
            vanillaOnly: state.vanillaOnly,
            modOnly: state.modOnly,
        };
    }

    function persistPresets() {
        try { localStorage.setItem(PRESET_KEY, JSON.stringify(presets)); } catch (e) { /* ignore */ }
    }

    // -------------------------------------------------------- URL filter state
    // The whole filter state is encoded into ?f=<base64url JSON> so a URL can be
    // shared. localStorage presets remain unchanged.
    const URL_STATE_PARAM = 'f';
    let urlSyncTimer = null;

    function compactState() {
        const obj = {};
        const put = (key, value) => {
            if (value !== '' && value !== undefined && value !== null) obj[key] = value;
        };
        const putList = (key, set) => {
            if (set.size) obj[key] = [...set];
        };
        put('q', state.q);
        put('pn', state.pn);
        putList('pl', state.players);
        putList('plA', state.playerAnd);
        putList('plE', state.playerExclude);
        putList('ch', state.chars);
        putList('ver', state.versions);
        putList('df', state.diffs);
        putList('lv', state.levels);
        putList('rs', state.results);
        putList('mo', state.modInclude);
        putList('moA', state.modAnd);
        putList('moE', state.modExclude);
        putList('jb', state.jbInclude);
        putList('jbA', state.jbAnd);
        putList('jbE', state.jbExclude);
        putList('pk', state.packInclude);
        putList('pkA', state.packAnd);
        putList('pkE', state.packExclude);
        putList('rq', state.reqInclude);
        putList('rqA', state.reqAnd);
        putList('rqE', state.reqExclude);
        put('gm', state.gameMode);
        put('bn', state.bonus);
        put('rn', state.random);
        put('as', state.autoseed);
        if (state.mapIrregular) obj.mi = 1;
        if (state.doubleBoss) obj.db = 1;
        if (state.bossOver999) obj.b9 = 1;
        if (state.vanillaOnly) obj.v1 = 1;
        if (state.modOnly) obj.m1 = 1;
        return obj;
    }

    function encodeFilterState(obj) {
        const bytes = new TextEncoder().encode(JSON.stringify(obj));
        let bin = '';
        for (const byte of bytes) bin += String.fromCharCode(byte);
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function decodeFilterState(text) {
        const padded = text.replace(/-/g, '+').replace(/_/g, '/');
        const bin = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
        const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
        const obj = JSON.parse(new TextDecoder().decode(bytes));
        return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : null;
    }

    function syncUrl(immediate) {
        clearTimeout(urlSyncTimer);
        const write = () => {
            try {
                const url = new URL(location.href);
                const compact = compactState();
                if (Object.keys(compact).length) {
                    url.searchParams.set(URL_STATE_PARAM, encodeFilterState(compact));
                } else {
                    url.searchParams.delete(URL_STATE_PARAM);
                }
                history.replaceState(null, '', url.toString());
            } catch (e) { /* file:// or unsupported replaceState */ }
        };
        if (immediate) write();
        else urlSyncTimer = setTimeout(write, 250);
    }

    function applyUrlState() {
        const raw = new URLSearchParams(location.search).get(URL_STATE_PARAM);
        if (!raw) return;
        let saved = null;
        try {
            saved = decodeFilterState(raw);
        } catch (e) {
            saved = null;
        }
        if (!saved) return;

        const str = (value) => (typeof value === 'string' ? value : '');
        const arr = (value) => (Array.isArray(value) ? value.filter((x) => typeof x === 'string') : []);

        state.q = str(saved.q);
        state.pn = str(saved.pn);
        refillSet(state.players, arr(saved.pl));
        refillSet(state.playerAnd, arr(saved.plA));
        refillSet(state.playerExclude, arr(saved.plE));
        refillSet(state.chars, arr(saved.ch));
        refillSet(state.versions, arr(saved.ver));
        refillSet(state.diffs, arr(saved.df));
        refillSet(state.levels, arr(saved.lv));
        refillSet(state.results, arr(saved.rs));
        refillSet(state.modInclude, arr(saved.mo));
        refillSet(state.modAnd, arr(saved.moA));
        refillSet(state.modExclude, arr(saved.moE));
        refillSet(state.jbInclude, arr(saved.jb));
        refillSet(state.jbAnd, arr(saved.jbA));
        refillSet(state.jbExclude, arr(saved.jbE));
        refillSet(state.packInclude, arr(saved.pk));
        refillSet(state.packAnd, arr(saved.pkA));
        refillSet(state.packExclude, arr(saved.pkE));
        refillSet(state.reqInclude, arr(saved.rq));
        refillSet(state.reqAnd, arr(saved.rqA));
        refillSet(state.reqExclude, arr(saved.rqE));
        state.gameMode = str(saved.gm);
        state.bonus = str(saved.bn);
        state.random = str(saved.rn);
        state.autoseed = str(saved.as);
        state.mapIrregular = saved.mi === 1 || saved.mi === true;
        state.doubleBoss = saved.db === 1 || saved.db === true;
        state.bossOver999 = saved.b9 === 1 || saved.b9 === true;
        state.vanillaOnly = saved.v1 === 1 || saved.v1 === true;
        state.modOnly = saved.m1 === 1 || saved.m1 === true;
        state.page = 1;

        $('md-q').value = state.q;
        $('md-pn').value = state.pn;
        $('md-gamemode').value = state.gameMode;
        $('md-flag-bonus').value = state.bonus;
        $('md-flag-random').value = state.random;
        $('md-flag-autoseed').value = state.autoseed;
        $('md-map-irregular').checked = state.mapIrregular;
        $('md-double-boss').checked = state.doubleBoss;
        $('md-boss-over999').checked = state.bossOver999;
        $('md-vanilla-all').checked = state.vanillaOnly;
        $('md-mod-all').checked = state.modOnly;
        syncAllCheckboxes();
    }

    function savePreset() {
        const name = ($('md-preset-name').value || '').trim();
        if (!name) return;
        presets[name] = serializeState();
        persistPresets();
        $('md-preset-name').value = '';
        $('md-preset-save').disabled = true;
        renderPresets();
    }

    function deletePreset(name) {
        if (!(name in presets)) return;
        delete presets[name];
        persistPresets();
        renderPresets();
    }

    function syncAllCheckboxes() {
        const groups = [
            ['md-char-list', state.chars], ['md-version-list', state.versions],
            ['md-diff-list', state.diffs], ['md-level-list', state.levels],
            ['md-result-list', state.results],
        ];
        for (const [listId, set] of groups) {
            const container = $(listId);
            if (!container) continue;
            for (const checkbox of container.querySelectorAll('input[type="checkbox"]')) {
                checkbox.checked = set.has(checkbox.value);
            }
        }
        refreshTristateUI();
    }

    // --------------------------------------------------- tri-state (OR/AND/NOT)
    function modeOf(id, entry) {
        if (entry.and.has(id)) return 'and';
        if (entry.exc.has(id)) return 'not';
        return 'or';
    }

    function paintRowMode(label, id, entry) {
        const mode = modeOf(id, entry);
        label.dataset.mode = mode;
        const button = label.querySelector('.md-mode-btn');
        if (!button) return;
        button.textContent = mode === 'and' ? '📌' : mode === 'not' ? '✖' : 'OR';
        button.title = mode === 'and'
            ? (lang === 'en' ? 'AND (all required) — click for NOT' : 'AND（すべて必要）— クリックで NOT')
            : mode === 'not'
                ? (lang === 'en' ? 'NOT (excluded) — click for OR' : 'NOT（除外）— クリックで OR')
                : (lang === 'en' ? 'OR (any) — click for AND' : 'OR（いずれか）— クリックで AND');
    }

    function refreshTristateUI() {
        for (const entry of tristateLists) {
            const container = $(entry.containerId);
            if (!container) continue;
            for (const label of container.querySelectorAll('.md-check')) {
                const checkbox = label.querySelector('input[type="checkbox"]');
                if (!checkbox) continue;
                const id = checkbox.value;
                checkbox.checked = entry.inc.has(id) || entry.and.has(id) || entry.exc.has(id);
                paintRowMode(label, id, entry);
            }
        }
    }

    // NOTE: checkbox change handlers capture the Set instances from init(),
    // so presets must MUTATE the existing sets instead of replacing them.
    function refillSet(set, values) {
        set.clear();
        for (const value of values || []) set.add(value);
    }

    function applyPreset(name) {
        const saved = presets[name];
        if (!saved) return;
        resetFilters();
        state.q = saved.q || '';
        state.pn = saved.pn || '';
        refillSet(state.players, saved.players);
        refillSet(state.playerAnd, saved.playerAnd);
        refillSet(state.playerExclude, saved.playerExclude);
        refillSet(state.chars, saved.chars);
        refillSet(state.versions, saved.versions);
        refillSet(state.diffs, saved.diffs);
        refillSet(state.levels, saved.levels);
        refillSet(state.results, saved.results);
        refillSet(state.modInclude, saved.modInclude);
        refillSet(state.modAnd, saved.modAnd);
        refillSet(state.modExclude, saved.modExclude);
        refillSet(state.jbInclude, saved.jbInclude);
        refillSet(state.jbAnd, saved.jbAnd);
        refillSet(state.jbExclude, saved.jbExclude);
        refillSet(state.packInclude, saved.packInclude);
        refillSet(state.packAnd, saved.packAnd);
        refillSet(state.packExclude, saved.packExclude);
        refillSet(state.reqInclude, saved.reqInclude);
        refillSet(state.reqAnd, saved.reqAnd);
        refillSet(state.reqExclude, saved.reqExclude);
        // backward compat: old presets stored ALL items in Include + a global mode.
        const migrateOldMode = (includeSet, andSet, mode) => {
            if (mode !== 'and') return;
            for (const id of [...includeSet]) { includeSet.delete(id); andSet.add(id); }
        };
        if (saved.modAnd === undefined) migrateOldMode(state.modInclude, state.modAnd, saved.modMode);
        if (saved.jbAnd === undefined) migrateOldMode(state.jbInclude, state.jbAnd, saved.jbMode);
        if (saved.packAnd === undefined) migrateOldMode(state.packInclude, state.packAnd, saved.packMode);
        if (saved.reqAnd === undefined) migrateOldMode(state.reqInclude, state.reqAnd, saved.reqMode);
        state.gameMode = saved.gameMode || '';
        state.bonus = typeof saved.bonus === 'string' ? saved.bonus : '';
        state.random = typeof saved.random === 'string' ? saved.random : '';
        state.autoseed = typeof saved.autoseed === 'string' ? saved.autoseed : '';
        state.mapIrregular = !!saved.mapIrregular;
        state.doubleBoss = !!saved.doubleBoss;
        state.bossOver999 = !!saved.bossOver999;
        state.vanillaOnly = !!saved.vanillaOnly;
        state.modOnly = !!saved.modOnly;
        state.page = 1;
        $('md-q').value = state.q;
        $('md-pn').value = state.pn;
        $('md-gamemode').value = state.gameMode;
        $('md-flag-bonus').value = state.bonus;
        $('md-flag-random').value = state.random;
        $('md-flag-autoseed').value = state.autoseed;
        $('md-map-irregular').checked = state.mapIrregular;
        $('md-double-boss').checked = state.doubleBoss;
        $('md-boss-over999').checked = state.bossOver999;
        $('md-vanilla-all').checked = state.vanillaOnly;
        $('md-mod-all').checked = state.modOnly;
        syncAllCheckboxes();
        applyFilters();
    }

    function renderPresets() {
        const list = $('md-preset-list');
        if (!list) return;
        const names = Object.keys(presets).sort((a, b) => a.localeCompare(b, 'ja'));
        if (!names.length) {
            list.innerHTML = `<div class="md-muted">${esc(t('preset_none'))}</div>`;
            return;
        }
        list.innerHTML = names.map((name) => `
            <div class="md-preset-item">
                <button type="button" class="md-preset-btn" data-preset="${esc(name)}" title="${esc(name)}">${esc(name)}</button>
                <button type="button" class="md-preset-del" data-preset-del="${esc(name)}" title="${esc(t('preset_del'))}">✕</button>
            </div>
        `).join('');
    }

    const state = {
        q: '',
        pn: '',
        players: new Set(),
        playerAnd: new Set(),
        playerExclude: new Set(),
        chars: new Set(),
        versions: new Set(),
        diffs: new Set(),
        levels: new Set(),
        results: new Set(),
        modInclude: new Set(),
        modAnd: new Set(),
        modExclude: new Set(),
        jbInclude: new Set(),
        jbAnd: new Set(),
        jbExclude: new Set(),
        packInclude: new Set(),
        packAnd: new Set(),
        packExclude: new Set(),
        reqInclude: new Set(),
        reqAnd: new Set(),
        reqExclude: new Set(),
        gameMode: '',
        bonus: '',
        random: '',
        autoseed: '',
        mapIrregular: false,
        doubleBoss: false,
        bossOver999: false,
        // quick toggles: "include all vanilla / MOD characters" — OR-ed with the
        // character checklist (not an exclusive "only" condition)
        vanillaOnly: false,
        modOnly: false,
        impactMod: '',
        sortKey: 'id',
        sortDir: -1,
        page: 1,
        pageSize: 100,
        rankScope: 'all',
        rankMode: 'runs',
        rankTop: 50,
        rankSearch: '',
        jbScope: 'all',
        jbSelected: '',
        trendMetric: 'runs',
        trendBucket: 'week',
        trendScope: 'all',
        trendCMetric: 'players',
        trendFrom: '',
        trendTo: '',
        trendMods: new Set(),
        trendCharMods: new Set(),
        trendCharCMetric: 'players',
    };

    let master = null;
    let runs = [];
    let filtered = [];
    let playerList = [];
    let modPlayerCount = new Map();  // modId -> number of players who ever used it
    // Vanilla playable characters (user-confirmed list). Everything else in the
    // character vocabulary is a mod-provided character.
    const VANILLA_CHARS = new Set([
        'ReimuA', 'ReimuB', 'MarisaA', 'MarisaB', 'SakuyaA', 'SakuyaB',
        'CirnoA', 'CirnoB', 'KoishiA', 'KoishiB',
    ]);
    let charPlayerCount = new Map(); // character id -> number of players who ever played it
    // Character -> inferred source MOD (pipeline: options.characters[].src_guid).
    // Used by the per-character-MOD cumulative trend chart: A/B variants of the
    // same character MOD are grouped under one source MOD GUID.
    let charSrcMap = new Map();      // character id -> source MOD GUID
    let charModItems = [];           // [{id: guid, name: srcName, n: total runs}] sorted by n desc
    // Effective character filter for the current applyFilters() pass: the
    // character checklist plus the quick toggles, all OR-ed together.
    // null = no character restriction.
    let activeCharFilter = null;
    let modMap = new Map();
    let jbMap = new Map();
    let reqNameMap = new Map();
    let charModSet = new Set();
    let debounceTimer = null;
    const tristateLists = [];  // {containerId, inc, and, exc} for OR/AND/NOT checklists

    // MODs whose name / GUID mentions a character name (highlighted in the ranking tab)
    const CHAR_MOD_RE = new RegExp(
        'reimu|marisa|sakuya|cirno|koishi|meiling|youmu|yuyuko|patchouli|suika|remilia|flandre|alice'
        + '|aya|yukari|sanae|mima|utsuho|komachi|momiji|shou|clownpiece|doremy|elly|kaguya|mokou|yuuka'
        + '|kanako|suwako|satori|okina|chimata|enoko|yoshika|seija|kagerou|rumia|niko|tianzi|mayumi'
        + '|tfol|probe|character|charactor|\\.char\\.|playable',
        'i',
    );

    function shortGuid(guid) {
        return guid || '';
    }

    function modName(id) {
        return modMap.get(id)?.name || id;
    }

    function modTitle(id) {
        const mod = modMap.get(id);
        if (!mod) return id;
        const aliases = (mod.aliases || []).length ? `\n${t('mt_aliases')}: ${mod.aliases.join(', ')}` : '';
        const players = modPlayerCount.get(id);
        const playerLine = typeof players === 'number' ? `\n${t('mt_players')}: ${fmt(players)}` : '';
        return `${mod.name}\nGUID: ${mod.guid || t('mt_none')}${aliases}\n${t('mt_used')}: ${fmt(mod.n)}${playerLine}`;
    }

    function jbDisplayName(jb) {
        return lang === 'en' ? (jb.name_en || jb.name) : jb.name;
    }

    function jbName(id) {
        const jb = jbMap.get(id);
        return jb ? jbDisplayName(jb) : id;
    }

    function jbTitle(id) {
        const jb = jbMap.get(id);
        if (!jb) return id;
        const desc = lang === 'en' ? (jb.desc_en || jb.desc) : jb.desc;
        return `${jbDisplayName(jb)}\nID: ${jb.id}\n${t('mt_used')}: ${fmt(jb.n)}${desc ? `\n${desc}` : ''}`;
    }

    function reqName(id) {
        const item = reqNameMap.get(id);
        if (!item) return id;
        return lang === 'en' ? (item.name_en || item.name || id) : (item.name || id);
    }

    function runUrl(run) {
        return `https://lbol-logs.github.io/${encodeURIComponent(run.v)}/${encodeURI(run.id)}`;
    }

    async function fetchJson(url) {
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`${url} ${t('fetch_fail')} (HTTP ${response.status})`);
        }
        return response.json();
    }

    async function init() {
        applyI18n();
        try {
            const [masterJson, runsJson] = await Promise.all([
                fetchJson(`${DATA_BASE}master.json`),
                fetchJson(`${DATA_BASE}runs.json`),
            ]);
            master = masterJson;
            runs = Array.isArray(runsJson.runs) ? runsJson.runs : [];
            modMap = new Map(master.mods.map((mod) => [mod.id, mod]));
            jbMap = new Map(master.jadeboxes.map((jb) => [jb.id, jb]));
            reqNameMap = new Map((master.options.requests || []).map((req) => [req.id, req]));

            // unique players with counts, sorted by usage (for the player checklist)
            const playerCounts = new Map();
            for (const run of runs) {
                const name = run.pn || '(unknown)';
                playerCounts.set(name, (playerCounts.get(name) || 0) + 1);
            }
            playerList = [...playerCounts.entries()]
                .map(([id, n]) => ({ id, n }))
                .sort((a, b) => b.n - a.n || a.id.localeCompare(b.id, 'ja'));

            // distinct players per mod (for the player-based usage breakdown)
            const modPlayers = new Map();
            for (const run of runs) {
                const p = run.pn || '';
                if (!p) continue;
                for (const id of run.m || []) {
                    let set = modPlayers.get(id);
                    if (!set) { set = new Set(); modPlayers.set(id, set); }
                    set.add(p);
                }
            }
            modPlayerCount = new Map([...modPlayers.entries()].map(([id, set]) => [id, set.size]));

            // distinct players per character (for the character usage table)
            const charPlayers = new Map();
            for (const run of runs) {
                const p = run.pn || '';
                if (!p) continue;
                const c = run.c || '';
                if (!c) continue;
                let set = charPlayers.get(c);
                if (!set) { set = new Set(); charPlayers.set(c, set); }
                set.add(p);
            }
            charPlayerCount = new Map([...charPlayers.entries()].map(([id, set]) => [id, set.size]));
            charModSet = new Set(master.mods
                .filter((mod) => CHAR_MOD_RE.test(`${mod.name} ${mod.guid} ${(mod.aliases || []).join(' ')}`))
                .map((mod) => mod.id));

            // group mod characters by their inferred source MOD (vanilla chars
            // and chars without a source are not selectable in the trend chart)
            charSrcMap = new Map();
            const charByGuid = new Map(); // guid -> {name, n}
            for (const c of (master.options.characters || [])) {
                if (VANILLA_CHARS.has(c.id) || !c.src_guid) continue;
                charSrcMap.set(c.id, c.src_guid);
                const entry = charByGuid.get(c.src_guid);
                if (entry) {
                    entry.n += c.n || 0;
                    if (!entry.name && c.src_name) entry.name = c.src_name;
                } else {
                    charByGuid.set(c.src_guid, { name: c.src_name || c.src_guid, n: c.n || 0 });
                }
            }
            charModItems = [...charByGuid.entries()]
                .map(([guid, e]) => ({ id: guid, name: e.name, n: e.n }))
                .sort((a, b) => b.n - a.n || a.id.localeCompare(b.id, 'ja'));

            setMeta();
            buildStaticControls();
            buildFilterLists();
            buildTrendModList();
            buildTrendCharList();
            bindEvents();
            renderPresets();
            applyUrlState();
            applyFilters();
            $('md-loading').classList.add('hidden');
        } catch (error) {
            showLoadError(error);
        }
    }

    function setMeta() {
        const meta = master.meta || {};
        const generated = meta.generated_at
            ? new Date(meta.generated_at).toLocaleString(lang === 'en' ? 'en-US' : 'ja-JP')
            : t('meta_unknown');
        const coverage = meta.coverage || {};
        $('md-meta').innerHTML = [
            `${t('meta_generated')}: ${esc(generated)}`,
            esc(t('meta_runs', {
                runs: fmt(meta.total_runs),
                mods: fmt(master.mods.length),
                jbs: fmt(master.jadeboxes.length),
            })),
            esc(t('meta_jb_cov', { n: fmt(coverage.jadeboxes) })),
        ].join('<br>');
    }

    function showLoadError(error) {
        const fileHint = location.protocol === 'file:' ? t('file_hint') : '';
        $('md-loading-error').textContent = `${error?.message || error}${fileHint}`;
        $('md-meta').textContent = t('load_fail');
        $('md-count').textContent = t('load_fail');
    }

    function buildStaticControls() {
        const gm = $('md-gamemode');
        const modes = (master.options.modes || []).map((mode) => {
            const label = mode.id === '(none)' ? t('none_recorded') : mode.id;
            return `<option value="${esc(mode.id)}">${esc(label)} (${fmt(mode.n)})</option>`;
        }).join('');
        gm.innerHTML = `<option value="">${esc(t('opt_unspecified'))}</option>${modes}`;
    }

    function buildFilterLists() {
        const o = master.options;
        const typeHint = (n) => (lang === 'en' ? `${n} types` : `${n}種`);
        const modHint = (n) => (lang === 'en' ? `${n} mods detected` : `${n}種を検出`);
        const playerHint = (n) => (lang === 'en' ? `${n} players` : `${n}名`);
        $('md-char-hint').textContent = typeHint(o.characters.length);
        $('md-version-hint').textContent = typeHint(o.versions.length);
        $('md-basic-hint').textContent = `${o.difficulties.length} / ${o.levels.length} / ${o.results.length}`;
        $('md-mod-hint').textContent = modHint(master.mods.length);
        $('md-jb-hint').textContent = typeHint(master.jadeboxes.length);
        $('md-player-hint').textContent = playerHint(playerList.length);

        buildCheckList('md-char-list', o.characters, state.chars, (item) => item.id, {
            searchId: 'md-char-search',
            onChange: applyFilters,
        });

        buildCheckList('md-player-list', playerList, state.players, (item) => item.id, {
            searchId: 'md-player-search',
            tristate: { and: state.playerAnd, exc: state.playerExclude },
            onChange: applyFilters,
        });
        buildCheckList('md-version-list', o.versions, state.versions, (item) => item.id, {
            onChange: applyFilters,
        });
        buildCheckList('md-diff-list', o.difficulties, state.diffs, (item) => item.id, {
            onChange: applyFilters,
        });
        buildCheckList('md-level-list', o.levels, state.levels, (item) => item.id, {
            onChange: applyFilters,
        });
        buildCheckList('md-result-list', o.results, state.results, (item) => item.id, {
            onChange: applyFilters,
        });

        buildCheckList('md-mod-list', master.mods, state.modInclude, (item) => item.name, {
            searchId: 'md-mod-search',
            tristate: { and: state.modAnd, exc: state.modExclude },
            extra: (item) => shortGuid(item.guid),
            meta: (item) => [item.name, item.guid, ...(item.aliases || [])].join(' '),
            onChange: applyFilters,
        });

        buildCheckList('md-jb-list', master.jadeboxes, state.jbInclude, (item) => jbDisplayName(item), {
            searchId: 'md-jb-search',
            tristate: { and: state.jbAnd, exc: state.jbExclude },
            extra: (item) => item.id,
            meta: (item) => [item.name, item.name_en || '', item.id].join(' '),
            onChange: applyFilters,
        });

        buildCheckList('md-pack-list', o.packs, state.packInclude, (item) => item.id, {
            searchId: 'md-pack-search',
            tristate: { and: state.packAnd, exc: state.packExclude },
            onChange: applyFilters,
        });

        buildCheckList('md-req-list', o.requests, state.reqInclude, (item) => reqName(item.id), {
            searchId: 'md-req-search',
            tristate: { and: state.reqAnd, exc: state.reqExclude },
            extra: (item) => item.id,
            meta: (item) => [item.name || '', item.name_en || '', item.id].join(' '),
            onChange: applyFilters,
        });
    }

    function buildCheckList(containerId, items, selectedSet, labelFn, options = {}) {
        const container = $(containerId);
        if (!container) return;
        const fragment = document.createDocumentFragment();
        const tri = options.tristate || null;
        const incSet = selectedSet;
        const andSet = tri ? tri.and : null;
        const excSet = tri ? tri.exc : null;
        if (tri) tristateLists.push({ containerId, inc: incSet, and: andSet, exc: excSet });

        for (const item of items) {
            const id = String(item.id);
            const label = document.createElement('label');
            label.className = 'md-check';
            label.dataset.search = lower(options.meta ? options.meta(item) : `${id} ${labelFn(item)}`);
            label.title = options.meta ? options.meta(item) : `${labelFn(item)} (${id})`;

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = id;
            checkbox.checked = incSet.has(id) || (andSet && andSet.has(id)) || (excSet && excSet.has(id));
            checkbox.addEventListener('change', () => {
                if (checkbox.checked) {
                    incSet.add(id);
                    if (andSet) andSet.delete(id);
                    if (excSet) excSet.delete(id);
                } else {
                    incSet.delete(id);
                    if (andSet) andSet.delete(id);
                    if (excSet) excSet.delete(id);
                }
                if (tri) paintRowMode(label, id, { inc: incSet, and: andSet, exc: excSet });
                options.onChange?.();
            });

            const name = document.createElement('span');
            name.className = 'md-check-label';
            name.textContent = labelFn(item);

            const count = document.createElement('span');
            count.className = 'md-check-count';
            const total = master ? (master.meta?.total_runs || runs.length) : 0;
            count.textContent = total
                ? `${fmt(item.n)} (${fmtPct(item.n, total)})`
                : fmt(item.n);

            label.append(checkbox, name, count);

            if (options.extra) {
                const extra = document.createElement('span');
                extra.className = 'md-check-guid';
                extra.textContent = options.extra(item);
                label.append(extra);
            }

            if (tri) {
                const modeBtn = document.createElement('button');
                modeBtn.type = 'button';
                modeBtn.className = 'md-mode-btn';
                modeBtn.addEventListener('click', (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    const entry = { inc: incSet, and: andSet, exc: excSet };
                    const current = modeOf(id, entry);
                    const next = current === 'or' ? 'and' : current === 'and' ? 'not' : 'or';
                    incSet.delete(id);
                    andSet.delete(id);
                    excSet.delete(id);
                    if (next === 'and') andSet.add(id);
                    else if (next === 'not') excSet.add(id);
                    else incSet.add(id);
                    checkbox.checked = true;
                    paintRowMode(label, id, entry);
                    options.onChange?.();
                });
                label.append(modeBtn);
                paintRowMode(label, id, { inc: incSet, and: andSet, exc: excSet });
            }

            fragment.append(label);
        }

        container.replaceChildren(fragment);

        if (options.searchId) {
            const search = $(options.searchId);
            if (search) {
                search.addEventListener('input', () => filterCheckList(container, search.value));
            }
        }
    }

    function filterCheckList(container, query) {
        const needle = lower(query).trim();
        for (const label of container.querySelectorAll('.md-check')) {
            label.style.display = !needle || label.dataset.search.includes(needle) ? '' : 'none';
        }
    }

    function bindEvents() {
        document.querySelectorAll('.md-lang-btn').forEach((button) => {
            button.addEventListener('click', () => setLang(button.dataset.lang));
        });

        document.querySelectorAll('.md-tab').forEach((button) => {
            button.addEventListener('click', () => switchTab(button.dataset.tab));
        });

        $('md-reset').addEventListener('click', resetFilters);

        $('md-preset-save').addEventListener('click', savePreset);
        $('md-preset-name').addEventListener('input', (event) => {
            $('md-preset-save').disabled = !(event.target.value || '').trim();
        });
        $('md-preset-name').addEventListener('keydown', (event) => {
            if (event.key === 'Enter' && ($('md-preset-name').value || '').trim()) savePreset();
        });
        $('md-preset-list').addEventListener('click', (event) => {
            const applyBtn = event.target.closest('[data-preset]');
            if (applyBtn) {
                applyPreset(applyBtn.dataset.preset);
                return;
            }
            const delBtn = event.target.closest('[data-preset-del]');
            if (delBtn) deletePreset(delBtn.dataset.presetDel);
        });

        $('md-url-copy').addEventListener('click', async () => {
            syncUrl(true);
            const button = $('md-url-copy');
            let ok = false;
            try {
                await navigator.clipboard.writeText(location.href);
                ok = true;
            } catch (e) {
                const area = document.createElement('textarea');
                area.value = location.href;
                area.style.position = 'fixed';
                area.style.opacity = '0';
                document.body.appendChild(area);
                area.select();
                try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
                area.remove();
            }
            button.textContent = ok ? t('url_copied') : t('url_copy_fail');
            setTimeout(() => { button.textContent = t('url_copy'); }, 1600);
        });

        $('md-q').addEventListener('input', (event) => {
            state.q = lower(event.target.value).trim();
            state.page = 1;
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(applyFilters, 120);
        });

        $('md-pn').addEventListener('input', (event) => {
            state.pn = lower(event.target.value).trim();
            state.page = 1;
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(applyFilters, 120);
        });

        $('md-page-size').addEventListener('change', (event) => {
            state.pageSize = Number(event.target.value) || 100;
            state.page = 1;
            applyFilters();
        });

        $('md-gamemode').addEventListener('change', (event) => {
            state.gameMode = event.target.value;
            state.page = 1;
            applyFilters();
        });
        $('md-flag-bonus').addEventListener('change', (event) => {
            state.bonus = event.target.value;
            state.page = 1;
            applyFilters();
        });
        $('md-flag-random').addEventListener('change', (event) => {
            state.random = event.target.value;
            state.page = 1;
            applyFilters();
        });
        $('md-flag-autoseed').addEventListener('change', (event) => {
            state.autoseed = event.target.value;
            state.page = 1;
            applyFilters();
        });
        $('md-map-irregular').addEventListener('change', (event) => {
            state.mapIrregular = event.target.checked;
            state.page = 1;
            applyFilters();
        });
        $('md-double-boss').addEventListener('change', (event) => {
            state.doubleBoss = event.target.checked;
            state.page = 1;
            applyFilters();
        });
        $('md-boss-over999').addEventListener('change', (event) => {
            state.bossOver999 = event.target.checked;
            state.page = 1;
            applyFilters();
        });
        // trend (test) tab controls
        document.querySelectorAll('input[name="md-trend-metric"]').forEach((radio) => {
            radio.addEventListener('change', (event) => {
                state.trendMetric = event.target.value;
                renderTrend();
            });
        });
        document.querySelectorAll('input[name="md-trend-scope"]').forEach((radio) => {
            radio.addEventListener('change', (event) => {
                state.trendScope = event.target.value;
                renderTrend();
            });
        });
        document.querySelectorAll('input[name="md-trend-cmetric"]').forEach((radio) => {
            radio.addEventListener('change', (event) => {
                state.trendCMetric = event.target.value;
                renderTrend();
            });
        });
        $('md-trend-bucket').addEventListener('change', (event) => {
            state.trendBucket = event.target.value;
            renderTrend();
        });
        $('md-trend-from').addEventListener('change', (event) => {
            state.trendFrom = event.target.value || '';
            renderTrend();
        });
        $('md-trend-to').addEventListener('change', (event) => {
            state.trendTo = event.target.value || '';
            renderTrend();
        });
        $('md-trend-mod-search').addEventListener('input', (event) => {
            filterCheckList($('md-trend-mod-list'), event.target.value);
        });
        document.querySelectorAll('input[name="md-trend-char-cmetric"]').forEach((radio) => {
            radio.addEventListener('change', (event) => {
                state.trendCharCMetric = event.target.value;
                renderTrend();
            });
        });
        $('md-trend-char-search').addEventListener('input', (event) => {
            filterCheckList($('md-trend-char-list'), event.target.value);
        });

        // "include all vanilla / MOD characters" quick toggles (OR with checklist)
        $('md-vanilla-all').addEventListener('change', (event) => {
            state.vanillaOnly = event.target.checked;
            state.page = 1;
            applyFilters();
        });
        $('md-mod-all').addEventListener('change', (event) => {
            state.modOnly = event.target.checked;
            state.page = 1;
            applyFilters();
        });
        // per-section clear buttons
        const clearSection = {
            qpn() {
                state.q = ''; state.pn = '';
                $('md-q').value = ''; $('md-pn').value = '';
            },
            char() {
                state.chars.clear();
                state.vanillaOnly = false; state.modOnly = false;
                $('md-vanilla-all').checked = false; $('md-mod-all').checked = false;
            },
            player() {
                state.players.clear(); state.playerAnd.clear(); state.playerExclude.clear();
            },
            version() { state.versions.clear(); },
            basic() { state.diffs.clear(); state.levels.clear(); state.results.clear(); },
            mod() { state.modInclude.clear(); state.modAnd.clear(); state.modExclude.clear(); },
            jb() { state.jbInclude.clear(); state.jbAnd.clear(); state.jbExclude.clear(); },
            opts() {
                for (const key of ['packInclude', 'packAnd', 'packExclude', 'reqInclude', 'reqAnd', 'reqExclude']) state[key].clear();
                state.gameMode = ''; state.bonus = ''; state.random = ''; state.autoseed = '';
                $('md-gamemode').value = ''; $('md-flag-bonus').value = '';
                $('md-flag-random').value = ''; $('md-flag-autoseed').value = '';
            },
            impact() {
                state.mapIrregular = false; state.doubleBoss = false; state.bossOver999 = false;
                $('md-map-irregular').checked = false;
                $('md-double-boss').checked = false;
                $('md-boss-over999').checked = false;
            },
        };
        document.querySelectorAll('.md-clear-btn').forEach((button) => {
            button.addEventListener('click', (event) => {
                // keep the surrounding <summary> from toggling
                event.preventDefault();
                event.stopPropagation();
                const fn = clearSection[button.dataset.clear];
                if (!fn || button.disabled) return;
                fn();
                syncAllCheckboxes();
                refreshTristateUI();
                state.page = 1;
                applyFilters();
            });
        });
        $('md-impact-select').addEventListener('change', (event) => {
            state.impactMod = event.target.value;
            renderImpact();
        });

        document.querySelectorAll('#md-table th[data-sort]').forEach((th) => {
            th.addEventListener('click', () => {
                const key = th.dataset.sort;
                if (state.sortKey === key) {
                    state.sortDir *= -1;
                } else {
                    state.sortKey = key;
                    state.sortDir = key === 'id' || key === 'v' || key === 'c' ? -1 : -1;
                }
                state.page = 1;
                renderTable();
                renderPager();
            });
        });

        $('md-pager').addEventListener('click', (event) => {
            const button = event.target.closest('[data-page]');
            if (!button) return;
            const value = button.dataset.page;
            const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
            if (value === 'prev') state.page = Math.max(1, state.page - 1);
            else if (value === 'next') state.page = Math.min(totalPages, state.page + 1);
            else state.page = Number(value) || 1;
            renderTable();
            renderPager();
        });

        $('md-tbody').addEventListener('click', (event) => {
            const modChip = event.target.closest('.md-chip[data-mod]');
            if (modChip) {
                addModFilter(modChip.dataset.mod);
                return;
            }
            const jbChip = event.target.closest('.md-chip[data-jb]');
            if (jbChip) addJadeBoxFilter(jbChip.dataset.jb);
        });

        document.querySelectorAll('input[name="md-rank-mode"]').forEach((radio) => {
            radio.addEventListener('change', (event) => {
                state.rankMode = event.target.value;
                renderRanking();
            });
        });
        document.querySelectorAll('input[name="md-rank-scope"]').forEach((radio) => {
            radio.addEventListener('change', (event) => {
                state.rankScope = event.target.value;
                renderRanking();
            });
        });
        $('md-rank-search').addEventListener('input', (event) => {
            state.rankSearch = lower(event.target.value).trim();
            renderRanking();
        });
        $('md-rank-top').addEventListener('change', (event) => {
            state.rankTop = event.target.value === 'all' ? 'all' : Number(event.target.value);
            renderRanking();
        });
        $('md-rank-list').addEventListener('click', (event) => {
            const row = event.target.closest('.md-rank-row[data-mod]');
            if (row) addModFilter(row.dataset.mod);
        });

        $('md-char-rank-list').addEventListener('click', (event) => {
            const row = event.target.closest('.md-rank-row[data-char]');
            if (!row) return;
            if (!state.chars.has(row.dataset.char)) state.chars.add(row.dataset.char);
            syncAllCheckboxes();
            state.page = 1;
            switchTab('search');
            applyFilters();
        });

        document.querySelectorAll('input[name="md-jb-scope"]').forEach((radio) => {
            radio.addEventListener('change', (event) => {
                state.jbScope = event.target.value;
                renderJadeBox();
            });
        });
        $('md-jb-select').addEventListener('change', (event) => {
            state.jbSelected = event.target.value;
            renderJadeBox();
        });
        $('md-jb-filter-btn').addEventListener('click', () => {
            if (state.jbSelected) addJadeBoxFilter(state.jbSelected);
        });
        $('md-jb-rank').addEventListener('click', (event) => {
            const row = event.target.closest('.md-rank-row[data-jb]');
            if (!row) return;
            state.jbSelected = row.dataset.jb;
            renderJadeBox();
        });
    }

    function switchTab(name) {
        document.querySelectorAll('.md-tab').forEach((button) => {
            button.classList.toggle('active', button.dataset.tab === name);
        });
        document.querySelectorAll('.md-panel').forEach((panel) => {
            panel.classList.toggle('active', panel.id === `md-tab-${name}`);
        });
        if (name === 'ranking') { renderRanking(); renderCharRanking(); renderImpact(); }
        if (name === 'jadebox') renderJadeBox();
        if (name === 'trend') renderTrend();
    }

    function resetFilters() {
        for (const key of [
            'players', 'playerAnd', 'playerExclude',
            'chars', 'versions', 'diffs', 'levels', 'results',
            'modInclude', 'modAnd', 'modExclude', 'jbInclude', 'jbAnd', 'jbExclude',
            'packInclude', 'packAnd', 'packExclude', 'reqInclude', 'reqAnd', 'reqExclude',
        ]) {
            state[key].clear();
        }
        state.q = '';
        state.pn = '';
        state.gameMode = '';
        state.bonus = '';
        state.random = '';
        state.autoseed = '';
        state.mapIrregular = false;
        state.doubleBoss = false;
        state.bossOver999 = false;
        state.vanillaOnly = false;
        state.modOnly = false;
        state.page = 1;

        $('md-q').value = '';
        $('md-pn').value = '';
        $('md-gamemode').value = '';
        $('md-flag-bonus').value = '';
        $('md-flag-random').value = '';
        $('md-flag-autoseed').value = '';
        $('md-map-irregular').checked = false;
        $('md-double-boss').checked = false;
        $('md-boss-over999').checked = false;
        $('md-vanilla-all').checked = false;
        $('md-mod-all').checked = false;
        document.querySelectorAll('.md-search').forEach((input) => { input.value = ''; });
        document.querySelectorAll('.md-check input[type="checkbox"]').forEach((checkbox) => { checkbox.checked = false; });
        document.querySelectorAll('.md-check').forEach((label) => { label.style.display = ''; });
        refreshTristateUI();

        applyFilters();
    }

    function buildCharFilter() {
        if (!state.chars.size && !state.vanillaOnly && !state.modOnly) return null;
        const set = new Set(state.chars);
        if (state.vanillaOnly) for (const id of VANILLA_CHARS) set.add(id);
        if (state.modOnly) {
            for (const c of (master ? master.options.characters : [])) {
                if (!VANILLA_CHARS.has(c.id)) set.add(c.id);
            }
        }
        return set;
    }

    function applyFilters() {
        activeCharFilter = buildCharFilter();
        filtered = runs.filter(matches);
        const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
        state.page = Math.min(Math.max(1, state.page), totalPages);
        renderCount();
        renderCondition();
        renderTable();
        renderPager();
        renderRanking();
        renderCharRanking();
        renderJadeBox();
        renderImpact();
        if (document.getElementById('md-tab-trend').classList.contains('active')) renderTrend();
        syncUrl(false);
    }

    function groupMatch(inc, and, exc, values) {
        if (exc.size) {
            for (const value of exc) {
                if (values.includes(value)) return false;
            }
        }
        if (and.size) {
            for (const value of and) {
                if (!values.includes(value)) return false;
            }
        }
        if (inc.size) {
            let hit = false;
            for (const value of inc) {
                if (values.includes(value)) { hit = true; break; }
            }
            if (!hit) return false;
        }
        return true;
    }

    function anySelected(selected, values) {
        if (!selected.size) return true;
        for (const value of selected) {
            if (values.includes(value)) return true;
        }
        return false;
    }

    function matches(run) {
        if (state.q && !lower(run.id).includes(state.q)) return false;
        if (state.pn && !lower(run.pn || '').includes(state.pn)) return false;
        if (!groupMatch(state.players, state.playerAnd, state.playerExclude, [run.pn || ''])) return false;
        if (state.mapIrregular && !run.mi) return false;
        if (state.doubleBoss && !run.db) return false;
        if (state.bossOver999 && !((run.b4 || 0) > 999)) return false;
        if (activeCharFilter && !activeCharFilter.has(run.c)) return false;
        if (!anySelected(state.versions, [run.v])) return false;
        if (!anySelected(state.diffs, [run.d])) return false;
        if (!anySelected(state.levels, [run.lv])) return false;
        if (!anySelected(state.results, [run.r])) return false;

        if (!groupMatch(state.modInclude, state.modAnd, state.modExclude, run.m || [])) return false;
        if (!groupMatch(state.jbInclude, state.jbAnd, state.jbExclude, run.j || [])) return false;
        if (!groupMatch(state.packInclude, state.packAnd, state.packExclude, run.p || [])) return false;
        if (!groupMatch(state.reqInclude, state.reqAnd, state.reqExclude, run.q || [])) return false;

        if (state.gameMode) {
            const gameMode = run.g || '(none)';
            if (gameMode !== state.gameMode) return false;
        }
        if (state.bonus !== '' && String(run.b) !== state.bonus) return false;
        if (state.random !== '' && String(run.x) !== state.random) return false;
        if (state.autoseed !== '' && String(run.a) !== state.autoseed) return false;

        return true;
    }

    function renderCount() {
        const suffix = filtered.length === runs.length
            ? ''
            : ` <span class="md-muted">${esc(t('filtered_tag'))}</span>`;
        $('md-count').innerHTML = `${fmt(filtered.length)} / ${fmt(runs.length)} ${esc(t('unit_runs'))} <span class="md-pct">(${fmtPct(filtered.length, runs.length)})</span>${suffix}`;
    }

    function groupParts(label, inc, and, exc, nameFn) {
        const parts = [];
        if (inc.size) parts.push(`${label}: ${[...inc].map(nameFn).join(' OR ')}`);
        if (and.size) parts.push(`${label} AND: ${[...and].map((v) => `📌 ${nameFn(v)}`).join(' AND ')}`);
        if (exc.size) parts.push(`NOT ${label}: ${[...exc].map(nameFn).join(' OR ')}`);
        return parts;
    }

    function setSectionCond(id, parts) {
        const el = $(id);
        if (!el) return;
        el.textContent = parts.length ? parts.join(' AND ') : '';
        el.title = el.textContent;
    }

    function renderCondition() {
        // checklist + quick toggles are one OR-ed character condition
        const charSel = [];
        if (state.chars.size) charSel.push([...state.chars].join(' OR '));
        if (state.vanillaOnly) charSel.push(t('cond_vanilla_all'));
        if (state.modOnly) charSel.push(t('cond_mod_all'));
        const charParts = charSel.length ? [`${t('cond_char')}: ${charSel.join(' + ')}`] : [];
        const versionParts = state.versions.size ? [`${t('cond_ver')}: ${[...state.versions].join(' OR ')}`] : [];
        const basicParts = [];
        if (state.diffs.size) basicParts.push(`${t('cond_diff')}: ${[...state.diffs].join(' OR ')}`);
        if (state.levels.size) basicParts.push(`${t('cond_level')}: ${[...state.levels].join(' OR ')}`);
        if (state.results.size) basicParts.push(`${t('cond_result')}: ${[...state.results].join(' OR ')}`);
        const playerParts = groupParts(t('cond_player'), state.players, state.playerAnd, state.playerExclude, (v) => v);
        const modParts = groupParts(t('cond_mod'), state.modInclude, state.modAnd, state.modExclude, modName);
        const jbParts = groupParts(t('cond_jb'), state.jbInclude, state.jbAnd, state.jbExclude, jbName);
        const packParts = groupParts(t('cond_pack'), state.packInclude, state.packAnd, state.packExclude, (v) => v);
        const reqParts = groupParts(t('cond_req'), state.reqInclude, state.reqAnd, state.reqExclude, reqName);
        const optParts = [];
        if (state.gameMode) optParts.push(`${t('cond_gm')}: ${state.gameMode}`);
        if (state.bonus !== '') optParts.push(`${t('cond_bonus')}: ${state.bonus}`);
        if (state.random !== '') optParts.push(`${t('cond_random')}: ${state.random}`);
        if (state.autoseed !== '') optParts.push(`${t('cond_autoseed')}: ${state.autoseed}`);
        const impactParts = [];
        if (state.mapIrregular) impactParts.push(t('cond_map_irregular'));
        if (state.doubleBoss) impactParts.push(t('cond_double_boss'));
        if (state.bossOver999) impactParts.push(t('cond_boss_over'));

        const parts = [];
        if (state.q) parts.push(`${t('cond_q')}: "${state.q}"`);
        if (state.pn) parts.push(`${t('cond_pn')}: "${state.pn}"`);
        parts.push(...playerParts, ...charParts, ...versionParts, ...basicParts,
                   ...modParts, ...jbParts, ...packParts, ...reqParts, ...optParts, ...impactParts);

        $('md-condition').textContent = parts.length ? parts.join(' AND ') : t('cond_none');

        setSectionCond('md-cond-char', charParts);
        setSectionCond('md-cond-version', versionParts);
        setSectionCond('md-cond-player', playerParts);
        setSectionCond('md-cond-basic', basicParts);
        setSectionCond('md-cond-mod', modParts);
        setSectionCond('md-cond-jb', jbParts);
        setSectionCond('md-cond-pack', packParts);
        setSectionCond('md-cond-req', reqParts);
        setSectionCond('md-cond-opts', [...packParts, ...reqParts, ...optParts]);
        setSectionCond('md-cond-impact', impactParts);

        // per-section clear buttons: enabled only when that section has filters
        const clearActive = {
            qpn: !!(state.q || state.pn),
            char: state.chars.size > 0 || state.vanillaOnly || state.modOnly,
            player: state.players.size > 0 || state.playerAnd.size > 0 || state.playerExclude.size > 0 || !!state.pn,
            version: state.versions.size > 0,
            basic: state.diffs.size > 0 || state.levels.size > 0 || state.results.size > 0,
            mod: state.modInclude.size > 0 || state.modAnd.size > 0 || state.modExclude.size > 0,
            jb: state.jbInclude.size > 0 || state.jbAnd.size > 0 || state.jbExclude.size > 0,
            opts: packParts.length > 0 || reqParts.length > 0 || optParts.length > 0,
            impact: impactParts.length > 0,
        };
        for (const button of document.querySelectorAll('.md-clear-btn')) {
            button.disabled = !clearActive[button.dataset.clear];
        }
    }

    function sortFiltered() {
        const key = state.sortKey;
        const dir = state.sortDir;
        const sorted = filtered.slice();
        sorted.sort((a, b) => {
            let av;
            let bv;
            if (key === 'mods') {
                av = (a.m || []).length;
                bv = (b.m || []).length;
            } else if (key === 'jb') {
                av = (a.j || []).length;
                bv = (b.j || []).length;
            } else {
                av = a[key] || '';
                bv = b[key] || '';
            }
            if (typeof av === 'number' && typeof bv === 'number') {
                return (av - bv) * dir;
            }
            return String(av).localeCompare(String(bv), 'ja') * dir;
        });
        return sorted;
    }

    function renderTable() {
        const sorted = sortFiltered();
        const start = (state.page - 1) * state.pageSize;
        const rows = sorted.slice(start, start + state.pageSize);
        const tbody = $('md-tbody');

        if (!rows.length) {
            tbody.innerHTML = `<tr><td colspan="8" class="md-empty">${esc(t('empty_runs'))}</td></tr>`;
            renderSortMarks();
            return;
        }

        tbody.innerHTML = rows.map(runRowHtml).join('');
        renderSortMarks();
    }

    function renderSortMarks() {
        document.querySelectorAll('#md-table th[data-sort]').forEach((th) => {
            const active = th.dataset.sort === state.sortKey;
            const mark = active ? (state.sortDir === 1 ? ' ▲' : ' ▼') : '';
            th.innerHTML = `${esc(th.textContent.replace(/[ ▲▼]+$/, ''))}<span class="md-sort-mark">${mark}</span>`;
        });
    }

    function runRowHtml(run) {
        const modIds = run.m || [];
        const jbIds = run.j || [];
        const packs = run.p || [];
        const requests = run.q || [];

        const modChips = chipList(
            modIds,
            'mod',
            (id) => modName(id),
            (id) => modTitle(id),
            8,
        );
        const jbChips = chipList(
            jbIds,
            'jb',
            (id) => jbName(id),
            (id) => jbTitle(id),
            jbIds.length,
        );
        const packChips = chipList(
            packs,
            'pack',
            (id) => id,
            (id) => `Pack: ${id}`,
            3,
        );
        const reqSummary = requests.length
            ? `<span class="md-muted" title="${esc(requests.map(reqName).join(', '))}">${esc(t('req_short'))}: ${requests.length}</span>`
            : `<span class="md-muted">${esc(t('req_short'))}: 0</span>`;
        const modeText = run.g ? ` <span class="md-muted">${esc(run.g)}</span>` : '';
        const impactFlags = `${run.mi ? `<span class="md-chip impact" title="${esc(t('chip_map_irregular'))}">✔STSMAP</span>` : ''}${run.db ? `<span class="md-chip impact" title="${esc(t('chip_double_boss'))}">✔2BOSS</span>` : ''}${((run.b4 || 0) > 999) ? `<span class="md-chip impact" title="${esc(t('chip_boss_over'))}">✔LBOLMP</span>` : ''}`;
        const resultClass = lower(run.r).replace(/[^a-z0-9_-]/g, '');

        return `
            <tr>
                <td class="md-col-id"><a href="${esc(runUrl(run))}" target="_blank" rel="noopener">${esc(run.id)}</a></td>
                <td>${esc(run.v)}</td>
                <td>${esc(run.lv)} / ${esc(run.d)}</td>
                <td class="md-result-cell">
                    <span class="md-result md-result-${resultClass}">${esc(run.r)}</span>
                    ${impactFlags ? `<div class="md-impact-flags">${impactFlags}</div>` : ''}
                </td>
                <td>${esc(run.c)}</td>
                <td class="md-col-player">${esc(run.pn || '-')}</td>
                <td class="md-col-mods">${modChips}</td>
                <td class="md-col-opts">${jbChips}${packChips}${reqSummary}${modeText}</td>
            </tr>
        `;
    }

    function chipList(ids, kind, labelFn, titleFn, limit) {
        if (!ids.length) return '<span class="md-muted">-</span>';
        const shown = ids.slice(0, limit);
        const rest = ids.length - shown.length;
        const dataAttr = kind === 'mod' ? 'data-mod' : kind === 'jb' ? 'data-jb' : '';
        const html = shown.map((id) => {
            const data = dataAttr ? ` ${dataAttr}="${esc(id)}"` : '';
            return `<span class="md-chip ${kind === 'mod' ? '' : kind}"${data} title="${esc(titleFn(id))}">${esc(labelFn(id))}</span>`;
        }).join('');
        if (rest > 0) {
            const title = ids.map(titleFn).join('\n');
            return `${html}<span class="md-chip more" title="${esc(title)}">+${rest}</span>`;
        }
        return html;
    }

    function renderPager() {
        const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
        state.page = Math.min(Math.max(1, state.page), totalPages);
        const pager = $('md-pager');
        if (!filtered.length) {
            pager.innerHTML = '';
            return;
        }

        const pageButton = (page) => (
            `<button type="button" class="md-page-btn ${page === state.page ? 'active' : ''}" data-page="${page}">${page}</button>`
        );
        const start = Math.max(1, state.page - 2);
        const end = Math.min(totalPages, state.page + 2);
        let html = `<button type="button" class="md-page-btn" data-page="prev" ${state.page <= 1 ? 'disabled' : ''}>‹ ${esc(t('pager_prev'))}</button>`;
        if (start > 1) {
            html += pageButton(1);
            if (start > 2) html += '<span class="md-muted">…</span>';
        }
        for (let page = start; page <= end; page += 1) html += pageButton(page);
        if (end < totalPages) {
            if (end < totalPages - 1) html += '<span class="md-muted">…</span>';
            html += pageButton(totalPages);
        }
        html += `<button type="button" class="md-page-btn" data-page="next" ${state.page >= totalPages ? 'disabled' : ''}>${esc(t('pager_next'))} ›</button>`;
        html += `<span class="md-muted">${lang === 'en' ? `${t('pager_page')} ${state.page} / ${totalPages}` : `${state.page} / ${totalPages} ${t('pager_page')}`}</span>`;
        pager.innerHTML = html;
    }

    function addModFilter(id) {
        if (!id) return;
        state.modInclude.add(id);
        state.modAnd.delete(id);
        state.modExclude.delete(id);
        refreshTristateUI();
        state.page = 1;
        switchTab('search');
        applyFilters();
    }

    function addJadeBoxFilter(id) {
        if (!id) return;
        state.jbInclude.add(id);
        state.jbAnd.delete(id);
        state.jbExclude.delete(id);
        refreshTristateUI();
        state.page = 1;
        switchTab('search');
        applyFilters();
    }

    function renderRanking() {
        if (!master) return;
        const playersMode = state.rankMode === 'players';
        const scopeWrap = $('md-rank-scope-wrap');
        if (scopeWrap) scopeWrap.style.display = playersMode ? 'none' : '';

        let rows;
        let denominator;
        if (playersMode) {
            denominator = playerList.length;
            rows = master.mods.map((mod) => ({ ...mod, count: modPlayerCount.get(mod.id) || 0 }));
        } else {
            const scope = state.rankScope === 'filtered' ? filtered : runs;
            denominator = scope.length;
            const counts = new Map();
            for (const run of scope) {
                for (const id of run.m || []) {
                    counts.set(id, (counts.get(id) || 0) + 1);
                }
            }
            rows = master.mods.map((mod) => ({ ...mod, count: counts.get(mod.id) || 0 }));
        }

        if (state.rankSearch) {
            rows = rows.filter((mod) => {
                const haystack = lower([mod.name, mod.guid, ...(mod.aliases || [])].join(' '));
                return haystack.includes(state.rankSearch);
            });
        }
        rows.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'));

        const visible = state.rankTop === 'all' ? rows : rows.slice(0, Number(state.rankTop));
        const max = Math.max(1, ...visible.map((mod) => mod.count));
        $('md-rank-denom').textContent = playersMode
            ? t('rank_denom_players', { den: fmt(denominator), vis: fmt(visible.length) })
            : t('rank_denom', { den: fmt(denominator), vis: fmt(visible.length) });

        if (!visible.length) {
            $('md-rank-list').innerHTML = `<div class="md-empty">${esc(t('empty_mods'))}</div>`;
            return;
        }

        $('md-rank-list').innerHTML = visible.map((mod, index) => `
            <div class="md-rank-row${charModSet.has(mod.id) ? ' char-mod' : ''}" data-mod="${esc(mod.id)}" title="${esc(modTitle(mod.id))}">
                <div class="md-rank-name">
                    <span class="md-rank-no">#${index + 1}</span>${esc(mod.name)}
                    <span class="md-rank-guid">${esc(shortGuid(mod.guid))}</span>
                </div>
                <div class="md-rank-bar"><span style="width:${(mod.count / max) * 100}%"></span></div>
                <div class="md-rank-value">${fmt(mod.count)} <span class="md-pct">(${fmtPct(mod.count, denominator)})</span></div>
            </div>
        `).join('');
    }

    // Character usage table (separate from the MOD ranking): every character in
    // the vocabulary, ranked by run count, color-coded vanilla vs mod.
    function renderCharRanking() {
        if (!master) return;
        const options = master.options.characters || [];
        const total = runs.length || 1;
        const rows = options.map((c) => ({
            id: c.id,
            n: c.n || 0,
            players: charPlayerCount.get(c.id) || 0,
            vanilla: VANILLA_CHARS.has(c.id),
            srcGuid: c.src_guid || '',
            srcName: c.src_name || '',
        })).sort((a, b) => b.n - a.n || a.id.localeCompare(b.id, 'ja'));

        const sum = (list) => list.reduce((acc, r) => acc + r.n, 0);
        const vanillaRows = rows.filter((r) => r.vanilla);
        const modRows = rows.filter((r) => !r.vanilla);
        $('md-char-rank-denom').textContent = t('char_rank_summary', {
            vt: fmt(vanillaRows.length), vn: fmt(sum(vanillaRows)), vp: fmtPct(sum(vanillaRows), total),
            mt: fmt(modRows.length), mn: fmt(sum(modRows)), mp: fmtPct(sum(modRows), total),
        });

        const max = Math.max(1, ...rows.map((r) => r.n));
        $('md-char-rank-list').innerHTML = rows.map((r, index) => {
            const badge = t(r.vanilla ? 'badge_vanilla' : 'badge_mod');
            const title = t('char_rank_title', {
                id: r.id, n: fmt(r.n), p: fmt(r.players), type: badge,
            });
            const src = (!r.vanilla && r.srcGuid)
                ? `<span class="md-rank-guid md-char-src" title="${esc(`${t('char_src')}: ${r.srcName} (${r.srcGuid})`)}">${esc(r.srcGuid)}</span>`
                : '';
            return `
            <div class="md-rank-row md-char-row ${r.vanilla ? 'vanilla' : 'modchar'}" data-char="${esc(r.id)}" title="${esc(title)}">
                <div class="md-rank-name">
                    <span class="md-rank-no">#${index + 1}</span>${esc(r.id)}
                    <span class="md-char-badge ${r.vanilla ? 'vanilla' : 'modchar'}">${esc(badge)}</span>${src}
                </div>
                <div class="md-rank-bar"><span style="width:${(r.n / max) * 100}%"></span></div>
                <div class="md-rank-value">${fmt(r.n)} <span class="md-pct">(${fmtPct(r.n, total)})</span> <span class="md-char-players">👤${fmt(r.players)}</span></div>
            </div>
        `;
        }).join('');
    }

    // ---------------------------------------------------- trend chart (test)
    function runDate(runId) {
        // run ids start with a UTC timestamp like 2026-12-02T23-35-39Z_...
        if (!/^\d{4}-\d{2}-\d{2}T/.test(runId || '')) return null;
        return runId.slice(0, 10);
    }

    function bucketKey(date, bucket) {
        if (bucket === 'month') return date.slice(0, 7);
        const d = new Date(date + 'T00:00:00Z');
        d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); // Monday of the ISO week
        return d.toISOString().slice(0, 10);
    }

    function ensurePlotDiv(el) {
        // Plotly.react keeps pre-existing child nodes; drop placeholder text
        // (waiting / empty messages) before the first plot is created.
        if (!el.querySelector('.main-svg')) el.innerHTML = '';
    }

    // line colors for the per-MOD / per-character-MOD trend charts (Plotly's
    // default palette). Assigned explicitly so the HTML legend below the chart
    // can use the same colors; cycles if more than 10 MODs are selected.
    const TREND_PALETTE = ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b', '#e377c2', '#7f7f7f', '#bcbd22', '#17becf'];

    function buildTrendModList() {
        if (!master) return;
        // visible label is the full GUID (user preference); the human-readable
        // MOD name stays in the search meta / tooltip
        buildCheckList('md-trend-mod-list', master.mods, state.trendMods, (mod) => mod.guid || mod.name, {
            meta: (mod) => `${mod.name} ${mod.guid} ${(mod.aliases || []).join(' ')}`,
            searchId: 'md-trend-mod-search',
            onChange: () => renderTrend(),
        });
        // highlight character-related mods like the MOD usage breakdown
        for (const label of $('md-trend-mod-list').querySelectorAll('.md-check')) {
            if (charModSet.has(label.querySelector('input').value)) label.classList.add('char-mod');
        }
    }

    function buildTrendCharList() {
        if (!master) return;
        // visible label is the full GUID (user preference); the human-readable
        // MOD name stays in the search meta / tooltip
        buildCheckList('md-trend-char-list', charModItems, state.trendCharMods, (item) => item.id, {
            meta: (item) => `${item.name} ${item.id}`,
            searchId: 'md-trend-char-search',
            onChange: () => renderTrend(),
        });
    }

    function renderTrend() {
        if (!master) return;
        const totalEl = $('md-trend-chart');
        const modEl = $('md-trend-mod-chart');
        const charEl = $('md-trend-char-chart');
        if (typeof Plotly === 'undefined') {
            const waiting = `<div class="md-empty">${esc(t('trend_wait'))}</div>`;
            totalEl.innerHTML = waiting;
            modEl.innerHTML = waiting;
            charEl.innerHTML = waiting;
            return;
        }
        const scope = state.trendScope === 'filtered' ? filtered : runs;
        // future dates (clock skew, e.g. year 2569) are excluded from the chart
        const now = new Date();
        const cutoff = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 2))
            .toISOString().slice(0, 10);
        const from = state.trendFrom || '';
        const to = state.trendTo || '';
        const stats = new Map();
        const modStats = new Map(); // modKey -> Map(bucketKey -> {runs, players:Set})
        const charStats = new Map(); // srcGuid -> Map(bucketKey -> {runs, players:Set})
        let counted = 0;
        let excluded = 0;
        for (const run of scope) {
            const date = runDate(run.id);
            if (!date || date > cutoff) { excluded++; continue; }
            if ((from && date < from) || (to && date > to)) continue;
            const key = bucketKey(date, state.trendBucket);
            let entry = stats.get(key);
            if (!entry) { entry = { runs: 0, players: new Set() }; stats.set(key, entry); }
            entry.runs++;
            if (run.pn) entry.players.add(run.pn);
            counted++;
            for (const modKey of (run.m || [])) {
                if (!state.trendMods.has(modKey)) continue;
                let perMod = modStats.get(modKey);
                if (!perMod) { perMod = new Map(); modStats.set(modKey, perMod); }
                let me = perMod.get(key);
                if (!me) { me = { runs: 0, players: new Set() }; perMod.set(key, me); }
                me.runs++;
                if (run.pn) me.players.add(run.pn);
            }
            const srcGuid = charSrcMap.get(run.c);
            if (srcGuid && state.trendCharMods.has(srcGuid)) {
                let perChar = charStats.get(srcGuid);
                if (!perChar) { perChar = new Map(); charStats.set(srcGuid, perChar); }
                let ce = perChar.get(key);
                if (!ce) { ce = { runs: 0, players: new Set() }; perChar.set(key, ce); }
                ce.runs++;
                if (run.pn) ce.players.add(run.pn);
            }
        }
        const keys = [...stats.keys()].sort();
        $('md-trend-summary').textContent = t('trend_summary', {
            den: fmt(counted),
            from: keys[0] || '-',
            to: keys[keys.length - 1] || '-',
            buckets: fmt(keys.length),
            ex: fmt(excluded),
        });

        const baseLayout = {
            margin: { l: 60, r: 20, t: 12, b: 40 },
            paper_bgcolor: 'rgba(0,0,0,0)',
            plot_bgcolor: 'rgba(0,0,0,0)',
            font: { family: 'inherit', size: 11 },
            xaxis: { type: 'date', gridcolor: '#eef2f7' },
        };
        const plotConfig = { responsive: true, displayModeBar: false };

        // chart 1: overall runs / players per bucket
        const yName = state.trendMetric === 'players' ? t('trend_metric_players') : t('trend_metric_runs');
        const ys = keys.map((k) => (state.trendMetric === 'players'
            ? stats.get(k).players.size
            : stats.get(k).runs));
        const trace = state.trendMetric === 'players'
            ? { x: keys, y: ys, type: 'scatter', mode: 'lines+markers', name: yName,
                line: { color: '#7c3aed', width: 2 }, marker: { size: 4 } }
            : { x: keys, y: ys, type: 'bar', name: yName, marker: { color: '#2563eb' } };
        ensurePlotDiv(totalEl);
        Plotly.react(totalEl, [trace], {
            ...baseLayout,
            showlegend: false,
            yaxis: { title: { text: yName }, gridcolor: '#eef2f7', rangefont: { size: 10 } },
            bargap: 0,
        }, plotConfig);

        // chart 2: cumulative runs / players per selected MOD
        if (!state.trendMods.size) {
            // drop the plot's internal state, otherwise Plotly.react takes the
            // "update existing plot" path on a DOM we just replaced and draws
            // nothing after the user re-checks a MOD
            try { Plotly.purge(modEl); } catch (e) { /* not plotted yet */ }
            $('md-trend-mod-legend').innerHTML = '';
            modEl.innerHTML = `<div class="md-empty">${esc(t('trend_mod_none'))}</div>`;
        } else {
            const cName = state.trendCMetric === 'players' ? t('trend_cmetric_players') : t('trend_cmetric_runs');
            const traces = [];
            let idx = 0;
            for (const modKey of state.trendMods) {
                const perMod = modStats.get(modKey) || new Map();
                let cumRuns = 0;
                const players = new Set();
                const y = keys.map((k) => {
                    const me = perMod.get(k);
                    if (me) {
                        cumRuns += me.runs;
                        for (const p of me.players) players.add(p);
                    }
                    return state.trendCMetric === 'players' ? players.size : cumRuns;
                });
                const color = TREND_PALETTE[idx % TREND_PALETTE.length];
                traces.push({ x: keys, y, type: 'scatter', mode: 'lines', name: modMap.get(modKey)?.guid || modName(modKey), line: { color, width: 2 } });
                idx++;
            }
            // HTML legend (flex-wrap) instead of the Plotly legend, which
            // overlaps when several long GUIDs are selected
            $('md-trend-mod-legend').innerHTML = traces.map((tr) => `
                <span class="md-leg-item"><span class="md-leg-swatch" style="background:${tr.line.color}"></span>${esc(tr.name)}</span>`).join('');
            ensurePlotDiv(modEl);
            Plotly.react(modEl, traces, {
                ...baseLayout,
                showlegend: false,
                yaxis: { title: { text: cName }, gridcolor: '#eef2f7', rangefont: { size: 10 } },
            }, plotConfig);
        }

        // chart 3: runs / players per selected character MOD, cumulative or
        // per bucket (runs are grouped by the character's inferred source MOD)
        if (!state.trendCharMods.size) {
            try { Plotly.purge(charEl); } catch (e) { /* not plotted yet */ }
            $('md-trend-char-legend').innerHTML = '';
            charEl.innerHTML = `<div class="md-empty">${esc(t('trend_char_none'))}</div>`;
            return;
        }
        const cMetric = state.trendCharCMetric;
        const charCName = cMetric === 'players' ? t('trend_cmetric_players')
            : cMetric === 'runs' ? t('trend_cmetric_runs')
            : cMetric === 'bucket_players' ? t('trend_metric_players')
            : t('trend_metric_runs');
        const charTraces = [];
        let cIdx = 0;
        for (const guid of state.trendCharMods) {
            const perChar = charStats.get(guid) || new Map();
            let cumRuns = 0;
            const players = new Set();
            const y = keys.map((k) => {
                const ce = perChar.get(k);
                if (cMetric === 'bucket_runs') return ce ? ce.runs : 0;
                if (cMetric === 'bucket_players') return ce ? ce.players.size : 0;
                if (ce) {
                    cumRuns += ce.runs;
                    for (const p of ce.players) players.add(p);
                }
                return cMetric === 'players' ? players.size : cumRuns;
            });
            const color = TREND_PALETTE[cIdx % TREND_PALETTE.length];
            charTraces.push({
                x: keys, y, type: 'scatter',
                mode: cMetric.startsWith('bucket_') ? 'lines+markers' : 'lines',
                name: guid, // full GUID as the trace label (user preference)
                line: { color, width: 2 },
            });
            cIdx++;
        }
        // HTML legend (flex-wrap) instead of the Plotly legend, which
        // overlaps when several long GUIDs are selected
        $('md-trend-char-legend').innerHTML = charTraces.map((tr) => `
            <span class="md-leg-item"><span class="md-leg-swatch" style="background:${tr.line.color}"></span>${esc(tr.name)}</span>`).join('');
        ensurePlotDiv(charEl);
        Plotly.react(charEl, charTraces, {
            ...baseLayout,
            showlegend: false,
            yaxis: { title: { text: charCName }, gridcolor: '#eef2f7', rangefont: { size: 10 } },
        }, plotConfig);
    }

    function renderImpact() {
        if (!master) return;
        const sel = $('md-impact-select');
        if (!sel.dataset.built) {
            sel.innerHTML = `<option value="">${esc(t('impact_pick'))}</option>` + master.mods
                .map((mod) => `<option value="${esc(mod.id)}">${esc(mod.name)}</option>`).join('');
            sel.dataset.built = '1';
        }
        sel.value = state.impactMod;
        const body = $('md-impact-body');
        if (!state.impactMod) {
            body.innerHTML = `<div class="md-empty">${esc(t('impact_none'))}</div>`;
            return;
        }

        let onRuns = 0, onMi = 0, onDb = 0, onB4 = 0, onB4Over = 0;
        let offRuns = 0, offMi = 0, offDb = 0, offB4 = 0, offB4Over = 0;
        for (const run of runs) {
            const isOn = (run.m || []).includes(state.impactMod);
            const b4 = run.b4;
            if (isOn) {
                onRuns += 1;
                if (run.mi) onMi += 1;
                if (run.db) onDb += 1;
                if (b4 !== null && b4 !== undefined) {
                    onB4 += 1;
                    if (b4 > 999) onB4Over += 1;
                }
            } else {
                offRuns += 1;
                if (run.mi) offMi += 1;
                if (run.db) offDb += 1;
                if (b4 !== null && b4 !== undefined) {
                    offB4 += 1;
                    if (b4 > 999) offB4Over += 1;
                }
            }
        }

        const rate = (n, d) => (d ? `${fmt(n)} / ${fmt(d)} <span class="md-pct">(${fmtPct(n, d)})</span>` : `<span class="md-muted">${esc(t('impact_no_boss'))}</span>`);
        body.innerHTML = `
            <table class="md-mini-table">
                <thead><tr><th></th><th class="md-num">${esc(t('impact_on'))}</th><th class="md-num">${esc(t('impact_off'))}</th></tr></thead>
                <tbody>
                    <tr>
                        <td>${esc(t('impact_map'))}</td>
                        <td class="md-num">${rate(onMi, onRuns)}</td>
                        <td class="md-num">${rate(offMi, offRuns)}</td>
                    </tr>
                    <tr>
                        <td>${esc(t('impact_double'))}</td>
                        <td class="md-num">${rate(onDb, onRuns)}</td>
                        <td class="md-num">${rate(offDb, offRuns)}</td>
                    </tr>
                    <tr>
                        <td>${esc(t('impact_boss'))}</td>
                        <td class="md-num">${rate(onB4Over, onB4)}</td>
                        <td class="md-num">${rate(offB4Over, offB4)}</td>
                    </tr>
                    <tr>
                        <td>${esc(t('impact_boss'))} (${esc(t('impact_runs'))})</td>
                        <td class="md-num">${fmt(onB4)}</td>
                        <td class="md-num">${fmt(offB4)}</td>
                    </tr>
                </tbody>
            </table>
            <p class="md-note">${esc(t('impact_none'))}</p>
        `;
    }

    function renderJadeBox() {
        if (!master) return;
        const scope = state.jbScope === 'filtered' ? filtered : runs;
        const jbRuns = scope.filter((run) => (run.j || []).length > 0);
        const denominator = jbRuns.length;

        const counts = new Map();
        for (const run of jbRuns) {
            for (const id of run.j || []) {
                counts.set(id, (counts.get(id) || 0) + 1);
            }
        }

        const allRows = master.jadeboxes.map((jb) => ({ ...jb, count: counts.get(jb.id) || 0 }));
        allRows.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'));
        const visible = allRows.filter((jb) => jb.count > 0);
        const max = Math.max(1, ...visible.map((jb) => jb.count));

        $('md-jb-denom').textContent = `${t('jb_denom', { n: fmt(denominator), total: fmt(scope.length) })} (${fmtPct(denominator, scope.length)})`;

        const select = $('md-jb-select');
        if (state.jbSelected && !allRows.some((jb) => jb.id === state.jbSelected)) {
            state.jbSelected = '';
        }
        select.innerHTML = `<option value="">${esc(t('opt_jb_all'))}</option>` + allRows.map((jb) => (
            `<option value="${esc(jb.id)}">${esc(jbDisplayName(jb))} (${fmt(jb.count)})</option>`
        )).join('');
        select.value = state.jbSelected;

        if (!visible.length) {
            $('md-jb-rank').innerHTML = `<div class="md-empty">${esc(t('empty_jb'))}</div>`;
        } else {
            $('md-jb-rank').innerHTML = visible.map((jb, index) => `
                <div class="md-rank-row" data-jb="${esc(jb.id)}" title="${esc(jbTitle(jb.id))}">
                    <div class="md-rank-name">
                        <span class="md-rank-no">#${index + 1}</span>${esc(jbDisplayName(jb))}
                        <span class="md-rank-guid">${esc(jb.id)}</span>
                    </div>
                    <div class="md-rank-bar"><span style="width:${(jb.count / max) * 100}%"></span></div>
                    <div class="md-rank-value">${fmt(jb.count)} <span class="md-pct">(${fmtPct(jb.count, denominator)})</span></div>
                </div>
            `).join('');
        }

        $('md-jb-filter-btn').disabled = !state.jbSelected;
        renderJadeBoxDetail(jbRuns);
    }

    function renderJadeBoxDetail(jbRuns) {
        const selected = state.jbSelected;
        const detailRuns = selected
            ? jbRuns.filter((run) => (run.j || []).includes(selected))
            : jbRuns;
        const title = selected
            ? `JadeBox: ${jbName(selected)}`
            : t('jb_detail_all');
        $('md-jb-detail-title').textContent = title;

        if (!detailRuns.length) {
            $('md-jb-detail').innerHTML = `<div class="md-empty">${esc(t('empty_runs'))}</div>`;
            return;
        }

        const resultCounts = countBy(detailRuns, (run) => run.r);
        const levelCounts = countBy(detailRuns, (run) => run.lv);
        const diffCounts = countBy(detailRuns, (run) => run.d);
        const packCounts = countMany(detailRuns, (run) => run.p || []);
        const reqCounts = countMany(detailRuns, (run) => run.q || []);

        const trueEnd = resultCounts.get('TrueEnd') || 0;
        const failure = resultCounts.get('Failure') || 0;
        const trueEndFail = resultCounts.get('TrueEndFail') || 0;
        const normalEnd = resultCounts.get('NormalEnd') || 0;

        $('md-jb-detail').innerHTML = `
            <div class="md-summary-grid">
                <div class="md-stat"><b>${fmt(detailRuns.length)}</b><span>${esc(t('stat_runs'))}</span></div>
                <div class="md-stat"><b>${fmt(trueEnd)}</b><span>TrueEnd</span></div>
                <div class="md-stat"><b>${fmtPct(trueEnd, detailRuns.length)}</b><span>${esc(t('stat_te_rate'))}</span></div>
                <div class="md-stat"><b>${fmt(failure)}</b><span>Failure</span></div>
                <div class="md-stat"><b>${fmt(trueEndFail)}</b><span>TrueEndFail</span></div>
                <div class="md-stat"><b>${fmt(normalEnd)}</b><span>NormalEnd</span></div>
            </div>
            ${breakdownHtml(t('bk_result'), resultCounts, detailRuns.length, (id) => id, 20)}
            ${breakdownHtml(t('bk_level'), levelCounts, detailRuns.length, (id) => id, 20)}
            ${breakdownHtml(t('bk_diff'), diffCounts, detailRuns.length, (id) => id, 20)}
            ${breakdownHtml(t('bk_pack'), packCounts, detailRuns.length, (id) => id, 20)}
            ${breakdownHtml(t('bk_req'), reqCounts, detailRuns.length, (id) => reqName(id), 20)}
            <p class="md-note">${esc(t('bk_note'))}</p>
        `;
    }

    function countBy(items, keyFn) {
        const counts = new Map();
        for (const item of items) {
            const key = keyFn(item);
            counts.set(key, (counts.get(key) || 0) + 1);
        }
        return counts;
    }

    function countMany(items, valuesFn) {
        const counts = new Map();
        for (const item of items) {
            for (const value of valuesFn(item)) {
                counts.set(value, (counts.get(value) || 0) + 1);
            }
        }
        return counts;
    }

    function breakdownHtml(title, counts, total, labelFn, limit) {
        const entries = [...counts.entries()]
            .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'ja'))
            .slice(0, limit);
        if (!entries.length) {
            return `<h4>${esc(title)}</h4><div class="md-muted">${esc(t('bk_none'))}</div>`;
        }
        const max = Math.max(1, ...entries.map((entry) => entry[1]));
        const rows = entries.map(([id, count]) => `
            <tr>
                <td>${esc(labelFn(id))}</td>
                <td style="width:110px"><div class="md-mini-bar"><span style="width:${(count / max) * 100}%"></span></div></td>
                <td class="md-num">${fmt(count)} <span class="md-muted">(${fmtPct(count, total)})</span></td>
            </tr>
        `).join('');
        return `
            <h4>${esc(title)}</h4>
            <table class="md-mini-table">
                <thead><tr><th>${esc(t('bk_item'))}</th><th></th><th class="md-num">${esc(t('bk_count'))}</th></tr></thead>
                <tbody>${rows}</tbody>
            </table>
        `;
    }

    init();
})();
