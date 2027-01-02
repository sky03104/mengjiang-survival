// 萌將生存：主程式。step(dt) 只算邏輯、draw() 只畫圖，兩者分開，畫面掉格不影響勝負。
{
const $ = id => document.getElementById(id), TAU = 6.2832, KY = 1.45;   // KY：地面有俯角，上下距離要放大才會是圓
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IMG = {}, WHITE = {}; let ART, HOME, W = null, mystery = false, hero = LINEUP[0], mode = 'load', pend = 0;

/* ── 聲音（音效即時合成；背景音樂是 assets/bgm 的錄音，載不到才用即時合成的） ── */
let ac, master, musB, sfxB, out, muted = false, lastS = {};   // musB 音樂、sfxB 音效，各自的音量
const VOL = { m: 60, s: 60 }, volOf = n => (n / 70) ** 1.5;   // 滑桿 0～100，預設 60（咖哩選的），70＝1.66 版以前的大小
try { const [m, s] = localStorage.getItem('musou-vol').split(',').map(Number); if (m >= 0 && m <= 100) VOL.m = m; if (s >= 0 && s <= 100) VOL.s = s; } catch {}
try { muted = localStorage.getItem('musou-mute') === '1'; } catch {}
function audioOn() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination); [musB, sfxB] = [VOL.m, VOL.s].map(n => { const g = ac.createGain(); g.gain.value = volOf(n); g.connect(master); return g; }); for (const k in SONGS) (SONGS[k].bus = ac.createGain()).connect(musB); setInterval(music, 120); }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
function tone(type, a, b, d, v, at = 0) {
  if (!ac || muted) return; const t = Math.max(0, ac.currentTime + at), o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(out || sfxB); o.start(t); o.stop(t + d + .02);
}
const SFX = {
  // 選角：木琴「叮咚」加一聲「啾」，音階跟首頁音樂同一個調，每位主角音高不同；x 是第幾位，-1＝隨機，改成一串往上爬的音
  pick: x => { const f = n => 440 * 2 ** ((12 * (n / 5 | 0) + [0, 2, 4, 7, 9][n % 5]) / 12), a = x < 0 ? [3, 5, 7, 9, 10] : [x % 7 + 3, x % 7 + 5], g = x < 0 ? .06 : .075;
    a.forEach((n, i) => { tone('sine', f(n), f(n), .24, .34, i * g); tone('triangle', f(n), f(n), .1, .12, i * g); tone('sine', f(n) * 4, f(n) * 4, .04, .05, i * g); }); tone('sine', 900, 1900, .09, .13, a.length * g + .02); },
  hit: () => tone('triangle', 210, 70, .08, .16), gem: () => tone('sine', 900 + rand(0, 300), 1500, .06, .07), hurt: () => tone('sawtooth', 170, 60, .2, .22),
  lv: () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, .18, .2, i * .07)), boom: () => { tone('sine', 130, 32, .45, .6); tone('square', 80, 30, .22, .1); },
  bolt: () => tone('sawtooth', 1200, 90, .14, .07), ult: () => { tone('sawtooth', 200, 880, .35, .16); tone('sine', 90, 40, .6, .5, .2); }, chest: () => [784, 988, 1175, 1568].forEach((f, i) => tone('square', f, f, .12, .07, i * .08)),
  bang: () => { for (let i = 0; i < 6; i++) tone('square', 260 + rand(-60, 200), 50, .07, .13, i * .06); tone('sine', 120, 30, .5, .5); }, frost: () => [2093, 1760, 1397, 1175].forEach((f, i) => tone('sine', f, f * .97, .3, .15, i * .06)), chili: () => { tone('sawtooth', 180, 720, .3, .13); tone('triangle', 360, 1440, .3, .12, .06); },
  tick: () => tone('square', 1100, 1100, .05, .08), off: () => tone('triangle', 620, 160, .28, .22),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, .3, .22, i * .13)), lose: () => [392, 349, 311, 262].forEach((f, i) => tone('triangle', f, f, .35, .2, i * .2)),
};
function sfx(n, x) { const t = performance.now(); if (!ac || t - (lastS[n] || 0) < (n === 'hit' ? 55 : 40)) return; lastS[n] = t; SFX[n](x); }
/* 背景音樂：一小節 8 格。m 旋律＝五聲音階第幾個音（a 是第 10 個），「.」是休息；c 和弦＝離主音幾個半音，半小節一個，min 是其中的小三和弦；dt 單數格、雙數格各幾秒
   lead 主奏：木琴（沒寫）、zheng 古箏、flute 笛子、bell 鈴鐺、reed 嗩吶；drum 鼓：1 輕快 2 密 3 大鼓馬蹄 4 輕手輕腳；name 只給人看 */
const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], SONGS = {
  home: { name: '首頁', base: 440, sc: MAJ, min: [9], dt: [.235, .185], v: 1, m: '5.78.75. 5.45..4. 4.54.54. 6.36.... 5.78.75. 9.87..5. 4.5.6.8. 5.55.... 9.99.87. 8.75.... 9.99.a9. 8.68.... 9.79.75. 8.75.35. 4.546.8. 5.55..a.', c: [0, 0, 9, 9, 5, 5, 7, 7, 0, 0, 9, 9, 5, 7, 0, 0, 5, 5, 0, 0, 5, 5, 7, 7, 9, 9, 0, 0, 5, 7, 0, 0] },
  fight: { name: '黃巾小隊', base: 392, sc: MAJ, min: [9], dt: [.17, .17], v: .62, drum: 1, m: '5.557.5. 8.875... 9.997.5. 6.568... 5.557.5. 9.875.7. 4.546.8. 5.555... 9.9.a.9. 8.785... 9.9.a.98 8.7.6... 7.579.7. 8.578.7. 5.456.8. 5.3.5.55', c: [0, 0, 0, 0, 9, 9, 7, 7, 0, 0, 9, 9, 5, 7, 0, 0, 5, 5, 0, 0, 5, 5, 7, 7, 9, 9, 0, 0, 5, 7, 0, 0] },
  river: { name: '江南水鄉', base: 349.23, sc: MAJ, min: [9, 2], dt: [.2, .16], v: .66, drum: 1, lead: 'zheng', m: '7.87.5.6 7...8... 9.a9.8.7 8...6... 7.87.5.6 4...5... 6.76.4.3 5...5.6. a.ba.9.a 9...7... 8.98.7.6 7...5... a.ba.9.a 9.87.8.9 6.76.3.6 5...5...', c: [0, 0, 0, 0, 9, 9, 7, 7, 0, 0, 9, 9, 2, 7, 0, 0, 5, 5, 9, 9, 0, 7, 0, 0, 5, 5, 9, 9, 2, 7, 0, 0] },
  march: { name: '大漠行軍', base: 293.66, sc: MIN, min: [0, 5], dt: [.155, .155], v: .62, drum: 3, lead: 'reed', m: '5.55.6.5 8...7.6. 5.55.6.8 7...4... 8.88.9.8 a...a.b. 9.97.6.4 5...5... a.aa.b.a 9...8... b.ba.6.a 9...7... a.a8.6.8 9...8.6. 7.76.4.6 5.5.5...', c: [0, 0, 0, 0, 0, 0, 10, 10, 3, 3, 8, 8, 10, 10, 0, 0, 0, 0, 3, 3, 8, 8, 10, 10, 0, 0, 3, 3, 10, 10, 0, 0] },
  night: { name: '月下夜襲', base: 277.18, sc: MIN, min: [0, 5], dt: [.2, .17], v: .8, drum: 4, lead: 'bell', m: '5..6..5. 4..3.... 5..6..a. 9..7.... 8..9..8. 6..5.... 4..7..4. 5..55... a..b..a. 9..8.... a..b..a. 7..9.... 8..6..5. 6..5.... 4..7..9. a..5....', c: [0, 0, 0, 0, 8, 8, 10, 10, 3, 3, 8, 8, 10, 10, 0, 0, 0, 0, 3, 3, 8, 8, 10, 10, 0, 0, 8, 8, 10, 10, 0, 0] },
  glory: { name: '龍旗高揚', base: 392, sc: MAJ, min: [9, 2], dt: [.16, .16], v: .6, drum: 2, lead: 'flute', m: '5.5.5678 a...8... 9.9.9a9a 8...6... 7.7.7898 9...7... 6.6.7.6. 5...3... a.a.abca c...a... b.b.ba98 9...a... c.b.a.9. a.9.a.8. 6.9.8.6. 5.5.5...', c: [0, 0, 0, 0, 5, 5, 7, 7, 0, 0, 9, 9, 2, 7, 0, 0, 0, 0, 9, 9, 7, 7, 5, 5, 9, 9, 5, 0, 2, 7, 0, 0] },
  snow: { name: '雪夜孤城', base: 293.66, sc: MIN, min: [0, 5], dt: [.225, .195], v: .8, drum: 4, lead: 'flute', m: '8...6.5. 7...5... 4...7.9. 8....... a...9.8. 7...5.6. 4.5.7.4. 5....... b...a.8. 9...8.6. a...b.a. 9...7... b.a.8.6. 7.a.7.5. 4...7.4. 5.......', c: [0, 0, 5, 5, 10, 10, 3, 3, 0, 0, 5, 5, 10, 10, 0, 0, 8, 8, 3, 3, 8, 8, 10, 10, 3, 3, 5, 5, 10, 10, 0, 0] },
  bamboo: { name: '竹林疾風', base: 329.63, sc: MAJ, min: [9, 2], dt: [.152, .152], v: .62, drum: 1, lead: 'flute', m: '8.a.98.7 5.7.8... 9.a.9.87 6...6.7. 8.a.98.7 a.c.b.a. 9.8.6.7. 5...5... c.c.ba.c d...c.a. 9.9.a9.8 7...8... c.ba.c.a 9.a9.5.4 6.7.8.6. 5.55.5..', c: [0, 0, 0, 0, 5, 5, 7, 7, 0, 0, 0, 7, 2, 7, 0, 0, 9, 7, 0, 0, 5, 5, 0, 7, 9, 9, 5, 5, 7, 7, 0, 0] },
  feast: { name: '慶功酒宴', base: 293.66, sc: MAJ, min: [9, 2], dt: [.185, .135], v: .62, drum: 2, lead: 'reed', m: '5.5.7.8. a...8... 9.9.a.9. 8...7... 6.6.7.8. 9...7.5. 6.7.6.4. 5.5.5... a.a.c.b. a...8... 9.9.b.a. 8...7.8. a.c.b.a. 9.a.9.7. 8.7.6.8. 5.5.5...', c: [0, 0, 0, 0, 5, 5, 0, 0, 7, 9, 9, 9, 2, 7, 0, 0, 0, 0, 0, 0, 5, 2, 0, 0, 0, 7, 5, 9, 7, 7, 0, 0] },
  fleet: { name: '東風戰船', base: 261.63, sc: MIN, min: [0, 5], dt: [.18, .18], v: .7, drum: 3, lead: 'zheng', m: '5...8... 9.8.6.8. a...b.a. 9...7... 8...a... b.a.8.6. 7.5.4.7. 5....... d...c.b. a...8... b...a.8. 9...9.a. d.c.b.a. c.b.a.8. 9.7.4.7. 5...5...', c: [0, 0, 3, 3, 8, 8, 10, 10, 0, 0, 3, 3, 10, 10, 0, 0, 3, 10, 0, 0, 8, 8, 3, 10, 0, 3, 5, 5, 10, 10, 0, 0] },
  iron: { name: '鐵騎衝陣', base: 246.94, sc: MIN, min: [0, 5], dt: [.14, .14], v: .66, drum: 3, lead: 'reed', m: '5.55.5.6 5.55.8.. 7.77.7.9 7.6.5.4. 5.55.5.6 8.88.a.. 9.87.6.4 5.5.5... a.a8.a.b a.8.6.8. c.cb.a.9 a.9.8.6. b.ba.b.a 9.98.9.7 6.5.4.6. 5.55.5..', c: [0, 0, 0, 0, 10, 10, 5, 5, 0, 0, 0, 0, 10, 10, 0, 0, 8, 8, 0, 0, 5, 10, 0, 0, 3, 3, 10, 10, 3, 10, 0, 0] },
  endless: { name: '無盡之戰', base: 329.63, sc: [0, 2, 5, 7, 10], min: [0], dt: [.162, .162], v: .64, drum: 2, lead: 'zheng', m: '5.8.a.8. 5.8.b.a. 4.7.9.7. 4.7.b.9. 5.7.a.7. 5.7.c.a. 6.7.9.7. 9.7.6.4. a.a8a.b. a.b.a.8. 9.979.b. b.c.9.7. a.a7a.c. c.b.a.7. 9.b.9.7. 6.4.5.5.', c: [0, 0, 0, 0, 10, 10, 10, 10, 5, 5, 5, 5, 10, 10, 10, 10, 0, 0, 0, 0, 10, 10, 10, 10, 5, 5, 5, 5, 10, 10, 10, 0] },
  boss: { name: '魔王來了', base: 329.63, sc: MIN, min: [0], dt: [.148, .148], v: .68, drum: 2, m: '5.565.3. 5.568... 5.565.3. 4.247... 8.878.6. a.a86... 9.979.7. 8.6.5.55', c: [0, 0, 0, 0, 8, 8, 10, 10, 0, 0, 8, 8, 10, 10, 0, 0] },
  last: { name: '最終決戰', base: 311.13, sc: MIN, min: [0, 5], dt: [.142, .142], v: .62, drum: 3, lead: 'reed', m: '5.5.6.5. 8.7.6.5. a.a.b.a. 7.9.7.4. 5.5.6.5. 9.8.9.b. b.9.9.7. 8.8.8... a.5.a.5. b.6.b.6. 9.4.9.4. a.8.6.5. c.a.c.a. b.9.b.8. 7.7.9.7. a.a.a...', c: [0, 0, 0, 0, 8, 8, 10, 10, 0, 0, 3, 3, 10, 10, 0, 0, 0, 0, 8, 8, 10, 10, 0, 0, 5, 5, 3, 3, 10, 10, 0, 0] },
  awake: { name: '覺醒', base: 293.66, sc: [0, 2, 3, 7, 8], min: [0], dt: [.136, .136], v: .66, drum: 3, lead: 'bell', m: '5.7.8.7. 9.7.8.6. 5.7.8.a. 9.c.b.8. a.a.c.a. a.9.a.7. 6.6.8.6. 5.5.5... c.7.c.7. b.6.b.6. a.8.a.8. 9.9.a.9. c.a.c.9. 8.a.c.a. b.b.8.6. a.5.5...', c: [0, 0, 8, 7, 0, 0, 8, 7, 0, 0, 8, 8, 7, 7, 0, 0, 8, 8, 7, 7, 0, 0, 8, 8, 8, 8, 0, 0, 7, 7, 0, 0] },
};
for (const k in SONGS) { SONGS[k].m = SONGS[k].m.replaceAll(' ', ''); SONGS[k].i = 0; }
const ROAD = ['fight', 'river', 'march', 'night', 'glory', 'snow', 'bamboo', 'feast', 'fleet', 'iron'];   // 通關模式每關換一首，一章 10 關剛好輪完
function pickSong() {
  if (muted || !VOL.m || ac.state !== 'running') return null; if (mode === 'title') return 'home'; if (!/^(play|pick|chest)$/.test(mode) && (mode !== 'pause' || $('snd').hidden)) return null;   // 選升級時音樂不停，暫停和結算才停
  const b = W.boss; if (b) return b.woke ? 'awake' : b.d.last ? 'last' : 'boss'; return W.endless ? 'endless' : ROAD[W.si % ROAD.length];
}
const LEAD = {   // f 頻率、v 音量、at 幾秒後、L 這個音唱多久
  zheng(f, v, at) { tone('triangle', f, f, .42, .17 * v, at); tone('sawtooth', f, f, .1, .035 * v, at); tone('sine', f * 2, f * 2, .22, .06 * v, at); tone('triangle', f, f, .2, .04 * v, at + .11); },
  flute(f, v, at, L) { tone('sine', f * .985, f, .06, .05 * v, at); tone('sine', f, f, L * 1.7, .2 * v, at); tone('triangle', f, f, L * 1.3, .07 * v, at); tone('sine', f * 2, f * 2, .12, .03 * v, at); },
  bell(f, v, at) { tone('sine', f * 2, f * 2, .5, .1 * v, at); tone('sine', f * 5.4, f * 5.4, .09, .025 * v, at); tone('sine', f, f, .32, .11 * v, at); },
  reed(f, v, at, L) { tone('square', f * .97, f, L * .9, .05 * v, at); tone('sawtooth', f, f, L * .9, .04 * v, at); tone('triangle', f, f, L * 1.2, .11 * v, at); },
  box(f, v, at) { tone('sine', f, f, .3, .2 * v, at); tone('triangle', f, f, .13, .07 * v, at); tone('sine', f * 4, f * 4, .05, .035 * v, at); },   // 木琴：短短的主音＋很快消失的高音
};
// 錄音版背景音樂：[循環起點, 循環終點] 幾秒。手機記憶體有限，只留現在這首和接下來會用到的
const BGM = { home: [.1, 53.86], fight: [.1, 43.62], river: [.1, 46.18], march: [.1, 39.78], night: [.1, 47.46], glory: [.1, 41.06], snow: [.1, 53.86], bamboo: [.1, 39.012], feast: [.1, 41.06], fleet: [.1, 46.18], iron: [.1, 35.94], endless: [.1, 64.965], boss: [.1, 58.282], last: [.1, 49.511], awake: [.1, 54.1] };
const TAPE = {}, POS = {}, bgmUrl = k => `assets/bgm/${k}.mp3?v=2`; let deck = null;   // POS 每首播到哪；deck 正在播的 { k, src, g, t 開始時間, o 從第幾秒 }
function getTape(k) {
  const T = TAPE[k]; if (T && (T.b || !T.bad || performance.now() - T.bad < 2e4)) return; const N = TAPE[k] = {};
  fetch(bgmUrl(k)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(d => new Promise((ok, no) => ac.decodeAudioData(d, ok, no))).then(b => { N.b = b; }, () => { N.bad = performance.now(); });
}
function soon(k) {   // 接下來會用到的：下一位魔王的曲子；打到會覺醒的大魔王時先備好覺醒曲
  if (mode === 'title' || !W) return ['home']; const b = W.boss;
  return [k, W.endless ? 'endless' : ROAD[W.si % ROAD.length], b ? !b.woke && (b.d.wake || b.d.last && W.ST.type === 'awake') ? 'awake' : '' : !W.endless && W.bossI > 2 ? 'last' : 'boss'].filter(Boolean);
}
function stopTape(d) {
  if (!deck) return; const { k, src, g, t, o } = deck, [a, b] = BGM[k]; let p = o + ac.currentTime - t; if (p > b) p = a + (p - a) % (b - a); POS[k] = p; deck = null;
  g.gain.setTargetAtTime(0, ac.currentTime, d); src.stop(ac.currentTime + d * 6);
}
function playTape(k) {
  const src = ac.createBufferSource(), g = ac.createGain(), o = POS[k] || 0; src.buffer = TAPE[k].b; src.loop = true; [src.loopStart, src.loopEnd] = BGM[k];
  g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(.5, ac.currentTime + (o ? .35 : .03)); src.connect(g).connect(musB); src.start(0, o); deck = { k, src, g, t: ac.currentTime, o };
}
let song = null, was = null, nextT = 0, since = 0, synth = false;   // was 上一首，暫停回來才知道要接著播； since 這首從何時開始等；synth 這次改用即時合成的
function music() {
  const k = pickSong();
  if (k !== song) {   // 魔王曲每次從頭，打完魔王接著播原本那首；無限模式前面的魔王很快就倒，第二位起接著上次的地方播，不會一直聽到同一段開頭
    stopTape(k ? .09 : .04);
    for (const n in SONGS) { SONGS[n].bus.gain.setTargetAtTime(n === k ? 1 : 0, ac.currentTime, n === k ? .02 : .06); if (k === 'home' ? n !== 'home' : k && (n === 'home' || n === k && k !== was && /boss|last|awake/.test(k) && !(k === 'boss' && W?.endless && W.endless.n > 1))) SONGS[n].i = POS[n] = 0; }
    song = k; if (k) was = k; nextT = 0; since = ac.currentTime; synth = false;
  }
  if (!k) return;
  const L = soon(k); for (const n of L) getTape(n); for (const n in TAPE) if (!L.includes(n) && (TAPE[n].b || TAPE[n].bad)) delete TAPE[n];
  if (!synth) { if (TAPE[k].b) { if (!deck) playTape(k); return; } if (!TAPE[k].bad && ac.currentTime - since < 3) return; synth = true; }
  const G = SONGS[k]; if (nextT < ac.currentTime) nextT = ac.currentTime + .08; out = G.bus;
  while (nextT < ac.currentTime + (G.drum ? .4 : .6)) { beat(G, G.i % G.m.length, nextT - ac.currentTime); nextT += G.dt[G.i++ % 2]; }   // 首頁多排一點，切換主角載圖時才不會斷
  out = null;
}
function beat(G, i, at) {   // 第 i 格的所有聲音
  const s = i % 8, bar = i >> 3, r = G.c[i >> 2], m = G.m[i], v = G.v, D = G.drum || 0, hz = (n, base = G.base) => base * 2 ** (n / 12), deg = n => 12 * (n / 5 | 0) + G.sc[n % 5];
  if (m !== '.') {   // 每兩小節開頭加一個小裝飾音
    const n = parseInt(m, 16); let L = 1; while (L < 4 && G.m[i + L] === '.') L++; LEAD[G.lead || 'box'](hz(deg(n)), v, at, L * G.dt[0]);
    if (s === 0 && bar % 2 === 0) { const q = hz(deg(n - 1)); tone('sine', q, q, .07, .1 * v, at - .05); }
  }
  const bass = (n, d, w) => { const f = hz(r > 6 ? r - 12 : r, G.base / 2) * n; tone('triangle', f, f, d, w * v, at); };
  if (D === 3) { if ('0236'.includes(s)) bass(1, .12, s % 4 ? .1 : .17); } else if (D === 4) { if (s % 4 === 0) bass(1, .24, .17); }
  else if (s % (D ? 2 : 4) === 0) bass(s === 4 && r === G.c[(i >> 2) - 1] ? .75 : 1, .16, s % 4 ? .09 : .17);
  if (D === 3) { if (s % 4 === 0) { tone('sine', 120, 42, .2, .24, at); tone('triangle', 210, 90, .05, .07, at); } if (s === 3 || s === 7) tone('sine', 105, 50, .1, .1, at); }   // 大鼓＋馬蹄
  else if (D === 4) { if (s === 0) tone('sine', 110, 48, .18, .17, at); if (s === 3 || s === 6) tone('sine', 2100, 1700, .02, .018, at); }   // 輕輕的腳步
  else if (s % 4 === 0) { if (D) tone('sine', 140, 52, .13, .2, at); else tone('sine', 150, 70, .07, .1, at); }   // 蹦
  if (s % 4 === 2) { for (const n of [G.min.includes(r) ? 3 : 4, 7]) { const f = hz(r + n - (r > 4 ? 12 : 0)); tone('triangle', f, f, D === 4 ? .16 : .09, .045 * v, at); } if (D !== 4) { tone('sine', 1500, 1100, .035, .04, at); if (D) tone('triangle', 520, 190, .06, .07, at); } }   // 恰
  if (D && D < 4 && (s === 7 || (D > 1 && s % 2))) tone('sine', 1900, 1500, .025, .025, at);   // 小碎拍
  if (bar % 4 === 3 && s === 5) tone('sine', 700, 1400, .09, .07 * v, at); if (bar % 8 === 3 && s === 6) tone('sine', 900, 1800, .09, .07 * v, at);   // 句尾的「啾」
}

/* ── 存檔：銅錢、永久升級、解鎖關卡（存在玩家自己的瀏覽器） ── */
// clear[關卡] = { t: 最快秒數, h: 主角 }；peak 每項強化曾經買到幾級；fail 連輸 { s: 關卡, n: 場數 }
// endless 無限模式最高分 { s: 分數, w: 打倒幾位魔王, t: 秒數, h: 主角 }，沒玩過是 null；runs 每位主角各自的最高分 { 主角: 同樣的四格 }
// open 和 clear 可能比這版的關卡還多（手機開到快取的舊版時），原樣留著不裁掉，用的時候以 opened() 為準
let newbie = false; try { newbie = !localStorage.getItem('musou-save2') && !localStorage.getItem('musou-save'); } catch {}   // 要在第一次存檔前看，統計新玩家用
let canSave = true; const SAVE = { coin: 0, up: {}, peak: {}, open: 1, stage: 0, clear: [], fail: { s: 0, n: 0 }, endless: null, runs: {} };
const opened = (o = SAVE.open) => Math.min(o, STAGES.length), cleared = n => !n || SAVE.open > n || !!SAVE.clear[n - 1];
// 之前最後一關已經通關、這版又加了新關卡，就補開下一關
const okKit = m => typeof m === 'string' && /^(\+?[a-z]{2,9}[1-5]?(\.|$)){1,24}$/.test(m) ? { m } : {};   // 那場帶的招式：「+arrow」＝合體、「fire3」＝3 級，用點隔開
const okEndless = e => e && e.s > 0 && Object.hasOwn(HEROES, e.h) ? { s: clamp(Math.floor(e.s), 1, 1e9), w: clamp(Math.floor(e.w) || 0, 0, 999), t: clamp(Math.floor(e.t) || 1, 1, 36000), h: e.h, ...okKit(e.m) } : null;
const topRuns = (r = SAVE.runs) => Object.values(r).sort((a, b) => b.s - a.s), okRuns = L => { const r = {}; for (const e of L.map(okEndless)) if (e && !(r[e.h]?.s >= e.s)) r[e.h] = e; return r; };
const catchUp = () => { while (SAVE.open < STAGES.length && SAVE.clear[SAVE.open - 1]) SAVE.open++; };
try {
  const raw = k => { const v = localStorage.getItem(k); try { return JSON.parse(v); } catch { localStorage.setItem(k + '-bad', v); return null; } };   // 壞掉的存檔另外留一份，再試舊的
  const d = raw('musou-save2') || raw('musou-save') || {}, n = (v, a, b) => Number.isFinite(v) ? clamp(Math.floor(v), a, b) : a;   // 舊存檔只在第一次搬過來
  SAVE.coin = n(d.coin, 0, 1e9); SAVE.open = n(d.open, 1, 999); SAVE.stage = n(d.stage, 0, opened() - 1);
  for (const k in PERMS) { SAVE.up[k] = n(d.up?.[k], 0, PERMS[k].top); SAVE.peak[k] = Math.max(SAVE.up[k], n(d.peak?.[k], 0, PERMS[k].top)); }
  for (let i = 0; i < Math.min(999, d.clear?.length || 0); i++) { const c = d.clear[i]; if (c && c.t > 0 && Object.hasOwn(HEROES, c.h)) SAVE.clear[i] = { t: n(c.t, 1, 9999), h: c.h, ...okKit(c.m) }; }
  SAVE.fail = { s: n(d.fail?.s, 0, 999), n: n(d.fail?.n, 0, 99) }; SAVE.runs = okRuns([d.endless, ...Object.values(d.runs || {})]); SAVE.endless = topRuns()[0] || null; if (d.hint) SAVE.hint = 1;
} catch { for (const k in PERMS) { SAVE.up[k] ||= 0; SAVE.peak[k] ||= 0; } }
catchUp();
function save() { try { localStorage.setItem('musou-save2', JSON.stringify(SAVE)); canSave = true; } catch { canSave = false; } }
save();
// 強化上限：看通關進度，但買過的等級一定可以買回來
const permCap = k => Math.min(PERMS[k].top, Math.max(SAVE.peak[k], GATES.reduce((a, [n, v]) => cleared(n) ? Math.max(a, v) : a, 0)));
const ease = i => SAVE.fail.s === i && SAVE.fail.n > 2 ? Math.min(.15, (SAVE.fail.n - 2) * .05) : 0;   // 連輸 3 場後，敵人每輸一場少 5%，最多 15%
/* 存檔碼：mj3-銅錢-關卡-八項等級-各主角紀錄-各關最快通關-無限模式-檢查碼（舊的 mj1 沒有通關和無限、mj2 沒有無限，一樣讀得到），全是小寫英數。
   各關紀錄尾端的空格省略，但至少留一個 0。依 PERMS、HEROES、STAGES 的順序存，之後新增項目只能加在最後面，不然舊碼會對錯位。檢查碼只防打錯字，不防作弊。 */
const readBest = () => { try { return JSON.parse(localStorage.getItem('musou-best') || '{}') || {}; } catch { return {}; } };
const chk = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36).padStart(7, '0').slice(-5); };
function saveCode() { const b = readBest(), ids = Object.keys(HEROES), s = ['mj3', SAVE.coin.toString(36), SAVE.open.toString(36), Object.keys(PERMS).map(k => SAVE.up[k].toString(36)).join(''), Object.keys(HEROES).map(k => (Math.floor(b[k]) || 0).toString(36)).join('.'), Array.from({ length: Math.max(1, SAVE.clear.length) }, (_, i) => SAVE.clear[i] ? SAVE.clear[i].t.toString(36) + ids.indexOf(SAVE.clear[i].h).toString(36) : '0').join('.'), topRuns().flatMap(E => [E.s, E.w, E.t, ids.indexOf(E.h)]).map(v => v.toString(36)).join('.') || '0'].join('-'); return s + '-' + chk(s); }
function readCode(text) {   // 看不懂就回傳 null，不動目前進度
  const q = /mj(?:1((?:-[0-9a-z.]+){4})|2((?:-[0-9a-z.]+){5})|3((?:-[0-9a-z.]+){6}))-([0-9a-z]{5})/.exec(text.normalize('NFKC').toLowerCase().replace(/\s+/g, '').replace(/[‐-―−]/g, '-')); if (!q) return null;
  const m = (q[1] || q[2] || q[3]).split('-');   // 1 銅錢 2 關卡 3 強化 4 主角紀錄 5 通關 6 無限（每位主角四格，高分在前）
  const s = q[0].slice(0, -6), n = (v, a, b) => clamp(parseInt(v, 36) || 0, a, b); if (chk(s) !== q[4]) return null; const clear = [], ids = Object.keys(HEROES); (m[5] || '').split('.').slice(0, 999).forEach((c, i) => { const h = ids[parseInt(c.slice(-1), 36)], t = n(c.slice(0, -1), 0, 9999); if (c.length > 1 && t && h) clear[i] = { t, h }; });
  const up = {}, best = {}; Object.keys(PERMS).forEach((k, i) => { up[k] = n(m[3][i], 0, PERMS[k].top); }); const r = m[4].split('.'); Object.keys(HEROES).forEach((k, i) => { const v = n(r[i], 0, 1e7); if (v) best[k] = v; });
  const e = (m[6] || '0').split('.').map(v => parseInt(v, 36));
  const runs = okRuns(ids.map((_, i) => ({ s: e[i * 4], w: e[i * 4 + 1], t: e[i * 4 + 2], h: ids[e[i * 4 + 3]] })));
  return { coin: n(m[1], 0, 1e9), open: n(m[2], 1, 999), up, best, clear, runs, endless: topRuns(runs)[0] || null };
}
const perm = k => permVal(k, SAVE.up[k]);

/* ── 開局 ── */
function newGame(id, endless) {
  const H = HEROES[id], si = SAVE.stage, S0 = STAGES[si], ez = endless ? 0 : ease(si); if (!endless && SAVE.fail.s !== si) { SAVE.fail = { s: si, n: 0 }; save(); }
  const max = Math.round(H.hp * (1 + perm('hp')));
  W = { id, H, si, ez, ST: { ...S0, hp: S0.hp * (1 - ez), dmg: S0.dmg * (1 - ez) }, T: typeOf(si), slots: slotsOf(si), crew: CHAPTERS[chOf(si)].crew, pool: drawPool(), re: REROLL, loot: 0, paid: false, t: 0, kills: 0, x: 0, y: 0, hp: max, max, face: 1, moving: false, walk: 0, atk: 1, atkT: 9, atkD: .5, inv: 1, flash: 0, regen: 0,
    lv: 1, xp: 0, ult: 0, ultOn: null, up: {}, more: {}, cd: {}, foes: [], shots: [], bad: [], gems: [], items: [], fx: [], lily: [], nums: [], dead: [], tele: [], burn: [], zones: [], puffs: [], allies: [],
    spawn: 0, ring: 0, bossI: 0, boss: null, shake: 0, stop: 0, evo: {}, holes: [], pois: [], traps: [], balls: [], rays: [], glows: [], wells: [], oxen: [], drags: [], tags: [], twins: [], lamps: [], net: null, rose: null, born: [], heals: [], web: 0, wheelA: 0, drops: [], hearts: 0, allyT: 0, oath: 0, banner: null, over: null, dealt: 0 };
  if (endless) {
    W.endless = { w: 0, n: 0, next: ENDLESS.first, late: 0, q: [], lv: 0 }; Object.assign(W, { T: { name: '無限', wait: 30, tip: ENDLESS.tip, rings: ENDLESS.rings }, slots: [], ST: { ...S0, type: 'endless', hp: 1, dmg: 1, coin: STAGES[opened() - 1].coin * ENDLESS.coin, mix: {}, mob: [], ally: [], fin: null } });
    queueBoss(); queueBoss();
  }
  pend = 0; if (H.start) apply(H.start);
}
/* 無限模式：排隊的魔王先在背景載圖。一輪內不重複，第 every 位從覺醒魔王裡挑；這關的四位已經載好，排最前面 */
const shuffle = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
const koOf = L => L.map(k => k + '_ko').filter(k => META.art[k]);   // 有戰敗圖的才載
const bossFiles = (id, wake) => [id, ...['_act', '_atk'].map(k => id + k).filter(k => META.art[k]).slice(0, 1), ...koOf([id, ...(wake ? [id + '_awake'] : [])]), ...(wake ? ['_awake', '_morph', '_awake_atk', '_awake_calm'].map(k => id + k).filter(k => META.art[k] || k.endsWith('_awake')) : [])];
function queueBoss() {
  const E = W.endless, wake = (E.n + E.q.length + 1) % ENDLESS.every === 0;
  if (wake && !E.wakes?.length) E.wakes = shuffle(Object.keys(AWAKE)); if (!wake && !E.pool?.length) { const first = E.pool ? [] : shuffle([...STAGES[W.si].boss]); E.pool = [...first, ...shuffle(Object.keys(BOSSES).filter(k => !first.includes(k)))]; }
  const id = (wake ? E.wakes : E.pool).shift(); E.q.push({ id, wake }); for (const f of bossFiles(id, wake)) loadImg(f).catch(() => {});
  const L = EL[BOSSES[id].el]; loadFx([L.b, L.hit, L.big, L.burn, ...BOSSES[id].moves, ...(wake ? ['sflame', 'dark', 'hands', 'gslam', ...AWAKE[id].fx] : [])]);
}
function endlessStep(dt) {
  const E = W.endless, lv = Math.max(E.w, (W.t - ENDLESS.first) / ENDLESS.gap); if (lv > E.lv) { E.lv = lv; W.ST.hp = ENDLESS.hp(lv); W.ST.dmg = ENDLESS.dmg(lv); }   // 看打倒幾位或撐了多久，取比較強的
  if (W.t < E.next || W.foes.filter(f => f.boss && !f.gone).length >= ENDLESS.most) return;
  let q = E.q[0]; if (!IMG[q.id] || (q.wake && !IMG[q.id + '_awake'])) { if ((E.late += dt) < 8) return; const ok = Object.keys(BOSSES).filter(k => IMG[k]); q = { id: ok[Math.random() * ok.length | 0], wake: false }; }   // 網路太慢就先派已經載好的上場
  E.late = 0; E.q.shift(); W.slots = [ENDLESS.boss(E.n, q.wake)]; W.ST.boss = [q.id]; E.n++; E.next = W.t + ENDLESS.gap; addBoss(0); queueBoss(); tidy([...E.q, ...W.foes.filter(f => f.boss).map(f => ({ id: f.boss, wake: true }))].flatMap(b => bossFiles(b.id, b.wake)));
}
function endlessKill() {
  const E = W.endless, was = moveMax(); E.w++; if (moveMax() > was) { const k = shuffle(Object.keys(UPS).filter(k => isMove(k) && unlocked(k) && !W.pool.includes(k)))[0]; if (k) W.pool.push(k); banner(`招式上限提高，可以帶 ${moveMax()} 種`); } E.next = Math.min(E.next, W.t + ENDLESS.rest); W.ST.mob = ENDLESS.mobs.slice(0, E.w); say(W.x, W.y - 110, `+${(1000 * E.w).toLocaleString('en-US')} 分`, '#ffe066', true);
}
// 結束或中途回首頁都會算分，只算一次；回傳有沒有破紀錄
function endlessDone() {
  const E = W.endless; if (E.done) return E.done; const s = scoreOf(W), old = SAVE.endless, rec = s > (old?.s || 0), mine = s > (SAVE.runs[W.id]?.s || 0); if (mine) { SAVE.runs[W.id] = { s, w: E.w, t: Math.max(1, Math.floor(W.t)), h: W.id, ...okKit(kit()) }; SAVE.endless = topRuns()[0]; save(); } return E.done = { s, old, rec, mine };
}
// 這場會出現的招式：已解鎖的洗牌抽 POOL 種，最新解鎖的 NEWEST 種一定在
const unlocked = k => cleared(UPS[k].at || 0), isMove = k => UPS[k].kind === '招式';
function drawPool() {
  const L = Object.keys(UPS).filter(k => isMove(k) && unlocked(k)), nw = L.filter(k => UPS[k].at).sort((a, b) => UPS[b].at - UPS[a].at).slice(0, NEWEST), q = L.filter(k => !nw.includes(k));
  for (let i = q.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [q[i], q[j]] = [q[j], q[i]]; } return [...nw, ...q].slice(0, POOL);
}
const allyId = k => W.crew[1 + TRIO.indexOf(k)], nameOf = k => UPS[k].ally ? who(allyId(k)).name : UPS[k].name;
const evo = k => W.evo[k], evoReady = k => !evo(k) && lvl(k) >= UPS[k].max && lvl(EVO[k].need) > 0;
const lvl = k => W.up[k] || 0, more = k => W.more[k] || 0, power = () => (W.chili > 0 ? 1.5 : 1) * (1 + lvl('pow') * .14) * (1 + perm('atk')) * (1 + more('might') * .2), haste = () => (1 - lvl('haste') * .08) * (1 - perm('haste')) * (1 - more('swift') * .03);
const inR = (e, x, y, r) => { const dx = e.x - x, dy = (e.y - y) * KY; return dx * dx + dy * dy < (r + e.r) ** 2; };
const near = (x, y, max, skip) => { let b = null, d = max * max; for (const e of W.foes) { if (e.gone || e.act === 'morph' || (skip && skip.has(e))) continue; const q = (e.x - x) ** 2 + ((e.y - y) * KY) ** 2; if (q < d) { d = q; b = e; } } return b; };
const bossIn = (x, y, max, skip) => { let b = null, d = 1e9; for (const e of W.foes) { if (!e.boss || e.gone || e.act === 'morph' || (skip && skip.has(e))) continue; const q = Math.hypot(e.x - x, (e.y - y) * KY); if (q < max + e.r / 2 && q < d) { d = q; b = e; } } return b; };
const aim = (x, y, max, skip) => bossIn(x, y, max, skip) || near(x, y, max, skip);   // 招式用：範圍裡有魔王就先打
const aimHit = (x, y, max) => { const e = near(x, y, max), b = (!e || !e.boss) && bossIn(x, y, max); return b && (!e || Math.hypot(b.x - e.x, (b.y - e.y) * KY) < b.r + e.r + 20) ? b : e; };   // 普攻用：最近的小兵跟魔王疊在一起，就改打魔王
const pull = L => { let i = L.findIndex(e => e.boss && e.act !== 'morph'); if (i < 0) i = Math.random() * L.length | 0; return L.splice(i, 1)[0]; };   // 從名單抽一個，魔王先抽
let mine = false;   // 現在跑的是主角這邊的招式：放出來的特效記 m，才能只調淡自己的
const fx = (n, x, y, s, o = {}) => { if (o.must || W.fx.length < 70) W.fx.push({ m: mine, n, x, y, s, sy: o.sy || s, rot: o.rot || 0, sp: o.sp || 1, foot: !!o.foot, t: 0, i: 0 }); };
// 依半徑放特效：r 是影響範圍，T 是播完要幾秒
const FLAT = { ice: 'v_ice', freeze: 'v_freeze', quake: 'v_quake', gslam: 'v_quake', espike: 'v_spike', thorns: 'v_thorn', thunder: 'v_burst' };   // 舊圖是側面看的一條橫線，範圍招式改用鋪滿整圈的圖；還沒載到就先用舊圖
const fxR = (n, x, y, r, T, foot) => { const v = FLAT[n]; if (v && IMG['fx_' + v]) { const M = META.fx[v], k = r / M.R; let t = 0; for (const f of M.f) t += f[6]; fx(v, x, y, k, { sp: t / T / 1000, foot: 1 }); return; } if (n === 'freeze') n = 'ice'; const F = META.fx[n].f, q = F[F.length >> 1], s = r * 2.2 / q[2]; let ms = 0; for (const f of F) ms += f[6]; fx(n, x + (q[4] - q[2] / 2) * s, y, s, { sp: ms / T / 1000, foot }); };
const heroFx = (x, y, r, T = .45) => { if (W.fx.length < 45) fxR(HFX[W.id].hit, x, y, r, T); };
const ultFx = (x = W.x, y = W.y + 4) => { const F = HFX[W.id]; fxR(F.ult, x, y, F.r, F.t); };
const say = (x, y, v, c, big) => { if (W.nums.length > 36) W.nums.shift(); W.nums.push({ x: x + rand(-8, 8), y, v, c, big, t: 0 }); };
const shake = n => { if (!calm) W.shake = Math.max(W.shake, n); };

function addFoe(type, x, y) {   // 回傳這隻，復活的要改血量
  const d = ENEMIES[type], hp = d.hp * hpMul(W.t) * W.ST.hp;
  const e = { type, d, x, y, r: d.r, hp, max: hp, spd: d.spd * rand(.88, 1.12), charm: 0, vx: 0, vy: 0, stun: 0, slow: 0, flash: 0, cd: rand(.2, 1), cd0: rand(0, 6), ph: rand(0, 4), face: -1 }; W.foes.push(e); return e;
}
function edge(k = 1.08) {   // 畫面外圍隨機一點
  const a = rand(0, TAU), r = Math.hypot(VW, VH) / 2 * k; return [W.x + Math.cos(a) * r, W.y + Math.sin(a) * r];
}
function addBoss(n, help) {   // help＝助陣的魔王 id：血量是同順位的六成，不給寶箱和經驗
  const id = help || W.ST.boss[n], d = { ...W.slots[n], ...BOSSES[id], ...(n === 3 && W.ST.fin) }, [x, y] = [W.x + (Math.random() < .5 ? -1 : 1) * (VW / 2 + 60), W.y - 40];
  if (help) Object.assign(d, { xp: 0, coin: 10, big: false }); const hp = d.hp * (d.k || 1) * W.ST.hp * (help ? .6 : 1);
  const b = { boss: id, d, n, help: !!help, x, y, r: d.r, hp, max: hp, spd: d.spd, charm: 0, vx: 0, vy: 0, stun: 0, slow: 0, flash: 0, cd: 0, ph: 0, face: -1, act: 'walk', at: 1.6, mv: 0, mate: null, ef: null, wait: 0, intro: !help && META.art[id + '_act'] ? 5 : 0 };   // intro＝等著演登場小劇場，走不進畫面最多等 5 秒
  if (W.ST.ally && n < 3 && !help && !d.duo) {   // 羈絆：場上剛好有夥伴就直接連線，沒有就開始倒數叫人
    const o = W.foes.find(f => f.boss && !f.gone && !f.mate && !f.d.last && !f.d.duo && bondOf(f.boss, id));
    if (o) bond(o, b); else if (W.ST.ally[n]) { b.ally = W.ST.ally[n]; b.wait = W.T.wait; if (!SAVE.hint) { SAVE.hint = 1; save(); note('頭上那圈跑完前打倒魔王，就沒人來助陣'); } }
  }
  W.foes.push(b); if (d.last && W.ST.type === 'duo') banner('雙魔王來襲', W.ST.boss[2], id); else if (d.big) banner(d.name + '來襲', id);
  if (d.big) { W.boss = b; shake(8); sfx('boom'); } else W.boss ||= b; return b;
}
/* 魔王羈絆：效果只改這兩位自己身上的數字（d 是每位各自的複本），斷線時還原 */
const EFX = { rage: ['dmg', 1.25], haste: ['gap', .75] };
function bond(a, b) { const B = bondOf(a.boss, b.boss); a.mate = b; b.mate = a; for (const q of [a, b]) { q.wait = 0; q.show = .9; q.ef = B.e; const E = EFX[B.e]; if (E) q.d[E[0]] *= E[1]; } banner(`羈絆・${B.n}`, a.boss, b.boss); sfx('ult'); W.bonds = (W.bonds || 0) + 1; }
function unbond(b) { const E = EFX[b.ef]; if (E) b.d[E[0]] /= E[1]; b.mate = b.ef = null; }
function bondStep(dt) {
  const L = W.foes.filter(f => f.boss && !f.gone);
  for (const b of L) {
    if (b.mate?.gone) unbond(b); if (b.ef === 'heal') b.hp = Math.min(b.max, b.hp + b.max * .01 * dt);
    if (b.wait > 0 && (b.wait -= dt) <= 0) { b.wait = 0; if (!IMG[b.ally]) { b.wait = 1; loadImg(b.ally).catch(() => {}); } else if (W.foes.filter(f => f.boss && !f.gone).length < 3) bond(b, addBoss(b.n, b.ally)); }   // 圖還沒載好就晚一秒再叫
  }
}
function banner(text, ...pics) {
  const el = $('banner'); el.replaceChildren(...pics.map(p => { const i = new Image(); i.src = `assets/${p}.webp`; i.alt = ''; return i; }), Object.assign(document.createElement('b'), { textContent: text }));
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}

/* ── 迴旋鐮的圖 ── */
// silver 普通的銀月鐮、reaper 升級後的死神大鐮；在 128×128 的格子裡畫好存成小圖，中心是旋轉軸，t 是跟著轉的刀光
const SK_INK = '#2a1710';
const skGrad = (g, x0, y0, x1, y1, L) => { const q = g.createLinearGradient(x0, y0, x1, y1); L.forEach((c, i) => q.addColorStop(i / (L.length - 1), c)); return q; };
// 彎刀：外弧半徑 R，從角度 a 到 b；th(u) 是沿路的厚度，u 從刀根 0 到刀尖 1
function skBlade(g, R, a, b, th, cx = 0, cy = 0, wob) { const N = 40, P = []; g.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N, t = a + (b - a) * u, r = R + (wob ? wob(u) : 0); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * r, cy + Math.sin(t) * r); } for (let i = N; i >= 0; i--) { const u = i / N, t = a + (b - a) * u, r = R - th(u); g.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); } g.closePath(); }
function skEdge(g, R, a, b, th, c, w, cx = 0, cy = 0, k = .82) { g.beginPath(); for (let i = 2; i <= 38; i++) { const u = i / 40, t = a + (b - a) * u, r = R - th(u) * k; g[i > 2 ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * r, cy + Math.sin(t) * r); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
const skInk = (g, w = 3.4) => { g.strokeStyle = SK_INK; g.lineWidth = w; g.stroke(); }, skBar = (g, x, y, w, h, r, f, l) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); if (l !== 0) skInk(g, l); }, skOrb = (g, x, y, r, c, c2) => { g.beginPath(); g.arc(x, y, r, 0, 7); const q = g.createRadialGradient(x - r * .35, y - r * .35, 0, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(.35, c); q.addColorStop(1, c2); g.fillStyle = q; g.fill(); skInk(g, 2.4); };
const SK_DEG = Math.PI / 180, skCurve = (T, p = .62, root = .55) => u => T * (u < p ? root + (1 - root) * Math.sin(u / p * Math.PI / 2) : Math.cos((u - p) / (1 - p) * Math.PI / 2) ** .8);
const SICKS = {
  silver: { trail: '#dfeaff',
    draw(g) { g.save(); g.rotate(.5); g.beginPath(); g.moveTo(-4, 48); g.quadraticCurveTo(-20, 58, -14, 62); g.quadraticCurveTo(0, 56, 4, 62); g.quadraticCurveTo(12, 56, 4, 48); g.fillStyle = '#d9271c'; g.fill(); skInk(g, 2.6); skBar(g, -5, 8, 10, 42, 4, skGrad(g, -5, 0, 5, 0, ['#a5683a', '#6b3a1c'])); for (const y of [22, 30, 38]) { g.beginPath(); g.moveTo(-4, y + 3); g.lineTo(4, y - 1); g.strokeStyle = '#3d1e0e'; g.lineWidth = 2; g.stroke(); } skBar(g, -7.5, 44, 15, 7, 3, '#f3b92e');
      skBlade(g, 46, 95 * SK_DEG, 300 * SK_DEG, skCurve(20), 8, -8); g.fillStyle = skGrad(g, -40, -40, 20, 30, ['#ffffff', '#c9d6ea', '#8296b8']); g.fill(); skInk(g); skEdge(g, 46, 95 * SK_DEG, 300 * SK_DEG, skCurve(20), '#fff', 3, 8, -8, .8); skEdge(g, 46, 95 * SK_DEG, 300 * SK_DEG, skCurve(20), '#7387ab', 2, 8, -8, .32); skBar(g, -8, 3, 16, 10, 3, skGrad(g, 0, 3, 0, 13, ['#ffe08a', '#e0951a'])); g.restore(); } },
  reaper: { trail: '#a24bff',
    draw(g) { g.save(); g.rotate(.62); skBar(g, -4, -34, 8, 92, 4, skGrad(g, -4, 0, 4, 0, ['#5a4a6e', '#241a33'])); for (const y of [6, 24, 42]) skBar(g, -5.5, y, 11, 5, 2, '#8c7aa8', 2.4); g.beginPath(); g.moveTo(-5, 56); g.lineTo(0, 63); g.lineTo(5, 56); g.closePath(); g.fillStyle = '#b9a6d9'; g.fill(); skInk(g, 2.4);
      g.beginPath(); g.moveTo(3, -44); g.lineTo(24, -52); g.lineTo(18, -38); g.lineTo(30, -36); g.lineTo(4, -26); g.closePath(); g.fillStyle = '#3a2a55'; g.fill(); skInk(g, 3);
      const a = 285 * SK_DEG, b = 165 * SK_DEG, T = skCurve(19, .5, .8); g.shadowColor = '#b04bff'; g.shadowBlur = 14; skBlade(g, 58, a, b, T, 6, 14); g.fillStyle = skGrad(g, 0, -45, -50, 10, ['#4a3570', '#1d1230', '#0e0818']); g.fill(); g.shadowBlur = 0; skInk(g); skEdge(g, 58, a, b, T, '#c77bff', 4.5, 6, 14, .84); skEdge(g, 58, a, b, T, '#fff', 1.6, 6, 14, .88); skOrb(g, 0, -35, 7.5, '#c45bff', '#4a0f8f'); g.restore(); } },
};
const sickArts = {}, SK_Z = 3;
function sickArt(k) { const mk = f => { const c = document.createElement('canvas'); c.width = c.height = 140 * SK_Z; const g = c.getContext('2d'); g.scale(SK_Z, SK_Z); g.translate(70, 70); g.lineJoin = g.lineCap = 'round'; f(g); return c; }, S = SICKS[k];
  return { a: mk(g => S.draw(g)), t: mk(g => { for (const [off, al, w] of [[0, .85, 15], [Math.PI, .4, 10]]) for (let i = 0; i < 46; i++) { const u = i / 46, a = off - .95 - u * 2.3; g.globalAlpha = al * (1 - u) ** 1.5; g.strokeStyle = S.trail; g.lineWidth = w * (1 - u * .8); g.lineCap = 'butt'; g.beginPath(); g.arc(0, 0, 51, a - .06, a); g.stroke(); } g.globalAlpha = 1; }) }; }
function drawSick(k, x, y, r, t) { const A = sickArts[k] ||= sickArt(k), h = r * 1.72; g.save(); g.translate(x, y); g.rotate(t * 16); g.drawImage(A.t, -h, -h, h * 2, h * 2); g.drawImage(A.a, -h, -h, h * 2, h * 2); g.restore(); }

/* ── 爆擊數字 ── */
// 近戰普攻 ro 紅色尖刺、遠攻普攻 comic 漫畫框、招式和大招 volt 紫電。0～9 和爆炸底先畫好存成小圖，打的時候只貼圖；move 的 p 是 0～1 的進度
const CRITS = {
  ro: { font: '900 {}px "Noto Sans TC",system-ui,sans-serif', skew: -.12, fill: ['#fffef0', '#ffe94a', '#ffb300'], line: [['#5a0808', 13], ['#fff', 0]], life: .85,
    burst(g, w, h) { star(g, w, h, 13, .62, 7, '#6d0606'); star(g, w * .93, h * .91, 13, .62, 7, '#e3170f'); star(g, w * .72, h * .7, 13, .66, 7, '#ff6a1f'); },
    move(n, p) { return { x: n.dir * 34 * p, y: -58 * 4 * p * (1 - p) * .9 - 6 + 22 * p * p, z: p < .1 ? 2.1 - 11 * p : 1 - .28 * Math.max(0, p - .35), a: p > .78 ? (1 - p) / .22 : 1, b: p < .1 ? .6 + 5 * p : 1.1 }; } },
  comic: { font: '900 {}px "Noto Sans TC",system-ui,sans-serif', skew: -.18, fill: ['#ff3b2f', '#d40f0f'], line: [['#160a08', 15], ['#fff', 8]], life: .8, tail: '!',
    burst(g, w, h) { star(g, w, h, 11, .68, 3, '#160a08'); star(g, w * .92, h * .89, 11, .68, 3, '#ffd91f'); star(g, w * .7, h * .66, 11, .72, 3, '#fff6b8'); },
    move(n, p) { const q = Math.max(0, 1 - p / .3); return { x: Math.sin(p * 70) * 5 * q, y: -26 - 10 * p, z: p < .1 ? .4 + 9 * p : 1.3 - .3 * Math.min(1, (p - .1) / .12), a: p > .8 ? (1 - p) / .2 : 1, b: 1, r: n.dir * .1 }; } },
  volt: { font: '900 {}px "Noto Sans TC",system-ui,sans-serif', skew: -.14, fill: ['#fff', '#d9f3ff', '#7fd4ff'], line: [['#2a0d6e', 13], ['#b57bff', 5]], life: .8,
    burst(g, w, h) { glow(g, w, h, '#7a35ff'); bolts(g, w, h); },
    move(n, p) { return { x: n.dir * 14 * p, y: -44 * (1 - (1 - p) ** 2), z: p < .1 ? 2 - 10 * p : 1, a: (p > .75 ? (1 - p) / .25 : 1) * (p < .3 && (p * 40 | 0) % 2 ? .65 : 1), b: 1 }; } },
};
const critR = s => { const x = Math.sin(s * 91.7) * 43758.5; return x - Math.floor(x); };
function star(g, w, h, n, inr, seed, c) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * Math.PI * 2 - Math.PI / 2, k = i % 2 ? inr : .84 + critR(seed + i) * .3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w / 2 * k, Math.sin(a) * h / 2 * k); } g.closePath(); g.fillStyle = c; g.fill(); }
function glow(g, w, h, c) { g.save(); g.scale(w / 2, h / 2); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c + 'e6'); q.addColorStop(.45, c + '80'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
function bolts(g, w, h) { for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + .3; let x = 0, y = 0; g.beginPath(); g.moveTo(0, 0); for (let k = 1; k < 6; k++) { const r = k / 5 * .5, o = (critR(i * 9 + k) - .5) * .5; x = Math.cos(a + o) * w * r; y = Math.sin(a + o) * h * r; g.lineTo(x, y); } g.lineJoin = 'miter'; for (const [c, l] of [['#8a4bff', 7], ['#e9dcff', 2.6]]) { g.strokeStyle = c; g.lineWidth = l; g.stroke(); } } }
const CZ = 2.5, CS = 34;   // CZ 小圖放大幾倍畫（清楚）、CS 字高
function critArt(k) {
  const C = CRITS[k], box = (w, h, f) => { const c = document.createElement('canvas'); c.width = w * CZ; c.height = h * CZ; const g = c.getContext('2d'); g.scale(CZ, CZ); g.translate(w / 2, h / 2); f(g); return c; }, m = document.createElement('canvas').getContext('2d'); m.font = C.font.replace('{}', CS); const D = {};
  for (const ch of '0123456789' + (C.tail || '')) { const w = m.measureText(ch).width; const mk = f => box(w + 26, CS * 1.7, g => { g.transform(1, 0, C.skew, 1, 0, 0); g.font = C.font.replace('{}', CS); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; f(g); });
    D[ch] = { w, L: C.line.filter(q => q[1]).map(([c, l], i) => mk(g => { g.strokeStyle = c; g.lineWidth = l; g.strokeText(ch, 0, i ? 0 : 1.5); })), c: mk(g => { const q = g.createLinearGradient(0, -CS * .42, 0, CS * .42); C.fill.forEach((x, i) => q.addColorStop(i / (C.fill.length - 1), x)); g.fillStyle = q; g.fillText(ch, 0, 0); }) }; }
  return { C, D, B: box(150, 110, g => C.burst(g, 146, 106)) };
}
const critArts = {}, critReady = () => { for (const k in CRITS) critArts[k] = critArt(k); for (const k in SICKS) sickArts[k] = sickArt(k); MFX.init(); };   // 字型到了、開打前先畫好，第一次爆擊才不會頓一下
(document.fonts ? document.fonts.load('900 34px "Noto Sans TC"', '0123456789!') : Promise.resolve()).then(critReady, critReady);
// 飄字用的畫布：輪流重複用，不一直開新的（iPhone 的畫布記憶體有限）。同時最多 37 個字，每組 48 張一定夠
const padOf = () => { const L = []; let i = 0; return (w, h) => { const o = L[i] ||= { c: document.createElement('canvas') }, c = o.c; i = (i + 1) % 48; w = Math.ceil(w); h = Math.ceil(h); const q = c.getContext('2d'); if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } else { q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height); } return { c, q, w, h }; }; }, critPad = padOf(), numPad = padOf();
function critText(A, s, W, z) {   // 整個數字先拼成一張，之後每格只貼一次。後期數字很長，一位一位貼會很慢
  z = Math.min(z * 1.15, CZ); const { D } = A, P = critPad((W + 30) * z, CS * 1.7 * z), q = P.q; q.imageSmoothingQuality = 'high'; q.scale(P.w / (W + 30), P.h / (CS * 1.7)); q.translate((W + 30) / 2, CS * .85);
  for (let y = 0; y <= D[0].L.length; y++) { let x = -W / 2; for (const ch of s) { const d = D[ch], w = d.w * .86; q.drawImage(d.L[y] || d.c, x + w / 2 - (d.w + 26) / 2, -CS * .85, d.w + 26, CS * 1.7); x += w; } } return P;
}
function drawCrit(k, n, t) {   // n { x, y, v 數字, dir 往左或右, z 大小 }；t 出現幾秒了
  const A = critArts[k] ||= critArt(k), { C, D } = A, p = t / C.life; if (p >= 1) return; const s = String(n.v) + (C.tail || ''), M = C.move(n, p), W = [...s].reduce((a, c) => a + D[c].w * .86, 0);
  g.save(); g.translate(n.x + M.x * n.z, n.y + M.y * n.z); g.rotate(M.r || 0); g.scale(M.z * n.z, M.z * n.z); g.globalAlpha = Math.max(0, M.a);
  const bw = (W + 62) * M.b, bh = 78 * M.b; g.drawImage(A.B, -bw / 2, -bh / 2, bw, bh);
  const q = n.cx ||= critText(A, s, W, S * Math.max(1, n.z)); g.drawImage(q.c, 0, 0, q.w, q.h, -(W + 30) / 2, -CS * .85, W + 30, CS * 1.7);
  g.restore();
}

/* ── 傷害 ── */
let hitBy = 'volt';   // 這一下是誰打的：普攻時改成 ro 或 comic，其他都算招式
const byAtk = (k, f) => { hitBy = k; try { f(); } finally { hitBy = 'volt'; } };
function critNum(e, v, quiet) {   // 毒、火這種連續傷害的比較小；同時超過 12 個就改用小字，才不會洗滿畫面
  const y = e.y - (e.boss ? e.d.h * .7 : 40); if (W.nums.filter(n => n.cs).length >= 12) return say(e.x, y, v, '#ffd34d', true);
  if (W.nums.length > 36) W.nums.shift(); W.critD = -(W.critD || 1); W.nums.push({ x: e.x + rand(-12, 12), y: y + rand(-8, 8), v, cs: hitBy, dir: W.critD, z: (quiet ? .55 : e.boss ? 1 : .8), t: 0 });
}
function hit(e, dmg, kx = 0, ky = 0, o = {}) {
  if (e.gone || e.act === 'morph') return; let d = dmg * power() * rand(.92, 1.08), crit = Math.random() < W.H.crit + lvl('keen') * .08 + (o.crit || 0); if (crit) { d *= 1.9; o.split?.(e); } o.land?.(e);
  if (e.charm > 0) d *= e.boss ? 1.4 : 2; if (e.ef === 'guard') d *= .7; if (e.tuck > 0) d *= .25; e.hp -= d; if (e.d.shell && !e.shd && e.hp > 0 && e.hp < e.max * .6) { e.shd = 1; e.tuck = e.d.shell; } W.dealt += d; e.flash = .09; const m = e.boss ? .06 : e.type === 'shield' ? .5 : 1; e.vx += kx * m; e.vy += ky * m;
  if (o.stun && !e.boss) e.stun = Math.max(e.stun, o.stun); if (o.slow) e.slow = Math.max(e.slow, e.boss ? o.slow * .3 : o.slow);
  if (crit) critNum(e, Math.round(d), o.quiet); else if (!o.quiet) say(e.x, e.y - (e.boss ? e.d.h * .8 : 44), Math.round(d), '#fff');
  sfx('hit'); if ((e.d.wake || e.d.last && W.ST.type === 'awake') && !e.woke && e.hp < e.max * .6) return morph(e); if (e.hp <= 0) kill(e);
}
// 變身：血剩六成時停下，這段時間魔王和主角都不受傷；時間到換覺醒的圖、名字和招式
const MORPH = 2.6, MORPH_AT = { 5: [0, .6, 1.25, 1.7, 2.15], 3: [0, .9, 1.75] };   // 每一格從第幾秒開始
const morphN = b => { const A = MORPH_AT[META.art[b.boss + '_morph'].n], t = MORPH - b.at; return [Math.max(0, A.findLastIndex(x => t >= x)), A]; };
const morphFx = b => { const k = BOSSES[b.boss].el; return k === 'dark' ? 'sflame' : k === 'water' ? 'geyser' : EL[k].big; };
function morph(b) { b.woke = true; b.hp = b.max * .6; b.act = 'morph'; b.at = MORPH; b.stun = b.slow = b.charm = 0; W.morph = b; W.bad.length = W.tele.length = W.burn.length = 0; sfx('boom'); shake(6); }
function awaken(b) {
  const A = AWAKE[b.boss], D = b.d; Object.assign(D, { name: A.name, h: A.h, spd: 68, gap: 1.6, dmg: D.dmg * A.dmg, moves: [A.ult, ...D.moves] }); b.spd = 68; b.mv = 0; b.act = 'walk'; b.at = 1.2; b.pop = .4; W.morph = null;
  if (IMG[b.boss + '_awake']) b.img = b.boss + '_awake'; fxR('bigboom', b.x, b.y + 10, 190, 1); fxR('sunburst', b.x, b.y - 40, 150, .8); shake(20); sfx('boom'); sfx('ult'); banner(A.name + ' 覺醒！', b.img || b.boss);
}
// 骷髏兵再站起來、史萊姆分裂：排進 born 晚一點才出現，同一下攻擊才不會連新的一起打掉
function bornStep(dt) { for (const q of W.born) if ((q.t -= dt) <= 0 && !W.over && W.foes.length < 170) { const e = addFoe(q.type, q.x, q.y); if (q.k) { e.hp *= q.k; e.max = e.hp; e.up = 1; } } W.born = W.born.filter(q => q.t > 0); }
function kill(e) {
  e.gone = true; if (e.lily > W.t && !W.blooming && !W.over && W.lily.length < 24) W.lily.push({ x: e.x, y: e.y, t: 0, r: 72, d: W.H.dmg * (1 + W.lv * .035) * 1.3 }); if (e.tl) e.tl.t = 99; if (e.d.revive && !e.up && !W.over) { W.born.push({ type: e.type, x: e.x, y: e.y, t: 1.2, k: e.d.revive, face: e.face }); return; }   // 第一次倒下不算擊殺、沒有經驗
  if (e.d.split) for (const s of [-1, 1]) W.born.push({ type: e.d.split, x: e.x + s * 14, y: e.y + s * 3, t: .12 }); W.kills++; if (!W.ultOn && W.allyT <= 0) W.ult = Math.min(1, W.ult + (e.boss ? .35 : .0125) * (W.H.charge || 1) * (1 + perm('ult')) / (W.endless ? 1 + W.t / ENDLESS.slowUlt : 1));
  if (e.boss) {
    W.loot += e.d.coin; if (W.endless && !e.help) endlessKill(); fxR('bigboom', e.x, e.y + 8, 150, 1.5); fx('crit', e.x, e.y - 40, 1.6); shake(14); W.stop = .12; sfx('boom');
    if (e.d.last || e.d.duo ? W.bossI > 3 && !W.foes.some(f => !f.gone && (f.d.last || f.d.duo)) : false) { W.over = 'win'; W.overT = 2; W.fx.length = Math.min(W.fx.length, 30); fxR('confetti', W.x, W.y + 60, 170, 1.9); for (const [x, y] of [[-95, -130], [90, -175], [0, -240]]) fxR('firework', W.x + x, W.y + y, 105, 1.4 + Math.random() * .4); W.foes.forEach(f => { if (!f.gone) { f.gone = true; W.dead.push(ghost(f)); } }); W.bad.length = W.tele.length = W.burn.length = W.born.length = 0; }
    else if (e.help) W.items.push({ k: 'candy', x: e.x, y: e.y });
    else { if (e.wait > 0) { heal(W.max * .15); say(e.x, e.y - e.d.h, '速殺！', '#ffe066', true); } W.items.push({ k: 'chest', x: e.x, y: e.y + (koId(e.img || e.boss) ? 44 : 0) }); if (e.d.xp) for (let i = 0; i < 10; i++) gem(e.x + rand(-50, 50), e.y + rand(-35, 35), e.d.xp / 10); }
    if (W.boss === e) W.boss = W.foes.find(f => f.boss && !f.gone) || null;
  } else {
    gem(e.x, e.y, e.d.xp * (W.T.xp || 1)); const q = Math.random(); if (W.H.candy && Math.random() < W.H.candy && W.items.length < 40) W.items.push({ k: 'candy', x: e.x, y: e.y }); else if (q < .006) W.items.push({ k: 'meat', x: e.x, y: e.y }); else if (q < .0085) W.items.push({ k: 'magnet', x: e.x, y: e.y }); else if (q < .0085 + TOY.p) dropToy(e.x, e.y);
  }
  if (!e.boss && W.fx.length < 28 && Math.random() < .16) fxR('poof', e.x, e.y, 24, .5);
  if (W.dead.length < 60) W.dead.push(ghost(e));
}
// 戰敗動畫（assets/<id>_ko.webp 四格）：被打中、倒地、搞笑反應、停住。KO＝每格開始的秒數，KOT 秒後淡掉；圖還沒好就用原本的飛出去
const KO = [0, .22, .55, 1.15], KOT = 2.6, koF = t => t < KO[1] ? 0 : t < KO[2] ? 1 : t < KO[3] ? 2 : 3, koId = id => IMG[id + '_ko'] ? id : null;
const koBody = (id, x, y, h, face) => W.dead.push({ ko: id, x, y, h, face, t: 0, T: KOT });
function drawKo(id, t, x, y, h, face, end = 1, c = g, z = 1) {   // 第一格往後彈、落地壓扁一下，停住之後慢慢呼吸。c 畫在哪（首頁是另一張畫布），z 彈開的距離跟著放大
  if (!IMG[id + '_ko']) return; const i = koF(t), u = Math.min(1, t / KO[1]), sq = t > KO[1] ? .16 * Math.exp(-(t - KO[1]) * 11) : 0, br = i > 2 ? Math.sin(t * 5) * .012 : 0; c.save(); c.globalAlpha = end; c.translate(x + face * -16 * u * z, y - Math.sin(u * 3.14) * 15 * z); c.scale(-face * (1 + sq), 1 - sq + br); drawAct(id, i, h, t < .1, '_ko', c); c.restore();
}
const ghost = e => e.boss && koId(e.img || e.boss) ? { ko: e.img || e.boss, x: e.x, y: e.y, h: e.d.h, face: e.face, t: 0, T: KOT } : ({ e, t: 0, dx: clamp(e.vx, -160, 160), dir: e.vx >= 0 ? 1 : -1 });
function gem(x, y, v) { if (W.gems.length > 170) { const g = W.gems[Math.random() * W.gems.length | 0]; g.v += v; return; } W.gems.push({ x, y, v, f: 0 }); }
const koHero = () => koId(wear(W.id) ? `${W.id}_${wear(W.id)}` : W.id);   // 穿造型就用那套造型的圖；還沒載到就用原本的倒下
function hurt(d) {
  if (W.inv > 0 || W.over || W.morph) return; d *= (1 - more('guard') * .04) * (1 - lvl('thorn') * .03) * (W.H.armor || 1) * (1 - perm('armor')) * W.ST.dmg; W.hp -= d; W.inv = .35; W.flash = .15; shake(5); sfx('hurt'); say(W.x, W.y - 80, '-' + Math.round(d), '#ff8a70', true);
  if (W.hp <= 0) { W.hp = 0; W.over = 'lose'; W.overH = koHero(); W.overT = W.overK = W.overH ? 2.3 : 1.1; return; }
  // 荊棘甲：一定在判斷主角倒下之後才反刺，勝負才不會被蓋掉
  const l = lvl('thorn'); if (l && !(W.t < W.thornT)) { const E = evo('thorn'), r = E ? 165 : 90 + l * 12; W.thornT = W.t + .8; if (E && MFX.has('thorn')) W.rose ||= { x: W.x, y: W.y, t: 0 }; else { mine = true; fxR('thorns', W.x, W.y, r, .9); mine = false; } blast(W.x, W.y, r, E ? 195 : 60 + l * 35, 150); }
}
// 援軍受傷：每位自己算，不看主角的血量和護甲。A.hp 存比例（0～1）。倒下後等 ALLY.back 秒回到身邊
const aMax = A => ALLY.hp[A.k] * (1 + ALLY.up * (lvl(A.k) - 1)) * W.ST.dmg / (1 - W.ez), alive = A => !(A.down > 0);
function hurtA(A, d) {
  if (!alive(A) || A.inv > 0 || W.over || W.morph) return; d *= W.ST.dmg; A.hp -= d / aMax(A); A.inv = .5; A.flash = .15; say(A.x, A.y - 78, '-' + Math.round(d), '#ffb59a');
  if (A.hp <= 0) { if (koId(A.id)) koBody(A.id, A.x, A.y, 72, A.face); A.hp = 0; A.down = ALLY.back; A.tg = null; A.act = 0; A.go = false; W.puffs.push({ x: A.x, y: A.y - 20, r: 24, t: 0, T: .6 }); say(A.x, A.y - 92, `${who(A.id).name}倒下了`, '#ff8a70', true); }
}
function wakeA(A) { A.hp = 1; A.inv = 1; if (!alive(A)) { A.down = 0; A.x = W.x; A.y = W.y; } fx('heal', A.x, A.y, .8, { sp: 1.6, foot: true }); }
const hurtAll = (d, at) => { if (at(W)) hurt(d); for (const A of W.allies) if (at(A)) hurtA(A, d); };   // 範圍攻擊：主角和援軍都算
const heal = n => { const v = Math.min(n, W.max - W.hp); if (v > .5) { W.hp += v; say(W.x, W.y - 84, '+' + Math.round(v), '#a8f08a', true); } };
const blast = (x, y, r, d, push = 0, o) => { for (const e of W.foes) if (!e.gone && inR(e, x, y, r)) { const a = Math.atan2(e.y - y, e.x - x); hit(e, d, Math.cos(a) * push, Math.sin(a) * push, o); } };
const drop = o => W.drops.push(Object.assign({ t: 0, T: .45, h: 260, x0: o.x, y0: o.y }, o));   // 從空中落下，落地才算傷害
// 特效庫的連續圖：圖還沒下載到就用 fb 那個舊特效代替；同一種最多同時 max 個，low 的畫在地上（敵人腳下）
const LOW = new Set(['ward', 'land', 'dust', 'hex']), showFx = (k, x, y, r, T, o = {}, fb, max = 8) => { if (!MFX.on(k)) { if (fb && W.fx.length < 50) fxR(fb, x, y, r, Math.min(T, .8)); return; } let n = 0; for (const q of W.glows) if (q.k === k) n++; if (n < max && W.glows.length < 40) W.glows.push({ k, x, y, r, t: 0, T, ...o }); };
const flare = (k, x, y, r, T, E) => { if (W.glows.length < 26) W.glows.push({ k, x, y, r, t: 0, T, E }); };   // 一下就結束的爆光，畫法在 fx.js
// 一次射一大把的招式（光球連發、箭雨）：從身邊一圈射出，不從正中心；V 是這一把打過誰幾下，同一個敵人最多挨 VOLLEY 下（或 cap 下），貼身才不會全中
const VOLLEY = 2, from = (a, r, y = 0) => ({ x: W.x + Math.cos(a) * r, y: W.y - y + Math.sin(a) * r });
const shot = o => { if (W.shots.length < 110) W.shots.push(Object.assign({ t: 0, life: 1.6, r: 10, pierce: 1, seen: new Set() }, o)); };

/* ── 普攻、招式、援軍、大招 ── */
const ready = (k, cd, dt) => { W.cd[k] = (W.cd[k] ?? .4) - dt; if (W.cd[k] > 0) return false; W.cd[k] = cd; return true; };
function attack(dt) {
  const H = W.H, cd = H.cd * haste(); W.cd.main = (W.cd.main ?? .3) - dt; if (W.cd.main > 0 || W.ultOn === 'dash' || W.ultOn === 'ram') return;
  const A = H.atk, e = aimHit(W.x, W.y, H.range + (A.k === 'melee' ? 22 : 0)); if (!e) return;
  W.cd.main = cd; W.atkT = 0; W.atkD = Math.min(cd, H.swing || (H.cd < .5 ? .4 : .55)); W.face = e.x >= W.x ? 1 : -1;
  const a = Math.atan2(e.y - W.y, e.x - W.x), g = 1 + W.lv * .035;
  W.later = { t: W.atkD * (A.k === 'slam' ? .72 : .42), f() { swing(W, e, a, 1); for (const C of W.twins) { const q = aimHit(C.x, C.y, H.range + 22); if (q) { C.face = q.x >= C.x ? 1 : -1; swing(C, q, Math.atan2(q.y - C.y, q.x - C.x), C.m); } } } };
  // C 是從誰的位置打（主角或影分身），m 是傷害倍率
  function swing(C, e, a, m) {
    const d = H.dmg * g * m, o = { stun: A.stun, slow: A.slow };
    if (A.k === 'shot') { const n = A.n || 1; for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * .7; shot({ k: A.art, x: C.x + C.face * 34, y: C.y - 8, vx: Math.cos(q) * A.v, vy: Math.sin(q) * A.v, r: A.r, d, pierce: A.pierce, push: A.push, homing: A.homing, hfx: 1, burst: A.burst, slow: A.slow, life: A.life || 1.6, grow: A.grow }); } return; }
    const tx = e.gone ? C.x + Math.cos(a) * 80 : e.x, ty = e.gone ? C.y + Math.sin(a) * 60 : e.y, up = 1 + W.lv * .006;
    if (A.k === 'lob') { drop({ art: A.art, size: 40, x0: C.x, y0: C.y - 30, x: tx, y: ty, h: 90, T: .34, r: A.r * up, d, push: A.push, stun: A.stun, fx: 'hero', atk: 1 }); return; }
    if (A.k === 'slam') { const r = A.r * up; fxR('quake', tx, ty, r, .8); heroFx(tx, ty, r * .8); byAtk('ro', () => blast(tx, ty, r, d, A.push, o)); if (r > 90 && m === 1) shake(4); return; }
    if (A.k === 'spin') { const r = H.range * up; fx('spin', C.x, C.y - 6, r / 78, { sy: r / 48, sp: 1.9 }); heroFx(C.x + C.face * r * .6, C.y - 10, 44); byAtk('ro', () => blast(C.x, C.y, r, d, A.push)); return; }
    const R = H.range * up, cx = C.x + Math.cos(a) * R * .5, cy = C.y + Math.sin(a) * R * .5, push = A.push || 130;
    if (A.fx === 'bite') W.fx.push({ m: 1, bite: 1, x: cx, y: cy - 22, r: R * .56, t: 0, face: C.face }); else fx(A.fx, cx, cy - (A.fx === 'crit' ? 20 : 0), 1.15 * C.face, { sy: 1.15, sp: 1.7 });
    heroFx(cx, cy + 6, R * .5, .4); for (const f of W.foes) if (!f.gone && inR(f, cx, cy, R * .62)) { if (A.lily && C === W) f.lily = W.t + A.lily; byAtk('ro', () => hit(f, d, Math.cos(a) * push, Math.sin(a) * push * .7, o)); if (f.gone && C === W) { if (A.leech) W.hp = Math.min(W.max, W.hp + A.leech); if (A.chain) W.cd.main = Math.min(W.cd.main, H.cd * A.chain * haste()); } }
   }
}
// 黑洞、隕石、木牛用：看得到魔王就選魔王，沒有才選敵人最密的地方
const crowded = r => { const L = W.foes.filter(e => !e.gone && Math.abs(e.x - W.x) < VW * .46 && Math.abs(e.y - W.y) < VH * .4); const B = bossIn(W.x, W.y, Math.min(VW * .5, VH * .5)); if (B) return B; let best = null, m = 0; for (let i = 0; i < Math.min(10, L.length); i++) { const c = L[Math.random() * L.length | 0]; let n = 0; for (const e of L) if (inR(e, c.x, c.y, r)) n += e.boss ? 4 : 1; if (n > m) { m = n; best = c; } } return best; };
const ringOf = (n, R, d) => Array.from({ length: n }, (_, i) => { const a = W.wheelA * d + i / n * TAU; return [W.x + Math.cos(a) * R, W.y - 14 + Math.sin(a) * R / KY]; });
const wheels = l => evo('wheel') ? [...ringOf(6, 82, 1), ...ringOf(8, 150, -.8)] : ringOf(l + 1, 92, 1);
const fireR = () => evo('fire') ? 150 : 62 + lvl('fire') * 11;
// 援軍找目標：離主角 LEASH 以內。allyFoe 魔王優先、不然離援軍最近的；allyCrowd 附近擠最多敵人的那一隻
const LEASH = 185;
function allyFoe(A) { let b = null, bd = 1e9; for (const e of W.foes) { if (e.gone || e.act === 'morph' || Math.hypot(e.x - W.x, e.y - W.y) > LEASH) continue; const d = Math.hypot(e.x - A.x, e.y - A.y) - (e.boss ? 400 : e === A.tg ? 40 : 0); if (d < bd) { bd = d; b = e; } } return b; }
function allyCrowd() { const L = W.foes.filter(e => !e.gone && Math.abs(e.x - W.x) < LEASH && Math.abs(e.y - W.y) < LEASH); let b = null, bn = 0; for (let i = 0; i < 14 && L.length; i++) { const e = L[Math.random() * L.length | 0]; let n = e.boss ? 3 : 0; for (const o of L) if (Math.abs(o.x - e.x) < 90 && Math.abs(o.y - e.y) < 75) n++; if (n > bn) { bn = n; b = e; } } return b; }
// 地上的四種道具
function dropToy(x, y) {
  if (W.over || W.t < (W.toyAt ?? TOY.first) || W.items.filter(i => i.T).length >= TOY.max) return; const L = Object.keys(TOYS).filter(k => k !== W.toyK); let s = L.reduce((a, k) => a + TOYS[k].w, 0) * Math.random(), k; for (k of L) if ((s -= TOYS[k].w) <= 0) break;   // 不會連續兩個一樣
  W.toyK = k; W.toyAt = W.t + TOY.gap; W.items.push({ k, x, y, t: 0, T: TOY.life });
}
function useToy(k) {
  const f = W.endless ? 1 / (1 + W.t / ENDLESS.slowUlt) : 1, c = TOYS[k].c; say(W.x, W.y - W.H.size - 20, `${TOYS[k].name}！`, c, true);
  if (k === 'bang') {
    const u = W.ult; fxR('bigboom', W.x, W.y + 20, 170, .9); for (const [x, y] of [[-105, -120], [110, -90], [-90, 130], [105, 140]]) fxR('firework', W.x + x, W.y + y, 95, .9);
    for (const e of inView()) { if (e.act === 'morph') continue; const dx = e.x - W.x, dy = e.y - W.y, l = Math.hypot(dx, dy) || 1; e.flash = .12; e.hp -= e.max * (e.boss ? .03 : 1) * f; if (e.boss) e.hp = Math.max(1, e.hp); else { e.vx += dx / l * 420; e.vy += dy / l * 420; if (e.hp < 1) kill(e); } }
    if (!W.ultOn) W.ult = Math.min(W.ult, u + .15); shake(16); W.stop = .06; sfx('bang');   // 一次炸掉一堆，大招不會跟著瞬間集滿
  }
  if (k === 'frost') { for (const e of W.foes) if (!e.gone && e.act !== 'morph') { const t = TOY.ice * f; if (e.boss) e.slow = Math.max(e.slow, t); else { e.stun = Math.max(e.stun, t); e.ice = W.t + t; } } fxR('freeze', W.x, W.y, Math.max(VW, VH) * .5, 1.6, 1); shake(4); sfx('frost'); }
  if (k === 'chili') { W.chili = TOY.chili; fxR('sunburst', W.x, W.y + 20, 90, .7); sfx('chili'); }
  if (k === 'red') { W.loot += TOY.coin; say(W.x, W.y - W.H.size - 44, `銅錢 +${Math.round(TOY.coin * W.ST.coin * (1 + perm('coin')))}`, '#ffe066', true); fxR('collect', W.x, W.y - 10, 80, .7); sfx('chest'); }
}
const inView = () => W.foes.filter(e => !e.gone && Math.abs(e.x - W.x) < VW * .5 && Math.abs(e.y - W.y) < VH * .45);
// 最多帶幾種招式。無限模式從第 11 位魔王（打倒 10 位）起，每五位多一種
const moveMax = () => MOVE_MAX + (W?.endless ? Math.max(0, Math.floor(W.endless.w / 5) - 1) : 0), kit = () => Object.keys(UPS).filter(k => isMove(k) && lvl(k)).map(k => evo(k) ? '+' + k : k + lvl(k)).join('.');
const moves = () => Object.keys(UPS).filter(k => UPS[k].kind === '招式' && lvl(k)).length;
const BEAM = 340, rayA = q => q.a + (q.E ? q.t / q.T * TAU : 0);
function rayHit(q, a) { const c = Math.cos(a), s = Math.sin(a); for (const e of W.foes) { if (e.gone || W.t < (e.ray || 0)) continue; const dx = e.x - W.x, dy = e.y - W.y, p = dx * c + dy * s; if (p > -10 && p < BEAM && Math.abs(dy * c - dx * s) < q.w + e.r) { e.ray = W.t + .4; hit(e, q.d * (e.boss ? 1.5 : 1), c * 60, s * 60); } } }
// 飛刀：n 是爆擊後還能分裂幾次；tag 貼符：n 是爆炸後還能再貼幾輪；rain 孔明燈的火雨
const WELL = 150, SLASH = 135;   // 蓬萊仙泉、百步穿楊刀光打得到的半徑
function knife(x, y, a, d, crit, n, from) { shot({ k: 'knife', E: n > 0 || !!from, x, y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 10, d, pierce: from ? 1 : 2, push: 50, life: from ? .5 : .75, seen: new Set(from ? [from] : []), o: { crit, land: e => showFx('hit', e.x, e.y - 14, 34, .6), split: n > 0 ? e => { for (const s of [-1, 1]) knife(e.x, e.y - 12, a + s * rand(.4, 1), d * .6, crit, n - 1, e); } : null } }); }
const tag = (e, T, r, d, n) => W.tags.push({ e, x: e.x, y: e.y, t: 0, T, r, d, n });
const rain = (e, r, d, E) => W.drops.push({ hide: 1, fire: 1, E, t: 0, T: .42, x: e.x, y: e.y, r, d, push: 40 });
function skills(dt) {
  for (const k in W.up) MFX.need(k);   // 升級後的大圖，學到那招就先下載
  const h = haste(); let l;
  if ((l = lvl('spring')) && W.hp > 0) W.hp = Math.min(W.max, W.hp + W.max * l * .0015 * dt);
  if (evo('spin')) { if (ready('spin', 2.3 * h, dt)) { if (MFX.has('spin')) flare('sweep', W.x, W.y, 175, .5); else { fx('spin', W.x, W.y - 6, 175 / 78, { sy: 175 / 48, sp: 1.8 }); fxR('leaf', W.x, W.y + 10, 160, .8); } blast(W.x, W.y, 175, 115, 190); const o = rand(0, TAU); for (let i = 0; i < 3; i++) { const a = o + i / 3 * TAU; shot({ k: 'tornado', lib: 1, x: W.x, y: W.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150 / KY, r: 30, d: 30, pierce: 99, push: 40, life: 2 }); } } }
  else if ((l = lvl('spin')) && ready('spin', 2.5 * h, dt)) { const r = 84 + l * 11; fx('spin', W.x, W.y - 6, r / 78, { sy: r / 48, sp: 1.8 }); if (l > 4) fxR('leaf', W.x, W.y + 10, r * .9, .8); blast(W.x, W.y, r, 17 + l * 9, 170); }
  if (evo('bolt')) { if (ready('bolt', .45 * h, dt)) { const c = inView(); for (let i = 0; i < 4 && c.length; i++) { const e = pull(c); if (!i) fxR('thunder', e.x, e.y, 80, .6); fx('bolt', e.x, e.y, 1.7, { sp: 1.8 }); blast(e.x, e.y, 44, 60, 40, { stun: .3 }); } sfx('bolt'); } }
  else if ((l = lvl('bolt')) && ready('bolt', 1.7 * h, dt)) { const used = new Set(); for (let i = 0; i < l; i++) { const c = W.foes.filter(e => !e.gone && !used.has(e) && Math.abs(e.x - W.x) < VW * .48 && Math.abs(e.y - W.y) < VH * .42); if (!c.length) break; const e = pull(c); used.add(e); if (l > 4 && !i) fxR('thunder', e.x, e.y, 95, .7); fx('bolt', e.x, e.y, 1.5, { sp: 1.6 }); blast(e.x, e.y, 34, 28 + l * 9, 40, { stun: .25 }); } if (used.size) sfx('bolt'); }
  if (evo('fire') && ready('bird', 1.5 * h, dt)) for (let i = 0; i < 4; i++) { const a = W.t * 2 + i / 4 * TAU; shot({ k: 'bird', x: W.x, y: W.y - 10, vx: Math.cos(a) * 290, vy: Math.sin(a) * 290, r: 15, d: 48, pierce: 4, push: 60, homing: true, life: 1.8 }); }
  if ((l = lvl('fire')) && ready('fire', .45, dt)) { const r = fireR(); if (l > 4 && (W.pil = (W.pil || 0) + 1) % 2) { const a = W.pil * 1.05; fxR('pillar', W.x + Math.cos(a) * r * .8, W.y + Math.sin(a) * r * .8 / KY, 34, 1.1); } blast(W.x, W.y, r, 4 + l * 3.2, 0, { quiet: true }); }
  if (evo('ice')) { if (ready('ice', 4 * h, dt)) { fxR('freeze', W.x, W.y, Math.max(VW, VH) * .5, 2.2, 1); for (const e of inView()) { if (W.fx.length < 40 && Math.random() < .3) fxR('snow', e.x, e.y + 10, 42, .9); hit(e, 110, 0, 0, { stun: 1.6, slow: 3.5 }); } shake(5); sfx('boom'); } }
  else if ((l = lvl('ice')) && ready('ice', 4.4 * h, dt)) { const r = 104 + l * 13; fxR('ice', W.x, W.y, r, 1.2, 1); if (l > 4) fxR('snow', W.x, W.y + 20, r * .8, 1.1); blast(W.x, W.y, r, 15 + l * 9, 60, { slow: 2.4 }); }
  if (evo('arrow')) { if (ready('arrow', 1.15 * h, dt)) { flare('ring', W.x, W.y - 6, 170, .5); const V = new Map(); for (let i = 0; i < 18; i++) { const a = W.t + i / 18 * TAU; shot({ V, k: 'volt', z: 1.15, ...from(a, 34, 10), vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 11, d: 42, pierce: 4, push: 60, life: .55 }); } } }
  else if ((l = lvl('arrow')) && ready('arrow', 1.35 * h, dt)) { const e = aim(W.x, W.y, 280); if (e) { const V = new Map(), a = Math.atan2(e.y - W.y, e.x - W.x), n = 2 + l; for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * .15; shot({ V, cap: 4, k: 'volt', z: l > 4 ? 1.05 : .9, ...from(q, 30, 10), vx: Math.cos(q) * 420, vy: Math.sin(q) * 420, r: 9, d: 13 + l * 5, pierce: 2, push: 40, life: .62 }); } } }
  if ((l = lvl('hole')) && ready('hole', 6.5 * h, dt)) { const E = evo('hole'), r = E ? 172 : 84 + l * 10, e = crowded(r); if (e) { W.holes.push({ x: e.x, y: e.y, r, t: 0, T: E ? 2.6 : 2.2, tick: .3, d: E ? 16 : 3 + l * 2, E }); sfx('bolt'); } else W.cd.hole = .5; }
  for (const q of W.holes) {
    q.t += dt; const k = Math.min(1, dt * 3.6); for (const e of W.foes) if (!e.gone && !e.boss && inR(e, q.x, q.y, q.r * 1.5)) { e.x += (q.x - e.x) * k; e.y += (q.y - e.y) * k; e.slow = Math.max(e.slow, .2); }
    if ((q.tick -= dt) <= 0) { q.tick = .3; blast(q.x, q.y, q.r * .8, q.d, 0, { quiet: true }); }
    if (q.E && q.t >= q.T) { flare('nova', q.x, q.y, q.r, .65); blast(q.x, q.y, q.r, 120, 240, { stun: .6 }); shake(9); sfx('boom'); }
  } W.holes = W.holes.filter(q => q.t < q.T);
  if ((l = lvl('meteor')) && ready('meteor', (evo('meteor') ? 3.4 : 4.6) * h, dt)) { const r = 74 + l * 9, e = crowded(r); if (e) { const a = rand(0, TAU); for (let i = 0; i < (evo('meteor') ? 3 : 1); i++) { const x = e.x + (i ? Math.cos(a + i * 2.4) * 105 : 0), y = e.y + (i ? Math.sin(a + i * 2.4) * 80 : 0), sp = 2.1 / (1 + i * .35); fx('meteor', x, y, r / 62, { sp }); W.drops.push({ hide: 1, t: 0, T: .88 / sp, x, y, r, d: 40 + l * 21, push: 170, stun: .5 }); } } else W.cd.meteor = .5; }
  if ((l = lvl('poison'))) {
    const p = W.pois[W.pois.length - 1]; if ((W.cd.poison = (W.cd.poison ?? 0) - dt) <= 0 && (!p || Math.hypot(p.x - W.x, p.y - W.y) > 34 || p.t > 1.4)) { W.cd.poison = .28; W.pois.push({ x: W.x, y: W.y, r: evo('poison') ? 72 : 37 + l * 3, t: 0, T: 2.6 + l * .5, E: evo('poison'), s: W.poisN = (W.poisN || 0) + 1 }); if (W.pois.length > 16) W.pois.shift(); }
    for (const q of W.pois) q.t += dt; W.pois = W.pois.filter(q => q.t < q.T);
    if (ready('poisonT', .4, dt)) for (const e of W.foes) if (!e.gone && W.pois.some(q => inR(e, q.x, q.y, q.r))) { hit(e, evo('poison') ? 16 : 3 + l * 2, 0, 0, { quiet: true, slow: .5 }); if (e.gone && evo('poison')) { if (W.fx.length < 34) fxR('acid', e.x, e.y + 4, 48, .6); blast(e.x, e.y, 58, 26, 0, { quiet: true }); } }   // 疊在一起也只算一次
  }
  if ((l = lvl('wheel'))) { W.wheelA += dt * 3.4; for (const [x, y] of wheels(l)) for (const e of W.foes) { if (e.gone || W.t < (e.whl || 0)) continue; const dx = e.x - x, dy = e.y - 12 - y, r = 17 + e.r; if (dx * dx + dy * dy < r * r) { e.whl = W.t + .5; const a = Math.atan2(e.y - W.y, e.x - W.x); hit(e, 11 + l * 5, Math.cos(a) * 130, Math.sin(a) * 130); } } }
  if ((l = lvl('trap')) && ready('trap', 3.8 * h, dt)) { const o = rand(0, TAU), E = evo('trap'), N = E ? 11 : l + 1; if (E && !MFX.has('trap')) W.net = { x: W.x, y: W.y, t: 0, T: 3.4 }; for (let i = 0; i < N; i++) { const a = o + i / N * TAU, r = rand(70, E ? 175 : 135); W.traps.push({ x: W.x + Math.cos(a) * r, y: W.y + Math.sin(a) * r / KY, t: 0, d: E ? 135 : 28 + l * 12, E }); } if (W.traps.length > 26) W.traps.splice(0, W.traps.length - 26); }
  for (const q of W.traps) { q.t += dt; if (q.t > .35 && W.foes.some(e => !e.gone && inR(e, q.x, q.y, 24))) { q.end = 1; const r = q.E ? 82 : 54; if (q.E) { const c = MFX.has('trap') && W.glows.filter(o => o.k === 'chain').length < 4; flare(c ? 'chain' : 'spear', q.x, q.y, r, c ? 1.5 : .7); } else fxR('espike', q.x, q.y, r, .9); blast(q.x, q.y, r, q.d, 0, { stun: q.E ? 1.9 : 1.3 }); } } W.traps = W.traps.filter(q => !q.end && q.t < 8);
  if ((l = lvl('surge')) && ready('surge', (evo('surge') ? 2.8 : 3.2) * h, dt)) { const E = evo('surge'), e = aim(W.x, W.y, 360); if (e) { const a = Math.atan2(e.y - W.y, e.x - W.x); for (let i = 0; i < (E ? 4 : 1); i++) { const q = a + i * TAU / 4; shot({ k: 'wave', x: W.x, y: W.y - 10, vx: Math.cos(q) * 230, vy: Math.sin(q) * 230, r: E ? 52 : 34 + l * 3, d: E ? 95 : 20 + l * 10, pierce: 99, push: 200, life: E ? 1.3 : 1.15 }); } } else W.cd.surge = .3; }
  if ((l = lvl('sickle')) && ready('sickle', (evo('sickle') ? 1.9 : 2.3) * h, dt)) { const E = evo('sickle'), e = aim(W.x, W.y, 340); if (e) { const a = Math.atan2(e.y - W.y, e.x - W.x); for (let i = 0; i < (E ? 2 : 1); i++) { const q = a + (E ? (i - .5) * 1.1 : 0); shot({ k: 'sickle', x: W.x, y: W.y - 10, vx: Math.cos(q) * 330, vy: Math.sin(q) * 330, r: E ? 36 : 20 + l * 1.6, d: E ? 78 : 14 + l * 8, pierce: 99, push: 50, life: 3, back: E ? .7 : .55, E }); } } else W.cd.sickle = .3; }
  if ((l = lvl('orb')) && ready('orb', 4 * h, dt)) { const E = evo('orb'), e = aim(W.x, W.y, 340); if (e) { const a = Math.atan2(e.y - W.y, e.x - W.x), v = E ? 150 : 75; W.balls.push({ x: W.x, y: W.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, T: E ? 3.8 : 3.2, go: E ? .8 : 9, tick: 0, gap: E ? .25 : .35, r: E ? 125 : 48 + l * 6, d: E ? 30 : 7 + l * 4, E }); sfx('bolt'); } else W.cd.orb = .3; }
  for (const q of W.balls) { q.t += dt; if (q.t < q.go) { q.x += q.vx * dt; q.y += q.vy * dt; } if ((q.tick -= dt) <= 0) { q.tick = q.gap; blast(q.x, q.y, q.r, q.d, 0, { quiet: true, slow: .4 }); } } W.balls = W.balls.filter(q => q.t < q.T);
  if ((l = lvl('beam')) && ready('beam', (evo('beam') ? 3.6 : 3.2) * h, dt)) {   // 破軍光束：先找魔王；合體後 1.5 秒掃一整圈
    const E = evo('beam'), e = W.foes.find(f => f.boss && !f.gone && f.act !== 'morph' && Math.hypot(f.x - W.x, f.y - W.y) < BEAM) || aim(W.x, W.y, BEAM);
    if (e) { const q = { a: Math.atan2(e.y - W.y, e.x - W.x), t: 0, T: E ? 1.5 : .5, w: E ? 30 : 18 + l * 2, d: E ? 62 : 30 + l * 16, E }; W.rays.push(q); if (!E) rayHit(q, q.a); sfx('bolt'); shake(3); } else W.cd.beam = .3;
  }
  for (const q of W.rays) { q.t += dt; if (q.E) rayHit(q, rayA(q)); } W.rays = W.rays.filter(q => q.t < q.T);
  if ((l = lvl('star')) && ready('star', (evo('star') ? .36 : .9) * h, dt)) { const E = evo('star'), c = inView(); for (let i = 0; i < (E ? 3 : 1 + (l >> 1)) && c.length; i++) { const e = pull(c); W.drops.push({ hide: 1, star: 1, t: 0, T: .35, E, x: e.x, y: e.y, r: E ? 54 : 36 + l * 3, d: E ? 50 : 14 + l * 6, push: 40 }); } }
  // ── 新招式 8 種 ──
  if (evo('knife') ? ready('knife', 1.05 * h, dt) : (l = lvl('knife')) && ready('knife', 1.15 * h, dt)) W.knifeN = evo('knife') ? 6 : 2 + (l > 2) + (l > 4);   // 飛刀：一支接一支射
  if (W.knifeN > 0 && ready('knifeT', .07, dt)) { const E = evo('knife'), e = aim(W.x, W.y, 340); l = lvl('knife'); if (e) { if (E && W.knifeN === 6) { showFx('slash', W.x, W.y + 10, SLASH, 1.3, {}, 'claw', 2); blast(W.x, W.y, SLASH, 26, 60); } W.knifeN--; knife(W.x, W.y - 10, Math.atan2(e.y - 12 - W.y + 10, e.x - W.x) + rand(-.07, .07), E ? 42 : 13 + l * 6, .15 + l * .05, E ? 2 : 0); } else { W.knifeN = 0; W.cd.knife = .3; } }
  if ((l = lvl('rock')) && ready('rock', (evo('rock') ? 3 : 3.4) * h, dt)) { const E = evo('rock'), e = aim(W.x, W.y, 340); if (e) { const a = Math.atan2(e.y - W.y, e.x - W.x); for (let i = 0; i < (E ? 3 : 1); i++) { const q = a + (E ? (i - 1) * .5 : 0); shot({ k: 'rock', x: W.x, y: W.y - 10, vx: Math.cos(q) * 210, vy: Math.sin(q) * 210, r: E ? 44 : 27 + l * 2.4, d: E ? 100 : 24 + l * 13, pierce: 99, push: 280, life: E ? 2 : 1.7 }); } shake(E ? 4 : 2); } else W.cd.rock = .3; }
  for (const s of W.shots) if (s.k === 'rock' && (s.dt = (s.dt ?? .1) - dt) <= 0) { s.dt = evo('rock') ? .34 : .26; if (evo('rock')) showFx('dust', s.x, s.y + s.r * .7, s.r * 1.25, .9, {}, null, 10); else showFx('land', s.x, s.y + s.r * .8, s.r * 1.6, .9); }
  if ((l = lvl('ox')) && ready('ox', (evo('ox') ? 3.4 : 3.8) * h, dt)) { const E = evo('ox'), e = crowded(90); if (e) { const a = Math.atan2(e.y - W.y, e.x - W.x); for (let i = 0; i < (E ? 4 : 1); i++) { const q = a + i * TAU / 4; W.oxen.push({ x: W.x, y: W.y, a: q, v: 190, t: 0, T: E ? .95 : 1.8, r: E ? 112 : 66 + l * 6, d: E ? 135 : 34 + l * 19, E, tg: i ? null : e }); } } else W.cd.ox = .4; }
  for (const q of W.oxen) {   // 木牛：朝目標衝，撞進敵群或時間到就爆炸
    q.t += dt; if (q.tg && !q.tg.gone) q.a = Math.atan2(q.tg.y - q.y, q.tg.x - q.x); q.x += Math.cos(q.a) * q.v * dt; q.y += Math.sin(q.a) * q.v * dt;
    if (q.t >= q.T || (q.tg ? q.tg.gone ? near(q.x, q.y, 30) : inR(q.tg, q.x, q.y, 14) : q.t > .45 && near(q.x, q.y, 24))) { q.end = 1; if (q.E) showFx('boom', q.x, q.y, q.r, .9, {}, 'bigboom', 12); else showFx('barrel', q.x, q.y + 6, q.r, 1.5, {}, 'bigboom'); blast(q.x, q.y, q.r, q.d, 200, { stun: .3 }); shake(5); sfx('boom'); }
  } W.oxen = W.oxen.filter(q => !q.end);
  if (evo('well')) { W.wellT = (W.wellT || 0) + dt; if (W.hp > 0) W.hp = Math.min(W.max, W.hp + W.max * .008 * dt); if (ready('wellT', .4, dt)) blast(W.x, W.y, WELL, 32, 0, { quiet: true, slow: .5 }); }
  else if ((l = lvl('well')) && ready('well', 5.2 * h, dt)) { W.wells.push({ x: W.x, y: W.y, r: 72 + l * 8, t: 0, T: 4, tick: 0, d: 5 + l * 3.4, h: .004 + l * .0012 }); }
  for (const q of W.wells) { q.t += dt; if (W.hp > 0 && inR({ x: W.x, y: W.y, r: 4 }, q.x, q.y, q.r)) W.hp = Math.min(W.max, W.hp + W.max * q.h * dt); if ((q.tick -= dt) <= 0) { q.tick = .4; blast(q.x, q.y, q.r, q.d, 0, { quiet: true, slow: .5 }); } } W.wells = W.wells.filter(q => q.t < q.T);
  if (evo('link')) { if (ready('link', 3.2 * h, dt)) { const e = aim(W.x, W.y, 380); if (e) { W.drags.push({ x: W.x, y: W.y - 10, a: Math.atan2(e.y - W.y, e.x - W.x), t: 0, T: 2.6, P: [], s: 0 }); sfx('bolt'); shake(4); } else W.cd.link = .3; } }
  else if ((l = lvl('link')) && ready('link', 1.8 * h, dt)) {   // 連鎖閃電：每次彈到最近、還沒電過的
    const seen = new Set(); let e = aim(W.x, W.y, 300), px = W.x; if (!e) W.cd.link = .3; else sfx('bolt'); for (let i = 0; e && i < 3 + l; i++) { seen.add(e); showFx('shock', e.x, e.y - 14, 40, .6, { t: -i * .06, E: e.x < px }, 'spark', 14); const x = px = e.x, y = e.y; hit(e, 24 + l * 13, 0, 0, { stun: .2 }); e = near(x, y, 150, seen); }
  }
  for (const q of W.drags) {   // 雷龍：往還沒電過的敵人鑽，沒有敵人就繞回主角身邊
    q.t += dt; if (!q.tg || q.tg.gone || W.t < (q.tg.drg || 0)) q.tg = aim(q.x, q.y, 420, new Set(W.foes.filter(e => W.t < (e.drg || 0)))); const X = q.tg ? q.tg.x : W.x + Math.cos(q.t * 3) * 90, Y = q.tg ? q.tg.y - 12 : W.y + Math.sin(q.t * 3) * 60; let da = Math.atan2(Y - q.y, X - q.x) - q.a; da = Math.atan2(Math.sin(da), Math.cos(da)); q.a += clamp(da, -9 * dt, 9 * dt);
    q.x += Math.cos(q.a) * 470 * dt; q.y += Math.sin(q.a) * 470 * dt; if ((q.s -= dt) <= 0) { q.s = .02; q.P.unshift([q.x, q.y]); if (q.P.length > 20) q.P.pop(); }
    for (const e of W.foes) if (!e.gone && W.t >= (e.drg || 0) && inR(e, q.x, q.y + 12, 42)) { e.drg = W.t + .55; showFx('strike', e.x, e.y - 2, 40, 1.1, { t: -.12 }, 'spark', 10); hit(e, 88, Math.cos(q.a) * 60, Math.sin(q.a) * 60, { stun: .3 }); }
  } W.drags = W.drags.filter(q => q.t < q.T);
  if ((l = lvl('seal')) && ready('seal', (evo('seal') ? 2.5 : 2.6) * h, dt)) { const E = evo('seal'), c = inView().filter(e => e.act !== 'morph' && !W.tags.some(q => q.e === e)).sort((a, b) => (b.boss ? 1 : 0) - (a.boss ? 1 : 0) || Math.hypot(a.x - W.x, a.y - W.y) - Math.hypot(b.x - W.x, b.y - W.y)); if (c.length) { if (E) showFx('ward', W.x, W.y + 8, 130, 2.3, {}, null, 1); for (const e of c.slice(0, E ? 3 : 1 + (l >> 1))) tag(e, .9, E ? 72 : 50 + l * 4, E ? 62 : 22 + l * 10, E ? 2 : 0); } else W.cd.seal = .3; }
  for (const q of W.tags) {   // 爆裂符：跟著敵人走，敵人先倒下就留在原地爆
    q.t += dt; if (!q.e.gone) { q.x = q.e.x; q.y = q.e.y; } if (q.t < q.T) continue; q.end = 1; if (evo('seal')) showFx('boom', q.x, q.y, q.r, .8, {}, 'boom', 12); else showFx('hex', q.x, q.y + 6, q.r, .55, { u0: .68 }, 'boom'); blast(q.x, q.y, q.r, q.d, 90); sfx('boom');
    if (q.n) for (let i = 0, S = new Set(W.tags.map(o => o.e)); i < 2 && W.tags.length < 26; i++) { const e = near(q.x, q.y, 150, S); if (!e) break; S.add(e); tag(e, .5, q.r, q.d * .7, q.n - 1); }
  } W.tags = W.tags.filter(q => !q.end);
  if ((l = lvl('twin'))) {   // 影分身：站在身邊，普攻在 attack() 裡跟著主角一起打
    const E = evo('twin'), S = E ? [[-96, 2], [96, 2], [0, 70]] : [[-W.face * 76, -8]]; while (W.twins.length < S.length) W.twins.push({ x: W.x, y: W.y, face: W.face });
    W.twins.forEach((C, i) => { const k = Math.min(1, dt * 7); C.x += (W.x + S[i][0] - C.x) * k; C.y += (W.y + S[i][1] - C.y) * k; C.b = (C.b || 0) + dt; C.m = E ? 1.2 : .5 + l * .14; if (W.moving) C.face = W.face; });
    if (ready('twinB', 3.4 * h, dt)) { W.twins.forEach((C, i) => { C.b = -i * .1; if (E) { showFx('zap', C.x, C.y, 62, .7, { t: -i * .1 }, 'spark'); blast(C.x, C.y, 62, 40, 0, { stun: .2 }); } else showFx('blink', C.x, C.y, 40, .9, {}, null); }); if (E) sfx('bolt'); }   // 每隔一下重新現身
  }
  if ((l = lvl('lamp')) && ready('lamp', (evo('lamp') ? 2 : 4.2) * h, dt)) { const E = evo('lamp'); for (let i = 0; i < (E ? 3 : 1); i++) W.lamps.push({ x: W.x + (E ? rand(-.45, .45) * VW : 0), y: W.y + (E ? rand(-.1, .4) * VH : 0), t: 0, T: E ? 4 : 3.2, s: rand(0, 6), tick: .4, d: 12 + l * 6, r: 40 + l * 3, E }); }
  for (const q of W.lamps) { q.t += dt; if (q.E || (q.tick -= dt) > 0) continue; q.tick = .32; const c = W.foes.filter(e => !e.gone && inR(e, q.x, q.y, 190)); if (c.length) { const e = pull(c); rain(e, q.r, q.d); showFx('fpillar', e.x, e.y + 4, q.r, 1.5, {}, 'pillar', 10); } } W.lamps = W.lamps.filter(q => q.t < q.T);
  if (evo('lamp') && ready('rain', .32 * h, dt)) { const c = inView(); for (let i = 0; i < 3 && c.length; i++) rain(pull(c), 52, 42, 1); }
  if (evo('thorn') && ready('thorn', 1.9 * h, dt)) { if (MFX.has('thorn')) W.rose = { x: W.x, y: W.y, t: 0 }; else fxR('thorns', W.x, W.y, 165, 1); blast(W.x, W.y, 165, 130, 120); }
  // 援軍跟在身邊。倒下的時候不動也不攻擊，合體絕招要三位都站著
  if (W.allyT > 0) { W.allyT -= dt; for (const k of TRIO) if (W.cd[k] > 0) W.cd[k] -= dt * 1.6; }
  const oath = TRIO.every(k => lvl(k)) && W.allies.every(alive), am = (oath ? 1.5 : 1) * (W.H.ally || 1), ad = am * ALLY.dmg;
  W.allies.forEach((A, i) => {
    const s = [-1, 1, 0][i], hx = W.x + s * 62 - (s ? 0 : W.face * 20), hy = W.y + (s ? 26 : -44); let tx = hx, ty = hy, out = false;   // hx、hy 是主角身邊的位置
    A.inv = Math.max(0, A.inv - dt); A.flash = Math.max(0, A.flash - dt); if (!alive(A)) { if ((A.down -= dt) <= 0) { A.x = hx; A.y = hy; wakeA(A); } return; }
    if (A.inv <= 0) { const e = W.foes.find(e => !e.gone && !(e.stun > 0) && !(e.charm > 0) && !(e.tuck > 0) && !e.d.range && !e.d.fuse && Math.abs(e.x - A.x) < e.r + 13 && Math.abs(e.y - A.y) < e.r + 8); if (e) hurtA(A, e.d.dmg * (e.boss ? e.act === 'dash' ? 1.25 : .8 : 1.2 + W.t / 300)); if (!alive(A)) return; }
    if (A.k !== 'aid' && !(oath && W.cd.oath < .9)) {   // 重擊型去砍魔王或最近的敵人，震退型衝進最多敵人的地方；補血型留在身邊。要放合體絕招前先集合
      if ((A.look = (A.look || 0) - dt) <= 0 || !A.tg || A.tg.gone) { A.look = .4; A.tg = A.k === 'cut' ? allyFoe(A) : (W.cd.roar ?? 0) < 1 ? allyCrowd() : null; }
      const e = A.tg; if (e && !e.gone && Math.hypot(e.x - W.x, e.y - W.y) < LEASH + 40) { const q = e.x > A.x ? -1 : 1; out = true; tx = e.x + (A.k === 'cut' ? q * (e.r + 26) : 0); ty = e.y + 4; const l = Math.hypot(tx - W.x, ty - W.y); if (l > LEASH) { tx = W.x + (tx - W.x) / l * LEASH; ty = W.y + (ty - W.y) / l * LEASH; } }
    }
    const dx = tx - A.x, dy = ty - A.y, d = Math.hypot(dx, dy), v = Math.min(d, (out ? A.act > 0 ? 0 : 270 : Math.max(60, d * (Math.hypot(hx - A.x, hy - A.y) > 90 ? 3.2 : 5))) * dt);
    A.go = d > 7 && v > 0; if (d > 1) { A.x += dx / d * v; A.y += dy / d * v; } if (Math.hypot(hx - A.x, hy - A.y) > 400) { A.x = hx; A.y = hy; } if (A.go && Math.abs(dx) > 4) A.face = dx > 0 ? 1 : -1; else if (out && A.act <= 0) A.face = A.tg.x > A.x ? 1 : -1;
    A.ph += dt * (A.go ? 11 : 3); A.act = Math.max(0, A.act - dt); if (A.show > 0) A.show -= dt; A.rest = A.go ? 0 : (A.rest || 0) + dt; const l = lvl(A.k);
    const E = EL[who(A.id).el];
    if (A.k === 'aid' && ready('aid', 5.5 * h, dt)) { heal(4 + l * 3 * am); for (const B of W.allies) if (alive(B)) B.hp = Math.min(1, B.hp + ALLY.mend); fx('heal', W.x, W.y, .8, { sp: 1.6, foot: true }); A.act = .35; const e = near(A.x, A.y, 260); if (e) { fxR(l > 2 ? E.big : E.hit, e.x, e.y, 62, l > 2 ? .9 : .6); blast(e.x, e.y, 62, (32 + l * 15) * ad, 80, { stun: .4 }); } }
    if (A.k === 'cut' && (W.cd.cut = (W.cd.cut ?? .5) - dt) <= 0) { const e = A.tg && !A.tg.gone && inR(A.tg, A.x, A.y, 95) ? A.tg : near(A.x, A.y, 95); if (e) { W.cd.cut = 1.9 * h; A.act = .3; A.face = e.x > A.x ? 1 : -1; const r = 58 + l * 7; fx('cleave', e.x - A.face * 26, e.y, A.face * r / 58, { sy: r / 58, sp: 2 }); if (l > 2) fxR(E.big, e.x, e.y + 8, r, .5); blast(e.x, e.y, r, (30 + l * 16) * ad, 150); } }
    if (A.k === 'roar' && (W.cd.roar = (W.cd.roar ?? .5) - dt) <= 0 && near(A.x, A.y, 110) && (W.cd.roar < -1.2 || !A.tg || inR(A.tg, A.x, A.y, 70))) { A.tg = null; A.look = .6; W.cd.roar = 3.2 * h; A.act = .4; const r = 92 + l * 12; fxR('quake', A.x, A.y, r, .9); if (l > 2) fxR(E.big, A.x, A.y, r, .7); blast(A.x, A.y, r, (22 + l * 12) * ad, 260, { stun: .8 }); shake(3); }
  });
  if (oath) {
    if (!W.oath) { W.oath = 1; banner(W.crew[0], ...W.crew.slice(1, 4)); sfx('ult'); W.cd.oath = 1.2; }
    if ((W.cd.oath -= dt) <= 0) { W.cd.oath = 11; for (const A of W.allies) A.show = .9; const [, , , , form, ofx] = W.crew;
      if (form === 'fall') { const seen = new Set(); for (let i = 0; i < 6; i++) { const e = near(W.x, W.y, 300, seen); if (!e) break; seen.add(e); W.drops.push({ hide: 1, t: 0, T: .3 + i * .12, x: e.x, y: e.y, r: 80, d: 62 * ALLY.dmg, push: 90, ofx }); } }
      else if (form === 'ring') { shake(8); for (let i = 0; i < 3; i++) { const r = 105 + i * 55, n = 3 + i * 2; for (let j = 0; j < n; j++) { const a = j / n * TAU + i * .5; fxR(ofx, W.x + Math.cos(a) * r * .72, W.y + Math.sin(a) * r * .72 / KY, 36 + i * 6, .7 + i * .15); } blast(W.x, W.y, r, 30 * ALLY.dmg, 140, { stun: .3 }); } }
      else for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rand(0, .5); shot({ k: 'tornado', x: W.x, y: W.y, vx: Math.cos(a) * 125, vy: Math.sin(a) * 125 / 1.2, r: 34, d: 46 * ALLY.dmg, pierce: 99, push: 60, life: 2.6, ofx: ofx === 'tornado' ? 0 : ofx }); } sfx('ult'); }
  }
}
// 飛雪劍陣：up 劍拋上天、down 化成 n 把落到腰邊、turn 劍尖開始轉向外、go 開始擴散、end 最後淡掉；r0→r1 擴散前後的圈；L 劍多長；d 被劍碰到的傷害、in 圈裡雪的傷害
const SWORD = { T: 6, up: .5, down: .95, turn: 2.1, go: 2.5, end: .45, n: 36, r0: 60, r1: 190, L: 62, spin: 2.4, d: 50, in: 16 };
const swordAt = (q, i) => { const S = SWORD, a = q.a + i / S.n * TAU, late = i * 7 % S.n / S.n * .18, f = clamp((q.t - S.up - late) / (S.down - S.up - .18), 0, 1), o = clamp((q.t - S.turn) / (S.go - S.turn), 0, 1), k = o * o * (3 - 2 * o), out = Math.atan2(Math.sin(a) / KY, Math.cos(a)); let d = out - TAU / 4; d = Math.atan2(Math.sin(d), Math.cos(d));
  const r = TAU / 4 + d * k, R = q.R, fall = (1 - f * f) * 230; return { x: W.x + Math.cos(a) * R + Math.cos(r) * S.L / 2 * k, y: W.y - 30 + Math.sin(a) * R / KY + Math.sin(r) * S.L / 2 * k - fall, r, al: Math.min(1, f * 3, (S.T - q.t) / S.end), front: Math.sin(a) > 0 }; };   // 第 i 把劍現在在哪、朝哪；k 是劍尖從朝下轉到朝外的進度
const BELL = 4;   // 學姊的金鐘罩幾秒
function castUlt() {
  if (!W || mode !== 'play' || W.ult < 1 || W.ultOn || W.over) return; W.ult = 0; sfx('ult'); shake(8); W.inv = Math.max(W.inv, .8); fx('lvup', W.x, W.y, 1.6, { sp: 1.5 });
  const p = 1 + W.lv * .09; mine = true;
  const K = W.ultK = W.H.ultK, on = (n, t, N = 0) => { W.ultOn = n; W.ultT = t; W.ultN = N; W.ultP = p; };
  if (META.art[W.id].skill || wear(W.id)) W.skillT = 0; if (!/orbs|dash|stomp|rain|hammer|lily|swords/.test(K)) ultFx();
  if (K === 'smoke') { on('smoke', 5); W.zones.push({ x: W.x, y: W.y, r: 215, t: 0, T: 5, d: 15 * p, tick: 0 }); }
  if (K === 'lily') { on('lily', 5); W.field = { x: W.x, y: W.y, r: 205, t: 0, T: 5, tick: .2, d: 13 * p }; }
  if (K === 'orbs') on('orbs', 0, 6); if (K === 'paws') on('paws', 0, 7); if (K === 'stomp') on('stomp', .25, 5); if (K === 'rain') on('rain', 0, 18);
  if (K === 'dash') { on('dash', 0, W.H.dash.n); W.seen = new Set(); }
  if (K === 'ram') on('ram', 4); if (K === 'storm') on('storm', 6); if (K === 'shield') on('shield', BELL); W.ultTick = 0;
  if (K === 'swords') { on('swords', SWORD.T); W.sw = { t: 0, a: 0, R: SWORD.r0, tick: 0 }; }
  if (K === 'hammer') { on('hammer', 1); drop({ art: 'hammer', size: 230, x: W.x + W.face * 40, y: W.y, h: 620, T: .6, r: 340, d: 210 * p, push: 380, stun: 2, fx: 'quake', big: 1 }); }
  if (K === 'warm') { on('warm', 1.2, 3); heal(W.max * .2); for (const A of W.allies) if (!alive(A)) wakeA(A); W.allyT = 6; fx('heal', W.x, W.y, 1.4, { sp: 1.2, foot: true }); }
  if (K === 'charm') { on('charm', 5); W.hearts = 5; fx('smite', W.x, W.y, 2, { sp: 1.4 }); blast(W.x, W.y, 270, 30 * p, 0); for (const e of W.foes) if (inR(e, W.x, W.y, 270)) { e.charm = 5; if (e.boss) e.slow = 3; else e.stun = 5; } }
  mine = false;
}
// 無敵倒數：W.god = { t: 還剩幾秒, T: 總共幾秒 }，只算大招的無敵，挨打後的短暫閃爍不算
const godLeft = () => { const K = W.ultOn; return K === 'ram' || K === 'shield' ? W.ultT + .8 : K === 'stomp' ? Math.max(0, W.ultT) + W.ultN * .42 + .08 : K === 'dash' ? Math.max(0, W.ultT) + Math.max(0, W.ultN) * .13 + 1 : W.god ? W.inv : 0; };
function godStep(dt) {
  const t = W.over ? 0 : godLeft(), G = W.god;
  if (t > 0) { if (!G) W.god = { t, T: t }; else { if (t < 1.2 && Math.ceil(t / .4) < Math.ceil(G.t / .4)) sfx('tick'); G.t = t; G.T = Math.max(G.T, t); } }
  else if (G) { W.god = null; if (!W.over) { sfx('off'); say(W.x, W.y - W.H.size - 14, '無敵結束', '#ffb3a0', true); W.godEnd = .35; } }
  if (W.godEnd > 0) W.godEnd -= dt;
}
// 金色光罩＋頭上倒數條；最後 1.2 秒變紅閃爍
function drawGod() {
  const G = W.god, R = W.H.size * .62, cy = W.y - W.H.size * .46;
  if (W.godEnd > 0) { const k = 1 - W.godEnd / .35; g.globalAlpha = 1 - k; g.lineWidth = 4; g.strokeStyle = '#ff6a4a'; g.beginPath(); g.arc(W.x, cy, R * (1 + k * .7), 0, TAU); g.stroke(); g.globalAlpha = 1; }
  if (!G) return; const low = G.t < 1.2, on = !low || (G.t * 10 | 0) % 2, c = low ? '#ff5a3c' : '#ffd23f', w = 74, x = W.x - w / 2, y = W.y - W.H.size - 24;
  if (W.ultOn !== 'shield') { g.globalAlpha = on ? .26 : .08; g.fillStyle = c; g.beginPath(); g.arc(W.x, cy, R, 0, TAU); g.fill();
  g.globalAlpha = on ? 1 : .35; g.lineWidth = 4; g.strokeStyle = c; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke(); g.globalAlpha = 1; }   // 學姊已經有金鐘，不再畫圓圈
  g.fillStyle = '#2f1d14'; g.fillRect(x - 3, y - 3, w + 6, 14); g.fillStyle = c; g.fillRect(x, y, w * clamp(G.t / G.T, 0, 1), 8);
  g.textAlign = 'center'; g.lineJoin = 'round'; g.font = '900 15px "Noto Sans TC",system-ui,sans-serif'; g.lineWidth = 4; g.strokeStyle = '#2f1d14'; const v = `無敵 ${G.t.toFixed(1)}`; g.strokeText(v, W.x, y - 8); g.fillStyle = low ? '#ffb3a0' : '#fff0b0'; g.fillText(v, W.x, y - 8);
}
// 彼岸花：身上有花的敵人倒下，過一下花就炸開；被花炸倒的不會再開（blooming）
function lilyStep(dt) {
  for (const q of W.lily) { const a = q.t; q.t += dt; if (a < .12 && q.t >= .12) { W.blooming = 1; blast(q.x, q.y, q.r, q.d, 90, { quiet: true }); W.blooming = 0; } } W.lily = W.lily.filter(q => q.t < .5);
  const F = W.field; if (!F) return; F.t += dt;
  if (F.t < F.T) { if ((F.tick -= dt) <= 0) { F.tick = .4; blast(F.x, F.y, F.r, F.d, 0, { slow: .8, quiet: true }); } return; }
  if (!F.cut) { F.cut = 1; if (!W.over) { W.skillT = .28; for (const e of W.foes) if (!e.gone && inR(e, F.x, F.y, F.r)) { if (!e.boss && e.hp < e.max * .3) e.hp = 1; hit(e, F.d * (e.boss ? 9 : 5), 0, 0, { stun: .4 }); } shake(12); sfx('boom'); } }
  if (F.t > F.T + .5) W.field = null;
}
function ultStep(dt) {
  if (!W.ultOn) return; W.ultT -= dt;
  const tick = n => (W.ultTick -= dt) <= 0 && (W.ultTick = n);
  if (/smoke|hammer|charm|lily/.test(W.ultOn)) { if (W.ultT <= 0) W.ultOn = null; return; }
  if (W.ultOn === 'ram') { W.inv = .3; W.atkD = .5; if (W.atkT >= .5) W.atkT = 0; if (tick(.1)) { blast(W.x, W.y, 58, 24 * W.ultP, 620, { stun: .5, quiet: true }); W.puffs.push({ x: W.x - W.face * 26, y: W.y - 8, r: 20, t: 0, T: .45 }); } if (W.ultT <= 0) { W.ultOn = null; W.inv = .8; } return; }
  if (W.ultOn === 'swords') {   // 飛雪劍陣：.55 秒把劍拋上去，之後十二把劍邊轉邊往外擴散，最後 .4 秒收回手上。劍掃過的那一圈傷害高，圈裡的雪讓敵人變慢、受一點傷
    const q = W.sw, S = SWORD, t0 = q.t; q.t += dt; const u = clamp((q.t - S.go) / (S.T - S.go), 0, 1), k = clamp((q.t - S.turn) / (S.go - S.turn), 0, 1); q.R = S.r0 + (S.r1 - S.r0) * u; q.a += dt * S.spin;
    if (t0 < S.down && q.t >= S.down) { shake(6); sfx('boom'); blast(W.x, W.y, S.r0 + 30, S.d * W.ultP, 160, { slow: 1.5 }); }   // 落下來的那一下
    if (q.t > S.down) { const r0 = q.R - 16, r1 = q.R + 14 + S.L * k; for (const e of W.foes) if (!e.gone && W.t >= (e.swd || 0)) { const d = Math.hypot(e.x - W.x, (e.y - W.y) * KY); if (d > r0 - e.r && d < r1 + e.r) { e.swd = W.t + .3; const a = Math.atan2(e.y - W.y, e.x - W.x); showFx('flake', e.x, e.y - 12, 26, .7, {}, 'snow', 6); hit(e, S.d * W.ultP, Math.cos(a) * 110, Math.sin(a) * 110, { slow: 1.2 }); } } if ((q.tick -= dt) <= 0) { q.tick = .4; blast(W.x, W.y, q.R, S.in * W.ultP, 0, { quiet: true, slow: 1.2 }); } }
    if (q.t >= S.T) { W.ultOn = null; W.sw = null; } return;
  }
  if (W.ultOn === 'storm') { if (tick(.22)) blast(W.x, W.y, 150, 13 * W.ultP, 130, { quiet: true, stun: .1 }); if (W.ultT <= 0) W.ultOn = null; return; }
  if (W.ultOn === 'shield') { W.inv = .3; W.hp = Math.min(W.max, W.hp + W.max * .05 * dt); if (tick(.35)) blast(W.x, W.y, 145, 17 * W.ultP, 70, { quiet: true, slow: 1.5 }); if (W.ultT <= 0) { W.ultOn = null; W.inv = .8; } return; }
  if (W.ultOn === 'warm') { if (W.ultT <= .9 - .3 * (3 - W.ultN) + .01 && W.ultN > 0) { W.ultN--; const r = 120 + (3 - W.ultN) * 50; fx('smite', W.x, W.y, r / 90, { sp: 1.6 }); blast(W.x, W.y, r, 34 * W.ultP, 330, { stun: .5 }); shake(4); sfx('boom'); } if (W.ultT <= 0) W.ultOn = null; return; }
  if (W.ultOn === 'stomp' && W.ultT <= 0) { if (!W.ultN--) { W.ultOn = null; return; } W.ultT = .42; W.inv = Math.max(W.inv, .5); const r = 175; W.puffs.push({ print: 1, x: W.x, y: W.y, r, t: 0, T: .6 }); fxR('gslam', W.x, W.y, r, .9); blast(W.x, W.y, r, 42 * W.ultP, 200, { stun: 1.1 }); shake(9); sfx('boom'); return; }
  if (W.ultOn === 'rain' && W.ultT <= 0) { if (!W.ultN--) { W.ultOn = null; return; } W.ultT = .11; const L = W.foes.filter(e => !e.gone && Math.abs(e.x - W.x) < VW * .5 && Math.abs(e.y - W.y) < VH * .45), e = W.ultN % 3 === 0 && W.boss && L.includes(W.boss) ? W.boss : L[Math.random() * L.length | 0]; drop({ art: 'pumpkin', size: 74, x: e ? e.x : W.x + rand(-150, 150), y: e ? e.y : W.y + rand(-150, 150), h: 420, T: .45, r: 88, d: 44 * W.ultP, push: 200, stun: .5, fx: 'hero' }); return; }
  if (W.ultOn === 'paws' && W.ultT <= 0) { if (!W.ultN--) { W.ultOn = null; return; } W.ultT = .22; W.atkT = 0; W.atkD = .22; for (let i = 0; i < 7; i++) { const a = (i + W.ultN * .4) / 7 * TAU; shot({ k: 'paw', big: 1, x: W.x, y: W.y - 8, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, r: 18, d: 27 * W.ultP, pierce: 4, push: 110, homing: true, life: 2.4 }); } return; }
  if (W.ultOn === 'orbs' && W.ultT <= 0) {
    if (!W.ultN--) { W.ultOn = null; return; } W.ultT = .2; W.atkT = 0; W.atkD = .2; if (W.ultN % 2) ultFx(); shake(4); sfx('boom');
    const V = new Map(); for (let i = 0; i < 13; i++) { const a = (i + W.ultN * .5) / 13 * TAU; shot({ V, k: 'orb', big: 1, ...from(a, 46, 8), vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 26, d: 34 * W.ultP, pierce: 9, push: 170, life: .72 }); }
  }
  if (W.ultOn === 'dash') {
    W.inv = .3;
    if (W.dash) { const D = W.dash, k = Math.min(1, 1 - W.ultT / .12); W.x = D.x + (D.X - D.x) * k; W.y = D.y + (D.Y - D.y) * k; W.puffs.push({ x: W.x, y: W.y - 20, r: 22, t: 0, T: .3, k: W.H.dash.color }); }
    if (W.ultT <= 0) {
      if (W.dash) { ultFx(); fx('double', W.x, W.y, 1.5, { sp: 2 }); fx('claw', W.x, W.y, 1.7 * W.face, { sy: 1.7, sp: 1.8 }); blast(W.x, W.y, W.H.dash.r, W.H.dash.d * W.ultP, 220, { stun: .4 }); shake(5); }
      const e = W.ultN-- > 0 && (aim(W.x, W.y, 330, W.seen) || aim(W.x, W.y, 330));
      if (!e) { W.ultOn = W.dash = null; W.inv = 1; for (let i = 0; i < W.H.dash.meat; i++) W.items.push({ k: 'meat', x: W.x + (i - 1) * 60, y: W.y + 50 }); return; }
      W.seen.add(e); W.face = e.x > W.x ? 1 : -1; W.dash = { x: W.x, y: W.y, X: e.x, Y: e.y + 2 }; W.ultT = .12; W.atkT = 0; W.atkD = .24;
    }
  }
}

/* ── 敵人 ── */
const BOMB = 62;
function foeStep(e, dt) {
  e.flash -= dt; e.charm -= dt; e.cd -= dt; e.slow -= dt; e.x += e.vx * dt; e.y += e.vy * dt; const f = Math.exp(-7 * dt); e.vx *= f; e.vy *= f;
  if (e.stun > 0) { e.stun -= dt; return; }
  const dx = W.x - e.x, dy = W.y - e.y, d = Math.hypot(dx, dy) || 1, sp = e.spd * (e.slow > 0 ? .45 : 1);
  if (e.boss) return bossStep(e, dt, dx, dy, d, sp);
  if (d > Math.hypot(VW, VH) * .75) { [e.x, e.y] = edge(1.05); return; }
  if (e.d.dash) {   // 山豬：停 .55 秒瞄準（頭上有「！」），再照停下那刻的方向直衝 .55 秒，每 4 秒一次
    if (e.aim > 0) { if ((e.aim -= dt) <= 0) e.run = .55; return; }
    if (e.run > 0) { e.run -= dt; e.x += e.ux * 330 * dt; e.y += e.uy * 330 * dt; e.ph += dt * 26; if (e.cd <= 0 && Math.abs(dx) < e.r + 13 && Math.abs(dy) < e.r + 8) { e.cd = .8; hurt(e.d.dmg * (1.2 + W.t / 300)); } return; }
    if ((e.rest = (e.rest || 0) - dt) <= 0 && d < e.d.dash && d > 60) { e.rest = 4; e.aim = .55; e.ux = dx / d; e.uy = dy / d; e.face = dx > 0 ? 1 : -1; return; }
  }
  if (e.tuck > 0) { e.tuck -= dt; return; }   // 鐵甲龜縮殼
  if (e.d.fuse) {   // 炸彈兵：點火後站著不動，紅圈滿了就爆，自己人也會被炸
    if (e.lit > 0) { if (!W.tele.includes(e.tl)) W.tele.push(e.tl); e.lit -= dt; e.tl.t = Math.min(e.d.fuse - e.lit, e.d.fuse - .001) - dt; if (e.lit <= 0) { const { x, y } = e; fxR('boom', x, y + 6, BOMB, .6); sfx('boom'); shake(3); hurtAll(e.d.dmg * (1.2 + W.t / 300), p => inR({ x: p.x, y: p.y, r: 5 }, x, y, BOMB)); kill(e); for (const f of W.foes) if (!f.boss && inR(f, x, y, BOMB)) hit(f, 40, 0, 0, { quiet: 1 }); } return; }
    if (d < 58) { e.lit = e.d.fuse; e.tl = { k: 'ring', x: e.x, y: e.y, r: BOMB, t: 0, T: e.d.fuse }; return; }
  }
  if (e.d.heal && (e.hc = (e.hc ?? 2) - dt) <= 0) { e.hc = 3.5; let n = 0; for (const f of W.foes) if (!f.boss && !f.gone && f !== e && f.hp < f.max && Math.hypot(f.x - e.x, f.y - e.y) < 120) { f.hp = Math.min(f.max, f.hp + f.max * e.d.heal); if (n++ < 5) say(f.x, f.y - 44, '+', '#7dff9a'); } if (n) W.heals.push({ x: e.x, y: e.y, t: 0 }); }
  e.face = dx > 0 ? 1 : -1; let go = 1;
  if (e.d.weave) { const v = Math.cos(W.t * 5 + e.cd0) * 70 * dt; e.x -= dy / d * v; e.y += dx / d * v; }
  if (e.d.hop) { const c = (W.t + e.cd0) % 1; go = c < .5 ? 0 : 2; e.hy = c < .5 ? 0 : Math.sin((c - .5) * TAU) * 17; }
  if (e.d.range && d < e.d.range) { go = d < e.d.range * .55 ? -.5 : 0; if (e.cd <= 0) { e.cd = 2.6; if (!e.d.heal && W.bad.length < 60) W.bad.push({ k: e.d.web ? 'web' : e.d.spit ? 'spit' : 'arrow', x: e.x, y: e.y - 16, vx: dx / d * 165, vy: (dy + 10) / d * 165, d: e.d.dmg, r: 7, t: 0 }); } }
  e.x += dx / d * sp * go * dt; e.y += dy / d * sp * go * dt; e.ph += dt * sp * .16 * Math.abs(go);
  if (!e.d.range && e.cd <= 0 && Math.abs(dx) < e.r + 13 && Math.abs(dy) < e.r + 8) { e.cd = .8; hurt(e.d.dmg * (1.2 + W.t / 300)); }
}
// 法術型招式。mark＝地上先出紅圈，時間到才打下來
const mark = (x, y, r, T, d, then) => W.tele.push({ k: 'ring', x, y, r, t: 0, T, go(q) { then(q); hurtAll(d, p => inR({ x: p.x, y: p.y, r: 5 }, q.x, q.y, q.r)); } });
const inLine = (p, x, y, a, len, w) => { const c = Math.cos(a), s = Math.sin(a), dx = p.x - x, dy = p.y - y, l = dx * c + dy * s; return l > -20 && l < len && Math.abs(dy * c - dx * s) < w / 2 + 6; };
const strike = (x, y, a, len, w, T, d, then) => W.tele.push({ k: 'line', x, y, a, len, w, t: 0, T, go(q) { then(q); hurtAll(d, p => inLine(p, x, y, a, len, w)); } });
const late = (n, s) => { for (const q of W.tele.slice(-n)) q.late = s; };
const vfx = (n, x, y, k, alt, r) => IMG['fx_' + n] ? fx(n, x, y, k, { foot: 1, must: 1 }) : fxR(alt, x, y, r, .8);
// 魔王看情況出招。招式表裡寫幾次就多想用幾分，再乘 [貼身, 中距離, 遠] 的分數；不連續出同一招
const FIT = { spin: [3.2, .9, .05], slam: [1.4, 2, 1.5], charge: [.4, 1.8, 3], volley: [.7, 2, 2.6], bolts: [1, 1.5, 1.6], burn: [1, 1.5, 1.3], ring: [2.2, 1.2, .5], spiral: [2, 1.2, .5], trap: [1.5, 2, 1.6], breath: [1, 2.4, 2.2], call: [.8, 1, 1.5] };
function pickMove(b, D, d) {
  const n = D.moves.length, ult = b.woke ? D.moves[0] : null; if (ult && b.mv % n === 0) return b.last = ult;   // 覺醒大招照舊固定輪到就放，才有破綻可以抓
  const i = d < 125 ? 0 : d < 250 ? 1 : 2, foes = W.foes.length, L = {}; let sum = 0;
  for (const k of D.moves) { if (k === ult) continue; L[k] = (L[k] || 0) + FIT[k][i]; }
  for (const k in L) {
    if (k === 'call') L[k] *= foes < 25 ? 2.5 : foes > 110 ? .15 : 1;                                    // 小兵快沒了就叫人，滿場都是就不叫
    if (W.still > .5 && (k === 'slam' || k === 'bolts' || k === 'burn' || k === 'breath')) L[k] *= 1.8;   // 站著不動：砸腳下
    if (!W.still && (k === 'volley' || k === 'trap')) L[k] *= 1.4;                                       // 一直跑：扇形彈、包圍陷阱
    if (k === b.last && Object.keys(L).length > 1) L[k] = 0;
    sum += L[k];
  }
  let x = Math.random() * sum; for (const k in L) if (L[k] > 0 && (x -= L[k]) <= 0) return b.last = k;
  return b.last = D.moves.find(k => k !== ult);
}
const SPELLS = {
  spiral: true,
  volley(b, D, rage, a) { const n = rage ? 7 : 5; for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * .19; W.bad.push({ k: D.el === 'blade' ? 'arrow' : D.el, x: b.x, y: b.y - 22, vx: Math.cos(q) * 235, vy: Math.sin(q) * 235, d: D.dmg * .65, r: 8, t: 0 }); } sfx('hit'); },
  bolts(b, D, rage) { const n = D.last ? rage ? 8 : 5 : 3; for (let i = 0; i < n; i++) { const a = rand(0, TAU), l = i ? rand(50, 150) : 0; mark(W.x + Math.cos(a) * l, W.y + Math.sin(a) * l / KY, 50, .8 + i * .15, D.dmg, q => { fxR(EL[D.el].hit, q.x, q.y + 6, q.r * 1.1, .7); if (!FLAT[EL[D.el].hit]) fxR('quake', q.x, q.y, q.r, .8); shake(3); sfx('boom'); }); } },
  burn(b, D, rage) { const n = D.last ? rage ? 6 : 4 : 3; for (let i = 0; i < n; i++) { const a = rand(0, TAU), l = i ? rand(60, 165) : 0; mark(W.x + Math.cos(a) * l, W.y + Math.sin(a) * l / KY, 56, .85 + i * .12, D.dmg * .8, q => { fxR(EL[D.el].hit, q.x, q.y + 6, q.r * 1.1, .7); W.burn.push({ el: D.el, x: q.x, y: q.y, r: 50, t: 0, T: 4, k: .5, d: D.dmg * .4 }); sfx('boom'); }); } },
  trap(b, D, rage) { const n = 8, r = rage ? 92 : 104, a0 = rand(0, TAU), x = W.x, y = W.y, gap = Math.random() * n | 0; for (let i = 0; i < n; i++) { if (i === gap) continue; const a = a0 + i / n * TAU; mark(x + Math.cos(a) * r, y + Math.sin(a) * r / KY, 40, .9, D.dmg * .75, q => fxR(EL[D.el].hit, q.x, q.y + 4, q.r, .6)); } mark(x, y, 62, 1.5, D.dmg, q => { fxR(EL[D.el].big, q.x, q.y + 8, 80, .8); if (!FLAT[EL[D.el].big]) fxR('quake', q.x, q.y, q.r, .8); shake(6); sfx('boom'); }); },
  breath(b, D, rage) { const T = b.tele, c = Math.cos(T.a), s = Math.sin(T.a); hurtAll(D.dmg * 1.4, p => inLine(p, T.x, T.y, T.a, T.len, T.w)); fx('breath', T.x, T.y, 3, { sy: 1.5, rot: T.a, sp: 1.6 }); for (let i = 1; i < 7; i++) { const x = T.x + c * i * 64, y = T.y + s * i * 64; if (i % 2) fx('boom', x, y - 10, 1.1, { sp: 1.3 + i * .1 }); if (i % 2 || rage) W.burn.push({ el: D.el, x, y, r: 44, t: 0, T: rage ? 3.5 : 2.5, k: .5, d: D.dmg * .35 }); } shake(12); sfx('boom'); },
  // 覺醒大招：回傳要站定幾秒
  arms(b, D) { const a = Math.atan2(W.y - b.y, W.x - b.x), T0 = .75, N = D.plus ? 12 : 6; for (let i = 0; i < N; i++) { const q = a + ([0, 3, 1, 4, 2, 5][i % 6] + (i > 5 ? .5 : 0)) * TAU / 6; strike(b.x, b.y - 6, q, 235, 62, T0 + i * .22 + (i > 5 ? .5 : 0), D.dmg, t => { if (!i) fx('v_slash', b.x, b.y - 60, 1, { must: 1 }); if (IMG.fx_v_claw) fx('v_claw', t.x, t.y, .84, { sy: Math.cos(q) < -.01 ? -.84 : .84, rot: q, foot: 1, must: 1 }); else for (let j = 1; j < 4; j++) fxR(j < 3 ? 'gslam' : 'hands', t.x + Math.cos(q) * j * 68, t.y + Math.sin(q) * j * 68 + 8, 44, .55); b.face = Math.cos(q) > 0 ? 1 : -1; shake(7); sfx('boom'); }); } if (D.plus) late(6, 1.7); return T0 + (D.plus ? 3.1 : 1.25); },   // 第 90 關多一輪，轉半格劈在剛剛的空檔
  swords(b, D) {
    const a = Math.atan2(W.y - b.y, W.x - b.x); strike(b.x, b.y - 10, a, 440, 92, .95, D.dmg * 1.2, t => { if (IMG.fx_v_beam) fx('v_beam', t.x, t.y, 1.15, { sy: 1.35, rot: a, foot: 1, must: 1 }); else for (let j = 1; j < 7; j++) fxR(j % 2 ? 'dark' : 'hands', t.x + Math.cos(a) * j * 66, t.y + Math.sin(a) * j * 66 + 10, 50, .6 + j * .05); shake(12); sfx('boom'); });
    const o = rand(0, TAU); for (let i = 0; i < 5; i++) { const q = o + i * 2.4, l = i ? 60 + i * 24 : 0; mark(W.x + Math.cos(q) * l, W.y + Math.sin(q) * l / KY, 52, 1.25 + i * .24, D.dmg, m => { if (IMG.fx_v_sword) fx('v_sword', m.x, m.y + 18, .68, { foot: 1, must: 1 }); else fxR('dark', m.x, m.y + 6, 60, .7); shake(4); sfx('boom'); }); }
    return 1.5;
  },
  // 後六位覺醒魔王（第 40～100 關）。圖沒載到就放舊特效 alt
  blaze(b, D) {   // 朱雀周瑜「朱雀焚原」：腳下先一根火柱，再繞著原地一根接一根，留下一處缺口，燒過的地還會燙
    const o = rand(0, TAU), x = W.x, y = W.y; for (let i = 0; i < 8; i++) { const a = o + (i - 1) / 8 * TAU, l = i ? 112 : 0; mark(x + Math.cos(a) * l, y + Math.sin(a) * l / KY, 50, .9 + i * .17, D.dmg, q => { vfx('v_pillar', q.x, q.y + 6, .72, 'pillar', q.r); W.burn.push({ el: 'fire', x: q.x, y: q.y, r: 42, t: 0, T: 2.6, k: .5, d: D.dmg * .3 }); shake(5); sfx('boom'); }); } return 1.6; },
  stars(b, D) {   // 星神諸葛亮「星落七陣」：北斗七星的位置依序落雷
    const o = rand(0, TAU), c = Math.cos(o), s = Math.sin(o), f = Math.random() < .5 ? 1 : -1; [[-155, -52], [-92, -72], [-42, -34], [8, 0], [30, 66], [112, 78], [128, 4]].forEach(([u, v], i) => { v *= f; mark(W.x + u * c - v * s, W.y + (u * s + v * c) / KY, 56, .9 + i * .24, D.dmg, q => { vfx('v_star', q.x, q.y, .78, 'thunder', q.r); shake(5); sfx('bolt'); }); }); return 1.7; },
  devour(b, D) {   // 冥狼司馬懿「冥狼噬魂」：黑洞把人往中間吸，外圈三道冥火追咬，最後炸開
    const x = W.x, y = W.y, o = rand(0, TAU), T = 2.1; mark(x, y, 118, T, D.dmg * 1.5, () => { if (!IMG.fx_v_hole) fxR('dark', x, y, 118, .8); shake(16); sfx('boom'); }); W.tele[W.tele.length - 1].pull = 38; if (IMG.fx_v_hole) fx('v_hole', x, y, 1.02, { sp: 1.43 / T, foot: 1, must: 1 });
    for (let i = 0; i < 3; i++) { const a = o + i / 3 * TAU; mark(x + Math.cos(a) * 165, y + Math.sin(a) * 165 / KY, 44, .8 + i * .3, D.dmg * .8, q => { vfx('v_venom', q.x, q.y + 6, .62, 'dark', q.r); shake(5); sfx('boom'); }); } return 2; },
  tides(b, D) {   // 海神孫權「怒海狂濤」：先兩側、再中間、又兩側，要跟著換位置
    const a = Math.atan2(W.y - b.y, W.x - b.x), c = Math.cos(a), s = Math.sin(a); for (const [l, T] of [[-92, .95], [92, .95], [0, 1.75], [-92, 2.5], [92, 2.5]]) strike(b.x - s * l, b.y - 4 + c * l, a, 440, 84, T, D.dmg * 1.1, t => { if (IMG.fx_v_tide) fx('v_tide', t.x, t.y, .98, { sy: 1.15 * (c < -.01 ? -1 : 1), rot: a, sp: 1.3, foot: 1, must: 1 }); else for (let j = 1; j < 6; j++) fxR('splash', t.x + c * j * 74, t.y + s * j * 74 + 8, 42, .6); shake(7); sfx('boom'); }); late(5, .95); return 2.6; },
  seven(b, D) {   // 冰龍趙雲「七進七出」：在原地來回穿刺七次，人跟著槍走
    const x = W.x, y = W.y, L = 380; let a = Math.atan2(y - b.y, x - b.x); for (let i = 0; i < 7; i++, a += Math.PI + .52) { const q = a, c = Math.cos(q), s = Math.sin(q); strike(x - c * L / 2, y - s * L / 2, q, L, 48, .85 + i * .24, D.dmg * .9, t => { if (IMG.fx_v_lance) fx('v_lance', t.x, t.y, 1.3, { sy: c < -.01 ? -.8 : .8, rot: q, sp: 1.2, foot: 1, must: 1 }); else for (let j = 1; j < 5; j++) fxR('snow', t.x + c * j * 74, t.y + s * j * 74, 36, .5); if (!b.gone && b.act === 'hold') { b.x = x + c * L * .42; b.y = y + s * L * .42; b.face = c > 0 ? 1 : -1; } shake(5); sfx('hit'); }); } late(7, .85); return 2.5; },
  five(b, D) {   // 萬龍之王「五龍齊鳴」：火、冰、雷、毒、岩五道吐息掃過去，最後腳下七彩爆炸
    const a = Math.atan2(W.y - b.y, W.x - b.x), f = Math.random() < .5 ? 1 : -1; ['pillar', 'ice', 'thunder', 'thorns', 'gslam'].forEach((n, i) => { const q = a + (i - 2) * .44 * f, c = Math.cos(q), s = Math.sin(q); strike(b.x, b.y - 6, q, 400, 66, .95 + i * .24, D.dmg, t => { for (let j = 1; j < 6; j++) { const X = t.x + c * j * 70, Y = t.y + s * j * 70; if (n === 'pillar') vfx('v_pillar', X, Y + 6, .5, n, 40); else fxR(n, X, Y, 46, .9); } shake(7); sfx('boom'); }); });
    mark(W.x, W.y, 104, 2.75, D.dmg * 1.4, q => { vfx('v_rainbow', q.x, q.y, 1.05, 'bigboom', q.r); shake(18); sfx('boom'); }); late(6, 1.05); return 2.4; },
  call(b, D, rage) { const n = D.last ? rage ? 12 : 9 : 6; fxR('portal', b.x, b.y + 6, 110, .9); for (let i = 0; i < n && W.foes.length < 170; i++) { const a = i / n * TAU; addFoe(i % 3 ? 'grunt' : 'spear', b.x + Math.cos(a) * 80, b.y + Math.sin(a) * 60); } },
};
const CALM = 2;      // 覺醒魔王放完大招停下來幾秒：不追、不出招、碰到不會受傷，是玩家反擊的空檔
const introT = b => { const m = META.art[b.boss + '_act']; return m.i ? m.i.length / 1.9 : 1.5; };   // 登場小劇場演幾秒
const SWING = .48;   // 打出去之後，攻擊圖第 4～6 格播多久
function bossStep(b, dt, dx, dy, d, sp) {
  const D = b.d, rage = D.last && b.hp < b.max * .5; b.at -= dt; b.ph += dt * 7;
  const tele = o => { const T = Object.assign({ t: 0, T: o.T }, o); W.tele.push(T); b.tele = T; b.at = o.T; fxR('excl', b.x, b.y - D.h, 26, o.T + .1); };
  if (b.pop > 0) b.pop -= dt; if (b.swing > 0) b.swing -= dt; if (b.show > 0) b.show -= dt;
  if (b.act === 'morph') { b.calm = b.intro = 0; const [n] = morphN(b); if (n !== b.mi) { b.mi = n; b.flash = .16; shake(4 + n * 2); sfx(n > 1 ? 'boom' : 'tick'); fxR(morphFx(b), b.x, b.y + 20, 64 + n * 8, .6, true); } if (b.at <= 0) awaken(b); return; }
  if (b.calm > 0 && b.act === 'walk') { b.calm -= dt; b.at += dt; b.still = true; if (Math.abs(dx) > 20) b.face = dx > 0 ? 1 : -1; return; }
  if (b.intro > 0) {   // 登場：加快走進畫面，站定把待機小劇場從頭演一次再開打
    b.intro -= dt; b.at = Math.max(b.at, .5); sp = Math.max(sp * 1.8, 260); if (Math.abs(dx) < VW / 2 - 62 && Math.abs(dy) < 230) { b.intro = 0; b.calm = b.it = introT(b); }
  }
  if (b.act === 'walk') {
    b.face = dx > 0 ? 1 : -1; b.still = d <= 40; if (d > 40 && !(b.show > 0)) { b.x += dx / d * sp * dt * (d > 420 ? 2.6 : 1); b.y += dy / d * sp * dt * (d > 420 ? 2.6 : 1); }
    if (b.at <= 0 && d < 420) {
      b.act = pickMove(b, D, d); b.mv++; b.show = 0; b.big = b.woke && b.act === D.moves[0]; b.cast = b.act !== 'charge' && b.act !== 'slam' && b.act !== 'spin'; const T = rage ? .62 : .85, a = Math.atan2(dy, dx);
      if (b.act === 'breath') tele({ k: 'line', x: b.x, y: b.y - 6, a, len: 420, w: 84, T: T * 1.15 }); else if (SPELLS[b.act]) tele({ k: 'ring', x: b.x, y: b.y, r: 46, T: T * .7 }); if (b.act === 'charge') tele({ k: 'line', x: b.x, y: b.y, a, len: 330, w: D.r * 1.7, T }); if (b.act === 'slam') tele({ k: 'ring', x: W.x, y: W.y, r: 105, T: T + .1 }); if (b.act === 'spin') tele({ k: 'ring', x: b.x, y: b.y, r: 145, T }); if (b.act === 'ring') tele({ k: 'ring', x: b.x, y: b.y, r: 60, T: T * .8 });
    }
  } else if (b.act === 'dash') {
    b.x += b.dx * 640 * dt; b.y += b.dy * 640 * dt; W.puffs.push({ x: b.x, y: b.y - 6, r: 18, t: 0, T: .4 });
    if (!b.hitOnce && Math.abs(dx) < b.r + 16 && Math.abs(dy) < b.r + 6) { b.hitOnce = true; hurt(D.dmg * 1.25); }
    if (b.at <= 0) { if (b.again > 0 && b.again--) { const a = Math.atan2(dy, dx); b.act = 'charge'; tele({ k: 'line', x: b.x, y: b.y, a, len: 330, w: D.r * 1.7, T: .42 }); } else rest(); }
  } else if (b.act === 'spin2') {   // 旋轉彈幕：站定連續放火球
    if ((b.em -= dt) <= 0) { b.em = .11; b.sa += .3; for (let i = 0; i < (rage ? 3 : 2); i++) { const a = b.sa + i / (rage ? 3 : 2) * TAU; W.bad.push({ k: D.el, x: b.x, y: b.y - 20, vx: Math.cos(a) * 135, vy: Math.sin(a) * 135, d: D.dmg * .55, r: 9, t: 0 }); } }
    if (b.at <= 0) rest();
  } else if (b.at <= 0) {
    const T = b.tele;
    if (b.act === 'spiral') { b.act = 'spin2'; b.at = rage ? 2 : 1.5; b.em = 0; b.sa = Math.atan2(dy, dx) + .5; return; }
    if (b.act === 'hold') { rest(); return; }
    if (SPELLS[b.act]) { const t = SPELLS[b.act](b, D, rage, Math.atan2(dy, dx)); shake(4); if (t > 0) { b.act = 'hold'; b.at = t; } else rest(); return; }
    if (b.act === 'charge') { b.act = 'dash'; b.at = .5; b.dx = Math.cos(T.a); b.dy = Math.sin(T.a); b.face = b.dx > 0 ? 1 : -1; b.hitOnce = false; b.again ??= (D.combo || 0) + (rage ? 2 : 0); }
    else {
      if (b.act === 'slam') { b.x = T.x; b.y = T.y - 4; if (!FLAT[EL[D.el].big]) fxR('quake', T.x, T.y, 110, 1); fxR(EL[D.el].big, T.x, T.y + 8, 100, .8); }
      if (b.act === 'spin') { fxR(EL[D.el].big, b.x, b.y + 8, 120, .8); fx('spin', b.x, b.y - 6, 1.9, { sy: 3, sp: 1.7 }); }
      if (b.act === 'ring') { fxR(EL[D.el].big, b.x, b.y + 6, 70, .7); const n = rage ? 18 : 12; for (let i = 0; i < n; i++) { const a = (i + (b.mv % 2) * .5) / n * TAU; W.bad.push({ k: D.el, x: b.x, y: b.y - 20, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, d: D.dmg * .7, r: 10, t: 0 }); } }
      else hurtAll(D.dmg * 1.3, p => inR({ x: p.x, y: p.y, r: 6 }, T.x, T.y, T.r));
      shake(9); sfx('boom'); rest();
    }
  }
  function rest() { if (b.act === 'morph') return; b.swing = SWING; b.act = 'walk'; b.at = D.gap * (rage ? .6 : 1); b.again = null; if (b.big) { b.big = false; b.calm = CALM; say(b.x, b.y - D.h - 6, '破綻！', '#ffd34d', true); } }
  if (b.act === 'walk' && b.cd <= 0 && Math.abs(dx) < b.r + 14 && Math.abs(dy) < b.r) { b.cd = .9; b.swing = SWING; b.cast = false; hurt(D.dmg * .8); }
}

const SHOT = 1.25;   // 敵人子彈打到主角的傷害倍數：援軍會擋子彈之後變簡單，用這個補回來（通關率 65% → 60%，原本 58%）
/* ── 每一步 ── */
function step(dt, mx, my) {
  if (W.stop > 0) { W.stop -= dt; return; }
  if (W.over) { W.overT -= dt; ageing(dt); if (W.overT <= 0) finish(); return; }
  W.t += dt; W.inv -= dt; W.flash -= dt; const m = Math.hypot(mx, my); W.moving = m > .1;
  if (W.moving && W.ultOn !== 'dash') { const s = W.H.spd * (1 + perm('spd')) * (1 + lvl('boots') * .09) * (W.chili > 0 ? 1.25 : 1) * (W.ultOn === 'ram' ? 1.9 : W.web > 0 ? .6 : 1) * Math.min(1, m) / m; W.x += mx * s * dt; W.y += my * s * dt; W.walk += dt * 10; if (W.atkT >= W.atkD && Math.abs(mx) > .12) W.face = mx > 0 ? 1 : -1; }
  W.atkT += dt; if (W.skillT != null && (W.skillT += dt) > .8) W.skillT = null;
  mine = true; if (W.later && (W.later.t -= dt) <= 0) { const f = W.later.f; W.later = null; f(); }
  attack(dt); skills(dt); ultStep(dt); godStep(dt); mine = false;
  // 出兵
  const t = W.t; if (W.endless) endlessStep(dt); else while (W.bossI < 4 && t >= W.slots[W.bossI].at) addBoss(W.bossI++); bondStep(dt);
  const RG = W.T.rings || RINGS; if (W.ring < RG.length && t >= RG[W.ring][0]) { const [, n, k] = RG[W.ring++]; const r = Math.hypot(VW, VH) * .5; for (let i = 0; i < n; i++) addFoe(k, W.x + Math.cos(i / n * TAU) * r, W.y + Math.sin(i / n * TAU) * r); banner('敵軍包圍'); }
  const fin = W.bossI > 3, lim = crowd(t) * (fin ? .55 : 1); W.spawn += spawnRate(t) * dt * (fin ? .55 : W.foes.length < lim * .4 ? 1.8 : 1);
  while (W.spawn >= 1) { W.spawn--; if (W.foes.length >= lim) continue; let mix = MIX[0][1]; for (const q of MIX) if (t >= q[0]) mix = q[1]; const wt = k => mix[k] * (W.ST.mix[k] || 1); let s = Object.keys(mix).reduce((a, k) => a + wt(k), 0) * Math.random(), k; for (k in mix) if ((s -= wt(k)) <= 0) break; if (W.ST.mob?.length && t > 40 && Math.random() < (W.endless ? .35 : W.si < 10 ? .3 : .4)) k = W.ST.mob[Math.random() * W.ST.mob.length | 0]; const [ex, ey] = edge(); for (let i = 0; i < (ENEMIES[k].pack || 1); i++) addFoe(k, ex + i * 18, ey + i * 9); }
  const F = W.foes; for (const e of F) if (!e.gone) foeStep(e, dt);
  for (let i = 0; i < F.length; i++) { const a = F[i]; if (a.gone) continue; for (let j = i + 1; j < F.length; j++) { const b = F[j], dx = b.x - a.x, dy = (b.y - a.y) * 1.3, r = (a.r + b.r) * .92; if (dx > r || dx < -r || dy > r || dy < -r || b.gone) continue; const q = dx * dx + dy * dy; if (q < r * r && q > .01) { const l = Math.sqrt(q), p = (r - l) / l * .25; if (!a.boss) { a.x -= dx * p; a.y -= dy * p; } if (!b.boss) { b.x += dx * p; b.y += dy * p; } } } }
  // 飛行物
  mine = true; lilyStep(dt); mine = false; W.still = W.moving ? 0 : (W.still || 0) + dt; W.web -= dt; for (const q of W.heals) q.t += dt; W.heals = W.heals.filter(q => q.t < .7); bornStep(dt); mine = true; for (const q of W.glows) q.t += dt; W.glows = W.glows.filter(q => q.t < q.T); if (W.net && (W.net.t += dt) > W.net.T) W.net = null; if (W.rose && (W.rose.t += dt) > 2) W.rose = null; for (const q of W.drops) { q.t += dt; if (q.t < q.T) continue; q.end = 1; if (q.ofx) { fxR(q.ofx, q.x, q.y + 6, q.r * .7, .7); shake(3); } else if (q.star) flare('star', q.x, q.y, q.r, .45, q.E); else if (q.fire) { if (q.E) showFx('burn', q.x, q.y, q.r, 1.2, {}, 'boom', 10); } else if (q.hide) { fxR('quake', q.x, q.y, q.r, .9); shake(5); } else if (q.fx === 'hero') heroFx(q.x, q.y + 4, q.r, .8); else if (q.big) { fxR('quake', q.x, q.y, q.r, 1.1); ultFx(q.x, q.y + 20); } else { fxR('quake', q.x, q.y, q.r, 1.1); fx('boom', q.x, q.y - 20, 2.6); } byAtk(q.atk ? 'comic' : 'volt', () => blast(q.x, q.y, q.r, q.d, q.push, { stun: q.stun })); if (q.big) { shake(18); W.stop = .1; } if (!q.star && !q.fire) sfx('boom'); } W.drops = W.drops.filter(q => !q.end);
  const FB = [...F.filter(e => e.boss), ...F.filter(e => !e.boss)];   // 子彈同時碰到魔王和小兵時，先算魔王
  mine = true; for (const s of W.shots) { s.t += dt; if (s.grow) s.r += s.grow * dt; if (s.back && s.t > s.back) { if (!s.rt) { s.rt = 1; s.seen.clear(); } const X = W.x - s.x, Y = W.y - 10 - s.y, D = Math.hypot(X, Y) || 1; s.vx = X / D * 380; s.vy = Y / D * 380; if (D < 24) s.life = 0; } if (s.homing) { if (!s.tg || s.tg.gone || s.seen.has(s.tg)) s.tg = aim(s.x, s.y, 320, s.seen); if (s.tg) { const v = Math.hypot(s.vx, s.vy), dx = s.tg.x - s.x, dy = s.tg.y - 12 - s.y, l = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 7); s.vx += (dx / l * v - s.vx) * k; s.vy += (dy / l * v - s.vy) * k; const n = v / (Math.hypot(s.vx, s.vy) || 1); s.vx *= n; s.vy *= n; } } s.x += s.vx * dt; s.y += s.vy * dt; if (s.k === 'tornado' && s.t % .4 < dt) { s.seen.clear(); if (s.ofx && W.fx.length < 45) fxR(s.ofx, s.x, s.y + 14, 36, .55); } for (const e of FB) { if (e.gone || s.pierce <= 0 || s.seen.has(e)) continue; const dx = e.x - s.x, dy = e.y - 12 - s.y, r = s.r + e.r; if (dx * dx + dy * dy < r * r) { s.seen.add(e); if (s.V) { const c = s.V.get(e) || 0; if (c >= (s.cap || VOLLEY)) continue; s.V.set(e, c + 1); } s.pierce--; if (s.hfx && !s.burst) heroFx(s.x, s.y + 12, 26, .35); if (s.burst) { fxR('splash', s.x, s.y + 14, s.burst, .5); byAtk(s.hfx ? 'comic' : 'volt', () => blast(s.x, s.y + 12, s.burst, s.d, s.push, { slow: s.slow })); break; } const v = Math.hypot(s.vx, s.vy); byAtk(s.hfx ? 'comic' : 'volt', () => hit(e, s.d, s.vx / v * s.push, s.vy / v * s.push, s.o)); } } }
  W.shots = W.shots.filter(s => s.t < s.life && s.pierce > 0); mine = false;
  for (const s of W.bad) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (Math.abs(s.x - W.x) < s.r + 9 && Math.abs(s.y - (W.y - 18)) < s.r + 13) { if (s.k === 'web' && !W.over) W.web = 1.3; if (W.inv <= 0) hurt(s.d * SHOT); s.t = 99; } else for (const A of W.allies) if (alive(A) && Math.abs(s.x - A.x) < s.r + 9 && Math.abs(s.y - (A.y - 18)) < s.r + 13) { hurtA(A, s.d); s.t = 99; break; } } W.bad = W.bad.filter(s => s.t < 5);   // 打中誰就停在誰身上，不穿過援軍
  for (const z of W.burn) { z.t += dt; z.k -= dt; if (z.k <= 0 && inR({ x: W.x, y: W.y, r: 4 }, z.x, z.y, z.r)) { z.k = .6; if (W.inv <= 0) hurt(z.d); } for (const A of W.allies) if (inR({ x: A.x, y: A.y, r: 4 }, z.x, z.y, z.r)) hurtA(A, z.d); } W.burn = W.burn.filter(z => z.t < z.T);
  for (const z of W.zones) { z.t += dt; if ((z.tick -= dt) <= 0) { z.tick = .3; blast(z.x, z.y, z.r, z.d, 0, { stun: .4, slow: .8, quiet: true }); } } W.zones = W.zones.filter(z => z.t < z.T);
  // 撿東西
  if (W.chili > 0 && (W.chili -= dt) <= 0) sfx('off'); for (const i of W.items) if (i.T && (i.t += dt) > i.T) i.got = 1;
  const pr = 58 * (1 + lvl('boots') * .3) * (1 + perm('mag'));
  for (const g of W.gems) { const dx = W.x - g.x, dy = W.y - 14 - g.y, d = Math.hypot(dx, dy); if (d < pr) g.f ||= 1; if (g.f) { g.f += dt * 900; const v = Math.min(d, (180 + g.f) * dt); g.x += dx / (d || 1) * v; g.y += dy / (d || 1) * v; if (d < 16) { g.v2 = 1; gain(g.v); } } } W.gems = W.gems.filter(g => !g.v2);
  for (const i of W.items) if (!i.got && Math.abs(i.x - W.x) < 34 && Math.abs(i.y - W.y) < 28) { i.got = 1; if (i.k === 'meat') heal(W.max * .28); if (i.k === 'candy') heal(W.max * .06); if (i.k === 'magnet') { W.gems.forEach(g => g.f ||= 1); fxR('collect', W.x, W.y - 10, 90, .7); sfx('lv'); } if (i.k === 'chest') openChest(); if (i.T) useToy(i.k); } W.items = W.items.filter(i => !i.got);
  W.foes = F.filter(e => !e.gone); ageing(dt);
  if (pend > 0 && mode === 'play' && !W.over && !/dash|ram/.test(W.ultOn)) levelUp();
}
function ageing(dt) {
  W.hearts -= dt;
  for (const a of ['nums', 'dead', 'puffs']) for (const n of W[a]) n.t += dt; W.nums = W.nums.filter(n => n.t < (n.cs ? CRITS[n.cs].life : .7)); W.dead = W.dead.filter(n => n.t < (n.T || .45)); W.puffs = W.puffs.filter(n => n.t < n.T).slice(-60);
  for (const T of W.tele) { T.t += dt; if (T.pull && !W.over) { const dx = T.x - W.x, dy = T.y - W.y, l = Math.hypot(dx, dy); if (l > 4 && l < T.r * 1.5) { W.x += dx / l * T.pull * dt; W.y += dy / l * T.pull * dt; } } if (T.go && T.t >= T.T && !W.over) T.go(T); } W.tele = W.tele.filter(T => T.t < T.T);
  for (const f of W.fx) { if (f.bite) { f.t += dt; f.end = f.t > .3; continue; } f.t += dt * 1000 * f.sp; const q = META.fx[f.n].f; while (f.i < q.length && f.t > q[f.i][6]) f.t -= q[f.i++][6]; f.end = f.i >= q.length; } W.fx = W.fx.filter(f => !f.end);
  W.shake = Math.max(0, W.shake - dt * 28);
}
function gain(v) { W.xp += v; sfx('gem'); while (W.xp >= xpNeed(W.lv)) { W.xp -= xpNeed(W.lv); W.lv++; pend++; W.max += 3; W.hp += 3; } }

/* ── 升級、寶箱、結算 ── */
function apply(k) {
  if (k[0] === '+') { const q = k.slice(1); W.evo[q] = 1; W.cd[q] = 0; banner(`合體！${EVO[q].name}`); sfx('ult'); shake(8); fxR('sunburst', W.x, W.y + 30, 120, .9); return; }
  if (MORE[k]) { W.more[k] = more(k) + 1; if (k === 'feast') heal(W.max * .5); if (k === 'bone') { const n = W.max * .15; W.max += n; W.hp += n; } return; } W.up[k] = lvl(k) + 1; if (k === 'body') { const n = W.H.hp * .22; W.max += n; W.hp += n; }
  if (UPS[k].ally) { if (lvl(k) === 1) W.allies.push({ k, id: allyId(k), x: W.x, y: W.y, face: 1, ph: 0, act: 0, go: false, hp: 1, inv: 1, flash: 0, down: 0 }); else wakeA(W.allies.find(A => A.k === k)); }
}
function choices(n, own) {   // own＝寶箱：只給已經有的招式，招式都滿了才給學過的體質和援軍，不會塞新招式
  const got = TRIO.filter(k => lvl(k)).length, mv = moves();
  const pool = Object.keys(UPS).filter(k => lvl(k) < UPS[k].max && (isMove(k) ? W.pool.includes(k) && (lvl(k) || mv < moveMax()) : unlocked(k))).filter((k, i, L) => !own || !mv || (L.some(q => isMove(q) && lvl(q)) ? isMove(k) && lvl(k) : L.some(q => !isMove(q) && lvl(q)) ? !isMove(k) && lvl(k) : !isMove(k))).map(k => { const u = UPS[k]; let w = u.kind === '招式' ? (lvl(k) ? 1.5 : mv < 2 ? 1.1 : .45) : u.ally ? (lvl(k) ? 1 : got ? 1.9 : 1.1) : !lvl(k) && Object.keys(EVO).some(q => EVO[q].need === k && lvl(q) && !evo(q)) ? 1.8 : .85; return [k, w]; }), out = Object.keys(EVO).filter(evoReady).sort(() => Math.random() - .5).slice(0, n).map(k => '+' + k);   // 能合體的一定先出現
 
  while (out.length < n && pool.length) { let s = pool.reduce((a, b) => a + b[1], 0) * Math.random(), i = 0; while (i < pool.length - 1 && (s -= pool[i][1]) > 0) i++; out.push(pool.splice(i, 1)[0][0]); }
  if (W.endless && out.length < n) { const L = shuffle(Object.keys(MORE).filter(k => k !== 'might' && more(k) < (MORE[k].cap || 1e9))); if (n > 1 || Math.random() < .4) L.unshift('might'); out.push(...L.slice(0, n - out.length)); }   // 都練滿了：補精進卡，選卡時一定有武威
  while (out.length < Math.min(n, 1)) out.push('feast'); return out;
}
// 圖示：icons.webp 一列 6 格、共 IROWS 列，順序就是下面這串，只能往後加；援軍用自己的立繪
const ICONS = 'spin bolt fire ice arrow hole meteor poison wheel trap +spin +bolt +fire +ice +arrow +hole +meteor +poison +wheel +trap pow haste body boots surge sickle thorn +surge +sickle +thorn keen orb +orb spring beam +beam star +star knife +knife rock +rock ox +ox well +well link +link seal +seal twin +twin lamp +lamp'.split(' '), IROWS = 9;
const pic = k => { const s = document.createElement('span'), i = ICONS.indexOf(k); if (MORE[k]) { s.className = 'seal jade'; s.textContent = MORE[k].seal; } else if (i < 0) { s.className = 'pic'; s.style.backgroundImage = `url(assets/${UPS[k]?.ally ? allyId(k) : k}.webp)`; } else { s.className = k[0] === '+' ? 'mv gold' : 'mv'; s.style.backgroundPosition = `${i % 6 * 20}% ${(i / 6 | 0) / (IROWS - 1) * 100}%`; } return s; };
const icon = k => pic(!MORE[k] && k[0] !== '+' && evo(k) ? '+' + k : k);
function card(k, tag = 'button') {
  const E = k[0] === '+' && EVO[k.slice(1)], u = E ? { name: E.name, kind: '合體', max: 0, txt: () => E.txt } : UPS[k] || { name: MORE[k].name, kind: k === 'feast' ? '補給' : more(k) ? `精進・已有 ${more(k)} 次` : '精進', max: 0, txt: () => MORE[k].txt }, l = lvl(k), b = document.createElement(tag); b.className = E ? 'card evo' : 'card'; const T = document.createElement('span'); T.className = 'txt';
  const h = document.createElement('b'); h.textContent = u.ally ? nameOf(k) : u.name; const s = document.createElement('small'); s.textContent = u.kind + (u.max ? l ? `・第 ${l + 1} 級` : '・新' : ''); const p = document.createElement('span'); p.textContent = u.txt(l);
  h.append(s); T.append(h, p); if (u.ally) { const q = document.createElement('i'); q.textContent = W.crew[0] + ' ' + TRIO.filter(x => lvl(x) || x === k).length + '／3'; T.append(q); } if (u.kind === '招式' && !l) { const q = document.createElement('i'), n = moves() + 1; q.textContent = n === moveMax() ? `招式 ${n}／${moveMax()}，拿了就滿` : `招式 ${n}／${moveMax()}`; T.append(q); }
  const tip = E ? `${UPS[k.slice(1)].name}＋${UPS[E.need].name}` : EVO[k] ? `練滿＋${UPS[EVO[k].need].name}＝${EVO[k].name}` : u.kind === '體質' ? Object.keys(EVO).filter(q => EVO[q].need === k && lvl(q) && !evo(q)).map(q => UPS[q].name).join('、') : '';
  if (tip) T.append(Object.assign(document.createElement('i'), { className: 'mix', textContent: u.kind === '體質' ? `能和${tip}合體` : tip })); b.append(icon(k), T); return b;
}
let openAt = 0;
function levelUp() { pend--; mode = 'pick'; stick.on = false; sfx('lv'); fx('lvup', W.x, W.y, 1.6, { sp: 1.4 }); $('pickT').textContent = `升到 ${W.lv} 級，選一個強化`; openAt = performance.now(); deal(); show('pick'); }
function deal() { $('reB').disabled = !W.re; $('reB').textContent = `換一批（剩 ${W.re} 次）`; openAt = performance.now(); const L = $('cards'); L.replaceChildren(...choices(3).map(k => { const c = card(k); c.dataset.k = k; c.onclick = () => { if (mode !== 'pick' || performance.now() - openAt < 260) return; pick(k); }; return c; })); }
$('reB').onclick = () => { if (mode !== 'pick' || !W.re || performance.now() - openAt < 260) return; W.re--; sfx('chest'); deal(); };
function pick(k) { apply(k); hud(true); if (pend > 0) return levelUp(); resume(); }
function openChest() { fxR('chest', W.x, W.y + 6, 90, 1.4); mode = 'chest'; stick.on = false; sfx('chest'); const L = $('loot'); L.replaceChildren(); for (let i = 0; i < 3; i++) { const k = choices(1, true)[0]; L.append(card(k, 'div')); apply(k); } hud(true); openAt = performance.now(); show('chest'); }
// 本場招式：這場會出現的招式、差什麼才能合體。暫停和選卡時都能打開看
function openBook() {
  const mx = moveMax(), n = moves(), full = n >= mx, L = W.pool.filter(k => EVO[k]), rank = k => evo(k) ? 1 : evoReady(k) ? 0 : lvl(k) ? 2 : 3, one = (k, t, c) => el('span', c, '', pic(k), el('span', '', (k[0] === '+' ? EVO[k.slice(1)] : UPS[k]).name), el('em', '', t));
  const row = k => { const E = EVO[k], l = lvl(k), m = lvl(E.need), max = l >= UPS[k].max, d = evo(k), go = evoReady(k), b = el('div', 'bk' + (d ? ' evd' : go ? ' rdy' : ''), '', one(k, l ? `${l}／${UPS[k].max} 級` : '還沒學', l ? max ? 'has' : '' : 'no'), el('i', '', '＋'), one(E.need, m ? '學了' : unlocked(E.need) ? '還沒學' : `過第 ${UPS[E.need].at} 關解鎖`, m ? 'has' : 'no'), el('i', '', '＝'), one('+' + k, d ? '已合體' : go ? '下次就會出現' : '', d ? 'has' : go ? '' : 'no')); b.append(el('p', '', d || go || l ? E.txt : UPS[k].txt(0))); return b; };
  const sort = L.sort((a, b) => rank(a) - rank(b)), mine = sort.filter(lvl), rest = sort.filter(k => !lvl(k)), P = Object.keys(UPS).filter(k => UPS[k].kind === '體質' && unlocked(k));
  $('bookL').replaceChildren(el('h3', '', '你帶的招式', el('small', '', `　${n}／${mx}，練滿 5 級＋學過體質就能合體`)), ...(mine.length ? mine.map(row) : [el('div', 'bkP', '', el('span'), el('span', '', '還沒有招式'))]), ...(rest.length ? [el('h3', '', full ? W.endless ? '之後還會出現' : '這場不會再出現' : '這場還會出現', el('small', '', full ? W.endless ? `　打倒 ${(mx - MOVE_MAX + 2) * 5} 位魔王後可以再帶一種` : '　招式已經帶滿' : `　還能再選 ${mx - n} 種`)), ...rest.map(row)] : []),
    el('h3', '', '體質能合什麼', el('small', '', '　只列這場的招式')), ...P.map(k => { const Q = L.filter(q => EVO[q].need === k && (lvl(q) || !full)), t = el('span', '', Q.length ? '合體：' + Q.map(q => UPS[q].name + (evo(q) ? '（已合）' : lvl(q) ? '（有帶）' : '')).join('、') : (w => w ? `這場沒有能合的招式，過第 ${UPS[w].at} 關解鎖「${UPS[w].name}」後才有` : '這場沒有能合的招式')(Object.keys(EVO).find(q => EVO[q].need === k && !unlocked(q)))); t.prepend(el('b', '', UPS[k].name + '　'), `${lvl(k)}／${UPS[k].max} 級　`, UPS[k].txt(0), document.createElement('br')); return el('div', 'bkP' + (Q.length ? '' : ' no'), '', pic(k), t); }));
  $('book').hidden = false; $('bookL').scrollTop = 0;
}
for (const b of document.querySelectorAll('.toBook')) b.onclick = openBook; $('bookX').onclick = () => { $('book').hidden = true; };
function resume() { mode = 'play'; W.inv = Math.max(W.inv, .7); show(null); last = 0; }
const mmss = t => (t / 60 | 0) + ':' + String(t % 60 | 0).padStart(2, '0');
function payout() { if (!W || W.paid) return 0; W.paid = true; const c = Math.round(runCoin(W) * W.ST.coin * (1 + perm('coin'))); SAVE.coin += c; save(); return c; }
function finish() {
  if (mode === 'end') return; mode = 'end'; statGame(W.over === 'win'); if (W.endless) return endEndless(); const win = W.over === 'win', was = W.si, fresh = win && was === SAVE.open - 1 && SAVE.open < STAGES.length, first = win && !cleared(was + 1), caps = first ? GATES.find(([n]) => n === was + 1) : 0, got = payout();
  SAVE.fail = { s: was, n: win ? 0 : (SAVE.fail.s === was ? SAVE.fail.n : 0) + 1 }; save();
  const sec = Math.max(1, Math.floor(W.t)), old = SAVE.clear[was], fast = win && (!old || sec < old.t); if (fast) { SAVE.clear[was] = { t: sec, h: W.id, ...okKit(kit()) }; save(); }
  if (fresh) { SAVE.open++; SAVE.stage = was + 1; save(); } sendRank(); setTimeout(cloudSync);
  const nw = first ? Object.keys(UPS).filter(k => UPS[k].at === was + 1) : [], ez = ease(was), news = [fresh && `解鎖第 ${was + 2} 關「${STAGES[was + 1].name}」`, ...nw.map(k => `新${UPS[k].kind}：${UPS[k].name}`), caps && `強化上限提高到 ${caps[1]} 級`, !win && ez && `敵軍疲憊：下一場血量和傷害 −${Math.round(ez * 100)}%`].filter(Boolean);
  $('endC').textContent = `+${got}`; $('endU').textContent = news.join('\n'); $('endU').hidden = !news.length; againT = fresh ? `挑戰第 ${SAVE.stage + 1} 關` : '再來一場'; startUI(); shopUI(); sfx(win ? 'win' : 'lose'); let best = {}; try { best = JSON.parse(localStorage.getItem('musou-best') || '{}'); } catch {}
  const b = best[W.id] || 0, rec = W.kills > b; if (rec) { best[W.id] = W.kills; try { localStorage.setItem('musou-best', JSON.stringify(best)); } catch {} }
  $('endT').textContent = win ? `大破${lastBoss(was)}` : '敗下陣來'; $('endG').textContent = `第 ${was + 1} 關 ${W.ST.name}`; $('endS').textContent = win ? was === 99 ? '一百關全破，天下歸一！' : `${W.H.name}守住了這片戰場` : W.bossI > 3 ? `差一點就能打倒${lastBoss(was)}` : `撐了 ${mmss(W.t)}，${lastBoss(was)}在 ${mmss(W.slots[3].at)} 登場`;
  endNums([['擊敗', W.kills], ['時間', mmss(W.t)], ['等級', W.lv]]);
  $('endB').textContent = win ? fast ? old ? `最快通關！比之前快 ${old.t - sec} 秒` : `第一次通關，用了 ${mmss(sec)}` : `最快紀錄 ${mmss(old.t)}（${HEROES[old.h].name}）` : rec ? '新紀錄！' : `${W.H.name}最佳紀錄：擊敗 ${b}`; $('endI').src = portrait(W.id); $('end').classList.toggle('win', win); show('end');
}
const endNums = L => $('endN').replaceChildren(...L.map(([a, v]) => { const d = document.createElement('div'), s = document.createElement('small'), q = document.createElement('b'); q.textContent = v; s.textContent = a; d.append(q, s); return d; }));
const num = v => v.toLocaleString('en-US');
function endEndless() {
  const { s, old, rec, mine } = endlessDone(), got = payout(), me = W; setTimeout(cloudSync); sfx(rec ? 'win' : 'lose'); $('endC').textContent = `+${got}`; $('endU').hidden = true; againT = '再來一場'; startUI(); shopUI(); $('endT').textContent = `${num(s)} 分`; $('endG').textContent = '無限模式';
  $('endS').textContent = W.endless.w ? `${W.H.name}打倒了 ${W.endless.w} 位魔王` : `${W.H.name}撐了 ${mmss(W.t)}`; endNums([['擊敗', W.kills], ['時間', mmss(W.t)], ['等級', W.lv]]);
  $('endB').textContent = rec ? old ? `新紀錄！比之前多 ${num(s - old.s)} 分` : '第一筆紀錄！' : `${mine ? `${W.H.name}的新紀錄！` : ''}最高紀錄 ${num(old.s)} 分`; $('endI').src = portrait(W.id); $('end').classList.toggle('win', rec); show('end');
  if (rec) sendRank().then(m => { if (m && W === me && mode === 'end') { $('endU').textContent = `排行榜無限第 ${m.rank.endless} 名`; $('endU').hidden = false; } });
}
/* ── 永久升級畫面、選關 ── */
let sure = 0;
function shopUI() {
  for (const e of document.querySelectorAll('.coin')) e.textContent = SAVE.coin.toLocaleString('en-US');
  const can = Object.keys(PERMS).some(k => SAVE.up[k] < permCap(k) && permCost(k, SAVE.up[k]) <= SAVE.coin); for (const b of document.querySelectorAll('.toShop')) b.classList.toggle('can', can);
  $('perms').replaceChildren(...Object.keys(PERMS).map(k => {
    const p = PERMS[k], l = SAVE.up[k], cap = permCap(k), max = l >= p.top, full = l >= cap, gate = GATES.find(([, v]) => v > l)?.[0], c = permCost(k, l), pc = n => p.txt(+(permVal(k, n) * 100).toFixed(1)), b = document.createElement('button'), mk = (t, c, x) => Object.assign(document.createElement(t), { className: c, textContent: x });
    b.className = 'perm'; b.dataset.k = k; b.disabled = full || c > SAVE.coin; const h = mk('span', 'ph', ''); h.append(mk('span', 'seal jade', p.seal), mk('b', '', p.name), mk('small', '', `${l}／${cap} 級`));
    const price = mk('span', 'pc', max ? '已滿級' : full ? gate > STAGES.length ? '之後開放' : `通關第 ${gate} 關開放` : c > SAVE.coin ? `${num(c)}・還差 ${num(c - SAVE.coin)}` : ''); if (!b.disabled) price.append('升級', mk('i', 'cash', ''), num(c));
    b.append(h, mk('span', 'pt', max ? pc(l) : l ? pc(l) + ' → ' + pc(l + 1).replace(/^\D+(?=[+\-]?\d)/, '') : pc(1)), price);
    b.onclick = () => { if (SAVE.up[k] >= permCap(k) || SAVE.coin < c) return; SAVE.coin -= c; SAVE.up[k]++; SAVE.peak[k] = Math.max(SAVE.peak[k], SAVE.up[k]); save(); audioOn(); sfx('lv'); sure = 0; shopUI(); document.querySelector(`[data-k=${k}].perm`)?.focus({ preventScroll: true }); }; return b;
  }));
  $('refund').hidden = !Object.values(SAVE.up).some(v => v); $('refund').textContent = sure ? '確定退回' : '退回重配'; $('nosave').hidden = canSave;
}
function refund() { if (!sure) { sure = 1; shopUI(); return; } sure = 0; for (const k in PERMS) { while (SAVE.up[k] > 0) SAVE.coin += permCost(k, --SAVE.up[k]); } save(); shopUI(); }
// 首頁下面有兩層：先選模式，按「通關模式」換成選關和出陣
const goLv = on => { document.querySelector('.go').classList.toggle('lv', on); stageUI(); };
let stTimer = 0, hinting = false;
function stageUI(msg) { clearTimeout(stTimer); if (msg) stTimer = setTimeout(() => stageUI(), 1500); $('stN').textContent = msg ? '尚未解鎖' : `第 ${SAVE.stage + 1} 關・${lastBoss(SAVE.stage)}`; $('stT').textContent = msg || STAGES[SAVE.stage].name; const ez = ease(SAVE.stage), ty = typeOf(SAVE.stage).name; $('stK').textContent = ez ? `敵軍疲憊 −${Math.round(ez * 100)}%` : ty ? `選擇關卡・${ty}` : '選擇關卡'; $('stL').disabled = !msg && SAVE.stage === 0; hinting = !!msg; $('stR').disabled = SAVE.stage === STAGES.length - 1; $('stR').classList.toggle('lock', SAVE.stage >= SAVE.open - 1); $('startL').textContent = `第 ${SAVE.stage + 1} 關`; startUI(); }
const goStage = d => { if (hinting && d < 0) return stageUI(); const n = SAVE.stage + d; if (n < 0 || n >= STAGES.length) return; if (n >= SAVE.open) return stageUI(`先打倒${lastBoss(SAVE.stage)}`); SAVE.stage = n; save(); stageUI(); };
$('start').onclick = () => goLv(true); $('goX').onclick = () => goLv(false); $('stL').onclick = () => goStage(-1); $('stR').onclick = () => goStage(1); $('refund').onclick = refund; $('shopX').onclick = () => { $('shop').hidden = true; cloudSync(); }; for (const b of document.querySelectorAll('.toShop')) b.onclick = () => { sure = 0; shopUI(); $('shop').hidden = false; };
// 分章頁籤：一章 10 關。box 是頁籤的格子，draw(c) 畫第 c 章
function chapters(box, c, draw) {
  const n = chOf(STAGES.length - 1) + 1, go = c => { [...box.children].forEach((b, i) => b.setAttribute('aria-selected', i === c)); box.children[c].scrollIntoView({ block: 'nearest', inline: 'center' }); draw(c); };
  box.replaceChildren(...Array.from({ length: n }, (_, i) => { const b = el('button', '', `第 ${i + 1} 章`); b.setAttribute('role', 'tab'); b.onclick = () => go(i); return b; })); go(c);
}
const chHead = c => el('h3', '', CHAPTERS[c].name, el('small', '', `　援軍：${CHAPTERS[c].crew[0]}`)), rowsOf = c => STAGES.map((s, i) => [s, i]).slice(c * 10, c * 10 + 10);
let recTab = 'stage';
function recUI() {
  const st = recTab === 'stage'; for (const b of $('recT').children) b.setAttribute('aria-selected', b.dataset.t === recTab); $('recC').hidden = !st;
  if (!st) {   // 無限模式：每位主角的最高分，高分在前，沒玩過的排後面
    const L = topRuns(), face = h => { const f = new Image(); f.src = `assets/${h}_face.webp`; f.alt = ''; return f; }; $('recN').textContent = L.length ? `最高 ${num(L[0].s)} 分・玩過 ${L.length}／${Object.keys(HEROES).length} 位主角` : '還沒玩過無限模式';
    $('recL').replaceChildren(...L.map((e, i) => el('li', 'rec', '', el('span', `seal s${i + 1}`, i + 1), el('span', 'rt', '', el('b', '', HEROES[e.h].name), el('small', '', `打倒 ${e.w} 位魔王・${mmss(e.t)}`)), el('span', 'rw', '', el('b', '', num(e.s))), face(e.h))), ...Object.keys(HEROES).filter(h => !SAVE.runs[h]).map(h => el('li', 'rec no', '', el('span', 'seal off', '－'), el('span', 'rt', '', el('b', '', HEROES[h].name)), el('span', 'rw', '還沒玩過'), face(h)))); $('recL').scrollTop = 0; return;
  }
  const mk = (t, c, x = '') => Object.assign(document.createElement(t), { className: c, textContent: x }), done = STAGES.filter((_, i) => SAVE.clear[i]).length;
  $('recN').textContent = `已留下 ${done}／${STAGES.length} 關的紀錄`; chapters($('recC'), chOf(SAVE.stage), ch => { $('recL').replaceChildren(...rowsOf(ch).map(([s, i]) => {
    const c = SAVE.clear[i], r = mk('li', c ? 'rec' : 'rec no'), t = mk('span', 'rt'); t.append(mk('b', '', s.name), mk('small', '', `魔王 ${lastBoss(i)}`)); r.append(mk('span', 'seal' + (c ? '' : ' off'), i + 1), t);
    if (c) { const w = mk('span', 'rw'), f = new Image(); f.src = `assets/${c.h}_face.webp`; f.alt = ''; w.append(mk('b', '', mmss(c.t)), mk('small', '', HEROES[c.h].name)); r.append(w, f); } else r.append(mk('span', 'rw', i < SAVE.open - 1 ? '已通關' : i < SAVE.open ? '挑戰中' : '未解鎖')); return r;
  })); $('recL').scrollTop = 0; });
}
for (const b of $('recT').children) b.onclick = () => { recTab = b.dataset.t; recUI(); };
$('recB').onclick = () => { recUI(); $('rec').hidden = false; }; $('recX').onclick = () => { $('rec').hidden = true; };
/* ── 排行榜：伺服器在 functions/api/rank.js ──
   RK = { token 只存在這支手機的鑰匙, name, id, me 伺服器上的我, at 名單什麼時候抓的, data 名單 }。沒加入（沒有 token）就只讀名單、不上傳 */
const RKEY = 'musou-rank', FRESH = 6e5; let RK = {}, rkTab = 'stage', rkMsg = '', rkBusy = false, rkSure = 0, rkEdit = false;
try { RK = JSON.parse(localStorage.getItem(RKEY) || '{}') || {}; } catch {}
const saveRk = () => { try { localStorage.setItem(RKEY, JSON.stringify(RK)); return true; } catch { return false; } };
const RKERR = { name: '暱稱要 1～8 個字', word: '這個暱稱不能用，換一個', score: '這筆成績沒有通過檢查，請聯絡咖哩', slow: '太快了，等幾秒再試', busy: '現在加入的人太多，等一分鐘再試', out: '這個帳號的成績被移除了，有問題請聯絡咖哩', off: '排行榜還沒開放' };
// 匿名統計（functions/api/stat.js）：只回報次數，不帶任何身分。只在正式和試玩網站送，Steam 版、自動測試不送
const STAT = (/\.pages\.dev$/.test(location.hostname) && !navigator.webdriver) || location.port === '8130';
const stat = o => { if (STAT) fetch('api/stat', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }).catch(() => {}); };
function statGame(win) { const w = W; if (!w || w.stat || w.t < 20) return; w.stat = 1; stat({ t: 'g', h: w.id, s: Math.round(w.t), ...(w.endless ? { m: 'e', w: w.endless.w } : { m: 's', i: w.si + 1, r: win ? 'w' : 'l' }) }); }   // 20 秒內就離開的不算
try { const d = new Date(Date.now() + 288e5).toISOString().slice(0, 10), o = localStorage.getItem('musou-day'); if (o !== d) { stat({ t: 'u', fresh: !o && newbie }); localStorage.setItem('musou-day', d); } } catch {}
async function api(method, o, path = 'api/rank') {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  try { const r = await fetch(path + (method === 'GET' && RK.id && path === 'api/rank' ? `?me=${RK.id}` : ''), { method, signal: c.signal, ...(o && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }) }), d = await r.json().catch(() => ({ err: 'off' })); return r.ok ? d : { err: d.err || 'server' }; } catch { return { err: 'net' }; } finally { clearTimeout(t); }
}
// 目前最好的成績。舊玩家可能有打通但沒留下時間，時間算 9999，畫面上不顯示
function myBest() { let n = opened() - 1; SAVE.clear.forEach((c, i) => { if (c && i < STAGES.length) n = Math.max(n, i + 1); }); const c = SAVE.clear[n - 1], e = SAVE.endless; return { stage: n, sec: n ? c ? Math.max(190, c.t) : 9999 : 0, sh: c?.h || '', sm: c?.m || '', score: e?.s || 0, wave: e?.w || 0, et: e?.t || 0, eh: e?.h || '', em: e?.m || '' }; }
const better = () => { const b = myBest(), m = RK.me; return !m || b.stage > m.stage || (b.stage === m.stage && b.sec < m.sec) || b.score > m.score; };
// 破紀錄才上傳；沒加入、沒進步就不連線。失敗的話下次破紀錄或打開排行榜會再送
let sending = null;
const newTok = () => { RK.token = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); if (saveRk()) return true; delete RK.token; return false; };   // 先存鑰匙再上傳，斷線重試才不會變成兩個人
function sendRank(name) {
  const auto = !RK.token && !name && !!RK.name && !RK.off && !!(b => b.stage || b.score)(myBest()); if (auto) newTok();   // 取過名字的人，第一次有成績就自動加入
  if (!RK.token || (!name && !better())) return Promise.resolve(null); return sending ||= api('POST', { token: RK.token, name: name || RK.name, ...myBest() }).then(d => { if (d.err) { rkMsg = name ? RKERR[d.err] || '連不上排行榜，等一下再試' : ''; return null; } if (auto) tip('已加入排行榜'); delete RK.off; RK.me = d.me; RK.id = d.me.id; RK.name = d.me.name; putMe(); saveRk(); return d.me; }).finally(() => { sending = null; if (!$('rank').hidden) rankUI(); }); }
// 自己的新成績馬上放進手上的名單，不用等下一次更新
function putMe() { const m = RK.me, D = RK.data; if (!D) return; for (const [k, v, f] of [['stage', m.stage, (a, b) => b.stage - a.stage || a.sec - b.sec], ['endless', m.score, (a, b) => b.score - a.score]]) { D[k] = D[k].filter(x => x.id !== m.id); if (v) D[k] = [...D[k], m].sort(f).slice(0, 100); } }
async function openRank() {
  rkMsg = ''; rkSure = 0; rkEdit = false; $('rkName').value = RK.name || ''; $('rank').hidden = false; rankUI(); await sendRank(); if (!RK.data || rkOld()) await loadRank();
}
// RK.due＝名單下次更新的時間，用伺服器給的剩餘秒數算，手機時間不準也沒關係
const rkOld = () => !(RK.due > Date.now() && RK.due <= Date.now() + FRESH + 5e3), rkLeft = () => RK.data && !rkOld() ? Math.min(600, Math.ceil((RK.due - Date.now()) / 1000)) : 0;
async function loadRank() {
  if (rkBusy) return; rkBusy = true; rankUI(); const d = await api('GET'); rkBusy = false; if (d.err) { RK.due = Date.now() + 3e4; rkMsg = RKERR[d.err] || '連不上排行榜，檢查網路後再打開一次'; } else { rkMsg = ''; RK.data = { stage: d.stage, endless: d.endless, n: d.n }; RK.at = Date.now(); RK.due = Date.now() + ((d.left ?? 600) + 1) * 1000; if (d.me) { RK.me = d.me; putMe(); } saveRk(); } rankUI();
}
function rkClock() { const n = rkLeft(), t = rkBusy ? RK.data ? '更新中' : '讀取中' : !RK.data ? rkMsg || '' : `${rkTab === 'stage' ? '比最高關卡，同一關比誰快' : '比最高分'}・${n ? `${mmss(n)} 後更新` : '更新中'}`; if ($('rkN').textContent !== t) $('rkN').textContent = t; }
setInterval(() => { if ($('rank').hidden || document.hidden) return; if (RK.due && !rkBusy && rkOld()) loadRank(); else rkClock(); }, 1000);   // 開著排行榜時倒數，時間到自動換新名單
const kitOf = m => String(m || '').split('.').map(q => q[0] === '+' ? q : q.replace(/\d$/, '')).filter(k => k[0] === '+' ? EVO[k.slice(1)] : UPS[k]), mvName = k => (k[0] === '+' ? EVO[k.slice(1)] : UPS[k]).name;
function rankUI() {
  const st = rkTab === 'stage', L = RK.data?.[rkTab] || [], on = !!RK.token && !!RK.me, m = RK.me; for (const b of $('rkT').children) b.setAttribute('aria-selected', b.dataset.t === rkTab);
  rkClock();
  $('rkL').replaceChildren(...(L.length ? L.map((p, i) => {
    const h = st ? p.sh : p.eh, ok = Object.hasOwn(HEROES, h), r = el('li', on && p.id === m.id ? 'rec me' : 'rec', '', el('span', `seal s${i + 1}`, i + 1), el('span', 'rt', '', el('b', [...p.name].length > 6 ? 'ln' : '', p.name), el('small', '', ok ? HEROES[h].name : '')), el('span', 'rw', '', el('b', '', st ? `第 ${p.stage} 關` : num(p.score)), el('small', st && p.sec < 9999 ? 'tm' : '', st ? p.sec < 9999 ? mmss(p.sec) : '' : `打倒 ${p.wave} 位魔王`)));
    if (ok) { const f = new Image(); f.src = `assets/${h}_face.webp`; f.alt = ''; r.append(f); } const M = kitOf(st ? p.sm : p.em); if (M.length) r.append(el('div', 'kit', '', ...M.map(k => { const q = pic(k); q.title = mvName(k); return q; }), el('small', '', M.map(mvName).join('、')))), r.onclick = () => r.classList.toggle('open'); return r;
  }) : [el('li', 'none', rkBusy ? '讀取名單中' : RK.data ? '還沒有人上榜，來當第一名' : rkMsg)]));
  const at = on ? L.findIndex(p => p.id === m.id) + 1 || m.rank?.[rkTab] : 0, has = (b => b.stage || b.score)(myBest());
  $('rkMe').hidden = !on || rkEdit; $('rkJoin').hidden = on && !rkEdit; $('rkMeN').textContent = on ? m.name : ''; $('rkMeR').textContent = !on ? '' : at ? `第 ${at} 名・${st ? `第 ${m.stage} 關` : `${num(m.score)} 分`}` : st ? '還沒通過第 1 關' : '還沒玩過無限模式';
  $('rkOut').textContent = rkSure ? '確定退出' : '退出'; $('rkGo').textContent = on ? '改名' : '加入排行榜'; $('rkGo').disabled = !!sending || !has; $('rkName').disabled = !has;
  $('rkP').textContent = rkMsg && RK.data ? rkMsg : on ? '最多 8 個字' : has ? '會公開暱稱、最高關卡和時間、無限模式分數、用的主角和招式。不用註冊，隨時可以退出。' : RK.name && !RK.off ? `通過第 1 關或玩一場無限模式，就會用「${RK.name}」自動加入。` : '先通過第 1 關，或玩一場無限模式，就能加入。'; $('rkP').classList.toggle('bad', !!rkMsg && !!RK.data);
}
for (const b of $('rkT').children) b.onclick = () => { rkTab = b.dataset.t; rankUI(); $('rkL').scrollTop = 0; };
$('rankB').onclick = openRank; $('rankX').onclick = () => { $('rank').hidden = true; };
$('rkJoin').onsubmit = async e => {
  e.preventDefault(); const v = $('rkName').value.replace(/\s+/g, ' ').trim(); if (!v || [...v].length > 8) { rkMsg = RKERR.name; return rankUI(); } const fresh = !RK.token;
  if (fresh && !newTok()) { rkMsg = '這個瀏覽器不能存檔，沒辦法加入'; return rankUI(); }
  rkMsg = ''; await sending; const p = sendRank(v); rankUI(); if (await p) { rkEdit = false; $('rkName').blur(); sfx('chest'); tip(fresh ? '已加入排行榜' : '已改名'); } rankUI();
};
$('rkRe').onclick = () => { rkEdit = true; rkMsg = ''; $('rkName').value = RK.name; rankUI(); $('rkName').focus(); };
$('rkOut').onclick = async () => { if (!rkSure) { rkSure = 1; return rankUI(); } rkSure = 0; const d = await api('DELETE', { token: RK.token }); if (d.err) tip('連不上，等一下再試'); else { const id = RK.id, D = RK.data; if (D) for (const k of ['stage', 'endless']) D[k] = D[k].filter(p => p.id !== id); RK = { data: D, at: RK.at, due: RK.due, off: 1, ask: 1 }; saveRk(); $('rkName').value = ''; tip('已退出，紀錄已刪除'); } rankUI(); };
let found = null; const lvSum = u => Object.values(u).reduce((a, b) => a + b, 0), sumUp = d => `銅錢 ${d.coin.toLocaleString('en-US')}、解鎖到第 ${opened(d.open)} 關、強化共 ${lvSum(d.up)} 級`;
function openCode() { found = null; $('codeOut').value = fullCode(); $('codeSk').hidden = !Object.keys(SK.own).length; $('codeSk').textContent = `裡面有${Object.keys(SK.own).map(p => `「${SKINS[p].name}」`).join('')}。貼到別台後，這台的造型就會停用，所以不要給別人。`; $('codeNow').textContent = sumUp(SAVE); $('codeIn').value = ''; $('codeMsg').textContent = ''; $('codeLoad').disabled = true; $('codeCopy').textContent = '複製存檔碼'; $('code').hidden = false; clSure = 0; clMsg = ''; cloudUI(); }
const el = (t, c, x, ...kids) => { const e = Object.assign(document.createElement(t), { className: c || '', textContent: x || '' }); e.append(...kids); return e; };
// 點關卡名稱：打開列表直接選關
$('stM').onclick = () => {
  const now = SAVE.stage; stageUI();
  $('stages').hidden = false;
  chapters($('stC'), chOf(now), ch => {
    $('stLs').replaceChildren(chHead(ch), ...rowsOf(ch).map(([s, i]) => {
      const c = SAVE.clear[i], open = i < SAVE.open, face = el('span', 'pic'), ty = typeOf(i).name; face.style.backgroundImage = `url(assets/${s.boss.at(-1)}.webp)`; const nm = el('b', '', s.name); if (ty) nm.append(el('i', 'ty', ty));
      const b = el('button', open && i === SAVE.open - 1 && !c ? 'st now' : 'st', '', face, el('span', '', '', el('small', '', `第 ${i + 1} 關・${lastBoss(i)}`), nm), el('em', '', !open ? '未解鎖' : c ? `最快 ${mmss(c.t)}` : i < SAVE.open - 1 ? '已通關' : '挑戰中'));
      b.disabled = !open; b.setAttribute('aria-current', i === now); b.onclick = () => { $('stages').hidden = true; SAVE.stage = i; save(); stageUI(); }; return b;
    })); $('stLs').scrollTop = 0; $('stLs').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'center' });
  });
};
$('stX').onclick = () => { $('stages').hidden = true; };
// 說明與更新紀錄：文字都在 data.js 的 GUIDE、NEWS
const para = ([h, t]) => el('div', 'gd', '', el('b', '', h), el('p', '', t));
function helpUI(t) {
  for (const b of document.querySelectorAll('#help .tabs button')) b.setAttribute('aria-selected', b.dataset.t === t);
  const lock = k => { const n = UPS[k].at; return n && !unlocked(k) ? n > STAGES.length ? '（之後開放）' : `（通關第 ${n} 關解鎖）` : ''; };
  const row = k => { const u = UPS[k], E = EVO[k], no = lock(k), d = el('div', '', '', el('b', '', u.name), el('small', 'lk', no), el('p', '', u.txt(0))), c = no ? 'gd gs off' : 'gd gs'; if (!E) return el('div', c, '', pic(k), d); return el('div', c, '', pic(k), d, pic('+' + k), el('div', '', '', el('b', 'evn', E.name), el('small', 'mixr', '', '練滿 5 級＋', pic(E.need), UPS[E.need].name), el('p', '', E.txt))); };
  const part = (h, s, kind) => [el('h3', '', h, el('small', '', s)), ...Object.keys(UPS).filter(k => UPS[k].kind === kind).map(row)];
  const face = id => { const s = el('span', 'pic'); s.style.backgroundImage = `url(assets/${id}.webp)`; return s; };
  const crews = () => [el('h3', '', '援軍', el('small', '', '　每章不同，三位到齊就放絕招')), ...CHAPTERS.map((c, i) => { const [n, a, b, d, , , txt] = c.crew, soon = i * 10 >= STAGES.length; return el('div', 'gd cr3', '', el('small', '', soon ? '之後開放' : `第 ${i + 1} 章`), el('b', '', n), el('div', 'tri', '', ...[[a, '補血'], [b, '重擊'], [d, '震退']].map(([id, t]) => el('span', '', '', face(id), el('em', '', who(id).name), t))), el('p', '', '絕招：' + txt)); })];
  const foes = () => { const kinds = FOES.map(f => f[0]), A = ART.guide ||= buildStage(STAGES[0].art, kinds).foe; return FOES.map(([k, n, a, b]) => {   // 小兵的圖是程式畫的，縮一份到說明裡
    const c = document.createElement('canvas'), at = STAGES.findIndex(s => s.mob?.includes(k)) + 1; c.width = c.height = 168; c.className = 'foe'; c.getContext('2d').drawImage(A[k].n[0], 0, 0, 168, 168);
    return el('div', 'gd gs', '', c, el('div', '', '', el('b', '', n), el('small', 'lk', at ? `第 ${at} 關起` : '每關都有'), el('p', '', a), el('p', 'how', '對付：' + b))); }); };
  $('helpL').replaceChildren(...t === 'foe' ? foes() : t === 'move' ? [...part('招式', `　每場最多帶 ${MOVE_MAX} 種，最高 5 級`, '招式'), ...part('體質', '　學 1 級就能拿來合體', '體質'), ...crews()] : GUIDE[t].map(para)); $('helpL').scrollTop = 0;
}
for (const b of document.querySelectorAll('#help .tabs button')) b.onclick = () => helpUI(b.dataset.t);
$('helpB').onclick = () => { $('help').hidden = false; helpUI('play'); }; $('helpX').onclick = () => { $('help').hidden = true; };
$('newsB').onclick = () => { $('newsL').replaceChildren(...NEWS.map(([v, d, L]) => el('div', 'gd', '', el('small', '', d), el('b', '', `版本 ${v}`), el('ul', '', '', ...L.map(x => el('li', '', x)))))); $('news').hidden = false; $('newsL').scrollTop = 0; }; $('newsX').onclick = () => { $('news').hidden = true; };
$('payA').href = LINKS.pay; $('askT').textContent = LINKS.mail;
$('askA').href = `mailto:${LINKS.mail}?subject=${encodeURIComponent('萌將生存 購買自創角色')}&body=${encodeURIComponent('角色名字：\r\n構想（個性、招式、大招）：\r\n\r\n請記得附上角色圖片\r\n如果是真人，請附上本人同意')}`;
$('askC').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(LINKS.mail); ok = true; } catch { const r = document.createRange(); r.selectNodeContents($('askT')); getSelection().removeAllRanges(); getSelection().addRange(r); try { ok = document.execCommand('copy'); } catch {} } $('askC').textContent = ok ? '已複製' : '請長按信箱複製'; };
$('helpUsB').onclick = () => { $('askC').textContent = '複製信箱'; $('helpUs').hidden = false; }; $('helpUsX').onclick = () => { $('helpUs').hidden = true; };
// 加到主畫面：安卓能一鍵安裝，iPhone 只能教使用者自己按，LINE／FB／IG 內建瀏覽器要先換瀏覽器
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), INAPP = /Line\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(UA); let ask = null;
const SHARE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 10H6v11h12V10h-2M12 15V3M8.5 6.5 12 3l3.5 3.5"/></svg>';
const copyNow = t => { const a = Object.assign(document.createElement('textarea'), { value: t, readOnly: true }); a.style.cssText = 'position:fixed;top:0;opacity:0;user-select:text;-webkit-user-select:text'; document.body.append(a); a.select(); a.setSelectionRange(0, 9999); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok; };
const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { return copyNow(t); } };
function addUI() {
  const b = IOS ? 'Safari' : 'Chrome';
  $('addT').textContent = INAPP ? `你現在是在 App 裡面看網頁，要換到 ${b} 才能加。` : ask ? '桌面會多一個遊戲圖示，點下去就能玩。' : '照下面做，桌面就會多一個遊戲圖示。';
  $('addGo').hidden = !ask || INAPP; $('addCopy').hidden = !INAPP; $('addCopy').textContent = '複製遊戲網址'; $('addCode').textContent = '複製存檔碼'; $('addS').hidden = !IOS;
  $('addL').innerHTML = (INAPP ? ['按上面的按鈕複製網址', `打開 <b>${b}</b>，貼上網址`, '在那邊再按一次「加到主畫面」'] : ask ? [] : IOS ? [`按「<b>分享</b>」${SHARE}，沒看到就先按「<b>⋯</b>」`, '往下滑，按「<b>加入主畫面</b>」；沒看到就先按「更多」', '按右上角「<b>加入</b>」'] : ['按瀏覽器右上角的選單「<b>⋮</b>」', '選「<b>加到主畫面</b>」或「<b>安裝應用程式</b>」', '按「<b>安裝</b>」或「<b>新增</b>」']).map(x => `<li>${x}</li>`).join('');
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!$('add').hidden) addUI(); });
addEventListener('appinstalled', () => { ask = null; $('add').hidden = true; $('addB').hidden = true; });
$('addB').hidden = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;   // 已經是從主畫面打開就不用再顯示
$('addB').onclick = () => { addUI(); $('add').hidden = false; }; $('addX').onclick = () => { $('add').hidden = true; };
$('addGo').onclick = async () => { const e = ask; ask = null; if (e) { e.prompt(); await e.userChoice.catch(() => {}); } addUI(); };   // 瀏覽器規定一次提示只能用一次，按取消就改顯示手動步驟
$('addCopy').onclick = async () => { $('addCopy').textContent = await copy(location.origin + location.pathname) ? '已複製網址' : '複製失敗，請從右上角選單用瀏覽器開啟'; };
$('addCode').onclick = async () => { $('addCode').textContent = await copy(fullCode()) ? '已複製，先貼到記事本留著' : '複製失敗，請到首頁「存檔」複製'; };
// 小提示，幾秒後自己消失
let tipT = 0; const tip = s => { $('upd')?.remove(); clearTimeout(tipT); const t = el('div', '', s); t.id = 'upd'; t.setAttribute('role', 'status'); document.body.append(t); tipT = setTimeout(() => t.remove(), 4000); };
// 分享：手機直接叫出 LINE 選朋友；電腦版用 LINE 的分享網頁。換到 LINE 後網頁會暫停，所以要先用同步的方式複製完
$('shareB').href = IOS || /Android/.test(UA) ? `https://line.me/R/share?text=${encodeURIComponent(`${LINKS.say}\n${LINKS.site}`)}` : `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(LINKS.site)}&text=${encodeURIComponent(LINKS.say)}`;
$('shareB').onclick = () => { if (copyNow(LINKS.site)) tip('已複製連結，正在打開 LINE'); else copy(LINKS.site).then(ok => tip(ok ? '已複製連結，正在打開 LINE' : '正在打開 LINE')); };
// 讀取存檔或搬家成功的彈出畫面
const showGot = (t, p) => {
  $('gotT').textContent = t; $('gotP').textContent = p; $('gotS').textContent = SAVE.open > STAGES.length || cleared(STAGES.length) ? `${STAGES.length} 關全破` : `打到第 ${opened()} 關`;
  $('gotC').textContent = SAVE.coin.toLocaleString(); $('gotU').textContent = `共 ${Object.values(SAVE.up).reduce((a, b) => a + b, 0)} 級`; $('got').hidden = false; $('gotX').focus({ preventScroll: true });
};
$('gotX').onclick = () => { $('got').hidden = true; $('code').hidden = true; };
if (window.__moved) showGot('進度搬過來了', '遊戲換了新網址，之後都用這個網址玩');
$('codeB').onclick = openCode; $('codeX').onclick = () => { $('code').hidden = true; };
$('codeCopy').onclick = async () => {
  const t = $('codeOut'); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch {}
  if (!ok) { t.focus(); t.select(); t.setSelectionRange(0, 9999); try { ok = document.execCommand('copy'); } catch {} }
  $('codeCopy').textContent = ok ? '已複製，貼到備忘錄或 LINE' : '請長按上面的字複製';
};
$('codeIn').oninput = async () => {
  const v = $('codeIn').value.trim(), cc = clCode(v), say = (t, bad) => { $('codeMsg').textContent = t; $('codeMsg').classList.toggle('bad', !!bad); };
  if (cc) {   // 雲端碼：先去雲端找，找到再讓玩家決定要不要讀
    found = null; $('codeLoad').disabled = true; if (cc === CL.code) return say('這支手機已經在用這組雲端碼了'); say('正在找雲端存檔'); const d = await api('POST', { op: 'get', code: cc }, 'api/save'); if (clCode($('codeIn').value.trim()) !== cc) return;
    if (d.err) return say(d.err === 'none' ? '找不到這組雲端碼，檢查有沒有打錯' : clErr(d.err), true); const s = unpack(d.data); if (!s) return say('這份存檔是新版遊戲存的，請重新整理頁面再試', true);
    found = { ...s, cloud: { code: cc, rev: d.rev, at: d.at } }; $('codeLoad').disabled = false; return say(`找到雲端存檔：${sumUp(s)}。讀取後會蓋掉目前進度，之後兩支手機會共用這份${CL.code ? `。這支手機原本的雲端碼會換掉，還要用的話先記下來` : ''}`);
  }
  const [sv, sk] = splitCode(v); found = v && sv ? readCode(sv) : null; if (found && sk) found.take = sk; $('codeLoad').disabled = !found; $('codeMsg').textContent = !v ? '' : found ? `找到存檔：${sumUp(found)}。讀取後會蓋掉目前進度${found.take ? `\n裡面有${Object.keys(found.take).map(p => `「${SKINS[p].name}」`).join('')}，會搬到這台，原本那台的造型會停用` : ''}` : '這串存檔碼不完整，請整串重新複製'; $('codeMsg').classList.toggle('bad', !!v && !found); };
// 雲端存檔（functions/api/save.js）。CL = { code 雲端碼, rev 上次同步的版本, last 上次同步的內容, at 時間, clash 兩邊都有新進度時雲端那份 }
const CKEY = 'musou-cloud', CABC = '23456789abcdefghjkmnpqrstuvwxyz'; let CL = {}, clBusy = false, clAgain = false, clAsk = 0, clMsg = '', clSure = 0;
try { CL = JSON.parse(localStorage.getItem(CKEY) || '{}') || {}; } catch {}
const saveCl = () => { try { localStorage.setItem(CKEY, JSON.stringify(CL)); return true; } catch { return false; } };
const clErr = e => e === 'off' ? '雲端存檔還沒開放' : e === 'busy' ? '現在開啟的人太多，等一分鐘再試' : '連不上雲端，等一下再試';
const clShow = c => 'mjc-' + c.match(/.{4}/g).join('-');
const clCode = t => { const m = /mjc((?:-?[2-9a-hjkmnp-z]){16})(?![0-9a-z])/.exec(t.normalize('NFKC').toLowerCase().replace(/\s+/g, '').replace(/[‐-―−]/g, '-')); return m && m[1].replaceAll('-', ''); };
const when = t => new Date(t * 1000).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
// 排行榜的身分跟著存檔走，換手機才不會變成兩個人
const pack = () => JSON.stringify({ save: saveCode(), ...(RK.token && { rk: { token: RK.token, name: RK.name, id: RK.id } }), ...(Object.keys(SK.pass).length && { sk: SK.pass }) });
const unpack = t => { try { const d = JSON.parse(t), s = readCode(d.save); return s && { ...s, rk: d.rk, sk: d.sk }; } catch { return null; } };
async function cloudSync() {
  if (!CL.code) return; if (CL.clash) return clashUI(); if (clBusy) { clAgain = true; return; }
  const mine = pack(), dirty = mine !== CL.last; if (!dirty && (mode !== 'title' || Date.now() - clAsk < 6e4)) return;
  const code = CL.code; clBusy = true; cloudUI(); const d = await api('POST', { op: 'sync', code, rev: CL.rev, ...(dirty && { data: mine }) }, 'api/save'); clBusy = false; if (code !== CL.code) return cloudUI();
  if (d.err === 'none') { CL = {}; clMsg = '雲端存檔已經被刪除，這支手機的進度還在'; } else if (d.err) clMsg = '連不上雲端，進度先存在這支手機，下次會再試';
  else {
    clMsg = ''; clAsk = Date.now(); const s = d.data && d.data !== mine ? unpack(d.data) : null;
    if (!d.data || d.data === mine) { CL.rev = d.rev; CL.at = d.at; CL.last = mine; }
    else if (!s) clMsg = '雲端有新版遊戲存的進度，請重新整理頁面';
    else if (dirty || pack() !== CL.last) { CL.clash = { data: d.data, rev: d.rev, at: d.at }; saveCl(); clashUI(); }   // 兩邊都有新進度，不能自己決定蓋掉哪邊
    else if (mode === 'title') { useSave(s); CL.rev = d.rev; CL.at = d.at; CL.last = lastOf(s); tip('已同步雲端的進度'); } else clAsk = 0;
  }
  saveCl(); cloudUI(); if (clAgain) { clAgain = false; cloudSync(); }
}
function cloudUI() {
  const on = !!CL.code; $('clOff').hidden = on; $('clOn').hidden = !on; $('clGo').disabled = clBusy; $('clCode').textContent = on ? clShow(CL.code) : ''; $('clDel').textContent = clSure ? '確定關閉並刪除' : '關閉';
  $('clMsg').textContent = clMsg || (!on ? '' : clBusy ? '正在同步' : CL.at ? `上次存到雲端：${when(CL.at)}` : ''); $('clMsg').classList.toggle('bad', !!clMsg); $('clMsg').hidden = !$('clMsg').textContent;
}
function clashUI() { const s = mode === 'title' && CL.clash && unpack(CL.clash.data); if (!s) return; $('clA').textContent = sumUp(s); $('clAt').textContent = `存檔時間 ${when(CL.clash.at)}`; $('clB').textContent = sumUp(SAVE); $('clash').hidden = false; }
$('clUseA').onclick = () => { const c = CL.clash, s = unpack(c.data); $('clash').hidden = true; CL.clash = null; useSave(s, true); CL.rev = c.rev; CL.at = c.at; CL.last = lastOf(s); saveCl(); clAsk = Date.now(); $('code').hidden = true; showGot('已改用雲端的進度', '這支手機換成雲端那份了'); };
$('clUseB').onclick = () => { takeSk(unpack(CL.clash.data)?.sk); CL.rev = CL.clash.rev; CL.clash = null; CL.last = ''; saveCl(); $('clash').hidden = true; tip('保留這支手機的進度'); cloudSync(); };
const lastOf = f => Object.keys(SK.pass).some(p => f.sk?.[p] !== SK.pass[p]) ? '' : pack();   // 這台有雲端沒有的造型，就當作還沒同步，下次補傳上去
const newCloud = $('clGo').onclick = async () => {
  const code = [...crypto.getRandomValues(new Uint8Array(16))].map(x => CABC[x % 31]).join(''), data = pack(); clBusy = true; clMsg = ''; cloudUI(); const d = await api('POST', { op: 'new', code, data }, 'api/save'); clBusy = false;
  if (d.err) clMsg = clErr(d.err); else { CL = { code, rev: d.rev, last: data, at: d.at }; if (!saveCl()) { api('POST', { op: 'del', code }, 'api/save'); CL = {}; clMsg = '這個瀏覽器不能存檔，沒辦法開啟'; } else { clAsk = Date.now(); sfx('chest'); $('clCopy').textContent = '複製雲端碼'; } } cloudUI();
};
$('clCopy').onclick = async () => { $('clCopy').textContent = await copy(clShow(CL.code)) ? '已複製' : '請長按複製'; };
$('clDel').onclick = async () => { if (!clSure) { clSure = 1; return cloudUI(); } clSure = 0; const d = await api('POST', { op: 'del', code: CL.code }, 'api/save'); if (d.err) clMsg = clErr(d.err); else { CL = {}; saveCl(); clMsg = ''; tip('雲端存檔已刪除，手機裡的進度還在'); } cloudUI(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'title') cloudSync(); });
// 把找到的存檔換成目前進度
function useSave(found) { const back = CL; CL = {}; SAVE.coin = found.coin; SAVE.open = found.open; for (const [i, c] of found.clear.entries()) { const o = SAVE.clear[i]; if (c && o?.m && o.t === c.t && o.h === c.h) c.m = o.m; } for (const k in found.runs) if (SAVE.runs[k]?.s === found.runs[k].s && SAVE.runs[k].m) found.runs[k].m = SAVE.runs[k].m; SAVE.clear = found.clear; SAVE.runs = found.runs; SAVE.endless = found.endless; catchUp(); SAVE.stage = opened() - 1; Object.assign(SAVE.up, found.up); SAVE.peak = { ...found.up }; SAVE.fail = { s: 0, n: 0 }; save(); try { localStorage.setItem('musou-best', JSON.stringify(found.best)); } catch {} if (found.rk) { RK = { ...found.rk, data: RK.data, at: RK.at, due: RK.due }; saveRk(); } takeSk(found.sk); title(); CL = back; }   // 換到一半先不同步
$('codeLoad').onclick = async () => { if (!found) return; const c = found.cloud, sk = found.take; useSave(found); if (c) { CL = { ...c, last: lastOf(found) }; saveCl(); clAsk = Date.now(); } else cloudSync(); sfx('chest'); let more = ''; if (sk) { $('codeLoad').disabled = true; $('codeMsg').textContent = '正在搬造型'; for (const p in sk) more += await grabSk(p, sk[p]); } openCode(); showGot('已讀取存檔', '進度已經換成這份存檔' + more); };
const SCREENS = ['title', 'pick', 'chest', 'pause', 'end']; function show(id) { SCREENS.forEach(s => { $(s).hidden = s !== id; }); $('hud').hidden = id === 'title'; }

/* ── 畫面 ── */
const cv = $('cv'), g = cv.getContext('2d', { alpha: false }); let VW = 400, VH = 760, S = 1, Q = Math.min(window.devicePixelRatio || 1, 2);
let cw = 0, ch = 0;
function size() { const w = cw = cv.clientWidth || innerWidth || 390, h = ch = cv.clientHeight || innerHeight || 760; cv.width = Math.round(w * Q); cv.height = Math.round(h * Q); const k = Math.sqrt(w * h / (410 * 760)); VW = w / k; VH = h / k; S = k * Q; }
size();   // 轉向、改大小由主迴圈每一格核對。不能只靠 resize 通知，iPhone 會太早通知，量到舊尺寸，畫面就被拉長
const ell = (x, y, r) => { g.beginPath(); g.ellipse(x, y, r, r / KY, 0, 0, TAU); };
const shadow = (x, y, r) => g.drawImage(ART.shadow, x - r, y - r * .42, r * 2, r * .84);
// 招式透明度：dim(1) 到 dim(0) 之間畫的東西都乘上 FXO，中間程式照常設 globalAlpha 就好。只包主角這邊的招式，魔王的招式、紅圈、子彈不包
let FXO = 1, fade = 1; const GA = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha');
const dim = k => { if (FXO === 1) return; const a = GA.get.call(g) / fade; fade = k ? FXO : 1; GA.set.call(g, a * fade); };
const setFXO = v => { FXO = v; fade = 1; delete g.globalAlpha; if (v < 1) Object.defineProperty(g, 'globalAlpha', { configurable: true, get() { return GA.get.call(g) / fade; }, set(a) { if (a >= 0 && a <= 1) GA.set.call(g, a * fade); } }); };
const drawFx = f => { if (!f.m) return drawFx1(f); dim(1); if (!f.foot) g.globalAlpha = 1 - packed * .5; drawFx1(f); g.globalAlpha = 1; dim(0); };
function drawFx1(f) {
  if (f.bite) { const k = Math.min(1, f.t / .12), o = (1 - k) * f.r * .7, a = f.t > .18 ? 1 - (f.t - .18) / .12 : 1; g.save(); g.translate(f.x, f.y); g.globalAlpha = Math.max(0, a); g.fillStyle = '#fff'; g.strokeStyle = '#26364d'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); const n = 6, R = f.r; g.moveTo(-R, s * (o + R * .1)); for (let i = 0; i < n; i++) { const x0 = -R + i * 2 * R / n, m = Math.sin((i + .5) / n * Math.PI); g.lineTo(x0 + R / n, s * (o - R * .14 + (1 - m) * R * .1)); g.lineTo(x0 + 2 * R / n, s * (o + R * .22 * (1 + m))); } g.quadraticCurveTo(0, s * (o + R * .95), -R, s * (o + R * .1)); g.closePath(); g.fill(); g.stroke(); } g.restore(); return; }
  const q = META.fx[f.n].f[f.i]; if (!q || !IMG['fx_' + f.n]) return; g.save(); if (f.n === 'meteor' && f.i > 7) g.globalAlpha = Math.max(0, 1 - (f.i - 7) / 5); g.translate(f.x, f.y); if (f.rot) g.rotate(f.rot); g.scale(f.s, f.sy); g.imageSmoothingEnabled = f.n.startsWith('v_'); g.drawImage(IMG['fx_' + f.n], q[0], q[1], q[2], q[3], -q[4], -q[5], q[2], q[3]); g.restore();
}
// 循環特效，w 是畫出來的寬度；mid＝以圖的正中央對準 (x, y)，不然用腳底
const loopFx = (n, t, x, y, w, rot = 0, mid) => { const L = META.fx[n].f, q = L[0], s = w / q[2]; frameFx(n, t * 1000 / q[6] * 1.6 | 0, x + (mid ? (q[4] - q[2] / 2) * s : 0), y + (mid ? (q[5] - q[3] / 2) * s : 0), s, s, rot); };
const frameFx = (n, i, x, y, sx, sy, rot = 0) => { if (!IMG['fx_' + n]) return; const L = META.fx[n].f, n1 = L.length, q = L[(i % n1 + n1) % n1]; g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy); g.imageSmoothingEnabled = false; g.drawImage(IMG['fx_' + n], q[0], q[1], q[2], q[3], -q[4], -q[5], q[2], q[3]); g.restore(); };
/* 造型：一張十六格（攻擊 4、走路 4、待機 6、技能 2），格子位置在 META.skin。沒載到就照原本的樣子畫 */
const SK = { own: {}, pass: {}, off: {}, on: {}, take: {}, pend: null, order: null, dev: '' }, okPass = t => typeof t === 'string' && /^[2-9a-hjkmnp-z]{24}$/.test(t);
try { const d = JSON.parse(localStorage.getItem('musou-skin') || '{}') || {}; for (const p in SKINS) if (okPass(d.pass?.[p])) { SK.pass[p] = d.pass[p]; if (typeof d.own?.[p]?.key === 'string') SK.own[p] = { key: d.own[p].key }; else if (d.off?.[p]) SK.off[p] = 1; } for (const id in HEROES) if (SK.own[d.on?.[id]] && SKINS[d.on[id]].of[id]) SK.on[id] = d.on[id]; if (okPass(d.pend?.pass)) SK.pend = d.pend; if (okPass(d.order?.pass) && SKINS[d.order.pack] && /^[2-9a-hjkmnp-z]{8}$/.test(d.order.no)) SK.order = d.order; for (const p in SKINS) if (okPass(d.take?.[p]?.from) && okPass(d.take[p].next)) SK.take[p] = d.take[p]; SK.dev = /^[0-9a-f]{16}$/.test(d.dev) ? d.dev : ''; } catch {}
SK.dev ||= [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
const wear = id => { const p = SK.on[id]; return p && SK.own[p] && IMG[`${id}_${p}`] ? p : ''; };
function skinF(id, act, i) {
  if (act === 'idle') return 8 + (i % 6 | 0); const k = i / (META.art[id][act]?.n || 2); if (act === 'walk') return i < 0 ? id === 'xiaoni' ? 0 : 3 : 4 + (k * 4 & 3); if (act === 'skill') return k < .45 ? 14 : 15;
  const [a, b, c] = HEROES[id].atk.k === 'slam' ? [.25, .68, .92] : [.14, .4, .78]; return k < a ? 0 : k < b ? 1 : k < c ? 2 : 3;   // 打中的那一格要對上出手的時間
}
function drawSkin(c, key, f, x, y, h, face, white) {
  const m = META.skin[key], im = IMG[key], [X, Y, w, H, ox, oy] = m.f[f], k = h / m.b; c.save(); c.translate(x, y); c.scale(-face * k, k);
  if (white) c.drawImage(WHITE[key + f] ||= whiteOf(im, w, H, X, Y), -ox, -oy); else c.drawImage(im, X, Y, w, H, -ox, -oy, w, H); c.restore();
}
function drawHero(ctx, id, act, i, x, y, h, face, white) {   // 圖都面向左
  const p = wear(id); if (p) return drawSkin(ctx, `${id}_${p}`, skinF(id, act, i), x, y, h, face, white); drawBase(ctx, id, act, i, x, y, h, face, white);
}
function drawBase(ctx, id, act, i, x, y, h, face, white) {   // 原本的樣子
  const M = META.art[id], a = M[act] || act === 'idle' ? act : 'attack', m = M[a] || META.idle[id], k = m.b ? h / m.b : h / M.walk.g * (HEROES[id].scale?.[a] || 1), n = IMG[`${id}_${a}`]; i = i < 0 ? m.n : Math.min(m.n - 1, i | 0); if (m.q) i = m.q[i]; if (!n) return;   // i＝-1 是站姿，排在走路最後一格；q 是播放順序
  ctx.save(); ctx.translate(x, y); ctx.scale(-face * k, k); ctx.drawImage(white ? (WHITE[`${id}_${a}`] ||= whiteOf(n)) : n, i % m.c * m.w, (i / m.c | 0) * m.h, m.w, m.h, -m.w / 2 - (m.ax || 0), -m.g, m.w, m.h); ctx.restore();
}
function drawMorph(e) {   // 變身動畫：腳底對齊，體型一格一格接近覺醒圖；沒載到就回傳 false，用原圖發抖閃白代替
  const id = e.boss + '_morph', m = META.art[id], im = IMG[id]; if (!im) return false; const [n, A] = morphN(e), u = MORPH - e.at - A[n], k0 = e.d.h / m.b, k = k0 + (AWAKE[e.boss].h * .96 / m.e - k0) * n / (m.n - 1), p = .1 * Math.exp(-u * 9);
  g.scale(-e.face * k * (1 - p), k * (1 + p)); g.translate(rand(-1, 1) * (2 + n), 0); const put = i => g.drawImage(i, n * m.w, 0, m.w, m.h, -m.w / 2, -m.g, m.w, m.h); put(im); if (e.flash > 0) { g.globalAlpha = e.flash / .16 * .9; put(WHITE[id] ||= whiteOf(im)); g.globalAlpha = 1; } return true;
}
// 援軍腳下的血條
// 魔王不在畫面裡：貼著畫面邊畫頭像。箭頭指方向、外圈是血量、旁邊寫名字和距離
const FACEC = {}, safe = { t: 0, top: 130, x: 1e9, y: 1e9 };
function faceOf(id) {
  if (FACEC[id]) return FACEC[id]; const im = IMG[id], p = FACE[id]; if (!im || !p) return null;
  const n = 132, c = document.createElement('canvas'), q = c.getContext('2d'), h = im.naturalHeight || im.height, z = n / 2 / (p[2] * h); c.width = c.height = n; q.imageSmoothingQuality = 'high'; q.drawImage(im, n / 2 - p[0] * h * z, n / 2 - p[1] * h * z, (im.naturalWidth || im.width) * z, h * z); return FACEC[id] = c;
}
// 道具不在畫面裡：道具加白邊＋小箭頭＋幾步。糖果太多不提示；最多三個，寶箱優先，再來是離得近的
const ICO = {}, SHOWIT = 3;
function icoOf(k) {   // 白邊先畫好存起來，每格只要貼一張圖
  if (ICO[k]) return ICO[k]; const A = ART[k]; if (!A) return null; const n = 84, z = 60 / Math.max(A.width, A.height), w = A.width * z, h = A.height * z, c = document.createElement('canvas'), t = document.createElement('canvas'); c.width = c.height = t.width = t.height = n; const q = t.getContext('2d'), p = c.getContext('2d');
  q.drawImage(A, (n - w) / 2, (n - h) / 2, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, n, n); for (let i = 0; i < 16; i++) p.drawImage(t, Math.cos(i / 16 * TAU) * 5, Math.sin(i / 16 * TAU) * 5); p.drawImage(A, (n - w) / 2, (n - h) / 2, w, h); return ICO[k] = c;
}
function itemsAway(cx, cy, k, w, h, L) {   // L＝已經被魔王頭像佔掉的方塊
  const O = []; for (const i of W.items) { if (i.got || i.k === 'candy') continue; const x = (i.x - cx) * k, y = (i.y - 14 - cy) * k; i.sx = x; i.sy = y; if (x < 4 || x > w - 4 || y < 30 || y > h - 4) O.push(i); else i.away = Math.max(0, (i.away || 0) - .2); }
  O.sort((a, b) => (b.k === 'chest') - (a.k === 'chest') || Math.hypot(a.x - W.x, a.y - W.y) - Math.hypot(b.x - W.x, b.y - W.y));
  O.forEach((i, n) => {
    i.away = clamp((i.away || 0) + (n < SHOWIT ? .12 : -.2), 0, 1); const im = icoOf(i.k); if (i.away <= 0 || !im) return; const ox = (W.x - cx) * k, oy = (W.y - 24 - cy) * k, a = Math.atan2(i.sy - oy, i.sx - ox), c = Math.cos(a), s = Math.sin(a), T = Math.min(safe.top - 12, h * .4), M = 38, B = h - 38;
    const t = Math.min(c > 0 ? (w - M - ox) / c : c < 0 ? (M - ox) / c : 1e9, s > 0 ? (B - oy) / s : s < 0 ? (30 - oy) / s : 1e9); let x = clamp(ox + c * t, M, w - M), y = clamp(oy + s * t, T, B); if (x > safe.x + 6 && y > safe.y + 6) { if (h - y < w - x) x = safe.x + 6; else y = safe.y + 6; }
    const side = x < M + 6 || x > w - M - 6, hit = (X, Y) => X < M - 1 || X > w - M + 1 || Y < T - 1 || Y > B + 1 || (X > safe.x + 7 && Y > safe.y + 7) || L.some(p => X + 24 > p[0] && X - 24 < p[1] && Y + 30 > p[2] && Y - 30 < p[3]);   // 跟別的提示擠在一起就沿著邊讓開，先試近的
    const mv = [0, 1, -1, 2, -2, 3, -3, 4, -4].find(q => !hit(x + (side ? 0 : q * 34), y + (side ? q * 34 : 0))); if (mv) { if (side) y += mv * 34; else x += mv * 34; } L.push([x - 24, x + 24, y - 26, y + 26]);
    const A = Math.atan2(i.sy - y, i.sx - x), low = Math.sin(A) > .55; g.save(); g.globalAlpha = i.away; g.translate(x, y); g.lineJoin = 'round'; g.save(); g.rotate(A); const j = 20 + Math.sin(W.t * 7) * 2; g.beginPath(); g.moveTo(j + 11, 0); g.lineTo(j, -7.5); g.quadraticCurveTo(j + 2, 0, j, 7.5); g.closePath(); g.strokeStyle = '#2f1d14'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore();
    g.drawImage(im, -20, -20, 40, 40); const v = `${Math.max(1, Math.round(Math.hypot(i.x - W.x, i.y - W.y) / 10))} 步`; g.font = '900 13px "Noto Sans TC",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#2f1d14'; g.strokeText(v, 0, low ? -23 : 24); g.fillStyle = '#ffcf3d'; g.fillText(v, 0, low ? -23 : 24); g.restore();
  });
}
function drawAway(cx, cy) {   // 這裡的座標是螢幕上的點
  if (W.over || W.morph) return; const w = cw, h = ch, k = w / VW, L = [], BP = [];   // BP＝魔王頭像的位置，L＝已經被佔掉的方塊 [左, 右, 上, 下]
  if ((safe.t -= 1) < 0) { safe.t = 40; const u = $('ult').getBoundingClientRect(), b = $('boss').getBoundingClientRect(), a = $('ally').getBoundingClientRect(); safe.top = Math.max(96, b.bottom, a.bottom) + 58; safe.x = u.width ? u.left - 40 : 1e9; safe.y = u.width ? u.top - 40 : 1e9; }   // 避開上面的血條和右下的大招鈕
  for (const e of W.foes) {
    if (!e.boss || e.gone) { continue; } const bx = (e.x - cx) * k, by = (e.y - e.d.h * .5 - cy) * k, out = bx < 6 || bx > w - 6 || by < 40 || by > h - 6; e.away = clamp((e.away || 0) + (out ? .12 : -.2), 0, 1); if (e.away <= 0) continue;
    const ox = (W.x - cx) * k, oy = (W.y - 24 - cy) * k, a = Math.atan2(by - oy, bx - ox), c = Math.cos(a), s = Math.sin(a), T = Math.min(safe.top, h * .4), t = Math.min(c > 0 ? (w - 52 - ox) / c : c < 0 ? (52 - ox) / c : 1e9, s > 0 ? (h - 56 - oy) / s : s < 0 ? (40 - oy) / s : 1e9);
    let x = clamp(ox + c * t, 52, w - 52), y = clamp(oy + s * t, T, h - 56); if (x > safe.x && y > safe.y) { if (h - y < w - x) x = safe.x; else y = safe.y; }
    for (const p of BP) if (Math.abs(p[0] - x) < 62 && Math.abs(p[1] - y) < 62) { if (x < 60 || x > w - 60) y = p[1] + (p[1] > h / 2 ? -66 : 66); else x = p[0] + (p[0] > w / 2 ? -66 : 66); }   // 兩位魔王同一邊時錯開
    const f = faceOf(e.img || e.boss), hp = clamp(e.hp / e.max, 0, 1), A = Math.atan2(by - y, bx - x), z = 1.12;
    g.save(); g.globalAlpha = e.away; g.translate(x, y); g.scale(z, z); g.lineJoin = 'round';
    g.save(); g.rotate(A); g.beginPath(); const j = 31 + Math.sin(W.t * 7) * 2; g.moveTo(j + 15, 0); g.lineTo(j, -11); g.quadraticCurveTo(j + 3, 0, j, 11); g.closePath(); g.strokeStyle = '#2f1d14'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#ff5a3c'; g.fill(); g.restore();
    const nm = e.d.name, ds = `${Math.max(1, Math.round(Math.hypot(e.x - W.x, e.y - W.y) / 10))} 步`; g.font = '900 13px "Noto Sans TC",system-ui,sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; const bw = Math.max(g.measureText(nm).width, g.measureText(ds).width) + 14, X = x > w / 2 ? -26 - bw : 26; BP.push([x, y]); L.push([x + Math.min(-34, X * z), x + Math.max(34, (X + bw) * z), y - 34, y + 34]);
    g.fillStyle = 'rgba(47,29,20,.86)'; g.beginPath(); g.roundRect(X, -18, bw, 36, 8); g.fill(); const tx = X > 0 ? X + 9 : X + 5; g.fillStyle = '#ffe9b8'; g.fillText(nm, tx, -8); g.fillStyle = '#ffcf3d'; g.fillText(ds, tx, 9);
    const O = (R, c) => { g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fillStyle = c; g.fill(); }; O(28, '#2f1d14'); g.lineWidth = 5; g.strokeStyle = '#5b4038'; g.beginPath(); g.arc(0, 0, 24.5, 0, TAU); g.stroke(); g.strokeStyle = hp > .5 ? '#ff4b38' : '#ffb02e'; g.beginPath(); g.arc(0, 0, 24.5, -TAU / 4, -TAU / 4 + TAU * hp); g.stroke();
    g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.clip(); g.fillStyle = e.woke ? '#c9a0ff' : '#f3c274'; g.fillRect(-20, -20, 40, 40); if (f) g.drawImage(f, -20, -20, 40, 40); g.restore();
  }
  itemsAway(cx, cy, k, w, h, L);
}
// 魔王頭上的名字和紅箭頭，畫在所有東西上面
function drawTags(on) {
  if (W.over || W.morph) return; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = '900 12px "Noto Sans TC",system-ui,sans-serif';
  for (const e of W.foes) if (e.boss && !e.gone && on(e.x, e.y, -10)) { const y = e.y - e.d.h * 1.02 - 17 + Math.sin(W.t * 6) * 2.5, w = g.measureText(e.d.name).width + 14; g.globalAlpha = .95; g.beginPath(); g.roundRect(e.x - w / 2, y - 9, w, 18, 7); g.moveTo(e.x - 9, y + 8); g.lineTo(e.x + 9, y + 8); g.lineTo(e.x, y + 18); g.closePath(); g.lineWidth = 4; g.strokeStyle = '#2f1d14'; g.stroke(); g.fillStyle = e.woke ? '#8a3fe0' : '#d9301f'; g.fill(); g.fillStyle = '#fff'; g.fillText(e.d.name, e.x, y + .5); }
  g.globalAlpha = 1; g.textBaseline = 'alphabetic';
}
function drawAllyHp() {
  for (const A of W.allies) if (alive(A)) { const w = 42, x = A.x - w / 2, y = A.y + 12; g.lineCap = 'round'; for (const [c, z, k] of [['#2f1d14', 10, 1], ['#6b5a4c', 6, 1], [A.hp > .5 ? '#6fd06a' : A.hp > .25 ? '#ffc93d' : '#ff5a3c', 6, A.hp]]) { g.strokeStyle = c; g.lineWidth = z; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * k, y); g.stroke(); } }
}
// 羈絆：兩位之間的線、頭上的標記，還有叫人助陣的倒數圈
function drawBonds() {
  for (const e of W.foes) if (e.boss && !e.gone) {
    const y = e.y - e.d.h - 20; if (e.mate && !e.mate.gone) {
      const [ch, c] = EF[e.ef], o = e.mate; if (W.foes.indexOf(e) < W.foes.indexOf(o)) { const a = e.y - e.d.h * .45, b = o.y - o.d.h * .45; g.save(); g.lineCap = 'round'; for (const [w, k, al] of [[11, c, .35], [5, c, .9], [2, '#fff', .9]]) { g.globalAlpha = al; g.lineWidth = w; g.strokeStyle = k; if (w === 2) { g.setLineDash([10, 14]); g.lineDashOffset = -W.t * 60; } g.beginPath(); g.moveTo(e.x, a); g.quadraticCurveTo((e.x + o.x) / 2, Math.max(a, b) + 24, o.x, b); g.stroke(); } g.restore(); }
      g.fillStyle = c; g.strokeStyle = '#2f1d14'; g.lineWidth = 3; g.beginPath(); g.arc(e.x, y, 13, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#2f1d14'; g.font = '900 17px "Noto Sans TC",system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(ch, e.x, y + 6);
    } else if (e.wait > 0) {
      const im = IMG[e.ally], R = 17, k = e.wait / W.T.wait, low = e.wait < 6; g.save(); g.beginPath(); g.arc(e.x, y - 4, R, 0, TAU); g.fillStyle = '#cfe0c8'; g.fill(); g.clip(); if (im) { const q = im.width * .7; g.drawImage(im, im.width * .15, 0, q, q, e.x - R, y - 4 - R, R * 2, R * 2); } g.restore();
      g.lineWidth = 7; g.strokeStyle = '#2f1d14'; g.beginPath(); g.arc(e.x, y - 4, R + 2, 0, TAU); g.stroke(); g.lineWidth = 4; g.strokeStyle = low && (W.t * 6 | 0) % 2 ? '#fff' : low ? '#ff4a2e' : '#ffd23f'; g.beginPath(); g.arc(e.x, y - 4, R + 2, -TAU / 4, -TAU / 4 + TAU * k); g.stroke();
    }
  }
}
// 十六格動作表（<id>_act）：0～3 攻擊、4～7 走路、8～13 待機、14～15 技能。有這張就全身動作都用它，META 的 f 是每格 [x, y, 寬, 高, 腳下中心 x, y]
// a 是攻擊六格的格號（跟舊的六格攻擊圖合併時才有）；i 是待機小劇場播哪幾格，每格約半秒；沒有 i 就是呼吸
const walkF = t => 4 + (t * 6 & 3), idleF = (m, t) => m.i ? m.i[(t * 1.9 | 0) % m.i.length] : 8 + (t * 4 | 0) % 6;
function actFrame(e, m) {
  if (e.act === 'morph') return 0; if (e.show > 0) return e.show > .45 ? 14 : 15; if (m.a && !(e.cast && e.act !== 'dash')) { const f = atk6(e); if (f >= 0) return m.a[f]; } if (e.act === 'dash') return 2;
  if (e.act === 'walk') { if (e.swing > 0) { const p = 1 - e.swing / SWING; return e.cast ? 15 : p < .65 ? 2 : 3; } return e.still ? idleF(m, e.calm > 0 && e.it ? e.it - e.calm : W.t) : walkF(e.ph / 7); }
  if (e.cast) return e.act === 'hold' || e.act === 'spin2' ? 15 : 14; const p = e.tele ? 1 - e.at / e.tele.T : 1; return p < .25 ? 0 : 1;
}
const allyFrame = (A, m) => A.show > 0 ? A.show > .45 ? 14 : 15 : A.act > 0 && m.a ? m.a[2 + Math.min(3, (1 - A.act / .35) * 4 | 0)] : A.act > 0 ? A.act > .27 ? 1 : A.act > .08 ? 2 : 3 : A.go ? walkF(A.ph / 11) : idleF(m, A.rest);
function drawAct(id, i, h, fl, k_ = '_act', c = g) { const m = META.art[id += k_], k = h / m.b, im = IMG[id], [x, y, w, H, ox, oy] = m.f[i], put = q => c.drawImage(q, x, y, w, H, -ox * k, -oy * k, w * k, H * k); put(im); if (fl) { c.globalAlpha = .5; c.drawImage(WHITE[id + i] ||= whiteOf(im, w, H, x, y), -ox * k, -oy * k, w * k, H * k); c.globalAlpha = 1; } }
// 攻擊動畫（<id>_atk，六格）：蓄力 1～3 格、打出去 4～6 格。回傳第幾格，沒在出招或沒有圖回傳 -1
const atkFrame = e => !IMG[(e.img || e.boss) + '_atk'] || e.act === 'morph' ? -1 : atk6(e);
function atk6(e) {
  if (e.act === 'dash') return 3; if (e.act === 'spin2' || e.act === 'hold') return 3 + (W.t * 7 & 1);
  if (e.act !== 'walk') { const p = e.tele ? 1 - e.at / e.tele.T : 1; return p < .2 ? 0 : p < .55 ? 1 : 2; }
  return e.swing > 0 ? 3 + Math.min(2, (1 - e.swing / SWING) * 3 | 0) : -1;
}
function drawAtk(id, f, h, fl) { const m = META.art[id += '_atk'], k = h / m.b, im = IMG[id], put = i => g.drawImage(i, f * m.w, 0, m.w, m.h, -m.w / 2 * k, -m.g * k, m.w * k, m.h * k); put(im); if (fl) { g.globalAlpha = .5; put(WHITE[id] ||= whiteOf(im)); g.globalAlpha = 1; } }
// 畫面擠不擠：0 很空、1 很滿。越擠招式越淡，道具和魔王的底越明顯
let packed = 0;
const numW = document.createElement('canvas').getContext('2d'), numArt = (n, z) => { if (n.im && n.iS === S) return n.im; const f = `900 ${z}px "Noto Sans TC",system-ui,sans-serif`; numW.font = f; const w = numW.measureText(n.v).width + 8, P = numPad(w * S, (z * 1.5 + 6) * S), q = P.q, x = P.w / S / 2; P.b = Math.round((z * 1.1 + 3) * S); q.scale(S, S); q.font = f; q.textAlign = 'center'; q.lineJoin = 'round'; q.lineWidth = 4; q.strokeStyle = '#2f1d14'; q.strokeText(n.v, x, P.b / S); q.fillStyle = n.c; q.fillText(n.v, x, P.b / S); n.iS = S; return n.im = P; };   // 飄字：描邊很慢，只畫一次
// 小兵先縮到剛好的大小、裁掉空白、左右各一張，閃白的也先疊好。同一張重複貼，滿場小兵才不會卡
let FC = new WeakMap(), fcS = 0; const foeArt = (A, fr, fl, k, left) => {
  if (fcS !== S) { fcS = S; FC = new WeakMap(); } let M = FC.get(A); if (!M) FC.set(A, M = {}); const key = `${fr}${fl}${left}_${k}`; if (M[key]) return M[key];
  const z = k * S, w = Math.ceil(84 * z) + 2, c = document.createElement('canvas'); c.width = c.height = w; const q = c.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; if (left) { q.translate(w, 0); q.scale(-1, 1); } q.drawImage(A.n[fr], 1, 1, 84 * z, 84 * z); if (fl) { q.globalAlpha = .6; q.drawImage(A.w[fr], 1, 1, 84 * z, 84 * z); }
  const d = q.getImageData(0, 0, w, w).data; let x0 = w, x1 = 0, y0 = w, y1 = 0; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const o = document.createElement('canvas'); o.width = Math.max(1, x1 - x0 + 3); o.height = Math.max(1, y1 - y0 + 3); o.getContext('2d').drawImage(c, 1 - x0, 1 - y0); return M[key] = { c: o, x: (x0 - 2) / S - 42 * k, y: (y0 - 2) / S - 76 * k, w: o.width / S, h: o.height / S };
};
let SLA; const slowArt = () => { if (SLA) return SLA; SLA = document.createElement('canvas'); SLA.width = 128; SLA.height = 48; const q = SLA.getContext('2d'); q.scale(4, 4); q.globalAlpha = .4; q.fillStyle = '#7fd4ff'; q.beginPath(); q.ellipse(16, 6, 15, 5, 0, 0, 7); q.fill(); return SLA; };   // 變慢時腳下的藍圈
function drawFoe(e, gh) {   // 魔王一直挨打時最多半秒閃一次白，不然整隻都是白影
  if (!e.boss && !gh && !(e.aim > 0) && !(e.lit > 0)) { const k = e.d.h / 46, q = foeArt(ART.foe[e.d.art || e.type], e.tuck > 0 ? 4 : (e.ph | 0) & 3, e.flash > 0 ? 1 : 0, k, e.face > 0 ? 1 : 0); g.drawImage(q.c, e.x + q.x, e.y + q.y - (e.hy || 0) * k, q.w, q.h);
    if (e.slow > 0) { const c = slowArt(); g.drawImage(c, e.x - 16 * k, e.y - (8 + (e.hy || 0)) * k, 32 * k, 12 * k); } if (e.charm > 0) loopFx('charmed', W.t + e.x, e.x, e.y - 50 * k, 26 * k, 0, 1); else if (e.stun > .3) loopFx('stunned', W.t + e.x, e.x, e.y - 52 * k, 34 * k, 0, 1); return; }
  let fl = e.flash > 0; if (fl && e.boss && e.act !== 'morph') { if (W.t >= (e.fw || 0)) e.fw = W.t + .5; fl = W.t < e.fw - .41; } g.save(); g.translate(e.x + (gh ? gh.dx * gh.t : 0), e.y); if (gh) { const k = gh.t / .45; g.globalAlpha = 1 - k; g.translate(0, -Math.sin(k * 3.14) * 16); g.rotate(gh.dir * k * 1.5); }
  if (e.boss) {
    if (e.act === 'morph' && drawMorph(e)) { g.restore(); return; }
    const id = e.img || e.boss, m = META.art[id], h = e.d.h * (e.pop > 0 ? 1 + e.pop * .6 : 1), w = h * m.w / m.h, wd = e.act !== 'walk' && e.act !== 'dash'; if (e.d.last && !gh && (e.woke || e.hp < e.max * .5)) loopFx('rune', W.t, 0, 14, 190); g.scale(-e.face, 1); if (IMG[id + '_act']) { drawAct(id, gh ? 0 : actFrame(e, META.art[id + '_act']), h, fl); g.restore(); return; } if (e.calm > 0 && !gh && IMG[id + '_calm']) { const n = META.art[id + '_calm'].f.length; drawAct(id, clamp((1 - e.calm / CALM) * n | 0, 0, n - 1), h, fl, '_calm'); g.restore(); return; } const af = gh ? -1 : atkFrame(e); if (af >= 0) { drawAtk(id, af, h, fl); g.restore(); return; } if (e.act === 'dash') g.rotate(-.22); else if (e.calm > 0) { const z = 1 + Math.sin(W.t * 4) * .018; g.scale(2 - z, z); } else if (wd) g.rotate(.1 + Math.sin(e.ph * 5) * .03); else { g.rotate(Math.sin(e.ph) * .045); g.translate(0, -Math.abs(Math.sin(e.ph)) * 5); }
    if (e.act === 'morph') g.translate(rand(-3, 3), 0); const im = IMG[id]; g.drawImage(im, -w / 2, -h, w, h); if (fl) { g.globalAlpha = .5; g.drawImage(WHITE[id] ||= whiteOf(im), -w / 2, -h, w, h); g.globalAlpha = 1; }
  } else { const k = e.d.h / 46; if (e.aim > 0 && !gh) { g.font = '900 24px system-ui,sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#2f1d14'; g.strokeText('！', 0, -e.d.h - 4); g.fillStyle = '#ffd23f'; g.fillText('！', 0, -e.d.h - 4); g.translate(Math.sin(e.aim * 90) * 1.6, 0); } g.scale(-e.face * k, k); if (e.hy) g.translate(0, -e.hy); if (e.lit > 0) { const z = 1 + Math.sin(e.lit * 40) * .07; g.scale(z, z); } const A = ART.foe[e.d.art || e.type]; const fr = e.tuck > 0 ? 4 : (e.ph | 0) & 3; g.drawImage(A.n[fr], -42, -76, 84, 84); if (fl) { const a = g.globalAlpha; g.globalAlpha = a * .6; g.drawImage(A.w[fr], -42, -76, 84, 84); g.globalAlpha = a; } if (e.slow > 0 && !gh) { g.globalAlpha = .4; g.fillStyle = '#7fd4ff'; g.beginPath(); g.ellipse(0, -2, 15, 5, 0, 0, 7); g.fill(); } if (e.charm > 0 && !gh) { g.globalAlpha = 1; loopFx('charmed', W.t + e.x, 0, -50, 26, 0, 1); } else if (e.stun > .3 && !gh) { g.globalAlpha = 1; loopFx('stunned', W.t + e.x, 0, -52, 34, 0, 1); } }
  g.restore();
}
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const pose = () => { const wk = META.art[W.id].walk; let act = 'walk', i = W.moving ? W.walk * (wk.r || 10) / 10 % wk.n : wk.st || wear(W.id) ? -1 : 0; if (wear(W.id) && W.still > .8) { act = 'idle'; i = (W.still - .8) * 1.9; } else if (wk.st && W.still > .8 && IMG[W.id + '_idle']) { act = 'idle'; i = (W.still - .8) * META.idle[W.id].fps % META.idle[W.id].n; } if (W.skillT != null) { act = 'skill'; i = W.skillT / .8 * (META.art[W.id].skill?.n || 2); } else if (W.sw && !W.moving) { act = 'skill'; i = 2; } else if (W.atkT < W.atkD) { act = 'attack'; i = W.atkT / W.atkD * META.art[W.id].attack.n; } return [act, i]; };   // 主角現在的動作和第幾格，影分身跟著做一樣的
function draw() {
  g.setTransform(S, 0, 0, S, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium';
  const cx = W.x - VW / 2 + (W.shake ? rand(-W.shake, W.shake) * .6 : 0), cy = W.y - 24 - VH / 2 + (W.shake ? rand(-W.shake, W.shake) * .6 : 0), T = 512; g.translate(-cx, -cy); packed += (clamp((W.fx.length + W.glows.length + W.shots.length * .5 - 9) / 18, 0, 1) - packed) * .08;
  for (let x = Math.floor(cx / T) * T; x < cx + VW; x += T) for (let y = Math.floor(cy / T) * T; y < cy + VH; y += T) g.drawImage(ART.ground, x, y, T + .6, T + .6);
  const on = (x, y, m = 80) => x > cx - m && x < cx + VW + m && y > cy - m && y < cy + VH + m * 1.6, L = [], TOP = [];
  // 地面層
  dim(1); for (const z of W.zones) { g.globalAlpha = .3; g.fillStyle = '#dfe4ec'; ell(z.x, z.y, z.r); g.fill(); g.globalAlpha = 1; } dim(0);
  const big = f => f.foot && f.n.startsWith('v_'); for (const f of W.fx) if (big(f)) drawFx(f);   // 覺醒大招的大圖鋪在最底下，才不會蓋住主角和還沒落下的提示
  // 大片的招式畫在紅色攻擊提示下面，才不會蓋住危險
  dim(1); if (evo('fire') && MFX.has('fire')) MFX.lib(g, 'flame', W.x, W.y, fireR() * 2.36, W.t / 1.6 % 1, .5); dim(0);
  dim(1); for (const q of W.balls) if (q.E && MFX.has('orb')) MFX.lib(g, 'sphere', q.x, q.y, q.r * 2.95, q.t / q.T, Math.min(1, q.t * 5, (q.T - q.t) * 4)); dim(0);
  dim(1); if (W.rose) MFX.roses(g, W.rose); dim(0);
  for (const q of W.tele) { const L = q.T - q.t; if (L > (q.late || 99)) continue; const k = q.late ? 1 - L / Math.min(q.late, q.T) : q.t / q.T;   // late：連招太多下時，快打到才亮，看得出先後
    g.save(); if (q.k === 'ring') { g.fillStyle = 'rgba(217,60,40,.24)'; ell(q.x, q.y, q.r); g.fill(); g.fillStyle = 'rgba(217,60,40,.38)'; ell(q.x, q.y, q.r * k); g.fill(); } else { g.translate(q.x, q.y); g.rotate(q.a); g.fillStyle = 'rgba(217,60,40,.24)'; g.fillRect(0, -q.w / 2, q.len, q.w); g.fillStyle = 'rgba(217,60,40,.38)'; g.fillRect(0, -q.w / 2, q.len * k, q.w); } g.restore(); }
  for (const z of W.burn) { const a = Math.min(1, z.t * 5, (z.T - z.t) * 2); const E = EL[z.el]; g.globalAlpha = .32 * a; g.fillStyle = E.c; ell(z.x, z.y, z.r); g.fill(); g.globalAlpha = .8 * a; g.lineWidth = 2; g.strokeStyle = '#d93c28'; g.stroke(); g.globalAlpha = a; if (E.burn === 'fire') frameFx('fire', 15 + (z.t * 16 | 0) % 12, z.x, z.y, z.r / 76, z.r / 76 * 2); else loopFx(E.burn, z.t, z.x, z.y + (E.burn === 'sflame' ? 14 : 4), z.r * (E.burn === 'sflame' ? 1.3 : 2), 0, E.burn !== 'sflame'); g.globalAlpha = 1; }
  dim(1); if (W.ultOn === 'shield' && IMG.bell_base) { const u = BELL - W.ultT, r = 145 * Math.min(1, .5 + u * 3), i = IMG.bell_base; g.globalAlpha = .6 * Math.min(1, u * 5, W.ultT * 2.5); g.drawImage(i, W.x - r, W.y - r / KY, r * 2, r * 2 / KY); g.globalAlpha = 1; } dim(0);   // 金鐘腳下的法陣＝傷害範圍
  dim(1); if (W.field) { const F = W.field, a = Math.min(1, F.t * 4, (F.T + .5 - F.t) * 2); g.globalAlpha = .38 * a; g.fillStyle = '#a30d2c'; ell(F.x, F.y, F.r); g.fill(); g.globalAlpha = .8 * a; g.lineWidth = 2.5; g.strokeStyle = '#ff6a5c'; g.stroke();
    for (let i = 0; i < 52; i++) { const q = i * 2.4, u = Math.sqrt((i + .5) / 52), k = clamp((F.t - u * .45) * 5, 0, 1) * (F.cut ? 1 + (F.t - F.T) : 1), z = (26 + i % 3 * 6) * k; if (z < 1) continue; g.globalAlpha = a; const x = F.x + Math.cos(q) * u * F.r * .94 + Math.sin(F.t * 2 + i) * 1.5, y = F.y + Math.sin(q) * u * F.r * .94 / KY; g.drawImage(ART.lily, x - z / 2, y - z * .6, z, z * .875); } g.globalAlpha = 1; } dim(0);
  dim(1); if (W.sw && W.sw.t > SWORD.up) MFX.on('frost') && MFX.sp(g, 'frost', W.x, W.y, W.sw.R + 40, Math.min(.99, (W.sw.t - SWORD.up) / (SWORD.T - SWORD.up)), Math.min(.9, (W.sw.t - SWORD.up) * 3, (SWORD.T - W.sw.t) * 2)); dim(0);
  dim(1); if (evo('well')) MFX.sp(g, 'verd', W.x, W.y + 14, WELL, (W.wellT || 0) / 4 % 1, Math.min(1, (W.wellT || 0) * 3)); for (const q of W.wells) MFX.sp(g, 'ripple', q.x, q.y, q.r, q.t / 2 % 1, Math.min(1, q.t * 5, (q.T - q.t) * 3)); for (const q of W.glows) if (LOW.has(q.k)) MFX.burst(g, q); dim(0);   // 地上的特效：泉水、塵土、法陣
  dim(1); if (evo('star')) MFX.sky(g, cx, cy, VW, VH, W.t); dim(0);   // 星河墜落：地面暗成夜空，人物和敵人不變暗
  dim(1); if (W.net) MFX.net(g, W.net.x, W.net.y, W.net.t, W.net.T); dim(0);
  dim(1); for (const q of W.pois) { if (q.E) { if (!(q.s & 1)) MFX.fog(g, q.x, q.y, q.r, q.t, q.T, q.s >> 1); continue; } const a = Math.min(1, q.t * 5, (q.T - q.t) * 2); g.globalAlpha = .28 * a; g.fillStyle = '#7fc02a'; ell(q.x, q.y, q.r); g.fill(); g.globalAlpha = .8 * a; loopFx('puddle', q.t, q.x, q.y + 3, q.r * 1.9, 0, 1); } g.globalAlpha = 1; dim(0);
  dim(1); for (const q of W.traps) { if (q.E) { MFX[MFX.has('trap') ? 'mark' : 'trap'](g, q.x, q.y, q.t, Math.min(1, (8 - q.t) * 2)); continue; } const k = Math.min(1, q.t / .35); g.globalAlpha = Math.min(1, (8 - q.t) * 2); g.fillStyle = 'rgba(47,29,20,.55)'; ell(q.x, q.y, 20 * k); g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#2f1d14'; for (const [x, y] of [[-10, -1], [0, -5], [10, -1], [-5, 5], [6, 5]]) { g.fillStyle = '#e9eef2'; g.beginPath(); g.moveTo(q.x + x - 4, q.y + y); g.lineTo(q.x + x, q.y + y - 13 * k); g.lineTo(q.x + x + 4, q.y + y); g.closePath(); g.fill(); g.stroke(); } } g.globalAlpha = 1; dim(0);
  dim(1); for (const q of W.holes) MFX.hole(g, q.x, q.y, q.r * (q.E ? 1.12 : 1.25), q.t, q.T, q.E); dim(0);
  dim(1); for (const q of W.balls) { if (q.E && MFX.has('orb')) continue; const a = Math.min(1, q.t * 5, (q.T - q.t) * 4); g.globalAlpha = .2 * a; g.fillStyle = '#5a8cff'; ell(q.x, q.y, q.r); g.fill(); g.globalAlpha = .7 * a; g.lineWidth = 2; g.strokeStyle = '#cfe4ff'; g.stroke(); } g.globalAlpha = 1; dim(0);
  dim(1); if (lvl('fire') && !(evo('fire') && MFX.has('fire'))) { const r = fireR(); g.fillStyle = 'rgba(240,110,30,.16)'; ell(W.x, W.y, r); g.fill(); frameFx('fire', 15 + (W.t * 16 | 0) % 12, W.x, W.y, r / 76, r / 76 * 2); } dim(0);
  dim(1); for (const q of W.rays) if (q.E && !MFX.has('beam')) MFX.wake(g, W.x, W.y - 8, rayA(q), q.t / q.T, Math.min(1, (q.T - q.t) * 7), BEAM); dim(0);
  for (const f of W.fx) if (f.foot && !big(f)) drawFx(f); const UL = W.ultOn && HFX[W.id].loop, uloop = () => { const [n, w, up, , back] = UL; if (back) { g.save(); g.translate(W.x - W.face * 26, W.y - up); g.scale(-W.face, 1); loopFx(n, W.t, 0, 0, w); g.restore(); } else loopFx(n, W.t, W.x, W.y - up, w, 0, n === 'sunburst'); }; if (UL && !UL[3]) { dim(1); uloop(); dim(0); }
  for (const q of W.gems) if (on(q.x, q.y, 20)) { const b = q.f ? 0 : Math.sin(W.t * 4 + q.x) * 1.5; g.drawImage(ART.gem[q.v >= 5 ? 2 : q.v >= 2 ? 1 : 0], q.x - 6, q.y - 13 + b, 12, 14.7); }
  if (W.morph) { const k = Math.min(1, (MORPH - W.morph.at) * 3); g.globalAlpha = .5 * k; g.fillStyle = '#1a0510'; g.fillRect(cx - 20, cy - 20, VW + 40, VH + 40); g.globalAlpha = 1; }
  // 依前後排序
  const C = 230; for (let i = Math.floor(cx / C) - 1; i * C < cx + VW + C; i++) for (let j = Math.floor(cy / C) - 1; j * C < cy + VH + C; j++) { const h = hash(i, j); if (h > .42) continue; const d = ART.deco[[0, 1, 1, 3, 0, 1, 2][h * 1000 % 7 | 0]], x = (i + hash(j, i + 9)) * C, y = (j + hash(i + 5, j)) * C; L.push([y, () => { shadow(x, y, d.w * .5); g.drawImage(d.c, x - d.w / 2, y - d.h + 6, d.w, d.h); }]); }
  for (const e of W.foes) if (on(e.x, e.y, 90)) { shadow(e.x, e.y, e.boss ? e.r * 1.5 : e.r * 1.35); (e.boss ? TOP : L).push([e.y, e.ice > W.t ? () => { drawFoe(e); const h = e.d.h * 1.12, w = h * .86; g.drawImage(ART.iceb, e.x - w / 2, e.y - h + 5, w, h); } : () => drawFoe(e)]); }
  if (packed > .05) for (const e of W.foes) if (e.boss && on(e.x, e.y, 90)) TOP.push([e.y - .5, () => { const h = e.d.h; g.globalAlpha = packed * .75; g.drawImage(ART.shadow, e.x - h * .62, e.y - h * 1.12, h * 1.24, h * 1.25); g.globalAlpha = 1; }]);
  for (const d of W.dead) if (d.ko) { if (on(d.x, d.y, 120)) { shadow(d.x, d.y, d.h * .3); TOP.push([d.y - 2e6, () => drawKo(d.ko, d.t, d.x, d.y, d.h, d.face, W.over === 'win' ? 1 : Math.min(1, (d.T - d.t) * 2.5))]); } } else L.push([d.e.y, () => drawFoe(d.e, d)]);
  for (const q of W.born) if (q.k) L.push([q.y, () => { const A = ART.foe[q.type], z = q.t < .45 ? 1 - q.t / .45 : 0; shadow(q.x, q.y, 14); g.save(); g.translate(q.x + (z ? rand(-2, 2) : 0), q.y); g.rotate((1 - z) * 1.45 * q.face); g.drawImage(A.n[0], -44, -79, 88, 88); g.restore(); }]);   // 倒在地上的骷髏兵
  for (const i of W.items) if (on(i.x, i.y, i.k === 'chest' ? 120 : 80) && (!i.T || i.T - i.t > 4 || (i.t * 6 | 0) % 2)) TOP.push([i.y - 3e6, () => { const b = Math.sin(W.t * 4) * 3, w = i.k === 'chest' ? 52 : 34, h = i.k === 'chest' ? 46 : 34; g.save(); g.globalAlpha = .5 + Math.sin(W.t * 5) * .15; g.drawImage(ART.orb, i.x - 32, i.y - 44, 64, 64); g.restore(); if (i.T) { const z = 1 + Math.sin(W.t * 5) * .08; g.globalAlpha = .3; g.fillStyle = TOYS[i.k].c; ell(i.x, i.y, 26 * z); g.fill(); g.globalAlpha = 1; g.lineWidth = 3; g.strokeStyle = TOYS[i.k].c; g.stroke(); } if (i.k === 'chest') loopFx('beam', W.t, i.x, i.y + 6, 62); shadow(i.x, i.y, 18); if (packed > .05) { const r = w * .56, y = i.y - h / 2 + b; g.globalAlpha = packed; for (const [q, c] of [[r + 4, '#2f1d14'], [r + 2.4, i.k === 'chest' ? '#ffb01e' : '#ffd84a'], [r, '#fff8e6']]) { g.fillStyle = c; g.beginPath(); g.arc(i.x, y, q, 0, TAU); g.fill(); } g.globalAlpha = 1; } g.drawImage(ART[i.k], i.x - w / 2, i.y - h + b, w, h); }]);   // 畫在招式上面；擠的時候墊一個亮底圓牌
  for (const A of W.allies) if (alive(A)) { shadow(A.x, A.y, 19); TOP.push([A.y - 1e6, () => { const m = META.art[A.id], h = 72, w = h * m.w / m.h, k = A.act; g.save(); if (A.inv > 0 && A.inv < .5 && A.flash > 0) g.globalAlpha = .5; g.translate(A.x, A.y); g.scale(-A.face, 1); if (IMG[A.id + '_act']) { drawAct(A.id, allyFrame(A, META.art[A.id + '_act']), h); g.restore(); return; } if (k > 0 && IMG[A.id + '_atk']) { drawAtk(A.id, 2 + Math.min(3, (1 - k / .35) * 4 | 0), h); g.restore(); return; } g.rotate(k > 0 ? -.35 * Math.sin(k * 9) : Math.sin(A.ph) * .05); g.translate(k > 0 ? -8 * Math.sin(k * 9) : 0, A.go ? -Math.abs(Math.sin(A.ph)) * 5 : 0); if (IMG[A.id]) g.drawImage(IMG[A.id], -w / 2, -h, w, h); g.restore(); }]); }
  if (W.twins.length) { const [act, i] = pose(); for (const C of W.twins) TOP.push([C.y - 1e6 - 1, () => { dim(1); shadow(C.x, C.y, W.H.size * .36); g.globalAlpha = .62 * clamp((C.b || 0) * 4, .15, 1); drawHero(g, W.id, act, i, C.x, C.y, W.H.size * .94, C.face, false); g.globalAlpha = 1; dim(0); }]); }
  TOP.push([W.y, () => {
    shadow(W.x, W.y, W.H.size * .42); if (W.chili > 0 && (W.chili > 1.5 || (W.chili * 8 | 0) % 2)) { const r = W.H.size * .58, z = W.H.size * 1.5; g.globalAlpha = .75; g.drawImage(ART.orb, W.x - z / 2, W.y - W.H.size * .45 - z / 2, z, z); g.globalAlpha = .3; g.fillStyle = '#ff5a1f'; ell(W.x, W.y, r); g.fill(); g.globalAlpha = 1; g.lineWidth = 5; g.strokeStyle = '#ff7a1f'; g.beginPath(); g.ellipse(W.x, W.y, r, r / KY, 0, -TAU / 4, -TAU / 4 + TAU * W.chili / TOY.chili); g.stroke(); } const [act, i] = pose();
    const y = W.y - (!W.moving && act === 'walk' ? 0 : 0); if (W.over === 'lose' && W.overK > 2) { drawKo(W.overH, W.overK - W.overT, W.x, y, W.H.size, W.face); return; } g.save(); if (W.over === 'lose') { g.translate(W.x, W.y); g.rotate(Math.min(1.4, (1.1 - W.overT) * 3)); g.translate(-W.x, -W.y); } else if (W.inv > 0 && W.inv < .35 && !W.god) g.globalAlpha = (W.t * 24 | 0) % 2 ? .45 : 1;
    drawHero(g, W.id, act, i, W.x, y, W.H.size * (!W.moving && act === 'walk' ? 1 + Math.sin(performance.now() / 260) * .012 : 1), W.face, W.flash > 0); g.restore();
  }]);
  L.sort((a, b) => a[0] - b[0]); for (const q of L) q[1]();   // 小兵、道具、草木先畫；援軍、魔王、主角等招式特效畫完才畫（TOP），才不會被蓋住
  dim(1); if (W.field?.cut) { const F = W.field, k = clamp((F.t - F.T) / .4, 0, 1), a0 = -.6 + (1 - (1 - k) ** 2) * TAU * 1.05; g.save(); g.translate(F.x, F.y - 14); g.scale(1, 1 / KY); g.lineCap = 'round';   // 收割：紅色刀光繞花海一圈，刀頭粗、尾巴細
    for (const [w, c] of [[30, '#7d1022'], [20, '#ff4a3c'], [8, '#fff0e0']]) { g.strokeStyle = c; for (let i = 0; i < 9; i++) { g.globalAlpha = (1 - k) * (1 - i / 10); g.lineWidth = w * (1 - i / 10); g.beginPath(); g.arc(0, 0, F.r * .84, a0 - (i + 1) * .2, a0 - i * .2 + .02); g.stroke(); } } g.restore(); g.globalAlpha = 1; } dim(0);
  dim(1); for (const q of W.lily) { const k = clamp((q.t - .06) / .44, 0, 1), z = q.r * 2 * (.3 + .75 * (1 - (1 - k) ** 3)); g.globalAlpha = Math.min(1, (1 - k) * 1.8); g.drawImage(ART.lily, q.x - z / 2, q.y - 10 - z * .44, z, z * .875); } g.globalAlpha = 1; dim(0);
  for (const p of W.puffs) { const k = p.t / p.T; if (p.print) { g.globalAlpha = (1 - k) * .75; const z = p.r * (k < .15 ? 1.5 - k * 3.3 : 1); g.drawImage(ART.pawprint, p.x - z, p.y - z / KY, z * 2, z * 2 / KY); continue; } g.globalAlpha = (1 - k) * (p.k ? .55 : .6); if (p.k) { g.fillStyle = p.k; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - k * .6), 0, 7); g.fill(); } else g.drawImage(ART.smoke, p.x - p.r * (1 + k), p.y - p.r * (1 + k), p.r * 2 * (1 + k), p.r * 2 * (1 + k)); } g.globalAlpha = 1;
  dim(1); for (const s of W.shots) { if (s.V) g.globalAlpha = Math.min(1, (s.life - s.t) * 9); if (s.k === 'orb') { const r = s.r * 1.75; g.drawImage(ART.orb, s.x - r, s.y - r, r * 2, r * 2); } else if (s.k === 'paw' || s.k === 'cup') { const r = s.r * 1.35; g.save(); g.translate(s.x, s.y); g.rotate(s.k === 'cup' ? s.t * 13 : Math.atan2(s.vy, s.vx) + 1.57); g.drawImage(ART[s.k], -r, -r * (s.k === 'cup' ? 1.27 : 1), r * 2, r * 2 * (s.k === 'cup' ? 1.27 : 1)); g.restore(); } else if (s.k === 'volt') MFX.arrow(g, s.x, s.y, Math.atan2(s.vy, s.vx), s.z, s.t); else if (s.k === 'arrow') frameFx('arrow', s.t * 20 | 0, s.x, s.y, .8, .95, Math.atan2(s.vy, s.vx)); else if (s.k === 'bird') loopFx('fireball', s.t, s.x, s.y, 96, Math.atan2(s.vy, s.vx)); else if (s.k === 'wave') { const L = s.vx < 0 ? -1 : 1, z = s.r * 2.6 / 96, a = Math.min(1, (s.life - s.t) * 5); g.globalAlpha = a; frameFx('wave', 5 + (s.t * 14 | 0) % 10, s.x, s.y + s.r * .55, z * L, z * 1.15, Math.atan2(s.vy, s.vx * L) * L * .5); g.globalAlpha = 1; } else if (s.k === 'qi') { if (MFX.on('qi')) MFX.sp(g, 'qi', s.x, s.y, s.r * 1.25, .5, Math.min(1, s.t * 12, (s.life - s.t) * 6), 1, Math.atan2(s.vy, s.vx)); else frameFx('slash', 3, s.x, s.y, s.r / 40, s.r / 40, Math.atan2(s.vy, s.vx)); } else if (s.k === 'knife') MFX.knife(g, s.x, s.y, Math.atan2(s.vy, s.vx), s.E); else if (s.k === 'rock') MFX.rock(g, s.x, s.y, s.r, s.t, s.vx < 0 ? -1 : 1, Math.min(1, (s.life - s.t) * 5)); else if (s.k === 'sickle') drawSick(s.E ? 'reaper' : 'silver', s.x, s.y, s.r, s.t); else if (s.k === 'lance') loopFx('lance', s.t, s.x, s.y, 82, Math.atan2(s.vy, s.vx)); else if (s.lib && MFX.has('spin')) MFX.lib(g, 'tornado', s.x, s.y + 12, 190, s.t % 1, Math.min(1, (s.life - s.t) * 5)); else frameFx('tornado', s.t * 30 | 0, s.x, s.y + 10, .95, .95); if (s.V) g.globalAlpha = 1; } dim(0);
  dim(1); for (const q of W.balls) { if (q.E && MFX.has('orb')) continue; g.globalAlpha = Math.min(1, q.t * 5, (q.T - q.t) * 4); loopFx('plasma', q.t, q.x, q.y - 8, q.r * 1.7, 0, 1); } g.globalAlpha = 1; dim(0);
  for (const q of W.heals) { const k = q.t / .7; g.globalAlpha = 1 - k; g.strokeStyle = '#7dff9a'; g.lineWidth = 6; g.beginPath(); g.ellipse(q.x, q.y, 120 * k, 120 * k / KY, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
  dim(1); for (const q of W.rays) { const a = rayA(q), k = Math.min(1, q.t * 14, (q.T - q.t) * 7); if (q.E && MFX.has('beam')) MFX.ray(g, W.x, W.y - 12, a, k, W.t, BEAM); else MFX.beam(g, W.x, W.y - 12, a, q.w, k, W.t, BEAM, q.E); } dim(0);
  dim(1); for (const q of W.drops) {
    if (q.star) { const k = 1 - q.t / q.T; MFX.star(g, q.x + k * 90, q.y - 8 - k * 190, q.r / (q.E ? 32 : 36), q.t, q.E); }
    if (q.hide) continue; const k = q.t / q.T, A = ART[q.art], lob = q.h < 100, x = q.x0 + (q.x - q.x0) * k, y = q.y0 + (q.y - q.y0) * k - (lob ? Math.sin(k * 3.14) * q.h : q.h * (1 - k * k)), w = q.size, h = w * A.height / A.width; g.globalAlpha = .2 + k * .3; g.fillStyle = '#2f1d14'; ell(q.x, q.y, (q.big ? 120 : q.r * .6) * k); g.fill(); g.globalAlpha = 1; g.save(); g.translate(x, y - (lob ? 0 : h * .45)); if (!q.big) g.rotate(k * 7); g.drawImage(A, -w / 2, -h / 2, w, h); g.restore(); } dim(0);
  dim(1); for (const q of W.drops) if (q.fire && q.E) { const k = 1 - q.t / q.T; loopFx('fireball', q.t, q.x + k * 40, q.y - 10 - k * 180, 64, 1.8); } for (const q of W.oxen) MFX.ox(g, q.x, q.y, Math.cos(q.a) < 0 ? -1 : 1, q.t); for (const q of W.drags) MFX.dragon(g, q); dim(0);
  dim(1); if (lvl('wheel')) wheels(lvl('wheel')).forEach(([x, y], i) => MFX.wheel(g, x, y, !evo('wheel') ? 'wind' : i < 6 ? 'in' : 'out', W.t)); dim(0);
  dim(1); for (const q of W.pois) if (q.E && q.s & 1) MFX.spore(g, q.x, q.y, q.r, q.t, q.T, q.s); dim(0);
  dim(1); g.globalAlpha = 1 - packed * .5; for (const q of W.glows) if (!LOW.has(q.k)) MFX.burst(g, q); g.globalAlpha = 1; dim(0);
  dim(1); if (!evo('seal')) for (const q of W.tags) if (MFX.on('hex')) MFX.sp(g, 'hex', q.x, q.y + 6, q.r, q.t / q.T * .68, .9); dim(0);
  dim(1); for (const q of W.tags) MFX.tag(g, q.x, q.y - (q.e.gone ? 14 : q.e.boss ? q.e.d.h * .55 : 34), q.t, q.T); for (const q of W.lamps) MFX.lamp(g, q); g.globalAlpha = 1; dim(0);
  if (W.sw && IMG.sword) { const q = W.sw, S = SWORD, I = IMG[`sword_${wear('wen')}`] || IMG.sword, z = S.L / I.width, one = (x, y, r, a) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(r); g.scale(z, z * (Math.cos(r) < -.01 ? -1 : 1)); g.drawImage(I, -I.width / 2, -I.height * .28); g.restore(); }, ring = front => { dim(1); for (let i = 0; i < S.n; i++) { const p = swordAt(q, i); if (p.front === front) one(p.x, p.y, p.r, p.al); } g.globalAlpha = 1; dim(0); };
    if (q.t > S.up * .55 && q.t < S.up + .15) { const k = (q.t - S.up * .55) / (S.up * .45 + .15); dim(1); one(W.x + W.face * 30, W.y - 86 - k * k * 260, -TAU / 4, 1 - k * .4); g.globalAlpha = 1; dim(0); }
    if (q.t > S.up) { ring(false); TOP.push([W.y + 1, () => ring(true)]); } }   // 後半圈在主角後面、前半圈在前面，才像真的繞著身體
  dim(1); if (W.ultOn === 'storm') { const r = 122 * Math.min(1, (6 - W.ultT) * 3); for (let i = 0; i < 12; i++) { const o = i % 2, a = W.t * (o ? -5 : 6) + i / 6 * TAU, z = r * (o ? .62 : 1); g.drawImage(ART.cheese, W.x + Math.cos(a) * z - 19, W.y - 22 + Math.sin(a) * z / KY - 17, 38, 34); } } dim(0);
  dim(1); if (UL && UL[3]) { g.globalAlpha = .85; uloop(); g.globalAlpha = 1; } dim(0);
  dim(1); if (W.ultOn === 'shield') {   // 金鐘罩：從上面罩下來，快結束時淡掉；每次震傷敵人跟著亮一下
    const u = BELL - W.ultT, a = Math.min(1, u * 6, W.ultT * 2.5), k = Math.min(1, u * 5), z = W.H.size / 205 * (1 + Math.sin(u * 18) * .012); if (IMG.bell) { g.globalAlpha = a * (.78 + .22 * Math.max(0, W.ultTick / .35)); g.drawImage(IMG.bell, W.x - 150 * z, W.y - 291 * z + 8 - (1 - k) * (1 - k) * 120, 300 * z, 340 * z); g.globalAlpha = 1; }
    else { g.globalAlpha = .3 * a; g.fillStyle = '#ffe9a0'; g.beginPath(); g.ellipse(W.x, W.y - 40, 52, 62, 0, 0, 7); g.fill(); g.globalAlpha = .9 * a; g.lineWidth = 3; g.strokeStyle = '#ffd75e'; g.stroke(); g.globalAlpha = 1; }
  } dim(0);
  for (const f of W.fx) if (!f.foot) drawFx(f);
  // 攻擊提示的邊框畫在招式上面；壓到火海或風火輪的那一段換成深紫，紅框才不會融進火裡
  const edge = (c, w, f) => { for (const q of W.tele) { if (q.T - q.t > (q.late || 99)) continue; g.save(); g.lineJoin = 'round'; if (q.k === 'ring') ell(q.x, q.y, q.r); else { g.translate(q.x, q.y); g.rotate(q.a); g.beginPath(); g.rect(0, -q.w / 2, q.len, q.w); } if (f) { g.fillStyle = f; g.fill(); } g.lineWidth = w; g.strokeStyle = c; g.stroke(); g.restore(); } };
  const hot = Math.max(lvl('fire') ? fireR() * 1.12 : 0, evo('wheel') ? 184 : 0);
  if (W.tele.length) { edge('#d93c28', 3); if (hot) { g.save(); ell(W.x, W.y, hot); g.clip(); edge('#6a0f4a', 4, 'rgba(90,10,70,.22)'); g.restore(); } }
  dim(1); for (const z of W.zones) { const a = Math.min(1, z.t * 4, (z.T - z.t) * 2); for (let i = 0; i < 26; i++) { const q = i * 2.4 + z.t * .25, r = z.r * Math.sqrt((i + .5) / 26) * Math.min(1, z.t * 3), R = 48 + (i % 4) * 9; g.globalAlpha = a * .5; g.drawImage(ART.smoke, z.x + Math.cos(q) * r - R, z.y - 16 + Math.sin(q) * r / KY + Math.sin(z.t * 2 + i) * 5 - R, R * 2, R * 2); } g.globalAlpha = 1; } dim(0);
  const nums = low => { g.textAlign = 'center'; g.lineJoin = 'round'; for (const n of W.nums) if (!n.cs && low === (typeof n.v === 'number')) { const k = n.t / .7, z = n.big ? 21 : 15; g.globalAlpha = k > .6 ? (1 - k) / .4 : 1; const q = numArt(n, z), u = n.t < .08 ? 1.35 : 1; g.drawImage(q.c, 0, 0, q.w, q.h, n.x - q.w / S / 2 * u, n.y - k * 26 - q.b / S * u, q.w / S * u, q.h / S * u); } g.globalAlpha = 1; if (low) for (const n of W.nums) if (n.cs) drawCrit(n.cs, n, n.t); };   // 打在敵人身上的數字畫在人物下面，扣血、補血和文字才在最上面
  nums(true);
  TOP.sort((a, b) => a[0] - b[0]); for (const q of TOP) q[1]();
  for (const e of W.foes) if (e.lily > W.t && !e.gone && on(e.x, e.y, 40)) { const z = e.boss ? 34 : 21; g.drawImage(ART.lily, e.x + (e.boss ? e.r * .9 : 0) - z / 2, e.y - e.d.h * (e.boss ? .55 : 1) - z * .8, z, z * .875); }
  const web = (x, y, r) => { for (const [w, c] of [[4, '#2f1d14'], [1.8, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < 4; i++) { const u = i * Math.PI / 4, p = Math.cos(u) * r, q = Math.sin(u) * r; g.moveTo(x - p, y - q); g.lineTo(x + p, y + q); } for (const k of [.45, .85]) for (let i = 0; i < 9; i++) { const u = i * Math.PI / 4; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(u) * r * k, y + Math.sin(u) * r * k); } g.stroke(); } };
  if (W.web > 0) web(W.x, W.y - 12, 24);
  for (const s of W.bad) { const a = Math.atan2(s.vy, s.vx); if (s.k === 'web') { g.fillStyle = 'rgba(255,59,31,.5)'; g.beginPath(); g.arc(s.x, s.y, s.r + 7, 0, 7); g.fill(); web(s.x, s.y, s.r + 4); } else if (s.k === 'spit') { const z = s.r + Math.sin(s.t * 12); for (const [r, c] of [[z + 5, 'rgba(255,59,31,.5)'], [z + 2, '#2f1d14'], [z, '#b05fd0'], [z * .4, '#f0c8ff']]) { g.fillStyle = c; g.beginPath(); g.arc(s.x, s.y, r, 0, 7); g.fill(); } } else if (EL[s.k]) { const E = EL[s.k]; g.globalAlpha = .5; g.fillStyle = '#ff3b1f'; g.beginPath(); g.arc(s.x, s.y, s.r + 5, 0, 7); g.fill(); g.globalAlpha = 1; loopFx(E.b, s.t, s.x, s.y, E.w, E.dir ? a : 0, !E.dir); } else { g.save(); g.translate(s.x, s.y); g.rotate(a); g.lineCap = 'round'; g.strokeStyle = '#2f1d14'; g.lineWidth = 5; g.beginPath(); g.moveTo(-12, 0); g.lineTo(9, 0); g.stroke(); g.strokeStyle = '#ffd9a0'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#ff5a3c'; g.beginPath(); g.moveTo(13, 0); g.lineTo(5, -4.5); g.lineTo(5, 4.5); g.fill(); g.restore(); } }
  drawAllyHp();
  if (W.allyT > 0) for (const A of W.allies) if (alive(A)) g.drawImage(ART.heart, A.x - 9, A.y - 92 + Math.sin(W.t * 7 + A.x) * 3, 18, 18);
  drawBonds(); drawGod();
  nums(false); drawTags(on);
  g.setTransform(Q, 0, 0, Q, 0, 0); drawAway(cx, cy); if (stick.on) { g.globalAlpha = .35; g.fillStyle = '#2f1d14'; g.beginPath(); g.arc(stick.x, stick.y, 50, 0, 7); g.fill(); g.globalAlpha = .85; g.fillStyle = '#f7f1e3'; g.beginPath(); g.arc(stick.x + stick.mx * 44, stick.y + stick.my * 44, 22, 0, 7); g.fill(); g.globalAlpha = 1; }
  if (W.hp < W.max * .3 && !W.over) { const w = innerWidth, h = innerHeight, q = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .42, w / 2, h / 2, Math.hypot(w, h) * .55); q.addColorStop(0, 'rgba(190,30,20,0)'); q.addColorStop(1, `rgba(190,30,20,${.38 + Math.sin(W.t * 6) * .1})`); g.fillStyle = q; g.fillRect(0, 0, w, h); }
}
let hudKey = '';
// 魔王血條：場上每一位都有一條，最早放主要那位；人多就分兩排
function bossHud() {
  const a = W.boss, L = W.foes.filter(f => f.boss && !f.gone).sort((p, q) => (q === a) - (p === a)).slice(0, 6), box = $('boss'); box.hidden = !L.length; if (!L.length) return;
  while (box.children.length < L.length) box.append(el('div', '', '', el('b'), el('div', 'bar', '', el('i')))); if (box.dataset.n !== String(L.length)) box.dataset.n = L.length;
  [...box.children].forEach((q, i) => { const e = L[i]; q.hidden = !e; if (!e) return; const n = e.d.name + (e.ef ? `・${EF[e.ef][0]}` : ''); if (q.children[0].textContent !== n) q.children[0].textContent = n; q.classList.toggle('awk', !!e.woke && e.act !== 'morph'); q.querySelector('i').style.transform = `scaleX(${Math.max(0, e.hp / e.max)})`; });
}
function hud(force) {
  $('xp').style.transform = `scaleX(${clamp(W.xp / xpNeed(W.lv), 0, 1)})`; $('hp').style.transform = `scaleX(${W.hp / W.max})`; $('ult').style.setProperty('--p', W.ult * 360 + 'deg'); $('ult').classList.toggle('full', W.ult >= 1);
  const xpP = Math.floor(clamp(W.xp / xpNeed(W.lv), 0, 1) * 100), k = [W.lv, xpP, Math.ceil(W.hp), W.t | 0, W.kills, W.boss?.boss, W.boss?.woke && !W.morph].join(); if (k !== hudKey || force) { hudKey = k; if (+$('lv').textContent < W.lv && W.lv > 1) { $('lvB').classList.remove('up'); void $('lvB').offsetWidth; $('lvB').classList.add('up'); } $('lv').textContent = W.lv; $('xpT').textContent = `經驗 ${xpP}%`; $('hpT').textContent = `${Math.min(Math.ceil(W.hp), Math.round(W.max))}／${Math.round(W.max)}`; $('time').textContent = mmss(W.t); $('kills').textContent = W.endless ? `${num(scoreOf(W))} 分` : W.kills; $('nowSt').textContent = W.endless ? `第 ${W.endless.w + 1} 波` : `第 ${W.si + 1} 關`; }
  bossHud(); [...$('ally').children].forEach((s, i) => { const A = W.allies[i]; if (!A) return; const out = !alive(A), c = 'al' + (out ? ' out' : A.hp <= .25 ? ' low' : A.hp <= .5 ? ' mid' : ''); if (s.className !== c) s.className = c; s.querySelector('i').style.transform = `scaleX(${out ? 1 - A.down / ALLY.back : A.hp})`; });   // 倒下時橫條變灰，慢慢跑滿就回來
  if (force) $('own').replaceChildren(...Object.keys(W.up).filter(k => !UPS[k].ally).map(k => { const s = document.createElement('span'); s.className = 'own'; const n = document.createElement('em'); n.textContent = lvl(k); s.append(icon(k), n); s.title = evo(k) ? EVO[k].name : nameOf(k); return s; }));
  // 援軍放右上，暫停鍵下面：頭像、等級、血條
  if (force) $('ally').replaceChildren(...W.allies.map(A => { const s = document.createElement('span'), n = document.createElement('em'), b = document.createElement('div'); s.className = 'al'; n.textContent = lvl(A.k); b.className = 'bar'; b.append(document.createElement('i')); s.append(icon(A.k), n, b); s.title = nameOf(A.k); return s; }));
}

/* ── 操作 ── */
const stick = { on: false, id: 0, x: 0, y: 0, mx: 0, my: 0 }, keys = {};
cv.addEventListener('pointerdown', e => { if (mode !== 'play' || stick.on) return; audioOn(); stick.on = true; stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.mx = stick.my = 0; try { cv.setPointerCapture(e.pointerId); } catch {} });
addEventListener('pointermove', e => { if (!stick.on || e.pointerId !== stick.id) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy); if (d > 62) { stick.x += dx / d * (d - 62); stick.y += dy / d * (d - 62); dx = dx / d * 62; dy = dy / d * 62; } stick.mx = clamp(dx / 44, -1, 1); stick.my = clamp(dy / 44, -1, 1); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId === stick.id) stick.on = false; });
addEventListener('keydown', e => { keys[e.code] = true; if (mode === 'play') { if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (e.code === 'Space') castUlt(); if (e.code === 'Escape' || e.code === 'KeyP') pause(); } else if (mode === 'pick' && $('book').hidden && /^Digit[123]$/.test(e.code)) $('cards').children[e.code[5] - 1]?.click(); else if (mode === 'pause' && e.code === 'Escape') { if (!$('book').hidden) $('book').hidden = true; else if ($('snd').hidden) resume(); else $('snd').hidden = true; } });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; stick.on = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); ac?.suspend().catch(() => {}); } else if (ac) audioOn(); });
document.addEventListener('click', audioOn, true);   // 瀏覽器規定要先點一下畫面才能出聲，所以首頁音樂從第一次點擊開始；從 LINE 切回來沒聲音時也靠這個接回 document.addEventListener('contextmenu', e => { if (!e.target.closest?.('textarea,input')) e.preventDefault(); });
function input() { if (stick.on) return [stick.mx, stick.my]; const x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0); return [x, y]; }
function pause() { if (mode !== 'play') return; mode = 'pause'; stick.on = false; const L = Object.keys(EVO).filter(lvl);
  $('evoL').replaceChildren(...L.map(k => { const E = EVO[k], d = document.createElement('div'), t = document.createElement('span'), done = evo(k); t.textContent = done ? '已合體' : `${UPS[k].name} ${lvl(k)}／5${lvl(k) > 4 ? ' ✓' : ''}＋${UPS[E.need].name}${lvl(E.need) ? ' ✓' : ''}`; d.append(Object.assign(document.createElement('b'), { textContent: E.name }), t); d.className = done || evoReady(k) ? 'ok' : ''; return d; })); $('evoL').hidden = !L.length; show('pause'); }
$('ult').addEventListener('pointerdown', e => { e.preventDefault(); castUlt(); }); $('pauseB').onclick = pause; $('go').onclick = $('chestB').onclick = () => { if (mode === 'chest' && performance.now() - openAt < 400) return; if (pend > 0) levelUp(); else resume(); };
// 大招按鈕的圖：放射光底＋招牌道具＋主角出招的樣子
const ULT_ART = { smoke: ['#dfe8f2', '#5b7390', 'smoke', 74], orbs: ['#fff0a8', '#d9822b', 'orb', 62], dash: ['#ffd0a0', '#c43d2b', 0], stomp: ['#ffe9ad', '#c4822a', 'pawprint', 62], ram: ['#ffe08a', '#d2571f', 0], paws: ['#e6e4ff', '#5a5fc0', 'paw', 50], warm: ['#fff1b8', '#d98a2b', 'heart', 46], storm: ['#fff6c0', '#d59a1c', 'cheese', 58], rain: ['#ffd9a0', '#8a3f7a', 'pumpkin', 60], hammer: ['#fff3b0', '#d5702a', 'hammer', 86], shield: ['#e2ffd8', '#3f8f56', 'cup', 48], charm: ['#ffe3ee', '#d9547f', 'heart', 50], lily: ['#ffd0b8', '#7d1830', 'lily', 74], swords: ['#f2fbff', '#3f7fb8', 'sword', 96] };
function drawUlt(id) {
  const c = $('ultC').getContext('2d'), Z = 240, H = HEROES[id], [a, z, it, sz] = ULT_ART[H.ultK], b = H.dash?.color || z, m = META.art[id], act = m.skill ? 'skill' : 'attack'; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, Z, Z); c.save(); c.beginPath(); c.arc(120, 120, 120, 0, 7); c.clip();
  const q = c.createRadialGradient(120, 100, 10, 120, 120, 130); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(0, 0, Z, Z); c.fillStyle = '#fff'; c.globalAlpha = .28; for (let i = 0; i < 12; i++) { const r = i / 12 * TAU; c.beginPath(); c.moveTo(120, 108); c.lineTo(120 + Math.cos(r) * 190, 108 + Math.sin(r) * 190); c.lineTo(120 + Math.cos(r + .26) * 190, 108 + Math.sin(r + .26) * 190); c.fill(); } c.globalAlpha = 1;
  if (it && (ART[it] || IMG[it])) { const A = ART[it] || IMG[it], P = it === 'hammer' ? [[62, 78, -.5]] : [[42, 74, -.4], [200, 62, .4], [208, 148, .2], [34, 150, -.2]]; for (const [x, y, r] of P) { c.save(); c.translate(x, y); c.rotate(r); c.drawImage(A, -sz / 2, -sz * A.height / A.width / 2, sz, sz * A.height / A.width); c.restore(); } }
  drawHero(c, id, act, m[act].n * .55, 120, 218, 172, -1); c.restore();
}
let noteT = 0; const note = t => { clearTimeout(noteT); $('tip').textContent = t; $('tip').hidden = false; noteT = setTimeout(() => { $('tip').hidden = true; }, 4500); };   // 戰鬥中的一行提示
// 出陣時把別關魔王的動作圖和閃白圖丟掉，不然越玩越吃記憶體；回到那關會再從手機暫存拿。無限模式每派一位就丟掉已經退場的
function tidy(files) {
  const i = SAVE.stage, crew = CHAPTERS[chOf(i)].crew.slice(1, 4), keep = new Set(files ? [...files, ...crew.flatMap(k => bossFiles(k)), ...(W?.dead || []).filter(d => d.ko).map(d => d.ko + '_ko')] : [...needs(i), ...extras(i)]);   // 無限模式也要留著援軍的動作圖
  for (const k in WHITE) if (!HEROES[k.split('_')[0]] && !(files && keep.has(k.replace(/\d+$/, '')))) delete WHITE[k];
  for (const k in IMG) if (/_(act|atk|awake|morph|calm|ko)/.test(k) && !HEROES[k.split('_')[0]] && !keep.has(k)) { IMG[k].close?.(); delete IMG[k]; delete getting[k]; }
  for (const k in stWait) if (files || +k !== i) delete stWait[k];
}
const start = (id, endless) => { audioOn(); tidy(); newGame(id, endless); ART.gourd ||= ART.pumpkin; ART.pumpkin = id === 'yuge' && SK.own[SK.on[id]] ? ART.lantern : ART.gourd; $('killT').textContent = endless ? '' : '擊敗 '; loadFx(stageFxs(W.si)); Object.assign(ART, endless ? buildStage(W.ST.art, ENDLESS.mobs) : W.si ? buildStage(W.ST.art, W.ST.mob) : HOME); mode = 'play'; last = 0; show(null); $('ultN').textContent = SKINS[SK.own[SK.on[id]] && SK.on[id]]?.ult?.[id] || HEROES[id].ult; drawUlt(id); for (let i = 0; i < 9; i++) addFoe('grunt', ...edge(.62)); hud(true); note(W.ez ? `敵軍疲憊：血量和傷害 −${Math.round(W.ez * 100)}%` : W.T.tip || '按住畫面拖曳移動，攻擊會自動打'); };
/* ── 第一次打開：取名字 ── */
function askName() {
  let skip = navigator.webdriver; try { if (localStorage.getItem('musou-askname')) skip = false; } catch {}   // 自動測試不跳，除非特別打開
  if (skip || !canSave || mode !== 'title' || RK.token || RK.name || RK.off || RK.ask) return; $('nmM').textContent = ''; $('name').hidden = false;
}
$('nmF').onsubmit = async e => {
  e.preventDefault(); const v = $('nmI').value.replace(/\s+/g, ' ').trim(), bad = t => { $('nmM').textContent = t; }; if (!v || [...v].length > 8) return bad(RKERR.name); if ($('nmY').disabled) return;
  $('nmY').disabled = true; bad(''); const d = await api('POST', { op: 'name', name: v }); $('nmY').disabled = false; if (d.err === 'word' || d.err === 'name') return bad(RKERR[d.err]);   // 沒網路就先收下，上傳時伺服器會再檢查
  RK.name = v; RK.ask = 1; saveRk(); $('name').hidden = true; $('nmI').blur(); sfx('chest'); if (!await sendRank()) tip(`${v}，歡迎！`);
};
$('nmN').onclick = () => { RK.ask = 1; saveRk(); $('name').hidden = true; };
/* ── 公告跑馬燈：後台 boss.html 寫，functions/api/ann.js 給現在該播的 ── */
let anL = [], anI = 0, anAt = -1e9, anT = 0;
async function annLoad() { if (performance.now() - anAt < 12e4) return; anAt = performance.now(); const d = await api('GET', null, 'api/ann'); if (d.err) return; const L = Array.isArray(d.list) ? d.list.filter(x => typeof x === 'string' && x) : []; if (L.join('\n') !== anL.join('\n')) { anL = L; anI = 0; annShow(); } }
function annShow() {
  clearTimeout(anT); const on = anL.length > 0, t = $('annT'); $('ann').hidden = !on; $('title').classList.toggle('an', on); if (!on) return; t.textContent = anL[anI % anL.length]; t.style.animation = 'none';
  const w = $('annB').clientWidth, l = t.offsetWidth; if (!w) return; const still = matchMedia('(prefers-reduced-motion:reduce)').matches && l <= w, s = (w + l) / 62; t.style.setProperty('--w', w + 'px'); void t.offsetWidth; t.style.animation = still ? 'none' : `annrun ${s}s linear`; t.style.left = still ? '0' : ''; anT = setTimeout(() => { anI++; annShow(); }, still ? 6000 : s * 1000 + 400);   // 一則跑完換下一則
}
setInterval(() => { if (mode === 'title' && !document.hidden) annLoad(); }, 6e4);
const title = () => { statGame(false); Object.assign(ART, HOME); if (W?.endless) { if (endlessDone().rec) sendRank(); } payout(); W = null; shopUI(); goLv(false); mode = 'title'; show('title'); choose(mystery ? null : hero); cloudSync(); annLoad(); annShow(); askName(); };
$('startE').onclick = () => {   // 先問一次，避免誤觸
  $('eqI').hidden = mystery; if (!mystery) $('eqI').src = portrait(hero); $('eqW').textContent = `出戰主角：${mystery ? '？？？' : HEROES[hero].name}`; $('eqB').textContent = SAVE.endless ? `最高紀錄 ${num(SAVE.endless.s)} 分` : '還沒有紀錄'; $('eq').hidden = false; $('eqN').focus({ preventScroll: true });
};
$('eqN').onclick = () => { $('eq').hidden = true; };
for (const [k, e] of [['fight', false], ['eqY', true]]) $(k).onclick = () => { $('eq').hidden = true; start(hero, e); if (mystery) banner(`抽到${HEROES[hero].name}！`, hero); }; $('again').onclick = () => start(W.id, !!W.endless); for (const b of document.querySelectorAll('.home')) b.onclick = title;
const muteUI = () => {   // 首頁的喇叭圖示和暫停頁的按鈕都打開同一個「聲音」視窗
  const off = muted || !VOL.m && !VOL.s; for (const b of document.querySelectorAll('.mute')) { b.classList.toggle('off', off); if (b.classList.contains('ico')) b.setAttribute('aria-label', off ? '聲音與特效設定，目前靜音' : '聲音與特效設定'); }
  for (const k of 'ms') { $('vol' + k).value = VOL[k]; $('vol' + k).style.setProperty('--p', VOL[k] + '%'); $('vol' + k + 'N').textContent = VOL[k] || '關'; } $('sndM').textContent = muted ? '打開聲音' : '全部靜音'; $('snd').classList.toggle('off', muted);
  if (ac) { master.gain.value = muted ? 0 : .5; musB.gain.setTargetAtTime(volOf(VOL.m), ac.currentTime, .03); sfxB.gain.setTargetAtTime(volOf(VOL.s), ac.currentTime, .03); }
}, setMute = v => { muted = v; try { localStorage.setItem('musou-mute', muted ? '1' : '0'); } catch {} };
for (const b of document.querySelectorAll('.mute')) b.onclick = () => { $('snd').hidden = false; audioOn(); muteUI(); };
for (const k of 'ms') { const e = $('vol' + k); e.oninput = () => { VOL[k] = +e.value; if (muted) setMute(false); audioOn(); muteUI(); }; e.onchange = () => { try { localStorage.setItem('musou-vol', VOL.m + ',' + VOL.s); } catch {} if (k === 's') sfx('chest'); }; }   // 放開音效滑桿就響一聲，聽得到大小
const fxoUI = () => { const v = Math.round(FXO * 100), e = $('fxo'); e.value = v; e.style.setProperty('--p', (v - 20) / .8 + '%'); $('fxoN').textContent = v; };
$('fxo').oninput = e => { setFXO(+e.target.value / 100); fxoUI(); if (W && mode === 'pause') draw(); }; $('fxo').onchange = () => { try { localStorage.setItem('musou-fxo', Math.round(FXO * 100)); } catch {} };   // 暫停時邊拉邊看得到
try { const v = +localStorage.getItem('musou-fxo'); if (v >= 20 && v < 100) setFXO(v / 100); } catch {} fxoUI();
$('sndM').onclick = () => { setMute(!muted); audioOn(); muteUI(); }; $('sndX').onclick = () => { $('snd').hidden = true; }; muteUI();
function choose(id) {   // id 是 null＝隨機：先偷偷抽好、載好圖，進場才揭曉
  mystery = !id; if (mystery) { const L = Object.keys(HEROES).filter(k => k !== hero); id = L[Math.random() * L.length | 0]; }
  hero = id; const H = mystery ? { name: '？？？', role: '隨機主角', desc: '到底是誰？按下出陣才會揭曉' } : HEROES[id]; startUI(); loadSkin(id); loadHero(id).then(() => { startUI(); return META.idle[id] && !IMG[id + '_idle'] && loadImg(id + '_idle').then(() => { if (hero === id) stageT = 0; }); }).catch(() => {});   // 待機圖只有首頁用，最後才載，沒載到也能出陣
  $('hName').textContent = H.name; $('hRole').textContent = H.role; $('hDesc').textContent = H.desc; $('hUlt').textContent = mystery ? '' : `大招「${H.ult}」：${H.ultDesc}`; for (const b of $('roster').children) b.setAttribute('aria-pressed', mystery ? !b.dataset.id : b.dataset.id === id); stageT = 0;
}
/* ── 造型頁、商城頁 ── */
// SK = { pass: { 包: 通行碼，跟著雲端存檔走 }, own: { 包: { key 鑰匙 } } 這台能用的, off: { 包: 1 } 被別台取代的, on: { 主角: 包 }, pend 兌換到一半的, take 用存檔碼搬到一半的, order 買了還沒開通的 { no 取貨碼, pass, pack, go 按過去付款 }, dev 這台裝置的隨機編號 }
const SKEY = 'musou-skin', PACKS = Object.keys(SKINS); let skId = '', skP = '', skT0 = 0, mallT = 'pack', skMsg = '', skBusy = false;
const saveSk = () => { try { localStorage.setItem(SKEY, JSON.stringify(SK)); return true; } catch { return false; } }, worn = id => SK.own[SK.on[id]] ? SK.on[id] : '';
const lookSrc = (id, p, x = '') => `assets/${p ? `skin/${p}_${id}` : id}${x}.webp`, portrait = id => lookSrc(id, worn(id));
const skWait = {}, unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
function loadSkin(id) {   // 造型圖是加密的，用兌換拿到的鑰匙解開
  const p = SK.on[id], o = SK.own[p], k = `${id}_${p}`; if (o && id === 'wen') loadImg(`sword_${p}`).catch(() => {}); if (!o || !META.skin?.[k] || IMG[k]) return Promise.resolve(); return skWait[k] ||= (async () => {
    const r = await fetch(`assets/skin/${p}_${id}.bin?v=${VER}`); if (!r.ok) throw r.status; const d = await r.arrayBuffer(), key = await crypto.subtle.importKey('raw', unb64(o.key), 'AES-GCM', false, ['decrypt']);
    const b = new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, key, d.slice(12))], { type: 'image/webp' }); let im; try { im = await createImageBitmap(b); } catch { im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); }
    IMG[k] = im; for (const f of koOf([k])) loadImg(f).catch(() => {}); if (hero === id) stageT = 0;
  })().catch(e => { console.warn('造型沒載到', k, e); }).finally(() => { delete skWait[k]; });
}
const facesUI = () => { for (const b of $('roster').children) if (b.dataset.id) { const id = b.dataset.id, s = lookSrc(id, worn(id), '_face'), i = b.firstChild; if (i.getAttribute('src') !== s) i.src = s; } };
function setSkin(ids, p) { for (const id of ids) { if (p) SK.on[id] = p; else delete SK.on[id]; } const ok = saveSk(); facesUI(); if (ids.includes(hero)) { loadSkin(hero); stageT = 0; } return ok; }
// 造型頁：上面播動畫、中間選角色、下面是這位的所有造型
function openSkins(id, p) { skId = id || (mystery ? LINEUP[0] : hero); $('skins').hidden = false; look(p ?? worn(skId)); $('skSc').scrollTop = 0; }
function look(p) {   // 換一套來看。沒解鎖的播公開的預覽圖（只有待機六格、比較小張）
  skP = p; skT0 = 0; const id = skId; if (!p) { loadHero(id); if (META.idle[id]) loadImg(id + '_idle').catch(() => {}); } else if (META.skin[`${id}_${p}`]) loadImg(`skin/${p}_${id}_pre`).catch(() => {}); skinUI();
}
function skinUI() {
  const id = skId, L = ['', ...PACKS.filter(p => SKINS[p].of[id])], lock = skP && !SK.own[skP]; $('skH').textContent = HEROES[id].name; $('skN').textContent = skP ? SKINS[skP].of[id] : '原本造型'; $('skGoM').hidden = !lock;
  $('skR').replaceChildren(...LINEUP.map(k => { const b = document.createElement('button'), i = new Image(); i.src = lookSrc(k, worn(k), '_face'); i.alt = ''; b.append(i); b.setAttribute('aria-label', HEROES[k].name); b.setAttribute('aria-pressed', k === id); b.onclick = () => { skId = k; sfx('pick', LINEUP.indexOf(k)); look(worn(k)); $('skR').children[LINEUP.indexOf(k)].focus({ preventScroll: true }); }; return b; }));
  $('skL').replaceChildren(...L.map((p, n) => { const b = document.createElement('button'), i = new Image(), open = !p || SK.own[p], on = worn(id) === p; i.src = lookSrc(id, p, '_face'); i.alt = ''; b.append(i, el('span', '', '', el('b', '', p ? SKINS[p].of[id] : '原本造型'), el('small', '', on ? '穿著中' : p ? SKINS[p].name : '一開始就有')), el('em', open ? 'ok' : '', open ? '已解鎖' : '未解鎖'));
    b.setAttribute('aria-pressed', skP === p); if (on) b.classList.add('on'); b.onclick = () => { if (open) { if (!on) sfx('lv'); setSkin([id], p); if (p) loadSkin(id); } look(p); $('skL').children[n].focus({ preventScroll: true }); }; return b; }));
}
function drawLook(dt) {
  const cv2 = $('skS'), w = cv2.clientWidth, h = cv2.clientHeight, id = skId, c = cv2.getContext('2d'); if (!w) return; if (cv2.width !== Math.round(w * Q) || cv2.height !== Math.round(h * Q)) { cv2.width = Math.round(w * Q); cv2.height = Math.round(h * Q); } skT0 += dt;
  c.setTransform(Q, 0, 0, Q, 0, 0); const gd = h * .78, q = c.createLinearGradient(0, 0, 0, gd); q.addColorStop(0, '#8c2a22'); q.addColorStop(1, '#f0b45c'); c.fillStyle = q; c.fillRect(0, 0, w, gd); c.fillStyle = '#ffe9ad'; c.beginPath(); c.arc(w / 2, gd * .62, h * .36, 0, 7); c.fill(); c.fillStyle = '#5f7340'; c.fillRect(0, gd, w, h - gd);
  const y = h * .93, H = h * .7 * (.6 + .4 * HEROES[id].size / 88), x = w / 2, k = `${id}_${skP}`, m = META.skin[k], fc = id === 'mantou' && skP ? -1 : 1; c.drawImage(ART.shadow, x - H * .5, y - H * .1, H, H * .2);
  if (!skP) { if (META.idle[id] && IMG[id + '_idle']) drawRest(c, id, skT0, x, y, H); else drawBase(c, id, 'walk', META.idle[id] ? 0 : skT0 * 9 % META.art[id].walk.n, x, y, H, 1); return; }
  const f = skT0 * 1.9 % 6 | 0; if (SK.own[skP] && IMG[k]) return drawSkin(c, k, 8 + f, x, y, H, fc);
  const im = IMG[`skin/${skP}_${id}_pre`]; if (!im || !m) return; const [X, Y, fw, fh, ox, oy] = m.p[f], z = H / m.pb; c.save(); c.translate(x, y); c.scale(-fc * z, z); c.drawImage(im, X, Y, fw, fh, -ox, -oy, fw, fh); c.restore();
}
// 商城頁：造型包、兌換碼兩個分頁
function openMall(t = 'pack') { mallT = t; skMsg = ''; $('mall').hidden = false; $('maSc').scrollTop = 0; mallUI(); }
function mallUI() {
  for (const b of $('maT').children) b.setAttribute('aria-selected', b.dataset.t === mallT); $('maP').hidden = mallT !== 'pack'; $('maC').hidden = mallT === 'pack';
  $('maP').replaceChildren(...PACKS.map(p => {
    const S = SKINS[p], own = SK.own[p], all = LINEUP.filter(id => S.of[id]), every = all.every(id => worn(id) === p), box = el('div', 'cbox pk', '', el('div', 'skHd', '', el('b', '', S.name), el('span', own ? 'ok' : '', own ? '已解鎖' : `NT$${S.price}`)), el('p', '', S.txt));
    const G = el('div', 'fcs'); G.append(...all.map(id => { const b = document.createElement('button'), i = new Image(); i.src = lookSrc(id, p, '_face'); i.alt = ''; b.append(i); b.setAttribute('aria-label', `試看${HEROES[id].name}的${S.of[id]}`); b.onclick = () => { $('mall').hidden = true; openSkins(id, p); }; return b; })); if (own || SK.order?.pack !== p || SK.order.auto !== 0) box.append(G, el('p', 'hint', '點頭像可以看會動的樣子'));
    if (own) { const b = el('button', 'sub', every ? '全部換回原本' : '全部換上'); b.onclick = () => { sfx('lv'); setSkin(all, every ? '' : p); mallUI(); }; box.append(b); } else if (canBuy(S)) box.append(...orderUI(p)); else box.append(el('p', 'when', S.when)); if (S.wip) box.append(el('p', 'hint', S.wip)); return box; }));
  $('skM').textContent = skMsg; $('skM').hidden = !skMsg; $('skGo').disabled = skBusy; $('skGo').textContent = skBusy ? '兌換中' : '兌換';
  const mine = PACKS.filter(p => SK.pass[p]); $('maO').hidden = !mine.length; $('maOL').replaceChildren(...mine.map(p => { const own = SK.own[p], b = own ? el('em', 'ok', '已解鎖') : el('button', 'sub', '改在這台用'); if (!own) b.onclick = async () => { b.disabled = true; if (await useSk(p, true)) { b.textContent = '等一下再試'; b.disabled = false; } }; return el('div', 'ownC', '', el('span', '', '', el('b', '', SKINS[p].name), el('small', '', own ? '這台可以用' : '在別台使用中')), b); }));
  $('maCl').textContent = CL.code ? clShow(CL.code) : ''; $('maCl').hidden = $('maCp').hidden = !CL.code; $('maOn').hidden = !!CL.code; $('maOn').disabled = clBusy; $('maH').textContent = CL.code ? '這是你的雲端碼，請截圖留好。在新手機的「存檔」貼上，進度和造型會一起過去。同時最多 2 台能用，再多一台，最早那台就會停用。' : '還沒開啟雲端存檔！清掉瀏覽器資料，造型會不見。開啟雲端存檔，或到「存檔」複製存檔碼留著。';
}
const SKERR = { bad: '兌換碼是 12 個英文和數字，再檢查一次', none: '找不到這組兌換碼，再檢查一次', used: '這組兌換碼已經用過了', off: '兌換還沒開放', net: '網路不通，等一下再試' }, rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => CABC[x % 31]).join('');
const giveSk = (p, key) => { SK.own[p] = { key }; delete SK.off[p]; return setSkin(LINEUP.filter(id => SKINS[p].of[id]), p); };
$('skF').onsubmit = async e => {
  e.preventDefault(); const code = $('skIn').value.normalize('NFKC').toLowerCase().replace(/[^0-9a-z]/g, ''); if (skBusy) return; if (!/^[2-9a-hjkmnp-z]{12}$/.test(code)) { skMsg = SKERR.bad; return mallUI(); }
  if (SK.pend?.code !== code) SK.pend = { code, pass: rnd(24) }; if (!saveSk()) { skMsg = '這個瀏覽器不能存檔，換一個瀏覽器再兌換，兌換碼還沒用掉'; return mallUI(); }   // 先存好再送出，斷線時重按一次還能拿到
  skBusy = true; skMsg = ''; mallUI(); const { pass } = SK.pend, d = await api('POST', { op: 'redeem', code, pass, dev: SK.dev }, 'api/skin'); skBusy = false;
  if (d.err || !SKINS[d.pack]) skMsg = SKERR[d.err] || '兌換沒有成功，等一下再按一次'; else { SK.pend = null; SK.pass[d.pack] = pass; $('skIn').value = ''; sfx('ult'); giveSk(d.pack, d.key); skMsg = `「${SKINS[d.pack].name}」解鎖成功，已經幫全部主角換上`; mallUI(); if (CL.code) cloudSync(); else await newCloud(); } mallUI();
};
// 購買：手機先產生取貨碼登記到伺服器，玩家付款時貼在綠界備註，咖哩在 boss.html 開通後這台自動解鎖
const canBuy = S => S.url && (S.open || SK.order || /[?&]buy\b/.test(location.search));   // 還沒開賣時，網址加 ?buy 可以先測
let odMsg = '', odBusy = false;
async function goPay(p) {   // 登記訂單，再把畫面帶去綠界付款。伺服器還沒設定金鑰時，改成貼取貨碼的人工流程
  if (odBusy) return; odBusy = true; odMsg = ''; mallUI(); let d = {};
  if (SK.order?.pack !== p) { d = { err: 'dup' }; for (let i = 0; i < 3 && d.err === 'dup'; i++) { SK.order = { no: rnd(8), pass: rnd(24), pack: p }; if (!saveSk()) { d = { err: 'save' }; break; } d = await api('POST', { op: 'order', no: SK.order.no, pack: p, pass: SK.order.pass, dev: SK.dev }, 'api/skin'); } if (d.err) SK.order = null; }
  const o = SK.order; if (o) { d = await api('POST', { op: 'start', no: o.no, pass: o.pass }, 'api/pay'); if (d.err === 'none') SK.order = null; }
  odBusy = false; if (d.url) {
    Object.assign(o, { auto: 1, go: 1, at: Date.now() }); saveSk(); const f = Object.assign(document.createElement('form'), { method: 'POST', action: d.url }); f.hidden = true; for (const k in d.f) f.append(Object.assign(document.createElement('input'), { type: 'hidden', name: k, value: d.f[k] })); document.body.append(f); f.submit(); f.remove(); odMsg = '正在前往付款頁'; return mallUI();
  }
  if (d.err === 'manual') { o.auto = 0; copy(o.no.toUpperCase()); } else if (d.paid) { o.go = 1; saveSk(); return checkOrder(); } else odMsg = d.err === 'save' ? '這個瀏覽器不能存檔，換一個瀏覽器再買' : d.err === 'net' ? '網路不通，等一下再試' : '現在不能購買，等一下再試'; saveSk(); mallUI();
}
async function checkOrder(ask) {   // 開通了沒
  const o = SK.order; if (!o || !o.go || odBusy || SK.own[o.pack]) return; odBusy = true; const use = () => api('POST', { op: 'use', pass: o.pass, dev: SK.dev, join: 1 }, 'api/skin'); let d = await use(); if (o.auto && d.err === 'none' && (await api('POST', { op: 'check', no: o.no, pass: o.pass }, 'api/pay')).paid) d = await use(); odBusy = false; if (SK.order !== o) return;
  if (d.key) { SK.order = null; SK.pass[o.pack] = o.pass; sfx('ult'); giveSk(o.pack, d.key); odMsg = ''; tip(`「${SKINS[o.pack].name}」解鎖成功！已經幫全部主角換上`); if (!$('mall').hidden) mallUI(); if (!$('skins').hidden) look(worn(skId)); if (CL.code) cloudSync(); else await newCloud(); } else if (ask) odMsg = d.err !== 'none' ? '網路不通，等一下再試' : o.auto ? '還沒收到付款結果。剛付完的話，等一下再按一次' : '還沒開通，付款後 24 小時內會開通'; else if (odMsg === '正在前往付款頁') odMsg = '';
  if (!$('mall').hidden) mallUI();
}
function orderUI(p) {
  const S = SKINS[p], o = SK.order?.pack === p && SK.order, msg = el('p', 'odM', odMsg), chk = t => { const k = el('button', 'big', odBusy ? '檢查中' : t); k.disabled = odBusy; k.onclick = () => checkOrder(true); return k; }, buy = (t, c) => { const b = el('button', c, odBusy && c === 'big' ? '準備中' : t); b.disabled = odBusy; b.onclick = () => goPay(p); return b; }; msg.setAttribute('role', 'status'); msg.hidden = !odMsg;
  if (!o || o.auto === undefined || !o.go && o.auto) return [buy(`購買 NT$${S.price}`, 'big'), msg]; const no = o.no.toUpperCase();
  if (o.auto) return [el('p', 'when', '等待付款結果'), chk('付好了，檢查結果'), msg, buy('還沒付，重新付款', 'sub'), el('p', 'hint', `付款成功會自動解鎖。訂單編號 ${no}，付了錢卻沒有解鎖，請把編號寄給咖哩：${LINKS.mail}`)];
  const out = el('output', 'odN', no), c = el('button', 'sub', '複製取貨碼'), a = el('a', 'big', o.go ? '再開一次付款頁' : `去付款 NT$${S.price}`), L = el('ol', 'odL', '', el('li', '', '複製上面的取貨碼'), el('li', '', '按「去付款」，把備註欄原本的字刪掉，貼上取貨碼'), el('li', '', '付款後 24 小時內開通，回到這裡會自動解鎖')), R = [el('b', '', '你的取貨碼'), out, c, L];
  c.onclick = async () => { c.textContent = await copy(no) ? '已複製' : '請長按上面複製'; setTimeout(() => { c.textContent = '複製取貨碼'; }, 2500); };
  a.href = S.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.onclick = () => { copy(no); o.go = 1; saveSk(); setTimeout(mallUI, 300); };
  if (o.go) { a.className = 'sub odA'; R.push(el('p', 'when', '等待開通'), chk('付好了，檢查開通'), msg, a, el('p', 'hint', `取貨碼請截圖留好。忘記貼備註或等太久，寄信給咖哩：${LINKS.mail}`)); } else R.push(a, msg);
  return R;
}
let odN = 0; setInterval(() => { if (!$('mall').hidden && !document.hidden && (++odN % 5 === 0 || SK.order?.auto && Date.now() - SK.order.at < 9e5)) checkOrder(); }, 6e3);   // 自動開通的前 15 分鐘問勤一點
addEventListener('pageshow', e => { if (e.persisted) { odBusy = false; odMsg = ''; if (!$('mall').hidden) mallUI(); checkOrder(); } });   // 從付款頁按上一頁回來
if (/[?&]paid\b/.test(location.search)) { history.replaceState(null, '', location.pathname); if (SK.order) setTimeout(() => { if (mode === 'title') openMall(); }, 1200); }
async function useSk(p, join) {   // 確認這台還能不能用；join＝換到這台
  const pass = SK.pass[p], d = await api('POST', { op: 'use', pass, dev: SK.dev, ...(join && { join: 1 }) }, 'api/skin'); if (SK.pass[p] !== pass) return;
  if (d.key) { if (!SK.own[p]) giveSk(p, d.key); else if (SK.own[p].key !== d.key) { SK.own[p].key = d.key; saveSk(); } } else if (d.err === 'moved' || d.err === 'none') { const had = SK.own[p]; delete SK.own[p]; if (d.err === 'none') delete SK.pass[p]; else SK.off[p] = 1; saveSk(); facesUI(); if (had && mode === 'title') tip(d.err === 'moved' ? `「${SKINS[p].name}」已經換到別台使用` : `「${SKINS[p].name}」已經搬到別台，這台停用了`); } else return d.err;   // 沒網路就照舊，下次再問
  if (!$('mall').hidden) mallUI(); if (!$('skins').hidden) look(worn(skId));
}
// 離線存檔碼可以帶造型：存檔碼後面加「_包_通行碼」。貼到別台就整份搬過去，原本那台停用、那串也不能再拿第二次
const fullCode = () => saveCode() + Object.keys(SK.own).map(p => `_${p}_${SK.pass[p]}`).join('');
function splitCode(t) { const v = t.normalize('NFKC').replace(/\s+/g, ''), i = v.indexOf('_'); if (i < 0) return [t, null]; const q = v.slice(i).toLowerCase(); if (!/^(_[a-z0-9]{1,12}_[2-9a-hjkmnp-z]{24})+$/.test(q)) return ['', null]; const L = q.slice(1).split('_'), sk = {}; for (let n = 0; n < L.length; n += 2) if (SKINS[L[n]]) sk[L[n]] = L[n + 1]; return [v.slice(0, i), Object.keys(sk).length ? sk : null]; }
async function grabSk(p, from) {   // 回傳要接在訊息後面的說明
  const n = `「${SKINS[p].name}」`; if (SK.own[p] && SK.take[p]?.from !== from) return ''; if (SK.take[p]?.from !== from) SK.take[p] = { from, next: rnd(24) }; saveSk();   // 這台本來就有，不用搬
  const { next } = SK.take[p], d = await api('POST', { op: 'take', pass: from, next, dev: SK.dev }, 'api/skin'); if (!d.key && d.err !== 'none') return `\n${n}還沒搬過來，網路不通，下次打開會再試`; delete SK.take[p]; if (!d.key) { saveSk(); return `\n${n}之前已經搬到別台了，這串存檔碼不能再拿`; }
  SK.pass[p] = next; giveSk(p, d.key); cloudSync(); return `\n${n}也搬過來了，原本那台會停用`;
}
function takeSk(sk) { for (const p in sk || {}) if (SKINS[p] && okPass(sk[p]) && !SK.pass[p]) { SK.pass[p] = sk[p]; saveSk(); useSk(p, true); } }   // 讀到的雲端存檔裡有造型
const checkSk = () => { checkOrder(); for (const p in SK.take) grabSk(p, SK.take[p].from); for (const p in SK.pass) if (!SK.off[p]) useSk(p, !SK.own[p]); }; setTimeout(checkSk, 1500); document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'title') checkSk(); });
$('maOn').onclick = async () => { await newCloud(); mallUI(); }; $('maCp').onclick = async () => { $('maCp').textContent = await copy(clShow(CL.code)) ? '已複製' : '請長按複製'; }; $('skinB').onclick = () => openSkins(); $('mallB').onclick = () => { openMall(); checkOrder(); }; $('maX').onclick = () => { $('mall').hidden = true; }; for (const b of $('maT').children) b.onclick = () => { mallT = b.dataset.t; skMsg = ''; mallUI(); $('maSc').scrollTop = 0; };
$('skGoM').onclick = () => { $('skins').hidden = true; openMall(); }; $('skX').onclick = () => { $('skins').hidden = true; stageT = 0; if (!mystery && skId !== hero && worn(skId)) choose(skId); };
const face = (src, label, fn) => { const b = document.createElement('button'), i = new Image(); if (src) { i.src = src; i.alt = ''; b.append(i); } else b.textContent = '？'; b.setAttribute('aria-label', label); b.title = label; b.onclick = fn; return b; };
$('roster').append(...LINEUP.map((id, i) => { const b = face(`assets/${id}_face.webp`, HEROES[id].name, () => { sfx('pick', i); choose(id); }); b.dataset.id = id; return b; }), face('', '隨機挑一位', () => { sfx('pick', -1); choose(null); })); facesUI();

/* ── 標題舞台 ── */
let stageT = 0, logoY = 0, midX = 0;   // midX＝主角站的位置，跟標題字對齊（橫放有瀏海時會偏一點）
const st = $('stage'), sg = st.getContext('2d');
const drawRest = (c, id, t, x, y, h) => { const M = META.idle[id], i = (t * M.fps | 0) % M.n, z = h / M.b; c.save(); c.translate(x, y); c.scale(-z, z); c.drawImage(IMG[id + '_idle'], i % M.c * M.w, (i / M.c | 0) * M.h, M.w, M.h, -M.w / 2, -M.g, M.w, M.h); c.restore(); };   // 原本的待機動畫
function drawTitle(dt) {
  if (!$('skins').hidden) return drawLook(dt);
  stageT += dt; const w = st.clientWidth, h = st.clientHeight; if (!w) return; if (st.width !== Math.round(w * Q) || st.height !== Math.round(h * Q)) { st.width = Math.round(w * Q); st.height = Math.round(h * Q); const L = document.querySelector('#title h1 img').getBoundingClientRect(), T = st.getBoundingClientRect(); logoY = L.bottom - T.top; midX = L.left + L.width / 2 - T.left; }
  const c = sg, t = performance.now() / 1000; c.setTransform(Q, 0, 0, Q, 0, 0); const hz = h * .64, q = c.createLinearGradient(0, 0, 0, hz); q.addColorStop(0, '#7c1f1c'); q.addColorStop(.5, '#d9563e'); q.addColorStop(1, '#f6c565'); c.fillStyle = q; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffe9ad'; c.beginPath(); c.arc(midX, hz - h * .2, Math.min(w * .3, h * .27), 0, 7); c.fill();
  for (const [k, col, a] of [[.19, '#b8443a', 40], [.11, '#872f33', 26]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 12; x += 12) c.lineTo(x, hz - h * k * (.45 + .55 * Math.abs(Math.sin(x / a / 2.6 + k * 40)) * (.7 + .3 * Math.sin(x / a + 2)))); c.lineTo(w, h); c.fill(); }
  c.fillStyle = c.strokeStyle = '#4a1a22'; c.lineWidth = 2; for (let i = 0; i < w / 15 + 1; i++) { const x = i * 15 + (i * 7 % 6), y = hz + 2 + Math.sin(t * 2.4 + i) * 1.5; c.beginPath(); c.arc(x, y - 9, 5, 0, 7); c.fill(); c.fillRect(x - 6, y - 6, 12, 12); c.beginPath(); c.moveTo(x + 5, y); c.lineTo(x + 5, y - 27 - i * 5 % 9); c.stroke(); if (i % 6 === 2) { const f = Math.sin(t * 3 + i) * 3; c.beginPath(); c.moveTo(x + 5, y); c.lineTo(x + 5, y - 52); c.stroke(); c.beginPath(); c.moveTo(x + 5, y - 52); c.quadraticCurveTo(x + 16, y - 57 + f, x + 28, y - 50 + f); c.lineTo(x + 25, y - 32 + f); c.quadraticCurveTo(x + 15, y - 36 + f, x + 5, y - 33); c.fill(); } }
  const G = c.createLinearGradient(0, hz, 0, h); G.addColorStop(0, '#6d7f3f'); G.addColorStop(1, '#42592f'); c.fillStyle = G; c.fillRect(0, hz, w, h - hz); c.save(); c.globalAlpha = .28; c.beginPath(); c.rect(0, hz, w, h - hz); c.clip(); c.fillStyle = c.createPattern(ART.ground, 'repeat'); c.fillRect(0, hz, w, h - hz); c.restore();
  const y = h * .9, H = Math.min(h * .56, w * .62, Math.max(80, y - logoY + 16)) * (mystery ? .96 : HEROES[hero].size / 88), A = META.art[hero]; c.drawImage(ART.shadow, midX - H * .5, y - H * .1, H, H * .2);
  const F = [['grunt', -.74], ['spear', .74]]; for (const [n, x] of F) { c.save(); c.translate(midX + (w - midX) * x, y + 4); const z = H / 95; c.scale(x < 0 ? -z : z, z); c.drawImage(ART.foe[n].n[(t * 5 | 0) & 3], -42, -76, 84, 84); c.restore(); }
  if (mystery) { const z = H * 1.04 * (1 + Math.sin(t * 2.6) * .015); c.save(); c.globalAlpha = .92; c.drawImage(ART.who, midX - z * .455, y - z, z * .91, z); c.restore(); return; }
  // 待機動作播兩輪、攻擊一次、戰敗一次，再重來。沒有待機圖的走路＋攻擊；待機圖還沒載好就先站著，戰敗圖還沒載好就跳過
  const M = META.idle[hero], p = wear(hero), fc = p && hero === 'mantou' ? -1 : 1, im = !p && M && IMG[hero + '_idle'], rest = p ? 12 / 1.9 : im ? M.n * 2 / M.fps : 1.7, kn = koId(p ? `${hero}_${p}` : hero), all = rest + .9 + (kn ? KOT + .3 : 0); if (stageT >= all) stageT = 0; const k = stageT;
  if (k >= rest + .9) drawKo(kn, k - rest - .9, midX, y, H, 1, 1, c, H / 88);
  else if (k >= rest) drawHero(c, hero, 'attack', Math.min(A.attack.n - 1, (k - rest) / .9 * A.attack.n), midX, y, H, fc);
  else if (p) drawHero(c, hero, 'idle', k * 1.9, midX, y, H, fc);
  else if (im) drawRest(c, hero, k, midX, y, H);
  else drawHero(c, hero, 'walk', M ? 0 : k * 9 % A.walk.n, midX, y, H, fc);
}

/* ── 主迴圈：出錯不會整個停住，太慢會自動降畫質 ── */
let last = 0, slow = 0, errs = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = last ? (now - last) / 1000 : 1 / 60; last = now; const dt = Math.min(raw, .05);
  try {
    if (cv.clientWidth !== cw || cv.clientHeight !== ch) { size(); if (W && mode === 'end') draw(); }   // 結算時平常不重畫，換尺寸會清空畫布，要補畫一次
    if (mode === 'title') return drawTitle(dt); if (!W) return;
    if (mode === 'play') { let left = dt; const [x, y] = input(); while (left > 1e-4 && mode === 'play') { const d = Math.min(left, 1 / 50); step(d, x, y); left -= d; }
      slow = raw > .024 && raw < .3 ? slow + raw : Math.max(0, slow - raw * .5); if (slow > 2.5 && Q > 1) { Q = Math.max(1, Q - .35); slow = 0; size(); } hud(); }
    if (mode !== 'end') draw();
  } catch (e) { if (errs++ < 5) console.error(e); }
}
// 動作大圖先在背景整張解開，不然第一次畫到會頓一下
const getting = {}, loadImg = f => IMG[f] ? Promise.resolve() : getting[f] ||= new Promise((res, rej) => { const i = new Image(); let tries = 0; i.onload = () => { const ok = q => { IMG[f] = q || i; res(); }; /_(act|ko)$/.test(f) && window.createImageBitmap ? createImageBitmap(i).then(ok, () => ok()) : ok(); }; i.onerror = () => { if (++tries < 4) setTimeout(() => { i.src = `assets/${f}.webp?${tries}`; }, 600 * tries); else { delete getting[f]; rej(new Error(f)); } }; i.src = `assets/${f}.webp`; });
// 特效圖：開場只等基本的，其他選到主角、關卡才在背景載；沒載到就不畫，不會卡住遊戲
const loadFx = L => { for (const n of new Set(L.flatMap(n => [n, FLAT[n]]))) if (META.fx[n]) loadImg('fx_' + n).catch(() => {}); };
// 一關會用到的圖：四位魔王和當章援軍一定要載好才能出陣；助陣魔王和覺醒圖在背景載，沒載到會等或用原圖代替
const needs = i => [...STAGES[i].boss, ...CHAPTERS[chOf(i)].crew.slice(1, 4)];
const extras = i => { const s = STAGES[i], b = s.boss[3]; return [...(s.ally || []).filter(Boolean), ...(s.type === 'awake' ? [b + '_awake', b + '_morph', ...['_awake_atk', '_awake_calm'].map(k => b + k).filter(k => META.art[k])] : []), ...[...needs(i), ...(s.ally || [])].map(k => META.art[k + '_act'] ? k + '_act' : k + '_atk').filter(k => META.art[k]), ...koOf([...needs(i), ...(s.ally || []).filter(Boolean), ...(s.type === 'awake' ? [b + '_awake'] : [])])]; };
const heroFxs = id => [HFX[id].hit, HFX[id].ult, HFX[id].loop?.[0]], stageFxs = i => { const s = STAGES[i], c = CHAPTERS[chOf(i)].crew; return [...[...s.boss, ...(s.ally || []).filter(Boolean)].flatMap(b => { const E = EL[BOSSES[b].el]; return [E.b, E.hit, E.big, E.burn, ...BOSSES[b].moves]; }), ...(s.fin?.moves || []), ...c.slice(1, 4).flatMap(a => [EL[who(a).el].hit, EL[who(a).el].big]), c[5], ...(s.type === 'awake' ? ['sflame', 'dark', 'hands', 'gslam', ...AWAKE[s.boss[3]].fx] : []), ...(cleared(10) ? ['wave'] : []), ...(cleared(22) ? ['spark'] : []), ...(cleared(30) ? ['thorns'] : []), ...(cleared(40) ? ['plasma'] : []), ...(cleared(70) ? ['star'] : [])]; };
const COMMON = 'ice freeze quake excl stunned poof portal beam chest collect bigboom rune hole meteor puddle espike sunburst acid gslam scythe hpillar leaf thunder pillar snow lance confetti firework charmed'.split(' ');
const sheets = id => Object.keys(META.art[id]).map(a => `${id}_${a}`), loaded = id => sheets(id).every(f => IMG[f]), waits = {};
function loadHero(id) { loadFx(heroFxs(id)); if (id === 'xuejie') for (const f of ['bell', 'bell_base']) loadImg(f).catch(() => {}); if (id === 'wen') { MFX.need('wen'); loadImg('sword').catch(() => {}); } return waits[id] ||= Promise.all(sheets(id).map(loadImg)).then(() => { for (const f of koOf([id])) loadImg(f).catch(() => {}); }).catch(() => { delete waits[id]; if (hero === id) $('startT').textContent = '載入失敗，再點一次角色'; return new Promise(() => {}); }); }
// 每關的魔王圖選到那關才載入，沒網路就每 3 秒重試
let againT = '再來一場'; const stWait = {}, stageOk = i => needs(i).every(k => IMG[k]);
const loadStage = i => stWait[i] ||= (async () => { await 0; loadFx(stageFxs(i)); while (!stageOk(i)) { try { await Promise.all(needs(i).map(loadImg)); } catch { await new Promise(r => setTimeout(r, 3000)); } } startUI(); for (const f of extras(i)) loadImg(f).catch(() => {}); })();
function startUI() { loadStage(SAVE.stage); const st = stageOk(SAVE.stage), ok = st && loaded(hero); $('fight').disabled = $('start').disabled = $('startE').disabled = !ok; $('goT').textContent = ok ? '出陣' : '準備中'; $('startT').textContent = ok ? '通關模式' : '準備中'; $('startN').textContent = ok ? '無限模式' : '準備中'; $('startS').textContent = SAVE.endless ? `最高 ${num(SAVE.endless.s)} 分` : '能撐多久？'; $('again').disabled = !st; $('again').textContent = st ? againT : '準備中'; }
const files = [...sheets(hero), ...needs(SAVE.stage), ...'spin bolt fire ice arrow cleave quake smite claw crit dark heal lvup boom tornado fireball double'.split(' ').map(k => 'fx_' + k)]; let done = 0;   // 開場只載共用圖和第一位主角，其他人選到才載
Promise.all(files.map(f => loadImg(f).then(() => { $('bar').style.transform = `scaleX(${++done / files.length})`; }))).then(() => { ART = Object.assign(buildArt(), HOME = buildStage(STAGES[0].art)); $('load').remove(); title(); loadFx(COMMON); fetch(bgmUrl('home')).then(r => r.arrayBuffer()).catch(() => {}); requestAnimationFrame(loop); }, () => { $('loadT').textContent = '圖片載入失敗，請重新整理頁面'; });
// 自動更新：從主畫面開的遊戲不會自己換新版，所以開啟、切回來、每 5 分鐘各問一次網站上的 index.html。
// 版本號就是 index.html 裡 game.js 的 ?v=。只在讀取中或首頁沒開其他頁時才重新整理，不打斷戰鬥；同一版只試一次，避免一直重整。
const verOf = s => +(/game\.js\?v=(\d+)/.exec(s)?.[1] || 0), VER = verOf(document.querySelector('script[src*="game.js"]')?.getAttribute('src') || ''), UPD = 'musou-upd';
let newV = 0, askedAt = -1e9, updT = 0;
const tried = () => { try { return +sessionStorage.getItem(UPD) || 0; } catch { return Infinity; } };
function update() {
  if (!$('load') && (mode !== 'title' || document.querySelector('section.over:not([hidden]):not(#title)'))) return;
  clearInterval(updT); updT = 0; try { sessionStorage.setItem(UPD, newV); } catch { return; } location.reload();
}
async function checkVer() {
  if (document.hidden || updT || performance.now() - askedAt < 3e4) return; askedAt = performance.now();
  try {
    const r = await fetch(location.href.split('#')[0], { cache: 'reload' }); if (!r.ok) return; newV = verOf(await r.text());
    if (newV > VER && tried() < newV && !updT) { updT = setInterval(update, 1000); update(); }
  } catch {}   // 沒網路就下次再問
}
if (VER) {
  document.addEventListener('visibilitychange', checkVer); addEventListener('pageshow', checkVer); setInterval(checkVer, 3e5); checkVer();
  if (tried() === VER) { try { sessionStorage.setItem(UPD, VER + .5); } catch {} tip('已更新到最新版'); }
}
window.__musou = { bgm: () => ({ song, synth, deck: deck?.k, tape: Object.keys(TAPE).filter(k => TAPE[k].b), pos: POS, ac }), SK, setSkin, loadSkin, wear, openSkins, openMall, openMall, cloud: () => CL, cloudSync, rank: () => RK, openRank, sendRank, scoreOf, deal, addBoss, hurt, kill, IMG, loadHero, loadStage, saveCode, readCode, SAVE, save, shopUI, stageUI, get W() { return W; }, get mode() { return mode; }, get err() { return errs; }, step, start, pick, levelUp, apply, castUlt, resume, draw, hud, view: () => [VW, VH], set mode(m) { mode = m; } };   // 給自動測試用
}
