# ポケカBOX相場アラート DESIGN.md
2026-12-12デザイン一新（わかさん承認「カドラバっぽいけどいい！」）後の現行トークン。改修時はこのトークンを使う。旧黒×金は assets/style-dark-backup.css に保存。

## Direction
- 白基調×漫画風：太い黒枠＋影、集中線ヒーロー、はこまる吹き出し、数字特大クリーン
- 投稿画像と世界観を揃え、視認性＋個性で差別化する

## Colors
- bg: #fffdf5 / surface: #ffffff / surface2: #fff7d6 / border: #1a1a1a
- text: #1a1a1a / muted: #4a4a4a / fine: #6b6b6b
- accent-yellow: #ffd60a / gold: #b8860b
- up-red: #e63946（up-bg #ffe5e8）/ down-blue: #1d6fd1（down-bg #e3f0ff）/ buy-green: #0a7d4f（buy-bg #e2f5ec）
- nav-bg: #e8f6ff
- hakomaru-brown: #8a5a33 / cream: #f3e2c7
- prompt-boxだけは黒地 #10161e＋白文字 #f2f2f2（コピペ用コード表示として意図的）。note-boxは #fff7d6＋黒文字（黒地に黒文字にしない）

## Typography
- base: system-ui, Hiragino Kaku Gothic ProN, sans-serif
- numbers: ui-monospace（価格・比率は等幅で桁揃え）、価格は2.2rem・900
- 数字は大きくクリーン、3秒で読める（定価/相場/買取/締切）

## Shape / Spacing / a11y
- radius: 16px（カード）/ 12px（小要素）、border 3px solid #1a1a1a、shadow 5px 5px 0 #1a1a1a
- タップ領域44px以上（nav・btn）、入力・select・view-toggleは48px以上
- BOXと限定セットは分離表示、出典と時点を必ず表示
- ページ固有の <style> が共通CSSより後にあるページ（column-001/002等）は、共通CSS一括変更で直らない箇所がないか目視確認する
