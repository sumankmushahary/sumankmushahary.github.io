// Line drawings, made as code so they stay tiny and sharp. All are schematic, not data.
const r1 = n => +n.toFixed(1);
const line = pts => 'M' + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L');

// A goods train under electric wires on a plate-girder bridge with masonry piers
export function bridge() {
  const W = 1600, deck = 118, bottom = 150, span = 320;
  let g = '', thin = '';
  for (let x = 0; x <= W; x += 20) thin += `M${x} ${deck + 5}V${bottom - 4}`;                       // stiffeners
  for (let x = 160; x < W; x += span) g += `<path class="d-pier" d="M${x - 17} 158h34l9 82h-52z"/><path class="d-fine" d="M${x - 19} 178h38M${x - 21} 198h42M${x - 23} 218h46"/><path class="d-line" d="M${x - 24} 158h48M${x - 8} 150v8M${x + 8} 150v8"/>`;
  for (let x = 40; x < W; x += span / 2) thin += `M${x} ${deck}V34M${x} 44h26M${x} 58L${x + 26} 44`;   // masts
  let wire = `M0 48`; for (let x = 66; x <= W + 160; x += 160) wire += `Q${x - 80} 60 ${x} 44`;
  const wheels = (x, n, step) => Array.from({ length: n }, (_, i) => `<circle cx="${x + i * step}" cy="111" r="6"/>`).join('');
  let train = `<path d="M1010 104V76q0-6 7-8l14-6h118l14 6q7 2 7 8v28z"/><path class="d-cut" d="M1020 72h16v12h-20zM1160 72h-16v12h20zM1056 72h16v10h-16zM1082 72h16v10h-16zM1108 72h16v10h-16z"/><path class="d-line" fill="none" d="M1090 62l-14-8 16-7"/>` + wheels(1030, 3, 14) + wheels(1122, 3, 14);
  for (let x = 900; x > -120; x -= 104) train += `<path d="M${x} 74h96l-7 30h-82zM${x + 96} 98h14v4h-14z"/>` + wheels(x + 16, 2, 14) + wheels(x + 66, 2, 14);
  return `<svg class="bridge" viewBox="0 0 ${W} 240" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Drawing of a goods train crossing a steel plate-girder railway bridge">
<path class="d-fine" d="${thin}${wire}"/>${g}<g class="d-train">${train}</g>
<path class="d-line" d="M0 ${deck}H${W}M0 ${deck + 5}H${W}M0 ${bottom - 4}H${W}M0 ${bottom}H${W}"/></svg>`;
}

const frame = (label, x, y, body) => `<svg class="mini-fig" viewBox="0 0 320 180" role="img" aria-label="${label}"><path class="f-axis" d="M34 12V150H308"/><text x="308" y="170" text-anchor="end">${x}</text><text transform="rotate(-90 20 12)" x="20" y="12" text-anchor="end">${y}</text>${body}</svg>`;
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

export const figs = {
  fire: () => {
    const T = t => t < .38 ? 1 - Math.pow(1 - t / .38, 2.4) : Math.pow(1 - (t - .38) / .62, 1.25);
    const p = (a, b) => line(range(a, b, 40).map(t => [40 + t * 262, 148 - T(t) * 116]));
    return frame('Temperature rising and then falling during a fire', 'Time', 'Temperature',
      `<path class="f-base" d="${p(0, .38)}"/><path class="f-hot" d="${p(.38, 1)}"/><text x="86" y="122">Heating</text><text class="f-key" x="206" y="66">Cooling</text>`);
  },
  materials: () => {
    const down = t => 1 - .85 / (1 + Math.exp(-(t - .62) * 11)), back = t => down(1) + (.78 - down(1)) * Math.pow(1 - t, 1.5);
    const p = f => line(range(0, 1, 40).map(t => [44 + t * 250, 148 - f(t) * 112]));
    return frame('Steel strength falling as it heats and only partly returning as it cools', 'Temperature', 'Strength',
      `<path class="f-base" d="${p(down)}"/><path class="f-hot" d="${p(back)}"/><text x="196" y="52">Heating</text><text class="f-key" x="62" y="122">Cooling back</text>`);
  },
  fatigue: () => frame('Measured fatigue curve lying above the code curve', 'Number of cycles', 'Stress range',
    `<path class="f-base" d="M50 58L290 142"/><path class="f-hot" d="M50 30L290 74"/><text class="f-key" x="176" y="40">Measured</text><text x="50" y="128">Code category</text>`),
  stability: () => {                                    // stress-strain curves of different materials
    const p = (a, b, f) => line(range(a, b, 50).map(e => [40 + e * 256, 148 - f(e) * 118]));
    const mild = e => e < .035 ? e / .035 * .4 : e < .2 ? .4 : .4 + .17 * (1 - Math.pow(1 - (e - .2) / .55, 2));
    const round = (E, s, h) => e => s * (1 - Math.exp(-E * e)) + h * e;
    return frame('Stress-strain curves: ordinary steel with a yield plateau, a very ductile material and a stronger, less ductile one', 'Strain', 'Stress',
      `<path class="f-base" d="${p(0, .75, mild)}"/><path class="f-hot" d="${p(0, 1, round(28, .5, .22))}"/><path class="f-hot" d="${p(0, .24, round(26, .9, .1))}"/><text class="f-key" x="110" y="42">Low ductility</text><text class="f-key" x="196" y="58">High ductility</text><text x="112" y="122">Ordinary steel</text>`);
  },
  column: () => {                                    // Perry form, normalised: perfect column and EC3 curve a
    const X = l => 40 + l * 131, Y = s => 148 - s * 112;
    const real = l => { const e = 1 / (l * l), b = 1 + e * (1 + .21 * Math.max(0, l - .2)); return (b - Math.sqrt(b * b - 4 * e)) / 2; };
    return frame('Column strength falling with slenderness, for a perfect and a real column', 'Slenderness', 'Strength',
      `<path class="f-base" d="${line([[X(0), Y(1)], ...range(1, 2, 30).map(l => [X(l), Y(1 / (l * l))])])}"/><path class="f-hot" d="${line(range(.05, 2, 60).map(l => [X(l), Y(real(l))]))}"/><text x="182" y="42">Perfect column</text><text class="f-key" x="72" y="104">Real column</text>`);
  },
  monitoring: () => {
    const q = t => t < .15 || t > .85 ? 0 : Math.min(1, (t - .15) / .12, (.85 - t) / .12), y = t => 126 - q(t) * 66;
    return frame('Strain in a bridge girder as a train passes', 'Time', 'Strain',
      `<path class="f-hot thin" d="${line(range(0, 1, 260).map(t => [40 + t * 262, y(t) - Math.sin(t * 150) * (3 + 9 * q(t)) * (t > .85 ? Math.exp(-(t - .85) * 12) : t < .12 ? .2 : 1)]))}"/><path class="f-base" d="${line(range(0, 1, 100).map(t => [40 + t * 262, y(t)]))}"/><text class="f-key" x="112" y="34">Moving train</text><text x="112" y="96">Weight alone</text>`);
  },
  shear: () => {
    const fibres = [62, 74, 86, 98, 110, 122].map(y => `M24 ${y}H296`).join('');
    return `<svg class="mini-fig" viewBox="0 0 320 180" role="img" aria-label="Side view of a pultruded beam squeezed between two loads, with cracks spreading from the web to flange junctions"><path class="f-axis" opacity=".45" d="${fibres}"/><path class="f-base" d="M24 42H296V52H24ZM24 132H296V142H24ZM24 52V132M296 52V132M136 34H184V42H136ZM136 142H184V150H136Z"/><path class="f-base" d="M160 8V30M154 23L160 31L166 23M160 176V154M154 161L160 153L166 161"/><path class="f-hot" d="M136 52L118 70L124 76L102 96M184 132L202 114L196 108L218 88"/><text x="178" y="24">Load</text><text class="f-key" x="226" y="84">Crack</text><text x="28" y="172">Fibres →</text></svg>`;
  }
};
