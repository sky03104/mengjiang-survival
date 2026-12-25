// 遊戲數值表：想調平衡改這裡就好，不用動 game.js
// atk 普攻寫法：melee＝朝敵人掃一片、slam＝砸在敵人頭上、lob＝丟出去落地爆炸、shot＝射出去（burst 命中會炸開、homing 會追人）
const HEROES = {
  shark: { name: '鯊魚煙', role: '近戰・耐打', desc: '一口咬掉前方一整片敵人，咬倒就回血', ult: '煙霧瀰漫', ultDesc: '吐出大片濃煙，煙裡的敵人動彈不得並持續受傷',
    hp: 200, spd: 114, cd: 0.74, dmg: 32, range: 124, crit: 0.08, size: 88, atk: { k: 'melee', fx: 'bite', leech: 1.5 }, ultK: 'smoke' },
  dabao: { name: '大寶', role: '遠攻・穿透', desc: '從嘴裡射出金色光球，打穿一整排', ult: '光球連發', ultDesc: '朝四面八方連射六輪巨大光球',
    hp: 115, spd: 116, cd: 0.72, dmg: 19, range: 330, crit: 0.08, size: 74, scale: { attack: 1.28 }, atk: { k: 'shot', art: 'orb', v: 330, r: 15, pierce: 4, push: 90 }, ultK: 'orbs' },
  joy: { name: '九億', role: '高速・暴擊', desc: '跑得最快，爪擊又快又容易暴擊', ult: '紅纓突襲', ultDesc: '無敵連續突進九次，結束後掉落大雞腿補血',
    hp: 130, spd: 138, cd: 0.44, dmg: 17, range: 102, crit: 0.28, size: 70, scale: { attack: 0.87 }, atk: { k: 'melee', fx: 'claw' }, ultK: 'dash', dash: { n: 9, d: 58, r: 92, color: '#ff6a45', meat: 3 } },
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
    hp: 125, spd: 114, cd: 0.7, dmg: 21, range: 310, crit: 0.08, size: 82, atk: { k: 'shot', art: 'cup', v: 300, r: 13, pierce: 1, push: 40, burst: 56, slow: 2 }, ultK: 'shield' },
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
const BOSSES = {
  yanliang: { name: '顏良', hp: 900,   spd: 50, dmg: 16, r: 26, h: 104, xp: 30, at: 95,  moves: ['charge'], gap: 3.4 },
  huaxiong: { name: '華雄', hp: 3000,  spd: 50, dmg: 20, r: 32, h: 128, xp: 70, at: 180, moves: ['slam', 'charge'], gap: 2.6, big: true },
  wenchou:  { name: '文醜', hp: 4200,  spd: 56, dmg: 20, r: 26, h: 106, xp: 60, at: 245, moves: ['charge', 'spin'], gap: 2.8 },
  lvbu:     { name: '呂布', hp: 25000, spd: 62, dmg: 26, r: 36, h: 150, xp: 0,  at: 300, moves: ['charge', 'ring', 'slam', 'spin'], gap: 1.9, big: true, last: true },
};
// 強化：seal 是圖示印章上的字；ally 是援軍
const UPS = {
  spin:  { name: '旋風斬', seal: '旋', kind: '招式', max: 5, txt: l => l ? '範圍和傷害提高' : '定時在身邊橫掃一圈' },
  bolt:  { name: '天雷',   seal: '雷', kind: '招式', max: 5, txt: l => l ? '多劈一道落雷' : '落雷劈向附近的敵人' },
  fire:  { name: '火圈',   seal: '火', kind: '招式', max: 5, txt: l => l ? '火圈更大、更燙' : '腳下燃起火圈，靠近就燒傷' },
  ice:   { name: '冰刺',   seal: '冰', kind: '招式', max: 5, txt: l => l ? '範圍和傷害提高' : '冰刺炸開，敵人變慢' },
  arrow: { name: '箭雨',   seal: '箭', kind: '招式', max: 5, txt: l => l ? '多射一支箭' : '朝最近的敵人射出扇形飛箭' },
  pow:   { name: '猛力',   seal: '攻', kind: '體質', max: 5, txt: () => '所有傷害 +14%' },
  haste: { name: '疾攻',   seal: '疾', kind: '體質', max: 5, txt: () => '普攻和招式加快 8%' },
  body:  { name: '強身',   seal: '血', kind: '體質', max: 5, txt: () => '最大血量 +22%，並補滿增加的量' },
  boots: { name: '神行',   seal: '行', kind: '體質', max: 3, txt: () => '跑速 +9%，撿取範圍 +30%' },
  liubei:   { name: '劉備', ally: true, kind: '援軍', max: 4, txt: l => l ? '補血和聖光更強' : '定時幫你補血，並降下聖光' },
  guanyu:   { name: '關羽', ally: true, kind: '援軍', max: 4, txt: l => l ? '大刀傷害和範圍提高' : '揮大刀重劈靠近的敵人' },
  zhangfei: { name: '張飛', ally: true, kind: '援軍', max: 4, txt: l => l ? '怒吼傷害和範圍提高' : '一聲怒吼震退並震暈敵人' },
};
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
const PERM_MAX = 10, permCost = (k, l) => Math.round(PERMS[k].base * (l + 1) ** 1.35 / 5) * 5;
// 打倒呂布開下一關。hp／dmg 是敵人倍率，coin 是銅錢倍率
const STAGES = [
  { name: '黃巾之亂', hp: 1,    dmg: 1,    coin: 1 },
  { name: '汜水關',   hp: 1.35, dmg: 1.22, coin: 1.4 },
  { name: '虎牢關',   hp: 1.7,  dmg: 1.44, coin: 1.9 },
  { name: '官渡之戰', hp: 2,    dmg: 1.64, coin: 2.5 },
  { name: '赤壁之戰', hp: 2.25, dmg: 1.82, coin: 3.2 },
  { name: '五丈原',   hp: 2.4,  dmg: 2,    coin: 4 },
];
const BOSS_COIN = { yanliang: 25, huaxiong: 50, wenchou: 60, lvbu: 200 };
const runCoin = W => W.t / 60 * 18 + W.kills * .05 + W.loot;   // 一局的基本銅錢，還沒乘關卡和財運
