// Hand-authored pixel sprites. All original archetypes (no copied game assets):
// a white-haired monster hunter, a caped rooftop vigilante, a dome droid, a slime, a chest that
// is sometimes a mimic, a generic starfighter, a dragon, an owl.

export const HUNTER = {
  pal: { H: '#ece6da', h: '#b9b1a4', s: '#d29c76', e: '#f2c14e', A: '#3b3446', a: '#5a4e6b', L: '#6b4a2e', M: '#c3ccd6', m: '#7d8692', k: '#16121c' },
  rows: [
    '......M.M..',
    '......m.m..',
    '...HHHHmm..',
    '..HHHHHHm..',
    '..seHHHHH..',
    '..ssHHHhH..',
    '...sshHh...',
    '..AAAAAAa..',
    '.sAAaLAAAa.',
    '..AAALAAAa.',
    '...ALLLAa..',
    '.AAAAAAAa..',
    '.A.....Aa..',
    '.k......k..',
    'kk.....kk..',
  ],
};
export const HUNTER_BLINK = { ...HUNTER, rows: HUNTER.rows.map((r, i) => (i === 4 ? '..ssHHHHH..' : r)) };

const VK = '#0b0910';
export const VIGILANTE = [
  { pal: { K: VK, w: '#e9e4da' }, rows: [
    '.K.....K...', '.KK...KK...', '.KKKKKKK...', '.KKwKwKK...', '..KKKKK....', '.KKKKKKK...',
    'KKKKKKKKK..', 'KKKKKKKKK..', 'KKKKKKKKK..', 'KK.KKK.KK..', 'K..K.K..K..', '...K.K.....', '...K.K.....',
  ] },
  { pal: { K: VK, w: '#e9e4da' }, rows: [
    '.K.....K...', '.KK...KK...', '.KKKKKKK...', '.KKwKwKK...', '..KKKKK....', '.KKKKKKKK..',
    'KKKKKKKKKK.', 'KKKKKKKKKKK', 'KKKKKKKKKKK', 'KK.KKK.KKKK', 'K..K.K..KK.', '...K.K...K.', '...K.K.....',
  ] },
];

export const DROID = (look = 0) => ({
  pal: { m: '#c3ccd6', M: '#e3e8ee', b: '#3d7fd6', B: '#7fb4ff', w: '#dfe4ea', k: '#2a2733', r: '#e0525b' },
  rows: [
    '..MMM..',
    '.mMmmm.',
    look ? '.mmmBb.' : '.Bbmmm.',
    'wwwwwww',
    'wbwrwbw',
    'wwbbbww',
    'wwwwwww',
    'w.www.w',
    'k.....k',
  ],
});

const CHEST_PAL = { W: '#5b3a1e', w: '#8a5a2e', y: '#f2c14e', t: '#f3ecdc', r: '#7a1f2b', p: '#e0525b', k: '#140c06' };
export const CHEST = {
  pal: CHEST_PAL,
  rows: ['.WWWWWWWW.', 'WwwwwwwwwW', 'WyyyyyyyyW', 'WwwwkkwwwW', 'WwwwyywwwW', 'WwwwwwwwwW', 'WyyyyyyyyW', 'WWWWWWWWWW'],
};
export const MIMIC = {
  pal: CHEST_PAL,
  rows: [
    '.WWWWWWWW.', 'WwwwwwwwwW', 'WyyyyyyyyW', 'WtrtrtrtrW', '.rrrrrrrr.', '.rrrrrrrr.',
    'WrrrpprrrW', 'WtrtrtrtrW', 'WwwwyywwwW', 'WwwwwwwwwW', 'WyyyyyyyyW', 'WWWWWWWWWW',
  ],
};

export const STARFIGHTER = (flame = 0) => ({
  pal: { w: '#d8dde6', g: '#8a93a3', r: '#d24a4a', c: '#39d5ff', o: flame ? '#ffe08a' : '#ffad42', k: '#2a2733' },
  rows: [
    '..gg.............',
    '...ggg...........',
    'oggwwwwwwwwwr....',
    'owwwwcccwwwwwwwk.',
    'oggwwwwwwwwwr....',
    '...ggg...........',
    '..gg.............',
  ],
});

export const DRAGON = [
  { pal: { d: '#b8433a', D: '#7a2a26', y: '#e8b04a', w: '#8a3550', k: '#120a0c', e: '#ffe08a' }, rows: [
    '....dd................',
    '...dwwd...............',
    '..dwwwwd..............',
    '.dwwwwwwd.............',
    'dwwwwwwwwd......ddd...',
    '....DddddddddddddeDd..',
    '...DddddddddddddddddDk',
    '..Dd..yyyyyy....ddD...',
    '.Dd...d.....d.........',
    'D.....d.....d.........',
  ] },
  { pal: { d: '#b8433a', D: '#7a2a26', y: '#e8b04a', w: '#8a3550', k: '#120a0c', e: '#ffe08a' }, rows: [
    '......................',
    '......................',
    '................ddd...',
    '....DddddddddddddeDd..',
    '...DddddddddddddddddDk',
    '..Dd..yyyyyy....ddD...',
    '.Dd.dwwwwwwwd.........',
    'D....dwwwwwd..........',
    '......dwwwd...........',
    '.......dd.............',
  ] },
];

export const OWL = {
  pal: { o: '#8a6a4a', O: '#c9a878', e: '#f2c14e', k: '#14100c', y: '#e8a03a' },
  rows: ['.o...o.', 'ooooooo', 'oeoooeo', 'okoOoko', 'ooOyOoo', '.oOOOo.', '..o.o..'],
};

export const NOTE = ['..cc', '..c.', '..c.', 'ccc.', 'cc..'];

// ---- 9×9 category icons (c = category color, l = light, d = dark, m = metal) ----
export const ICONS = {
  dc: ['.ccccccc.', 'ccccccccc', 'cllcccllc', 'clclclccc', 'clclclccc', 'clclclccc', 'cllcccllc', 'ccccccccc', '.ccccccc.'],
  franchises: ['..ccccc..', '.cllcccc.', 'cllllcclc', 'cclllccll', 'ccclcccll', 'cclccclll', 'ccllccclc', '.clcccll.', '..ccccc..'],
  'the-witcher': ['..d...d..', '.dcd.dcd.', '.dccdccd.', '.ccccccc.', 'ccmcccmcc', 'clccccclc', '.ccclccc.', '..clllc..', '...ccc...'],
  'dune': ['...ccc...', '..clccc..', '.clccccc.', '.ccdddcc.', '.cdllldc.', '.ccdddcc.', '.cccccccc', '..cccccc.', '...cccc..'],
  'star-trek': ['....l....', '...clc...', '...clc...', '..cclcc..', '..cclcc..', '.ccclccc.', '.cccdccc.', '.ccd.dcc.', 'cd.....dc'],
  'harry-potter': ['......l..', '.....cc..', '....cc...', '...ccc...', '..cccccc.', '....ccc..', '...cc....', '..cc.....', '..l......'],
  'westeros': ['.m..m..m.', '.m..m..m.', 'mmm.m.mmm', '.m.mmm.m.', '.m..c..m.', '.mcccccm.', '..ccccc..', '..ccccc..', '.ddddddd.'],
  'alien-predator': ['...ccc...', '..clccc..', '.clccccc.', '.cccdccc.', 'ccccdcccc', 'ccclclccc', 'cccdcdccc', '.ccccccc.', '..ddddd..'],
  'sci-fi-classics': ['..ccccc..', '.clldllc.', 'clllclllc', 'clllclllc', 'clldclldc', 'cllllcllc', 'clllllllc', '.clllllc.', '..ccccc..'],
  'doctor-who': ['....l....', '..ccccc..', '.ccccccc.', '.cllclll.', '.cllclll.', '.ccccccc.', '.cddcddc.', '.cddcddc.', 'ccccccccc'],
  'game-to-screen': ['ccccccccc', 'cdddddddc', 'cddlddddc', 'cddlldddc', 'cddlllddc', 'cddlldddc', 'cddlddddc', 'cdddddddc', 'ccccccccc'],
  'zelda': ['....c....', '...ccc...', '...clc...', '..ccccc..', '.c.....c.', 'ccc...ccc', 'clc...clc', 'ccccccccc', '.........'],
  'final-fantasy': ['....l....', '...lcc...', '..lcccd..', '.lccccdd.', '.lccccdd.', '..cccdd..', '..cccdd..', '...ccd...', '....d....'],
  'pokemon': ['..ddddd..', '.dcccccd.', 'dclcccccd', 'dcccccccd', 'dddlllddd', 'dllldllld', 'dllllllld', '.dllllld.', '..ddddd..'],
  'dragon-ball': ['..ccccc..', '.cllcccc.', 'cllcccccc', 'clccdcccc', 'cccdddccc', 'ccccdcccc', 'cccdcdccc', '.ccccccc.', '..ccccc..'],
  'ghost-in-the-shell': ['..ccccc..', '.c.....c.', 'c..ccc..c', 'c.c.l.c.c', 'c.clllc.c', 'c.c.l.c.c', 'c..ccc..c', '.c.....c.', '..ccccc..'],
  'resident-evil': ['....c....', '..c.c.c..', '.ccccccc.', '.cldcdlc.', '.cldcdlc.', '.ccccccc.', '.clcdclc.', '.cccdccc.', 'ccccdcccc'],
  'halo': ['..ccccc..', '.cclllcc.', 'ccl...lcc', 'cl.....lc', 'cl.....lc', 'cl.....lc', 'ccl...lcc', '.cclllcc.', '..ccccc..'],
  'mass-effect': ['.....cccc', '...cccmm.', '..cc.....', '.clc.....', 'cllc.....', '.clc.....', '..cc.....', '...cccmm.', '.....cccc'],
  'ghibli': ['...ccc...', '..clccc..', '.ccccclc.', 'ccccccccc', 'clccccccc', '.ccccccc.', '...ddd...', '...ddd...', '..ddddd..'],
  'assassins-creed': ['....c....', '...ccc...', '..ccccc..', '.cclllcc.', '.cldddlc.', 'ccdddddcc', 'cc.ddd.cc', 'c..ccc..c', '....c....'],
  'metal-gear': ['.........', '.lllllll.', 'ccccccccc', 'cccclcccc', 'cccclcccc', 'ccccccccc', 'cdddccccc', 'ccccccccc', '.d.....d.'],
  'middle-earth': ['..mmmmm..', '.mccdccm.', 'mcccdcccm', 'mcccdcccm', 'mcccdlccm', 'mcccdcccm', 'mcccdcccm', 'mcccdcccm', 'mmmmmmmmm'],
  games: ['.......ll', '......lcl', '.....lcl.', '....lcl..', 'd..lcl...', '.dlcl....', '..dd.....', '.d.dd....', 'd...d....'],
  books: ['.........', '.ddddddd.', 'dcccccccd', 'dcllllccd', 'dcccccccd', 'dcllllccd', 'dcccccccd', 'ddddddddd', '.........'],
  movies: ['dldldldl.', 'ldldldld.', 'ccccccccc', 'c.......c', 'c.lllll.c', 'c.......c', 'c.lll...c', 'ccccccccc', '.........'],
  tv: ['.d.....d.', '..d...d..', 'ccccccccc', 'clllll..c', 'cllll...c', 'clll....c', 'ccccccccc', '.c.....c.', '.........'],
  podcasts: ['...ccc...', '..clclc..', '..ccccc..', '..clclc..', 'd.ccccc.d', 'd..ccc..d', '.dd.d.dd.', '....d....', '..ddddd..'],
  albums: ['..ccccc..', '.cclcccc.', 'cclcccccc', 'ccccdcccc', 'cccdldccc', 'ccccdcccc', 'cccccclcc', '.ccccclc.', '..ccccc..'],
  starwars: ['........l', '.......ll', '......lc.', '.....lc..', '....lc...', '...lc....', '..mm.....', '.mdm.....', 'mm.......'],
  marvel: ['ccccccccc', 'cclccclcc', 'ccllcllcc', 'cclclclcc', 'cclclclcc', 'cclccclcc', 'cclccclcc', 'cclccclcc', 'ccccccccc'],
  trophies: ['ccccccccc', 'c.clccc.c', 'c.clccc.c', '.cclcccc.', '..ccccc..', '...ccc...', '....c....', '..ddddd..', '.ddddddd.'],
  soon: ['....c....', '...ccc...', '...clc...', '...clc...', '..ccccc..', '.cccmccc.', '.c.mmm.c.', '....l....', '...l.l...'],
  dashboard: ['ddd.ddddd', 'dcd.dcccd', 'ddd.ddddd', '.........', 'ddddd.ddd', 'dcccd.dcd', 'dcccd.dcd', 'dcccd.dcd', 'ddddd.ddd'],
};

// ---- Franchise logos, drawn by hand in pixels (c = plate, w = letters). The marks belong to their owners; see the credits page. ----
export const LOGOS = {
  marvel: {
    pal: { c: '#e23636', w: '#ffffff' },
    rows: [
      'ccccccccccccccccccccccccccccccccccccccccccccccccc',
      'ccccccccccccccccccccccccccccccccccccccccccccccccc',
      'ccccccccccccccccccccccccccccccccccccccccccccccccc',
      'cccwwccccwwcccwwwcccwwwwwccwwcccwwcwwwwwcwwcccccc',
      'cccwwwccwwwcccwwwcccwwwwwwcwwcccwwcwwwwwcwwcccccc',
      'cccwwwwwwwwcccwwwcccwwccwwcwwcccwwcwwccccwwcccccc',
      'cccwwwwwwwwccwwcwwccwwccwwcwwcccwwcwwccccwwcccccc',
      'cccwwcwwcwwccwwcwwccwwccwwcwwcccwwcwwccccwwcccccc',
      'cccwwcwwcwwccwwcwwccwwwwwwccwwcwwccwwwwccwwcccccc',
      'cccwwccccwwccwwcwwccwwwwwcccwwcwwccwwwwccwwcccccc',
      'cccwwccccwwccwwcwwccwwwwccccwwcwwccwwccccwwcccccc',
      'cccwwccccwwcwwwwwwwcwwcwwcccwwcwwccwwccccwwcccccc',
      'cccwwccccwwcwwwwwwwcwwcwwcccwwcwwccwwccccwwcccccc',
      'cccwwccccwwcwwcccwwcwwccwwcccwwwcccwwccccwwcccccc',
      'cccwwccccwwcwwcccwwcwwccwwcccwwwcccwwwwwcwwwwwccc',
      'cccwwccccwwcwwcccwwcwwccwwcccwwwcccwwwwwcwwwwwccc',
      'ccccccccccccccccccccccccccccccccccccccccccccccccc',
      'ccccccccccccccccccccccccccccccccccccccccccccccccc',
      'ccccccccccccccccccccccccccccccccccccccccccccccccc',
    ],
  },
  dc: {
    pal: { c: '#0476f2', w: '#ffffff' },
    rows: [
      '...........ccccc...........',
      '........cccwwwwwccc........',
      '......ccwwwwwwwwwwwcc......',
      '.....ccwwwwcccccwwwwcc.....',
      '....cwwwwcccccccccwwwwc....',
      '...cwwwcccccccccccccwwwc...',
      '..ccwwcccccccccccccccwwcc..',
      '..cwwcccccccccccccccccwwc..',
      '.cwwwcwwwwwcccccwwwwccwwwc.',
      '.cwwccwwwwwwcccwwwwwcccwwc.',
      '.cwwccwwccwwwcwwwccccccwwc.',
      'cwwcccwwcccwwcwwccccccccwwc',
      'cwwcccwwcccwwcwwccccccccwwc',
      'cwwcccwwcccwwcwwccccccccwwc',
      'cwwcccwwcccwwcwwccccccccwwc',
      'cwwcccwwccwwwcwwwcccccccwwc',
      '.cwwccwwwwwwcccwwwwwcccwwc.',
      '.cwwccwwwwwcccccwwwwcccwwc.',
      '.cwwwcccccccccccccccccwwwc.',
      '..cwwcccccccccccccccccwwc..',
      '..ccwwcccccccccccccccwwcc..',
      '...cwwwcccccccccccccwwwc...',
      '....cwwwwcccccccccwwwwc....',
      '.....ccwwwwcccccwwwwcc.....',
      '......ccwwwwwwwwwwwcc......',
      '........cccwwwwwccc........',
      '...........ccccc...........',
    ],
    small: [
      '.......ccccc.......',
      '.....cccwwwccc.....',
      '...ccwwwcccwwwcc...',
      '..ccwwcccccccwwcc..',
      '..cwcccccccccccwc..',
      '.cwwcccccccccccwwc.',
      '.cwccwwwcccwwwccwc.',
      'ccwccwccwcwcccccwcc',
      'cwcccwccwcwccccccwc',
      'cwcccwccwcwccccccwc',
      'cwcccwccwcwccccccwc',
      'ccwccwccwcwcccccwcc',
      '.cwccwwwcccwwwccwc.',
      '.cwwcccccccccccwwc.',
      '..cwcccccccccccwc..',
      '..ccwwcccccccwwcc..',
      '...ccwwwcccwwwcc...',
      '.....cccwwwccc.....',
      '.......ccccc.......',
    ],
  },
};

// ---- 12×12 HUD icons ----
export const HUD = {
  chest: { pal: CHEST_PAL, rows: ['............', '..WWWWWWWW..', '.WwwwwwwwwW.', '.WyyyyyyyyW.', '.WwwwkkwwwW.', '.WwwwyywwwW.', '.WwwwwwwwwW.', '.WwwwwwwwwW.', '.WyyyyyyyyW.', '.WWWWWWWWWW.', '............', '............'] },
  trophy: { pal: { y: '#f2c14e', Y: '#fff1b0', o: '#b07a1e', w: '#6b4a2e' }, rows: ['..yyyyyyyy..', 'yyyYyyyyyyyy', 'y.yYyyyyyy.y', 'y.yYyyyyyy.y', '.yyYyyyyyyo.', '..yyyyyyyo..', '...yyyyyo...', '.....yo.....', '.....yo.....', '....yyyo....', '...wwwwww...', '...wwwwww...'] },
  sword: { pal: { l: '#e9eef4', c: '#9aa5b4', g: '#f2c14e', d: '#5b3a1e' }, rows: ['..........ll', '.........lcl', '........lcl.', '.......lcl..', '......lcl...', '.....lcl....', '..g.lcl.....', '...gcl......', '...dg.......', '..d..g......', '.d..........', 'd...........'] },
};

// ---------------------------------------------------------------------------
// Homage sprites for the page banners. Original pixel interpretations of iconic silhouettes.
// ---------------------------------------------------------------------------
const flash = (pal, c) => Object.fromEntries(Object.keys(pal).map((k) => [k, c]));

// Armoured super-soldier: olive armour, gold visor, rifle.
export const SPARTAN = {
  pal: { G: '#5a7f3a', g: '#3a5a2a', y: '#e8a83a', Y: '#ffe08a', k: '#2a2a30', m: '#5a5f68' },
  rows: [
    '....GGGG....',
    '...GGGGGG...',
    '..GGyyyyYG..',
    '..GgyyyyyG..',
    '..GGGGGGGG..',
    '.gGGkkkkGGg.',
    'gGGGGGGGGGGg',
    'gGgGGGGGGgGg',
    'mmmmmmmGGgGg',
    '.m.kGGGGk.g.',
    '....GkkG....',
    '....GGGG....',
    '...gGg.gGg..',
    '...GGk.kGG..',
    '...GG...GG..',
    '..kkk...kkk.',
  ],
};
export const SPARTAN_FLASH = { rows: SPARTAN.rows, pal: flash(SPARTAN.pal, '#ffe9a0') };

// A weary knight resting by a bonfire.
export const KNIGHT = {
  pal: { K: '#6a6878', k: '#2e2c38', c: '#5a2a24' },
  rows: ['...kkk...', '..kKKKk..', '..kKkKk..', '..kKKKk..', '.ccKKKKk.', 'cccKKKKKk', 'ccKKKKKKk', '.cKKKKKk.', '..KKKKKKk', '.KKk..kKK', 'kkk....kk'],
};

// Hero in a green tunic and pointed cap.
export const HERO = {
  pal: { G: '#4a9a3a', y: '#e8c85a', s: '#e8b48a', k: '#1a1a1a', b: '#6b4a2e' },
  rows: ['.....GG...', '....GGGG..', '...GGGGGGG', '..yGGGGG.G', '..ysssssy.', '..skssks..', '...ssss...', '..GGGGGG..', '.sGGbbGGs.', '.sGGGGGGs.', '..GGGGGG..', '..bb..bb..', '.bbb..bbb.'],
};

// Red-and-white capture ball.
export const BALL = {
  pal: { k: '#1a1a20', r: '#e0404a', R: '#ff9a9a', w: '#f3f3f3' },
  rows: ['..kkk..', '.krRrk.', 'krRrrrk', 'kkkwkkk', 'kwwwwwk', '.kwwwk.', '..kkk..'],
};

// Classic arcade invader, two frames.
export const INVADER = [
  ['..k.....k..', '...k...k...', '..kkkkkkk..', '.kk.kkk.kk.', 'kkkkkkkkkkk', 'k.kkkkkkk.k', 'k.k.....k.k', '...kk.kk...'],
  ['..k.....k..', 'k..k...k..k', 'k.kkkkkkk.k', 'kkk.kkk.kkk', 'kkkkkkkkkkk', '.kkkkkkkkk.', '..k.....k..', '.k.......k.'],
];

// Chemistry teacher turned something else: black pork-pie hat, sunglasses, goatee.
export const HAT_MAN = {
  pal: { k: '#141418', s: '#e0b08a', b: '#6a4a2a', J: '#8a7a5a', P: '#3a3a4a' },
  rows: ['..kkkk..', '.kkkkkk.', 'kkkkkkkk', '..ssss..', '..kkkk..', '..ssss..', '..sbbs..', '...ss...', '.JJJJJJ.', 'JJJJJJJJ', 'J.JJJJ.J', 's.JJJJ.s', '..PP.PP.', '..PP.PP.', '.kkk.kkk'],
};

// Blue police box.
export const POLICE_BOX = (lamp) => ({
  pal: { B: '#1f4aa0', d: '#173a7e', w: '#d8e6f2', k: '#0a0a14', t: '#e8e8f0', l: lamp ? '#fff6c8' : '#7a8296' },
  rows: [
    '.....l.....', '....BBB....', '.BBBBBBBBB.', '.BkkkkkkkB.', '.BktktktkB.', '.BBBBBBBBB.',
    '.BwwwBwwwB.', '.BwwwBwwwB.', '.BBBBBBBBB.', '.BdddBdddB.', '.BdddBdddB.', '.BBBBBBBBB.',
    '.BdddBdddB.', '.BdddBdddB.', '.BBBBBBBBB.', '.BdddBdddB.', '.BdddBdddB.', '.BBBBBBBBB.', 'BBBBBBBBBBB',
  ],
});

// A bat, for the signal in the clouds.
export const BAT = ['.....k.k.....', 'k...kkkkk...k', 'kk.kkkkkkk.kk', 'kkkkkkkkkkkkk', '.kkkkkkkkkkk.', '..k..kkk..k..', '......k......'];

// Gull-wing time machine (faces left).
export const TIME_CAR = {
  pal: { g: '#b8bec8', k: '#1a1a20', w: '#fff1b0', r: '#e0404a' },
  rows: ['....ggggggg......', '...gkkkkkkkg.....', '.ggggggggggggggg.', 'wgggggggggggggggr', 'ggkkgggggggggkkgg', '..kk.........kk..'],
};

// T-rex silhouette (faces right).
export const TREX = {
  pal: { k: '#1c2a1a', w: '#f2c14e', t: '#e8e0c8' },
  rows: [
    '..........kkkkkk....', '.........kkkkkkkk...', '.........kkwkkkkkkk.', '.........kkkkkkkkkkk', '.........kkkkktttt..',
    '....kkkkkkkkkkk.....', '..kkkkkkkkkkkk......', 'kkkkkkkkkkkkk.......', 'k...kkkkkkkk.k......', '.....kkkkkk..k......',
    '.....kk..kk.........', '.....kk...kk........', '....kkk...kkk.......',
  ],
};

export const ASTRONAUT = {
  pal: { w: '#e9eef4', b: '#3a6ab0' },
  rows: ['.www...', 'wwbbw..', 'wwbbww.', '.wwww..', 'wwwwww.', 'w.ww.w.', '..ww...', '.w..w..'],
};

export const OWL_FLY = [
  { pal: { o: '#8a6a4a', O: '#c9a878', e: '#f2c14e' }, rows: ['o.......o', 'oo.....oo', '.ooOOOoo.', '...oeo...', '....o....'] },
  { pal: { o: '#8a6a4a', O: '#c9a878', e: '#f2c14e' }, rows: ['.........', '...OOO...', '.ooOeOoo.', 'oo..o..oo', 'o.......o'] },
];

// Golden protocol droid.
export const GOLD_DROID = {
  pal: { y: '#d8a83a', Y: '#ffe08a', w: '#fff1b0' },
  rows: ['.yyy.', 'yYyyy', 'ywywy', '.yyy.', '..y..', 'yyyyy', 'yYyyy', 'y.y.y', 'y.y.y', '..y..', '.yyy.', '.y.y.', '.y.y.', 'yy.yy'],
};

// Twin-ion style fighter: hex wing panels around a ball cockpit.
export const TIE = {
  pal: { K: '#4a4f5a', g: '#9aa3ae', w: '#1a1f2a' },
  rows: ['K.....K', 'K.....K', 'K.ggg.K', 'KggwggK', 'K.ggg.K', 'K.....K', 'K.....K'],
};

// Red-and-blue wall-crawler hanging upside down.
export const SPIDER_HERO = {
  pal: { r: '#d0303a', b: '#2a4aa0', w: '#f3f3f3' },
  rows: ['..b.b..', '..b.b..', '..rbr..', '.rrrrr.', 'r.rrr.r', '..rrr..', '.rrrrr.', '.wrrrw.', '..rrr..'],
};

// Red-and-gold armoured flyer (faces left).
export const ARMOR_FLYER = {
  pal: { r: '#c0303a', y: '#f2c14e', w: '#fff1b0' },
  rows: ['.yr.....', 'wyrrrrrr', '.rrrryrr', '.....rr.'],
};

/** A die (showing five) for the "what now?" picker. */
export const DICE = {
  pal: { d: '#5a4e6b', l: '#f3ecdc', k: '#14111d' },
  rows: ['.ddddddd.', 'dllllllld', 'dlklllkld', 'dllllllld', 'dlllkllld', 'dllllllld', 'dlklllkld', 'dllllllld', '.ddddddd.'],
};
