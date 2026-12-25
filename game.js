(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const MATERIALS = [
    { at: 1, name: 'Brique tendre', next: 'Béton armé', color: '#bd7050', dark: '#814638', toughness: 1 },
    { at: 5, name: 'Béton armé', next: 'Acier riveté', color: '#89969a', dark: '#596568', toughness: 1.7 },
    { at: 10, name: 'Acier riveté', next: 'Obsidienne', color: '#85809b', dark: '#514e65', toughness: 2.9 },
    { at: 16, name: 'Obsidienne', next: 'Titane cosmique', color: '#a177b9', dark: '#614d75', toughness: 5.2 },
    { at: 23, name: 'Titane cosmique', next: 'Mur dimensionnel', color: '#6bb9c2', dark: '#38747e', toughness: 9.5 },
    { at: 31, name: 'Mur dimensionnel', next: 'Le mur final', color: '#dc8c59', dark: '#915438', toughness: 18 }
  ];
  const TOOLS = [
    { id: 'fists', name: 'Poings nus', icon: '✊', cost: 0, dmg: 1, dps: 0, desc: 'Le courage compense le manque de gants.' },
    { id: 'spoon', name: 'Cuillère', icon: '🥄', cost: 14, dmg: 3, dps: 0, desc: 'Pas conçue pour ça. C’est parfait.' },
    { id: 'helmet', name: 'Casque bélier', icon: '⛑️', cost: 55, dmg: 7, dps: 0.6, desc: 'Tête dure, mur bientôt mou.' },
    { id: 'sledge', name: 'Masse géante', icon: '🔨', cost: 180, dmg: 22, dps: 2, desc: 'La vieille école, en beaucoup trop lourd.' },
    { id: 'jackhammer', name: 'Marteau-piqueur', icon: '⚙️', cost: 620, dmg: 58, dps: 12, desc: 'Ça vibre jusque dans les chaussettes.' },
    { id: 'dynamite', name: 'Dynamite', icon: '🧨', cost: 2100, dmg: 170, dps: 38, desc: 'Une petite mèche, un grand sourire.' },
    { id: 'cannon', name: 'Canon à briques', icon: '💥', cost: 7200, dmg: 510, dps: 135, desc: 'Il tire des boulets. De briques.' },
    { id: 'excavator', name: 'Mini-pelleteuse', icon: '🚜', cost: 25000, dmg: 1550, dps: 440, desc: 'Le bras mécanique ne connaît pas la fatigue.' },
    { id: 'wrecking', name: 'Boule de démolition', icon: '🔩', cost: 90000, dmg: 4800, dps: 1600, desc: 'Swingue, swingue, tout s’écroule.' },
    { id: 'crane', name: 'Grue colossale', icon: '🏗️', cost: 360000, dmg: 16500, dps: 5800, desc: 'Une grue. Une chaîne. Plus de mur.' },
    { id: 'meteor', name: 'Météorite privée', icon: '☄️', cost: 1800000, dmg: 72000, dps: 26000, desc: 'Livraison express depuis l’espace.' },
    { id: 'laser', name: 'Rayon déconstructeur', icon: '🌠', cost: 9000000, dmg: 360000, dps: 145000, desc: 'Le mur a été désinstallé.' }
  ];
  const TALENTS = [
    { id: 'might', name: 'Bras de démolisseur', icon: '✊', desc: '+20% de dégâts par niveau.', cost: 35, max: 10 },
    { id: 'salvage', name: 'Œil de récupérateur', icon: '◈', desc: '+18% de ferraille gagnée.', cost: 45, max: 10 },
    { id: 'rhythm', name: 'Bon tempo', icon: '↯', desc: '+15% de vitesse automatique.', cost: 60, max: 8 },
    { id: 'lucky', name: 'Coup de bol', icon: '✧', desc: '+2% de chance de coup critique.', cost: 85, max: 10 }
  ];
  const PERKS = [
    { id: 'legacyMight', name: 'Bras légendaires', icon: '✊', desc: '+12% de dégâts de départ par rang.', cost: 2, max: 10 },
    { id: 'legacyCoins', name: 'Contrats hérités', icon: '◈', desc: '+15% de ferraille permanente par rang.', cost: 3, max: 10 },
    { id: 'legacyStart', name: 'Caisse à outils', icon: '▦', desc: 'Départ avec +1 outil déjà débloqué.', cost: 5, max: 5 }
  ];
  const defaults = () => ({ round: 1, coins: 0, owned: ['fists'], equipped: 'fists', talents: { might: 0, salvage: 0, rhythm: 0, lucky: 0 }, tokens: 0, perks: { legacyMight: 0, legacyCoins: 0, legacyStart: 0 }, profession: 'demolisseur', bestRound: 1, totalHits: 0, totalBricks: 0, wallsCleared: 0, contract: 0, sound: true });
  let state = defaults();
  try { const saved = JSON.parse(localStorage.getItem('brique-par-brique-v1')); if (saved) state = { ...defaults(), ...saved, talents: { ...defaults().talents, ...saved.talents }, perks: { ...defaults().perks, ...saved.perks } }; } catch (_) {}
  let wallMax = 12, wallHp = 12, wallDamage = 0, lastTime = 0, autoTick = 0, toastTimer, audioCtx;
  let bricks = [], debris = [], sparks = [], avatarSwing = 0, ballSwing = 0, hitTotal = 0;
  let wallLayout = { left: 648 - 275 / 2, top: 400 - 74, wallW: 275, wallH: 74 };
  const canvas = $('#game-canvas'); const ctx = canvas.getContext('2d');
  const materialFor = (round) => [...MATERIALS].reverse().find(m => round >= m.at) || MATERIALS[0];
  const fmt = n => {
    if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
    return Math.floor(n).toLocaleString('fr-FR');
  };
  const currentTool = () => TOOLS.find(t => t.id === state.equipped) || TOOLS[0];
  const professionMultiplier = () => state.profession === 'demolisseur' ? 1.2 : 1;
  const damageMultiplier = () => professionMultiplier() * (1 + state.talents.might * .2) * (1 + state.perks.legacyMight * .12);
  const coinMultiplier = () => (state.profession === 'ingenieur' ? 1.2 : 1) * (1 + state.talents.salvage * .18) * (1 + state.perks.legacyCoins * .15);
  const tokenMultiplier = () => state.profession === 'geologue' ? 1.2 : 1;
  const hitDamage = () => currentTool().dmg * damageMultiplier();
  const autoDps = () => currentTool().dps * damageMultiplier() * (1 + state.talents.rhythm * .15);
  const getRank = () => state.round >= 25 ? 'LÉGENDE DU BÉTON' : state.round >= 16 ? 'MAÎTRE D’ŒUVRE' : state.round >= 10 ? 'CHEF DE CHANTIER' : state.round >= 5 ? 'CONTREMAÎTRE' : state.round >= 2 ? 'OUVRIER QUALIFIÉ' : 'APPRENTI';
  function initWall() {
    const material = materialFor(state.round);
    wallMax = Math.max(12, Math.round(12 * Math.pow(1.34, state.round - 1) * material.toughness));
    wallHp = wallMax; wallDamage = 0;

    // Le mur grandit à chaque manche : 12 briques au départ, jusqu'à environ 150.
    const cols = Math.min(12, 6 + Math.floor((state.round - 1) / 3));
    const rows = Math.min(13, 2 + Math.floor((state.round - 1) / 2));
    const count = cols * rows;
    const wallW = Math.min(520, 275 + (state.round - 1) * 12);
    const wallH = Math.min(310, 74 + (state.round - 1) * 10);
    const left = 648 - wallW / 2;
    const top = 400 - wallH;
    const gap = 3;
    const bw = (wallW - gap * (cols - 1)) / cols;
    const bh = (wallH - gap * (rows - 1)) / rows;

    bricks = [];
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / cols), col = i % cols;
      const stagger = row % 2 ? bw * .18 : 0;
      bricks.push({
        id: i,
        x: left + col * (bw + gap) + stagger,
        y: top + row * (bh + gap),
        w: bw,
        h: bh,
        hp: wallMax / count,
        maxHp: wallMax / count,
        alive: true,
        crack: 0
      });
    }
    wallLayout = { left, top, wallW, wallH };
    render();
  }
  function save() { try { localStorage.setItem('brique-par-brique-v1', JSON.stringify(state)); } catch (_) {} }
  function notify(message) { const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1700); }
  function playSound(freq = 110, duration = .08, type = 'square') {
    if (!state.sound) return;
    try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = type; o.frequency.value = freq; g.gain.value = .045; g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + duration); o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + duration); } catch (_) {}
  }
  function playToolSound() {
    const id = state.equipped;
    const sounds = {
      fists:[105,.09,'square'], spoon:[260,.055,'triangle'], helmet:[82,.12,'square'],
      sledge:[68,.16,'sawtooth'], jackhammer:[38,.13,'square'], dynamite:[520,.13,'sawtooth'],
      cannon:[48,.2,'square'], excavator:[72,.18,'triangle'], wrecking:[58,.22,'square'],
      crane:[130,.16,'triangle'], meteor:[45,.28,'sawtooth'], laser:[720,.12,'sine']
    };
    const s = sounds[id] || sounds.fists;
    playSound(s[0] + Math.random()*25, s[1], s[2]);
    if (id === 'dynamite' || id === 'cannon' || id === 'meteor') playSound(s[0]*.5,.16,'triangle');
  }
  function damageWall(amount, manual = false, x = 680, y = 290) {
    if (wallHp <= 0) return;
    const hit = Math.min(wallHp, amount); wallHp -= hit; wallDamage += hit; hitTotal++;
    if (manual) { state.totalHits++; triggerAttackAnimation(); playToolSound(); }
    else { triggerAttackAnimation(); playToolSound(); }
    let left = hit;
    const ordered = [...bricks].filter(b => b.alive).sort((a,b) => Math.hypot(a.x-x,b.y-y)-Math.hypot(b.x-x,b.y-y));
    for (const brick of ordered) {
      if (left <= 0) break;
      const take = Math.min(left, brick.hp); brick.hp -= take; left -= take; brick.crack = 1 - brick.hp / brick.maxHp;
      if (brick.hp <= .001) {
        brick.alive = false; state.totalBricks++;
        const mat = materialFor(state.round);
        for (let shard = 0; shard < 5; shard++) {
          const size = 7 + Math.random()*9;
          debris.push({ x: brick.x + brick.w*(.15 + Math.random()*.7), y: brick.y + brick.h*(.15 + Math.random()*.7), w: size, h: size*(.55 + Math.random()*.7), vx: (Math.random()-.5)*7 + (brick.x-x)*.012, vy: -3 - Math.random()*5, rot: Math.random()*1.4, vr: (Math.random()-.5)*.28, life: 2 + Math.random()*1.8, bounced: false, color: shard % 3 ? mat.color : mat.dark, dark: mat.dark });
        }
        for (let dust = 0; dust < 7; dust++) sparks.push({ x: brick.x + brick.w/2, y: brick.y + brick.h/2, vx: (Math.random()-.5)*5.5, vy: -1-Math.random()*4, life: .35+Math.random()*.55, dust: true });
      }
    }
    for (let i=0;i<8;i++) sparks.push({x,y,vx:(Math.random()-.5)*6,vy:(Math.random()-.7)*6,life:.25+Math.random()*.3});
    const earned = Math.max(.25, hit) * coinMultiplier() * (materialFor(state.round).toughness > 1 ? Math.sqrt(materialFor(state.round).toughness) : 1);
    state.coins += earned;
    $('#coins').textContent = fmt(state.coins); $('#game-coins').textContent = fmt(state.coins);
    $('#impact-label').textContent = `+${fmt(earned)} FERRAILLE`; $('#impact-label').classList.remove('show'); void $('#impact-label').offsetWidth; $('#impact-label').classList.add('show');
    if (wallHp <= .001) clearWall();
    updateUI(); render();
  }
  function triggerAttackAnimation() {
    avatarSwing = 1;
  }
  function clearWall() {
    wallHp = 0; state.wallsCleared++; state.contract = Math.min(3, state.contract + 1);
    const reward = Math.round((12 + state.round * 4) * coinMultiplier()); state.coins += reward;
    playSound(340, .22, 'triangle');
    notify(`MUR DÉMOLI ! +${fmt(reward)} ferraille`);
    state.round++; state.bestRound = Math.max(state.bestRound, state.round); initWall();
  }
  function smash() {
    const chance = Math.min(.35, state.talents.lucky * .02);
    const crit = Math.random() < chance;
    const damage = hitDamage() * (crit ? 3 : 1);
    damageWall(damage, true, 700 + (Math.random()-.5)*100, 300 + (Math.random()-.5)*60);
    if (crit) notify('COUP CRITIQUE ! ×3 dégâts');
    const btn = $('#smash-button'); btn.classList.add('punch'); setTimeout(() => btn.classList.remove('punch'), 100);
    if (hitDamage() > 6) { for(let i=0;i<4;i++) debris.push({x:700,y:300,w:6,h:6,vx:(Math.random()-.5)*8,vy:-3-Math.random()*4,rot:0,vr:.12,life:1.4,color:'#f3c06e',dark:'#b77542'}); }
  }
  function buyTool(id) {
    const tool = TOOLS.find(t => t.id === id); if (!tool) return;
    if (state.owned.includes(id)) { state.equipped = id; notify(`${tool.name} équipé !`); }
    else if (state.coins >= tool.cost) { state.coins -= tool.cost; state.owned.push(id); state.equipped = id; notify(`${tool.name} débloqué !`); }
    else { notify(`Il te manque ${fmt(tool.cost - state.coins)} ferraille.`); return; }
    playSound(400,.07,'triangle'); save(); renderAll();
  }
  function talentCost(talent) { return Math.ceil(talent.cost * Math.pow(1.72, state.talents[talent.id])); }
  function buyTalent(id) {
    const t = TALENTS.find(x=>x.id===id), level = state.talents[id]; if (!t || level >= t.max) return;
    const cost = talentCost(t); if (state.coins < cost) { notify('Pas assez de ferraille pour ce talent.'); return; }
    state.coins -= cost; state.talents[id]++; save(); playSound(440,.08,'triangle'); renderAll();
  }
  function ascendTokens() { return Math.floor(Math.pow(Math.max(0, state.round - 1), 1.18) / 2) * tokenMultiplier(); }
  function ascend() {
    const tokens = Math.floor(ascendTokens()); if (state.round < 10 || tokens < 1) return;
    const profession = state.profession; const keep = { tokens: state.tokens + tokens, perks: state.perks, profession, bestRound: state.bestRound, sound: state.sound };
    state = { ...defaults(), ...keep, owned: ['fists'], round: 1, coins: 0, talents: { might:0, salvage:0, rhythm:0, lucky:0 }, totalHits: 0, totalBricks: 0, wallsCleared: 0, contract: 0 };
    const extraTools = Math.min(state.perks.legacyStart, TOOLS.length-1); for (let i=1;i<=extraTools;i++) state.owned.push(TOOLS[i].id);
    state.equipped = extraTools ? TOOLS[extraTools].id : 'fists';
    initWall(); save(); renderAll(); notify(`ASCENSION ! +${tokens} jetons permanents`); playSound(560,.25,'triangle');
  }
  function buyPerk(id) {
    const perk = PERKS.find(p=>p.id===id), level=state.perks[id]; if(!perk || level>=perk.max) return;
    const cost = perk.cost * (level + 1); if(state.tokens < cost) { notify('Pas assez de jetons d’ascension.'); return; }
    state.tokens -= cost; state.perks[id]++; save(); renderAll(); notify(`${perk.name} amélioré !`);
  }
  function renderUI() {
    const material = materialFor(state.round), tool = currentTool();
    $('#coins').textContent = fmt(state.coins); $('#income-rate').textContent = fmt(autoDps() * coinMultiplier());
    $('#game-coins').textContent = fmt(state.coins); $('#game-income-rate').textContent = fmt(autoDps() * coinMultiplier());
    $('#wall-hp').textContent = fmt(Math.ceil(wallHp)); $('#wall-max').textContent = fmt(wallMax);
    $('#round-number').textContent = String(state.round).padStart(2,'0'); $('#wall-number').textContent = `#${String(state.round).padStart(3,'0')}`;
    $('#best-round').textContent = String(state.bestRound).padStart(2,'0'); $('#material-label').textContent = material.name; $('#material-tag').textContent = material.name;
    $('#rank-name').textContent = getRank(); $('#rank-level').textContent = String(Math.min(99,state.round)).padStart(2,'0');
    $('#tool-emoji').textContent = tool.icon; $('#tool-name').textContent = tool.name; $('#tool-power').textContent = `${fmt(hitDamage())} dégâts / coup${autoDps() ? ` · ${fmt(autoDps())}/s auto` : ''}`;
    const pct = wallMax ? Math.round(100 * (wallMax-wallHp)/wallMax) : 0;
    $('#health-bar').style.width = `${Math.max(0,100-pct)}%`; $('#round-progress').style.width = `${pct}%`; $('#progress-pct').textContent = `${pct}%`; $('#progress-damage').textContent = `${pct}%`;
    $('#progress-copy').textContent = `${fmt(Math.ceil(wallHp))} ${Math.ceil(wallHp) === 1 ? 'brique à casser' : 'briques à casser'}`;
    const next = MATERIALS.find(m=>m.at>state.round) || {name:'Le mur final'}; $('#next-material').textContent = next.name;
    $('#hits-count').textContent = fmt(state.totalHits); $('#bricks-count').textContent = fmt(state.totalBricks); $('#dps-count').textContent = fmt(autoDps());
    $('#contract-count').textContent = `${state.contract}/3`; $('#contract-bar').style.width = `${state.contract/3*100}%`;
    $('#contract-reward').textContent = fmt(Math.round(40*coinMultiplier())); $('#tools-count').textContent = state.owned.length;
    $('#token-count').textContent = fmt(state.tokens); $('#talent-points').textContent = fmt(state.coins);
    $('#token-preview').textContent = fmt(Math.floor(ascendTokens()));
    $('#ascend-button').disabled = state.round < 10 || ascendTokens() < 1;
    $('#ascension-condition').textContent = state.round < 10 ? `Atteins le mur 10 (mur actuel ${state.round})` : `${fmt(ascendTokens())} jetons · tu recommenceras au mur 1`;
    $('#profession-select').value = state.profession;
    const tips = ['Chaque mur est plus coriace que le précédent. Améliore ton matos !','Un bon coup au bon endroit… et quelques briques s’envolent.','Les talents renforcent aussi tes outils automatiques.','L’ascension efface le chantier, pas ton héritage.'];
    $('#tip-text').textContent = tips[Math.floor((state.round-1)/4)%tips.length];
    $('#sound-toggle').textContent = state.sound ? '♫' : '♪';
  }
  function renderTools() {
    $('#tool-list').innerHTML = TOOLS.map((tool,i)=>{
      const owned=state.owned.includes(tool.id), equipped=state.equipped===tool.id, affordable=state.coins>=tool.cost;
      return `<article class="tool-card ${equipped?'equipped':''} ${!owned&&!affordable?'locked':''}"><span class="tool-tier">T${String(i+1).padStart(2,'0')}</span><div class="tool-art">${tool.icon}</div><b class="tool-label">${tool.name}</b><span class="tool-desc">${tool.desc}</span><span class="tool-stat">${fmt(tool.dmg)} / coup${tool.dps?` · ${fmt(tool.dps)}/s`:''}</span><button class="${!owned?'buy':''}" data-tool="${tool.id}" ${equipped?'disabled':''}>${equipped?'ÉQUIPÉ':owned?'ÉQUIPER':`◈ ${fmt(tool.cost)}`}</button></article>`;
    }).join('');
    $('#tool-list').querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>buyTool(b.dataset.tool)));
  }
  function renderTalents() {
    $('#talent-grid').innerHTML = TALENTS.map(t=>{
      const level=state.talents[t.id], cost=talentCost(t), max=level>=t.max;
      return `<article class="talent-card"><h3>${t.icon} ${t.name}<span class="talent-level">${level}/${t.max}</span></h3><p>${t.desc}</p><button data-talent="${t.id}" ${max||state.coins<cost?'disabled':''}>${max?'MAXIMUM':`AMÉLIORER · ◈ ${fmt(cost)}`}</button></article>`;
    }).join('');
    $('#talent-grid').querySelectorAll('[data-talent]').forEach(b=>b.addEventListener('click',()=>buyTalent(b.dataset.talent)));
  }
  function renderPerks() {
    $('#permanent-grid').innerHTML=PERKS.map(p=>{
      const level=state.perks[p.id], cost=p.cost*(level+1), max=level>=p.max;
      return `<article class="permanent-card"><b>${p.icon} ${p.name} <span class="talent-level">${level}/${p.max}</span></b><p>${p.desc}</p><button data-perk="${p.id}" ${max||state.tokens<cost?'disabled':''}>${max?'MAX':`✧ ${cost} JETON${cost>1?'S':''}`}</button></article>`;
    }).join('');
    $('#permanent-grid').querySelectorAll('[data-perk]').forEach(b=>b.addEventListener('click',()=>buyPerk(b.dataset.perk)));
  }
  function renderAll() { renderUI(); renderTools(); renderTalents(); renderPerks(); }

  function resizeCanvas() {
    const rect=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.max(1,Math.round(rect.width*dpr)); canvas.height=Math.max(1,Math.round(rect.height*dpr));
    ctx.setTransform(canvas.width/960,0,0,canvas.height/540,0,0); render();
  }
  function rect(x,y,w,h,color) { ctx.fillStyle=color; ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
  function drawWorker() {
    const phase=avatarSwing>0 ? 1-avatarSwing : 0;
    const hit=Math.sin(phase*Math.PI);
    const bob=avatarSwing>0 ? -Math.sin(phase*Math.PI)*5 : 0;
    const x=235, y=366+bob;
    rect(x+8,y+68,25,10,'#28313a'); rect(x+38,y+68,25,10,'#28313a');
    rect(x+12,y+47,18,24,'#345b6a'); rect(x+38,y+47,18,24,'#345b6a'); rect(x+9,y+42,51,31,'#347a70');
    rect(x+29,y+43,8,26,'#f1b84f'); rect(x+6,y+19,57,28,'#e48743'); rect(x+12,y+22,45,27,'#e49a4f');
    rect(x+48,y+25,15,11,'#e0a56d'); rect(x+55,y+29,17,8,'#efbb82');
    rect(x+16,y-11,38,34,'#e7ae7e'); rect(x+12,y-15,45,12,'#f0c24f'); rect(x+18,y-21,34,8,'#dca83f');
    rect(x+24,y+1,4,5,'#2c3035'); rect(x+43,y+1,4,5,'#2c3035'); rect(x+29,y+13,15,3,'#a65648');

    const pivotX=x+57, pivotY=y+31;
    rect(pivotX,pivotY,12,24,'#e49a4f'); rect(pivotX+1,pivotY+20,14,9,'#e0a56d');
    ctx.save();
    ctx.translate(pivotX+7,pivotY+22);
    const pose=['sledge','jackhammer','wrecking','crane'].includes(state.equipped) ? -1.05 : -.72;
    ctx.rotate(avatarSwing>0 ? pose*(.25+.75*hit) : -.18);
    drawHandTool(0,0);
    ctx.restore();
    rect(x+8,y+73,29,4,'#151a20'); rect(x+38,y+73,29,4,'#151a20');
  }
  function drawHandTool(x,y) {
    const id=state.equipped, active=avatarSwing>0;
    const hit=active ? Math.sin((1-avatarSwing)*Math.PI) : 0;
    ctx.save();ctx.translate(x,y);
    if(id==='fists'){rect(-2,-2,16,12,'#e3a271');rect(-5,2,7,6,'#f1b98a');ctx.restore();return;}
    if(id==='spoon'){rect(3,-28,4,30,'#d7dfdf');rect(-2,-34,14,10,'#b9c6c8');rect(0,-31,10,4,'#edf3ef');ctx.restore();return;}
    if(id==='helmet'){rect(-2,-6,17,17,'#d8b14b');rect(-5,-2,24,5,'#ece0a5');rect(5,-15,8,13,'#64747b');ctx.restore();return;}
    if(id==='sledge'){rect(4,-38,6,42,'#7a5538');rect(-8,-40,28,12,'#b7b8a5');rect(-5,-37,22,4,'#e1dfc8');ctx.restore();return;}
    if(id==='jackhammer'){rect(2,-34,10,40,'#e0a936');rect(-5,-29,24,14,'#c85e3e');rect(5,-47,5,14,'#f0c24f');rect(6,6,3,18,'#7f8a8d');ctx.restore();return;}
    if(id==='dynamite'){rect(-2,-28,12,26,'#c84f42');rect(-3,-31,14,5,'#e2d19a');rect(10,-28,5,4,'#d69b45');rect(13,-31,3,3-Math.min(hit,1)*1,'#f4dd74');ctx.restore();return;}
    if(id==='cannon'){rect(-8,-19,30,18,'#4d5a63');rect(14,-15,18,10,'#839097');rect(-10,-10,12,13,'#2f3940');ctx.restore();return;}
    if(id==='excavator'){rect(-7,-20,22,18,'#d7a62f');rect(11,-13,22,8,'#b28a29');ctx.strokeStyle='#56636a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(25,-9);ctx.lineTo(38,-25);ctx.stroke();ctx.restore();return;}
    if(id==='wrecking'){ctx.fillStyle='#656d73';ctx.beginPath();ctx.arc(8,-18,15,0,Math.PI*2);ctx.fill();rect(-2,-37,20,5,'#90999d');ctx.restore();return;}
    if(id==='crane'){rect(-5,-34,29,12,'#f0ad36');rect(19,-30,21,6,'#6f7d82');ctx.strokeStyle='#b8a33e';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(38,-27);ctx.lineTo(44,8);ctx.stroke();ctx.restore();return;}
    if(id==='meteor'||id==='laser'){rect(-8,-12,30,14,id==='laser'?'#7f66d4':'#806c54');rect(19,-9,18,8,id==='laser'?'#d3f06b':'#c48b57');if(active){ctx.fillStyle=id==='laser'?'#baff72':'#ffb15b';ctx.fillRect(35,-7,28,5);}ctx.restore();return;}
    ctx.restore();
  }
  function drawWall() {
    const m=materialFor(state.round);
    rect(wallLayout.left-12,wallLayout.top-12,wallLayout.wallW+24,wallLayout.wallH+24,'#242d31');
    for(const b of bricks){if(!b.alive)continue;
      const shake=b.crack>.55&&avatarSwing>0 ? Math.sin(performance.now()/18+b.id)*.8 : 0;
      rect(b.x+3+shake,b.y+4,b.w,b.h,'#10151a55');rect(b.x+shake,b.y,b.w,b.h,m.color);
      rect(b.x+shake,b.y,Math.max(1,b.w),Math.max(3,Math.min(5,b.h*.18)),'#ffffff30');rect(b.x+shake,b.y+b.h-Math.min(5,b.h*.18),b.w,Math.min(5,b.h*.18),m.dark);
      rect(b.x+shake,b.y+5,Math.max(3,b.w*.08),b.h-10,m.dark);rect(b.x+b.w-Math.max(3,b.w*.08)+shake,b.y+5,Math.max(3,b.w*.08),b.h-10,'#00000022');
      if(b.w>18){rect(b.x+7+shake,b.y+9,Math.min(12,b.w*.24),3,'#ffffff1c');rect(b.x+b.w*.57+shake,b.y+b.h*.61,Math.min(9,b.w*.18),3,m.dark+'88');}
      if(b.crack>.16){
        ctx.strokeStyle='#382e2c';ctx.lineWidth=Math.max(1.5,Math.min(3,b.w*.05));ctx.beginPath();
        ctx.moveTo(b.x+b.w*.35+shake,b.y+b.h*.18);ctx.lineTo(b.x+b.w*.43+shake,b.y+b.h*.45);
        ctx.lineTo(b.x+b.w*.30+shake,b.y+b.h*.62);ctx.lineTo(b.x+b.w*.48+shake,b.y+b.h*.82);ctx.stroke();
      }
    }
    rect(wallLayout.left-18,400,wallLayout.wallW+36,15,'#6f6654');rect(wallLayout.left-18,415,wallLayout.wallW+36,5,'#b9a37a');rect(wallLayout.left-17,420,wallLayout.wallW+38,40,'#655f52');rect(wallLayout.left-2,426,wallLayout.wallW+4,4,'#87795f');
    rect(166,434,92,9,'#96846a');rect(183,427,37,7,'#b87851');rect(206,431,27,5,'#8d513b');
    rect(832,413,12,18,'#f0a146');rect(828,430,21,4,'#29323a');rect(836,417,5,5,'#fff0bd');
  }
  function drawWreckingBall() {
    if(!['wrecking','crane'].includes(state.equipped))return;
    const swing=avatarSwing>0?Math.sin((1-avatarSwing)*Math.PI):Math.sin(performance.now()/900);
    const bx=670+swing*120, by=150+Math.abs(swing)*100;
    rect(851,54,92,9,'#4a5660');rect(927,55,10,111,'#4a5660');rect(926,158,7,5,'#d6b15b');
    ctx.strokeStyle='#353d45';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(931,160);ctx.lineTo(bx,by);ctx.stroke();
    ctx.fillStyle='#646c73';ctx.beginPath();ctx.arc(bx,by+18,28,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#889097';ctx.fillRect(bx-16,by+4,21,6);ctx.fillStyle='#444c53';ctx.fillRect(bx+8,by+22,11,5);
  }
  function drawDebris() {
    for(const d of debris){ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.rot);rect(-d.w/2,-d.h/2,d.w,d.h,d.color);rect(-d.w/2,-d.h/2,d.w,4,'#ffffff26');rect(-d.w/2,d.h/2-4,d.w,4,d.dark);ctx.restore();}
    for(const p of sparks){if(p.dust){ctx.globalAlpha=Math.min(1,p.life*1.5);rect(p.x,p.y,8,6,'#d8ccb0');rect(p.x+5,p.y-3,5,5,'#a99f87');ctx.globalAlpha=1;}else rect(p.x,p.y,4,4,'#f5d37b');}
  }
  function render() {
    if(!ctx || !canvas.width)return;
    ctx.setTransform(canvas.width/960,0,0,canvas.height/540,0,0); ctx.clearRect(0,0,960,540);
    rect(0,411,960,129,'#827d69');rect(0,411,960,6,'#c0ac83');rect(0,417,960,9,'#a89b7b');
    for(let i=0;i<18;i++)rect(i*61+((i%3)*8),439+(i%4)*21,30+(i%3)*9,3,'#6f6e60');
    rect(0,507,960,33,'#545c58');for(let i=0;i<4;i++)rect(35+i*115,506,70,4,'#e4c75d');
    drawWall();drawWreckingBall();drawWorker();drawDebris();
    ctx.fillStyle='#fff';ctx.font='bold 15px monospace';ctx.fillText(`${fmt(Math.ceil(wallHp))} HP`,690,137);
  }
  function frame(time) {
    const dt=Math.min(.05,(time-lastTime)/1000||0); lastTime=time;
    if(avatarSwing>0)avatarSwing=Math.max(0,avatarSwing-dt*4.4);
    for(let i=debris.length-1;i>=0;i--){const d=debris[i];d.x+=d.vx;d.y+=d.vy;d.vy+=.28;d.rot+=d.vr;d.life-=dt;if(d.y>434){d.y=434;if(d.bounced){d.life=0;}else{d.bounced=true;d.vy*=-.32;d.vx*=.72;}}if(d.life<=0)debris.splice(i,1);}
    for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.2;p.life-=dt;if(p.life<=0)sparks.splice(i,1);}
    if(autoDps()>0&&wallHp>0){autoTick+=dt;if(autoTick>=.34){avatarSwing=.62;damageWall(autoDps()*autoTick,false,710,300);autoTick=0;}}
    render();requestAnimationFrame(frame);
  }
  $('#smash-button').addEventListener('click',smash);
  canvas.addEventListener('pointerdown',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();smashAt((e.clientX-r.left)/r.width*960,(e.clientY-r.top)/r.height*540);});
  function smashAt(x,y){const chance=Math.min(.35,state.talents.lucky*.02),crit=Math.random()<chance;damageWall(hitDamage()*(crit?3:1),true,x,y);if(crit)notify('COUP CRITIQUE ! ×3 dégâts');const btn=$('#smash-button');btn.classList.add('punch');setTimeout(()=>btn.classList.remove('punch'),100);}
  // The button and keyboard share the same satisfying manual hit.
  $('#smash-button').removeEventListener('click',smash);
  $('#smash-button').addEventListener('click',()=>smashAt(700+(Math.random()-.5)*100,300+(Math.random()-.5)*60));
  window.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='Enter')&&!['BUTTON','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();smashAt(700+(Math.random()-.5)*100,300+(Math.random()-.5)*60);}});
  document.querySelectorAll('.tab').forEach(tab=>tab.addEventListener('click',()=>{
    document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===tab));
    document.querySelectorAll('.tab-content').forEach(p=>p.classList.add('hidden'));
    $(`#${tab.dataset.tab}-tab`).classList.remove('hidden');
  }));
  $('#profession-select').addEventListener('change',e=>{state.profession=e.target.value;save();renderAll();notify(`${e.target.options[e.target.selectedIndex].text.split(' ·')[0]} sélectionné`);});
  $('#ascend-button').addEventListener('click',()=>{
    if(state.round<10)return;
    if(window.confirm(`Ascensionner maintenant pour ${fmt(Math.floor(ascendTokens()))} jetons ? Ta ferraille, tes outils et tes talents de carrière seront réinitialisés.`))ascend();
  });
  $('#sound-toggle').addEventListener('click',()=>{state.sound=!state.sound;save();renderUI();});
  $('#reset-button').addEventListener('click',()=>{
    if(window.confirm('Effacer toute la sauvegarde, y compris les jetons et améliorations permanentes ?')){localStorage.removeItem('brique-par-brique-v1');state=defaults();initWall();save();renderAll();notify('Nouvelle partie. Bon courage !');}
  });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('resize',resizeCanvas);
  // Keep earned currency and career progress safe without requiring a page exit.
  setInterval(save,5000);
  initWall();renderAll();resizeCanvas();requestAnimationFrame(frame);
})();

