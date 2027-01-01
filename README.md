# 萌將生存（試玩版）

直接玩：https://mengjiang-survival.pages.dev/

2D 網頁割草生存遊戲，手機直向單手玩。不用 Unity，也不用打包，開 `index.html`（要經過網頁伺服器）就能跑。

- `data.js`：主角、敵人、魔王、強化、出兵節奏的數值，調平衡只改這裡
- `game.js`：主程式。`step(dt)` 算邏輯，`draw()` 畫圖
- `art.js`：程式畫的小兵、地面、道具
- `meta.js`：圖片與特效影格尺寸
- 第 11 關起的關卡是 `data.js` 裡的一張表：類型看 `TYPES`、章節和援軍看 `CHAPTERS`、魔王羈絆看 `BONDS`、整數關變身看 `AWAKE`、每章新小兵看 `CHAPTERS` 的 `mob`
- 關卡：`STAGES` 決定每關四位魔王、兵種和地圖配色，`BOSSES` 是魔王招式，`SLOTS` 是出場時間和強度。改完程式要把 `index.html` 的 `?v=` 加一
- `assets/`：角色與特效圖；特效授權見 `LICENSE-fx.txt`

標題字 `assets/logo.svg`：以 Potta One 字體（SIL Open Font License）的字形加工而成，已轉成圖形，不用載入字體。

首頁「說明」的文字在 `data.js` 的 `GUIDE`，「敵人」分頁在 `FOES`，「更新」在 `NEWS`；每次改版要在 `NEWS` 最上面加一筆。
加到主畫面：`app.webmanifest` 與 `assets/app-*.png`（iPhone 用 180，安卓用 192／512／mask）。
首頁「贊助」的網址和聯絡信箱在 `data.js` 的 `LINKS`。
招式圖示都在 `assets/icons.webp`（一列 6 格，順序見 `game.js` 的 `ICONS`）；新增招式要補一格圖示。

招式共 16 種（`at`＝通關第幾關解鎖），每場從已解鎖的抽 10 種（`POOL`），最多帶 5 種（`data.js` 的 `MOVE_MAX`）；每種練滿再配上指定體質可以合體（`EVO`）；加招式要改 `UPS`，效果寫在 `game.js` 的 `skills()`。

特效共 91 組，多數來自 pixelfx（244 種，MIT）。`EL` 是魔王屬性用的特效，`HFX` 是每位主角用的特效。`v_` 開頭的 17 組（11 組覺醒魔王大招、6 組範圍招式，對照表是 `game.js` 的 `FLAT`）由 00GameDevs VFX Library（3D，MIT）拍成連續圖。想加新的：在 pixelfx 跑 `node tools/sheets.mjs <分類/名稱>`，裁成 `assets/fx_<名稱>.webp`，再到 `meta.js` 的 `fx` 登記影格。選到主角或關卡才載入需要的圖。

主角共 14 位，圖選到才載入。加新主角：把走路和攻擊動畫圖放進 `assets/`，在 `meta.js` 登記格子，再到 `data.js` 的 `HEROES` 加一筆。

永久升級（`PERMS`）、關卡倍率（`STAGES`）和銅錢算法（`runCoin`）都在 `data.js`；強化上限跟著通關進度走（`GATES`）。存檔在玩家瀏覽器的 localStorage（`musou-save2`；舊鍵 `musou-save` 第一次會搬過來並保留）。

試玩版沒有：抽卡、儲值。換手機可以用雲端存檔，或首頁「存檔」的存檔碼搬進度（存檔碼照 `PERMS`、`HEROES`、`STAGES` 的順序存，新增項目只能加在最後面）。

## 雲端存檔

- `functions/api/save.js`，網址 `/api/save`，跟排行榜共用資料庫。內容就是首頁的存檔碼加上排行榜身分。無限模式的最高分每位主角各存一筆（`SAVE.runs`）。
- 玩家拿到一組 16 碼的雲端碼，資料庫只存它的雜湊，忘記就找不回來。
- 每份存檔有版本號，兩支手機都有新進度時不會自動蓋掉，會跳出來讓玩家選。

## 排行榜

- `functions/api/rank.js` 是 Cloudflare Pages Function，網址 `/api/rank`。資料庫用 Cloudflare D1，在 Pages 專案的 Settings → Bindings 加一個 D1 database，Variable name 填 `DB`，再重新部署。資料表會自動建立。
- 沒有綁資料庫時遊戲照常玩，排行榜顯示「還沒開放」。
- 本機測試：`npx wrangler pages dev . --d1 DB=test`。
