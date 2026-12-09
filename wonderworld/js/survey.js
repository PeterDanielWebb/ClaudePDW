import { pickTwoRandomCards, applySurveyResult, SURVEY_REWARD } from './state.js';
import { randomSurveyQuestion } from './data.js';
import { renderCardElement, escapeHtml } from './cardui.js';

// Shows the survey overlay (if there are at least 2 cards) and resolves once
// the player has picked a winner. Returns null if there weren't enough cards.
export function runSurvey(state, { awardCoins = false, player = null, onCoinsAwarded = null } = {}) {
  return new Promise((resolve) => {
    const pair = pickTwoRandomCards(state.cards);
    if (!pair) { resolve(null); return; }
    const [a, b] = pair;
    const { stat, text } = randomSurveyQuestion();
    const questionText = text.replace('{A}', `<b>${escapeHtml(a.name)}</b>`).replace('{B}', `<b>${escapeHtml(b.name)}</b>`);

    const overlay = document.getElementById('survey-overlay');
    const box = document.getElementById('survey-box-inner');
    box.innerHTML = `
      <div class="retro-heading" style="font-size:22px;margin-bottom:6px;">Quick Question!</div>
      <div class="survey-question">${questionText}</div>
      <div class="survey-cards" id="survey-cards-row"></div>
      <div class="survey-reward" id="survey-reward-note"></div>
    `;
    if (awardCoins) {
      box.querySelector('#survey-reward-note').textContent = `Answer to earn ${SURVEY_REWARD} coins!`;
    }
    const row = box.querySelector('#survey-cards-row');

    const finish = async (winner, loser) => {
      applySurveyResult(winner, loser, stat);
      if (awardCoins && player) {
        player.coins += SURVEY_REWARD;
        if (onCoinsAwarded) onCoinsAwarded(SURVEY_REWARD);
      }
      overlay.classList.remove('active');
      resolve({ winner, loser, stat });
    };

    renderCardElement(a, { onClick: () => finish(a, b) }).then(el => row.appendChild(el));
    renderCardElement(b, { onClick: () => finish(b, a) }).then(el => row.appendChild(el));

    overlay.classList.add('active');
  });
}
