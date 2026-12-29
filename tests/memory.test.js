const fs = require('fs');
function makeEl() {
  const el = {
    children: [], style: { setProperty() {} }, dataset: {}, hidden: false, value: '', textContent: '', innerHTML: '',
    classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, querySelector: () => makeEl(), querySelectorAll: () => [],
    addEventListener() {}, appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { this.children = this.children.filter(x => x !== c); },
    get firstChild() { return this.children[0]; },
    scrollHeight: 0, scrollTop: 0, clientHeight: 0, width: 300, height: 36,
    getContext() { return new Proxy({}, { get: (t, p) => p === 'createLinearGradient' ? () => ({ addColorStop() {} }) : p === 'getImageData' ? () => ({ data: new Uint8ClampedArray(64*36*4) }) : () => {} }); },
    play() { return Promise.resolve(); }, pause() {}, removeAttribute() {},
    canPlayType() { return ''; }, click() {}, dispatchEvent() {},
  };
  return el;
}
const els = {};
global.document = {
  documentElement: makeEl(),
  querySelector: (s) => els[s] || (els[s] = makeEl()),
  querySelectorAll: () => [],
  addEventListener() {},
  createElement: () => makeEl(),
};
global.window = global;
global.location = { origin: 'http://localhost:8787', search: '' };
global.addEventListener = () => {};
global.localStorage = { getItem: () => null, setItem() {} };
global.navigator = { mediaDevices: {} };
global.fetch = () => Promise.reject(new Error('offline'));
global.Image = class {};
global.Event = class { constructor(t) { this.type = t; } };
global.URL.createObjectURL = () => '';
global.Blob = class {};
global.FileReader = class {};
let src = fs.readFileSync(__dirname + '/../public/smart.js', 'utf8').replace("'use strict';", '') + fs.readFileSync(__dirname + '/../public/app.js', 'utf8');
src += `
;(function test() {
  const assert = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } console.log('ok:', msg); };
  assert(isQuestion('chat should I keep going?'), 'question detected');
  assert(isQuestion('what do you guys think'), 'question without ? detected');
  assert(!isQuestion('lets go that was clean'), 'statement not question');
  pushEvent('bigplay', 1); pushEvent('fail', 1); pushEvent('fail', 1);
  onStreamerSpeech('I really want to finish the Civic this year, the car means a lot to me');
  assert(topTopic() === 'the car' || topTopic() === 'dreams & goals', 'topic tracked: ' + topTopic());
  let sawCallback = false;
  for (let i = 0; i < 60; i++) {
    const line = contextLine(pickBot());
    if (/ago|still|remember|Civic|car|dream|fail|rough|comeback|arc/i.test(line)) sawCallback = true;
  }
  assert(sawCallback, 'context lines call back to recent moments');
  console.log('sample context:', contextLine(pickBot()));
  burstQueue.length = 0;
  answerQuestion('chat did you see that play?');
  const texts = burstQueue.map(b => b.text).join(' | ');
  assert(/saw|YES|clipped|forget/i.test(texts), 'did-you-see answered from memory: ' + texts.slice(0, 120));
  burstQueue.length = 0;
  answerQuestion('should I keep working on the car or take a break?');
  assert(burstQueue.length >= 6, 'or-question gets many answers');
  console.log('sample answers:', burstQueue.slice(0, 4).map(b => b.text).join(' | '));
  S.memory.push({ at: Date.now() - 6 * 60 * 1000, kind: 'said', text: 'ancient history' });
  pruneMemory();
  assert(!S.memory.some(m => m.text === 'ancient history'), 'old memory expires');
  assert(memorySummary().includes('said'), 'memory summary for AI prompt');
  const names = bots.slice(0, 120).map((b) => b.name);
  const lower = names.filter((n) => n === n.toLowerCase()).length;
  assert(lower / names.length > 0.75, 'usernames mostly lowercase like real chat (' + lower + '/' + names.length + ')');
  assert(names.every((n) => /^[A-Za-z0-9_]{4,25}$/.test(n)), 'usernames are platform-valid');
  console.log('sample names:', names.slice(0, 12).join(', '));
  assert(handleCommand('!uptime', 'tester') === true, 'chat commands answered');
  assert(handleCommand('!nonsense', 'tester') === false, 'unknown commands ignored');

  // Username audit: distribution should look like real chat, not a wordlist
  const audit = Array.from({length: 2000}, () => realisticName());
  const pct = (f) => audit.filter(f).length / audit.length;
  const stats = {
    lowercase: pct(n => n === n.toLowerCase()),
    digits: pct(n => /[0-9]/.test(n)),
    underscore: pct(n => n.includes('_')),
    avgLen: audit.reduce((a,n)=>a+n.length,0)/audit.length,
    unique: new Set(audit.map(n=>n.toLowerCase())).size / audit.length,
  };
  console.log('username audit:', JSON.stringify(stats), audit.slice(0,16).join(', '));
  assert(stats.lowercase > 0.8 && stats.lowercase < 0.97, 'audit: mostly lowercase, some caps like real chat');
  assert(stats.digits > 0.35 && stats.digits < 0.75, 'audit: digit share realistic');
  assert(stats.underscore > 0.08 && stats.underscore < 0.4, 'audit: underscore share realistic');
  assert(stats.avgLen > 7 && stats.avgLen < 15, 'audit: average length realistic');
  assert(stats.unique > 0.9, 'audit: names rarely repeat');
  assert(audit.every(n => /^[A-Za-z0-9_]{4,25}$/.test(n)), 'audit: all platform-valid');
  const trailingUnderscore = audit.filter(n => /_+$/.test(n)).length;
  assert(trailingUnderscore > 40, 'audit: trailing-underscore taken-name pattern fires (' + trailingUnderscore + '/2000)');
  // Anchored lines reference the actual screen / speech
  S.scene.screenText = 'BOSS FIGHT - PHASE 2';
  S.scene.screenWords = ['boss','fight','phase'];
  S.scene.screenAt = Date.now();
  let sawScreen = false, sawSaid = false;
  for (let i = 0; i < 800; i++) {
    const line = generateLine(pickBot());
    if (/BOSS FIGHT|boss|phase/i.test(line)) sawScreen = true;
    if (/civic/i.test(line)) sawSaid = true;
  }
  assert(sawScreen, 'chat references on-screen text');
  assert(sawSaid, 'chat references what streamer said');
  assert(colorNameOf(240,120,20) === 'orange' && colorNameOf(40,60,220) === 'blue', 'scene color naming works');

  assert(versionNewer('v1.3.0','1.2.0') && !versionNewer('v1.2.0','1.2.0') && !versionNewer('v1.1.9','1.2.0'), 'update version compare works');
  const lore = coinLore('boss');
  assert(lore && S.lore.includes(lore), 'channel lore coined and stored: ' + lore);
  assert(flowMultiplier() > 0, 'chat flow multiplier active');
  const recap = buildRecap();
  assert(recap && typeof recap.peak === 'number' && Array.isArray(recap.topChatters), 'stream recap builds');
  S.slowMode = true; S.subOnly = true;
  assert(pickBot().badge !== undefined, 'sub-only pick works');
  S.slowMode = false; S.subOnly = false;

  assert(coinEmote().length >= 4 && emoteLine().includes(S.channelEmote), 'channel emote coined and spammed: ' + S.channelEmote);
  assert(['morning','afternoon','evening','late night'].includes(daypart()) && daypartLine().length > 3, 'time-of-day crowd works');
  S.live = true; soundHist = []; lastSoundEventAt = 0;
  let kind = null;
  for (let i = 0; i < 10; i++) kind = analyzeSound(0.01);
  lastSoundEventAt = 0;
  for (let i = 0; i < 4; i++) kind = analyzeSound(0.5) || kind;
  assert(kind === 'drop' || kind === 'burst' || kind === 'beat', 'sound pattern detected: ' + kind);

  S.pack = 'fps'; assert(packLine().length > 3, 'game pack lines work');
  S.pack = 'general'; assert(packLine() === null, 'general pack adds nothing');
  S.language = 'es'; assert(localizedLine().length > 3 && localizedName().length >= 4, 'localization works');
  S.language = 'en';
  assert(installPlugin({ name: 'Test Pack', lines: ['plugin line here'] }) === null && pluginLine() === 'plugin line here', 'plugin API installs and speaks');
  assert(validatePlugin({}) !== null, 'plugin validation rejects nameless');
  const raidBot = makeBot(); raidBot.source = 'raid';
  assert(typeof styleBySource(raidBot, 'lets go') === 'string', 'source styling works');

  // Regressions fixed in v1.5.0
  bots.length = 0; for (let i = 0; i < 1500; i++) makeBot();
  assert(bots.length <= MAX_BOTS, 'crowd size stays bounded on long streams: ' + bots.length);
  const troll = makeBot(); currentTroll = troll; resolveTroll(true);
  assert(!bots.includes(troll), 'banned troll actually leaves chat');
  for (let i = 0; i < 300; i++) makeBot();
  S.subOnly = true; assert(Array.from({ length: 300 }, () => pickBot()).every((b) => b.badge), 'sub-only means subs only'); S.subOnly = false;
  const typo = makeTypo('this is because of the car');
  assert(typo && typo.text !== 'this is because of the car' && !typo.text.split(' ').includes(typo.fix), 'typo corrections match a real typo');
  const said = Array.from({ length: 60 }, () => lineKey(freshLine(pickBot())));
  assert(new Set(said.filter(Boolean)).size > 55, 'chat rarely repeats itself: ' + new Set(said).size + '/60 unique');
  const priv = ':bob!bob@bob.tmi.twitch.tv PRIVMSG #chan :i have 366 wins';
  assert(parseTwitchLine('@color=#FF0000;display-name=Bob ' + priv).text === 'i have 366 wins', 'twitch message parsed');
  assert(parseTwitchLine(priv).name === 'bob', 'twitch message without tags parsed');
  assert(JSON.parse(withAiKey('{"ai":{"key":"sk-secret"}}', '')).ai.key === '', 'exports never contain the API key');
  S.lastRaidAt = 0; assert(styleBySource(raidBot, 'nice') === 'nice', 'raiders calm down after the raid');
  $('#emoteChips').checked = true;
  installPlugin({ name: 'E', emotes: ['cozyW'] });
  assert(Array.from({ length: 300 }, anyEmote).includes('cozyW') && emoteChipify('cozyW').includes('emoteChip'), 'plugin emotes are used');
  removePlugin('E'); assert(!pluginEmotes().includes('cozyW'), 'plugins can be removed');
  S.target = 0; S.viewers = 0;
  assert(kickText('nice [emote:37226:KEKW] gg') === 'nice KEKW gg', 'kick emotes show as names');
  assert(readable('#b22222') !== '#b22222' && readable('#ffd700') === '#ffd700', 'dark names are lifted, bright ones left alone');

  // Smart chat
  const p1 = parseSmart('Sure! {"scene":"fighting a boss","chat":[["a","dodge \\\\"left\\\\" now"],["b","he has 20 hp"],["c","cut o');
  assert(p1.scene === 'fighting a boss' && p1.chat.length === 2 && p1.chat[0][1] === 'dodge "left" now', 'half-finished AI answers still give chat');
  $('#aiPreset').value = 'gemini'; $('#aiKey').value = 'k'; $('#aiEndpoint').value = 'https://x'; $('#aiEnabled').checked = true;
  S.live = true; S.viewers = 250; AI.downUntil = 0; AI.keyProblem = '';
  assert(smartLive(), 'smart chat takes over when live with a key');
  AI.usage = { day: pacificDay(), used: {}, out: {} }; S.liveSince = Date.now();
  const perStream = 5 * 3600e3 / smartGap();
  assert(perStream > 600 && perStream < 1000, 'free looks last a 5 hour stream: ' + Math.round(perStream));
  smartError(429, '[{"error":{"message":"quota","details":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}]}}]', GOOGLE_FREE[0].model, true);
  assert(pickModel() === GOOGLE_FREE[1].model, 'second free model takes over when the first runs out');
  smartError(429, '{"error":{"message":"Please retry in 20s"}}', GOOGLE_FREE[1].model, true);
  assert(pickModel() === '', 'waits when asked to slow down');
  smartPause(); assert(!smartLive() && AI.downUntil - Date.now() < 21000, 'built-in chat fills in during the wait');
  AI.skip = {}; AI.downUntil = 0; AI.usage.out = {};
  smartError(400, '{"error":{"message":"API key not valid. Please pass a valid API key."}}', GOOGLE_FREE[0].model, true);
  assert(!smartReady() && /key/.test(AI.keyProblem), 'a wrong key says so and stops asking');
  AI.keyProblem = ''; burstQueue.length = 0;
  onStreamerSpeech('which way should I go?');
  assert(AI.want.question && AI.want.urgent && !burstQueue.length, 'spoken questions go to the AI, not canned answers');
  smartCast();
  const sp = smartPrompt(AI.want, 6, 2);
  assert(sp.user.includes('which way should I go?') && sp.user.includes(AI.cast[0].bot.name) && !/5 minutes/.test(sp.system + sp.user), 'the AI gets the question and the cast');
  AI.queue = []; smartPlay([[AI.cast[0].bot.name, 'left, the right side is a dead end'], [AI.cast[1].bot.name, 'left, the right side is a dead end'], [nm(), 'fake streamer line'], [AI.cast[2].bot.name, 'nah go right']], 20000, AI.want);
  assert(AI.queue.length === 2 && AI.queue[0].at - Date.now() < 1500 && AI.queue[1].at > AI.queue[0].at, 'answers start fast, in order, no repeats, never as the streamer');
  AI.want = null; S.live = false; $('#aiEnabled').checked = false;
  console.log('ALL TESTS PASSED');
  process.exit(0);
})();`;
eval(src);
