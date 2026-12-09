import { STATS, FRAME_THEMES, CHALLENGES } from './data.js';

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function createDefaultState() {
  return {
    version: 1,
    createdAt: Date.now(),
    cards: [],
    locations: [],
    players: [],
    packState: {},
    activePlayerId: null,
    lastAutoBackup: 0
  };
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function randomBaseStat() {
  return 9 + Math.floor(Math.random() * 15); // 9..23 inclusive
}

export function totalStat(card) {
  return STATS.reduce((sum, s) => sum + (card.stats[s] || 0), 0);
}

export function topStats(card, n = 3) {
  return STATS
    .map(s => ({ stat: s, value: card.stats[s] || 0 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, n);
}

function rarityFromBoostSum(boostSum) {
  if (boostSum >= 300) return 'Legendary';
  if (boostSum >= 150) return 'Epic';
  if (boostSum >= 75) return 'Rare';
  if (boostSum >= 25) return 'Uncommon';
  return 'Common';
}

// boosts: { [stat]: { p25: bool, p50: bool } }
export function createCard({ name, imagePath, frame, boosts = {} }) {
  const stats = {};
  let boostSum = 0;
  for (const s of STATS) {
    let v = randomBaseStat();
    const b = boosts[s] || {};
    if (b.p25) { v += 25; boostSum += 25; }
    if (b.p50) { v += 50; boostSum += 50; }
    stats[s] = v;
  }
  return {
    id: uid('card'),
    name: name || 'Unnamed',
    imagePath: imagePath || null,
    frame: frame || FRAME_THEMES[0].id,
    stats,
    xp: 100,
    rarity: rarityFromBoostSum(boostSum),
    superchargeCount: 0,
    createdAt: Date.now()
  };
}

export function supercharge(card) {
  const stat = STATS[Math.floor(Math.random() * STATS.length)];
  card.stats[stat] += 3;
  card.superchargeCount = (card.superchargeCount || 0) + 1;
  return stat;
}

// Rank cards descending by total stat. Returns [{card, rank}] where rank 1 = highest.
export function rankCards(cards) {
  return [...cards]
    .sort((a, b) => totalStat(b) - totalStat(a))
    .map((card, i) => ({ card, rank: i + 1 }));
}

function weightedPick(ranked, rng = Math.random) {
  const totalWeight = ranked.reduce((sum, r) => sum + r.rank, 0);
  let roll = rng() * totalWeight;
  for (const r of ranked) {
    if (roll < r.rank) return r.card;
    roll -= r.rank;
  }
  return ranked[ranked.length - 1].card;
}

// Draw 5 cards for a booster pack of the given theme from the whole catalog.
export function drawBoosterCards(allCards, themeId) {
  if (allCards.length === 0) return [];
  const drawn = [];
  const usedIds = new Set();

  const drawFrom = (pool) => {
    const available = pool.filter(c => !usedIds.has(c.id));
    const sourcePool = available.length > 0 ? available : pool;
    const ranked = rankCards(sourcePool);
    const card = weightedPick(ranked);
    usedIds.add(card.id);
    return card;
  };

  for (let i = 0; i < 3; i++) {
    drawn.push(drawFrom(allCards));
  }
  const colorPool = allCards.filter(c => c.frame === themeId);
  const basePool = colorPool.length > 0 ? colorPool : allCards;
  for (let i = 0; i < 2; i++) {
    drawn.push(drawFrom(basePool));
  }
  return drawn;
}

export function orderForReveal(cards) {
  return [...cards].sort((a, b) => totalStat(a) - totalStat(b));
}

export function packPrice(state, themeId) {
  const ps = ensurePackState(state, themeId);
  return Math.round((5 + 0.3 * ps.purchasesToday) * 100) / 100;
}

function ensurePackState(state, themeId) {
  if (!state.packState[themeId] || state.packState[themeId].lastResetDate !== todayStr()) {
    state.packState[themeId] = { purchasesToday: 0, lastResetDate: todayStr() };
  }
  return state.packState[themeId];
}

export function recordPackPurchase(state, themeId) {
  const ps = ensurePackState(state, themeId);
  ps.purchasesToday += 1;
}

export function newPlayer(state, name) {
  const player = {
    id: uid('player'),
    name,
    avatarSeed: uid('seed'),
    coins: 35,
    energy: 100,
    energyMax: 100,
    lastEnergyTick: Date.now(),
    exploreCount: 0,
    ownedCardIds: [],
    unlockedLocationIds: [],
    trashStart: null,
    onboarding: { boughtFirstPack: false, sawExploreHint: false },
    createdAt: Date.now()
  };
  if (state.locations.length > 0) {
    const first = [...state.locations].sort((a, b) => a.createdAt - b.createdAt)[0];
    player.unlockedLocationIds.push(first.id);
  }
  state.players.push(player);
  return player;
}

export function checkLocationUnlocks(state, player) {
  const milestones = Math.floor(player.ownedCardIds.length / 30);
  const alreadyAuto = player._autoUnlocks || 0;
  const unlocked = [];
  if (milestones > alreadyAuto) {
    const locked = state.locations.filter(l => !player.unlockedLocationIds.includes(l.id));
    for (let i = alreadyAuto; i < milestones && locked.length > 0; i++) {
      const idx = Math.floor(Math.random() * locked.length);
      const loc = locked.splice(idx, 1)[0];
      player.unlockedLocationIds.push(loc.id);
      unlocked.push(loc);
    }
    player._autoUnlocks = milestones;
  }
  return unlocked;
}

export function giveCardToPlayer(state, player, card) {
  if (player.ownedCardIds.includes(card.id)) {
    const stat = supercharge(card);
    return { supercharged: true, stat };
  }
  player.ownedCardIds.push(card.id);
  const newlyUnlocked = checkLocationUnlocks(state, player);
  return { supercharged: false, newlyUnlocked };
}

export const ENERGY_REGEN_MS = 15000;
export const EXPLORE_ENERGY_COST = 10;
export const TRASH_DURATION_MS = 2 * 60 * 1000;
export const TRASH_REWARD = 5;
export const SURVEY_REWARD = 2;

export function tickEnergy(player) {
  const now = Date.now();
  const elapsed = now - (player.lastEnergyTick || now);
  if (elapsed <= 0) return;
  const gained = Math.floor(elapsed / ENERGY_REGEN_MS);
  if (gained > 0) {
    player.energy = Math.min(player.energyMax, player.energy + gained);
    player.lastEnergyTick += gained * ENERGY_REGEN_MS;
  }
}

export function startTrash(player) {
  if (player.trashStart) return false;
  player.trashStart = Date.now();
  return true;
}

export function checkTrash(player) {
  if (!player.trashStart) return false;
  if (Date.now() - player.trashStart >= TRASH_DURATION_MS) {
    player.trashStart = null;
    player.coins += TRASH_REWARD;
    return true;
  }
  return false;
}

export function trashProgress(player) {
  if (!player.trashStart) return 0;
  return Math.min(1, (Date.now() - player.trashStart) / TRASH_DURATION_MS);
}

function maxOwnedStatValue(state, player) {
  const owned = state.cards.filter(c => player.ownedCardIds.includes(c.id));
  let max = 10;
  for (const c of owned) {
    for (const s of STATS) max = Math.max(max, c.stats[s]);
  }
  return max;
}

// Produces the encounter for an exploration attempt at a location.
export function pickEncounter(state, player, location) {
  const roll = Math.random() * 100;
  if (roll < 2) {
    const candidates = state.cards.filter(c => !player.ownedCardIds.includes(c.id));
    const pool = candidates.length > 0 ? candidates : state.cards;
    const card = pool[Math.floor(Math.random() * pool.length)];
    return { type: 'freecard', card };
  }
  if (roll < 12 && state.cards.length > 0) {
    const card = state.cards[Math.floor(Math.random() * state.cards.length)];
    const best = topStats(card, 1)[0];
    return { type: 'special', stat: best.stat, statValue: best.value, opponentCard: card };
  }
  const tags = location.stats && location.stats.length > 0 ? location.stats : STATS;
  const stat = tags[Math.floor(Math.random() * tags.length)];
  const pool = CHALLENGES.filter(c => c.stat === stat);
  const challenge = pool.length > 0
    ? pool[Math.floor(Math.random() * pool.length)]
    : { name: 'The Unknown Challenge', stat };
  const n = Math.max(5, maxOwnedStatValue(state, player));
  const statValue = 5 + Math.floor(Math.random() * (n - 5 + 1));
  return { type: 'normal', stat, statValue, challengeName: challenge.name };
}

// One "TRY" attempt: compares a card's stat value against the difficulty's.
export function resolveAttempt(cardStatValue, diffStatValue) {
  let cardChances = cardStatValue;
  let diffChances = diffStatValue;
  if (cardStatValue > diffStatValue) cardChances += 20;
  else if (diffStatValue > cardStatValue) diffChances += 20;
  const total = cardChances + diffChances;
  const roll = Math.random() * total;
  return roll < cardChances ? 'player' : 'difficulty';
}

export function explorationReward(player) {
  return Math.round((1 + 0.02 * player.exploreCount) * 100) / 100;
}

export function applySurveyResult(winnerCard, loserCard, stat) {
  winnerCard.stats[stat] = Math.max(1, Math.round(winnerCard.stats[stat] * 1.10));
  loserCard.stats[stat] = Math.max(1, Math.round(loserCard.stats[stat] * 0.94));
}

export function pickTwoRandomCards(cards) {
  if (cards.length < 2) return null;
  const a = cards[Math.floor(Math.random() * cards.length)];
  let b = cards[Math.floor(Math.random() * cards.length)];
  let guard = 0;
  while (b.id === a.id && guard++ < 20) {
    b = cards[Math.floor(Math.random() * cards.length)];
  }
  if (b.id === a.id) return null;
  return [a, b];
}
