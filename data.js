// 遊戲數值表：想調平衡改這裡就好，不用動 game.js
// atk 普攻寫法：melee＝朝敵人掃一片、slam＝砸在敵人頭上、lob＝丟出去落地爆炸、shot＝射出去（burst 命中會炸開、homing 會追人）
// 物件順序就是存檔碼的順序，不能動；首頁排列看下面的 LINEUP
const HEROES = {
  shark: { name: '鯊魚煙', role: '近戰・耐打', desc: '一口咬掉前方一整片敵人，咬倒就回血', ult: '煙霧瀰漫', ultDesc: '吐出大片濃煙，煙裡的敵人動彈不得並持續受傷',
    hp: 200, spd: 114, cd: 0.74, dmg: 32, range: 124, crit: 0.08, size: 88, atk: { k: 'melee', fx: 'bite', leech: 1.5 }, ultK: 'smoke' },
  dabao: { name: '大寶', role: '遠攻・穿透', desc: '從嘴裡射出金色光球，一顆最多打穿四個敵人', ult: '光球連發', ultDesc: '朝四面八方連射六輪巨大光球',
    hp: 115, spd: 116, cd: 0.72, dmg: 19, range: 330, crit: 0.08, size: 74, scale: { attack: 1.28 }, atk: { k: 'shot', art: 'orb', v: 330, r: 15, pierce: 4, push: 90 }, ultK: 'orbs' },
  joy: { name: '九億', role: '高速・暴擊', desc: '跑得最快，爪擊又快又容易暴擊', ult: '紅纓突襲', ultDesc: '無敵連續突進九次，結束後掉落一隻大雞腿補血',
    hp: 155, spd: 138, cd: 0.44, dmg: 19, range: 102, crit: 0.28, size: 70, scale: { attack: 0.87 }, atk: { k: 'melee', fx: 'claw' }, ultK: 'dash', dash: { n: 9, d: 58, r: 92, color: '#ff6a45', meat: 1 } },
  mantou: { name: '饅頭', role: '近戰・最硬', desc: '肉球巴掌打一片，受到的傷害少兩成', ult: '肉球鎮營', ultDesc: '連蓋五個巨大肉球印，震暈周圍所有敵人',
    hp: 235, spd: 110, cd: 0.74, dmg: 31, range: 120, crit: 0.06, size: 86, armor: 0.8, atk: { k: 'melee', fx: 'claw' }, ultK: 'stomp' },
  michelin: { name: '米大哥', role: '近戰・撞飛', desc: '低頭猛撞，把敵人頂飛還會撞暈', ult: '汪汪衝鋒', ultDesc: '四秒內無敵又跑超快，撞到誰誰就飛出去',
    hp: 225, spd: 114, cd: 0.74, dmg: 35, range: 124, crit: 0.08, size: 74, atk: { k: 'melee', fx: 'crit', push: 420, stun: 0.45 }, ultK: 'ram' },
  nekomeow: { name: '那隻喵', role: '遠攻・追蹤', desc: '丟出兩個會追敵人的貓掌，一個可以打兩下', ult: '雲爪妙計', ultDesc: '一口氣放出大量追蹤貓掌',
    hp: 115, spd: 118, cd: 0.76, dmg: 15, range: 340, crit: 0.12, size: 66, atk: { k: 'shot', art: 'paw', n: 2, v: 250, r: 13, pierce: 2, push: 60, homing: true, life: 2.2 }, ultK: 'paws' },
  pudding: { name: '布丁', role: '輔助・帶援軍', desc: '開場就有一位援軍跟著，援軍傷害多兩成', ult: '暖心號令', ultDesc: '補回兩成血、震退敵人、叫回倒下的援軍，援軍狂攻六秒（這六秒大招不集氣）',
    hp: 170, spd: 112, cd: 0.72, dmg: 25, range: 116, crit: 0.08, size: 76, ally: 1.2, start: 'aid', atk: { k: 'melee', fx: 'claw' }, ultK: 'warm' },
  yam: { name: '蕃薯', role: '近戰・獵殺', desc: '咬得又遠又痛，咬倒敵人就能馬上再咬', ult: '黑虎撲殺', ultDesc: '無敵連撲六次，每一撲都是重擊',
    hp: 150, spd: 126, cd: 0.76, dmg: 33, range: 134, crit: 0.18, size: 82, atk: { k: 'melee', fx: 'bite', chain: 0.5 }, ultK: 'dash', dash: { n: 6, d: 105, r: 112, color: '#a66bff', meat: 0 } },
  hamster: { name: '西當普利鼠', role: '中距離・震暈', desc: '跳起來用大錘子砸，砸中就暈', ult: '起司風暴', ultDesc: '一圈起司繞著身體狂轉六秒，靠近就被打飛',
    hp: 170, spd: 118, cd: 0.68, dmg: 34, range: 165, crit: 0.1, size: 72, atk: { k: 'slam', r: 88, stun: 0.6, push: 120 }, ultK: 'storm' },
  yuge: { name: '魚哥', role: '遠攻・爆炸', desc: '丟出南瓜，落地炸開一大片', ult: '南瓜重擊', ultDesc: '天上掉下十八顆大南瓜，專砸敵人',
    hp: 175, spd: 120, cd: 0.8, dmg: 34, range: 290, crit: 0.08, size: 84, atk: { k: 'lob', art: 'pumpkin', r: 92, push: 190, stun: 0.35 }, ultK: 'rain' },
  xiaoni: { name: '小妮', role: '近戰・超重擊', desc: '一百噸大錘子，出手慢但一砸就是一大片', ult: '百噸重錘', ultDesc: '巨大金錘從天而降，全畫面敵人一起遭殃',
    hp: 175, spd: 114, cd: 1.2, dmg: 62, range: 140, crit: 0.1, size: 90, swing: 0.8, atk: { k: 'slam', r: 102, stun: 0.5, push: 240 }, ultK: 'hammer' },
  xuejie: { name: '學姊', role: '遠攻・緩速', desc: '丟冰飲潑一片，被潑到的敵人變慢', ult: '學姊罩你', ultDesc: '四秒無敵金鐘罩，邊補血邊凍傷靠近的敵人；集氣比較慢',
    hp: 150, spd: 114, cd: 0.7, dmg: 24, range: 310, crit: 0.08, size: 82, charge: .5, atk: { k: 'shot', art: 'cup', v: 300, r: 13, pierce: 1, push: 40, burst: 56, slow: 2 }, ultK: 'shield' },
  heart: { name: 'EN', role: '近戰・全方位', desc: '棒棒糖掃一整圈，打倒敵人常掉糖果補血', ult: '甜蜜重擊', ultDesc: '周圍敵人被迷住五秒不動，受到的傷害加倍',
    hp: 190, spd: 120, cd: 0.72, dmg: 29, range: 136, crit: 0.1, size: 82, candy: 0.063, atk: { k: 'spin', push: 150 }, ultK: 'charm' },
  bian: { name: '彼岸', role: '近戰・開花', desc: '砍中的敵人會種下彼岸花，倒下時花炸開傷到旁邊', ult: '彼岸花海', ultDesc: '開出一片花海，敵人變慢又受傷，最後一刀收割血少的',
    hp: 165, spd: 130, cd: 0.54, dmg: 26, range: 112, crit: 0.18, size: 80, atk: { k: 'melee', fx: 'claw', lily: 4 }, ultK: 'lily' },
  wen: { name: '文', role: '遠攻・劍氣', desc: '揮出劍氣，飛越遠越大，能穿過好幾個敵人', ult: '飛雪劍陣', ultDesc: '劍飛上天化成三十六把，落下繞身旋轉，再往外擴散',
    hp: 172, spd: 120, cd: 0.68, dmg: 34, range: 330, crit: 0.12, size: 86, atk: { k: 'shot', art: 'qi', v: 380, r: 22, grow: 26, pierce: 7, push: 110, life: 1.05 }, ultK: 'swords' },
};
const LINEUP = [...new Set(['dabao', 'joy', 'shark', ...Object.keys(HEROES)])];   // 首頁顯示順序，第一位是開場預設
const ENEMIES = {
  grunt:  { hp: 13,  spd: 44, dmg: 7,  r: 12, xp: 1, h: 46 },   // 黃巾兵
  spear:  { hp: 27,  spd: 52, dmg: 10, r: 12, xp: 2, h: 50 },   // 長槍兵
  archer: { hp: 20,  spd: 46, dmg: 8,  r: 12, xp: 2, h: 47, range: 185 },   // 弓兵
  rider:  { hp: 42,  spd: 82, dmg: 13, r: 17, xp: 3, h: 64 },   // 騎兵
  shield: { hp: 115, spd: 34, dmg: 13, r: 15, xp: 5, h: 54 },   // 盾兵
  wolf:   { hp: 18,  spd: 84, dmg: 7,  r: 13, xp: 1, h: 44, pack: 3, mob: true },   // 野狼：pack 一次出幾隻。mob＝新小兵，CHAPTERS 有寫的章節才會出現
  toad:   { hp: 25,  spd: 36, dmg: 6,  r: 14, xp: 3, h: 44, range: 160, spit: true, mob: true },   // 毒蛙：停在遠處吐毒泡
  boar:   { hp: 50,  spd: 46, dmg: 8,  r: 17, xp: 4, h: 50, dash: 170, mob: true },   // 山豬：dash 距離內停一下，再直線衝撞
  bat:    { hp: 9,   spd: 96, dmg: 5,  r: 11, xp: 1, h: 42, pack: 4, mob: true },   // 蝙蝠：一次四隻
  skel:   { hp: 24,  spd: 48, dmg: 8,  r: 12, xp: 3, h: 48, revive: .4, mob: true },   // 骷髏兵：第一次倒下 1.2 秒後，用四成血量站起來
  slime:  { hp: 66,  spd: 36, dmg: 9,  r: 16, xp: 3, h: 46, split: 'slimelet', mob: true },   // 史萊姆：打倒分成兩隻小的
  slimelet: { hp: 16.5, spd: 58, dmg: 9, r: 10, xp: 1, h: 30, art: 'slime' },
  bee:    { hp: 8,   spd: 78, dmg: 5,  r: 10, xp: 1, h: 38, pack: 3, weave: true, mob: true },   // 毒蜂：左右飄著飛過來
  shell:  { hp: 60,  spd: 34, dmg: 8,  r: 16, xp: 3, h: 44, shell: 2.2, mob: true },   // 鐵甲龜：第一次掉到六成血會縮進殼裡幾秒，傷害只剩四分之一
  spider: { hp: 24,  spd: 50, dmg: 3,  r: 14, xp: 3, h: 42, range: 165, web: true, mob: true },   // 毒蜘蛛：吐絲，被黏到走路變慢
  shaman: { hp: 30,  spd: 42, dmg: 5,  r: 12, xp: 4, h: 50, range: 190, heal: .25, mob: true },   // 巫師：躲在後面幫旁邊的敵人補血
  jiang:  { hp: 40,  spd: 56, dmg: 9,  r: 13, xp: 3, h: 52, hop: true, mob: true },   // 殭屍：停一下跳一大步
  bomb:   { hp: 20,  spd: 62, dmg: 13, r: 12, xp: 2, h: 48, fuse: .95, mob: true },   // 炸彈兵：靠近後點火，時間到爆炸，也會炸到自己人；先打倒就不會爆
};
// 魔王出場順序：每關四位，依序套用這四格的時間和強度；最後一位打倒就過關。關卡類型可以蓋掉其中幾項（見 TYPES）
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
  caocao:    { name: '曹操', el: 'dark',   k: .85, moves: ['volley', 'call', 'charge', 'volley', 'spin'] },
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
  zhaoyun:   { name: '趙雲', el: 'bolt',   moves: ['charge', 'spin', 'charge', 'volley'], combo: 2, k: .75 },
  pangtong:  { name: '龐統', el: 'fire',   moves: ['burn', 'bolts'] },
  golemb:    { name: '寒晶石魔', el: 'ice', moves: ['slam', 'ring', 'trap'], h: 122, k: .8 },
  xiaoqiao:  { name: '小喬', el: 'bloom',   moves: ['spiral', 'volley'] },
  zhugeliang: { name: '諸葛亮', el: 'arcane', moves: ['trap', 'bolts', 'spiral', 'trap', 'burn'], k: .7 },
  golemr:    { name: '熔岩石魔', el: 'fire', moves: ['burn', 'slam'], h: 108 },
  ape:       { name: '金鬃巨猿', el: 'earth', moves: ['slam', 'spin', 'charge'], h: 140 },
  serpent:   { name: '幻彩蛟龍', el: 'arcane', moves: ['spiral', 'bolts'], h: 128 },
  dragon:    { name: '赤煉魔龍', el: 'fire', moves: ['breath', 'ring', 'burn', 'breath', 'slam', 'call'], h: 146, r: 44 },
};
// 整數關的最後魔王血剩六成時會變身。ult 是專屬大招，fx 是大招用的特效圖，k 是血量係數，dmg 是變身後傷害倍率；變身動畫圖是 assets/<id>_morph.webp
const AWAKE = {
  lvbu:   { name: '鬼神呂布', h: 205, ult: 'arms', fx: ['v_slash', 'v_claw'], k: 1.12, dmg: 1.2 },
  caocao: { name: '魔龍曹操', h: 205, ult: 'swords', fx: ['v_beam', 'v_sword'], k: 1.2, dmg: 1.2 },
  // 第 90 關又是呂布：血量係數寫在關卡表，大招多一輪（fin.plus）
  zhouyu:     { name: '朱雀周瑜',   h: 205, ult: 'blaze',  fx: ['v_pillar', 'pillar'], k: .52, dmg: 1.2 },
  zhugeliang: { name: '星神諸葛亮', h: 205, ult: 'stars',  fx: ['v_star', 'thunder'], k: .75, dmg: 1.2 },
  simayi:     { name: '冥狼司馬懿', h: 215, ult: 'devour', fx: ['v_hole', 'v_venom'], k: 1.2, dmg: 1.2 },
  sunquan:    { name: '海神孫權',   h: 205, ult: 'tides',  fx: ['v_tide', 'splash'], k: .7, dmg: 1.2 },
  zhaoyun:    { name: '冰龍趙雲',   h: 205, ult: 'seven',  fx: ['v_lance', 'snow'], k: 1, dmg: 1.2 },
  dragon:     { name: '萬龍之王',   h: 215, ult: 'five',   fx: ['v_pillar', 'v_rainbow', 'pillar', 'ice', 'thunder', 'thorns', 'gslam'], k: 1.2, dmg: 1.2 },
};
// 魔王臉在圖裡的位置（佔圖高幾成）：[中心 x, 中心 y, 半徑]，魔王跑出畫面時的頭像用
const FACE = { yuji: [0.417, 0.33, 0.25], yanliang: [0.333, 0.33, 0.25], wenchou: [0.374, 0.33, 0.25], zhangjiao: [0.395, 0.33, 0.25], machao: [0.314, 0.33, 0.25], zhangliao: [0.382, 0.33, 0.25], weiyan: [0.377, 0.33, 0.25], huaxiong: [0.356, 0.33, 0.25], wangyun: [0.313, 0.33, 0.25], dongzhuo: [0.384, 0.33, 0.25], diaochan: [0.34, 0.33, 0.25], lvbu: [0.41, 0.41, 0.25], xiahoudun: [0.398, 0.33, 0.25], xuchu: [0.434, 0.33, 0.25], dianwei: [0.426, 0.33, 0.25], caocao: [0.402, 0.33, 0.25], ganning: [0.412, 0.33, 0.25], taishici: [0.443, 0.33, 0.25], luxun: [0.281, 0.33, 0.25], zhouyu: [0.352, 0.33, 0.25], caopi: [0.447, 0.33, 0.25], guojia: [0.377, 0.33, 0.25], xunyu: [0.395, 0.33, 0.25], simayi: [0.35, 0.33, 0.25], lusu: [0.289, 0.33, 0.25], sunce: [0.431, 0.33, 0.25], daqiao: [0.367, 0.33, 0.25], sunquan: [0.381, 0.33, 0.25], guanping: [0.404, 0.33, 0.25], huangzhong: [0.365, 0.33, 0.25], jiangwei: [0.378, 0.33, 0.25], zhaoyun: [0.482, 0.33, 0.25], pangtong: [0.309, 0.33, 0.25], golemb: [0.53, 0.17, 0.2], xiaoqiao: [0.318, 0.33, 0.25], zhugeliang: [0.36, 0.43, 0.24], golemr: [0.48, 0.15, 0.2], ape: [0.34, 0.37, 0.23], serpent: [0.2, 0.33, 0.23], dragon: [0.37, 0.42, 0.22], lvbu_awake: [0.373, 0.33, 0.25], caocao_awake: [0.386, 0.33, 0.25], zhouyu_awake: [0.383, 0.33, 0.25], zhugeliang_awake: [0.398, 0.33, 0.25], simayi_awake: [0.36, 0.4, 0.18], sunquan_awake: [0.463, 0.33, 0.25], zhaoyun_awake: [0.399, 0.33, 0.25], dragon_awake: [0.85, 0.13, 0.17] };
// 魔王羈絆：[名稱, 成員, 效果]。同時在場就連線；EF＝[標記, 線的顏色, 說明]
const BONDS = [['黃天當立', 'zhangjiao yuji', 'haste'], ['河北雙雄', 'yanliang wenchou', 'rage'], ['董卓軍團', 'dongzhuo huaxiong lvbu', 'guard'], ['英雄美人', 'lvbu diaochan', 'heal'], ['連環計', 'wangyun diaochan', 'haste'], ['虎衛雙壁', 'xuchu dianwei', 'guard'],
  ['魏武親征', 'caocao xiahoudun zhangliao xuchu dianwei', 'guard'], ['父子同心', 'caocao caopi', 'rage'], ['曹魏智囊', 'guojia xunyu simayi', 'haste'], ['五虎上將', 'machao huangzhong zhaoyun', 'rage'], ['臥龍鳳雛', 'zhugeliang pangtong', 'haste'], ['丞相傳人', 'zhugeliang jiangwei', 'haste'],
  ['蜀漢後起', 'guanping weiyan jiangwei', 'rage'], ['江東雙璧', 'sunce zhouyu', 'rage'], ['孫氏兄弟', 'sunce sunquan', 'guard'], ['四大都督', 'zhouyu lusu luxun', 'haste'], ['江東虎臣', 'ganning taishici', 'rage'], ['國色天香', 'daqiao xiaoqiao', 'heal'], ['伉儷情深', 'sunce daqiao', 'heal'],
  ['知音之約', 'zhouyu xiaoqiao', 'heal'], ['冰火雙魔', 'golemb golemr', 'guard'], ['山海異獸', 'ape serpent', 'rage']].map(([n, m, e]) => ({ n, m: m.split(' '), e }));
const bondOf = (a, b) => a !== b && BONDS.find(x => x.m.includes(a) && x.m.includes(b));
const EF = { rage: ['怒', '#ff4a2e', '兩位傷害 +25%'], haste: ['謀', '#b46bff', '兩位出招間隔縮短 25%'], guard: ['護', '#ffc93c', '兩位受傷 −30%'], heal: ['癒', '#ff8ac0', '兩位每秒回復 1% 血量'] };
// 強化：seal 是圖示印章上的字；ally 是援軍（補、斬、震三個位置，誰上場由 CHAPTERS 決定）；at 是通關第幾關才解鎖
const UPS = {
  spin:  { name: '旋風斬', seal: '旋', kind: '招式', max: 5, txt: l => l ? '範圍和傷害提高' : '定時在身邊橫掃一圈' },
  bolt:  { name: '天雷',   seal: '雷', kind: '招式', max: 5, txt: l => l ? '多劈一道落雷' : '落雷劈向附近的敵人' },
  fire:  { name: '火圈',   seal: '火', kind: '招式', max: 5, txt: l => l ? '火圈更大、更燙' : '腳下燃起火圈，靠近就燒傷' },
  ice:   { name: '冰刺',   seal: '冰', kind: '招式', max: 5, txt: l => l ? '範圍和傷害提高' : '冰刺炸開，敵人變慢' },
  arrow: { name: '箭雨',   seal: '箭', kind: '招式', max: 5, txt: l => l ? '多射一支箭' : '朝最近的敵人射出扇形飛箭，每支可以穿過一個敵人' },
  hole:   { name: '黑洞',   seal: '洞', kind: '招式', max: 5, txt: l => l ? '吸力範圍和傷害提高' : '把一群敵人吸成一團' },
  meteor: { name: '隕石',   seal: '隕', kind: '招式', max: 5, txt: l => l ? '範圍和傷害提高' : '隕石砸向敵人最多的地方' },
  poison: { name: '毒霧',   seal: '毒', kind: '招式', max: 5, txt: l => l ? '毒更痛、留更久' : '走過的地方留下毒，追來的敵人會中毒' },
  wheel:  { name: '飛輪',   seal: '輪', kind: '招式', max: 5, txt: l => l ? '多一個飛輪，也更痛' : '飛輪繞著你轉，碰到就受傷' },
  trap:   { name: '地刺陣', seal: '刺', kind: '招式', max: 5, txt: l => l ? '多放一個地刺，也更痛' : '在身邊埋地刺，敵人踩到會定住' },
  knife: { name: '飛刀', seal: '刀', kind: '招式', max: 5, at: 2, txt: l => l ? '飛刀更痛、更容易爆擊，練高還會多射一支' : '朝最近的敵人連射飛刀，特別容易爆擊' },
  rock: { name: '滾石', seal: '石', kind: '招式', max: 5, at: 4, txt: l => l ? '石頭更大、更痛' : '大石頭往前滾，一路撞開敵人' },
  surge:  { name: '水龍波', seal: '浪', kind: '招式', max: 5, at: 10, txt: l => l ? '浪更大、更痛' : '往前推出大浪，把敵人沖開' },
  ox: { name: '木牛流馬', seal: '牛', kind: '招式', max: 5, at: 12, txt: l => l ? '爆炸範圍和傷害提高' : '木牛衝進敵群爆炸' },
  well: { name: '靈泉', seal: '泉', kind: '招式', max: 5, at: 18, txt: l => l ? '泉水更大、更痛，補血更多' : '腳下冒出泉水，站在裡面會補血，敵人踩到會受傷' },
  sickle: { name: '迴旋鐮', seal: '鐮', kind: '招式', max: 5, at: 20, txt: l => l ? '鐮刀更大、更痛' : '鐮刀飛出去再飛回來，一趟打兩次' },
  link: { name: '連鎖閃電', seal: '鏈', kind: '招式', max: 5, at: 22, txt: l => l ? '多彈一個敵人，也更痛' : '閃電打中一個敵人，再彈到旁邊的敵人' },
  seal: { name: '爆裂符', seal: '符', kind: '招式', max: 5, at: 28, txt: l => l ? '爆炸更大、更痛，練高還會多貼一張' : '把黃符貼在敵人身上，咒印亮起來就爆炸' },
  thorn:  { name: '荊棘甲', seal: '棘', kind: '招式', max: 5, at: 30, txt: l => l ? '反刺更痛，再少受 3% 傷' : '被打到時反刺周圍敵人，也少受 3% 傷' },
  orb:    { name: '雷光球', seal: '球', kind: '招式', max: 5, at: 40, txt: l => l ? '雷球更大、更痛' : '慢慢往前飄的雷球，沿路一直電敵人' },
  twin: { name: '影分身', seal: '影', kind: '招式', max: 5, at: 43, txt: l => l ? '分身的普攻更痛' : '分身跟在身邊，和你一起普攻' },
  beam:   { name: '破軍光束', seal: '光', kind: '招式', max: 5, at: 55, txt: l => l ? '光束更粗、更痛' : '直線貫穿，優先打魔王，對魔王更痛' },
  lamp: { name: '孔明燈', seal: '燈', kind: '招式', max: 5, at: 58, txt: l => l ? '火柱範圍和傷害提高' : '燈飄上天，附近的敵人腳下冒出火柱' },
  star:   { name: '流星雨', seal: '星', kind: '招式', max: 5, at: 70, txt: l => l ? '流星更大、更痛，練高還會變多' : '小流星連續落在敵人頭上' },
  pow:   { name: '猛力',   seal: '攻', kind: '體質', max: 5, txt: () => '所有傷害 +14%' },
  haste: { name: '疾攻',   seal: '疾', kind: '體質', max: 5, txt: () => '普攻和招式加快 8%' },
  body:  { name: '強身',   seal: '血', kind: '體質', max: 5, txt: () => '最大血量 +22%，並補滿增加的量' },
  boots: { name: '神行',   seal: '行', kind: '體質', max: 3, txt: () => '跑速 +9%，撿取範圍 +30%' },
  keen:  { name: '會心',   seal: '會', kind: '體質', max: 5, at: 2, txt: () => '爆擊機率 +8%' },
  spring: { name: '回春',   seal: '春', kind: '體質', max: 5, at: 18, txt: () => '每秒回復 0.15% 血量' },
  aid:   { ally: true, kind: '援軍', max: 4, txt: l => l ? '血量、補血和攻擊更強' : '跟在身邊，定時幫你補血並攻擊一片敵人' },
  cut:   { ally: true, kind: '援軍', max: 4, txt: l => l ? '血量、重擊傷害和範圍提高' : '衝出去重擊魔王或最近的敵人' },
  roar:  { ally: true, kind: '援軍', max: 4, txt: l => l ? '血量、震退傷害和範圍提高' : '衝進敵人最多的地方，震退震暈一圈' },
};
// 招式合體：招式練到滿級，又學過 need 那個體質，升級或開寶箱就會出現
const EVO = {
  spin:   { need: 'pow',   name: '旋風無雙', seal: '嵐', txt: '橫掃範圍加大，還會甩出三道龍捲風' },
  bolt:   { need: 'haste', name: '雷神降世', seal: '霆', txt: '落雷不停劈滿整個畫面' },
  fire:   { need: 'body',  name: '朱雀火海', seal: '雀', txt: '火圈變成火海，還會飛出火鳥追敵人' },
  ice:    { need: 'boots', name: '冰封千里', seal: '凍', txt: '整個畫面的敵人一起凍住' },
  arrow:  { need: 'haste', name: '萬箭齊發', seal: '萬', txt: '向四面八方射出一整圈雷電箭' },
  hole:   { need: 'body',  name: '吞天黑洞', seal: '吞', txt: '黑洞更大，消失時還會大爆炸' },
  meteor: { need: 'pow',   name: '天崩地裂', seal: '崩', txt: '一次砸下三顆大隕石' },
  poison: { need: 'boots', name: '五毒瘴氣', seal: '瘴', txt: '毒池變大，毒倒的敵人會炸開傷到旁邊' },
  wheel:  { need: 'haste', name: '乾坤飛輪', seal: '乾', txt: '內外兩圈飛輪，反方向一起轉' },
  trap:   { need: 'pow',   name: '天羅地網', seal: '羅', txt: '布滿機關，踩到就被金鎖鏈鎖住，傷到一大片' },
  knife: { need: 'keen', name: '百步穿楊', seal: '穿', txt: '身邊掃出一圈大刀光，飛刀更多支，爆擊還會分裂成兩支' },
  rock: { need: 'body', name: '巨石陣', seal: '巨', txt: '三顆大石頭一起往前滾' },
  surge:  { need: 'boots', name: '蛟龍出海', seal: '蛟', txt: '四個方向一起沖出大浪' },
  ox: { need: 'boots', name: '流馬奔騰', seal: '奔', txt: '四台木牛往四個方向衝出去，爆炸更大' },
  well: { need: 'spring', name: '蓬萊仙泉', seal: '仙', txt: '泉水跟著你走，一直補血' },
  sickle: { need: 'haste', name: '死神雙鐮', seal: '死', txt: '兩把大鐮刀交叉飛出去再飛回來' },
  link: { need: 'keen', name: '九霄雷龍', seal: '龍', txt: '叫出一條雷龍，在敵群裡穿來穿去' },
  seal: { need: 'keen', name: '天師符陣', seal: '天', txt: '爆炸後，黃符會再貼到旁邊的敵人身上' },
  thorn:  { need: 'body',  name: '萬刺護體', seal: '萬', txt: '不用被打，定時從地上開出一圈帶刺的玫瑰' },
  orb:    { need: 'keen',  name: '雷獄', seal: '獄', txt: '大雷球飄出去停住，電住一大片敵人' },
  twin: { need: 'haste', name: '千軍萬馬', seal: '軍', txt: '變成三個分身一起普攻，現身時會放出電光' },
  beam:   { need: 'pow',   name: '天罰', seal: '罰', txt: '光束繞著身邊掃一整圈' },
  lamp: { need: 'spring', name: '萬燈齊明', seal: '明', txt: '天燈飄滿整個畫面，到處下火雨' },
  star:   { need: 'spring', name: '星河墜落', seal: '河', txt: '流星下滿整個畫面' },
};
// 援軍：dmg 傷害倍率；hp 三種援軍自己的血量，跟主角無關，再乘上那一關敵人的傷害倍率（越後面的關卡，來幫忙的武將也越耐打）；up 每升一級多幾成；back 倒下幾秒後回來；mend 補血型每次幫援軍補幾成
const ALLY = { dmg: .75, hp: { aid: 60, cut: 85, roar: 100 }, up: .2, back: 10, mend: .1 };
const MOVE_MAX = 5;   // 每場最多帶幾種招式，體質和援軍不算
const POOL = 12, NEWEST = 2, REROLL = 2;   // 每場從已解鎖的招式抽 12 種，最新解鎖的 2 種一定在；選卡「換一批」每場 2 次
const TRIO = ['aid', 'cut', 'roar'];
// 章節（一章 10 關）。mob＝新小兵，一關換一組輪流；crew＝[羈絆名, 補, 斬, 震, 三位到齊的絕招 wind 龍捲（特效跟著龍捲走）／fall 落下／ring 連爆, 絕招特效, 絕招說明]
const CHAPTERS = [
  { name: '亂世開端', crew: ['桃園三結義', 'liubei', 'guanyu', 'zhangfei', 'wind', 'tornado', '六道旋風往外衝'] },
  { name: '群雄並起', crew: ['亂世群英', 'xunyu', 'sunce', 'caocao', 'fall', 'hpillar', '聖劍光落在六個敵人頭上'], mob: ['bee shell', 'spider bee', 'jiang bee', 'shell bomb', 'bee shaman', 'spider jiang', 'bomb bee', 'jiang shell', 'shaman spider', 'bomb jiang bee'] },
  { name: '曹魏雄兵', crew: ['赤壁英雄', 'lusu', 'ganning', 'zhouyu', 'ring', 'pillar', '身邊連爆三圈火海'], mob: ['wolf', 'wolf bee', 'wolf shell', 'bee spider', 'wolf bomb', 'shell bee', 'wolf jiang', 'spider wolf', 'bomb bee', 'wolf jiang bee'] },
  { name: '江東風雲', crew: ['曹營支柱', 'xunyu', 'dianwei', 'xuchu', 'ring', 'gslam', '身邊連爆三圈大地震'], mob: ['toad bee', 'toad wolf spider', 'toad shell', 'wolf bomb toad', 'toad shaman', 'jiang bee toad', 'spider toad', 'wolf shaman shell', 'toad bomb', 'toad wolf jiang'] },
  { name: '蜀漢北伐', crew: ['魏武良將', 'guojia', 'zhangliao', 'xiahoudun', 'fall', 'ice', '冰槍落在六個敵人頭上'], mob: ['boar bee', 'boar toad shaman', 'boar jiang', 'spider boar', 'boar shell bee', 'toad bomb boar', 'jiang shaman boar', 'boar spider', 'wolf bomb boar', 'boar toad jiang'] },
  { name: '中原逐鹿', crew: ['江東英傑', 'xiaoqiao', 'taishici', 'sunquan', 'wind', 'geyser', '六道水龍捲往外衝'], mob: ['bat jiang', 'bat toad shell', 'bat bomb', 'bat wolf shaman', 'spider bat', 'bat boar bee', 'bat jiang shaman', 'bat toad bomb', 'bat shell spider', 'bat wolf jiang'] },
  { name: '江東決戰', crew: ['五虎上將', 'huangzhong', 'zhaoyun', 'machao', 'fall', 'smite', '金色箭雨落在六個敵人頭上'], mob: ['skel bee', 'skel toad shaman', 'skel bomb', 'skel bat spider', 'skel shell', 'skel toad jiang', 'skel shaman bee', 'skel bat bomb', 'skel spider shell', 'skel toad shaman'] },
  { name: '猛將試煉', crew: ['亂世霸王', 'diaochan', 'lvbu', 'dongzhuo', 'ring', 'dark', '身邊連爆三圈暗黑爆發'], mob: ['slime jiang', 'slime toad bomb', 'slime shaman', 'slime bat shell', 'slime spider', 'slime wolf bomb', 'slime bee jiang', 'slime boar shaman', 'slime shell bomb', 'slime skel spider'] },
  { name: '群魔亂舞', crew: ['少年英豪', 'daqiao', 'jiangwei', 'luxun', 'wind', 'pillar', '六道火龍捲往外衝'], mob: ['wolf toad jiang', 'toad boar bomb', 'boar bat shell', 'bat slime shaman', 'skel wolf spider', 'slime toad bee', 'wolf bat bomb', 'toad skel jiang', 'boar slime spider', 'bat toad jiang shaman'] },
  { name: '天下歸一', crew: ['桃園重聚', 'liubei', 'guanyu', 'zhangfei', 'wind', 'hpillar', '六道金色龍捲往外衝'], mob: ['wolf bat bomb', 'toad skel shaman', 'boar slime bee', 'bat toad spider', 'skel boar jiang', 'slime bat bomb', 'wolf slime shell', 'toad wolf shaman', 'boar toad jiang', 'bat skel bomb shaman'] },
];
const chOf = i => i / 10 | 0;
const HELPERS = { liubei: { name: '劉備', el: 'holy' }, guanyu: { name: '關羽', el: 'blade' }, zhangfei: { name: '張飛', el: 'earth' } }, who = id => HELPERS[id] || BOSSES[id];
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
// add＝1～15 級每級加多少，more＝16 級起每級加多少；top＝最高幾級（存檔碼一個字元只放得下 35）；base＝第一級價錢，之後越來越貴，16 級起再加價，half＝加價後打對折
const PERMS = {
  atk:   { name: '武力', seal: '武', base: 60, add: .05,  more: .04, top: 35, txt: v => `傷害 +${v}%` },
  hp:    { name: '體魄', seal: '體', base: 60, add: .06,  more: .04, top: 35, txt: v => `血量 +${v}%` },
  armor: { name: '鐵甲', seal: '甲', base: 70, add: .02,  more: .005, top: 35, half: .5, txt: v => `受傷 -${v}%` },
  haste: { name: '迅捷', seal: '迅', base: 80, add: .02,  more: .005, top: 35, half: .5, txt: v => `出手快 ${v}%` },
  spd:   { name: '輕功', seal: '輕', base: 60, add: .015, more: 0, top: 15, txt: v => `跑速 +${v}%` },
  ult:   { name: '鬥志', seal: '鬥', base: 60, add: .06,  more: .03, top: 35, txt: v => `大招集氣 +${v}%` },
  mag:   { name: '聚寶', seal: '聚', base: 40, add: .1,   more: 0, top: 15, txt: v => `撿取範圍 +${v}%` },
  coin:  { name: '財運', seal: '財', base: 70, add: .08,  more: .04, top: 35, txt: v => `銅錢 +${v}%` },
};
const permVal = (k, l) => Math.min(l, 15) * PERMS[k].add + Math.max(0, l - 15) * PERMS[k].more;
const permCost = (k, l) => Math.round(PERMS[k].base * (l + 1) ** 1.35 * (l < 15 ? 1 : ((l + 1) / 15) ** 2.6 * (PERMS[k].half || 1)) / 5) * 5;   // 從 l 級升到 l+1 級
// [通關第幾關, 單項最多幾級]
const GATES = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 10], [6, 11], [8, 12], [10, 14], [15, 16], [20, 18], [25, 20], [30, 22], [35, 23], [40, 25], [45, 26], [50, 27], [55, 28], [60, 29], [65, 30], [70, 31], [75, 32], [80, 33], [85, 34], [90, 35]];
// 關卡類型：slots 蓋掉 SLOTS、rings 蓋掉 RINGS、xp 經驗倍率、wait 羈絆助陣倒數、tip 開場提示
const TYPES = {
  normal: { name: '', wait: 30 },
  ring:   { name: '包圍', wait: 30, tip: '包圍戰：敵軍會包圍八次', rings: [[45, 16, 'grunt'], [80, 20, 'grunt'], [115, 24, 'grunt'], [150, 28, 'spear'], [190, 28, 'spear'], [225, 32, 'spear'], [260, 32, 'spear'], [290, 36, 'spear']] },
  rush:   { name: '急行軍', wait: 25, xp: 1.45, tip: '急行軍：魔王提早來，經驗比較多', slots: [{ at: 62 }, { at: 118 }, { at: 160 }, { at: 200, hp: 28000 * .62 }], rings: [[45, 18, 'grunt'], [95, 26, 'grunt'], [145, 26, 'spear'], [185, 30, 'spear']] },
  army:   { name: '特攻', wait: 30 },
  duo:    { name: '雙魔王', wait: 30, tip: '雙魔王：最後兩位都要打倒', slots: [{}, {}, { at: 298, hp: 4200 * 1.4, duo: true }, { hp: 28000 * .72 }] },
  awake:  { name: '覺醒', wait: 30, tip: '覺醒戰：最後魔王會變身' },
};
const ARMY = { rider: ['騎兵', 2.6], archer: ['弓兵', 2.6], shield: ['盾兵', 1.9], spear: ['長槍兵', 2.4] };
// 打倒最後的魔王開下一關。hp／dmg 是敵人倍率，coin 是銅錢倍率，mix 是兵種權重倍率，art 是地圖和軍服配色。
// 選填：fin 最後魔王的招式和血量係數（只影響這一關）、type 類型、ally 前三位魔王各叫誰來助陣（有寫才有羈絆）、mob 新小兵
const STAGES = [
  { name: '黃巾之亂', hp: 1,    dmg: 1,    coin: 1,   boss: ['yuji', 'yanliang', 'wenchou', 'zhangjiao'], mix: {},
    art: { base: '#86a05c', dark: '#7a9552', lite: '#94ac68', path: '#b39d6b', tuft: ['#6b8547', '#a3b976'], dot: ['#f6efd9', '#eebf4f', '#e2836f'], bush: ['#567239', '#668547', '#7d9c58'], flag: '#e0a526', word: '黃', hat: '#f2c230', cloth: '#c98a2b' } },
  { name: '汜水關',   hp: 1.35, dmg: 1.22, coin: 1.4, boss: ['machao', 'zhangliao', 'weiyan', 'huaxiong'], mix: { rider: 2.4 },
    art: { base: '#bd9f6e', dark: '#ad8f5f', lite: '#ccb181', path: '#9b8a58', tuft: ['#94804e', '#d8c594'], dot: ['#8f7a55', '#dccaa0', '#a3875a'], bush: ['#7d7a3e', '#96914f', '#b1a964'], flag: '#5d3b78', word: '董', hat: '#8a6bb0', cloth: '#6b4a8a' } },
  { name: '虎牢關', mob: ['bee'],   hp: 1.7,  dmg: 1.44, coin: 1.9, boss: ['wangyun', 'dongzhuo', 'diaochan', 'lvbu'], mix: { spear: 1.5, rider: 1.6 },
    art: { base: '#a8786a', dark: '#99695c', lite: '#b88a7b', path: '#c4a084', tuft: ['#80564a', '#cda393'], dot: ['#e9c9a5', '#8a5a4d', '#d98a5f'], bush: ['#6e4a33', '#875d3f', '#a47a50'], flag: '#a3231f', word: '呂', hat: '#d9402f', cloth: '#7a2b2b' } },
  { name: '官渡之戰', mob: ['shell'], hp: 2,    dmg: 1.64, coin: 2.5, boss: ['xiahoudun', 'xuchu', 'dianwei', 'caocao'], mix: { shield: 2.4 },
    art: { base: '#b9ab52', dark: '#aa9b46', lite: '#cabd66', path: '#a98d55', tuft: ['#8f8238', '#e0d582'], dot: ['#fff3c0', '#d98f36', '#c96f3a'], bush: ['#a2622a', '#c17c33', '#dc9c48'], flag: '#2f4f8f', word: '曹', hat: '#4a7fc0', cloth: '#34558c' } },
  { name: '赤壁之戰', mob: ['spider'], hp: 2.04, dmg: 1.66, coin: 3.2, boss: ['ganning', 'taishici', 'luxun', 'zhouyu'], fin: { k: .52 }, mix: { archer: 1.8 },
    art: { base: '#5c8a86', dark: '#517d7a', lite: '#6b9a95', path: '#8a9a78', tuft: ['#406a68', '#8db8b0'], dot: ['#cfe8e0', '#f0a050', '#7fb0a8'], bush: ['#2f5a4c', '#3f6f5c', '#5a8c74'], flag: '#b8332a', word: '吳', hat: '#e05a3a', cloth: '#b04a30' } },
  { name: '五丈原', mob: ['bee'],   hp: 2.14, dmg: 1.7,  coin: 4,   boss: ['caopi', 'guojia', 'xunyu', 'simayi'], fin: { k: .64 }, mix: { rider: 1.6, shield: 1.6, archer: 1.5 },
    art: { base: '#8a86a3', dark: '#7c7896', lite: '#9b97b3', path: '#a79c9c', tuft: ['#66627f', '#bab6cf'], dot: ['#e6e2f2', '#c9a0c0', '#a8b8d8'], bush: ['#4d4a68', '#625f80', '#7f7b9c'], flag: '#26263f', word: '魏', hat: '#5a68a8', cloth: '#3c3f63' } },
  { name: '江東爭霸', mob: ['bomb'], hp: 2.35, dmg: 1.72, coin: 5,   boss: ['lusu', 'sunce', 'daqiao', 'sunquan'], mix: { archer: 2, spear: 1.5 },
    art: { base: '#c79a92', dark: '#b88a83', lite: '#d6aba2', path: '#d9c3a0', tuft: ['#9c6e6a', '#ebccc2'], dot: ['#fff0f0', '#f3a6b8', '#e0788e'], bush: ['#c56b85', '#dc8aa0', '#f2b3c2'], flag: '#8f1f2a', word: '孫', hat: '#c9303e', cloth: '#8a2a38' } },
  { name: '定軍山', mob: ['jiang'],   hp: 2.45, dmg: 1.8, coin: 6,   boss: ['guanping', 'huangzhong', 'jiangwei', 'zhaoyun'], mix: { spear: 2, shield: 1.6 },
    art: { base: '#c3ccd6', dark: '#b2bdc9', lite: '#d4dce4', path: '#a9a79c', tuft: ['#8b9aa8', '#eef3f7'], dot: ['#ffffff', '#9fb4c8', '#dfe8ef'], bush: ['#5d7f73', '#7d9e92', '#dfe9ec'], flag: '#2f7a5a', word: '蜀', hat: '#3f9a70', cloth: '#2c6b50' } },
  { name: '八陣圖', mob: ['shell', 'bee'],   hp: 2.55, dmg: 1.74, coin: 7.5, boss: ['pangtong', 'golemb', 'xiaoqiao', 'zhugeliang'], mix: { archer: 2, shield: 2 },
    art: { base: '#567089', dark: '#4b647c', lite: '#637e98', path: '#7a86a0', tuft: ['#3b5168', '#86a4bd'], dot: ['#bfe6ff', '#8fd0e8', '#e8f6ff'], bush: ['#2f5566', '#3f6f80', '#69a0ae'], flag: '#1f5d7a', word: '陣', hat: '#7ad0e8', cloth: '#2f6f8c' } },
  { name: '魔龍降世', mob: ['bomb', 'jiang'], hp: 2.8,  dmg: 2.1, coin: 10,  boss: ['golemr', 'ape', 'serpent', 'dragon'], mix: { rider: 2, shield: 2, archer: 1.5 },
    art: { base: '#54404a', dark: '#483640', lite: '#624c56', path: '#7a4436', tuft: ['#33252d', '#8a5a58'], dot: ['#ff9a4a', '#ff5a2e', '#ffcf6a'], bush: ['#2e2230', '#463248', '#6a3f52'], flag: '#1c1420', word: '魔', hat: '#e2482e', cloth: '#3d2a3f' } },
];
// 第 11 關起：[名稱, 類型, 血, 傷, 錢, 四位魔王, 前三位叫誰助陣, 地圖（用第幾關的地圖，0 是第 10 關＋d 白天／e 黃昏／n 夜晚）, 旗號, 最後魔王招式（空白＝用原本的）, 血量係數, 衝鋒多連幾次]
const FLAGS = { 黃: 0, 董: 1, 曹: 3, 吳: 4, 蜀: 7, 魏: 5, 孫: 6, 魔: 9,   // 旗號用第幾關的旗子和軍服；沒有的直接寫顏色
  武: { flag: '#7a4a1c', word: '武', hat: '#e08a2e', cloth: '#8a5220' }, 天: { flag: '#b8862a', word: '天', hat: '#fff0b8', cloth: '#a8782a' } };
const mixHex = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
function mapArt(code, flag) {
  const A = STAGES[(+code[0] || 10) - 1].art, F = STAGES[FLAGS[flag]]?.art || FLAGS[flag], [c, k] = { d: ['#000000', 0], e: ['#b8502e', .3], n: ['#16204a', .5] }[code[1]], t = v => Array.isArray(v) ? v.map(t) : mixHex(v, c, k);
  return { base: t(A.base), dark: t(A.dark), lite: t(A.lite), path: t(A.path), tuft: t(A.tuft), dot: t(A.dot), bush: t(A.bush), flag: F.flag, word: F.word, hat: F.hat, cloth: F.cloth };
}
for (const [name, type, hp, dmg, coin, boss, ally, map, flag, moves, k, combo] of [
  ['廣宗突圍', 'normal', 3.19, 2.4, 10.1, 'weiyan wangyun zhangjiao yuji', 'guanping', '1d', '黃', 'bolts call spiral bolts ring', .9],
  ['白馬之圍', 'ring', 3.22, 2.42, 10.1, 'dongzhuo lvbu huaxiong yanliang', '', '4d', '董', 'slam charge volley spin', .95],
  ['延津渡口', 'rush', 3.41, 2.57, 10.2, 'diaochan machao yuji wenchou', 'lvbu', '5d', '董', 'charge spin volley charge', .95],
  ['長安夜宴', 'army:rider', 3.28, 2.47, 10.2, 'yanliang zhangjiao huaxiong wangyun', 'wenchou', '3n', '董', 'call bolts ring call volley', .95],
  ['郿塢寶庫', 'duo', 3.31, 2.49, 10.3, 'lvbu weiyan machao dongzhuo', 'huaxiong', '3e', '董', 'slam call ring burn', .95],
  ['鳳儀亭', 'normal', 3.34, 2.52, 10.4, 'wenchou wangyun yuji diaochan', 'yanliang', '7e', '董', 'volley spiral ring trap', .8],
  ['潼關大戰', 'ring', 3.37, 2.54, 10.4, 'zhangjiao yanliang wenchou machao', 'yuji', '2d', '董', 'charge volley charge spin', .9, 1],
  ['汴水追擊', 'rush', 3.57, 2.69, 10.5, 'dongzhuo diaochan wangyun huaxiong', 'lvbu', '5e', '董'],
  ['黃天再起', 'army:archer', 3.45, 2.59, 10.5, 'weiyan dongzhuo yuji zhangjiao', 'jiangwei', '1n', '黃'],
  ['下邳之戰', 'awake', 4.02, 3.01, 10.6, 'wenchou yanliang huaxiong lvbu', '', '2n', '董'],
  ['濮陽烈火', 'normal', 3.54, 2.65, 10.7, 'xunyu guojia golemb xiahoudun', 'simayi', '4e', '曹', 'charge spin burn charge', .95],
  ['宛城夜襲', 'army:spear', 3.59, 2.69, 10.7, 'caopi simayi caocao dianwei', '- guojia', '6n', '曹', 'spin slam volley spin', 1],
  ['渭水鏖兵', 'ring', 3.63, 2.72, 10.8, 'zhangliao yanliang xiahoudun xuchu', 'caocao wenchou', '5d', '曹', 'slam slam spin ring', 1],
  ['遺計定遼東', 'rush', 3.84, 2.87, 10.8, 'xunyu dianwei golemb guojia', 'simayi xiahoudun', '8d', '曹', 'bolts ring trap bolts', .8],
  ['合肥之戰', 'duo', 3.69, 2.75, 10.9, 'caopi caocao xiahoudun zhangliao', '- xuchu', '2d', '曹', 'charge volley ring charge', .9],
  ['許都朝堂', 'army:spear', 3.71, 2.77, 11, 'simayi xuchu dianwei xunyu', 'guojia zhangliao', '4d', '曹', 'call bolts ring volley', .85],
  ['受禪台', 'normal', 3.74, 2.78, 11, 'guojia yanliang zhangliao caopi', 'xunyu wenchou', '3d', '曹', 'volley charge ring call', .9],
  ['北疆冰原', 'ring', 3.76, 2.8, 11.1, 'xuchu dianwei xunyu golemb', 'caocao xiahoudun', '8e', '曹', 'slam ring trap slam', .85],
  ['鄴城攻防', 'rush', 4, 2.97, 11.1, 'xiahoudun guojia caopi yanliang', 'dianwei xunyu', '1e', '曹', 'slam charge volley spin', .95],
  ['銅雀台', 'awake', 4.44, 3.29, 11.2, 'simayi xuchu zhangliao caocao', 'guojia dianwei', '4n', '曹'],
  ['神亭嶺', 'normal', 3.91, 2.9, 11.3, 'serpent zhouyu daqiao taishici', 'ape sunce', '1d', '吳', 'volley charge ring bolts', .72],
  ['百騎劫營', 'rush', 3.96, 2.93, 11.3, 'luxun xiaoqiao sunce ganning', 'zhouyu daqiao', '5n', '吳', 'charge volley burn charge', .75],
  ['單刀赴會', 'army:archer', 3.9, 2.4, 11.4, 'sunquan taishici xiaoqiao lusu', 'sunce ganning', '5d', '吳', 'call volley ring bolts', .75],
  ['皖城春色', 'ring', 4.04, 2.98, 11.4, 'ganning sunce serpent daqiao', 'taishici sunquan', '7d', '吳', 'spiral ring volley bolts', .62],
  ['江東花會', 'normal', 4.06, 3, 11.5, 'zhouyu lusu taishici xiaoqiao', 'luxun', '7e', '吳', 'spiral volley ring bolts', .64],
  ['平定江東', 'duo', 4.09, 3.02, 11.6, 'daqiao sunquan ganning sunce', 'xiaoqiao', '2d', '吳', 'charge slam spin volley', .62],
  ['火燒連營', 'rush', 4.12, 3.03, 11.6, 'serpent zhouyu lusu luxun', 'ape xiaoqiao', '3n', '吳', 'burn volley burn ring', .58],
  ['濡須口', 'normal', 4.15, 3.05, 11.7, 'xiaoqiao taishici lusu sunquan', 'daqiao ganning', '5e', '吳', 'burn call volley spiral', .5],
  ['江霧蛟影', 'ring', 4.2, 3.09, 11.7, 'daqiao ganning sunce serpent', 'xiaoqiao taishici', '9n', '吳', 'spiral bolts volley ring', .6],
  ['火燒赤壁', 'awake', 4.25, 2.96, 11.8, 'luxun xiaoqiao taishici zhouyu', 'lusu daqiao', '5n', '吳'],
  ['水淹樊城', 'ring', 4.3, 3.15, 11.9, 'machao weiyan zhaoyun guanping', 'huangzhong jiangwei', '5d', '蜀', 'spin charge slam volley', .95],
  ['落鳳坡', 'normal', 4.35, 2.95, 11.9, 'jiangwei zhugeliang huangzhong pangtong', 'weiyan', '1e', '蜀', 'burn bolts ring burn', .75],
  ['長沙之戰', 'army:shield', 4.41, 2.98, 12, 'ape golemr zhaoyun weiyan', 'serpent golemb', '2e', '蜀', 'spin charge slam ring', .95],
  ['天蕩山', 'rush', 4.43, 3.24, 12, 'pangtong guanping jiangwei huangzhong', 'zhugeliang weiyan', '8d', '蜀', 'volley bolts volley ring', .55],
  ['葭萌關', 'duo', 4.46, 3.26, 12.1, 'golemr zhugeliang ape machao', 'golemb pangtong', '2d', '蜀', 'charge volley charge spin', .9, 1],
  ['天水關', 'ring', 4.49, 3.28, 12.2, 'huangzhong guanping pangtong jiangwei', 'machao weiyan', '6d', '蜀', 'charge volley spin trap', .85, 1],
  ['長坂坡', 'normal', 3.7, 2.4, 12.2, 'zhugeliang ape pangtong zhaoyun', 'jiangwei serpent', '4d', '蜀', 'charge spin charge volley', .58, 1],
  ['祁山石陣', 'army:spear', 4.55, 3.32, 12.3, 'weiyan jiangwei guanping golemr', '- zhugeliang', '9d', '蜀', 'burn slam ring spin', .85],
  ['瀘水巨獸', 'rush', 4.61, 3.35, 12.3, 'huangzhong pangtong machao ape', 'zhaoyun zhugeliang', '1n', '蜀', 'slam spin charge slam', 1],
  ['七星燈', 'awake', 4.66, 3, 12.4, 'jiangwei golemr zhaoyun zhugeliang', '- golemb machao', '6n', '蜀'],
  ['徐州易主', 'normal', 4.72, 3.42, 12.5, 'diaochan dianwei golemb lvbu', 'wangyun xuchu', '4d', '魏'],
  ['董府重門', 'rush', 4.77, 3.46, 12.5, 'xunyu guojia caocao dongzhuo', 'simayi', '3e', '魏', 'slam call ring burn', 0.95],
  ['街亭之戰', 'ring', 4.83, 3.5, 12.6, 'simayi diaochan golemb zhangliao', 'xunyu wangyun', '2d', '魏', 'charge volley ring charge', 0.9],
  ['洛陽新帝', 'normal', 4.86, 3.52, 12.6, 'lvbu guojia dongzhuo caopi', 'diaochan xunyu', '3d', '魏', 'volley charge ring call', 0.9],
  ['兵臨許昌', 'army:archer', 4.89, 3.54, 12.7, 'dianwei zhugeliang zhangliao caocao', 'xuchu pangtong', '4e', '魏'],
  ['遼隧風雪', 'duo', 4.92, 3.56, 12.8, 'xunyu caopi simayi golemb', 'guojia caocao', '8e', '魏', 'slam ring trap slam', 0.85],
  ['鳳儀再舞', 'ring', 4.95, 3.58, 12.8, 'zhugeliang lvbu zhangliao diaochan', 'pangtong dongzhuo', '7n', '魏', 'volley spiral ring trap', 0.8],
  ['洛水之盟', 'rush', 4.98, 3.59, 12.9, 'caocao dongzhuo simayi xunyu', 'caopi huaxiong', '5d', '魏', 'call bolts ring volley', 0.85],
  ['鬼才遺策', 'army:archer', 5.01, 3.61, 12.9, 'diaochan lvbu golemb guojia', 'wangyun dongzhuo', '6e', '魏', 'bolts ring trap bolts', 0.8],
  ['高平陵之變', 'awake', 5.05, 3.63, 13, 'caopi dianwei zhangliao simayi', 'caocao xiahoudun', '6n', '魏'],
  ['石亭之戰', 'army:shield', 5.08, 3.65, 13.1, 'lusu sunquan serpent luxun', 'zhouyu sunce', '1d', '孫', 'burn volley burn ring', 0.58],
  ['濡須夜戰', 'normal', 3.95, 2.75, 13.1, 'daqiao taishici zhouyu ganning', 'xiaoqiao - lusu', '5n', '孫', 'charge volley burn charge', 0.6],
  ['廬江奪城', 'ring', 5.14, 3.69, 13.2, 'pangtong luxun serpent sunce', 'zhugeliang zhouyu', '2d', '孫', 'charge slam spin volley', 0.62],
  ['桃花渡', 'rush', 5.18, 3.72, 13.2, 'ganning luxun lusu xiaoqiao', 'taishici zhouyu', '7d', '孫', 'spiral volley ring bolts', 0.64],
  ['巴丘病榻', 'duo', 5.21, 3.74, 13.3, 'sunquan daqiao taishici zhouyu', 'sunce xiaoqiao', '6e', '孫', 'burn ring burn spiral', 0.6],
  ['連環船', 'normal', 5.24, 3.76, 13.4, 'sunce serpent xiaoqiao pangtong', 'sunquan ape', '5e', '孫', 'burn bolts ring burn', 0.75],
  ['北固山', 'army:rider', 5.27, 3.78, 13.4, 'luxun sunquan ganning taishici', 'lusu sunce', '1e', '孫', 'volley charge ring bolts', 0.72],
  ['明珠樓台', 'rush', 5.31, 3.8, 13.5, 'lusu zhouyu ganning daqiao', 'luxun sunce', '7n', '孫', 'spiral ring volley bolts', 0.62],
  ['江底龍宮', 'ring', 5.34, 3.75, 13.5, 'xiaoqiao sunce taishici serpent', 'daqiao sunquan', '9n', '孫', 'spiral bolts volley ring', 0.52],
  ['建業決戰', 'awake', 5, 3.1, 13.6, 'pangtong lusu sunce sunquan', 'zhugeliang zhouyu', '5n', '孫'],
  ['麥城突圍', 'ring', 5.41, 3.86, 13.7, 'xiahoudun xuchu ape guanping', 'zhangliao dianwei', '8n', '武', 'spin charge slam volley', 0.95],
  ['箕谷設伏', 'rush', 5.44, 3.88, 13.7, 'machao zhaoyun dianwei jiangwei', 'huangzhong', '1d', '武', 'charge volley spin trap', 0.85, 1],
  ['漢水空營', 'normal', 5.47, 3.9, 13.8, 'weiyan xuchu zhaoyun huangzhong', 'guanping zhangliao', '5d', '武', 'volley bolts volley ring', 0.55],
  ['西涼復仇', 'army:shield', 5.51, 3.92, 13.8, 'xiahoudun guanping lusu machao', 'zhangliao jiangwei', '2d', '武', 'charge volley charge spin', 0.9, 1],
  ['反骨之將', 'duo', 5.54, 3.94, 13.9, 'jiangwei huangzhong dianwei weiyan', 'guanping zhaoyun', '6d', '武', 'spin charge slam ring', 0.95],
  ['巨木叢林', 'normal', 5.58, 3.96, 14, 'xuchu zhaoyun machao ape', 'dianwei huangzhong', '1n', '武', 'slam spin charge slam', 1],
  ['益陽對峙', 'rush', 5.61, 3.99, 14, 'guanping huangzhong weiyan lusu', 'jiangwei machao', '4d', '武', 'call volley ring bolts', 0.75],
  ['虎癡裸衣', 'ring', 5.64, 3.8, 14.1, 'jiangwei ape xiahoudun xuchu', 'guanping serpent', '3d', '武', 'slam slam spin ring', 0.88],
  ['惡來斷後', 'army:spear', 5.68, 4.03, 14.1, 'machao guanping huangzhong dianwei', 'zhaoyun weiyan', '6n', '武', 'spin slam volley spin', 1],
  ['常勝將軍', 'awake', 5.71, 4.05, 14.2, 'ape jiangwei huangzhong zhaoyun', 'serpent guanping', '4n', '武'],
  ['鬼火黃巾', 'rush', 5.75, 4.07, 14.3, 'wangyun wenchou golemr zhangjiao', 'diaochan yanliang', '1n', '魔'],
  ['妖道歸來', 'ring', 5.78, 4.09, 14.3, 'dongzhuo lvbu diaochan yuji', 'huaxiong', '6n', '魔', 'bolts call spiral bolts ring', 0.9],
  ['冰窟石魔', 'army:shield', 5.82, 4.12, 14.4, 'simayi pangtong serpent golemb', 'guojia zhugeliang', '8n', '魔', 'slam ring trap slam', 0.85],
  ['熔岩洞窟', 'normal', 5.85, 4.14, 14.4, 'wangyun weiyan xiahoudun golemr', 'diaochan guanping', '0e', '魔', 'burn slam ring spin', 0.85],
  ['暴君復生', 'duo', 5.89, 4.16, 14.5, 'dianwei yuji wenchou dongzhuo', 'xuchu zhangjiao', '3n', '魔', 'slam call ring burn', 0.95],
  ['幻夢美人', 'rush', 5.93, 4.18, 14.6, 'zhangjiao ape golemb diaochan', 'yuji serpent', '7n', '魔', 'volley spiral ring trap', 0.8],
  ['獨目修羅', 'normal', 5.96, 4.2, 14.6, 'lvbu pangtong simayi xiahoudun', 'dongzhuo zhugeliang', '0d', '魔', 'charge spin burn charge', 0.95],
  ['雙刀血影', 'army:spear', 6, 4.23, 14.7, 'golemr wangyun yuji wenchou', 'golemb diaochan', '2n', '魔', 'charge spin volley charge', 0.95],
  ['巨猿山', 'ring', 6.03, 4.25, 14.7, 'serpent golemb diaochan ape', '- golemr', '1e', '魔', 'slam spin charge slam', 1],
  ['鬼神降臨', 'awake', 6.07, 4.27, 14.8, 'zhangjiao dongzhuo weiyan lvbu', 'yuji huaxiong', '0n', '魔', 'charge ring slam spin', 1.12],
  ['陷陣先鋒', 'army:archer', 6.11, 4.29, 14.9, 'caocao zhugeliang zhouyu huaxiong', 'caopi pangtong', '2d', '天'],
  ['血戰白馬', 'normal', 6.14, 3.9, 14.9, 'sunce zhaoyun golemr yanliang', 'sunquan machao', '4d', '天', 'slam charge volley spin', 0.85],
  ['司徒密詔', 'rush', 6.18, 4.34, 15, 'simayi huaxiong ape wangyun', 'xunyu lvbu', '3e', '天', 'call bolts ring call volley', 0.95],
  ['魏武揮鞭', 'ring', 6.22, 4.36, 15, 'serpent lvbu zhugeliang caocao', 'ape dongzhuo', '6d', '天'],
  ['冢虎出山', 'duo', 6.26, 4.38, 15.1, 'yanliang sunce golemr simayi', 'wenchou sunquan', '6n', '天'],
  ['周郎夜火', 'army:shield', 6.29, 4.41, 15.2, 'huaxiong zhaoyun yanliang zhouyu', 'lvbu machao', '5n', '天', 'burn ring burn spiral', 0.6],
  ['臥龍昇天', 'rush', 6.33, 4.43, 15.2, 'caocao wangyun ape zhugeliang', 'caopi diaochan', '9d', '天', 'trap bolts spiral trap burn', 0.62],
  ['蛟龍翻江', 'normal', 6.37, 4.45, 15.3, 'huaxiong zhouyu lvbu serpent', 'dongzhuo lusu', '5e', '天', 'spiral bolts volley ring', 0.6],
  ['龍脈守衛', 'ring', 6.38, 4.46, 15.3, 'yanliang sunce simayi golemr', 'wenchou daqiao', '0e', '天', 'burn slam ring spin', 0.85],
  ['萬龍之王', 'awake', 6.39, 4.47, 15.4, 'caocao wangyun zhugeliang dragon', 'xiahoudun diaochan', '0n', '天'],
]) {
  const [ty, unit] = type.split(':');
  STAGES.push({ name, type: ty, unit, hp, dmg, coin, boss: boss.split(' '), ally: ally.split(' ').map(x => x.length > 1 ? x : null), mix: unit ? { [unit]: ARMY[unit][1] } : {}, mob: (m => m ? m[STAGES.length % 10 % m.length].split(' ') : [])(CHAPTERS[chOf(STAGES.length)].mob), fin: { h: SLOTS[3].h, ...(ty === 'awake' && { k: AWAKE[boss.split(' ')[3]].k }), ...(ty === 'awake' && STAGES.length > 80 && { plus: 1 }), ...(moves && { moves: moves.split(' '), k, combo: combo || 0 }) }, art: mapArt(map, flag) });
}
// 難度（表格裡的數字再乘這些）：前 10 關傷害 +10%、血 +5%；第 11 關起傷害 +20%、血 +10%，再逐關加，第 50 關時另加傷害 35%、血 10%；第 71 關起表格原本就跳升，逐關加的部分減半
STAGES.forEach((s, i) => { if (i < 10) { s.dmg *= 1.1; s.hp *= 1.05; return; } const a = Math.min(1, (i - 9) / 40), b = i > 69 ? .5 : 1; s.dmg *= 1.2 * (1 + a * .35 * b); s.hp *= 1.1 * (1 + a * .1 * b); });
const typeOf = i => { const s = STAGES[i], T = TYPES[s.type || 'normal']; return s.unit ? { ...T, name: ARMY[s.unit][0] + '特攻', tip: `${ARMY[s.unit][0]}特攻：${ARMY[s.unit][0]}特別多` } : T; };
const slotsOf = i => SLOTS.map((q, n) => ({ ...q, ...typeOf(i).slots?.[n] }));
// ── 無限模式：魔王一位接一位，打倒後 rest 秒來下一位，沒打倒最多等 gap 秒；第 every 位是覺醒魔王 ──
// 大家的敵人強度都一樣，分數才能比；地圖和援軍用首頁選的那一關
const ENDLESS = {
  first: 40, gap: 60, rest: 25, every: 5, most: 3, coin: .22, slowUlt: 240,   // slowUlt：每過幾秒，大招集氣多慢一倍。不然無敵型的大招可以一直接著放，永遠不會死
  mobs: 'wolf bee toad bat skel slime jiang bomb'.split(' '),   // 每打倒一位魔王多一種新小兵
  hp: w => 1.14 ** w, dmg: w => 1 + w * .3 + w * w * .02,
  boss: (w, wake) => ({ hp: 650 * (w + 1) ** 2 * (wake ? 2.2 : 1), dmg: 16 + w, spd: 50 + Math.min(14, w), gap: Math.max(1.7, 3.3 - w * .15), r: wake ? 36 : 28, h: wake ? 150 : 120, xp: 30 + w * 14, coin: wake ? 80 : 35, big: true, wake }),
  tip: '無限模式：魔王一直來，撐越久分數越高',
  rings: Array.from({ length: 60 }, (_, i) => [55 + i * 50, Math.min(40, 18 + i * 2), i < 4 ? 'grunt' : i < 9 ? 'spear' : 'shield']),
};
// 地上的四種道具：打小兵隨機掉，要自己走過去撿。w 是出現的比重、c 是光圈顏色
const TOYS = {
  bang:  { name: '爆竹', w: 3, c: '#ff5a3c', txt: '炸飛畫面上的小兵，魔王受一點傷' },
  frost: { name: '冰糖', w: 2, c: '#7fd4ff', txt: '全場小兵凍住 3 秒，魔王變慢' },
  chili: { name: '辣椒', w: 3, c: '#ff8a1f', txt: '8 秒內傷害 +50%，跑得更快' },
  red:   { name: '紅包', w: 2, c: '#ffd23f', txt: '拿到一筆銅錢' },
};
// max 地上最多幾個、life 幾秒沒撿就消失、first 開場幾秒後才會掉、gap 掉一個之後隔幾秒、p 每隻小兵的機率；coin 紅包的基本銅錢（再乘關卡和財運）
const TOY = { max: 2, life: 20, first: 20, gap: 26, p: .004, ice: 3, chili: 8, coin: 20 };
// 精進：無限模式把招式和體質都練滿之後出現，可以一直疊。cap 是最多幾次，沒寫就沒有上限
const MORE = {
  might: { name: '武威', seal: '威', txt: '所有傷害再 +20%' },
  bone:  { name: '鐵骨', seal: '骨', txt: '最大血量 +15%，並補滿增加的量' },
  guard: { name: '護體', seal: '護', cap: 12, txt: '受到的傷害再少 4%' },
  swift: { name: '疾風', seal: '疾', cap: 10, txt: '普攻和招式再快 3%' },
  feast: { name: '犒賞大餐', seal: '宴', txt: '補回一半血量' },
};
const scoreOf = W => W.kills * 10 + Math.floor(W.t) * 10 + 500 * W.endless.w * (W.endless.w + 1);   // 第 n 位魔王 1000×n 分
const lastBoss = i => BOSSES[STAGES[i].boss[3]].name;
// 銅錢倍率：前 7 關照關卡表；第 8 關起照這條線（第幾關, 倍率），中間平均分。強化才不會第 15 關起一直全滿、錢沒地方花（2026-12-31 咖哩要求調低）
const COINS = [[7, 5], [10, 7], [25, 7.3], [50, 8.5], [75, 11], [100, 15]];
STAGES.forEach((s, i) => { const n = i + 1, k = COINS.findIndex(q => q[0] >= n); if (n < 8) return; const [a, x] = COINS[k - 1], [b, y] = COINS[k]; s.coin = Math.round((x + (y - x) * (n - a) / (b - a)) * 100) / 100; });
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
  bian:     { hit: 'cleave', ult: 'cleave', r: 120, t: .6 },
  wen:      { hit: 'snow',   ult: 'snow',   r: 120, t: .9 },
};

// ── 首頁「說明」：[標題, 內文]。招式頁由 UPS、EVO 自動產生，不用另外改 ──
// 說明「敵人」分頁：[ENEMIES 的 key, 名字, 特色, 怎麼對付]。第幾關開始出現由程式從 STAGES 算
const FOES = [
  ['grunt', '刀兵', '最常見的小兵，成群走過來', '不要被圍住就好'],
  ['spear', '長槍兵', '走得比刀兵快，也比較痛', '保持距離'],
  ['archer', '弓兵', '停在遠處放箭', '箭飛得慢，往旁邊走就能閃'],
  ['rider', '騎兵', '跑得很快', '提早往旁邊閃'],
  ['shield', '盾兵', '走得慢、血很厚，不容易被打退', '別硬擠過去，繞開慢慢打'],
  ['bee', '毒蜂', '一次三隻，左右飄著飛過來', '很脆，範圍招式一次清掉'],
  ['shell', '鐵甲龜', '受傷後縮進殼裡約 2 秒，傷害只剩四分之一', '等牠伸出來再打'],
  ['spider', '毒蜘蛛', '停在遠處吐絲，被黏到會走很慢', '閃開白色的網'],
  ['bomb', '炸彈兵', '靠近你就點火，約 1 秒後爆炸，也會炸到其他敵人', '看到紅圈就跑，先打倒就不會爆'],
  ['jiang', '殭屍', '停一下，再跳一大步', '趁停下來時拉開距離'],
  ['wolf', '野狼', '一次三隻，跑得很快', '用範圍招式清掉'],
  ['toad', '毒蛙', '停在遠處吐毒泡', '毒泡飛得慢，往旁邊走'],
  ['shaman', '巫師', '躲在後面，幫旁邊的敵人補血', '優先打倒'],
  ['boar', '山豬', '停下來瞄準，再直線衝撞', '頭上出現「！」就往旁邊閃'],
  ['bat', '蝙蝠', '一次四隻，飛得最快', '很脆，範圍招式一次清掉'],
  ['skel', '骷髏兵', '第一次倒下後，約 1 秒會再站起來', '要打倒兩次才算'],
  ['slime', '史萊姆', '打倒會分成兩隻小的', '留意分裂後別被夾住'],
];
const GUIDE = {
  legal: [
    ['版權所有 © 咖哩AI個人工作室', '「萌將生存」的遊戲內容、程式和角色圖，未經同意請勿複製、改作或拿去商業使用。歡迎分享遊戲網址給朋友玩。'],
    ['角色肖像', '部分主角取材自真實人物，請不要把角色圖拿去做其他用途。'],
    ['購買的自創角色', '購買自創角色後，該角色會放進遊戲，所有人都看得到。角色的圖片和構想由購買的人提供，請先確認自己有權使用；咖哩不負責該自創角色的版權問題。'],
    ['特效素材', '部分特效是別人開放使用的作品，著作權屬於原作者：pixelfx（© 2026 Patch、Hugo Duprez，MIT 授權）、PVFX Foundry（nerijs，CC0）、Hit animation（Sinestesia，CC0）、00GameDevs VFX Library（© 2026 00GameDevs，MIT 授權）。'],
    ['背景音樂', '首頁和一般關卡的曲子是遊戲原創旋律，樂器錄音取自 VSCO 2 Community Edition（CC0）。一般魔王和無限模式的曲子也是原創。最後一位魔王和魔王覺醒的曲子是 OpenGameArt 上別人開放使用的作品（都是 CC0）：Boss Battle Music（Juhani Junkala）、Determined Pursuit（emmama）。'],
  ],
  play: [
    ['目標', '一共 100 關，每 10 關一章。每關有四位魔王，一般在 1:35、3:00、4:05、5:00 登場。打倒最後一位就過關，並解鎖下一關。'],
    ['操作', '按住畫面拖曳就能走動，普攻和招式都會自動打。電腦可以用 WASD 或方向鍵移動、空白鍵放大招、P 鍵暫停。'],
    ['大招', '打倒敵人會集氣，右下角的圖亮起來就能按。每位主角的大招都不同，有些放的時候會無敵，頭上會倒數。'],
    ['升級', '左上角金色方塊是你的等級，旁邊藍色的是經驗條。撿地上的寶石會加經驗，滿了就升級，每次三選一。招式每場最多帶 5 種，體質和援軍不算在內。無限模式打倒 10 位魔王後可以帶 6 種，之後每 5 位再多一種。'],
    ['援軍', `升級時可以找援軍，最多三位。每位都有自己的血量，腳下和右上角暫停鍵下面都看得到，跟你的血量分開算。被敵人碰到、站在紅圈裡或被飛過來的東西打到都會扣血。\n血扣完會倒下，${ALLY.back} 秒後回到你身邊；升級那位援軍會補滿血，倒下的也會馬上回來。補血型會順便幫其他援軍補血。\n三位都站著才會放合體絕招。`],
    ['換一批', `每場會從解鎖的招式裡隨機抽 ${POOL} 種出來，最新解鎖的 ${NEWEST} 種一定在。升級時三張都不喜歡，可以按「換一批」，每場 2 次。\n忘記有哪些招式或怎麼合體，按選卡下面或暫停裡的「本場招式」就看得到。`],
    ['閃躲', '地上出現紅圈或紅色長條，就是要被打的地方，快點離開。敵人頭上跳出「！」代表要出招了。魔王會看情況出招：離遠了會衝過來或射彈，貼太近會旋轉斬，站著不動會被砸腳下。飛過來帶紅光的東西也會痛，但站著的援軍可以幫你擋下來。各種小兵怎麼對付，看「敵人」那頁。'],
    ['找魔王和道具', '魔王跑出畫面時，邊邊會出現他的頭像。箭頭指著他的方向，外圈是剩下的血量，旁邊寫名字和離你幾步。\n寶箱、雞腿、磁鐵和其他道具在畫面外時，邊邊也會出現圖示、箭頭和步數。一次最多三個，寶箱優先，再來是離你近的。'],
    ['撿東西', `雞腿補血，磁鐵把全場寶石吸過來。前三位魔王會掉寶箱，一次拿三樣，只會升級你已經有的招式。\n打小兵還會掉四種道具，${TOY.life} 秒沒撿就消失：\n${Object.values(TOYS).map(t => `${t.name}：${t.txt}`).join('\n')}\n無限模式撐越久，爆竹和冰糖的效果越弱。`],
    ['無限模式', `首頁右邊的大按鈕。沒有過關，魔王一位接一位來，打倒越快，下一位來得越快，每 ${ENDLESS.every} 位有一位覺醒魔王。\n分數：小兵一隻 10 分、每撐一秒 10 分，第 1 位魔王 1000 分、第 2 位 2000 分，越後面越多。\n地圖和援軍用你選的那一關，敵人強度每個人都一樣，拖著不打魔王也會變強。撐越久，大招集氣越慢。\n招式和體質都練滿之後，升級會出現「精進」，傷害、血量、防禦可以一直往上疊。\n第 11 位魔王開始可以帶 6 種招式，第 16 位開始 7 種，之後每 5 位多一種。\n銅錢也有，但比打關卡少，不影響關卡進度。`],
    ['排行榜', '首頁按「排行」，分成通關和無限兩張，各列前 100 名。通關比最高關卡，同一關比誰快；無限比最高分。名字下面的小圖是那一場帶的招式，金框是合體過的，點一下看名稱。\n取過名字的話，第一次過關或玩完無限模式就會自動加入，不用註冊；也可以自己按「加入排行榜」。破紀錄時才會連線上傳，名單在每小時的 00、10、20、30、40、50 分更新，上面有倒數，時間到會自動換新。\n沒取名字就不會加入。加入後隨時可以改名或退出，退出會把你的紀錄從名單刪掉。'],
    ['關卡類型', '第 11 關起有不同玩法。\n包圍：敵軍會包圍八次。\n急行軍：魔王提早來，經驗比較多。\n特攻：某一種兵特別多。\n雙魔王：最後兩位都要打倒才過關。\n覺醒：第 20 關起每 10 關一次，最後魔王血剩六成會變身，放出專屬大招。\n覺醒魔王放完大招會停 2 秒，看到「破綻！」就上前打。地上還有紅圈時先躲開。'],
    ['魔王羈絆', `第 11 關起，有些魔王頭上會有一圈倒數和一個頭像。倒數完之前打倒他，就不會有人來助陣，還會補 15% 血。沒打倒的話，好夥伴會來助陣，兩位之間連一條線，一起變強。打倒其中一位，線就斷了。\n${Object.values(EF).map(e => `${e[0]}：${e[2]}`).join('\n')}`],
    ['造型和商城', '首頁左邊的「造型」可以幫主角換裝，點一下已解鎖的造型就換上，隨時能換回原本。還沒解鎖的也可以點來看會動的樣子。\n造型包在「商城」的「活動造型包」。按購買會到綠界的付款頁，付完回到遊戲就會自動解鎖。\n活動拿到的兌換碼，到「活動兌換」輸入就會解鎖。\n造型只換外觀，不會變強，沒有造型也不會比較弱。\n兌換碼只能用一次。換手機有兩種帶法：\n雲端碼：造型跟著過去，同時最多 2 台能用，再多一台，最早那台就會停用。\n存檔碼：造型整份搬到新手機，原本那台會停用，那串存檔碼也不能再拿第二次。'],
    ['永久強化', '打完不管輸贏都有銅錢，到首頁左上角「強化」花掉，之後每一場、每位主角都會變強。等級上限會跟著通關進度慢慢提高，最高 35 級。想重新分配可以按「退回重配」，銅錢全數退還。'],
    ['聲音與特效', '首頁的喇叭圖示，或暫停時按「聲音與特效」，可以分開調音樂和音效的大小。\n覺得畫面太花，就把「招式透明度」調低，自己的招式會變淡，魔王的招式和紅圈不會變。'],
    ['打不過的時候', '先回前面的關卡多賺銅錢買強化，再試著湊出招式合體。同一關連輸 3 場，敵軍會開始疲憊，血量和傷害變少，最多少 15%；打贏或換關就恢復。'],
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
    ['匿名統計', '為了知道哪一關太難，遊戲會回報「第幾關、用哪位主角、有沒有過關、玩多久」和今天有沒有人玩。只有次數，沒有暱稱、位置或任何能認出你的資料，也不會拿去做廣告。'],
    ['雲端存檔', '首頁按「存檔」，再按「開啟雲端存檔」，會拿到一組雲端碼，不用註冊。開啟後每打完一場就自動存到雲端。\n換手機時，在新手機的「存檔」貼上雲端碼，就能接著玩，兩支手機會共用同一份進度。買過的造型也會一起過去。如果兩邊都有新進度，會問你要留哪一份。\n雲端碼就像鑰匙，請截圖或貼到記事本留好，不要給別人。忘記了沒辦法找回來。'],
    ['會自動存', '銅錢、永久強化、解鎖的關卡、通關紀錄和無限模式最高分都會自動存在這支手機的瀏覽器裡。打到一半關掉網頁，那一場不會保留。'],
    ['什麼時候會不見', '清除瀏覽器資料、用無痕模式，或換瀏覽器、換手機，進度都不會跟過去。iPhone 的 Safari 超過 7 天沒開這個遊戲，也可能自動清掉。有開雲端存檔的話，用雲端碼就能找回來。'],
    ['不用雲端，自己備份', '首頁按「存檔」，再按「複製存檔碼」，貼到 LINE 記事本之類的地方留著。進度有變就重新複製一份，舊的存檔碼只有當時的進度。'],
    ['用存檔碼換手機', '新手機打開遊戲，首頁按「存檔」，把存檔碼貼到下面那格再讀取。買過的造型會一起搬過去，原本那支手機的造型就停用，所以不要把存檔碼給別人。讀取後會蓋掉那支手機原本的進度。'],
  ],
};

// ── 首頁「贊助」：贊助網址，和購買自創角色的聯絡信箱（價錢寫在 index.html） ──
// 造型包：只換外觀。of 是每位主角的造型名稱；圖在 assets/skin/<包>_<主角>。open 開賣後改 true 並填 url（付款網址）
const SKINS = {
  ny: { name: '新春造型包', price: 69, open: true, when: '1／1 開賣', url: 'https://p.ecpay.com.tw/22F02D8', txt: '15 位主角一次換上新年裝。只換外觀，能力和原本一樣。', ult: { yuge: '燈籠重擊' },
    of: { dabao: '財神爺', joy: '舞獅', shark: '紅西裝大老闆', nekomeow: '牡丹貴妃', michelin: '年獸', mantou: '福氣小當家', pudding: '年菜大管家', yam: '黑金門神', hamster: '糖葫蘆小販', yuge: '新春小燈籠', xiaoni: '鞭炮大槌手', xuejie: '福氣手搖飲', heart: '糖畫小師傅', bian: '紅金爆竹魔', wen: '屠蘇酒劍仙' } },
};
const LINKS = { pay: 'https://p.ecpay.com.tw/1C7FB', mail: 'sky03104@gmail.com', site: 'https://mengjiang-survival.pages.dev/', say: '一隻柴犬打一百個！來玩《萌將生存》，免費、不用下載，點開就能玩' };

// ── 首頁「更新」：最新的放最上面 ──
const NEWS = [
  ['2.1.1', '1/3', ['場上有好幾位魔王時，每一位的血量都會顯示在上面', '招式會先打看得到的魔王；普攻遇到魔王和小兵疊在一起時，也先打魔王', '學姊的金鐘罩換了新樣子，大招集氣變慢，不能再一直開著']],
  ['2.1', '1/3', ['無限模式可以帶更多招式：第 11 位魔王開始帶 6 種，第 16 位開始 7 種，之後每 5 位多一種', '寶箱改成只升級已經有的招式，不會再塞新招式', '排行榜看得到大家那一場帶了什麼招式，點一下看名稱', '第一次打開可以取名字，過關或玩完無限模式就自動加入排行榜', '首頁上方多了公告', '學姊的大招換成金鐘罩，時間改成 4 秒', '大寶的大招、箭雨和萬箭齊發：改從身邊射出，不再飛出畫面外；修正貼著魔王時一把全中、傷害過高的問題']],
  ['2.0.2', '1/3', ['畫面更順：小兵、傷害數字很多的時候畫得更快，無限模式打到後面比較不會卡。玩法和難度都沒變']],
  ['2.0.1', '1/1', ['新春造型包加入第 15 位：文的「屠蘇酒劍仙」，大招的飛劍也換成紅金色。已經買過造型包的直接就有']],
  ['2.0', '1/1', ['新的「商城」和「造型」：主角可以換新年裝', '新玩法「無限模式」：魔王一位接一位，看你能撐多久、拿幾分', '新招式 8 種：飛刀、滾石、木牛流馬、靈泉、連鎖閃電、爆裂符、影分身、孔明燈，都能合體；過關後陸續解鎖，已經過關的直接就有', '體質提早開放：會心改成過第 2 關、回春改成過第 18 關', '每場從解鎖的招式裡抽 12 種（原本 10 種），最新解鎖的 2 種一定會出現', '新的排行榜：比通關最高關卡，也比無限模式最高分，首頁按「排行」取個暱稱就能加入', '新的雲端存檔：在「存檔」開啟後自動備份，換手機輸入雲端碼就能接著玩', '四種新道具：爆竹炸飛小兵、冰糖凍住全場、辣椒讓你變強 8 秒、紅包直接拿銅錢', '援軍變聰明：會自己衝出去打魔王、震退小兵，打完再回到身邊', '援軍會受傷了：每位有自己的血量，腳下和右上角都看得到，扣完會倒下，10 秒後回來；傷害降低', '敵人的箭和子彈打中援軍就會停下來，不會再穿過去打到你；不過直接打到你會比以前痛', '魔王變聰明：不再照固定順序出招，會看你離多遠、有沒有站著不動、小兵剩多少來決定，也不會連出同一招', '難度調整：第 4 關曹操、第 8 關趙雲和第 80 關冰龍趙雲血量變少；全部關卡的敵人都變強，第 11 關起更明顯；九億大招改掉一隻雞腿，布丁的補血和援軍加成降低，援軍狂攻的六秒大招不集氣', '四位主角變強：西當普利鼠砸得更快、範圍更大；魚哥的南瓜炸得更大；EN 的棒棒糖掃得更遠、更常掉糖果；彼岸的花炸得更痛、更大', '援軍和新春造型也有戰敗動畫，新春造型演的跟原本不一樣', '「聲音」改成「聲音與特效」：音樂和音效可以分開調大小，還能調「招式透明度」，把自己的招式變淡，魔王的招式不會變', '背景音樂全部重錄：換成真的樂器演奏，魔王和無限模式也有新的戰鬥曲', '首頁改成兩顆大按鈕：左邊通關模式（先選關卡再出陣）、右邊無限模式', '「紀錄」分成通關和無限兩頁：無限模式會列出每位主角的最高分']],
  ['1.77', '12/31', ['畫面很滿時也看得清楚：魔王頭上有紅色名牌和箭頭，被打時不再一直閃白；寶箱、雞腿、磁鐵改畫在招式上面；傷害數字不再蓋住魔王和主角；招式太多時會自動變淡']],
  ['1.76', '12/31', ['新主角「文」：白衣劍客，普攻甩出越飛越大的劍氣，大招「飛雪劍陣」讓三十六把劍繞著身邊往外擴散。站著不動他會偷喝酒，喝到醉倒']],
  ['1.75', '12/31', ['首頁的主角多演一段：待機、攻擊之後，也會演戰敗倒下的搞笑動畫']],
  ['1.74', '12/31', ['新的「本場招式」：暫停或升級選卡時都能打開，看這場會出現哪些招式、差什麼就能合體']],
  ['1.73', '12/31', ['銅錢調整：第 8 關起每場給的銅錢變少，越後面的關卡給越多，強化不會太早全部升滿。已經有的銅錢和強化都不變']],
  ['1.72', '12/31', ['魔王跑出畫面時，邊邊會出現他的頭像：箭頭指方向，外圈是血量，旁邊寫名字和離你幾步', '寶箱、雞腿、磁鐵在畫面外時，邊邊也會出現圖示、箭頭和步數', '招式特效改畫在主角、魔王和援軍的後面，再熱鬧也看得到自己和魔王']],
  ['1.71', '12/31', ['新的戰敗動畫：14 位主角和所有魔王倒下時，都會演一段自己的搞笑小動作']],
  ['1.70', '12/30', ['敵人的紅色攻擊範圍壓到火海或乾坤飛輪時會變成深紫色，滿場特效也看得清楚；朱雀火海調淡']],
  ['1.69', '12/30', ['16 種招式特效換新：朱雀火海、玫瑰荊棘、雷獄法陣、銀河黑洞、雷電箭、乾坤飛輪、金鎖鏈……傷害和範圍都沒變', '選招式的小圖示也一起換新']],
  ['1.68', '12/30', ['迴旋鐮換新造型：普通的是銀月鐮，升級成死神雙鐮會變成紫光大鐮刀']],
  ['1.67', '12/30', ['爆擊數字重新設計：近戰是紅色爆炸、遠攻是漫畫框、招式和大招是紫色閃電']],
  ['1.66', '12/29', ['新增匿名統計，讓咖哩知道哪一關太難。只有次數，沒有任何能認出你的資料，說明頁有寫']],
  ['1.65', '12/28', ['永久強化的等級上限提早開放：第 15 關起，每次放寬都比以前多 1～2 級，過完第 90 關就全部開放。打過的關卡直接算數，銅錢不變']],
  ['1.64', '12/28', ['新增 6 首戰鬥音樂：通關模式每關換一首，最後的魔王和變身後的覺醒魔王也有自己的音樂']],
  ['1.63', '12/28', ['主角「米其林」改名為「米大哥」，紀錄和進度都不變']],
  ['1.62', '12/28', ['開場和魔王登場不會再頓一下', '連續玩很多關更省手機記憶體']],
  ['1.61', '12/27', ['寒晶石魔、熔岩石魔、金鬃巨猿、幻彩蛟龍、赤煉魔龍，攻擊、走路、大招都有新動作，登場時還會先演一段搞笑小劇場']],
  ['1.60', '12/27', ['董卓、顏良、文醜、王允換上全身新動作，登場時也會演小劇場：董卓啃雞腿撐破腰帶、顏良拿畫像找關羽、文醜撿元寶、王允把密信吞下肚', '所有三國武將都有全身動作了']],
  ['1.59', '12/27', ['太史慈、孫策、魯肅換上全身新動作，登場時也會演小劇場：太史慈戴錯頭盔、孫策耍戟、魯肅的米袋破洞']],
  ['1.58', '12/27', ['13 位武將換上全身新動作：黃忠、姜維、魏延、龐統、夏侯惇、許褚、典韋、張遼、曹丕、郭嘉、荀彧、陸遜、甘寧，登場時各演一段小劇場', '馬超登場改成試穿紅袍', '萬龍之王放完大招後，會演一段偷戴皇冠的小劇場']],
  ['1.57', '12/27', ['修好轉動手機後，人物和地圖有時候會被拉長或壓扁的問題', '修好在結算畫面轉動手機，後面的戰場會不見的問題']],
  ['1.56', '12/27', ['畫面鋪滿整個螢幕，手機橫放時左右兩邊不再空一條']],
  ['1.55', '12/27', ['手機橫放：魔王血條移到最上面，不再擋住戰場', '手機橫放：首頁、結算、選強化、永久強化、存檔、贊助都改成左右排，按鈕不會被切掉']],
  ['1.54', '12/27', ['魔王登場時會先演一段待機小劇場再開打，趁這幾秒可以先攻擊']],
  ['1.53', '12/27', ['于吉、大喬、小喬全身新動作：走路、攻擊、放招都會動', '新的待機小劇場：于吉求雨結果淋成落湯雞、大喬看書看到臉紅、小喬彈琵琶等周瑜回頭']],
  ['1.52', '12/27', ['諸葛亮、司馬懿、孫權、華雄、關平、貂蟬全身新動作：走路、攻擊、放招都會動', '新的待機小劇場：諸葛亮唱空城計、司馬懿裝病、孫權養小老虎、華雄喝溫酒、關平學爸爸摸鬍子、貂蟬害月亮躲起來', '萬龍之王會用五個龍頭攻擊，放完大招時紫色龍頭會偷戴王冠', '修正彼岸打完一局時結算畫面沒有圖']],
  ['1.51', '12/27', ['新主角「彼岸」登場：砍中的敵人會長出彼岸花，倒下就炸開', '彼岸的大招「彼岸花海」：一整片敵人變慢又受傷，最後一刀收割', '彼岸站著不動時，會拿花出來聞，結果打了個大噴嚏']],
  ['1.50', '12/27', ['周瑜換成全身新動作：站著不動會陶醉聽琴，聽到彈錯馬上回頭瞪人']],
  ['1.49', '12/27', ['張角、劉備、關羽、張飛、曹操換成全身新動作，停下來各演一段小劇場', '冥狼司馬懿、海神孫權、冰龍趙雲有攻擊動畫了，放完大招還會露出可愛的一面', '試試看：站著不動，看劉備被打雷嚇掉筷子、張飛穿針線穿到哭']],
  ['1.48', '12/27', ['戰鬥畫面右上角的擊敗數上方，加上目前是第幾關']],
  ['1.47', '12/27', ['朱雀周瑜放完大招會把自己頭上的火搧熄，再用力憋回來', '星神諸葛亮放完大招會打坐打到睡著，差點從蓮花上掉下來']],
  ['1.46', '12/27', ['呂布的走路、待機、放技能換成新動畫：停下來會偷偷聞手帕，被發現就趕快裝兇']],
  ['1.45', '12/27', ['遊戲搬到新網址，從舊網址打開會自動帶著進度過去', '已經加到主畫面的可以繼續玩；想換成新網址，先用「存檔」複製存檔碼，再到新網址貼上', '讀取存檔成功後，會跳出畫面顯示讀到的進度']],
  ['1.44', '12/27', ['魔龍曹操露出破綻時，魔龍會偷吃他的梅子，酸到吐舌頭（第 30 關）']],
  ['1.43', '12/27', ['鬼神呂布露出破綻時，六隻手會搶同一條手帕（第 20、90 關）']],
  ['1.42', '12/27', ['覺醒魔王放完大招會停下來 2 秒，頭上出現「破綻！」就是反擊的好機會', '停下來的時候，碰到魔王也不會受傷']],
  ['1.41', '12/27', ['趙雲全身動起來，還會抱著阿斗：阿斗一哭，趙雲就手忙腳亂', '帶趙雲當援軍，站著不動就看得到']],
  ['1.40', '12/27', ['馬超全身動起來：走路、站著、攻擊、放招都有自己的動作', '馬超當援軍時也會用新動作']],
  ['1.39', '12/27', ['司馬懿、孫權、趙雲出招有完整的攻擊動畫了', '魔龍曹操、朱雀周瑜、星神諸葛亮變身後，出招也有攻擊動畫']],
  ['1.38', '12/27', ['周瑜、諸葛亮出招有完整的攻擊動畫了']],
  ['1.37', '12/27', ['鬼神呂布變身後，出招也有完整的攻擊動畫', '援軍劉備、關羽、張飛出招有攻擊動畫了']],
  ['1.36', '12/27', ['曹操出招有完整的攻擊動畫了，當魔王和當援軍都看得到']],
  ['1.35', '12/26', ['「說明」新增「敵人」分頁：17 種小兵的特色、怎麼對付、第幾關開始出現', '第 11～20 關也加入毒蜂、鐵甲龜、毒蜘蛛等新小兵']],
  ['1.34', '12/26', ['一百關全部開放！新增第 51～100 關，分成五章：中原逐鹿、江東決戰、猛將試煉、群魔亂舞、天下歸一', '整數關魔王變身：司馬懿、孫權、趙雲、呂布再戰，第 100 關是萬龍之王', '新小兵九種：蝙蝠、骷髏兵、史萊姆、毒蜂、鐵甲龜、毒蜘蛛、巫師、殭屍、炸彈兵，從第 3 關起就會遇到', '新招式：通關第 55 關解鎖破軍光束、第 70 關解鎖流星雨，練滿都能合體', '每章援軍都換人，絕招也不一樣', '呂布出招有完整的攻擊動畫了', '永久強化上限跟著通關進度提高，最高 35 級']],
  ['1.33', '12/26', ['新增第 41～50 關「蜀漢北伐」，對上蜀漢群雄，援軍換成郭嘉、張遼、夏侯惇', '第 50 關諸葛亮會變身成星神諸葛亮，放出專屬大招', '新小兵山豬：停一下就直線衝撞，看到「！」往旁邊閃', '通關第 50 關解鎖新體質回春，每秒慢慢回血', '永久強化上限：通關第 45 關 24 級、第 50 關 26 級']],
  ['1.32', '12/26', ['第 30 關曹操、第 40 關周瑜的變身動畫做好了，會一步一步變成魔龍曹操、朱雀周瑜']],
  ['1.31', '12/26', ['首頁主角換位置：大寶、九億、鯊魚煙排在最前面']],
  ['1.30', '12/26', ['新增第 31～40 關「江東風雲」，對上江東群雄，援軍換成荀彧、典韋、許褚', '第 40 關周瑜會變身成朱雀周瑜，放出專屬大招', '新小兵毒蛙：停在遠處吐毒泡', '通關第 40 關解鎖新招式雷光球，練滿再配會心可以合體成雷獄', '永久強化上限：通關第 35 關 21 級、第 40 關 23 級']],
  ['1.29', '12/26', ['範圍招式不再是一條橫線：冰霜新星、冰封千里、荊棘甲、震地、地刺、落雷換上整圈的新特效，看到哪就打到哪']],
  ['1.28', '12/26', ['鬼神呂布、魔龍曹操的大招換上全新特效']],
  ['1.27', '12/26', ['新增第 11～30 關，分成三章，每章的援軍都不一樣', '新玩法：包圍、急行軍、特攻、雙魔王、覺醒', '第 20 關呂布、第 30 關曹操會變身，放出專屬大招', '魔王羈絆：太慢打倒，夥伴會來助陣', '新招式水龍波、迴旋鐮、荊棘甲，新體質會心，通關後陸續解鎖', '選卡片時可以「換一批」，每場 2 次', '永久強化跟著通關進度開放，這一版最高 20 級；買過的等級都保留', '第 5、6 關變簡單，連輸 3 場敵軍會變弱']],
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
