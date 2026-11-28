/* 溪影尋蹤 MindAR Image Target 掃描器
 * targetIndex 必須與 assets/ar/mindar-target-order.csv 編譯順序一致。
 * 本檔只負責辨識回報；遊戲卡池仍須與正式實體 40 張卡牌 ID 對照後才可計分。
 */
(() => {
  let scene = null;
  let active = false;
  let registry = null;
  let currentCardId = null;

  const $ = id => document.getElementById(id);
  const status = message => { if ($("mindarStatus")) $("mindarStatus").textContent = message; };
  const report = message => { if ($("mindarDetection")) $("mindarDetection").textContent = message; };

  async function loadRegistry() {
    if (registry) return registry;
    const response = await fetch("assets/ar/card-registry.json", { cache: "no-store" });
    if (!response.ok) throw new Error("找不到卡片辨識資料表 card-registry.json");
    registry = await response.json();
    return registry;
  }

  window.startMindARScanner = async function () {
    if (active) return;
    const host = $("mindarHost");
    const placeholder = $("mindarPlaceholder");
    if (!host) return;
    try {
      if (!window.AFRAME || !window.MINDAR) throw new Error("MindAR 程式庫尚未載入，請確認網路連線後重新整理。");
      const data = await loadRegistry();
      const targetUrl = "assets/ar/targets.mind";
      const check = await fetch(targetUrl, { method: "HEAD", cache: "no-store" });
      if (!check.ok) throw new Error("尚未找到 assets/ar/targets.mind。請先依 README 的編譯步驟產生正式辨識檔。");

      host.innerHTML = "";
      const sceneEl = document.createElement("a-scene");
      sceneEl.setAttribute("mindar-image", `imageTargetSrc: ${targetUrl}; autoStart: true; uiLoading: no; uiScanning: no;`);
      sceneEl.setAttribute("embedded", "");
      sceneEl.setAttribute("color-space", "sRGB");
      sceneEl.setAttribute("renderer", "colorManagement: true, physicallyCorrectLights");
      sceneEl.setAttribute("vr-mode-ui", "enabled: false");
      sceneEl.setAttribute("device-orientation-permission-ui", "enabled: false");
      const camera = document.createElement("a-camera");
      camera.setAttribute("position", "0 0 0");
      camera.setAttribute("look-controls", "enabled: false");
      sceneEl.appendChild(camera);

      data.cards.forEach(card => {
        const target = document.createElement("a-entity");
        target.setAttribute("mindar-image-target", `targetIndex: ${card.targetIndex}`);
        target.dataset.cardId = card.cardId;
        target.addEventListener("targetFound", () => {
          currentCardId = card.cardId;
          report(`辨識成功：${card.title}｜${card.categoryName}｜ID：${card.cardId}`);
          status("已辨識卡片");
          if (typeof window.onMindARCardFound === "function") window.onMindARCardFound(card);
        });
        target.addEventListener("targetLost", () => {
          if (currentCardId === card.cardId) {
            currentCardId = null;
            report("卡片離開鏡頭，請重新對準卡片");
            status("搜尋卡片中");
          }
        });
        sceneEl.appendChild(target);
      });

      host.appendChild(sceneEl);
      scene = sceneEl;
      active = true;
      if (placeholder) placeholder.style.display = "none";
      $("startMindARBtn").style.display = "none";
      $("stopMindARBtn").style.display = "block";
      status("相機啟動中");
      sceneEl.addEventListener("arReady", () => status("請對準情報卡"));
      sceneEl.addEventListener("arError", event => {
        console.error("[MindAR] arError", event);
        status("相機啟動失敗");
        report("無法啟動 AR，請確認相機權限與 HTTPS 網址。");
      });
    } catch (error) {
      console.error("[MindAR] 啟動失敗", error);
      status("尚未啟動");
      report(error.message || "MindAR 啟動失敗");
    }
  };

  window.stopMindARScanner = function () {
    if (scene) {
      try {
        const system = scene.systems && scene.systems["mindar-image-system"];
        if (system && typeof system.stop === "function") system.stop();
      } catch (error) { console.warn("[MindAR] stop error", error); }
      scene.remove();
      scene = null;
    }
    active = false;
    currentCardId = null;
    if ($("mindarHost")) $("mindarHost").innerHTML = "";
    if ($("mindarPlaceholder")) $("mindarPlaceholder").style.display = "flex";
    if ($("startMindARBtn")) $("startMindARBtn").style.display = "block";
    if ($("stopMindARBtn")) $("stopMindARBtn").style.display = "none";
    status("尚未啟動");
    report("尚未辨識卡片");
  };

  window.addEventListener("beforeunload", () => {
    if (scene) {
      const system = scene.systems && scene.systems["mindar-image-system"];
      if (system && typeof system.stop === "function") system.stop();
    }
  });
})();
