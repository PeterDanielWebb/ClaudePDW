// Core static game data: stats, frame themes, challenges, survey questions.

export const STATS = [
  'muscles', 'running', 'funniness', 'knowledge',
  'wisdom', 'memory', 'patience', 'imagination'
];

export const STAT_LABELS = {
  muscles: 'Muscles',
  running: 'Running',
  funniness: 'Funniness',
  knowledge: 'Knowledge',
  wisdom: 'Wisdom',
  memory: 'Memory',
  patience: 'Patience',
  imagination: 'Imagination'
};

// 11 frame themes used for card borders AND booster packs.
export const FRAME_THEMES = [
  { id: 'plant',      name: 'Plant',       color: 'green',  dark: '#1f6b2b', base: '#3fae49', light: '#8fe29a', accent: '#eafff0' },
  { id: 'clouds',     name: 'Clouds',      color: 'cyan',   dark: '#1a7f91', base: '#4fd0e3', light: '#c9f6fb', accent: '#ffffff' },
  { id: 'candy',      name: 'Candy',       color: 'pink',   dark: '#a6346d', base: '#ef6fa7', light: '#ffd1e6', accent: '#fff0f7' },
  { id: 'sunshine',   name: 'Sunshine',    color: 'yellow', dark: '#c98f00', base: '#ffd23f', light: '#fff4c2', accent: '#fffaf0' },
  { id: 'fire',       name: 'Fire',        color: 'red',    dark: '#8f1f12', base: '#e6452e', light: '#ffb199', accent: '#fff3ea' },
  { id: 'moon',       name: 'Moon',        color: 'black',  dark: '#0d0d14', base: '#2b2b38', light: '#8a8aa3', accent: '#f1f1fb' },
  { id: 'lake',       name: 'Lake',        color: 'blue',   dark: '#1c4a73', base: '#3b82c4', light: '#bfe3ff', accent: '#f2fbff' },
  { id: 'flower',     name: 'Flower',      color: 'teal',   dark: '#146b61', base: '#2bb3a3', light: '#aef0e6', accent: '#f0fffb' },
  { id: 'fallleaves', name: 'Fall Leaves', color: 'orange', dark: '#9c4a12', base: '#e8792b', light: '#ffcf9e', accent: '#fff6ec' },
  { id: 'mountain',   name: 'Mountain',    color: 'grey',   dark: '#4b505c', base: '#8c93a1', light: '#e3e6ea', accent: '#ffffff' },
  { id: 'tree',       name: 'Tree',        color: 'brown',  dark: '#4e3015', base: '#8a5a34', light: '#d8b28a', accent: '#fff8ef' }
];

export function frameTheme(id) {
  return FRAME_THEMES.find(f => f.id === id) || FRAME_THEMES[0];
}

// 97 exploration challenges, grouped by required stat.
export const CHALLENGES = [
  // Muscles
  { n: 1, name: 'A Heavy Boulder', stat: 'muscles' },
  { n: 2, name: 'The Giant Tug-of-War', stat: 'muscles' },
  { n: 3, name: 'The Impossible Push-Up', stat: 'muscles' },
  { n: 4, name: 'The Stuck Garage Door', stat: 'muscles' },
  { n: 5, name: "The Giant's Grip", stat: 'muscles' },
  { n: 6, name: 'The Mountain of Groceries', stat: 'muscles' },
  { n: 7, name: 'The Wrestling Champion', stat: 'muscles' },
  { n: 8, name: 'The Heavy Treasure Chest', stat: 'muscles' },
  { n: 9, name: 'The Mighty Ogre', stat: 'muscles' },
  { n: 10, name: 'The Collapsing Tower', stat: 'muscles' },
  { n: 11, name: "The Giant's Hammer", stat: 'muscles' },
  { n: 12, name: 'The Iron Gate', stat: 'muscles' },
  { n: 13, name: 'The Monster Truck Pull', stat: 'muscles' },
  // Running
  { n: 14, name: 'The Racing Cheetah', stat: 'running' },
  { n: 15, name: 'The Runaway Ball', stat: 'running' },
  { n: 16, name: 'The School Bus Departure', stat: 'running' },
  { n: 17, name: 'The Speeding Train', stat: 'running' },
  { n: 18, name: 'The 100-Meter Dash', stat: 'running' },
  { n: 19, name: 'The Neighborhood Race', stat: 'running' },
  { n: 20, name: 'The Escaping Robot', stat: 'running' },
  { n: 21, name: 'The Chasing Dinosaur', stat: 'running' },
  { n: 22, name: 'The Obstacle Course', stat: 'running' },
  { n: 23, name: 'The Lightning Bolt', stat: 'running' },
  { n: 24, name: 'The Marathon Challenge', stat: 'running' },
  { n: 25, name: 'The Fastest Kid in Town', stat: 'running' },
  // Funniness
  { n: 26, name: 'The Grumpy Grandparent', stat: 'funniness' },
  { n: 27, name: 'The Boring Birthday Party', stat: 'funniness' },
  { n: 28, name: 'The Serious Judge', stat: 'funniness' },
  { n: 29, name: 'The Pouting Sibling', stat: 'funniness' },
  { n: 30, name: 'The Grumpy Troll', stat: 'funniness' },
  { n: 31, name: 'The Comedy Champion', stat: 'funniness' },
  { n: 32, name: 'The Awkward Silence', stat: 'funniness' },
  { n: 33, name: "The World's Saddest Clown", stat: 'funniness' },
  { n: 34, name: 'The No-Smiling Contest', stat: 'funniness' },
  { n: 35, name: 'The Grumpy Dragon', stat: 'funniness' },
  { n: 36, name: 'The Royal Court of Seriousness', stat: 'funniness' },
  { n: 37, name: 'The Unimpressed Audience', stat: 'funniness' },
  // Knowledge
  { n: 38, name: 'The Impossible Trivia Quiz', stat: 'knowledge' },
  { n: 39, name: 'The Riddle Master', stat: 'knowledge' },
  { n: 40, name: 'The Dinosaur Expert', stat: 'knowledge' },
  { n: 41, name: 'The Encyclopedia', stat: 'knowledge' },
  { n: 42, name: 'The Secret Code', stat: 'knowledge' },
  { n: 43, name: 'The Math Wizard', stat: 'knowledge' },
  { n: 44, name: 'The History Professor', stat: 'knowledge' },
  { n: 45, name: 'The Science Experiment', stat: 'knowledge' },
  { n: 46, name: 'The Ancient Scroll', stat: 'knowledge' },
  { n: 47, name: 'The Mystery Library', stat: 'knowledge' },
  { n: 48, name: 'The Alien Intelligence Test', stat: 'knowledge' },
  { n: 49, name: 'The Ultimate Bible Quiz', stat: 'knowledge' },
  // Wisdom
  { n: 50, name: 'The Tempting Shortcut', stat: 'wisdom' },
  { n: 51, name: 'The Foolish Decision', stat: 'wisdom' },
  { n: 52, name: 'The Angry Argument', stat: 'wisdom' },
  { n: 53, name: "The Trickster's Bargain", stat: 'wisdom' },
  { n: 54, name: 'The Unfair Deal', stat: 'wisdom' },
  { n: 55, name: 'The Difficult Choice', stat: 'wisdom' },
  { n: 56, name: "The King's Dilemma", stat: 'wisdom' },
  { n: 57, name: 'The Dangerous Shortcut', stat: 'wisdom' },
  { n: 58, name: 'The Deceptive Villain', stat: 'wisdom' },
  { n: 59, name: 'The Council of Elders', stat: 'wisdom' },
  { n: 60, name: 'The Three Impossible Choices', stat: 'wisdom' },
  { n: 61, name: 'The Consequences of Tomorrow', stat: 'wisdom' },
  // Memory
  { n: 62, name: 'The Forgotten Password', stat: 'memory' },
  { n: 63, name: 'The Shopping List', stat: 'memory' },
  { n: 64, name: 'The Missing Birthday', stat: 'memory' },
  { n: 65, name: 'The Memorization Master', stat: 'memory' },
  { n: 66, name: 'The Secret Combination', stat: 'memory' },
  { n: 67, name: 'The Ancient Prophecy', stat: 'memory' },
  { n: 68, name: 'The Missing Treasure Map', stat: 'memory' },
  { n: 69, name: 'The Sequence of 100 Numbers', stat: 'memory' },
  { n: 70, name: 'The Forgetful Wizard', stat: 'memory' },
  { n: 71, name: 'The Name Remembering Contest', stat: 'memory' },
  { n: 72, name: 'The Library of Lost Books', stat: 'memory' },
  { n: 73, name: 'The Forgotten Kingdom', stat: 'memory' },
  // Patience
  { n: 74, name: 'The Endless Waiting Room', stat: 'patience' },
  { n: 75, name: 'The Slow-Moving Snail', stat: 'patience' },
  { n: 76, name: 'The 1,000-Piece Puzzle', stat: 'patience' },
  { n: 77, name: 'The Long Grocery Line', stat: 'patience' },
  { n: 78, name: 'The Never-Ending Story', stat: 'patience' },
  { n: 79, name: 'The Waiting Game', stat: 'patience' },
  { n: 80, name: 'The Fishing Contest', stat: 'patience' },
  { n: 81, name: 'The Annoying Little Brother', stat: 'patience' },
  { n: 82, name: 'The Slow Internet Connection', stat: 'patience' },
  { n: 83, name: 'The Stubborn Goat', stat: 'patience' },
  { n: 84, name: 'The Impossible Board Game', stat: 'patience' },
  { n: 85, name: 'The 100-Year Sleep', stat: 'patience' },
  // Imagination
  { n: 86, name: 'The Boredom Monster', stat: 'imagination' },
  { n: 87, name: 'The Blank Canvas', stat: 'imagination' },
  { n: 88, name: 'The Impossible Invention', stat: 'imagination' },
  { n: 89, name: 'The Imaginary Dragon', stat: 'imagination' },
  { n: 90, name: 'The Boring Playground', stat: 'imagination' },
  { n: 91, name: 'The Empty Cardboard Box', stat: 'imagination' },
  { n: 92, name: 'The Dreamless World', stat: 'imagination' },
  { n: 93, name: 'The Alien Civilization', stat: 'imagination' },
  { n: 94, name: 'The Impossible Story', stat: 'imagination' },
  { n: 95, name: 'The Magical Portal', stat: 'imagination' },
  { n: 96, name: 'The Uninvented Machine', stat: 'imagination' },
  { n: 97, name: 'The World Without Color', stat: 'imagination' }
];

export function challengesForStat(stat) {
  return CHALLENGES.filter(c => c.stat === stat);
}

// Survey questions, grouped by stat. "{A}" and "{B}" are replaced with card names.
export const SURVEY_QUESTIONS = {
  muscles: [
    'Who would win in an arm-wrestling contest, {A} or {B}?',
    'Who could carry the heaviest box, {A} or {B}?',
    'Who could do the most push-ups, {A} or {B}?',
    'Who could lift the biggest rock, {A} or {B}?',
    'Who would win a tug-of-war, {A} or {B}?',
    'Who could carry the most groceries, {A} or {B}?',
    'Who could hold a heavy object the longest, {A} or {B}?',
    'Who could do the most pull-ups, {A} or {B}?',
    'Who could move a couch by themselves, {A} or {B}?',
    'Who would win a strength competition, {A} or {B}?'
  ],
  running: [
    'Who would win in a race to touch the car, {A} or {B}?',
    'Who could run around the house the fastest, {A} or {B}?',
    'Who would win a race to the mailbox, {A} or {B}?',
    'Who could run the fastest across a playground, {A} or {B}?',
    'Who would win a race up the driveway, {A} or {B}?',
    'Who could run the longest without stopping, {A} or {B}?',
    'Who would win a race through an obstacle course, {A} or {B}?',
    'Who could chase down a runaway ball, {A} or {B}?',
    'Who would win a race to the front door, {A} or {B}?',
    'Who could run the fastest while carrying something, {A} or {B}?'
  ],
  funniness: [
    'Who could make everyone laugh the fastest, {A} or {B}?',
    'Who tells the funniest jokes, {A} or {B}?',
    'Who makes the silliest faces, {A} or {B}?',
    "Who could make someone laugh when they're grumpy, {A} or {B}?",
    'Who would be the funniest comedian, {A} or {B}?',
    'Who says the funniest unexpected things, {A} or {B}?',
    'Who could make a boring situation funny, {A} or {B}?',
    'Who has the funniest laugh, {A} or {B}?',
    'Who would be funniest in a silly costume, {A} or {B}?',
    'Who could make a whole room laugh, {A} or {B}?'
  ],
  knowledge: [
    'Who knows the most facts about animals, {A} or {B}?',
    'Who could answer the most trivia questions, {A} or {B}?',
    'Who knows the most about dinosaurs, {A} or {B}?',
    'Who could name the most countries, {A} or {B}?',
    'Who knows the most Bible stories, {A} or {B}?',
    'Who could identify the most birds, {A} or {B}?',
    'Who knows the most about science, {A} or {B}?',
    'Who could answer the hardest history question, {A} or {B}?',
    'Who knows the most about space, {A} or {B}?',
    'Who could win a general knowledge quiz, {A} or {B}?'
  ],
  wisdom: [
    'Who would give the best advice to a friend, {A} or {B}?',
    'Who would make the best decision in a difficult situation, {A} or {B}?',
    'Who would know what to do if everyone was arguing, {A} or {B}?',
    'Who would make the best choice when faced with a big temptation, {A} or {B}?',
    "Who would be best at solving a family disagreement, {A} or {B}?",
    "Who would know when it's better to be quiet than to speak, {A} or {B}?",
    'Who would make the best decision with a limited amount of money, {A} or {B}?',
    'Who would know how to help someone who made a big mistake, {A} or {B}?',
    'Who would be best at thinking through the consequences of a decision, {A} or {B}?',
    'Who would make the best judge in a disagreement, {A} or {B}?'
  ],
  memory: [
    'Who could remember what they ate for breakfast last Tuesday, {A} or {B}?',
    'Who remembers the most birthdays, {A} or {B}?',
    'Who could remember the words to the most songs, {A} or {B}?',
    'Who could remember where everyone left their shoes, {A} or {B}?',
    'Who remembers the most details about a vacation, {A} or {B}?',
    'Who could memorize a phone number the fastest, {A} or {B}?',
    'Who remembers the most things from a book, {A} or {B}?',
    'Who could remember the rules of a complicated game, {A} or {B}?',
    'Who remembers the most funny things people have said, {A} or {B}?',
    'Who could remember the most items on a shopping list, {A} or {B}?'
  ],
  patience: [
    'Who could wait the longest for a surprise, {A} or {B}?',
    'Who could sit quietly the longest, {A} or {B}?',
    'Who would be best at waiting in a really long line, {A} or {B}?',
    'Who could build the biggest LEGO set without getting frustrated, {A} or {B}?',
    "Who could wait the longest without asking when dinner is ready, {A} or {B}?",
    'Who would be best at teaching someone something difficult, {A} or {B}?',
    'Who could work on a puzzle the longest, {A} or {B}?',
    'Who would stay calm when something takes a really long time, {A} or {B}?',
    'Who could listen to someone tell a very long story, {A} or {B}?',
    'Who could spend the longest time fishing without catching anything, {A} or {B}?'
  ],
  imagination: [
    'Who could invent the most interesting imaginary creature, {A} or {B}?',
    'Who would come up with the best superhero name, {A} or {B}?',
    'Who could invent the coolest new amusement park, {A} or {B}?',
    'Who would create the most interesting imaginary world, {A} or {B}?',
    'Who could come up with the best story, {A} or {B}?',
    'Who could turn an ordinary cardboard box into something amazing, {A} or {B}?',
    'Who would invent the coolest new machine, {A} or {B}?',
    'Who could imagine the most unusual adventure, {A} or {B}?',
    'Who would design the most interesting treehouse, {A} or {B}?',
    'Who could invent the best new holiday, {A} or {B}?'
  ]
};

export function randomSurveyQuestion() {
  const stat = STATS[Math.floor(Math.random() * STATS.length)];
  const list = SURVEY_QUESTIONS[stat];
  const text = list[Math.floor(Math.random() * list.length)];
  return { stat, text };
}
