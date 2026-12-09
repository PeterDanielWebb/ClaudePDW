import { frameTheme } from './data.js';
import { motifDataURL, cardBackDataURL, sparkleBurstDataURL } from './pixelart.js';
import { topStats, totalStat } from './state.js';
import { imageUrl } from './storage.js';

const STAT_SHORT = {
  muscles: 'MUS', running: 'RUN', funniness: 'FUN', knowledge: 'KNO',
  wisdom: 'WIS', memory: 'MEM', patience: 'PAT', imagination: 'IMA'
};

export function cardFrameStyle(card) {
  const theme = frameTheme(card.frame);
  const extra = card.rarity === 'Legendary'
    ? `, 0 0 16px 4px ${theme.light}`
    : card.rarity === 'Epic' ? `, 0 0 10px 2px ${theme.light}` : '';
  return `background:${theme.base}; box-shadow: inset 0 0 0 4px ${theme.dark}, inset 0 0 0 8px ${theme.light}, 0 4px 0 rgba(0,0,0,0.6)${extra};`;
}

export function rarityExtraClass(card) {
  if (card.rarity === 'Legendary') return ' rarity-legendary';
  if (card.rarity === 'Epic') return ' rarity-epic';
  return '';
}

export function sparkleOverlay(card) {
  if (card.rarity !== 'Epic' && card.rarity !== 'Legendary') return '';
  const url = sparkleBurstDataURL(3);
  const positions = card.rarity === 'Legendary'
    ? [[6, 10], [70, 6], [40, 60], [100, 90]]
    : [[10, 8], [90, 70]];
  return positions.map(([l, t]) =>
    `<img class="card-sparkle" style="left:${l}%;top:${t}%;" src="${url}" alt="">`
  ).join('');
}

export function renderCardCorners(card) {
  const theme = frameTheme(card.frame);
  const url = motifDataURL(card.frame, theme, 6);
  return `
    <img class="card-corner tl" src="${url}" alt="">
    <img class="card-corner tr" src="${url}" alt="">
    <img class="card-corner bl" src="${url}" alt="">
    <img class="card-corner br" src="${url}" alt="">
  `;
}

export async function renderCardElement(card, opts = {}) {
  const { onClick, selected, flipped, size } = opts;
  const el = document.createElement('div');
  el.className = 'card' + (onClick ? ' clickable' : '') + (selected ? ' selected' : '');
  if (size) el.style.width = size + 'px';

  if (flipped) {
    const theme = frameTheme(card.frame);
    el.innerHTML = `<div class="card-frame" style="${cardFrameStyle(card)}">
      <img class="card-back-img" src="${cardBackDataURL(theme)}" alt="face down card">
    </div>`;
  } else {
    const top3 = topStats(card, 3);
    const rows = top3.map((t, i) => `<div class="stat-row rank-${i + 1}"><span>${STAT_SHORT[t.stat]}</span><span>${t.value}</span></div>`).join('');
    el.innerHTML = `
      <div class="card-frame${rarityExtraClass(card)}" style="${cardFrameStyle(card)}">
        ${renderCardCorners(card)}
        ${sparkleOverlay(card)}
        <div class="card-photo-wrap" data-photo></div>
      </div>
      <div class="card-name">${escapeHtml(card.name)}</div>
      <div class="card-rarity">${card.rarity || ''} &middot; Total ${totalStat(card)}</div>
      <div class="card-topstats">${rows}</div>
    `;
    const photoWrap = el.querySelector('[data-photo]');
    if (card.imagePath) {
      imageUrl(card.imagePath).then(url => {
        if (url) photoWrap.innerHTML = `<img src="${url}" alt="${escapeHtml(card.name)}">`;
      });
    } else {
      photoWrap.innerHTML = `<div style="font-size:11px;color:#8884b0;padding:10px;">No Photo</div>`;
    }
  }

  if (onClick) el.addEventListener('click', () => onClick(card, el));
  return el;
}

export function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
