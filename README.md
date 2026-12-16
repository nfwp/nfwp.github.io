# LBoL Play Log Stats Dashboard / 東方光耀夜 プレイログ統計ダッシュボード

Static statistics dashboard for the roguelike card game **Touhou Kouryaku Yoru (LBoL)**,
built from community play logs (Lunatic 7 true-end clears).

ローグライクカードゲーム**東方光耀夜 (LBoL)** のコミュニティプレイログ
(Lunatic7 真エンドクリア) から生成した静的統計ダッシュボードです。

## 🔗 View / 閲覧
- **Dashboard (日本語)**: https://nfwp.github.io/card_effectiveness_reports/report.html?lang=ja
- **Dashboard (English)**: https://nfwp.github.io/card_effectiveness_reports/report.html?lang=en
- Top page / トップページ: https://nfwp.github.io/
- For devs / 開発者向け: https://nfwp.github.io/card_effectiveness_reports/mods_dev.html

## What's inside / 中身
- `card_effectiveness_reports/` — the full dashboard (report.html + data / js / css / locales / img / manual).
  Tabs: card performance (Elo-based P-rate, Cliff's δ), run finder, enemy stats, deck diagnosis, Act trends, etc.
- `index.html` — top page with dashboard links and the change log.
- ダッシュボード本体 (`report.html`) と、トップページ (`index.html`)。

## How it works / 仕組み
- Player-submitted play logs (GitHub: lbol-logs) are collected, filtered (Lunatic 7 true-end,
  vanilla-only, integrity checks), sampled per player, and aggregated by a Python pipeline
  into static JSON + HTML.
- 投稿されたプレイログを収集・フィルタ (Lunatic7 真エンド・バニラのみ・整合性チェック)・
  プレイヤー単位でサンプリングし、Python パイプラインで静的な JSON と HTML に変換しています。
- The site is fully static (no cookies, no server-side processing) and is updated
  manually via an uploader script. Change log lives on the top page.
- サイトは完全に静的 (cookie やサーバー処理なし) で、更新はアップローダースクリプトによる手動実行です。

## Notes / 注意
- Statistics are **correlations from observed runs, not causation**. Sample sizes vary per card —
  rarely-played cards can swing widely.
- 統計は観測データの**相関であり因果ではありません**。カードごとにサンプル数が異なるため、
  実戦回数の少ないカードの数値は大きく動きます。
- After an update, a hard refresh (Ctrl+F5) may be needed to pick up the latest JS/CSS.
- 更新後は Ctrl+F5 で最新の JS/CSS を読み込んでください。
