// 遊戲數值表：想調平衡改這裡就好，不用動 game.js
// atk 普攻寫法：melee＝朝敵人掃一片、slam＝砸在敵人頭上、lob＝丟出去落地爆炸、shot＝射出去（burst 命中會炸開、homing 會追人）
const HEROES = {
  shark: { name: '鯊魚煙', role: '近戰・耐打', desc: '一口咬掉前方一整片敵人，咬倒就回血', ult: '煙霧瀰漫', ultDesc: '吐出大片濃煙，煙裡的敵人動彈不得並持續受傷',
    hp: 200, spd: 114, cd: 0.74, dmg: 32, range: 124, crit: 0.08, size: 88, atk: { k: 'melee', fx: 'bite', leech: 1.5 }, ultK: 'smoke' },
  dabao: { name: '大寶', role: '遠攻・穿透', desc: '從嘴裡射出金色光球，打穿一整排', ult: '光球連發', ultDesc: '朝四面八方連射六輪巨大光球',
    hp: 115, spd: 116, cd: 0.72, dmg: 19, range: 330, crit: 0.08, size: 74, scale: { attack: 1.28 }, atk: { k: 'shot', art: 'orb', v: 330, r: 15, pierce: 4, push: 90 }, ultK: 'orbs' },
  joy: { name: '九億', role: '高速・暴擊', desc: '跑得最快，爪擊又快又容易暴擊', ult: '紅纓突襲', ultDesc: '無敵連續突進九次，結束後掉落大雞腿補血',
    hp: 155, spd: 138, cd: 0.44, dmg: 19, range: 102, crit: 0.28, size: 70, scale: { attack: 0.87 }, atk: { k: 'melee', fx: 'claw' }, ultK: 'dash', dash: { n: 9, d: 58, r: 92, color: '#ff6a45', meat: 3 } },
  mantou: { name: '饅頭', role: '近戰・最硬', desc: '肉球巴掌打一片，受到的傷害少兩成', ult: '肉球鎮營', ultDesc: '連蓋五個巨大肉球印，震暈周圍所有敵人',
    hp: 235, spd: 110, cd: 0.74, dmg: 31, range: 120, crit: 0.06, size: 86, armor: 0.8, atk: { k: 'melee', fx: 'claw' }, ultK: 'stomp' },
  michelin: { name: '米其林', role: '近戰・撞飛', desc: '低頭猛撞，把敵人頂飛還會撞暈', ult: '汪汪衝鋒', ultDesc: '四秒內無敵又跑超快，撞到誰誰就飛出去',
    hp: 225, spd: 114, cd: 0.74, dmg: 35, range: 124, crit: 0.08, size: 74, atk: { k: 'melee', fx: 'crit', push: 420, stun: 0.45 }, ultK: 'ram' },
  nekomeow: { name: '那隻喵', role: '遠攻・追蹤', desc: '丟出兩個貓掌，會自己追著敵人跑', ult: '雲爪妙計', ultDesc: '一口氣放出大量追蹤貓掌',
    hp: 115, spd: 118, cd: 0.76, dmg: 15, range: 340, crit: 0.12, size: 66, atk: { k: 'shot', art: 'paw', n: 2, v: 250, r: 13, pierce: 2, push: 60, homing: true, life: 2.2 }, ultK: 'paws' },
  pudding: { name: '布丁', role: '輔助・帶援軍', desc: '開場就有劉備跟著，援軍傷害多三成五', ult: '暖心號令', ultDesc: '補回四成血、震退敵人，援軍狂攻六秒',
    hp: 170, spd: 112, cd: 0.72, dmg: 25, range: 116, crit: 0.08, size: 76, ally: 1.35, start: 'liubei', atk: { k: 'melee', fx: 'claw' }, ultK: 'warm' },
  yam: { name: '蕃薯', role: '近戰・獵殺', desc: '咬得又遠又痛，咬倒敵人就能馬上再咬', ult: '黑虎撲殺', ultDesc: '無敵連撲六次，每一撲都是重擊',
    hp: 150, spd: 126, cd: 0.76, dmg: 33, range: 134, crit: 0.18, size: 82, atk: { k: 'melee', fx: 'bite', chain: 0.5 }, ultK: 'dash', dash: { n: 6, d: 105, r: 112, color: '#a66bff', meat: 0 } },
  hamster: { name: '西當普利鼠', role: '中距離・震暈', desc: '跳起來用大錘子砸，砸中就暈', ult: '起司風暴', ultDesc: '一圈起司繞著身體狂轉六秒，靠近就被打飛',
    hp: 170, spd: 118, cd: 0.8, dmg: 34, range: 165, crit: 0.1, size: 72, atk: { k: 'slam', r: 72, stun: 0.6, push: 120 }, ultK: 'storm' },
  yuge: { name: '魚哥', role: '遠攻・爆炸', desc: '丟出南瓜，落地炸開一大片', ult: '南瓜重擊', ultDesc: '天上掉下十八顆大南瓜，專砸敵人',
    hp: 175, spd: 120, cd: 0.8, dmg: 34, range: 290, crit: 0.08, size: 84, atk: { k: 'lob', art: 'pumpkin', r: 82, push: 190, stun: 0.35 }, ultK: 'rain' },
  xiaoni: { name: '小妮', role: '近戰・超重擊', desc: '一百噸大錘子，出手慢但一砸就是一大片', ult: '百噸重錘', ultDesc: '巨大金錘從天而降，全畫面敵人一起遭殃',
    hp: 175, spd: 114, cd: 1.2, dmg: 62, range: 140, crit: 0.1, size: 90, swing: 0.8, atk: { k: 'slam', r: 102, stun: 0.5, push: 240 }, ultK: 'hammer' },
  xuejie: { name: '學姊', role: '遠攻・緩速', desc: '丟冰飲潑一片，被潑到的敵人變慢', ult: '學姊罩你', ultDesc: '六秒無敵護罩，邊補血邊凍傷靠近的敵人',
    hp: 150, spd: 114, cd: 0.7, dmg: 24, range: 310, crit: 0.08, size: 82, atk: { k: 'shot', art: 'cup', v: 300, r: 13, pierce: 1, push: 40, burst: 56, slow: 2 }, ultK: 'shield' },
  heart: { name: 'EN', role: '近戰・全方位', desc: '棒棒糖掃一整圈，打倒敵人常掉糖果補血', ult: '甜蜜重擊', ultDesc: '周圍敵人被迷住五秒不動，受到的傷害加倍',
    hp: 190, spd: 120, cd: 0.72, dmg: 29, range: 118, crit: 0.1, size: 82, candy: 0.035, atk: { k: 'spin', push: 150 }, ultK: 'charm' },
};
const ENEMIES = {
  grunt:  { hp: 13,  spd: 44, dmg: 7,  r: 12, xp: 1, h: 46 },   // 黃巾兵
  spear:  { hp: 27,  spd: 52, dmg: 10, r: 12, xp: 2, h: 50 },   // 長槍兵
  archer: { hp: 20,  spd: 46, dmg: 8,  r: 12, xp: 2, h: 47, range: 185 },   // 弓兵
  rider:  { hp: 42,  spd: 82, dmg: 13, r: 17, xp: 3, h: 64 },   // 騎兵
  shield: { hp: 115, spd: 34, dmg: 13, r: 15, xp: 5, h: 54 },   // 盾兵
};
// 魔王出場順序：每關四位，依序套用這四格的時間和強度；最後一位打倒就過關
const SLOTS = [
  { hp: 900,   spd: 50, dmg: 16, r: 26, h: 106, xp: 30, at: 95,  gap: 3.4, coin: 25 },
  { hp: 3000,  spd: 50, dmg: 20, r: 32, h: 128, xp: 70, at: 180, gap: 2.6, coin: 50, big: true },
  { hp: 4200,  spd: 56, dmg: 20, r: 26, h: 108, xp: 60, at: 245, gap: 2.8, coin: 60 },
  { hp: 28000, spd: 62, dmg: 26, r: 36, h: 150, xp: 0,  at: 300, gap: 1.9, coin: 200, big: true, last: true },
];
// 招式：charge 衝鋒、slam 跳劈、spin 橫掃、ring 火球圈、volley 連射、bolts 落雷、burn 火攻、call 召兵、spiral 旋轉彈幕、trap 八方陣、breath 吐息。k 是血量倍率，combo 是固定連衝次數
const BOSSES = {
  yuji:      { name: '于吉', el: 'arcane',   moves: ['bolts'] },
  yanliang:  { name: '顏良', el: 'blade',   moves: ['slam', 'charge'] },
  wenchou:   { name: '文醜', el: 'wind',   moves: ['charge', 'spin'] },
  zhangjiao: { name: '張角', el: 'bolt',   moves: ['bolts', 'call', 'ring', 'bolts', 'slam'] },
  machao:    { name: '馬超', el: 'wind',   moves: ['charge'] },
  zhangliao: { name: '張遼', el: 'ice',   moves: ['charge', 'volley'] },
  weiyan:    { name: '魏延', el: 'dark',   moves: ['spin', 'charge'] },
  huaxiong:  { name: '華雄', el: 'fire',   moves: ['slam', 'charge', 'spin', 'slam', 'call'] },
  wangyun:   { name: '王允', el: 'holy',   moves: ['call'] },
  dongzhuo:  { name: '董卓', el: 'poison',   moves: ['slam', 'call', 'ring'] },
  diaochan:  { name: '貂蟬', el: 'bloom',   moves: ['volley', 'spiral'] },
  lvbu:      { name: '呂布', el: 'dark',   k: .92, moves: ['charge', 'ring', 'slam', 'spin'] },
  xiahoudun: { name: '夏侯惇', el: 'fire', moves: ['charge', 'spin'] },
  xuchu:     { name: '許褚', el: 'earth',   moves: ['slam', 'slam', 'spin'] },
  dianwei:   { name: '典韋', el: 'blade',   moves: ['spin', 'slam'] },
  caocao:    { name: '曹操', el: 'dark',   moves: ['volley', 'call', 'charge', 'volley', 'spin'] },
  ganning:   { name: '甘寧', el: 'water',   moves: ['charge', 'volley'] },
  taishici:  { name: '太史慈', el: 'bolt', moves: ['volley', 'charge', 'ring'] },
  luxun:     { name: '陸遜', el: 'fire',   moves: ['burn', 'volley'] },
  zhouyu:    { name: '周瑜', el: 'fire',   k: .8, moves: ['burn', 'ring', 'burn', 'spiral'] },
  caopi:     { name: '曹丕', el: 'ice',   moves: ['volley', 'charge'] },
  guojia:    { name: '郭嘉', el: 'ice',   moves: ['bolts', 'ring'] },
  xunyu:     { name: '荀彧', el: 'holy',   moves: ['call', 'bolts'] },
  simayi:    { name: '司馬懿', el: 'dark', k: .8, moves: ['spiral', 'bolts', 'burn', 'call', 'ring'] },
  lusu:      { name: '魯肅', el: 'water',   moves: ['call', 'volley'] },
  sunce:     { name: '孫策', el: 'blade',   moves: ['charge', 'slam'], k: .62 },
  daqiao:    { name: '大喬', el: 'bloom',   moves: ['spiral', 'ring'] },
  sunquan:   { name: '孫權', el: 'water',   moves: ['burn', 'call', 'volley', 'spiral'], k: .55 },
  guanping:  { name: '關平', el: 'blade',   moves: ['spin', 'charge'] },
  huangzhong: { name: '黃忠', el: 'holy',  moves: ['volley', 'volley', 'bolts'], k: .85 },
  jiangwei:  { name: '姜維', el: 'wind',   moves: ['charge', 'volley'], combo: 1 },
  zhaoyun:   { name: '趙雲', el: 'bolt',   moves: ['charge', 'spin', 'charge', 'volley'], combo: 2, k: .88 },
  pangtong:  { name: '龐統', el: 'fire',   moves: ['burn', 'bolts'] },
  golemb:    { name: '寒晶石魔', el: 'ice', moves: ['slam', 'ring', 'trap'], h: 122, k: .8 },
  xiaoqiao:  { name: '小喬', el: 'bloom',   moves: ['spiral', 'volley'] },
  zhugeliang: { name: '諸葛亮', el: 'arcane', moves: ['trap', 'bolts', 'spiral', 'trap', 'burn'], k: .7 },
  golemr:    { name: '熔岩石魔', el: 'fire', moves: ['burn', 'slam'], h: 108 },
  ape:       { name: '金鬃巨猿', el: 'earth', moves: ['slam', 'spin', 'charge'], h: 140 },
  serpent:   { name: '幻彩蛟龍', el: 'arcane', moves: ['spiral', 'bolts'], h: 128 },
  dragon:    { name: '赤煉魔龍', el: 'fire', moves: ['breath', 'ring', 'burn', 'breath', 'slam', 'call'], h: 146, r: 44 },
};
// 強化：seal 是圖示印章上的字；ally 是援軍
const UPS = {
  spin:  { name: '旋風斬', seal: '旋', kind: '招式', max: 5, txt: l => l ? '範圍和傷害提高' : '定時在身邊橫掃一圈' },
  bolt:  { name: '天雷',   seal: '雷', kind: '招式', max: 5, txt: l => l ? '多劈一道落雷' : '落雷劈向附近的敵人' },
  fire:  { name: '火圈',   seal: '火', kind: '招式', max: 5, txt: l => l ? '火圈更大、更燙' : '腳下燃起火圈，靠近就燒傷' },
  ice:   { name: '冰刺',   seal: '冰', kind: '招式', max: 5, txt: l => l ? '範圍和傷害提高' : '冰刺炸開，敵人變慢' },
  arrow: { name: '箭雨',   seal: '箭', kind: '招式', max: 5, txt: l => l ? '多射一支箭' : '朝最近的敵人射出扇形飛箭' },
  hole:   { name: '黑洞',   seal: '洞', kind: '招式', max: 5, txt: l => l ? '吸力範圍和傷害提高' : '把一群敵人吸成一團' },
  meteor: { name: '隕石',   seal: '隕', kind: '招式', max: 5, txt: l => l ? '範圍和傷害提高' : '隕石砸向敵人最多的地方' },
  poison: { name: '毒霧',   seal: '毒', kind: '招式', max: 5, txt: l => l ? '毒更痛、留更久' : '走過的地方留下毒，追來的敵人會中毒' },
  wheel:  { name: '飛輪',   seal: '輪', kind: '招式', max: 5, txt: l => l ? '多一個飛輪，也更痛' : '飛輪繞著你轉，碰到就受傷' },
  trap:   { name: '地刺陣', seal: '刺', kind: '招式', max: 5, txt: l => l ? '多放一個地刺，也更痛' : '在身邊埋地刺，敵人踩到會定住' },
  pow:   { name: '猛力',   seal: '攻', kind: '體質', max: 5, txt: () => '所有傷害 +14%' },
  haste: { name: '疾攻',   seal: '疾', kind: '體質', max: 5, txt: () => '普攻和招式加快 8%' },
  body:  { name: '強身',   seal: '血', kind: '體質', max: 5, txt: () => '最大血量 +22%，並補滿增加的量' },
  boots: { name: '神行',   seal: '行', kind: '體質', max: 3, txt: () => '跑速 +9%，撿取範圍 +30%' },
  liubei:   { name: '劉備', ally: true, kind: '援軍', max: 4, txt: l => l ? '補血和聖光更強' : '定時幫你補血，並降下聖光' },
  guanyu:   { name: '關羽', ally: true, kind: '援軍', max: 4, txt: l => l ? '大刀傷害和範圍提高' : '揮大刀重劈靠近的敵人' },
  zhangfei: { name: '張飛', ally: true, kind: '援軍', max: 4, txt: l => l ? '怒吼傷害和範圍提高' : '一聲怒吼震退並震暈敵人' },
};
// 招式合體：招式練到滿級，又學過 need 那個體質，升級或開寶箱就會出現
const EVO = {
  spin:   { need: 'pow',   name: '旋風無雙', seal: '嵐', txt: '橫掃範圍加大，還會甩出三道龍捲風' },
  bolt:   { need: 'haste', name: '雷神降世', seal: '霆', txt: '落雷不停劈滿整個畫面' },
  fire:   { need: 'body',  name: '朱雀火海', seal: '雀', txt: '火圈變成火海，還會飛出火鳥追敵人' },
  ice:    { need: 'boots', name: '冰封千里', seal: '凍', txt: '整個畫面的敵人一起凍住' },
  arrow:  { need: 'haste', name: '萬箭齊發', seal: '萬', txt: '向四面八方射出一整圈冰槍' },
  hole:   { need: 'body',  name: '吞天黑洞', seal: '吞', txt: '黑洞更大，消失時還會大爆炸' },
  meteor: { need: 'pow',   name: '天崩地裂', seal: '崩', txt: '一次砸下三顆大隕石' },
  poison: { need: 'boots', name: '五毒瘴氣', seal: '瘴', txt: '毒池變大，毒倒的敵人會炸開傷到旁邊' },
  wheel:  { need: 'haste', name: '乾坤飛輪', seal: '乾', txt: '內外兩圈飛輪，反方向一起轉' },
  trap:   { need: 'pow',   name: '天羅地網', seal: '羅', txt: '埋下滿地大地刺，踩到就炸一大片' },
};
const MOVE_MAX = 5;   // 每場最多帶幾種招式，體質和援軍不算
const TRIO = ['liubei', 'guanyu', 'zhangfei'];
const xpNeed = l => Math.round(5 + l * 4.2 + l * l * 0.42);
// 敵人成長：血量隨分鐘提高；同時在場上限；每秒生成數
const hpMul = t => 1 + t / 60 * 0.42 + (t / 60) ** 2 * 0.15;
const crowd = t => Math.min(150, 14 + t * 0.62);
const spawnRate = t => 2.2 + t * 0.043;
const MIX = [   // [從第幾秒開始, 各兵種權重]
  [0,   { grunt: 1 }],
  [40,  { grunt: 5, spear: 2 }],
  [75,  { grunt: 5, spear: 3, archer: 1.2 }],
  [120, { grunt: 5, spear: 4, archer: 1.3, rider: 1 }],
  [190, { grunt: 4, spear: 5, archer: 1.5, rider: 1.6, shield: 1 }],
  [260, { grunt: 3, spear: 5, archer: 1.6, rider: 2.4, shield: 1.8 }],
];
const RINGS = [[65, 18, 'grunt'], [140, 26, 'grunt'], [215, 26, 'spear'], [275, 34, 'spear']];   // 包圍波：[秒, 數量, 兵種]

/* ── 永久升級與關卡（局外成長） ── */
// add＝每級加多少；base＝第一級價錢，之後越來越貴
const PERMS = {
  atk:   { name: '武力', seal: '武', base: 60, add: .05,  txt: v => `傷害 +${v}%` },
  hp:    { name: '體魄', seal: '體', base: 60, add: .06,  txt: v => `血量 +${v}%` },
  armor: { name: '鐵甲', seal: '甲', base: 70, add: .02,  txt: v => `受傷 -${v}%` },
  haste: { name: '迅捷', seal: '迅', base: 80, add: .02,  txt: v => `出手快 ${v}%` },
  spd:   { name: '輕功', seal: '輕', base: 60, add: .015, txt: v => `跑速 +${v}%` },
  ult:   { name: '鬥志', seal: '鬥', base: 60, add: .06,  txt: v => `大招集氣 +${v}%` },
  mag:   { name: '聚寶', seal: '聚', base: 40, add: .1,   txt: v => `撿取範圍 +${v}%` },
  coin:  { name: '財運', seal: '財', base: 70, add: .08,  txt: v => `銅錢 +${v}%` },
};
const PERM_MAX = 15, permCost = (k, l) => Math.round(PERMS[k].base * (l + 1) ** 1.35 / 5) * 5;
// 打倒最後的魔王開下一關。hp／dmg 是敵人倍率，coin 是銅錢倍率，mix 是兵種權重倍率，art 是地圖和軍服配色
const STAGES = [
  { name: '黃巾之亂', hp: 1,    dmg: 1,    coin: 1,   boss: ['yuji', 'yanliang', 'wenchou', 'zhangjiao'], mix: {},
    art: { base: '#86a05c', dark: '#7a9552', lite: '#94ac68', path: '#b39d6b', tuft: ['#6b8547', '#a3b976'], dot: ['#f6efd9', '#eebf4f', '#e2836f'], bush: ['#567239', '#668547', '#7d9c58'], flag: '#e0a526', word: '黃', hat: '#f2c230', cloth: '#c98a2b' } },
  { name: '汜水關',   hp: 1.35, dmg: 1.22, coin: 1.4, boss: ['machao', 'zhangliao', 'weiyan', 'huaxiong'], mix: { rider: 2.4 },
    art: { base: '#bd9f6e', dark: '#ad8f5f', lite: '#ccb181', path: '#9b8a58', tuft: ['#94804e', '#d8c594'], dot: ['#8f7a55', '#dccaa0', '#a3875a'], bush: ['#7d7a3e', '#96914f', '#b1a964'], flag: '#5d3b78', word: '董', hat: '#8a6bb0', cloth: '#6b4a8a' } },
  { name: '虎牢關',   hp: 1.7,  dmg: 1.44, coin: 1.9, boss: ['wangyun', 'dongzhuo', 'diaochan', 'lvbu'], mix: { spear: 1.5, rider: 1.6 },
    art: { base: '#a8786a', dark: '#99695c', lite: '#b88a7b', path: '#c4a084', tuft: ['#80564a', '#cda393'], dot: ['#e9c9a5', '#8a5a4d', '#d98a5f'], bush: ['#6e4a33', '#875d3f', '#a47a50'], flag: '#a3231f', word: '呂', hat: '#d9402f', cloth: '#7a2b2b' } },
  { name: '官渡之戰', hp: 2,    dmg: 1.64, coin: 2.5, boss: ['xiahoudun', 'xuchu', 'dianwei', 'caocao'], mix: { shield: 2.4 },
    art: { base: '#b9ab52', dark: '#aa9b46', lite: '#cabd66', path: '#a98d55', tuft: ['#8f8238', '#e0d582'], dot: ['#fff3c0', '#d98f36', '#c96f3a'], bush: ['#a2622a', '#c17c33', '#dc9c48'], flag: '#2f4f8f', word: '曹', hat: '#4a7fc0', cloth: '#34558c' } },
  { name: '赤壁之戰', hp: 2.2,  dmg: 1.76, coin: 3.2, boss: ['ganning', 'taishici', 'luxun', 'zhouyu'], mix: { archer: 2.6 },
    art: { base: '#5c8a86', dark: '#517d7a', lite: '#6b9a95', path: '#8a9a78', tuft: ['#406a68', '#8db8b0'], dot: ['#cfe8e0', '#f0a050', '#7fb0a8'], bush: ['#2f5a4c', '#3f6f5c', '#5a8c74'], flag: '#b8332a', word: '吳', hat: '#e05a3a', cloth: '#b04a30' } },
  { name: '五丈原',   hp: 2.28,  dmg: 1.7,    coin: 4,   boss: ['caopi', 'guojia', 'xunyu', 'simayi'], mix: { rider: 1.6, shield: 1.6, archer: 1.5 },
    art: { base: '#8a86a3', dark: '#7c7896', lite: '#9b97b3', path: '#a79c9c', tuft: ['#66627f', '#bab6cf'], dot: ['#e6e2f2', '#c9a0c0', '#a8b8d8'], bush: ['#4d4a68', '#625f80', '#7f7b9c'], flag: '#26263f', word: '魏', hat: '#5a68a8', cloth: '#3c3f63' } },
  { name: '江東爭霸', hp: 2.35, dmg: 1.72, coin: 5,   boss: ['lusu', 'sunce', 'daqiao', 'sunquan'], mix: { archer: 2, spear: 1.5 },
    art: { base: '#c79a92', dark: '#b88a83', lite: '#d6aba2', path: '#d9c3a0', tuft: ['#9c6e6a', '#ebccc2'], dot: ['#fff0f0', '#f3a6b8', '#e0788e'], bush: ['#c56b85', '#dc8aa0', '#f2b3c2'], flag: '#8f1f2a', word: '孫', hat: '#c9303e', cloth: '#8a2a38' } },
  { name: '定軍山',   hp: 2.45, dmg: 1.8, coin: 6,   boss: ['guanping', 'huangzhong', 'jiangwei', 'zhaoyun'], mix: { spear: 2, shield: 1.6 },
    art: { base: '#c3ccd6', dark: '#b2bdc9', lite: '#d4dce4', path: '#a9a79c', tuft: ['#8b9aa8', '#eef3f7'], dot: ['#ffffff', '#9fb4c8', '#dfe8ef'], bush: ['#5d7f73', '#7d9e92', '#dfe9ec'], flag: '#2f7a5a', word: '蜀', hat: '#3f9a70', cloth: '#2c6b50' } },
  { name: '八陣圖',   hp: 2.55, dmg: 1.74, coin: 7.5, boss: ['pangtong', 'golemb', 'xiaoqiao', 'zhugeliang'], mix: { archer: 2, shield: 2 },
    art: { base: '#567089', dark: '#4b647c', lite: '#637e98', path: '#7a86a0', tuft: ['#3b5168', '#86a4bd'], dot: ['#bfe6ff', '#8fd0e8', '#e8f6ff'], bush: ['#2f5566', '#3f6f80', '#69a0ae'], flag: '#1f5d7a', word: '陣', hat: '#7ad0e8', cloth: '#2f6f8c' } },
  { name: '魔龍降世', hp: 2.8,  dmg: 2.1, coin: 10,  boss: ['golemr', 'ape', 'serpent', 'dragon'], mix: { rider: 2, shield: 2, archer: 1.5 },
    art: { base: '#54404a', dark: '#483640', lite: '#624c56', path: '#7a4436', tuft: ['#33252d', '#8a5a58'], dot: ['#ff9a4a', '#ff5a2e', '#ffcf6a'], bush: ['#2e2230', '#463248', '#6a3f52'], flag: '#1c1420', word: '魔', hat: '#e2482e', cloth: '#3d2a3f' } },
];
const lastBoss = i => BOSSES[STAGES[i].boss[3]].name;
const runCoin = W => W.t / 60 * 18 + W.kills * .05 + W.loot;   // 一局的基本銅錢，還沒乘關卡和財運

// ── 特效（圖名就是 assets/fx_<名稱>.webp）──
// 魔王屬性：b 子彈圖、w 子彈寬度、dir 會不會轉向、hit 落點、big 大招、burn 地上殘留、c 殘留顏色
const EL = {
  fire:   { b: 'fireball', w: 84, dir: 1, hit: 'boom',   big: 'pillar',  burn: 'fire',   c: '#e8501e' },
  ice:    { b: 'lance',    w: 74, dir: 1, hit: 'ice',    big: 'snow',    burn: 'whirl',  c: '#4aa8e0' },
  bolt:   { b: 'ball',     w: 62,         hit: 'bolt',   big: 'thunder', burn: 'fire',   c: '#e8c21e' },
  dark:   { b: 'void',     w: 46,         hit: 'hands',  big: 'dark',    burn: 'sflame', c: '#8a3fd0' },
  wind:   { b: 'disc',     w: 58, dir: 1, hit: 'gale',   big: 'leaf',    burn: 'fire',   c: '#5aa06a' },
  water:  { b: 'worb',     w: 32,         hit: 'geyser', big: 'wave',    burn: 'whirl',  c: '#2f8fd0' },
  earth:  { b: 'fireball', w: 84, dir: 1, hit: 'espike', big: 'gslam',   burn: 'fire',   c: '#a8703a' },
  holy:   { b: 'sunburst', w: 44,         hit: 'smite',  big: 'hpillar', burn: 'fire',   c: '#e8c21e' },
  arcane: { b: 'aorb',     w: 38,         hit: 'star',   big: 'circle',  burn: 'rune',   c: '#a04fe0' },
  poison: { b: 'pshot',    w: 66, dir: 1, hit: 'acid',   big: 'spore',   burn: 'puddle', c: '#8fc020' },
  bloom:  { b: 'charmed',  w: 30,         hit: 'thorns', big: 'feather', burn: 'fire',   c: '#e0608f' },
  blade:  { b: 'disc',     w: 58, dir: 1, hit: 'cleave', big: 'scythe',  burn: 'fire',   c: '#e8501e' },
};
// 主角：hit 普攻打中、ult 大招（t 播放秒數）、loop 大招期間一直播 [圖, 寬度, 往上移, 畫在人前面]
const HFX = {
  shark:    { hit: 'splash', ult: 'smokebomb', r: 190, t: 1.4 },
  dabao:    { hit: 'spark',  ult: 'plasma', r: 130, t: .4, loop: ['sunburst', 170, -14] },
  joy:      { hit: 'flurry', ult: 'slash',  r: 92, t: .3 },
  mantou:   { hit: 'spark',  ult: 'gslam',  r: 170, t: .7 },
  michelin: { hit: 'upper',  ult: 'pow',    r: 90, t: .7, loop: ['breath', 150, 24, 0, 1] },
  nekomeow: { hit: 'mana',   ult: 'mana',   r: 170, t: .8, loop: ['rune', 210, 0] },
  pudding:  { hit: 'slash',  ult: 'wings',  r: 130, t: 1.5 },
  yam:      { hit: 'scythe', ult: 'hands',  r: 100, t: .6 },
  hamster:  { hit: 'hammer', ult: 'leaf',   r: 150, t: 1, loop: ['gale', 230, -14, 1] },
  yuge:     { hit: 'barrel', ult: 'barrel', r: 95, t: .9 },
  xiaoni:   { hit: 'pow',    ult: 'nuke',   r: 260, t: 2 },
  xuejie:   { hit: 'splash', ult: 'geyser', r: 120, t: 1.2, loop: ['worb', 150, -38, 1] },
  heart:    { hit: 'collect', ult: 'firework', r: 230, t: 1.3, loop: ['charmed', 70, 62, 1] },
};

// ── 首頁「說明」：[標題, 內文]。招式頁由 UPS、EVO 自動產生，不用另外改 ──
const GUIDE = {
  legal: [
    ['版權所有 © 咖哩AI個人工作室', '「萌將生存」的遊戲內容、程式和角色圖，未經同意請勿複製、改作或拿去商業使用。歡迎分享遊戲網址給朋友玩。'],
    ['角色肖像', '部分主角取材自真實人物，請不要把角色圖拿去做其他用途。'],
    ['購買的自創角色', '購買自創角色後，該角色會放進遊戲，所有人都看得到。角色的圖片和構想由購買的人提供，請先確認自己有權使用；咖哩不負責該自創角色的版權問題。'],
    ['特效素材', '部分特效是別人開放使用的作品，著作權屬於原作者：pixelfx（© 2026 Patch、Hugo Duprez，MIT 授權）、PVFX Foundry（nerijs，CC0）、Hit animation（Sinestesia，CC0）。'],
  ],
  play: [
    ['目標', '每關有四位魔王，分別在 1:35、3:00、4:05、5:00 登場。打倒最後一位就過關，並解鎖下一關。'],
    ['操作', '按住畫面拖曳就能走動，普攻和招式都會自動打。電腦可以用 WASD 或方向鍵移動、空白鍵放大招、P 鍵暫停。'],
    ['大招', '打倒敵人會集氣，右下角的圖亮起來就能按。每位主角的大招都不同，有些放的時候會無敵，頭上會倒數。'],
    ['升級', '左上角金色方塊是你的等級，旁邊藍色的是經驗條。撿地上的寶石會加經驗，滿了就升級，每次三選一。招式每場最多帶 5 種，體質和援軍不算在內。'],
    ['閃躲', '地上出現紅圈或紅色長條，就是魔王要打的地方，快點離開。魔王頭上跳出「！」代表要出招了。'],
    ['撿東西', '雞腿補血，磁鐵把全場寶石吸過來。前三位魔王會掉寶箱，一次拿三樣強化。'],
    ['永久強化', '打完不管輸贏都有銅錢，到首頁左上角「強化」花掉，之後每一場、每位主角都會變強。想重新分配可以按「退回重配」，銅錢全數退還。'],
    ['打不過的時候', '先回前面的關卡多賺銅錢買強化，再試著湊出招式合體。'],
  ],
  app: [
    ['加到主畫面有什麼好處', '手機桌面會多一個遊戲圖示，點下去就能玩，跟 App 一樣沒有網址列，畫面比較大。不用下載，也不佔什麼空間。'],
    ['iPhone', '1. 用 Safari 打開遊戲。\n2. 按「分享」（方框加向上箭頭）。沒看到的話，先按「⋯」再找分享。\n3. 往下滑，按「加入主畫面」。沒看到就先按「更多」或「顯示更多」。\n4. 按右上角「加入」。'],
    ['安卓手機', '1. 用 Chrome 打開遊戲。\n2. 按首頁左上的「加到主畫面」，跳出視窗就按安裝。\n3. 沒跳出視窗的話，按右上角「⋮」，選「加到主畫面」或「安裝應用程式」。'],
    ['從 LINE、FB、IG 點進來的', '這些 App 裡面的網頁不能加到主畫面。請先複製遊戲網址，貼到 Safari 或 Chrome 打開，再照上面做。'],
    ['iPhone 進度要自己帶過去', 'iPhone 從主畫面打開時，進度跟 Safari 是分開的。加之前先到「存檔」複製存檔碼，加好後從主畫面打開，再到「存檔」貼上讀取。'],
    ['會自動更新', '每次打開或切回遊戲都會檢查新版，有的話會自動換好，進度不會不見。正在打的那一場不會被打斷，回首頁才更新。'],
    ['想換成新圖示', '舊圖示不會自動換。請先從舊圖示打開遊戲複製存檔碼，再刪掉舊圖示重新加一次。iPhone 刪掉圖示，裡面的進度也會一起刪掉，一定要先備份。'],
  ],
  save: [
    ['會自動存', '銅錢、永久強化、解鎖的關卡和通關紀錄都會自動存在這支手機的瀏覽器裡。打到一半關掉網頁，那一場不會保留。'],
    ['什麼時候會不見', '清除瀏覽器資料、用無痕模式，或換瀏覽器、換手機，進度都不會跟過去。iPhone 的 Safari 超過 7 天沒開這個遊戲，也可能自動清掉。'],
    ['怎麼備份', '首頁按「存檔」，再按「複製存檔碼」，貼到 LINE 記事本之類的地方留著。進度有變就重新複製一份，舊的存檔碼只有當時的進度。'],
    ['換手機怎麼搬', '新手機打開遊戲，首頁按「存檔」，把存檔碼貼到下面那格再讀取。讀取後會蓋掉那支手機原本的進度。'],
    ['雲端存檔', '還沒有，之後會做。目前請先用存檔碼備份。'],
  ],
};

// ── 首頁「贊助」：贊助網址，和購買自創角色的聯絡信箱（價錢寫在 index.html） ──
const LINKS = { pay: 'https://p.ecpay.com.tw/1C7FB', mail: 'sky03104@gmail.com', site: 'https://sky03104.github.io/mengjiang-survival/', say: '一隻柴犬打一百個！來玩《萌將生存》，免費、不用下載，點開就能玩' };

// ── 首頁「更新」：最新的放最上面 ──
const NEWS = [
  ['1.26', '12/26', ['呂布、曹操、周瑜、諸葛亮換上更華麗的新造型']],
  ['1.25', '12/25', ['首頁選主角時有音效，每位的音高不一樣']],
  ['1.24', '12/25', ['戰鬥音樂換成可愛的木琴進行曲，魔王出現時會換成另一首']],
  ['1.23', '12/25', ['首頁加上可愛的背景音樂，用右上角的「聲音」開關']],
  ['1.22', '12/25', ['首頁主角加上待機動作：啃雞腿、吃罐頭、洗臉、唱歌，點不同主角看看']],
  ['1.21', '12/25', ['首頁新增「分享」，會複製遊戲連結並打開 LINE 傳給朋友']],
  ['1.20', '12/25', ['首頁和讀取畫面換上新的標題字', '版權說明加上購買自創角色的說明']],
  ['1.19', '12/25', ['有新版本時會自動更新，加到主畫面的也會']],
  ['1.18', '12/25', ['戰鬥畫面的等級變大變清楚，加上經驗條百分比']],
  ['1.17', '12/25', ['點一下關卡名稱會打開列表，可以直接選關']],
  ['1.16', '12/25', ['首頁按鈕全部加上彩色圖示，換成金邊漆木風格', '出陣、選關卡、升級卡片和其他按鈕一起換新']],
  ['1.15', '12/25', ['首頁新增「加到主畫面」，可以像 App 一樣打開', '換上新的 App 圖示', '說明新增「安裝」頁']],
  ['1.14', '12/25', ['購買自創角色的說明加上：真人需附上本人同意']],
  ['1.13', '12/25', ['「贊助」加上購買自創角色的價錢和聯絡信箱']],
  ['1.12', '12/25', ['首頁新增「贊助」，可以贊助支持或聯絡購買自創角色']],
  ['1.11', '12/25', ['招式、合體和體質都有圖示，說明、升級卡片和戰鬥畫面都看得到']],
  ['1.10', '12/25', ['讀取畫面換新背景，主角全員到齊', '說明新增「版權」頁']],
  ['1.9', '12/25', ['首頁新增「說明」，可以查玩法、招式和存檔', '首頁新增「更新」，可以看每次改了什麼', '關卡上方加上「選擇關卡」']],
  ['1.8', '12/25', ['新增 10 種招式合體，招式練滿再配上指定體質就會出現', '暫停時可以看合體還差什麼', '每關最後一位魔王血量增加 12%', '修正往左走遠後畫面會閃爍']],
  ['1.7', '12/25', ['新增黑洞、隕石、毒霧、飛輪、地刺陣 5 種招式', '每場最多帶 5 種招式', '結算和暫停的按鈕改成「回首頁」']],
  ['1.6', '12/25', ['無敵大招加上光罩、倒數和結束提示', '永久強化看得出哪些買得起、還差多少錢']],
  ['1.5', '12/25', ['新增 55 組特效，主角和魔王各有不同演出', '九億、學姊變強，第 6 關變簡單一點']],
  ['1.4', '12/25', ['增加到 10 關，每關四位魔王都不同', '新增「？」隨機主角、通關紀錄和首頁存檔按鈕', '大招按鈕換成圖片']],
  ['1.3', '12/25', ['改名為「萌將生存」', '新增存檔碼，可以備份和換手機']],
  ['1.2', '12/25', ['新增永久強化和關卡選擇', '修正 iPhone 選角畫面重疊']],
  ['1.1', '12/25', ['新增 10 位主角，總共 13 位']],
  ['1.0', '12/25', ['第一版推出']],
];
