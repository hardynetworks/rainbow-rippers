import { TYPES as NAMES } from '@rippers/rules';
// Rainbow Rippers art: 13 original card pictures, drawn as SVG in a 250 x 250 box.
const INK = '#1b1230';
const RB = ['#ff4f6d', '#ff9f1c', '#ffe14d', '#5be37d', '#3ec5ff', '#9b6bff'];
const g = (s, a = '') => `<g stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" ${a}>${s}</g>`;
const eye = (x, y, r = 11, dx = 0, dy = 0) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke-width="4"/><circle cx="${x + dx}" cy="${y + dy}" r="${r * 0.5}" fill="${INK}" stroke="none"/>`;
const line = (d, w = 6, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const e = (x, y, rx, ry, f, rot = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
const r = (x, y, w, h, rr, f, rot = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rr}" fill="${f}"${rot ? ` transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"` : ''}/>`;
const shades = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30-9H30L26 8Q15 16 5 7L2-1H-2L-5 7Q-15 16-26 8Z" fill="${INK}" stroke-width="3"/><path d="M-22-3l8 0M9-3l8 0" stroke="#fff" stroke-width="4" fill="none"/></g>`;
const star = (x, y, s, f = '#fff') =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0-10L3-3L10 0L3 3L0 10L-3 3L-10 0L-3-3Z" fill="${f}" stroke="none"/>`;
const cloud = (x, y, s, f) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-34 18Q-52 14-46-4Q-44-20-26-18Q-18-38 4-32Q22-38 28-20Q48-20 46 0Q46 18 28 18Z" fill="${f}" stroke-width="${6 / s}"/>`;

const ART = [
  {
    id: 'unicorns',
    bg: '#ff5fa2',
    bg2: '#ffc2dc',
    art: g(
      RB.map((k, i) => `<path d="M168 ${128 + i * 7}Q206 ${120 + i * 8} 246 ${76 + i * 13}" fill="none" stroke="${k}" stroke-width="9"/>`).join('') +
        cloud(212, 150, 0.8, '#c6ff3d') +
        cloud(196, 192, 0.5, '#c6ff3d') +
        r(70, 168, 18, 52, 7, '#e7ddff') +
        r(142, 168, 18, 52, 7, '#e7ddff') +
        e(118, 152, 58, 38, '#fff') +
        r(84, 172, 19, 54, 7, '#fff') +
        r(128, 172, 19, 54, 7, '#fff') +
        r(83, 214, 21, 13, 4, '#ff9f1c') +
        r(127, 214, 21, 13, 4, '#ff9f1c') +
        p('M164 130Q190 96 176 74Q198 92 186 128Q180 142 168 146Z', '#9b6bff') +
        p('M168 134Q196 116 200 92Q208 122 184 142Z', '#3ec5ff') +
        p('M70 150Q62 112 66 84Q80 58 106 74Q104 116 112 130Z', '#fff') +
        p('M90 58Q116 54 118 80Q128 92 116 104Q124 122 108 128Q96 116 100 100Q88 92 92 80Q82 70 90 58Z', '#ff4f6d') +
        p('M102 62Q126 66 122 88Q130 104 116 112Q108 100 108 88Z', '#ffe14d') +
        p('M96 82Q92 60 70 62Q44 74 28 98Q22 114 38 118Q58 118 74 108Q92 104 96 82Z', '#fff') +
        p('M60 66L38 20L78 56Z', '#ffd23e') +
        line('M50 44L60 38M55 55L69 48', 4) +
        p('M80 60L88 40L96 62Z', '#fff') +
        shades(64, 84, 0.72) +
        line('M34 108Q44 112 52 106', 4),
    ),
  },
  {
    id: 'volcanoes',
    bg: '#ff6b2c',
    bg2: '#ffd08a',
    art: g(
      p('M96 96Q84 44 102 26Q112 46 122 18Q138 40 146 24Q168 52 154 98Z', '#ffe14d') +
        p('M108 96Q102 66 114 52Q122 66 130 48Q146 70 142 96Z', '#ff4f6d') +
        p('M20 222Q66 172 88 92Q124 104 162 92Q184 172 230 222Z', '#7a4b8c') +
        p('M88 92Q124 104 162 92L170 118Q158 140 150 116Q140 112 138 134Q126 152 120 126Q112 112 106 124Q92 142 80 118Z', '#ff9f1c') +
        eye(100, 158, 15, 3, 4) +
        eye(150, 158, 15, -3, 4) +
        line('M82 138L108 144M168 138L142 144') +
        e(125, 196, 26, 18, INK) +
        e(125, 205, 15, 8, '#ff4f6d') +
        c(52, 60, 10, '#ff9f1c') +
        c(200, 52, 12, '#ff4f6d') +
        c(186, 88, 7, '#ffe14d') +
        c(66, 96, 6, '#ffe14d') +
        cloud(204, 142, 0.5, '#fff') +
        cloud(40, 146, 0.5, '#fff'),
    ),
  },
  {
    id: 'dinos',
    bg: '#25b77a',
    bg2: '#b9f5cf',
    art: g(
      p('M176 176Q226 180 236 140Q240 208 172 212Z', '#7fe04f') +
        p('M86 100Q70 176 92 208H172Q190 160 160 116Z', '#7fe04f') +
        p('M44 40Q100 10 146 34Q164 48 160 84Q160 116 132 120H64Q34 118 34 100L92 92H40Q22 66 44 40Z', '#7fe04f') +
        p('M50 92L56 102L64 91L72 102L80 91L88 100L92 92', '#fff') +
        eye(100, 54, 13, -4, 2) +
        c(46, 58, 2, INK) +
        p('M140 34L156 18L162 44L180 40L174 66L190 74L170 88', '#ff9f1c') +
        p('M84 160Q128 178 180 160Q186 206 150 212Q132 196 112 212Q76 206 84 160Z', '#fff') +
        c(98, 170, 7, '#3ec5ff') +
        c(166, 170, 7, '#3ec5ff') +
        line('M112 184Q122 190 132 184', 4, '#b9b3cc') +
        r(92, 204, 26, 24, 8, '#7fe04f') +
        r(146, 204, 26, 24, 8, '#7fe04f') +
        p('M88 128Q62 126 60 144L74 140L78 150L92 144Z', '#7fe04f'),
    ),
  },
  {
    id: 'spaghetti',
    bg: '#ffb400',
    bg2: '#fff0a8',
    art: g(
      p('M52 146Q28 60 88 44Q124 14 166 44Q222 60 198 146Q214 196 190 214Q170 196 178 150H72Q80 196 60 214Q36 196 52 146Z', '#ffd86b') +
        e(125, 146, 56, 62, '#f2b38a') +
        p('M66 128Q76 78 125 82Q174 78 184 128Q160 104 146 118Q132 98 118 116Q96 98 66 128Z', '#ffd86b') +
        line(
          'M62 100Q80 60 110 72Q140 40 160 74Q186 74 188 108M54 150Q46 176 62 198M196 150Q204 176 188 198M84 58Q104 40 124 56M150 48Q176 50 186 84',
          4,
          '#d99a1c',
        ) +
        c(104, 48, 17, '#a3422c') +
        c(150, 40, 19, '#a3422c') +
        c(130, 66, 13, '#a3422c') +
        p('M92 38Q112 22 130 34Q150 16 168 34Q160 44 150 36Q138 50 126 40Q112 50 92 38Z', '#ff3d3d') +
        c(142, 25, 4, '#fff') +
        eye(104, 142, 13, 0, -4) +
        eye(146, 142, 13, 0, -4) +
        p('M104 172Q125 166 148 172Q142 194 125 194Q108 194 104 172Z', INK) +
        p('M114 184Q125 178 138 184Q134 192 125 192Q117 192 114 184Z', '#ff4f6d') +
        `<g transform="rotate(24 206 60)">${r(202, 40, 8, 80, 4, '#cfd6e6')}${p('M194 6V34Q206 46 218 34V6M206 6V34', '#cfd6e6')}</g>`,
    ),
  },
  {
    id: 'plungers',
    bg: '#2f8bff',
    bg2: '#b8dcff',
    art: g(
      r(112, 22, 26, 108, 10, '#e2a45a') +
        p('M58 200Q58 118 125 118Q192 118 192 200Z', '#ff3d55') +
        e(125, 202, 78, 18, '#d11f3b') +
        line('M80 158Q90 130 116 128', 6, '#ff9aa8') +
        eye(102, 158, 12, 0, -4) +
        eye(148, 158, 12, 0, -4) +
        e(125, 186, 17, 14, INK) +
        e(125, 193, 9, 6, '#ff9aa8') +
        p('M100 34Q125 14 150 34L146 44H104Z', INK) +
        r(106, 2, 38, 30, 4, INK) +
        line('M108 25H142', 6, '#ff5fa2') +
        p('M125 112L104 100V124ZM125 112L146 100V124Z', INK) +
        line('M34 92V50L66 42V84') +
        e(26, 94, 11, 8, '#ffe14d') +
        e(58, 86, 11, 8, '#ffe14d') +
        line('M206 122V78Q222 82 224 98') +
        e(198, 124, 11, 8, '#c6ff3d') +
        star(212, 42, 1.4) +
        star(40, 150, 1),
    ),
  },
  {
    id: 'squids',
    bg: '#7b4dff',
    bg2: '#d9caff',
    art: g(
      [
        [-62, 1],
        [-36, 0.4],
        [36, -0.4],
        [62, -1],
      ]
        .map(
          ([x, k], i) =>
            `<path d="M${125 + x * 0.5} 112Q${125 + x * 1.2} 90 ${125 + x * 1.5} ${62 + (i % 2) * 14}" fill="none" stroke-width="22"/><path d="M${125 + x * 0.5} 112Q${125 + x * 1.2} 90 ${125 + x * 1.5} ${62 + (i % 2) * 14}" fill="none" stroke="#ff7ab8" stroke-width="12"/>`,
        )
        .join('') +
        p('M125 10Q176 40 162 92Q160 118 125 118Q90 118 88 92Q74 40 125 10Z', '#ff7ab8') +
        eye(108, 78, 14, 2, 3) +
        eye(144, 78, 14, -2, 3) +
        line('M116 102Q126 110 136 102', 5) +
        p('M78 112H172V176Q176 196 210 200Q232 208 226 228H118Q78 226 78 190Z', '#fff') +
        p('M78 112H172V134H78Z', '#3ec5ff') +
        p('M78 146H172V160H78Z', '#ffe14d') +
        p('M196 200Q234 202 226 228H188Q184 210 196 200Z', '#3ec5ff') +
        p('M80 196Q104 192 108 228Q80 222 80 196Z', '#3ec5ff'),
    ),
  },
  {
    id: 'hamsters',
    bg: '#0fa3c7',
    bg2: '#aef0ff',
    art: g(
      `<g transform="rotate(-24 125 125)">` +
        p('M34 112L4 104L18 124L-6 134L18 144L6 160L38 152Z', '#ffe14d') +
        p('M34 120L16 118L24 132L14 142L36 144Z', '#ff4f6d') +
        p('M70 106L44 70H92L112 104Z', '#ff4f6d') +
        p('M70 160L44 196H92L112 162Z', '#ff4f6d') +
        p('M34 104Q120 74 196 104Q226 118 236 132Q226 148 196 160Q120 190 34 160Z', '#f4f6ff') +
        p('M192 102Q226 118 236 132Q226 148 192 162Q204 132 192 102Z', '#ff4f6d') +
        `</g>` +
        g(
          e(108, 96, 13, 13, '#ffb36b') +
            e(160, 78, 13, 13, '#ffb36b') +
            p('M94 128Q90 84 134 78Q180 76 176 120Q176 136 160 142L112 158Q96 148 94 128Z', '#ffb36b') +
            e(126, 126, 18, 14, '#fff0dc', -20) +
            e(152, 116, 16, 13, '#fff0dc', -20) +
            e(138, 112, 7, 5, '#ff5fa2') +
            line('M132 126V136M142 124V134', 4),
        ) +
        g(line('M98 108L172 86', 9) + c(118, 102, 17, '#aef0ff') + c(154, 91, 17, '#aef0ff')) +
        c(120, 104, 5, INK) +
        c(154, 94, 5, INK) +
        star(40, 44, 1.6) +
        star(214, 180, 1.2) +
        star(80, 26, 1) +
        star(222, 60, 0.9),
    ),
  },
  {
    id: 'cupcakes',
    bg: '#e8336d',
    bg2: '#ffc0cf',
    art: g(
      e(40, 156, 22, 16, '#ffcf9e', -30) +
        e(210, 156, 22, 16, '#ffcf9e', 30) +
        p('M54 128H196L178 212H72Z', '#ffcf9e') +
        p('M62 168H188L182 192Q150 200 146 214H104Q100 200 68 192Z', '#2b2f77') +
        r(104, 160, 42, 22, 6, '#ffe14d') +
        p(
          'M42 126Q34 96 66 92Q66 62 98 64Q104 36 125 36Q148 36 152 64Q186 62 184 92Q216 96 208 126Q196 142 176 132Q160 146 142 134Q124 148 106 134Q88 146 74 132Q54 142 42 126Z',
          '#ff9ac6',
        ) +
        p('M100 42Q96 18 112 18Q124 4 138 18Q156 18 150 42Q125 52 100 42Z', INK) +
        e(126, 12, 14, 8, INK) +
        eye(104, 98, 11, 3, 2) +
        eye(146, 98, 11, -3, 2) +
        line('M88 82L114 90M162 82L136 90', 7) +
        line('M112 120Q125 110 138 120', 5) +
        r(78, 208, 34, 18, 8, '#ffcf9e') +
        r(138, 208, 34, 18, 8, '#ffcf9e') +
        [
          [66, 112, '#ffe14d'],
          [184, 110, '#3ec5ff'],
          [80, 80, '#c6ff3d'],
          [168, 78, '#ffe14d'],
        ]
          .map(a => r(a[0], a[1], 12, 5, 2, a[2], a[0]).replace('/>', ' stroke="none"/>'))
          .join(''),
    ),
  },
  {
    id: 'llamas',
    bg: '#3a1c8f',
    bg2: '#b28bff',
    art:
      `<path d="M190 60L250 0V130ZM60 40L0 0V100Z" fill="#fff" opacity=".14"/>` +
      g(
        line('M200 0V26', 4) +
          c(200, 52, 27, '#d6e4ff') +
          line('M174 46H226M176 62H224M190 27Q182 52 190 77M210 27Q218 52 210 77', 3) +
          p('M60 226Q54 168 88 160L86 92Q82 40 118 38Q156 40 154 92L156 160Q190 168 184 226Z', '#fff5e2') +
          p('M90 48L82 10L108 34ZM148 48L158 10L132 34Z', '#fff5e2') +
          p('M76 48Q74 22 96 26Q104 6 122 14Q144 6 148 26Q168 26 162 50Q150 62 140 52Q122 64 106 52Q88 62 76 48Z', '#ff5fa2') +
          e(121, 104, 26, 20, '#ffdcb0') +
          line('M121 98V108M108 112Q121 122 134 112', 5) +
          c(114, 95, 2.5, INK) +
          c(128, 95, 2.5, INK) +
          shades(121, 74, 1.05) +
          p('M88 146L121 186L154 146L156 162L121 210L86 162Z', '#ffd23e') +
          c(121, 204, 13, '#ffd23e') +
          star(121, 204, 0.9, INK),
      ) +
      star(40, 60, 1.6, '#ffe14d') +
      star(30, 150, 1.2, '#3ec5ff') +
      star(222, 130, 1.5, '#ff5fa2'),
  },
  {
    id: 'pickles',
    bg: '#a4d92b',
    bg2: '#f0ffb8',
    art: g(
      line('M74 140Q38 146 48 176M176 140Q212 146 202 176', 9) +
        p('M125 14Q182 16 180 84Q190 150 172 196Q156 224 125 224Q94 224 78 196Q60 150 70 84Q68 16 125 14Z', '#3f9c3a') +
        [
          [92, 46],
          [150, 40],
          [160, 176],
          [90, 186],
          [124, 206],
          [122, 34],
          [164, 140],
          [84, 140],
        ]
          .map(a => e(a[0], a[1], 5, 4, '#74cf5b').replace('/>', ' stroke="none"/>'))
          .join('') +
        eye(102, 98, 17, 3, 5) +
        eye(150, 98, 17, -3, 5) +
        p('M80 80L122 92L118 74L84 64ZM172 80L130 92L134 74L168 64Z', '#256b2b') +
        line('M100 152Q126 126 152 152', 8) +
        line('M106 164Q126 144 146 164', 4, '#256b2b') +
        c(50, 180, 13, '#3f9c3a') +
        c(200, 180, 13, '#3f9c3a') +
        line('M202 36L216 26M212 52L230 50M196 22L200 8', 6),
    ),
  },
  {
    id: 'yetis',
    bg: '#57b9ff',
    bg2: '#e4f6ff',
    art:
      g(
        p(
          'M46 224L52 196L36 188L54 164L44 144L62 134L56 104L76 96Q74 44 112 30L118 16L128 28L142 16L144 32Q184 48 180 98L198 108L190 136L206 148L194 168L208 190L192 198L198 224Z',
          '#f5fbff',
        ) +
          p('M92 70Q128 46 164 70Q176 116 152 134Q128 146 104 134Q80 116 92 70Z', '#8fd0ff') +
          line('M94 84L116 90L96 96M162 84L140 90L160 96', 6) +
          e(128, 108, 11, 9, '#ff4f6d') +
          e(128, 128, 12, 8, INK) +
          p('M124 142Q88 158 60 196Q86 190 82 214Q104 200 112 220Q122 200 140 222Q144 200 168 214Q164 190 192 196Q166 158 132 142Z', '#c6ff3d') +
          c(48, 214, 6, '#c6ff3d') +
          c(206, 210, 7, '#c6ff3d') +
          p('M82 40L62 26L70 54ZM172 40L192 26L186 54Z', '#cfd6e6'),
      ) +
      star(28, 70, 1.4) +
      star(222, 74, 1.7) +
      star(214, 24, 1),
  },
  {
    id: 'grannies',
    bg: '#cf2b2b',
    bg2: '#ffb199',
    art: g(
      `<g transform="rotate(42 190 120)">${r(186, 20, 8, 180, 4, '#cfd6e6')}${c(190, 18, 9, '#ffe14d')}</g><g transform="rotate(-42 60 120)">${r(56, 20, 8, 180, 4, '#cfd6e6')}${c(60, 18, 9, '#ffe14d')}</g>` +
        p('M54 226Q56 170 125 168Q194 170 196 226Z', INK) +
        c(125, 34, 24, '#e9e9f5') +
        p('M64 110Q60 48 125 46Q190 48 186 110Q186 170 125 172Q64 170 64 110Z', '#2a2f45') +
        p('M76 92Q125 72 174 92V122Q125 140 76 122Z', '#f6c9a4') +
        p('M70 78Q125 52 180 78L178 92Q125 70 72 92Z', '#ff4f6d') +
        p('M178 80L214 66L206 86L226 96L182 92Z', '#ff4f6d') +
        c(102, 106, 17, '#eaf6ff') +
        c(148, 106, 17, '#eaf6ff') +
        line('M119 104H131', 5) +
        c(104, 108, 6, INK) +
        c(146, 108, 6, INK) +
        line('M84 86L112 92M166 86L138 92', 5) +
        c(196, 200, 25, '#ff7ab8') +
        line('M178 190Q196 184 214 196M174 204Q196 196 218 208M184 218Q190 196 204 180', 4),
    ),
  },
  {
    id: 'undies',
    bg: '#1f1a4d',
    bg2: '#8d7bff',
    art:
      `<path d="M206 14A30 30 0 1 0 232 56A25 25 0 0 1 206 14Z" fill="#ffe9a8"/>` +
      g(
        p(
          'M38 62Q125 40 212 62L216 104Q206 150 178 168Q186 196 168 220Q160 196 146 212Q138 190 125 208Q112 190 104 212Q90 196 82 220Q64 196 72 168Q44 150 34 104Z',
          '#fff',
        ) +
          p('M38 62Q125 40 212 62L214 82Q125 60 36 82Z', '#c6ff3d') +
          e(100, 122, 13, 18, INK) +
          e(150, 122, 13, 18, INK) +
          star(104, 118, 0.7, '#c6ff3d') +
          star(154, 118, 0.7, '#c6ff3d') +
          e(125, 158, 13, 17, INK) +
          [
            [60, 104],
            [188, 104],
            [72, 138],
            [180, 140],
          ]
            .map(a => `<path transform="translate(${a[0]} ${a[1]})" d="M0 7Q-11-3-5-7Q-1-9 0-4Q1-9 5-7Q11-3 0 7Z" fill="#ff4f6d" stroke="none"/>`)
            .join('') +
          line('M22 128Q8 140 18 154M228 128Q242 140 232 154', 5),
      ) +
      star(34, 34, 1.4, '#ffe14d') +
      star(90, 22, 1, '#fff'),
  },
];

export const TYPES = NAMES.map((n, i) => ({ ...n, ...ART[i] }));
export const BY_ID = Object.fromEntries(TYPES.map((t, i) => [t.id, i]));
const wrap = (s, w = 250, h = 250) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">${s}</svg>`;
const uri = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
const load = s =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = s;
  });
export const artUri = i => uri(wrap(TYPES[i].art));

export const CW = 500,
  CH = 700; // card texture size
const FONT = '"Titan One", "Arial Black", sans-serif';
function rr(x, a, b, w, h, q) {
  x.beginPath();
  x.roundRect(a, b, w, h, q);
}
function rays(x, w, h, cy, col, n = 18) {
  x.save();
  x.translate(w / 2, cy);
  x.fillStyle = col;
  x.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 7,
      b = a;
    const t = (Math.PI * 2 * i) / n;
    x.moveTo(0, 0);
    x.lineTo(Math.cos(t) * 900, Math.sin(t) * 900);
    x.lineTo(Math.cos(t + Math.PI / n) * 900, Math.sin(t + Math.PI / n) * 900);
  }
  x.fill();
  x.restore();
}
function drawFace(x, t, img) {
  const w = CW,
    h = CH;
  x.fillStyle = '#fff';
  rr(x, 0, 0, w, h, 44);
  x.fill();
  x.save();
  rr(x, 18, 18, w - 36, h - 36, 32);
  x.clip();
  const gr = x.createRadialGradient(w / 2, 290, 30, w / 2, 290, 430);
  gr.addColorStop(0, t.bg2);
  gr.addColorStop(0.75, t.bg);
  gr.addColorStop(1, t.bg);
  x.fillStyle = gr;
  x.fillRect(0, 0, w, h);
  x.globalAlpha = 0.13;
  rays(x, w, h, 290, '#fff');
  x.globalAlpha = 1;
  x.drawImage(img, 40, 72, 420, 420);
  x.fillStyle = INK;
  x.beginPath();
  x.moveTo(0, 536);
  x.quadraticCurveTo(w / 2, 506, w, 536);
  x.lineTo(w, h);
  x.lineTo(0, h);
  x.fill();
  x.restore();
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const words = t.name.split(' ');
  let a = words.slice(0, Math.ceil(words.length / 2)).join(' '),
    b = words.slice(Math.ceil(words.length / 2)).join(' ');
  const fit = (s, max, size) => {
    do {
      x.font = `${size}px ${FONT}`;
      size -= 2;
    } while (x.measureText(s).width > max && size > 20);
  };
  fit(a, 400, 58);
  x.fillText(a, w / 2, 580);
  x.fillStyle = t.bg2;
  fit(b, 400, 58);
  x.fillText(b, w / 2, 640);
  // corner mini picture, so a fanned hand can be read from its left edge
  x.fillStyle = '#fff';
  x.beginPath();
  x.arc(66, 66, 46, 0, 7);
  x.fill();
  x.drawImage(img, 30, 30, 72, 72);
}
function drawBack(x, logo) {
  const w = CW,
    h = CH;
  x.fillStyle = '#fff';
  rr(x, 0, 0, w, h, 44);
  x.fill();
  x.save();
  rr(x, 18, 18, w - 36, h - 36, 32);
  x.clip();
  x.fillStyle = '#241640';
  x.fillRect(0, 0, w, h);
  RB.forEach((k, i) => {
    x.strokeStyle = k;
    x.lineWidth = 26;
    x.beginPath();
    x.arc(w / 2, h + 40, 470 - i * 26, Math.PI, 0);
    x.stroke();
  });
  RB.forEach((k, i) => {
    x.strokeStyle = k;
    x.lineWidth = 26;
    x.beginPath();
    x.arc(w / 2, -40, 470 - i * 26, 0, Math.PI);
    x.stroke();
  });
  x.restore();
  x.fillStyle = '#c6ff3d';
  x.beginPath();
  x.arc(w / 2, h / 2, 172, 0, 7);
  x.fill();
  x.fillStyle = INK;
  x.beginPath();
  x.arc(w / 2, h / 2, 160, 0, 7);
  x.fill();
  const s = 330;
  x.drawImage(logo, w / 2 - s / 2, h / 2 - s / 2, s, s);
}
export async function paintCards(emblem) {
  await Promise.all(['58px "Titan One"', '700 30px Outfit', '800 30px Outfit'].map(f => document.fonts.load(f).catch(() => {})));
  const make = fn => {
    const k = document.createElement('canvas');
    k.width = CW;
    k.height = CH;
    fn(k.getContext('2d'));
    return k;
  };
  const imgs = await Promise.all(TYPES.map((t, i) => load(artUri(i))));
  const lg = await load(emblem);
  return { faces: TYPES.map((t, i) => make(x => drawFace(x, t, imgs[i]))), back: make(x => drawBack(x, lg)), imgs };
}
