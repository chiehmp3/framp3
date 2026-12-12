# Framp3 — 專案進度

更新日期：2026-12-11

## 目前狀態
- 工具：單一 HTML 檔（`index.html`）＋ App 檔（`manifest.webmanifest`、`sw.js`、icon PNG），已上線 GitHub Pages
- 2026-12-11 整理：程式碼從 1057 行精簡到 830 行（刪掉舊版排版、無用變數、Artifact 專用程式），192 種版型組合輸出與原版逐像素比對完全相同；EXIF 讀取 25 張測試照片結果相同
- 原 Artifact 版（第 39 版）備份在 `backup/index-artifact-v39.html`（不上傳 GitHub）
- Artifact 網址：https://claude.ai/artifact/GRorJCjMrRhJ3HVvQUh5zW （已公開分享）
- 用途：幫 Fujifilm X-E5 照片加細邊框、拍攝資訊和 mp3 浮水印，發 IG 貼文和限動；也開放給朋友用
- 全部在瀏覽器端處理，不上傳照片；沒有後端（不需要 Supabase）

## 已完成功能
- 讀取 JPEG EXIF：機身、鏡頭、焦段、光圈、快門、ISO、日期
- 一次最多選 10 張（IG 輪播上限），共用同一套版型，每張用自己的 EXIF
- 畫布（4 種）
  - 貼文・有邊框：照片裁 3:4，畫布 3:4（2160×2880）；上左右細邊 120px，下方 200px 放資訊；橫拍裁 4:3，同樣比例的邊框
  - 貼文・無邊框：只有浮水印
  - 限動・有邊框：9:16（2160×3840），照片＋資訊置中，上下用邊框色補滿
  - 限動・無邊框：照片裁滿 9:16＋浮水印
- 邊框顏色：白／淡灰／黑
- 邊框資訊：單行兩欄，左「機身 · 鏡頭」對齊照片左緣，右「拍攝參數」對齊照片右緣，太長自動縮字；位置緊貼照片下緣
  - 字體：Helvetica（Inter）或 Optima（iPhone/Mac 內建，其他裝置退回 Inter）
  - 字重：標準／黑體
  - 邊框上不放日期、不放簽名
- 浮水印（無邊框時，或勾「同時加」時）
  - 行序：標題（選填）→ 簽名 → 播放符號＋標語 → 日期或拍攝參數 → © 名字 · ALL RIGHTS RESERVED（可關）→ FRAMED WITH FRAMP3（固定，最淡）
  - 浮水印字體：Helvetica 細體／Optima／細襯線體（Noto Serif，數字對齊）
  - 簽名字體：同上方或草寫體（Caveat 500）；有「字母大小」與「數字大小」兩個滑桿（數字預設 75%）
  - 標語按鈕：press play、on repeat、stay in tune、play it loud（可自行輸入）
  - 播放符號（圖形按鈕，畫在 canvas 上、非 emoji）：播放、暫停、停止、倒帶、快轉、上一首、下一首、重複、錄音、退出、音量＋、音量－、靜音、不放
  - 7 個預設位置＋在預覽圖上拖移；白／黑字（白字自動加淡陰影）
- 正在播放（2026-12-11 加）：歌名、歌手、歌曲長度（選填，如 3:45）、播放進度滑桿；顯示位置可選
  - 邊框下方（預設）：邊框資訊下方第二行「▶ 歌名 — 歌手」＋右側進度條與時間，不壓照片；只在有邊框的畫布出現
  - 照片上：放進浮水印，在標語下方加大寫歌名＋進度條（有長度才顯示時間）；標語多了「now playing」按鈕
  - 搜尋歌曲：查 Spotify（不用選地區），列 6 筆（專輯圖、歌名、歌手、長度），點一下自動填入；只送出搜尋文字
  - 經由 Cloudflare Worker `framp3-music`（`https://framp3-music.chieh-shopping-bot.workers.dev/search?q=`，原始碼在 `music-proxy/`，只接受 chiehmp3.github.io 和 localhost:5181 來源，結果快取一天）。Spotify 金鑰用 `wrangler secret put SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET` 存在 Worker，不在 repo 裡
  - Spotify 開發者 app「Framp3」要求擁有者有 Premium，Premium 過期搜尋會回 403（畫面顯示「現在查不到」，仍可手動填）
  - 不用 Apple：iPhone 瀏覽器會被導到 Music app、從 Cloudflare 呼叫會被擋 429
  - 韓文歌 Spotify 給英文歌名（例：밤편지 → Through the Night），要原名得手動改
  - 部署 Worker：在 `music-proxy/` 執行 `node "../../line-shopping-bot/node_modules/wrangler/bin/wrangler.js" deploy`
  - 歌名／歌手／長度不記憶，位置和進度會記；沒填歌名時畫面和原本完全一樣
- 設定存在 localStorage（key: `mp3frame.v1`），有「恢復預設」；機身／鏡頭／參數／日期欄不記
- 介面：參考 SIMU App（暖米白底、白色大圓角卡片、黑色預覽區、橘色重點色、膠囊按鈕、底部浮動分頁列）；明暗只跟隨系統 `prefers-color-scheme`
- 兩個分頁
  - 編輯：預覽＋設定，產生後在下方列出成品，長按「加入照片」儲存
  - 相簿：所有產生過的照片（IndexedDB `framp3` / store `shots`，最多 60 張，只存在該手機瀏覽器），可點選多選、全選、刪除（按兩次確認）
- 儲存：「儲存全部」（編輯頁）和「儲存所選」（相簿）—— 手機用 Web Share 分享選單（選「儲存 N 張影像」進照片），電腦直接下載
- App 模式：可「加入主畫面」（iPhone Safari 分享→加入主畫面；電腦 Chrome/Edge 網址列安裝），有離線快取（`sw.js`：自己的檔案先抓網路、離線用快取；Google Fonts 用快取）
- 電腦版：預覽在左、設定在右，預覽固定不隨捲動

## 已知限制
- 網頁無法直接寫入 iPhone「照片」App，要經過分享選單；Artifact 版裡分享選單被擋，所以新版的「儲存全部」在 Artifact 裡不能用，要用 GitHub 版
- Optima 只在 Apple 裝置上有
- HEIC 或經 Lightroom／IG 重新輸出的圖可能沒有 EXIF，需手動輸入

## 架站（GitHub Pages）
- 網址：https://chiehmp3.github.io/framp3/
- Repo：github.com/chiehmp3/framp3（public，main，2026-12-11 上線）
- 上傳的檔案：`index.html`、`manifest.webmanifest`、`sw.js`、`icon-192.png`、`icon-512.png`、`icon-512-maskable.png`、`apple-touch-icon.png`（`.gitignore` 排除 `backup/`）
- 改完 `index.html` → commit + push 即上線；`sw.js` 是先抓網路，所以使用者重新打開就會拿到新版，不用改快取版本號
- 本機預覽：上層 `.claude/launch.json` 的 `framp3`（python http.server，port 5181）

## 待辦／想法
- 批次時每張不同的浮水印標題／不同的歌
- 如果未來要上架 App Store：需改寫成原生 App（Swift），可用 PhotoKit 直接批次存相簿

## 新對話的開頭提示（可直接貼上）
我有一個網頁工具 Framp3，檔案是這個資料夾裡的 index.html（也在 Claude Artifact：https://claude.ai/artifact/GRorJCjMrRhJ3HVvQUh5zW）。請先讀 index.html 和 PROJECT_STATUS.md，再幫我：（在這裡寫你要改的事）。
