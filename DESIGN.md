# ポケカBOX相場アラート DESIGN.md
Google公式design.md形式で現行サイトから抽出（2026-12-12）。改修時はこのトークンを使う。

## Colors
- bg: #0b0f14 / surface: #161d27 / surface2: #10161e / border: #2a3442 / border2: #3a4656
- text: #f2f2f2 / muted: #b8c0cc
- accent-gold: #d4af37（相場・強調） / accent-blue: #8ecbff（リンク・下落） / up-red: 要統一（上昇）
- hakomaru-brown: #8a5a33 / cream: #f3e2c7

## Typography
- base: system-ui, Hiragino Kaku Gothic ProN, sans-serif
- numbers: ui-monospace（価格・比率は等幅で桁揃え）
- 数字は大きくクリーン、3秒で読める（定価/相場/買取/締切）

## Shape / Spacing
- radius: 12px（カード）/ 8px（小要素）
- BOXと限定セットは分離表示、出典と時点を必ず表示

## 改善候補（Google資源適用）
1. 上昇赤・下落青のトークン統一（現行は散在）
2. a11y: muted #b8c0cc on #0b0f14 のコントラスト確認、タップ領域44px以上
3. modern-web-guidance: ページ遷移・スクロールアニメは軽量に（視認性優先、過剰演出禁止）
4. gemini-frontend-design: AIっぽい画一感回避、はこまる主役級の個性維持
