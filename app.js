const FISH=[{id:'goby',name:'明潭吻鰕虎',emoji:'🐟',image:'assets/cards/APP-MTG-001.jpg',hints:['我喜歡待在有石頭的地方。','我常在溪流底部附近活動。','我的身體不算大，喜歡在岩石縫隙附近尋找食物。'],detail:'開發者答案：明潭吻鰕虎'},{id:'flower',name:'苦花',emoji:'🐠',image:'assets/cards/APP-KH-018.jpg',hints:['我喜歡水流比較明顯的地方。','我會尋找岩石表面的食物。','我擅長刮食石頭表面的藻類。'],detail:'開發者答案：苦花'},{id:'minnow',name:'溪哥',emoji:'🐟',image:'assets/cards/APP-XG-012.jpg',hints:['我喜歡在溪水中自由活動。','我經常在溪流的淺水區出現。','我有明顯的尾鰭，擅長在水中游動，也會捕食水中的小型生物。'],detail:'開發者答案：溪哥'}];
const FISH_BY_ID=Object.fromEntries(FISH.map(f=>[f.id,f]));
function hiddenHintMarkup(player){const fish=FISH_BY_ID[player.hidden]||FISH[0],count=(player.scannedCards||[]).length,unlocked=count>=4?3:count>=2?2:1;return `<div class=\"hint-stage-list\">${fish.hints.slice(0,unlocked).map((h,i)=>`<div class=\"hint-stage\"><b>提示 ${i+1}</b><span>${esc(h)}</span></div>`).join('')}</div><small class=\"hint-unlock-note\">已解鎖 ${unlocked}/3 階段 · 再掃描情報卡可解鎖更多提示</small>`;}

const CARD_CATALOG_URL='assets/ar/card-registry.json';
let CARD_CATALOG=null;
async function loadCardCatalog(){if(CARD_CATALOG)return CARD_CATALOG;const r=await fetch(CARD_CATALOG_URL);if(!r.ok)throw new Error('無法讀取卡牌資料');const j=await r.json();CARD_CATALOG=j.cards||[];return CARD_CATALOG;}
const TYPES=['外觀情報','食性情報','棲地情報'];
const DECK=Array.from({length:30},(_,i)=>({id:`I${String(i+1).padStart(2,'0')}`,type:i<12?TYPES[0]:i<22?TYPES[1]:TYPES[2],title:`${i<12?'外觀':i<22?'食性':'棲地'}線索 ${String(i+1).padStart(2,'0')}`,desc:'此卡內容為開發示範欄位，請替換成正式魚種共通生態線索。',verified:false,owner:null}));
const state={screen:'home',room:null,players:[],me:0,turn:0,deck:[],discard:[],tab:'game',routeGuesses:{},winner:null,reading:20,timer:null,selectedFish:null,history:[],swapTarget:null,initialCardsDealt:false};
const app=document.getElementById('app');const nav=document.getElementById('bottomNav');const back=document.getElementById('backBtn');
function toast(s){const t=document.getElementById('toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2100)}
function setScreen(s){state.screen=s;render()}
function modal(html){document.getElementById('modalContent').innerHTML=html;document.getElementById('modal').hidden=false}function closeModal(){document.getElementById('modal').hidden=true}
document.getElementById('modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
document.getElementById('helpBtn').onclick=()=>modal(`<h2>🐟 遊戲怎麼玩？</h2><p>歡迎來到《溪影尋蹤》！跟著步驟收集線索，找出魚兒的秘密。</p><ol><li>先看魚類圖鑑 20 秒，記住三種魚的樣子。</li><li>依照座位順序拿取自己的實體情報卡。</li><li>大家都拿好卡片後，就可以開始掃描。</li><li>掃描成功的卡片會出現在公開情報桌，大家都看得到。</li><li>收集符合自己主要魚的線索，或觀察其他玩家的線索來推理。</li><li>完成其中一條怎麼成為小小偵探？，就能成為溪流小偵探！</li></ol><p><b>實體卡牌共 40 張，每張有獨立唯一 ID。</b>相同內容的卡牌也必須使用不同 ID。</p><p class="muted-note">本介面可呈現主要魚、隱藏魚提示與 AR 辨識回饋。Firebase 跨裝置同步、正式 40 張卡池與完整卡牌適用魚種資料仍需後續整合。</p><button class="btn btn-dark" style="width:100%" onclick="closeModal()">我知道了</button>`);
back.onclick=()=>{if(['lobby','room','setup'].includes(state.screen))setScreen('home');else if(state.screen==='reading'){clearInterval(state.timer);state.timer=null;setScreen('lobby');}else if(state.screen==='game')setScreen('home');else setScreen('game')};
function render(){back.hidden=state.screen==='home';nav.hidden=state.screen!=='game';if(state.screen==='game'){nav.querySelectorAll('button[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab===state.tab))}const screens={home,setup,lobby,room:lobby,reading,game,scan,result};(screens[state.screen]||home)()}
nav.addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(!b)return;const nextTab=b.dataset.tab;if(state.screen!=='game')return;if(state.screen==='scan'&&typeof window.stopMindARScanner==='function'){try{window.stopMindARScanner()}catch(err){console.warn('停止 AR 掃描器時發生問題：',err)}}state.tab=nextTab;nav.querySelectorAll('button[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab===nextTab));game();});
function home(){app.innerHTML=`<section class="hero"><svg class="hero-art" viewBox="0 0 220 190" fill="none"><path d="M8 130C55 65 107 160 210 70M0 155C65 88 115 185 220 95" stroke="#B6D9C8" stroke-width="2" opacity=".45"/><path d="M44 88c23-24 55-24 77 0-22 24-54 24-77 0Z" fill="#C5DDC9" opacity=".85"/><path d="m121 88 27-18v36l-27-18Z" fill="#C5DDC9"/><circle cx="62" cy="85" r="3" fill="#17464B"/><path d="M150 40c12-18 27-18 39 0-12 18-27 18-39 0Z" stroke="#D6E9D8" stroke-width="2"/><path d="M169 22v36" stroke="#D6E9D8" opacity=".5"/></svg><div class="eyebrow" style="color:#b5d9c9">A RIVER ECOLOGY MYSTERY</div><h1>溪影尋蹤</h1><div class="en">TRACE OF RIVER SHADOWS</div><p>循著水流留下的線索，認識筏子溪的魚類生態。觀察、交換、推理，找出藏在溪流裡的答案。</p><div class="hero-actions"><button class="btn btn-primary" onclick="setScreen('setup')">建立遊戲房間　→</button><button class="btn btn-light" onclick="joinRoom()">加入遊戲房間</button></div></section><div class="section-head"><h2>探索遊戲</h2><small>ABOUT THE GAME</small></div><div class="feature-grid"><div class="feature"><div class="ico">📖</div><b>20 秒魚類圖鑑</b><p>快速記住三種魚的外觀、食性與棲地。</p></div><div class="feature"><div class="ico">🃏</div><b>情報收集交換</b><p>蒐集公開線索，也要留意其他玩家的行動。</p></div><div class="feature"><div class="ico">🔍</div><b>雙重推理路線</b><p>收集驗證或觀察猜測，任一路線先完成即可獲勝。</p></div><div class="feature"><div class="ico">📱</div><b>AR 卡牌辨識</b><p>掃描卡牌，預計串接 QR Code 與 Vuforia。</p></div></div>`}
function setup(){app.innerHTML=`<div class="eyebrow">CREATE A ROOM</div><h1 class="page-title">建立遊戲房間</h1><p class="sub">輸入你的名字，建立房間，準備展開溪流探險！</p><div class="panel"><label class="field"><span>你的暱稱</span><input id="hostName" maxlength="10" placeholder="輸入玩家暱稱" value="玩家 1"></label><label class="field"><span>玩家人數（包含自己）</span><select id="count"><option value="4">4 人</option><option value="5">5 人</option><option value="6">6 人</option></select></label><button class="btn btn-dark" style="width:100%" onclick="createRoom()">建立房間</button></div><button class="btn btn-outline" style="width:100%" onclick="setScreen('home')">返回首頁</button><div class="muted-note">已啟用 Firebase 線上房間：建立後會產生 6 位數房號，朋友可用自己的手機加入。此階段先完成登入與等待室同步。</div>`}
function createRoom(){let n=document.getElementById('hostName').value.trim()||'玩家 1',c=+document.getElementById('count').value;state.room=Math.random().toString(36).slice(2,6).toUpperCase();state.players=[{name:n,host:true,cards:[],main:null,hidden:null,hint:'',guessesA:0,guessedHidden:false,routeB:[],bTarget:null,bMainCorrect:false,bHiddenCorrect:false,swaps:0,replaced:false}];for(let i=1;i<c;i++)state.players.push({name:`玩家 ${i+1}`,host:false,cards:[],main:null,hidden:null,hint:'',guessesA:0,guessedHidden:false,routeB:[],bTarget:null,bMainCorrect:false,bHiddenCorrect:false,swaps:0,replaced:false});state.me=0;setScreen('lobby')}
function joinRoom(){modal(`<h2>加入遊戲房間</h2><p>輸入房主提供的 4 位數房間代碼。</p><label class="field"><span>房間代碼</span><input id="joinCode" maxlength="4" placeholder="例如 A2B8"></label><p class="muted-note">此展示版本尚未連接線上房間服務，加入功能需待 Firebase 即時資料庫串接後啟用。</p><button class="btn btn-dark" style="width:100%" onclick="closeModal();toast('線上加入功能尚未啟用，請由建立房間流程進行本機測試')">確認加入</button>`)}
function lobby(){app.innerHTML=`<div class="eyebrow">WAITING ROOM</div><h1 class="page-title">等待玩家加入</h1><p class="sub">房間已建立，確認玩家名單後即可開始遊戲。</p><div class="panel"><small style="color:var(--muted)">ROOM CODE · 房間代碼</small><div class="code-box">${state.room}</div><button class="btn btn-soft" style="width:100%;margin-top:10px" onclick="navigator.clipboard?.writeText('${state.room}');toast('已複製房間代碼')">複製房間代碼</button></div><div class="section-head"><h2>玩家名單</h2><small>${state.players.length} / 6 人</small></div><div class="panel player-list">${state.players.map((p,i)=>`<div class="player-row"><div class="avatar">${p.name.slice(0,1)}</div><div><strong>${esc(p.name)}</strong><small>${p.host?'房間建立者':'已加入'}</small></div>${p.host?'<span class="tag gold">HOST</span>':'<span class="tag">READY</span>'}</div>`).join('')}</div><button class="btn btn-dark" style="width:100%" onclick="beginReading()">開始遊戲 →</button><button class="btn btn-outline" style="width:100%;margin-top:9px" onclick="setScreen('setup')">返回設定</button><div class="muted-note">正式版本預計由 4～6 位玩家使用各自手機加入同一房間。本原型先以同一裝置模擬多人輪流操作。</div>`}
function beginReading(){state.players.forEach(p=>{p.cards=[];p.main=FISH[Math.floor(Math.random()*3)].id;p.hidden=FISH[Math.floor(Math.random()*3)].id;p.hint=FISH_BY_ID[p.hidden].hint;p.scannedCards=[];p.validatedCards=[];p.scanHistory=[];p.guessesA=0;p.guessedHidden=false;p.routeB=[];p.bTarget=null;p.bMainCorrect=false;p.bHiddenCorrect=false;p.swaps=0;p.replaced=false});state.deck=DECK.map(c=>({...c}));state.discard=[];state.turn=0;state.winner=null;state.history=[];state.initialCardsDealt=false;state.reading=20;setScreen('reading');startReadingTimer()}
function startReadingTimer(){clearInterval(state.timer);state.timer=setInterval(()=>{state.reading--;let el=document.getElementById('readTimer');if(el)el.textContent=state.reading;if(state.reading<=0){clearInterval(state.timer);state.timer=null;toast('圖鑑閱讀時間結束');setTimeout(()=>startGameAfterReading(),600)}},1000)}
function reading(){app.innerHTML=`<div class="eyebrow">FIELD GUIDE · 20 SECONDS</div><h1 class="page-title">記住魚類圖鑑</h1><p class="sub">仔細觀察三種魚的外觀、食物與棲息地。時間到了，圖鑑就會收起來喔！</p><div class="timer-ring"><div><div class="timer" id="readTimer">${state.reading}</div><small style="color:var(--muted)">SECONDS</small></div></div><div class="progress"><i id="readProgress" style="width:${(state.reading/20)*100}%"></i></div><figure class="field-guide-frame"><img class="field-guide-image" src="assets/fish-guide.png" alt="明潭吻鰕虎、苦花、溪哥的外觀、食物與棲息地圖鑑"><figcaption>魚類圖鑑｜外觀・食物・棲息地</figcaption></figure><button class="btn btn-outline" style="width:100%" onclick="skipReading()">我已閱讀，提前開始</button>`}
function skipReading(){clearInterval(state.timer);state.timer=null;state.reading=0;startGameAfterReading()}
function takeCardFromDeck(owner){if(!state.deck.length)return null;const index=Math.floor(Math.random()*state.deck.length);const card=state.deck.splice(index,1)[0];card.owner=owner;card.verified=false;return card}
function dealInitialCards(){if(state.initialCardsDealt)return;state.players.forEach((player,index)=>{const available=[...new Set(state.deck.map(card=>card.type))];if(available.length<2)return;const shuffled=available.sort(()=>Math.random()-.5);const chosenTypes=shuffled.slice(0,2);chosenTypes.forEach(type=>{const candidates=state.deck.map((card,i)=>({card,i})).filter(x=>x.card.type===type);if(!candidates.length)return;const picked=candidates[Math.floor(Math.random()*candidates.length)];const [card]=state.deck.splice(picked.i,1);card.owner=index;card.verified=false;player.cards.push(card)});});state.initialCardsDealt=true;state.players.forEach(player=>{if(player.cards.length)state.history.push(`${player.name} 開局取得 ${player.cards.length} 張不同類型的初始情報卡`)});}
function assignPlayerFishTargets(player){if(!player)return; if(!getPlayerMainFish(player)){const chosen=FISH[Math.floor(Math.random()*FISH.length)];player.main=chosen.id;} if(!player.hidden){const choices=FISH.filter(f=>f.id!==player.main);player.hidden=choices[Math.floor(Math.random()*choices.length)].id;} return player;}
function startGameAfterReading(){state.me=Math.max(0,Math.min(Number(state.me)||0,state.players.length-1));state.players.forEach(assignPlayerFishTargets);dealInitialCards();state.tab='game';nav.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x.dataset.tab==='game'));setScreen('game');toast('主要魚目標已設定，每位玩家已取得 2 張不同類型的初始情報卡')}
function current(){return state.players[state.turn%state.players.length]}
function game(){
  if(state.tab==='cards')return cardsPage();
  if(state.tab==='players')return playersPage();
  if(state.tab==='me')return mePage();
  const p=current(),me=state.players[state.me],myTurn=state.turn%state.players.length===state.me;
  const main=getPlayerMainFish(me);
  const scanned=(me.scannedCards||[]).length;
  const validated=(me.validatedCards||[]).length;
  const categoryCount={FOOD:0,APP:0,HAB:0};
  (me.validatedCards||[]).forEach(c=>{if(categoryCount[c.category]!==undefined)categoryCount[c.category]++});
  app.innerHTML=`
  <div class="eyebrow">GAME IN PROGRESS · ${state.room||'LOCAL'}</div>
  <div class="turn-banner"><div><small>目前操作玩家</small><br><b>${esc(me.name)}</b></div><div style="text-align:right"><small>回合順序</small><br><b>${esc(p.name)}</b></div></div>
  <section class="my-fish-section">
    <div class="section-head"><h2>🎯 我的魚類目標</h2><small>僅自己可見</small></div>
    <div class="target-fish-grid">
      <article class="target-fish-card main-fish">
        <div class="target-label">主要魚 MAIN FISH</div>
        <strong>${main?main.name:'主要魚資料尚未設定'}</strong>
      </article>
      <article class="target-fish-card hidden-fish">
        <div class="target-label">隱藏魚 HIDDEN FISH</div>
        <div class="hidden-fish-mark">?</div>
        <strong>尚未揭曉</strong>${hiddenHintMarkup(me)}
        <span class="hint-chip">逐階段提示</span>
      </article>
    </div>
  </section>
  <section class="scan-progress-panel">
    <div class="progress-title"><div><b>情報卡掃描進度</b><small>辨識登記與符合驗證分開計算</small></div><strong>${scanned} / 5</strong></div>
    <div class="progress"><i style="width:${Math.min(100,scanned/5*100)}%"></i></div>
    <div class="scan-stats"><span>已掃描登記 <b>${scanned}/5</b></span><span>符合主要魚 <b>${validated}/5</b></span></div>
    <div class="type-progress">
      <span>食物 <b>${categoryCount.FOOD}/2</b></span><span>外觀 <b>${categoryCount.APP}/2</b></span><span>棲地 <b>${categoryCount.HAB}/1</b></span>
    </div>
    <button class="btn btn-dark scan-cta" onclick="setScreen('scan')">📷 開始掃描情報卡</button>
  </section>
  <div class="section-head"><h2>遊戲行動</h2><small>依照回合規則操作</small></div>
  <div class="action-grid">
    <button class="action-card" onclick="drawCard()" ${!myTurn||me.cards.length>=5||!state.deck.length?'disabled':''}><span>🃏</span><b>抽取情報卡</b><small>從公共卡池抽取</small></button>
    <button class="action-card" onclick="openSwap()" ${!myTurn||me.swaps>=2?'disabled':''}><span>🔄</span><b>交換情報卡</b><small>每局最多主動 2 次</small></button>
    <button class="action-card" onclick="replaceCard()" ${!myTurn||me.replaced?'disabled':''}><span>♻️</span><b>替換情報卡</b><small>更換不需要的線索</small></button>
    <button class="action-card" onclick="openGuess()"><span>🔍</span><b>提交魚種猜測</b><small>A 猜自己／B 猜其他玩家</small></button>
  </div>
  <div class="section-head"><h2>雙重勝利路線</h2><small>任一路線先完成即可獲勝</small></div>
  <div class="route-summary"><b>路線 A｜完成自己的魚類任務</b><p>收集並驗證符合主要魚的 5 張情報卡：食物 2 張、外觀 2 張、棲地 1 張，並猜中自己的隱藏魚。</p><small>隱藏魚猜測 ${me.guessesA||0}/2 次</small></div>
  <div class="route-summary"><b>路線 B｜猜中其他玩家的兩條魚</b><p>選定同一位其他玩家，在最多 3 次猜測內猜中對方的主要魚與隱藏魚。</p><small>已使用 ${me.routeB?.length||0}/3 次</small></div>
  <div class="section-head"><h2>公開情報桌</h2><small>${state.players.reduce((n,x)=>n+(x.scannedCards||[]).length,0)} 張已掃描</small></div>
  ${publicCards()}
  <div class="muted-note">掃描進度代表卡片已成功辨識並登記；「符合主要魚」是另一個判定。共用食物／棲地卡的魚種對照尚未完整提供，因此目前這兩類會顯示「待確認」，不會誤判為符合或不符合。</div>`;
}
function cardsPage(){
 const p=state.players[state.me],scanned=p.scannedCards||[],valid=p.validatedCards||[];
 app.innerHTML=`<div class="eyebrow">MY SCANNED CLUES</div><h1 class="page-title">我的情報卡</h1><p class="sub">掃描後會先登記卡片，再比對是否符合你的主要魚。</p>
 <div class="scan-progress-panel"><div class="progress-title"><b>掃描登記進度</b><strong>${scanned.length}/5</strong></div><div class="progress"><i style="width:${Math.min(100,scanned.length/5*100)}%"></i></div><div class="scan-stats"><span>已登記 <b>${scanned.length}</b></span><span>符合主要魚 <b>${valid.length}</b></span></div></div>
 ${scanned.length?`<div class="card-grid">${scanned.map(c=>`<article class="clue-card"><span class="kind">${esc(c.categoryName)} · ${esc(c.cardId)}</span><h3>${esc(c.title)}</h3><p>${esc(c.resultText||'已辨識並登記')}</p><span class="match-pill ${c.matchStatus}">${c.matchStatus==='match'?'✓ 符合主要魚':c.matchStatus==='mismatch'?'✕ 不符合主要魚':'? 待確認適用魚種'}</span></article>`).join('')}</div>`:'<div class="panel empty">尚未掃描情報卡，請按下方按鈕開始。</div>'}
 <button class="btn btn-dark" style="width:100%;margin-top:16px" onclick="setScreen('scan')">📷 掃描下一張情報卡</button>
 <div class="muted-note">同一張實體卡重複掃描不會重複計算。辨識成功不等於情報符合；只有對照資料明確的卡片才會判定通過。</div>`;
}
function playersPage(){app.innerHTML=`<div class="eyebrow">PLAYERS</div><h1 class="page-title">玩家資訊</h1><p class="sub">觀察場上公開卡牌與玩家行動，推理其他玩家的魚種資訊。</p><div class="panel player-list">${state.players.map((p,i)=>`<div class="player-row"><div class="avatar">${p.name.slice(0,1)}</div><div><strong>${esc(p.name)}</strong><small>情報卡 ${p.cards.length} 張 · 交換 ${p.swaps}/2 次 · 路線 B 猜測 ${p.routeB.length}/3 次</small></div>${i===state.turn%state.players.length?'<span class="tag gold">行動中</span>':''}</div>`).join('')}</div><div class="section-head"><h2>最近行動</h2><small>公開紀錄</small></div><div class="panel">${state.history.length?state.history.slice(-8).reverse().map(x=>`<p style="font-size:11px;margin:7px 0">• ${esc(x)}</p>`).join(''):'<div class="empty">尚無行動紀錄</div>'}</div>`}
function mePage(){let p=getActivePlayer()||{},m=getPlayerMainFish(p);app.innerHTML=`<div class="eyebrow">MY FIELD NOTES</div><h1 class="page-title">我的魚類任務</h1><p class="sub">主要魚是你的情報蒐集目標；隱藏魚需要依提示自行推理。</p><div class="target-fish-grid"><article class="target-fish-card main-fish main-fish-text-only"><div class="target-label">主要魚</div><strong>${m?m.name:'主要魚資料尚未設定'}</strong></article><article class="target-fish-card hidden-fish"><div class="target-label">隱藏魚</div><div class="hidden-fish-mark">?</div><strong>尚未揭曉</strong>${hiddenHintMarkup(p)}</article></div><div class="panel"><div class="info-grid"><div class="info-tile"><small>掃描登記</small><b>${(p.scannedCards||[]).length}/5</b></div><div class="info-tile"><small>符合主要魚</small><b>${(p.validatedCards||[]).length}/5</b></div><div class="info-tile"><small>路線 A 猜測</small><b>${p.guessesA||0}/2 次</b></div><div class="info-tile"><small>路線 B 猜測</small><b>${p.routeB?.length||0}/3 次</b></div></div></div><button class="btn btn-outline" style="width:100%" onclick="switchPlayer((state.me+1)%state.players.length)">切換本機測試玩家</button><div class="muted-note">正式多人版本需將主要魚、隱藏魚與提示存放在玩家私人資料中，不能公開給其他玩家讀取。</div>`}
function publicCards(){let all=state.players.flatMap((p,i)=>(p.scannedCards||[]).map(c=>({...c,owner:p.name})));if(!all.length)return '<div class="panel empty">尚無已掃描的公開情報卡。</div>';return `<div class="card-grid">${all.map(c=>`<div class="clue-card"><span class="kind">${esc(c.categoryName)} · ${esc(c.cardId)}</span><h3>${esc(c.title)}</h3><p>${esc(c.resultText||'已辨識')}</p><small style="color:var(--teal)">持有者：${esc(c.owner)}</small><span class="match-pill ${c.matchStatus}">${c.matchStatus==='match'?'符合':c.matchStatus==='mismatch'?'不符合':'待確認'}</span></div>`).join('')}</div>`}
function requireTurn(){if(state.turn%state.players.length!==state.me){toast('請先切換至現在輪到');return false}return true}
function finishAction(msg){state.history.push(msg);state.turn++;checkWinners();if(!state.winner)render()}
function drawCard(){if(!requireTurn())return;let p=state.players[state.me];if(p.cards.length>=5)return toast('最多持有 5 張情報卡');if(!state.deck.length){state.deck=state.discard.splice(0).map(c=>({...c,verified:false,owner:null}));if(!state.deck.length)return toast('牌堆已空，沒有可抽取的卡牌')}let c=state.deck.splice(Math.floor(Math.random()*state.deck.length),1)[0];c.owner=state.me;p.cards.push(c);finishAction(`${p.name} 抽取了 ${c.id}（${c.type}）`)}
function openSwap(){if(!requireTurn())return;let p=state.players[state.me];if(p.swaps>=2)return toast('每局最多發起 2 次交換');if(!p.cards.length)return toast('你目前沒有卡牌可以交換');modal(`<h2>交換卡片</h2><p>選擇一位玩家，雙方各交出 1 張卡。被指定者自行選擇交出的卡。</p><label class="field"><span>交換對象</span><select id="swapPlayer">${state.players.map((x,i)=>i!==state.me?`<option value="${i}">${esc(x.name)}（${x.cards.length} 張）</option>`:'').join('')}</select></label><button class="btn btn-dark" style="width:100%" onclick="selectSwapTarget()">下一步</button>`)}
function selectSwapTarget(){let t=+document.getElementById('swapPlayer').value;closeModal();if(!state.players[t].cards.length)return toast('對方沒有情報卡可以交換');state.swapTarget=t;modal(`<h2>選擇你要交出的卡</h2><p>先選擇自己要交出的 1 張情報卡。</p>${state.players[state.me].cards.map((c,i)=>`<button class="btn btn-outline" style="width:100%;margin:4px 0" onclick="swapMyCard(${i})">${c.id}｜${c.type}</button>`).join('')}`)}
function swapMyCard(i){let p=state.players[state.me],q=state.players[state.swapTarget];if(!q||!q.cards.length)return toast('交換對象目前沒有可交換的卡牌');state.pendingSwapCard=i;modal(`<h2>請 ${esc(q.name)} 選擇交出的卡</h2><p>依企劃規則，由被指定的玩家自行選擇 1 張卡牌。</p>${q.cards.map((c,j)=>`<button class="btn btn-outline" style="width:100%;margin:4px 0" onclick="completeSwap(${j})">${c.id}｜${c.type}</button>`).join('')}`)}
function completeSwap(targetCardIndex){let p=state.players[state.me],q=state.players[state.swapTarget];const ownCard=p.cards.splice(state.pendingSwapCard,1)[0];const targetCard=q.cards.splice(targetCardIndex,1)[0];ownCard.owner=state.swapTarget;targetCard.owner=state.me;p.cards.push(targetCard);q.cards.push(ownCard);p.swaps++;state.pendingSwapCard=null;state.swapTarget=null;closeModal();finishAction(`${p.name} 與 ${q.name} 完成情報卡交換`)}
function replaceCard(){if(!requireTurn())return;let p=state.players[state.me];if(p.replaced)return toast('每局只能替換一次');if(!p.cards.length)return toast('沒有卡牌可替換');if(!state.deck.length)return toast('牌堆已空');modal(`<h2>換一張卡</h2><p>選擇一張要丟棄的卡牌，接著抽取一張新卡。</p>${p.cards.map((c,i)=>`<button class="btn btn-outline" style="width:100%;margin:4px 0" onclick="doReplace(${i})">${c.id}｜${c.type}</button>`).join('')}`)}
function doReplace(i){let p=state.players[state.me],old=p.cards.splice(i,1)[0];state.discard.push(old);let c=state.deck.splice(Math.floor(Math.random()*state.deck.length),1)[0];c.owner=state.me;p.cards.push(c);p.replaced=true;closeModal();finishAction(`${p.name} 替換了一張情報卡`)}
function openGuess(){modal(`<h2>選擇推理路線</h2><p>猜測可在任何玩家回合隨時提交，不占用抽卡、交換或替換行動。</p><button class="btn btn-dark" style="width:100%;margin:5px 0" onclick="closeModal();guessA()">路線 A｜猜自己的隱藏魚</button><button class="btn btn-soft" style="width:100%;margin:5px 0" onclick="closeModal();guessB()">路線 B｜鎖定一位玩家猜兩種魚</button>`)}
function fishOptions(){return FISH.map(f=>`<option value="${f.id}">${f.name}</option>`).join('')}
function guessA(){let p=state.players[state.me];if(p.guessedHidden)return toast('你已經猜中自己的隱藏魚');if(p.guessesA>=2)return toast('路線 A 已用完 2 次猜測');modal(`<h2>路線 A｜猜自己的隱藏魚</h2><p>你的隱藏魚提示：</p>${hiddenHintMarkup(p)}<p class="muted-note">剩餘猜測：${2-p.guessesA} 次。提交後不會消耗回合行動。</p><label class="field"><span>選擇魚種</span><select id="guessFish">${fishOptions()}</select></label><button class="btn btn-dark" style="width:100%" onclick="submitGuessA()">確認並提交</button>`)}
function submitGuessA(){let p=state.players[state.me],f=document.getElementById('guessFish').value;p.guessesA++;let ok=f===p.hidden;if(ok)p.guessedHidden=true;closeModal();state.history.push(`${p.name} 提交路線 A 猜測：${ok?'答對':'答錯'}`);toast(ok?'答對了！已完成 A 路線隱藏魚推理':'猜錯了，已消耗一次 A 路線機會');checkWinners();if(!state.winner)render()}
function guessB(){let p=state.players[state.me];if(p.routeB.length>=3)return toast('路線 B 已用完 3 次猜測');if(p.bMainCorrect&&p.bHiddenCorrect)return toast('你已完成 B 路線');let targetOptions=state.players.map((x,i)=>i!==state.me?`<option value="${i}" ${p.bTarget===i?'selected':''}>${esc(x.name)}</option>`:'').join('');let targetControl=p.bTarget===null?`<label class="field"><span>選定目標玩家（選定後不可更換）</span><select id="targetPlayer">${targetOptions}</select></label>`:`<div class="muted-note">已鎖定目標：${esc(state.players[p.bTarget].name)}（本局不可更換）</div>`;let fields=`${p.bMainCorrect?'':`<option value="main">主要魚</option>`}${p.bHiddenCorrect?'':`<option value="hidden">隱藏魚</option>`}`;modal(`<h2>路線 B｜推理同一位玩家</h2><p>在最多 3 次提交內，猜中同一位玩家的主要魚與隱藏魚。</p>${targetControl}<label class="field"><span>本次猜測欄位</span><select id="targetField">${fields}</select></label><label class="field"><span>猜測魚種</span><select id="guessFish">${fishOptions()}</select></label><p class="muted-note">已使用 ${p.routeB.length}/3 次。每次提交只猜一個欄位；可在同一回合連續提交。</p><button class="btn btn-dark" style="width:100%" onclick="submitGuessB()">確認並提交</button>`)}
function submitGuessB(){let p=state.players[state.me],t=p.bTarget===null?+document.getElementById('targetPlayer').value:p.bTarget,field=document.getElementById('targetField').value,f=document.getElementById('guessFish').value;if(p.routeB.length>=3)return toast('路線 B 已用完 3 次猜測');if(p.bTarget===null)p.bTarget=t;let ok=state.players[t][field]===f;p.routeB.push({target:t,field,guess:f,ok});if(ok){if(field==='main')p.bMainCorrect=true;else p.bHiddenCorrect=true;}closeModal();state.history.push(`${p.name} 猜測 ${state.players[t].name} 的${field==='main'?'主要魚':'隱藏魚'}：${ok?'答對':'答錯'}`);toast(ok?'答對了！':'答錯了，已消耗一次 B 路線機會');checkWinners();if(!state.winner)render()}
function checkWinners(){for(let i=0;i<state.players.length;i++){let p=state.players[i];const verifiedCards=p.validatedCards||[];const counts={FOOD:0,APP:0,HAB:0};verifiedCards.forEach(c=>{if(counts[c.category]!==undefined)counts[c.category]++});const hasRequiredTypes=counts.FOOD>=2&&counts.APP>=2&&counts.HAB>=1;if(p.guessedHidden&&verifiedCards.length>=5&&hasRequiredTypes){state.winner={index:i,route:'A'};setScreen('result');return}if(p.bMainCorrect&&p.bHiddenCorrect){state.winner={index:i,route:'B',target:p.bTarget};setScreen('result');return}}}
function switchPlayer(i){state.me=i;toast(`已切換為 ${state.players[i].name} 的本機操作身分`);render()}
function showMyInfo(){let p=state.players[state.me];modal(`<h2>${esc(p.name)}｜個人身分</h2><div class="info-grid"><div class="info-tile"><small>主要魚（本人可見）</small><b>${FISH.find(f=>f.id===p.main).name}</b></div><div class="info-tile"><small>隱藏魚</small><b>尚未揭曉</b></div></div><p>隱藏魚模糊線索：${p.hint}</p><p>路線 A 猜測：${p.guessesA} / 2 次；路線 B：${p.routeB.length} / 3 次（同一目標玩家）</p><button class="btn btn-dark" style="width:100%" onclick="closeModal()">關閉</button>`)}
function scan(){
 const p=state.players[state.me];
 app.innerHTML=`<div class="eyebrow">AR CARD VERIFICATION</div><h1 class="page-title">掃描情報卡</h1><p class="sub">將直式情報卡放入掃描框。系統會先辨識卡片，再比對你的主要魚。</p>
 <div class="scanner-card"><div class="scanner-top"><div><b>AR 影像辨識</b><small>對準卡片，等待辨識成功</small></div><span class="scanner-live"><i></i> LIVE SCAN</span></div>
 <div class="camera-stage"><div class="mindar-host" id="mindarHost"></div><div class="camera-placeholder" id="mindarPlaceholder"><div class="camera-placeholder-icon">📷</div><b>準備開始掃描</b><small>請允許相機權限，並將直式情報卡完整放入框線內</small></div><div class="scan-guide"><span></span><span></span><span></span><span></span><em>請將 63 × 88 mm 卡片對準此框</em></div><div class="mindar-info-panel" id="mindarInfoPanel"><span class="mindar-info-kicker">CARD RECOGNIZED</span><strong class="mindar-info-species" id="mindarInfoSpecies"></strong><span class="mindar-info-title" id="mindarInfoTitle"></span><span class="mindar-info-category" id="mindarInfoCategory"></span><p class="mindar-info-description" id="mindarInfoDescription"></p><small id="mindarInfoId"></small></div></div>
 <div class="scanner-status"><i class="status-dot"></i><span id="mindarStatus">尚未啟動相機</span></div><div class="detection-result"><small>辨識狀態</small><b id="mindarDetection">尚未辨識卡片</b><p id="mindarMappingNote">辨識成功後會顯示這張情報是否符合你的主要魚。</p></div>
 <div id="scanMatchFeedback" class="scan-match-feedback" hidden></div>
 <div class="scanner-actions"><button class="btn btn-dark" id="startMindARBtn" onclick="startMindARScanner()">啟動相機掃描</button><button class="btn btn-outline" id="stopMindARBtn" onclick="stopMindARScanner()" style="display:none">停止掃描</button></div></div>
 <div class="scan-progress-panel"><div class="progress-title"><b>本局掃描進度</b><strong>${(p.scannedCards||[]).length}/5</strong></div><div class="progress"><i style="width:${Math.min(100,(p.scannedCards||[]).length/5*100)}%"></i></div><div class="scan-stats"><span>已登記 ${(p.scannedCards||[]).length}/5</span><span>符合主要魚 ${(p.validatedCards||[]).length}/5</span></div></div>
 <button class="btn btn-outline" style="width:100%" onclick="stopMindARScanner?.();setScreen('game')">返回遊戲</button>
 <div class="muted-note">辨識到卡片後，畫面會分成三種結果：符合主要魚、不符合主要魚、尚待建立對照。食物、棲息地與外觀情報會依卡牌資料庫中的適用魚種清單進行比對。</div>`;
}
function canonicalFishName(value){
 if(value==null)return '';
 if(typeof value==='object'){
  for(const key of ['id','fishId','mainFishId','name','fishName','mainFishName','value','label']){
   if(value[key]!=null && value[key]!=='' ){const found=canonicalFishName(value[key]);if(found)return found;}
  }
  return '';
 }
 const raw=String(value).trim().replace(/[\s　]/g,'');
 const aliases={goby:'明潭吻鰕虎', '明潭吻鰕虎':'明潭吻鰕虎', flower:'苦花','苦花':'苦花',minnow:'溪哥','溪哥':'溪哥','粗首鱲':'溪哥'};
 return aliases[raw]||'';
}
// 統一玩家主要魚資料來源：掃描頁與「我的魚」頁都使用同一位玩家、同一個欄位。
function getActivePlayer(){
 if(!Array.isArray(state.players)||!state.players.length)return null;
 const index=Number.isInteger(state.me)?state.me:0;
 return state.players[index]||null;
}
function getPlayerMainFish(player){
 if(!player)return null;
 const candidates=[player.main,player.mainFish,player.primaryFish,player.mainFishId,player.mainFishName,player.fish,player.fishId,player.selectedFish];
 for(const candidate of candidates){
  const name=canonicalFishName(candidate);
  if(name){
   const fish=FISH.find(item=>item.name===name);
   if(fish){player.main=fish.id;return fish;}
  }
 }
 return null;
}
window.onMindARCardFound=async function(scannedCard){
 const p=getActivePlayer();if(!p)return;
 p.scannedCards=p.scannedCards||[];p.validatedCards=p.validatedCards||[];
 const box=document.getElementById('scanMatchFeedback');if(!box)return;
 const card=(CARD_CATALOG||[]).find(c=>c.cardId===scannedCard.cardId)||scannedCard;
 const existing=p.scannedCards.find(x=>x.cardId===card.cardId);
 if(existing){box.hidden=false;box.className='scan-match-feedback pending';box.innerHTML=`<b>這張卡已經掃描過囉</b><p>${esc(card.cardId)} 不會重複計算，請掃描另一張情報卡。</p>`;return;}
 if(p.scannedCards.length>=5){box.hidden=false;box.className='scan-match-feedback pending';box.innerHTML='<b>已完成 5 張掃描登記</b><p>目前已達本局掃描張數上限。</p>';return;}
 const mainFish=getPlayerMainFish(p);
 const main=mainFish?mainFish.name:'';
 const rawCompatible=Array.isArray(card.compatibleFish)?card.compatibleFish:(card.compatibleFish?[card.compatibleFish]:(card.fishSpecies?[card.fishSpecies]:[]));
 const compatibleFish=[...new Set(rawCompatible.map(canonicalFishName).filter(Boolean))];
 let matchStatus='pending',resultText='已成功辨識卡片，但此卡尚未建立適用魚種對照。';
 if(main && compatibleFish.length){
  matchStatus=compatibleFish.includes(main)?'match':'mismatch';
  resultText=matchStatus==='match'?`這張${card.categoryName||'情報卡'}「${card.title||card.cardId}」適用於${compatibleFish.join('、')}，符合你的主要魚「${main}」。`:`這張${card.categoryName||'情報卡'}「${card.title||card.cardId}」適用於${compatibleFish.join('、')}，不符合你的主要魚「${main}」。`;
 }else if(!main){resultText='目前讀取不到你的主要魚資料，請返回遊戲重新確認玩家身分後再掃描。';}
 const record={cardId:card.cardId,category:card.category,categoryName:card.categoryName,title:card.title,fishSpecies:compatibleFish.join('、')||null,compatibleFish,mainFish:main||null,matchStatus,resultText,scannedAt:Date.now()};
 p.scannedCards.push(record);if(matchStatus==='match')p.validatedCards.push(record);
 box.hidden=false;box.className=`scan-match-feedback ${matchStatus}`;
 const headline=matchStatus==='match'?'✓ 情報吻合！':matchStatus==='mismatch'?'✕ 情報不符':'? 已辨識，適用魚種待確認';
 box.innerHTML=`<b>${headline}</b><p>${esc(resultText)}</p><small>卡片 ${esc(card.cardId||'未知')} · ${esc(card.categoryName||'情報卡')}</small>`;
 const note=document.getElementById('mindarMappingNote');if(note)note.textContent=`已登記 ${p.scannedCards.length}/5 張；符合主要魚 ${p.validatedCards.length}/5 張。`;
 toast(matchStatus==='match'?'情報吻合，已加入有效情報！':matchStatus==='mismatch'?'辨識成功，但不符合主要魚':'辨識成功，仍需確認適用魚種');
};
function manualScan(){let id=document.getElementById('cardId')?.value.trim().toUpperCase();if(!id)return toast('請輸入卡牌編號');toast(`已讀取卡牌編號 ${id}（測試）`)}
function result(){let w=state.winner,p=state.players[w.index];app.innerHTML=`<div class="winner"><div class="cup">🏆</div><div class="eyebrow" style="color:#c7e0d2">GAME COMPLETE</div><h2>${esc(p.name)} 獲勝！</h2><p>成功完成路線 ${w.route}，成為本場《溪影尋蹤》的推理贏家。</p><div style="font-size:12px;color:#e5f0e8;margin:20px 0">${w.route==='A'?'情報收集＋自我推理':'觀察他人＋推理猜測'}</div></div><div class="section-head"><h2>本場玩家</h2><small>GAME SUMMARY</small></div><div class="panel player-list">${state.players.map((x,i)=>`<div class="player-row"><div class="avatar">${x.name.slice(0,1)}</div><div><strong>${esc(x.name)}</strong><small>持有 ${x.cards.length} 張情報卡</small></div>${i===w.index?'<span class="tag gold">WINNER</span>':''}</div>`).join('')}</div><button class="btn btn-dark" style="width:100%" onclick="setScreen('home')">返回首頁</button><button class="btn btn-outline" style="width:100%;margin-top:9px" onclick="replay()">再玩一場</button>`}
function replay(){state.players=state.players.map((p,i)=>({name:p.name,host:i===0,cards:[],main:null,hidden:null,hint:'',guessesA:0,guessedHidden:false,routeB:[],bTarget:null,bMainCorrect:false,bHiddenCorrect:false,swaps:0,replaced:false}));state.me=0;setScreen('lobby')}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
render();
