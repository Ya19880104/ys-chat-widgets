# Changelog

## 1.2.2 - 2026-07-28

### Fixed

- Stop the bundled YS Hub Client library from registering an invalid
  WooCommerce HPOS declaration from its vendor path.

## 1.2.1 — 2026-07-07

### 新增
- **對齊位置** 三選項：靠左下 / 靠中下 / 靠右下（原本只有左右）。
- **大小可分別調整**：主按鈕大小（外）與聯絡圖示大小（內）兩個設定，
  圖示會依比例縮放。預設維持原本的 56 / 46。

## 1.2.0 — 2026-07-07

### 新增
- **每個聯絡方式都可上傳自訂圖示**（不再只有內建圖示）；留空則用內建圖示。
- **每個聯絡方式都可自訂顯示名稱**（原本只有「自訂連結」能改）；留空用預設名稱。
- **標籤文字可關閉**：標籤文字新增「不顯示文字（只有圖示）」。
- 新增內建 **Instagram**（正確圖示與網址，帳號或完整網址皆可）。
- NinjaTeam 移轉：自訂 App 的圖示（url-icon）一併移轉為自訂圖示。

## 1.1.6 — 2026-07-07

### 新增
- **顯示相容模式（防呆）開關**，三種：
  - **自動（預設）**：前台以 JS 偵測浮動按鈕是否被佈景主題影響（染色／變形／消失），
    偵測到才強制套用你設定的顏色與尺寸。友善主題完全不加 `!important`，保持乾淨。
  - **一律強制**：永遠以最高優先級（`!important`）套用，適合已知主題很強勢的站。
  - **關閉**：不強制，方便自行用 CSS 微調外觀。
- v1.1.5 的無條件 `!important` 改為受此開關控制，避免對友善主題過度強制。

## 1.1.5 — 2026-07-07

### 修正
- 主按鈕與 App 圖示的關鍵樣式（圓形底色、尺寸、圖示顏色）改為 inline 輸出，
  避免強勢主題的按鈕樣式覆蓋，導致按鈕變透明、縮小、圖示顏色被主題繼承
  （例如某些主題把浮動按鈕染成主題色而破圖）。
- SVG 圖示補上明確尺寸屬性，開／關 icon 交換改由 JS 控制，
  即使外部 CSS 未套用也能正確顯示。

## 1.1.4 — 2026-07-07

### 調整
- QR Code 卡片改為「widget 同側角落」彈出（與傳統 click-to-chat 外掛
  的彈窗位置一致），不再全螢幕置中遮罩。
- QR 卡片樣式全部改由 JS inline 輸出，不依賴 CSS 檔（避免 CDN 快取舊樣式）。

## 1.1.3 — 2026-07-07

### 調整
- 後台選單改為獨立頂層選單「SUPPORT CHAT」（原掛在 YS Plugin 子選單下）。

## 1.1.2 — 2026-07-07

### 修正
- 自訂按鈕圖示的尺寸規則改以 inline style 輸出（優先級最高），
  避免 CDN（如 Cloudflare）快取殘留舊版 CSS 造成圖示顯示錯誤。

## 1.1.1 — 2026-07-07

### 修正
- 自訂按鈕圖示新增「顯示方式」：**置中縮放（contain，預設）** — 保留按鈕底色、
  圖縮 60% 置中（適合去背 icon）；**佔滿整圓（cover）** — 適合完整圓形圖片。
  v1.1.0 一律 cover，去背白色 icon 會撐滿整圓導致底色被蓋掉。
- 移轉對應：NinjaTeam `wpsaio_button_image`（contain / cover）自動轉為對應顯示方式。

## 1.1.0 — 2026-07-07

### 新增
- **點擊雙模式**：
  - 直接開啟（redirect，預設）— 點擊 App 直接開啟連結。
  - **QR Code 卡片（popup）** — 桌機點擊彈出 QR Code 卡片（App 品牌色 header、
    掃碼提示、聯絡內容、「直接開啟」按鈕）；手機點擊仍直接開啟。
- QR Code 由**本地 JS 生成**（qrcode-generator，MIT）：零 iframe、零外部請求，
  與 NinjaTeam「iframe 嵌 line.me 顯示 QR」的做法不同，不會在 Apple 裝置誤觸發。
  每一種 App（含電話 tel: / Email mailto:）都能出 QR。
- 移轉對應：NinjaTeam `wpsaio_style`（redirect / popup）自動轉為本外掛的點擊模式。

## 1.0.0 — 2026-07-07

### 新增
- 浮動聯絡按鈕：LINE、Messenger、WhatsApp、電話、Email、Telegram、Viber、Zalo、KakaoTalk、WeChat、Snapchat、自訂連結，共 12 種。
- 位置可選左下 / 右下，距離、主按鈕顏色、自訂按鈕圖示皆可調。
- 顯示條件：桌機 / 手機開關、全站 / 指定頁面顯示 / 指定頁面隱藏。
- 標籤文字可選「App 名稱」或「聯絡內容」。
- **NinjaTeam Click to Chat（WP Support All-in-One）一鍵移轉**：初次啟用時自動偵測，
  移轉全部 App 與外觀設定後自動停用舊外掛；未偵測到則直接以預設值啟用。
- **LINE 連結格式相融**：純 ID（`@xxx`）、完整網址（`line.me` / `lin.ee`）皆可，
  並自動修復 NinjaTeam 2.3.6 的雙重網址 bug（`line.me/ti/p/https://line.me/...`）。

### 安全設計
- 所有聯絡方式皆為純 `<a>` 錨點 — 只有使用者點擊才會開啟。
- 不使用 iframe、不做 JS 導向、不預載外部資源，
  根絕 iOS / Apple 裝置「一進頁就跳出開啟 LINE 詢問」的問題。
