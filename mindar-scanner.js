/* 溪影尋蹤 MindAR Image Target 掃描器
 * 影像辨識成功後，在卡片上方顯示藍色 3D 立方體，並於掃描畫面顯示卡片資訊。
 * 此功能只呈現圖鑑辨識結果，不會自動更改遊戲持卡資料。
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
    if (!Array.isArray(registry.cards) || !registry.cards.length) throw new Error("卡片辨識資料表沒有卡片資料。");
    return registry;
  }

  function showCardInfo(card) {
    const panel = $("mindarInfoPanel");
    if (!panel) return;
    const species = Array.isArray(card.compatibleFish) && card.compatibleFish.length ? card.compatibleFish.join("、") : (card.fishSpecies || "適用魚種待確認");
    $("mindarInfoSpecies").textContent = species;
    $("mindarInfoTitle").textContent = card.title || "情報卡";
    $("mindarInfoCategory").textContent = card.categoryName || "情報卡";
    $("mindarInfoId").textContent = card.cardId || "";
    $("mindarInfoDescription").textContent = card.mappingNote || (card.fishSpecies
      ? `這張卡提供「${card.fishSpecies}」的${card.categoryName || "圖鑑"}線索。`
      : "此卡為共用情報，適用魚種仍需依正式卡牌規則確認。");
    panel.classList.add("is-visible");
  }

  function hideCardInfo() {
    const panel = $("mindarInfoPanel");
    if (panel) panel.classList.remove("is-visible");
  }

  function makeArMarker() {
    const marker = document.createElement("a-entity");
    marker.setAttribute("position", "0 0 0.08");

    // 藍色立方體：固定在被辨識的實體卡片座標上，緩慢旋轉並上下浮動。
    const glow = document.createElement("a-box");
    glow.setAttribute("position", "0 0 0.22");
    glow.setAttribute("width", "0.30");
    glow.setAttribute("height", "0.30");
    glow.setAttribute("depth", "0.30");
    glow.setAttribute("material", "color: #168BFF; emissive: #087BFF; emissiveIntensity: 0.55; metalness: 0.28; roughness: 0.22; opacity: 0.92; transparent: true");
    glow.setAttribute("animation", "property: rotation; to: 360 360 0; loop: true; dur: 4200; easing: linear");
    glow.setAttribute("animation__float", "property: position; from: 0 0 0.16; to: 0 0.12 0.24; dir: alternate; loop: true; dur: 1300; easing: easeInOutSine");
    marker.appendChild(glow);

    // 外框讓立方體在複雜卡面背景上更容易看見。
    const frame = document.createElement("a-box");
    frame.setAttribute("position", "0 0 0.22");
    frame.setAttribute("width", "0.34");
    frame.setAttribute("height", "0.34");
    frame.setAttribute("depth", "0.34");
    frame.setAttribute("material", "color: #8EDBFF; wireframe: true; opacity: 0.95; transparent: true");
    frame.setAttribute("animation", "property: rotation; to: 360 360 0; loop: true; dur: 4200; easing: linear");
    marker.appendChild(frame);
    return marker;
  }

  window.startMindARScanner = async function () {
    if (active) return;
    const host = $("mindarHost");
    if (!host) return;
    const startButton = $("startMindARBtn");
    try {
      if (!window.AFRAME || !window.AFRAME.components || !window.AFRAME.components["mindar-image"]) {
        throw new Error("MindAR A-Frame 模組尚未載入。請確認網路連線，並重新整理網頁。");
      }
      const data = await loadRegistry();
      const targetUrl = "assets/ar/targets.mind";
      const check = await fetch(targetUrl, { method: "HEAD", cache: "no-store" });
      if (!check.ok) throw new Error("找不到 assets/ar/targets.mind，請確認此檔案已一起部署到 GitHub Pages。");

      host.innerHTML = "";
      hideCardInfo();
      const sceneEl = document.createElement("a-scene");
      sceneEl.setAttribute("mindar-image", `imageTargetSrc: ${targetUrl}; autoStart: true; uiLoading: no; uiScanning: no;`);
      sceneEl.setAttribute("embedded", "");
      sceneEl.setAttribute("color-space", "sRGB");
      sceneEl.setAttribute("renderer", "colorManagement: true; physicallyCorrectLights: true;" );
      sceneEl.setAttribute("vr-mode-ui", "enabled: false");
      sceneEl.setAttribute("device-orientation-permission-ui", "enabled: false");
      const camera = document.createElement("a-camera");
      camera.setAttribute("position", "0 0 0");
      camera.setAttribute("look-controls", "enabled: false");
      sceneEl.appendChild(camera);

      data.cards.forEach(card => {
        const target = document.createElement("a-entity");
        target.setAttribute("mindar-image-target", `targetIndex: ${Number(card.targetIndex)}`);
        target.appendChild(makeArMarker());
        target.addEventListener("targetFound", () => {
          currentCardId = card.cardId;
          report(`${card.title}｜${card.categoryName}｜ID：${card.cardId}`);
          status("辨識成功，請保持卡片在鏡頭內");
          showCardInfo(card);
          const note = $("mindarMappingNote");
          if (note) note.textContent = "已辨識圖鑑影像。藍色立方體已定位於卡片上方；辨識結果尚未加入遊戲持卡清單。";
          if (typeof window.onMindARCardFound === "function") window.onMindARCardFound(card);
        });
        target.addEventListener("targetLost", () => {
          if (currentCardId === card.cardId) {
            currentCardId = null;
            report("卡片離開鏡頭");
            status("搜尋卡片中，請重新對準卡片");
            hideCardInfo();
          }
        });
        sceneEl.appendChild(target);
      });

      host.appendChild(sceneEl);
      scene = sceneEl;
      active = true;
      if ($("mindarPlaceholder")) $("mindarPlaceholder").style.display = "none";
      if (startButton) startButton.style.display = "none";
      if ($("stopMindARBtn")) $("stopMindARBtn").style.display = "block";
      status("正在啟動相機…");
      report("相機啟動後，請將直式情報卡放入框線內");
      sceneEl.addEventListener("arReady", () => status("相機已啟動，請對準直式情報卡"));
      sceneEl.addEventListener("arError", event => {
        console.error("[MindAR] arError", event);
        status("相機啟動失敗");
        report("請確認相機權限，並使用 HTTPS 網址或 localhost。");
        active = false;
      });
    } catch (error) {
      console.error("[MindAR] 啟動失敗", error);
      status("尚未啟動");
      report(error.message || "MindAR 啟動失敗");
      if (startButton) startButton.style.display = "block";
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
    hideCardInfo();
    const note = $("mindarMappingNote");
    if (note) note.textContent = "辨識到卡面後，這裡會顯示卡片名稱與 ID。";
  };

  window.addEventListener("beforeunload", () => {
    if (scene) {
      const system = scene.systems && scene.systems["mindar-image-system"];
      if (system && typeof system.stop === "function") system.stop();
    }
  });
})();
