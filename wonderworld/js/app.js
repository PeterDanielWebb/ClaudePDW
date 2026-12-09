import { STATS, STAT_LABELS, FRAME_THEMES, frameTheme } from './data.js';
import {
  Storage, loadState, saveState, writeBackup, listBackups, readBackupFile, saveImage
} from './storage.js';
import {
  createDefaultState, createCard, newPlayer, totalStat, topStats,
  packPrice, recordPackPurchase, drawBoosterCards, orderForReveal,
  giveCardToPlayer, tickEnergy, startTrash, checkTrash, trashProgress,
  pickEncounter, resolveAttempt, explorationReward, EXPLORE_ENERGY_COST,
  SURVEY_REWARD
} from './state.js';
import { renderCardElement, escapeHtml } from './cardui.js';
import {
  coinIconDataURL, energyIconDataURL, trashIconDataURL, surveyIconDataURL,
  playerAvatarDataURL, packIconDataURL, locationPlaceholderDataURL, motifDataURL
} from './pixelart.js';
import { runSurvey } from './survey.js';

// ---------------------------------------------------------------- globals
let state = createDefaultState();
let currentPlayer = null;
let dirty = false;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function markDirty() { dirty = true; }

function showScreen(id) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById('screen-' + id);
  if (el) el.classList.add('active');
  const topbar = $('#topbar');
  const showTopbar = currentPlayer && id !== 'start' && id !== 'players' && id !== 'admin';
  topbar.classList.toggle('visible', !!showTopbar);
  hideOnboardArrow();
}

function confirmDialog(message) {
  return new Promise((resolve) => {
    const overlay = $('#confirm-overlay');
    $('#confirm-message').textContent = message;
    const yesBtn = $('#confirm-yes-btn');
    const noBtn = $('#confirm-no-btn');
    const cleanup = (result) => {
      overlay.classList.remove('active');
      yesBtn.removeEventListener('click', onYes);
      noBtn.removeEventListener('click', onNo);
      resolve(result);
    };
    const onYes = () => cleanup(true);
    const onNo = () => cleanup(false);
    yesBtn.addEventListener('click', onYes);
    noBtn.addEventListener('click', onNo);
    overlay.classList.add('active');
  });
}

function showToast(msg, duration = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => t.classList.remove('show'), duration);
}

// ---------------------------------------------------------------- topbar
function initTopbarIcons() {
  $('#energy-icon-img').src = energyIconDataURL(4);
  $('#coin-icon-img').src = coinIconDataURL(4);
  $('#trash-btn').innerHTML = `<img src="${trashIconDataURL(3)}" style="width:14px;vertical-align:-2px;margin-right:4px;">Pick Up Trash`;
  $('#survey-btn').innerHTML = `<img src="${surveyIconDataURL(3)}" style="width:14px;vertical-align:-2px;margin-right:4px;">Survey (+${SURVEY_REWARD})`;
}

function renderTopbar() {
  if (!currentPlayer) return;
  $('#coin-count').textContent = Math.floor(currentPlayer.coins * 100) / 100;
  $('#energy-bar-fill').style.width = `${currentPlayer.energy}%`;
  $('#energy-count').textContent = `${Math.floor(currentPlayer.energy)}/${currentPlayer.energyMax}`;
  const wrap = $('#trash-progress-wrap');
  const active = !!currentPlayer.trashStart;
  wrap.classList.toggle('active', active);
  $('#trash-progress-fill').style.width = `${trashProgress(currentPlayer) * 100}%`;
  $('#trash-btn').disabled = active;
}

// ---------------------------------------------------------------- onboarding arrow
function showOnboardArrow(targetEl, text) {
  const arrow = $('#onboard-arrow');
  if (!targetEl) return;
  const rect = targetEl.getBoundingClientRect();
  arrow.innerHTML = `<div class="bubble">${escapeHtml(text)}</div><div class="arrow-glyph">&#8593;</div>`;
  arrow.style.display = 'block';
  arrow.style.left = `${rect.left + rect.width / 2 - 70}px`;
  arrow.style.top = `${rect.top - 90}px`;
}
function hideOnboardArrow() {
  $('#onboard-arrow').style.display = 'none';
}

// ---------------------------------------------------------------- start screen
$('#start-btn').addEventListener('click', async () => {
  $('#start-status').textContent = 'Connecting to storage folder…';
  const res = await Storage.connect();
  $('#start-status').textContent = res.mode === 'fsapi'
    ? 'Connected to your folder.'
    : 'Using in-browser storage (your device doesn\'t support folder access, or none was chosen).';

  const loaded = await loadState();
  if (loaded) state = loaded;
  else state = createDefaultState();

  await writeBackup(state);
  state.lastAutoBackup = Date.now();
  await saveState(state);

  renderPlayersScreen();
  showScreen('players');
});

// ---------------------------------------------------------------- players screen
function renderPlayersScreen() {
  const host = $('#content-players');
  host.innerHTML = `<h2 class="retro-heading">Who's Playing?</h2><div class="player-grid" id="player-grid"></div>`;
  const grid = host.querySelector('#player-grid');

  state.players.forEach(p => {
    const tile = document.createElement('div');
    tile.className = 'player-card';
    tile.innerHTML = `<img src="${playerAvatarDataURL(p.avatarSeed, 8)}" alt=""><div class="pname">${escapeHtml(p.name)}</div>`;
    tile.addEventListener('click', () => selectPlayer(p.id));
    grid.appendChild(tile);
  });

  const addTile = document.createElement('div');
  addTile.className = 'player-card add-new';
  addTile.textContent = '+';
  addTile.title = 'Add a new player';
  addTile.addEventListener('click', () => {
    addTile.classList.remove('add-new');
    addTile.textContent = '';
    addTile.innerHTML = `
      <input type="text" class="pixel-input" id="new-player-input" placeholder="Name" style="width:100%;margin-bottom:8px;" maxlength="24">
      <button class="pixel-btn small primary" id="new-player-confirm" style="width:100%;">Add</button>
    `;
    const input = addTile.querySelector('#new-player-input');
    const confirmAdd = () => {
      const name = input.value.trim();
      if (!name) { input.focus(); return; }
      const p = newPlayer(state, name);
      markDirty();
      renderPlayersScreen();
      selectPlayer(p.id, true);
    };
    addTile.querySelector('#new-player-confirm').addEventListener('click', (e) => { e.stopPropagation(); confirmAdd(); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmAdd(); });
    input.addEventListener('click', (e) => e.stopPropagation());
    input.focus();
  }, { once: true });
  grid.appendChild(addTile);
}

async function selectPlayer(id, isNew = false) {
  currentPlayer = state.players.find(p => p.id === id);
  if (!currentPlayer) return;
  tickEnergy(currentPlayer);
  state.activePlayerId = id;
  markDirty();
  renderTopbar();

  await runSurvey(state, {});
  markDirty();

  if (isNew) {
    renderShopScreen();
    showScreen('shop');
    setTimeout(() => {
      const tile = $('.pack-tile');
      showOnboardArrow(tile, "Let's buy a booster pack!");
    }, 50);
  } else {
    renderHomeScreen();
    showScreen('home');
  }
}

$('#switch-player-btn').addEventListener('click', () => {
  currentPlayer = null;
  state.activePlayerId = null;
  renderPlayersScreen();
  showScreen('players');
});

// ---------------------------------------------------------------- home screen
function renderHomeScreen() {
  const host = $('#content-home');
  host.innerHTML = `
    <div class="home-wrap">
      <div class="player-banner">
        <img src="${playerAvatarDataURL(currentPlayer.avatarSeed, 8)}" alt="">
        <div class="retro-heading" style="font-size:22px;">${escapeHtml(currentPlayer.name)}'s Adventure</div>
      </div>
      <div class="home-actions">
        <button class="pixel-btn primary big-action" id="home-explore-btn">Explore</button>
        <button class="pixel-btn accent big-action" id="home-shop-btn">Booster Shop</button>
        <button class="pixel-btn blue big-action" id="home-collection-btn">My Cards (${currentPlayer.ownedCardIds.length})</button>
      </div>
    </div>
  `;
  host.querySelector('#home-explore-btn').addEventListener('click', () => {
    renderExploreLocationsScreen();
    showScreen('explore-locations');
  });
  host.querySelector('#home-shop-btn').addEventListener('click', () => {
    renderShopScreen();
    showScreen('shop');
  });
  host.querySelector('#home-collection-btn').addEventListener('click', () => {
    renderCollectionScreen();
    showScreen('collection');
  });
}

// ---------------------------------------------------------------- collection screen
async function renderCollectionScreen() {
  const host = $('#content-collection');
  host.innerHTML = `<div class="back-row"><button class="pixel-btn small" id="coll-back">&larr; Back</button></div>
    <h2 class="section-title">My Cards</h2><div class="card-grid" id="coll-grid"></div>`;
  host.querySelector('#coll-back').addEventListener('click', () => { renderHomeScreen(); showScreen('home'); });
  const grid = host.querySelector('#coll-grid');
  const owned = state.cards.filter(c => currentPlayer.ownedCardIds.includes(c.id));
  if (owned.length === 0) {
    grid.innerHTML = `<div class="locked-note">No cards yet — visit the Booster Shop!</div>`;
    return;
  }
  for (const card of orderForReveal(owned).reverse()) {
    grid.appendChild(await renderCardElement(card));
  }
}

// ---------------------------------------------------------------- shop screen
function renderShopScreen() {
  const host = $('#content-shop');
  host.innerHTML = `<div class="back-row"><button class="pixel-btn small" id="shop-back">&larr; Back</button></div>
    <h2 class="section-title">Booster Shop</h2>
    <div class="locked-note" style="margin-bottom:14px;">Prices reset every day and rise a little with each pack you buy.</div>
    <div class="pack-grid" id="pack-grid"></div>`;
  host.querySelector('#shop-back').addEventListener('click', () => { renderHomeScreen(); showScreen('home'); });
  const grid = host.querySelector('#pack-grid');
  FRAME_THEMES.forEach(theme => {
    const price = packPrice(state, theme.id);
    const tile = document.createElement('div');
    tile.className = 'pack-tile';
    const afford = currentPlayer.coins >= price;
    if (!afford) tile.classList.add('disabled');
    tile.innerHTML = `<img src="${packIconDataURL(theme, 8)}" alt="">
      <div>${theme.name}</div>
      <div class="pack-price">${price.toFixed(2)} coins</div>`;
    tile.addEventListener('click', () => { if (afford) buyPack(theme.id); });
    grid.appendChild(tile);
  });
}

async function buyPack(themeId) {
  const theme = frameTheme(themeId);
  const price = packPrice(state, themeId);
  if (currentPlayer.coins < price) { showToast("Not enough coins!"); return; }
  if (state.cards.length === 0) { showToast('No cards exist yet in WonderWorld! Ask an adult to add some first.'); return; }

  currentPlayer.coins -= price;
  recordPackPurchase(state, themeId);
  const drawn = drawBoosterCards(state.cards, themeId);
  const revealOrder = orderForReveal(drawn);
  markDirty();
  await saveState(state);

  renderPackOpeningScreen(revealOrder, theme);
  showScreen('packopening');
}

function renderPackOpeningScreen(cards, theme) {
  const host = $('#content-packopening');
  host.innerHTML = `
    <h2 class="section-title">${theme.name} Booster Pack</h2>
    <div class="locked-note" style="margin-bottom:10px;">Tap each card to flip it over!</div>
    <div class="card-grid" id="reveal-grid"></div>
    <div style="text-align:center;margin-top:24px;">
      <button class="pixel-btn primary" id="reveal-continue" disabled>Continue</button>
    </div>
  `;
  const grid = host.querySelector('#reveal-grid');
  let flippedCount = 0;

  cards.forEach(async (card) => {
    const wrap = document.createElement('div');
    grid.appendChild(wrap);
    const el = await renderCardElement(card, { flipped: true });
    el.classList.add('flippable');
    wrap.replaceWith(el);
    let isFlipped = true;
    el.addEventListener('click', async () => {
      if (!isFlipped) return;
      isFlipped = false;
      const result = giveCardToPlayer(state, currentPlayer, card);
      markDirty();
      const fresh = await renderCardElement(card);
      if (result.supercharged) {
        const badge = document.createElement('div');
        badge.style.cssText = 'color:#ffd23f;font-weight:700;font-size:11px;margin-top:4px;';
        badge.textContent = `Already owned! Supercharged +3 ${STAT_LABELS[result.stat]}`;
        fresh.appendChild(badge);
      }
      el.replaceWith(fresh);
      flippedCount++;
      if (flippedCount === cards.length) {
        host.querySelector('#reveal-continue').disabled = false;
        await saveState(state);
      }
    });
  });

  host.querySelector('#reveal-continue').addEventListener('click', () => {
    if (!currentPlayer.onboarding.boughtFirstPack) {
      currentPlayer.onboarding.boughtFirstPack = true;
      markDirty();
      renderHomeScreen();
      showScreen('home');
      setTimeout(() => {
        const btn = $('#home-explore-btn');
        showOnboardArrow(btn, "Let's go explore!");
      }, 50);
    } else {
      renderHomeScreen();
      showScreen('home');
    }
  });
}

// ---------------------------------------------------------------- explore: locations
function renderExploreLocationsScreen() {
  const host = $('#content-explore-locations');
  host.innerHTML = `<div class="back-row"><button class="pixel-btn small" id="loc-back">&larr; Back</button></div>
    <h2 class="section-title">Choose a Location</h2>
    <div class="location-grid" id="location-grid"></div>`;
  host.querySelector('#loc-back').addEventListener('click', () => { renderHomeScreen(); showScreen('home'); });
  const grid = host.querySelector('#location-grid');
  const unlocked = state.locations.filter(l => currentPlayer.unlockedLocationIds.includes(l.id));
  if (unlocked.length === 0) {
    grid.innerHTML = `<div class="locked-note">No locations unlocked yet. Ask an adult to add one in the card editor!</div>`;
    return;
  }
  unlocked.forEach(loc => {
    const tile = document.createElement('div');
    tile.className = 'location-tile';
    const artPromise = loc.imagePath ? import('./storage.js').then(m => m.imageUrl(loc.imagePath)) : Promise.resolve(null);
    tile.innerHTML = `<img src="${locationPlaceholderDataURL(loc.id)}" alt=""><div class="loc-name">${escapeHtml(loc.name)}</div>`;
    artPromise.then(url => { if (url) tile.querySelector('img').src = url; });
    tile.addEventListener('click', () => {
      if (currentPlayer.energy < EXPLORE_ENERGY_COST) { showToast('Not enough energy! Wait for it to refill.'); return; }
      if (currentPlayer.ownedCardIds.length < 1) { showToast('You need at least 1 card to explore!'); return; }
      renderExplorePickScreen(loc);
      showScreen('explore-pick');
    });
    grid.appendChild(tile);
  });
}

// ---------------------------------------------------------------- explore: pick three
function renderExplorePickScreen(location) {
  const host = $('#content-explore-pick');
  host.innerHTML = `<div class="back-row"><button class="pixel-btn small" id="pick-back">&larr; Back</button></div>
    <h2 class="section-title">Pick 3 Cards for ${escapeHtml(location.name)}</h2>
    <div class="card-grid" id="pick-grid"></div>
    <div style="text-align:center;margin-top:20px;">
      <button class="pixel-btn primary" id="pick-go" disabled>Go!</button>
    </div>`;
  host.querySelector('#pick-back').addEventListener('click', () => { renderExploreLocationsScreen(); showScreen('explore-locations'); });
  const grid = host.querySelector('#pick-grid');
  const owned = state.cards.filter(c => currentPlayer.ownedCardIds.includes(c.id));
  const selected = [];
  const goBtn = host.querySelector('#pick-go');

  owned.forEach(async (card) => {
    const el = await renderCardElement(card, {
      onClick: (c, elRef) => {
        const idx = selected.indexOf(c.id);
        if (idx >= 0) {
          selected.splice(idx, 1);
          elRef.classList.remove('selected');
        } else if (selected.length < 3) {
          selected.push(c.id);
          elRef.classList.add('selected');
        }
        goBtn.disabled = selected.length !== 3;
      }
    });
    grid.appendChild(el);
  });

  goBtn.addEventListener('click', () => {
    currentPlayer.energy -= EXPLORE_ENERGY_COST;
    currentPlayer.exploreCount += 1;
    markDirty();
    const cards = selected.map(id => state.cards.find(c => c.id === id));
    startEncounter(location, cards);
  });
}

// ---------------------------------------------------------------- explore: encounter
async function startEncounter(location, pickedCards) {
  const encounter = pickEncounter(state, currentPlayer, location);
  renderTopbar();
  await saveState(state);

  if (encounter.type === 'freecard') {
    const el = await renderCardElement(encounter.card);
    const host = $('#content-explore-encounter');
    host.innerHTML = `<div class="encounter-wrap">
      <div class="retro-heading" style="font-size:24px;color:#ffd23f;">You just found a new card!</div>
      <div class="card-grid" id="freecard-slot" style="margin-top:20px;"></div>
      <button class="pixel-btn primary" id="encounter-done" style="margin-top:20px;">Continue</button>
    </div>`;
    host.querySelector('#freecard-slot').appendChild(el);
    const result = giveCardToPlayer(state, currentPlayer, encounter.card);
    markDirty();
    if (result.newlyUnlocked && result.newlyUnlocked.length) {
      showToast(`New location unlocked: ${result.newlyUnlocked.map(l => l.name).join(', ')}!`);
    }
    await saveState(state);
    host.querySelector('#encounter-done').addEventListener('click', async () => {
      await runSurvey(state, {});
      markDirty();
      renderExploreLocationsScreen();
      showScreen('explore-locations');
    });
    showScreen('explore-encounter');
    return;
  }

  const stat = encounter.stat;
  const diffValue = encounter.statValue;
  const title = encounter.type === 'special' ? `Special Challenge: ${escapeHtml(encounter.opponentCard.name)}!` : encounter.challengeName;
  const artUrl = locationPlaceholderDataURL(location.id, 700, 360);

  const host = $('#content-explore-encounter');
  host.innerHTML = `
    <div class="encounter-wrap">
      <img class="encounter-art" id="encounter-art-img" src="${artUrl}" alt="">
      <div class="challenge-name">${title}</div>
      <div class="challenge-stat">Required stat: <b>${STAT_LABELS[stat]}</b> (${diffValue})</div>

      <div class="vs-bar-row"><div class="vs-bar-label">YOU</div><div class="vs-bar-track" id="player-pips"></div></div>
      <div class="try-row" id="try-row"></div>
      <div class="vs-bar-row"><div class="vs-bar-label">FOE</div><div class="vs-bar-track" id="diff-pips"></div></div>

      <div id="encounter-result" style="margin-top:16px;font-size:18px;"></div>
      <button class="pixel-btn primary" id="encounter-done" style="display:none;margin-top:14px;">Continue</button>
    </div>
  `;

  if (location.imagePath) {
    import('./storage.js').then(m => m.imageUrl(location.imagePath)).then(url => {
      if (url) host.querySelector('#encounter-art-img').src = url;
    });
  }

  const playerPips = host.querySelector('#player-pips');
  const diffPips = host.querySelector('#diff-pips');
  const renderPips = (container, count, cls) => {
    container.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const pip = document.createElement('div');
      pip.className = 'pip' + (i < count ? ` filled ${cls}` : '');
      container.appendChild(pip);
    }
  };
  let hitsPlayer = 0, hitsDiff = 0, resolved = false;
  renderPips(playerPips, hitsPlayer, 'player');
  renderPips(diffPips, hitsDiff, 'difficulty');

  const tryRow = host.querySelector('#try-row');
  const slots = [];
  pickedCards.forEach((card, idx) => {
    const slot = document.createElement('div');
    slot.className = 'try-slot';
    slot.innerHTML = `<div class="try-label" style="font-size:11px;">${escapeHtml(card.name)}<br>${STAT_LABELS[stat]}: ${card.stats[stat]}</div>
      <button class="pixel-btn small primary try-btn">TRY</button>`;
    const btn = slot.querySelector('.try-btn');
    btn.addEventListener('click', () => doAttempt(card, btn));
    slots.push(slot);
    tryRow.appendChild(slot);
  });

  function doAttempt(card, btn) {
    if (resolved) return;
    const winner = resolveAttempt(card.stats[stat], diffValue);
    if (winner === 'player') hitsPlayer++; else hitsDiff++;
    renderPips(playerPips, hitsPlayer, 'player');
    renderPips(diffPips, hitsDiff, 'difficulty');
    if (hitsPlayer >= 3 || hitsDiff >= 3) {
      resolved = true;
      slots.forEach(s => s.querySelector('.try-btn').disabled = true);
      finishEncounter(hitsPlayer >= 3);
    }
  }

  async function finishEncounter(playerWon) {
    const resultEl = host.querySelector('#encounter-result');
    if (playerWon) {
      const reward = explorationReward(currentPlayer);
      currentPlayer.coins += reward;
      resultEl.innerHTML = `<span class="coin-reward-flash">You won! +${reward.toFixed(2)} coins</span>`;
    } else {
      resultEl.innerHTML = `<span style="color:#e6452e;">You lost this time. Try another location!</span>`;
    }
    markDirty();
    await saveState(state);
    host.querySelector('#encounter-done').style.display = 'inline-block';
  }

  host.querySelector('#encounter-done').addEventListener('click', async () => {
    await runSurvey(state, {});
    markDirty();
    renderExploreLocationsScreen();
    showScreen('explore-locations');
  });

  showScreen('explore-encounter');
}

// ---------------------------------------------------------------- trash & survey buttons
$('#trash-btn').addEventListener('click', () => {
  if (!currentPlayer) return;
  if (startTrash(currentPlayer)) {
    markDirty();
    renderTopbar();
    showToast('Picking up trash… come back in 2 minutes!');
  }
});

$('#survey-btn').addEventListener('click', async () => {
  if (!currentPlayer) return;
  const result = await runSurvey(state, { awardCoins: true, player: currentPlayer, onCoinsAwarded: () => renderTopbar() });
  if (!result) showToast('Not enough cards exist yet for a survey!');
  markDirty();
  await saveState(state);
});

// ---------------------------------------------------------------- global ticking
setInterval(() => {
  if (!currentPlayer) return;
  tickEnergy(currentPlayer);
  if (checkTrash(currentPlayer)) {
    showToast(`Trash picked up! +5 coins`);
    markDirty();
  }
  renderTopbar();
}, 1000);

setInterval(async () => {
  if (dirty) {
    dirty = false;
    await saveState(state);
  }
}, 4000);

setInterval(async () => {
  if (Storage.backend && Date.now() - (state.lastAutoBackup || 0) >= 60 * 60 * 1000) {
    state.lastAutoBackup = Date.now();
    await writeBackup(state);
    await saveState(state);
  }
}, 60 * 1000);

// ---------------------------------------------------------------- secret admin access
let keyBuffer = '';
const SECRET = 'poiuytrewq';
window.addEventListener('keydown', (e) => {
  if (e.key.length !== 1) return;
  keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-SECRET.length);
  if (keyBuffer === SECRET) {
    openAdmin();
  }
});

async function openAdmin() {
  if (!Storage.backend) {
    await Storage.connect();
    const loaded = await loadState();
    if (loaded) state = loaded;
  }
  renderAdminScreen();
  showScreen('admin');
}

// ================================================================== ADMIN
function renderAdminScreen() {
  const host = $('#content-admin');
  host.innerHTML = `
    <div class="admin-wrap">
      <div class="back-row"><button class="pixel-btn small" id="admin-back">&larr; Back to Game</button></div>
      <h2 class="retro-heading" style="color:#ffd23f;">WonderWorld Card &amp; Location Editor</h2>

      <div class="admin-section pixel-panel">
        <h2 class="section-title">Backups</h2>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
          <select id="backup-select" class="pixel-input"></select>
          <button class="pixel-btn small" id="backup-load-btn">Load Selected Backup</button>
          <span>or</span>
          <input type="file" id="backup-file-input" accept=".txt" class="pixel-input">
          <button class="pixel-btn small" id="backup-file-load-btn">Load From File</button>
          <button class="pixel-btn small accent" id="backup-now-btn">Save Backup Now</button>
        </div>
      </div>

      <div class="admin-section pixel-panel">
        <h2 class="section-title">Add Cards</h2>
        <input type="file" id="photo-batch-input" accept="image/*" multiple class="pixel-input">
        <div id="card-editor-list" style="margin-top:16px;"></div>
      </div>

      <div class="admin-section pixel-panel">
        <h2 class="section-title">Add Location</h2>
        <div id="location-editor-list"></div>
      </div>

      <div class="admin-section pixel-panel">
        <h2 class="section-title">Catalog (${state.cards.length} cards, ${state.locations.length} locations)</h2>
        <div class="catalog-list" id="catalog-cards"></div>
      </div>
    </div>
  `;

  host.querySelector('#admin-back').addEventListener('click', async () => {
    await saveState(state);
    if (currentPlayer) { renderHomeScreen(); showScreen('home'); }
    else { renderPlayersScreen(); showScreen('players'); }
  });

  refreshBackupSelect();
  host.querySelector('#backup-load-btn').addEventListener('click', loadSelectedBackup);
  host.querySelector('#backup-file-load-btn').addEventListener('click', loadBackupFromFile);
  host.querySelector('#backup-now-btn').addEventListener('click', async () => {
    await saveState(state);
    await writeBackup(state);
    showToast('Backup saved!');
    refreshBackupSelect();
  });

  host.querySelector('#photo-batch-input').addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach(addCardEditorRow);
    e.target.value = '';
  });

  renderLocationEditorForm();
  renderCatalogPreview();
}

async function refreshBackupSelect() {
  const sel = $('#backup-select');
  if (!sel) return;
  const files = await listBackups();
  sel.innerHTML = files.length
    ? files.slice().reverse().map(f => `<option value="${f}">${f.split('/').pop()}</option>`).join('')
    : '<option value="">No backups yet</option>';
}

async function loadSelectedBackup() {
  const sel = $('#backup-select');
  const path = sel.value;
  if (!path) return;
  if (!await confirmDialog('Load this backup? This will replace all current data.')) return;
  const loaded = await readBackupFile(path);
  if (loaded) {
    state = loaded;
    markDirty();
    await saveState(state);
    showToast('Backup loaded!');
    renderAdminScreen();
  } else {
    showToast('Could not read that backup.');
  }
}

async function loadBackupFromFile() {
  const input = $('#backup-file-input');
  const file = input.files && input.files[0];
  if (!file) { showToast('Choose a .txt backup file first.'); return; }
  if (!await confirmDialog('Load this backup? This will replace all current data.')) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const loaded = JSON.parse(reader.result);
      state = loaded;
      markDirty();
      await saveState(state);
      showToast('Backup loaded!');
      renderAdminScreen();
    } catch (e) {
      showToast('That file could not be read as a backup.');
    }
  };
  reader.readAsText(file);
}

function addCardEditorRow(file) {
  const list = $('#card-editor-list');
  const row = document.createElement('div');
  row.className = 'card-editor-row';
  const objUrl = URL.createObjectURL(file);
  let selectedFrame = FRAME_THEMES[0].id;

  const boosts = {};
  STATS.forEach(s => { boosts[s] = { p25: false, p50: false }; });

  row.innerHTML = `
    <div class="preview"><img src="${objUrl}" alt=""></div>
    <div style="flex:1;min-width:260px;">
      <input type="text" class="pixel-input card-name-input" placeholder="Card name" style="width:100%;margin-bottom:10px;">
      <div class="stat-boost-grid"></div>
    </div>
    <div style="min-width:220px;">
      <div style="margin-bottom:6px;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Frame</div>
      <div class="frame-select-grid"></div>
      <button class="pixel-btn primary small save-card-btn" style="margin-top:14px;">Save Card</button>
    </div>
  `;

  const boostGrid = row.querySelector('.stat-boost-grid');
  STATS.forEach(s => {
    const item = document.createElement('div');
    item.className = 'stat-boost-item';
    item.innerHTML = `<div>${STAT_LABELS[s]}</div>
      <label><input type="checkbox" data-stat="${s}" data-boost="25"> +25</label>
      <label><input type="checkbox" data-stat="${s}" data-boost="50"> +50</label>`;
    item.querySelectorAll('input[type=checkbox]').forEach(cb => {
      cb.addEventListener('change', () => {
        boosts[s][cb.dataset.boost === '25' ? 'p25' : 'p50'] = cb.checked;
      });
    });
    boostGrid.appendChild(item);
  });

  const frameGrid = row.querySelector('.frame-select-grid');
  FRAME_THEMES.forEach(theme => {
    const opt = document.createElement('div');
    opt.className = 'frame-opt' + (theme.id === selectedFrame ? ' selected' : '');
    opt.style.background = theme.base;
    opt.title = theme.name;
    opt.innerHTML = `<img src="${motifDataURL(theme.id, theme, 3)}" style="width:20px;height:20px;">`;
    opt.addEventListener('click', () => {
      selectedFrame = theme.id;
      frameGrid.querySelectorAll('.frame-opt').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
    });
    frameGrid.appendChild(opt);
  });

  row.querySelector('.save-card-btn').addEventListener('click', async () => {
    const name = row.querySelector('.card-name-input').value.trim() || 'Unnamed';
    const btn = row.querySelector('.save-card-btn');
    btn.disabled = true;
    btn.textContent = 'Saving…';
    const imagePath = await saveImage('cards', file);
    const card = createCard({ name, imagePath, frame: selectedFrame, boosts });
    state.cards.push(card);
    markDirty();
    await saveState(state);
    row.remove();
    renderCatalogPreview();
    showToast(`Card "${name}" added!`);
  });

  list.appendChild(row);
}

function renderLocationEditorForm() {
  const list = $('#location-editor-list');
  const row = document.createElement('div');
  row.className = 'location-editor-row';
  const selectedStats = new Set();
  row.innerHTML = `
    <div>
      <input type="file" id="loc-photo-input" accept="image/*" class="pixel-input">
      <div id="loc-preview" style="margin-top:8px;"></div>
    </div>
    <div style="flex:1;min-width:220px;">
      <input type="text" id="loc-name-input" class="pixel-input" placeholder="Location name" style="width:100%;margin-bottom:10px;">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Tag challenge stats</div>
      <div class="loc-tag-grid"></div>
      <button class="pixel-btn primary small" id="save-location-btn" style="margin-top:14px;">Save Location</button>
    </div>
  `;
  const tagGrid = row.querySelector('.loc-tag-grid');
  STATS.forEach(s => {
    const label = document.createElement('label');
    label.style.cssText = 'background:#0d0d1f;padding:6px;display:block;';
    label.innerHTML = `<input type="checkbox" data-stat="${s}"> ${STAT_LABELS[s]}`;
    label.querySelector('input').addEventListener('change', (e) => {
      if (e.target.checked) selectedStats.add(s); else selectedStats.delete(s);
    });
    tagGrid.appendChild(label);
  });

  let chosenFile = null;
  row.querySelector('#loc-photo-input').addEventListener('change', (e) => {
    chosenFile = e.target.files[0] || null;
    const prev = row.querySelector('#loc-preview');
    prev.innerHTML = chosenFile ? `<img src="${URL.createObjectURL(chosenFile)}" style="width:120px;height:80px;object-fit:cover;box-shadow:0 0 0 3px #000;">` : '';
  });

  row.querySelector('#save-location-btn').addEventListener('click', async () => {
    const name = row.querySelector('#loc-name-input').value.trim();
    if (!name) { showToast('Give the location a name first.'); return; }
    if (selectedStats.size === 0) { showToast('Tag at least one challenge stat.'); return; }
    const btn = row.querySelector('#save-location-btn');
    btn.disabled = true; btn.textContent = 'Saving…';
    let imagePath = null;
    if (chosenFile) imagePath = await saveImage('locations', chosenFile);
    const location = {
      id: `loc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      name, imagePath, stats: Array.from(selectedStats), createdAt: Date.now()
    };
    state.locations.push(location);
    if (state.locations.length === 1) {
      state.players.forEach(p => { if (!p.unlockedLocationIds.includes(location.id)) p.unlockedLocationIds.push(location.id); });
    }
    markDirty();
    await saveState(state);
    showToast(`Location "${name}" added!`);
    renderCatalogPreview();
    btn.disabled = false; btn.textContent = 'Save Location';
    row.querySelector('#loc-name-input').value = '';
    row.querySelector('#loc-preview').innerHTML = '';
    row.querySelector('#loc-photo-input').value = '';
    tagGrid.querySelectorAll('input').forEach(cb => cb.checked = false);
    selectedStats.clear();
    chosenFile = null;
  });

  list.innerHTML = '';
  list.appendChild(row);
}

async function renderCatalogPreview() {
  const host = $('#catalog-cards');
  if (!host) return;
  host.innerHTML = '';
  const { imageUrl } = await import('./storage.js');
  for (const card of [...state.cards].reverse().slice(0, 60)) {
    const item = document.createElement('div');
    item.className = 'catalog-item';
    item.innerHTML = `<div>${escapeHtml(card.name)}</div><div id="catimg"></div><div>${totalStat(card)} pts</div>`;
    host.appendChild(item);
    if (card.imagePath) {
      imageUrl(card.imagePath).then(url => {
        if (url) item.querySelector('#catimg').innerHTML = `<img src="${url}">`;
      });
    }
  }
}

// ---------------------------------------------------------------- boot
initTopbarIcons();
showScreen('start');
