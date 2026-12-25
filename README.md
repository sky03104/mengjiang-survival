# 萌將生存（試玩版）

直接玩：https://sky03104.github.io/mengjiang-survival/

2D 網頁割草生存遊戲，手機直向單手玩。不用 Unity，也不用打包，開 `index.html`（要經過網頁伺服器）就能跑。

- `data.js`：主角、敵人、魔王、強化、出兵節奏的數值，調平衡只改這裡
- `game.js`：主程式。`step(dt)` 算邏輯，`draw()` 畫圖
- `art.js`：程式畫的小兵、地面、道具
- `meta.js`：圖片與特效影格尺寸
- 關卡：`STAGES` 決定每關四位魔王、兵種和地圖配色，`BOSSES` 是魔王招式，`SLOTS` 是出場時間和強度。改完程式要把 `index.html` 的 `?v=` 加一
- `assets/`：角色與特效圖；特效授權見 `LICENSE-fx.txt`

主角共 13 位，圖選到才載入。加新主角：把走路和攻擊動畫圖放進 `assets/`，在 `meta.js` 登記格子，再到 `data.js` 的 `HEROES` 加一筆。

永久升級（`PERMS`）、關卡倍率（`STAGES`）和銅錢算法（`runCoin`）都在 `data.js`。存檔在玩家瀏覽器的 localStorage（`musou-save`）。

試玩版沒有：抽卡、儲值、雲端存檔（換手機要用「強化」裡的存檔碼搬進度；存檔碼照 `PERMS`、`HEROES` 的順序存，新增項目只能加在最後面）。
