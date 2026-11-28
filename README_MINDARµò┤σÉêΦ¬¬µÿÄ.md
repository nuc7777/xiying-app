# 溪影尋蹤｜MindAR 整合包說明

## 本包內容
- 原 WebStorm APP 介面與原有 Firebase 房間程式。
- `mindar-scanner.js`：MindAR 相機辨識控制器。
- `assets/cards/`：已壓縮的正式圖鑑圖片（JPG）。
- `assets/ar/card-registry.json`：每張圖像的唯一 `cardId`、類別、魚種（能由資料夾判斷者）、圖片路徑與 `targetIndex`。
- `assets/ar/mindar-target-order.csv`：MindAR 編譯圖片順序。**編譯時必須完全依此順序加入圖片。**

## 圖片壓縮
原始圖檔約 65.63 MB；轉成 JPG、長邊最多 1200px、品質 78 後約 4.87 MB，整體縮小約 92.6%。
原始高解析圖未放入此整合 ZIP，以免部署檔案過大。若印刷仍需要原始圖，請保留原始圖鑑壓縮檔。

## 唯一卡片 ID 規則
- 明潭吻鰕虎外觀圖：`APP-MTG-xxx`
- 苦花外觀圖：`APP-KH-xxx`
- 溪哥外觀圖：`APP-XG-xxx`
- 食物圖：`FOOD-xxx`
- 棲地圖：`HAB-xxx`

每一個圖檔都取得不同 ID，即使名稱重複也不共用 ID。
注意：食物與棲地圖片目前沒有在來源資料夾中標明適用魚種，因此 `fishSpecies` 保留 null，不自行猜測。請依正式企劃／卡牌內容確認後再補上。

## 必做：產生 MindAR targets.mind
本次上傳的 ZIP 已包含 `assets/ar/targets.mind`（約 20 MB）。若部署後相機顯示找不到檔案，請確認 GitHub Pages 的 `assets/ar/targets.mind` 路徑存在。

1. 使用 Chrome 開啟 MindAR Image Target Compiler（可搜尋「MindAR Image Target Compiler」）。
2. 依 `assets/ar/mindar-target-order.csv` 的 `targetIndex` 順序，逐張加入 `assets/cards/` 對應 JPG。
3. 編譯完成後下載 `.mind` 檔。
4. 將下載檔案改名為 `targets.mind`。
5. 放到 `assets/ar/targets.mind`。
6. 重新部署網站，使用 HTTPS 網址開啟 APP，再進入「情報卡」頁面測試。

**非常重要：** targetIndex 依 CSV 的 0～25 順序建立。不可任意重新排序圖片，否則會辨識到錯誤 cardId。若要重新編譯或更改圖片順序，必須同步更新 CSV 與 card-registry.json。

## 目前整合狀態與限制
- 已把 A-Frame 1.5.0、MindAR 1.2.5 載入原 APP。
- 原本 APP 介面保留；情報卡頁面已接上 MindAR 相機掃描入口，顯示辨識狀態、辨識卡名與 cardId。
- 辨識控制器會依 targetIndex 對應 `card-registry.json`，辨識到時顯示唯一 cardId。
- 尚未把 26 張圖鑑素材映射到正式實體 40 張遊戲卡牌。原遊戲發牌程式仍有 I01～I30 的示範卡片 ID，因此**辨識成功目前不會自動更新 0/5～5/5、也不會標記勝利驗證**。這是刻意保留，避免卡片 ID 不一致造成錯誤計分。
- Firebase 目前原有房間／等待室流程保留；掃描事件尚未寫入 Firebase。
- 正式卡片的「魚種適用性、實體卡 ID、遊戲卡池 ID」確認後，才可接上驗證與進度。

## WebStorm 開啟
解壓縮後，使用 WebStorm 開啟 `xiying_kids_redesign` 資料夾。部署時請確保 `assets/`、`mindar-scanner.js`、`index.html` 等檔案一起上傳。相機功能需 HTTPS 或 localhost，並允許瀏覽器使用相機。


## 本次修正（2026-11-28）
- 修正 `index.html` 載入的 MindAR A-Frame 套件網址，改用 `mindar-image-aframe.prod.js`。
- 將 `app.js` 的「情報卡」分頁改為相機掃描介面，不再顯示舊的「模擬 AR 驗證」按鈕。
- 新增相機預覽區、掃描框、啟動／停止按鈕與辨識結果欄位。
- 切換離開「情報卡」分頁時會停止相機，避免背景持續占用鏡頭。
- 保留目前遊戲示範卡池與 Firebase 流程；辨識結果不會冒充遊戲卡驗證或持卡進度。
