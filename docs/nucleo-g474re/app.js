/* NUCLEO-G474RE board explorer.
   Draws the board from board-data.js and mcu-data.js, then wires up zoom, hover, selection, search and the detail panel.
   No build step and no dependencies: open index.html in a browser. */
(function () {
  'use strict';

  const N = window.NUCLEO;
  const B = N.board;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => String(Math.round(v * 1000) / 1000);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const push = (map, k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
  const natural = (a, b) => a.localeCompare(b, 'en', { numeric: true });

  /* ====================================================================== model */

  const gpio = new Map();
  N.mcuPins.forEach(p => { if (p.io) gpio.set(p.id, p); });
  const POWER_NET = { VBAT: 'VBAT', VSS: 'GND', VDD: 'VDD', VSSA: 'AGND', 'VREF+': 'VREFP', VDDA: 'VDDA' };
  const mcuNet = p => (p.io ? (p.id === 'PG10' ? 'NRST' : p.id) : POWER_NET[p.name]);
  const NET_LABEL = { VREFP: 'VREF+' };
  const netLabel = net => NET_LABEL[net] || net;
  const isGpio = net => gpio.has(net);
  const netCat = net => (isGpio(net) ? ((N.gpio[net] || {}).cat || 'io') : ((N.rails[net] || {}).cat || 'nc'));

  const ardOf = {}, ardPin = {};
  ['CN8', 'CN5', 'CN9'].forEach(c => N.connectors[c].pins.forEach(([n, net, o]) => {
    if (o && o.ard) { ardOf[net] = o.ard; ardPin[o.ard] = c + '.' + n; }
  }));

  function netUse(net) {
    if (isGpio(net)) {
      const g = N.gpio[net] || {};
      if (g.use) return g.use;
      return ardOf[net] ? 'Arduino ' + ardOf[net] + ', free I/O' : 'Free I/O';
    }
    return (N.rails[net] || {}).name || '';
  }

  const nodes = new Map();      // id -> node
  const members = new Map();    // net -> ids connected (or designated) by default
  const altMembers = new Map(); // net -> ids reachable by fitting a bridge

  Object.entries(N.connectors).forEach(([cid, c]) => {
    const sides = c.kind === 'debug' ? ['top'] : ['top', 'bottom'];
    nodes.set(cid, { id: cid, kind: 'conn', c, sides });
    c.pins.forEach(([n, net, o]) => {
      const id = cid + '.' + n, g = N.geo[cid](n);
      nodes.set(id, { id, kind: 'pin', cid, c, n, net, o: o || {}, x: g.x, y: g.y, sides });
      if (net !== 'NC') push(members, net, id);
      ((o && o.alt) || []).forEach(a => push(altMembers, a[0], id));
    });
  });
  N.mcuPins.forEach(p => {
    const id = 'U13.' + p.pos, net = mcuNet(p);
    nodes.set(id, { id, kind: 'mcupin', p, net, o: {}, sides: ['top'] });
    push(members, net, id);
  });
  N.parts.forEach(part => nodes.set(part.id, { id: part.id, kind: 'part', part, rel: part.rel || [], sides: ['top'] }));
  Object.entries(N.jumpers).forEach(([id, jp]) => nodes.set(id, { id, kind: 'jumper', jp, rel: jp.rel || [], sides: ['top', 'bottom'] }));
  const sbById = new Map();
  N.solderBridges.forEach(a => {
    const sb = { id: a[0], x: a[1], y: a[2], o: a[3], def: a[4], ctl: a[5], on: a[6], off: a[7], rel: a[8] || [], note: a[9] };
    sbById.set(sb.id, sb);
    nodes.set(sb.id, { id: sb.id, kind: 'sb', sb, rel: sb.rel, sides: ['bottom'] });
  });
  const sbOfNet = new Map();
  Object.entries(N.sbSignals).forEach(([sbid, list]) => list.forEach(sig => push(sbOfNet, sig, sbid)));

  /* parts that belong to a net, for cross-highlighting */
  const NET_PARTS = {
    PA5: ['LD2'], PC13: ['B1'], PC14: ['X2'], PC15: ['X2'], PF0: ['X3'], PF1: ['X3'], NRST: ['B2', 'JP3'],
    '5V': ['LD3', 'JP5'], VIN: ['U11'], '3V3': ['U12'], VREFP: ['JP8', 'U14'], VDD: ['JP6'], E5V: ['JP5'],
    '5V_USB_CHGR': ['CN1', 'U4'], PA2: ['U5'], PA3: ['U5'], PA13: ['U5'], PA14: ['U5'],
  };
  /* what the manual and the board use each pin for; marks rows in the alternate-function table */
  const TYPICAL = {
    PA2: ['LPUART1_TX'], PA3: ['LPUART1_RX'], PA5: ['SPI1_SCK'], PA6: ['SPI1_MISO'], PA7: ['SPI1_MOSI', 'TIM3_CH2'],
    PB3: ['TIM2_CH2', 'SYS_JTDO-SWO'], PB4: ['TIM3_CH1'], PB6: ['TIM4_CH1'], PB8: ['I2C1_SCL'], PB9: ['I2C1_SDA'],
    PB10: ['TIM2_CH3'], PC4: ['USART1_TX'], PC5: ['USART1_RX'], PC7: ['TIM3_CH2', 'TIM8_CH2'],
    PA13: ['SYS_JTMS-SWDIO'], PA14: ['SYS_JTCK-SWCLK'], PA15: ['SYS_JTDI'],
    PA0: ['ADC1_IN1', 'ADC2_IN1'], PA1: ['ADC1_IN2', 'ADC2_IN2'], PA4: ['ADC2_IN17'], PB0: ['ADC3_IN12', 'ADC1_IN15'],
    PC1: ['ADC1_IN7', 'ADC2_IN7'], PC0: ['ADC1_IN6', 'ADC2_IN6'],
    PC14: ['RCC_OSC32_IN'], PC15: ['RCC_OSC32_OUT'], PF0: ['RCC_OSC_IN'], PF1: ['RCC_OSC_OUT'],
  };

  function primaryNode(net) {
    const m = (members.get(net) || []).map(id => nodes.get(id));
    const live = m.filter(n => n.kind === 'pin' && !n.o.open && n.c.kind !== 'debug');
    const pick = live.find(n => n.o.ard) || live.find(n => n.c.kind === 'morpho') || live[0] || m.find(n => n.kind === 'mcupin') || m[0];
    return pick ? pick.id : null;
  }

  /* function index: signal -> pins, and peripheral -> signals */
  const fnIndex = new Map();
  const periphs = new Map();
  gpio.forEach(p => {
    Object.entries(p.af || {}).forEach(([af, list]) => list.forEach(([sig, macro]) => push(fnIndex, sig, { pin: p.id, af: +af, macro })));
    ['an', 'tr', 'sy'].forEach(k => (p[k] || []).forEach(sig => push(fnIndex, sig, { pin: p.id, af: null })));
  });
  fnIndex.forEach((list, sig) => {
    if (sig === 'EVENTOUT') return;
    const m = /^([A-Z0-9]+)_/.exec(sig);
    if (!m) return;
    if (!periphs.has(m[1])) periphs.set(m[1], new Map());
    periphs.get(m[1]).set(sig, list);
  });
  const FAMILIES = [
    ['Serial', /^(USART|UART|LPUART)\d/],
    ['I2C', /^I2C\d/],
    ['SPI and I2S', /^(SPI\d|I2S)/],
    ['CAN FD', /^FDCAN/],
    ['USB', /^(USB|UCPD|CRS)/],
    ['Timers', /^(TIM\d|LPTIM|HRTIM|IR$)/],
    ['Analog', /^(ADC|DAC|COMP|OPAMP|VREFBUF)/],
    ['Audio and memory', /^(SAI|QUADSPI)/],
    ['System', /^(SYS|RCC|RTC)/],
  ];

  const PRESETS = [
    { id: 'ft', label: '5 V tolerant', text: 'Pins with an FT structure. As inputs they accept 5 V logic, provided the internal pull resistors are off and the pin is not in analog mode.', fn: p => (/^FT/.test(p.st) ? [p.st] : null) },
    { id: 'tt', label: '3.6 V max', text: 'Pins with a TT structure. Never apply more than VDD + 0.3 V to them; a 5 V signal can damage the pin.', fn: p => (/^TT/.test(p.st) ? [p.st] : null) },
    { id: 'free', label: 'Free I/O', text: 'Pins that nothing on the board is attached to in the default configuration.', fn: p => ((N.gpio[p.id] || {}).status === 'free' ? [] : null) },
    { id: 'adc', label: 'ADC', text: 'Pins that are an ADC input channel.', re: /^ADC\d_IN\d+$/ },
    { id: 'dac', label: 'DAC', text: 'Pins with a DAC output. Only DAC1 and DAC2 have external outputs; DAC3 and DAC4 are internal.', re: /^DAC\d_OUT\d$/ },
    { id: 'pwm', label: 'Timer / PWM', text: 'Pins with a timer channel (general-purpose, advanced, low-power or high-resolution timer).', re: /^(TIM\d+_CH\dN?|LPTIM1_OUT|HRTIM1_CH[A-F]\d)$/ },
    { id: 'uart', label: 'UART', text: 'Pins that can be the TX or RX of a USART, UART or LPUART.', re: /^(USART\d|UART\d|LPUART\d)_(TX|RX)$/ },
    { id: 'i2c', label: 'I2C', text: 'Pins that can be SCL or SDA of an I2C bus.', re: /^I2C\d_(SCL|SDA)$/ },
    { id: 'spi', label: 'SPI', text: 'Pins that can be SCK, MISO, MOSI or NSS of an SPI bus.', re: /^SPI\d_(SCK|MISO|MOSI|NSS)$/ },
    { id: 'can', label: 'CAN FD', text: 'Pins that can be RX or TX of an FDCAN controller. A CAN transceiver is still needed.', re: /^FDCAN\d_(RX|TX)$/ },
    { id: 'opamp', label: 'Op-amp', text: 'Pins connected to one of the six internal operational amplifiers.', re: /^OPAMP\d_/ },
    { id: 'comp', label: 'Comparator', text: 'Pins connected to one of the seven internal comparators.', re: /^COMP\d_/ },
    { id: 'wkup', label: 'Wake-up', text: 'Pins that can wake the MCU from standby or shutdown.', re: /^SYS_WKUP\d$/ },
  ];

  function allFns(p) {
    const out = [];
    Object.values(p.af || {}).forEach(list => list.forEach(e => out.push(e[0])));
    ['an', 'tr', 'sy'].forEach(k => (p[k] || []).forEach(s => out.push(s)));
    return out;
  }
  function presetMatches(pre) {
    const map = new Map();
    gpio.forEach(p => {
      if (p.id === 'PG10') return;
      const hit = pre.fn ? pre.fn(p) : (() => { const l = allFns(p).filter(s => pre.re.test(s)); return l.length ? l : null; })();
      if (hit) map.set(p.id, hit);
    });
    return map;
  }

  /* ====================================================================== scene */

  const POS = { top: {}, bottom: {} };

  /* Text is drawn ten times larger inside a 0.1 scale so font sizes stay well above one unit. */
  function T(x, y, str, size, cls, anchor, rot, raw) {
    const tr = 'translate(' + num(x) + ' ' + num(y) + ')' + (rot ? ' rotate(' + rot + ')' : '') + ' scale(.1)';
    return '<text class="' + (cls || '') + '" transform="' + tr + '" font-size="' + num(size * 10) + '"' +
      (anchor ? ' text-anchor="' + anchor + '"' : '') + ' dy=".35em">' + (raw ? str : esc(str)) + '</text>';
  }
  const rect = (cls, x, y, w, h, rx) => '<rect class="' + cls + '" x="' + num(x) + '" y="' + num(y) + '" width="' + num(w) + '" height="' + num(h) + '"' + (rx ? ' rx="' + rx + '"' : '') + '/>';
  const circ = (cls, x, y, r) => '<circle class="' + cls + '" cx="' + num(x) + '" cy="' + num(y) + '" r="' + r + '"/>';

  function connBox(cid) {
    const c = N.connectors[cid];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    c.pins.forEach(([n]) => { const g = N.geo[cid](n); x0 = Math.min(x0, g.x); y0 = Math.min(y0, g.y); x1 = Math.max(x1, g.x); y1 = Math.max(y1, g.y); });
    const m = c.kind === 'debug' ? 1.9 : 1.27;
    return [x0 - m, y0 - m, x1 + m, y1 + m];
  }

  function chipTag(nd) {
    if (nd.o.open) return 'open';
    if (nd.o.label === 'PB8-BOOT0') return 'BOOT0';
    return isGpio(nd.net) ? (ardOf[nd.net] || '') : '';
  }

  function pinSVG(nd, side, X, P) {
    const c = nd.c, x = X(nd.x), y = nd.y, mir = side === 'bottom';
    const small = c.kind === 'debug';
    const rr = small ? 0.5 : 1.02, hr = small ? 0.63 : 1.27;
    P[nd.id] = [x, y];
    let art;
    if (c.kind === 'pads') art = circ('pad', x, y, 0.8) + circ('pad-hole', x, y, 0.42);
    else if (mir) art = c.kind === 'arduino' ? circ('pad', x, y, 0.82) + circ('pad-hole', x, y, 0.36) : circ('pad', x, y, 0.86) + rect('post', x - 0.36, y - 0.36, 0.72, 0.72, '.08');
    else if (c.kind === 'arduino') art = rect('socket', x - 0.68, y - 0.68, 1.36, 1.36, '.14') + rect('socket-in', x - 0.3, y - 0.3, 0.6, 0.6);
    else if (small) art = rect('post', x - 0.2, y - 0.2, 0.4, 0.4);
    else art = rect('post', x - 0.42, y - 0.42, 0.84, 0.84, '.08');

    let extra = '', hit = circ('hit', x, y, hr);
    if (c.kind === 'arduino') {
      const right = x < B.w / 2;
      const tx = x + (right ? 1.6 : -1.6);
      const name = '<tspan class="b">' + esc(nd.o.ard || nd.o.label || netLabel(nd.net)) + '</tspan>';
      const lw = mir ? 3.9 : 6;
      extra = T(tx, y, name + (nd.o.ard && !mir ? ' ' + esc(nd.net) : ''), mir ? 0.8 : 1.1, 'pin-t', right ? 'start' : 'end', 0, true);
      hit += rect('hit', right ? x : x - lw, y - 1.1, lw, 2.2);
    } else if (c.kind === 'morpho') {
      const mid = (X(N.geo[nd.cid](1).x) + X(N.geo[nd.cid](2).x)) / 2;
      const left = x < mid;
      extra = '<g class="lod2">' + T(x + (left ? -1.35 : 1.35), y, netLabel(nd.net), 0.5, 'pin-s', left ? 'end' : 'start') + '</g>';
    } else if (small) {
      const left = (nd.n % 2 === 1) !== mir;
      extra = '<g class="lod2">' + T(x + (left ? -0.75 : 0.75), y, nd.o.label || netLabel(nd.net), 0.34, 'pin-s', left ? 'end' : 'start') + '</g>';
    }
    return '<g class="node k-pin c-' + netCat(nd.net) + (nd.o.open ? ' is-open' : '') + '" data-id="' + nd.id + '" data-net="' + nd.net + '">' +
      '<g class="art">' + art + '</g>' + circ('ring', x, y, rr) + circ('halo', x, y, hr + 0.2) + extra + hit + '</g>';
  }

  function connSVG(cid, side, X, P) {
    const c = N.connectors[cid], mir = side === 'bottom';
    const b = connBox(cid);
    const x0 = Math.min(X(b[0]), X(b[2])), y0 = b[1], w = b[2] - b[0], h = b[3] - b[1];
    P[cid] = [x0 + w / 2, y0 + h / 2];
    if (c.kind === 'debug' && mir) {
      return rect('ghost', x0, y0, w, h, '.3') + '<g class="lod1">' + T(x0 + w / 2, y0 - 0.8, cid + ' (top side)', 0.8, 'ghost-t', 'middle') + '</g>';
    }
    const solid = !mir && c.kind !== 'pads';
    let s = '<g class="node k-conn" data-id="' + cid + '">' +
      (solid ? '<g class="art">' + rect('plastic', x0, y0, w, h, '.3') + '</g>' : rect('silk-dash art', x0, y0, w, h, '.3')) +
      rect('halo', x0 - 0.15, y0 - 0.15, w + 0.3, h + 0.3, '.4') + rect('hit', x0, y0, w, h) + '</g>';
    c.pins.forEach(([n]) => { s += pinSVG(nodes.get(cid + '.' + n), side, X, P); });
    return s;
  }

  function chipsSVG(cid, X) {
    const xa = X(N.geo[cid](1).x), xb = X(N.geo[cid](2).x);
    const left = Math.min(xa, xb) < B.w / 2;
    const slot = left ? [-30.2, -16.2] : [72.6, 86.6];
    const c = N.connectors[cid];
    let s = T(slot[0] + 13.8, 28.4, (cid + '  ' + c.title).toUpperCase(), 1.05, 'chip-head', 'middle');
    for (let r = 0; r < c.rows; r++) {
      const pair = [2 * r + 1, 2 * r + 2].map(n => nodes.get(cid + '.' + n)).sort((a, b2) => X(a.x) - X(b2.x));
      const y = pair[0].y;
      s += left ? '<path class="leader" d="M-2.6 ' + num(y) + 'H' + num(Math.min(xa, xb) - 1.3) + '"/>' : '<path class="leader" d="M' + num(Math.max(xa, xb) + 1.3) + ' ' + num(y) + 'H72.6"/>';
      pair.forEach((nd, i) => {
        const tag = chipTag(nd);
        s += '<g class="node chip c-' + netCat(nd.net) + (nd.o.open ? ' is-open' : '') + '" data-id="' + nd.id + '" data-net="' + nd.net + '" data-tag="' + esc(tag) + '" transform="translate(' + num(slot[i]) + ' ' + num(y) + ')">' +
          rect('chip-bg', 0, -1.08, 13.6, 2.16, '.55') + circ('chip-dot', 1.15, 0, 0.5) +
          T(2.05, 0, nd.n, 1.0, 'chip-n') + T(4.0, 0, netLabel(nd.net), 1.4, 'chip-name') + T(13.05, 0, tag, 1.0, 'chip-tag', 'end') +
          rect('hit', 0, -1.27, 14, 2.54) + '</g>';
      });
    }
    return s;
  }

  function jumperSVG(id, side, X, P) {
    const j = N.jumpers[id], mir = side === 'bottom';
    const pts = j.pins.map(p => [X(p[0]), p[1]]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min.apply(null, xs) - 1.27, y0 = Math.min.apply(null, ys) - 1.27;
    const w = Math.max.apply(null, xs) - Math.min.apply(null, xs) + 2.54, h = Math.max.apply(null, ys) - Math.min.apply(null, ys) + 2.54;
    P[id] = [x0 + w / 2, y0 + h / 2];
    let art = '';
    if (!mir) {
      art += rect('plastic', x0, y0, w, h, '.3');
      pts.forEach(p => { art += rect('post', p[0] - 0.42, p[1] - 0.42, 0.84, 0.84, '.08'); });
      if (j.shunt) {
        const a = pts[j.shunt[0]], b = pts[j.shunt[1]];
        const sx = Math.min(a[0], b[0]) - 1.14, sy = Math.min(a[1], b[1]) - 1.14, sw = Math.abs(a[0] - b[0]) + 2.28, sh = Math.abs(a[1] - b[1]) + 2.28;
        art += rect('shunt', sx, sy, sw, sh, '.45');
        art += sw > sh ? rect('shunt-hi', sx + sw * 0.28, sy + sh / 2 - 0.13, sw * 0.44, 0.26, '.1') : rect('shunt-hi', sx + sw / 2 - 0.13, sy + sh * 0.28, 0.26, sh * 0.44, '.1');
      }
    } else {
      art += rect('silk-dash', x0, y0, w, h, '.3');
      pts.forEach(p => { art += circ('pad', p[0], p[1], 0.82) + circ('pad-hole', p[0], p[1], 0.36); });
    }
    return '<g class="node k-jumper" data-id="' + id + '"><g class="art">' + art + '</g>' + rect('halo', x0 - 0.2, y0 - 0.2, w + 0.4, h + 0.4, '.45') + rect('hit', x0, y0, w, h) + '</g>';
  }

  const SB_LABEL = { SB12: 'a', SB13: 'a', SB19: 'a', SB20: 'a', SB9: 'a', SB7: 'a', SB5: 'a', SB4: 'a', SB35: 'a', SB34: 'a', SB36: 's', SB10: 'b' };
  function sbSVG(sb, X, P) {
    const x = X(sb.x), y = sb.y, v = sb.o === 'v';
    const w = v ? 0.8 : 1.6, h = v ? 1.6 : 0.8;
    P[sb.id] = [x, y];
    let art = sb.def === 'ON' ? rect('sb-on', x - w / 2, y - h / 2, w, h, '.1') : '';
    art += v ? rect('sb-pad', x - w / 2, y - h / 2, w, 0.42) + rect('sb-pad', x - w / 2, y + h / 2 - 0.42, w, 0.42)
             : rect('sb-pad', x - w / 2, y - h / 2, 0.42, h) + rect('sb-pad', x + w / 2 - 0.42, y - h / 2, 0.42, h);
    const dir = SB_LABEL[sb.id] || (v ? 'b' : 'a');
    let lbl;
    if (dir === 's') lbl = T(x + w / 2 + 0.5, y, sb.id, 0.66, 'sb-t', 'start');
    else if (v) lbl = dir === 'a' ? T(x, y - h / 2 - 0.35, sb.id, 0.66, 'sb-t', 'start', -90) : T(x, y + h / 2 + 0.35, sb.id, 0.66, 'sb-t', 'end', -90);
    else lbl = T(x, y + (dir === 'a' ? -1 : 1) * (h / 2 + 0.6), sb.id, 0.66, 'sb-t', 'middle');
    return '<g class="node k-sb" data-id="' + sb.id + '"><g class="art">' + art + '</g>' + rect('halo', x - w / 2 - 0.3, y - h / 2 - 0.3, w + 0.6, h + 0.6, '.25') +
      '<g class="lod1">' + lbl + '</g>' + rect('hit', x - w / 2 - 0.25, y - h / 2 - 0.25, w + 0.5, h + 0.5) + '</g>';
  }

  function partSVG(p, P) {
    const x = p.x, y = p.y, w = p.w, h = p.h, x0 = x - w / 2, y0 = y - h / 2;
    P[p.id] = [x, y];
    let a = '';
    switch (p.shape) {
      case 'qfp':
        a = rect('ic', x0, y0, w, h, '.35') + circ('ic-dot', x0 + 1, y0 + h - 1, 0.32) +
          T(x, y - 1.3, 'STM32G474', 1.2, 'ic-t', 'middle') + T(x, y + 0.4, 'RET6', 1.0, 'ic-t', 'middle') + T(x, y + 2.3, 'U13', 0.8, 'ic-t', 'middle');
        break;
      case 'bga':
        a = rect('ic', x0, y0, w, h, '.25') + circ('ic-dot', x0 + 0.9, y0 + 0.9, 0.28) +
          T(x, y - 1.2, 'STM32F723', 1.15, 'ic-t', 'middle') + T(x, y + 0.5, 'ST-LINK/V3E', 0.9, 'ic-t', 'middle') + T(x, y + 2.3, 'U5', 0.8, 'ic-t', 'middle');
        break;
      case 'sot223':
        a = rect('metal', x0 + w, y - 1.55, 1.9, 3.1, '.15');
        [-2.35, 0, 2.35].forEach(d => { a += rect('metal', x0 - 2.0, y + d - 0.42, 2.0, 0.84, '.1'); });
        a += rect('ic', x0, y0, w, h, '.2');
        break;
      case 'sot23':
        [-0.95, 0, 0.95].forEach(d => { a += rect('metal', x + d - 0.2, y0 + h - 0.05, 0.4, 0.55); });
        [-0.95, 0.95].forEach(d => { a += rect('metal', x + d - 0.2, y0 - 0.5, 0.4, 0.55); });
        a += rect('ic', x0, y0, w, h, '.12');
        break;
      case 'sot23s':
        [-0.75, 0.75].forEach(d => { a += rect('metal', x0 - 0.5, y + d - 0.2, 0.55, 0.4); });
        a += rect('metal', x0 + w - 0.05, y - 0.2, 0.55, 0.4) + rect('ic', x0, y0, w, h, '.12');
        break;
      case 'dfn':
        a = rect('ic', x0, y0, w, h, '.15') + circ('ic-dot', x0 + 0.5, y0 + 0.5, 0.18);
        break;
      case 'xtal':
        a = rect('metal', x0, y0, w, h, '.2') + rect('metal-hi', x0 + 0.25, y0 + 0.25, w - 0.5, h - 0.5, '.12');
        break;
      case 'led': {
        a = rect('led-body', x0, y0, w, h, '.1');
        if (p.color === 'bi') a += rect('led-red', x0 + 0.35, y0 + 0.4, w - 0.7, h / 2 - 0.5, '.2') + rect('led-green', x0 + 0.35, y + 0.1, w - 0.7, h / 2 - 0.5, '.2');
        else a += rect('led-' + p.color, x0 + 0.15, y0 + 0.15, w - 0.3, h - 0.3, '.1');
        break;
      }
      case 'button':
        a = rect('metal', x0 - 1.6, y - 2.4, 1.7, 0.9) + rect('metal', x0 - 1.6, y + 1.5, 1.7, 0.9) + rect('metal', x0 + w - 0.1, y - 2.4, 1.7, 0.9) + rect('metal', x0 + w - 0.1, y + 1.5, 1.7, 0.9) +
          rect('metal', x0, y0, w, h, '.5') + rect('metal-hi', x0 + 0.35, y0 + 0.35, w - 0.7, h - 0.7, '.35');
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(d => { a += circ('ic', x + d[0] * 2.3, y + d[1] * 2.3, 0.38); });
        a += circ('cap-' + p.color, x, y, 1.8);
        break;
      case 'usb':
        a = rect('metal', x0, y0, w, h, '.4') + rect('metal-hi', x0 + 0.5, y0 + 0.5, w - 1, h - 1.6, '.3') + rect('usb-slot', x0 + 1.1, y0 + 0.9, w - 2.2, 1.5, '.3');
        break;
      default:
        a = rect('ic', x0, y0, w, h, '.12');
    }
    return '<g class="node k-part" data-id="' + p.id + '"><g class="art">' + a + '</g>' + rect('halo', x0 - 0.3, y0 - 0.3, w + 0.6, h + 0.6, '.4') + rect('hit', x0 - 0.2, y0 - 0.2, w + 0.4, h + 0.4) + '</g>';
  }

  function mcuPinsSVG(P) {
    const cx = 32.45, cy = 58.5;
    let s = '';
    N.mcuPins.forEach(p => {
      const k = p.pos - 1, sd = Math.floor(k / 16), i = k % 16;
      let x, y, w, h, lx, ly, rot = 0, anchor, hx, hy, hw, hh;
      if (sd === 0) { x = cx - 3.75 + 0.5 * i; y = cy + 5.5; w = 0.26; h = 1; lx = x; ly = cy + 6.3; rot = -90; anchor = 'end'; hx = x - 0.25; hy = cy + 5; hw = 0.5; hh = 2.2; }
      else if (sd === 1) { y = cy + 3.75 - 0.5 * i; x = cx + 5.5; w = 1; h = 0.26; lx = cx + 6.3; ly = y; anchor = 'start'; hx = cx + 5; hy = y - 0.25; hw = 2.2; hh = 0.5; }
      else if (sd === 2) { x = cx + 3.75 - 0.5 * i; y = cy - 5.5; w = 0.26; h = 1; lx = x; ly = cy - 6.3; rot = -90; anchor = 'start'; hx = x - 0.25; hy = cy - 7.2; hw = 0.5; hh = 2.2; }
      else { y = cy - 3.75 + 0.5 * i; x = cx - 5.5; w = 1; h = 0.26; lx = cx - 6.3; ly = y; anchor = 'end'; hx = cx - 7.2; hy = y - 0.25; hw = 2.2; hh = 0.5; }
      const net = mcuNet(p), id = 'U13.' + p.pos;
      P[id] = [x, y];
      s += '<g class="node k-mcupin c-' + netCat(net) + '" data-id="' + id + '" data-net="' + net + '">' +
        '<g class="art">' + rect('lead', x - w / 2, y - h / 2, w, h) + '</g>' +
        rect('ring', x - w / 2 - 0.05, y - h / 2 - 0.05, w + 0.1, h + 0.1) + rect('halo', hx, hy, hw, hh, '.12') +
        '<g class="lod2">' + T(lx, ly, p.id, 0.34, 'mcu-t', anchor, rot) + '</g>' + rect('hit', hx, hy, hw, hh) + '</g>';
    });
    return s;
  }

  /* silkscreen captions on the top side: x, y, text, size, anchor */
  const TOP_SILK = [
    [39.3, 2.3, 'CN1 USB', 0.95, 'start'], [46.9, 2.5, 'LD4', 0.8, 'middle'], [46.9, 6.4, 'OC', 0.8, 'middle'],
    [58.5, 2.6, 'LD1', 0.8, 'middle'], [60.4, 5.2, 'COM', 0.8, 'start'], [62.9, 12.7, 'LD3 5V_PWR', 0.8, 'start'],
    [54.9, 14.1, 'JP5', 0.95, 'end'], [60.75, 14.1, '5V_CHGR', 0.8, 'start'], [60.75, 16.64, 'E5V', 0.8, 'start'],
    [60.75, 19.18, '5V_VIN', 0.8, 'start'], [60.75, 21.72, '5V_STLK', 0.8, 'start'], [57.8, 23.9, '5V_SEL', 0.8, 'middle'],
    [45.9, 10.9, 'U4', 0.8, 'end'], [43.9, 20.6, 'U7', 0.8, 'end'], [51.0, 20.0, 'D1-3', 0.75, 'start'],
    [66.75, 1.7, 'CN11', 0.85, 'middle'], [66.75, 8.6, 'GND', 0.8, 'middle'], [3.25, 1.7, 'CN12', 0.85, 'middle'], [3.25, 8.6, 'GND', 0.8, 'middle'],
    [14.94, 4.8, 'CN2', 0.85, 'middle'], [26.03, 4.8, 'JP1 STLK RST', 0.8, 'middle'],
    [10.4, 9.7, 'CN4', 0.9, 'middle'], [10.4, 23.9, 'DEBUG', 0.95, 'middle'], [18.2, 12.8, 'U6', 0.75, 'middle'], [36.9, 8.4, 'U2', 0.75, 'start'],
    [31.5, 23.3, 'X1', 0.8, 'start'], [26.8, 34.1, 'B1 USER', 1.0, 'middle'], [43.2, 34.1, 'B2 RESET', 1.0, 'middle'], [36.2, 33.0, 'LD2', 0.8, 'middle'],
    [12.7, 32.5, 'JP3', 0.85, 'start'], [12.7, 34.0, 'RST', 0.8, 'start'], [22.8, 35.5, 'U11', 0.85, 'middle'], [30.6, 38.5, 'U12', 0.85, 'end'],
    [34.37, 43.7, 'JP6 IDD', 0.9, 'middle'], [42.4, 43.7, 'JP8 VREF', 0.9, 'middle'], [47.6, 36.2, 'Q1', 0.75, 'middle'],
    [19.9, 58.7, 'JP7', 0.85, 'start'], [19.9, 60.3, 'BOOT0', 0.8, 'start'],
    [28.0, 70.6, 'X2 32.768k', 0.75, 'middle'], [34.6, 70.6, 'X3 24M', 0.75, 'middle'], [46.3, 63.6, 'U14', 0.8, 'middle'], [50.6, 60.1, 'Q2', 0.75, 'middle'],
    [4.52, 29.5, 'CN7', 0.95, 'middle'], [65.48, 29.5, 'CN10', 0.95, 'middle'], [12.5, 39.8, 'CN6', 0.9, 'start'], [12.5, 62.3, 'CN8', 0.9, 'start'],
    [57.4, 30.8, 'CN5', 0.9, 'end'], [60.55, 57.65, 'CN9', 0.8, 'start'],
  ];
  /* captions on the bottom side, in top-view coordinates (they are mirrored when drawn) */
  const BOTTOM_SILK = [
    [4.52, 29.5, 'CN7', 0.95], [65.48, 29.5, 'CN10', 0.95], [10.87, 39.6, 'CN6', 0.9], [10.87, 62.3, 'CN8', 0.9], [59.13, 57.65, 'CN9', 0.8],
    [26.03, 4.9, 'JP1', 0.85], [14.94, 4.9, 'CN2', 0.85], [57.8, 24.0, 'JP5', 0.9], [10.87, 36.6, 'JP3', 0.85], [34.37, 39.3, 'JP6', 0.9], [42.4, 39.3, 'JP8', 0.9],
    [18.2, 56.4, 'JP7', 0.85], [3.25, 8.6, 'CN12', 0.8], [66.75, 8.6, 'CN11', 0.8],
  ];
  const GHOSTS = [['U13', 27.45, 53.5, 10, 10], ['U5', 24.65, 9.1, 10, 10], ['B1', 23.8, 26.6, 6, 6], ['B2', 40.2, 26.6, 6, 6], ['CN1', 31.15, -1, 7.6, 5.6]];

  function viewSVG(side) {
    const mir = side === 'bottom';
    const X = x => (mir ? B.w - x : x);
    const P = POS[side];
    let s = '<g class="view view-' + side + '" data-side="' + side + '"' + (mir ? ' style="display:none"' : '') + '>';
    s += '<polygon class="pcb" points="' + B.outline.map(p => num(X(p[0])) + ',' + num(p[1])).join(' ') + '"/>';
    const ph = mir ? B.photoBottom : B.photoTop;
    s += '<image class="photo" href="' + ph.href + '" x="' + ph.x + '" y="' + ph.y + '" width="' + ph.w + '" height="' + ph.h + '" preserveAspectRatio="none"/>';
    B.holes.forEach(h => { s += circ('hole art', X(h[0]), h[1], 1.6); });

    s += '<g class="silk">';
    if (!mir) {
      TOP_SILK.forEach(t => { s += T(t[0], t[1], t[2], t[3], '', t[4]); });
      s += '</g><g class="art">' + rect('sticker', 30.3, 73.0, 16.6, 3.2, '.2') + T(38.6, 74.6, 'NUCLEO-G474RE', 1.15, 'sticker-t', 'middle') +
        T(21.6, 81.3, 'MB1367', 1.0, 'deco', 'middle') + T(29.6, 47.6, 'www.st.com/stm32nucleo', 0.85, 'deco', 'middle');
    } else {
      BOTTOM_SILK.forEach(t => { s += T(X(t[0]), t[1], t[2], t[3], '', 'middle'); });
      s += '</g><g class="art">';
      GHOSTS.forEach(g => { s += rect('ghost', X(g[1] + g[3]), g[2], g[3], g[4], '.3') + T(X(g[1] + g[3]) + 0.5, g[2] + 0.9, g[0] + ', top side', 0.75, 'ghost-t', 'start'); });
      s += T(X(35), 78.6, 'BOTTOM SIDE', 1.0, 'deco', 'middle');
    }
    s += '</g>';

    if (!mir) {
      N.parts.forEach(p => { s += partSVG(p, P); });
      s += mcuPinsSVG(P);
    }
    Object.keys(N.jumpers).forEach(id => { s += jumperSVG(id, side, X, P); });
    Object.keys(N.connectors).forEach(cid => { s += connSVG(cid, side, X, P); });
    if (mir) sbById.forEach(sb => { s += sbSVG(sb, X, P); });
    s += '<g class="chips">' + chipsSVG('CN7', X) + chipsSVG('CN10', X) + '</g>';
    s += '<g class="links"></g></g>';
    return s;
  }

  /* ====================================================================== view: pan and zoom */

  const svg = $('#svg'), vp = $('#viewport'), stage = $('#stage');
  const view = { k: 8, x: 0, y: 0 };
  const K_MIN = 1.5, K_MAX = 240;
  let kFit = 8, anim = 0;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = { side: 'top', ref: 'home', sel: null, netHi: null, hl: null, tab: 'overview', stack: [], isFit: true };

  function applyView() {
    vp.setAttribute('transform', 'translate(' + view.x.toFixed(2) + ' ' + view.y.toFixed(2) + ') scale(' + view.k.toFixed(4) + ')');
    svg.classList.toggle('z1', view.k >= 11);
    svg.classList.toggle('z2', view.k >= 20);
    $('#z-val').textContent = Math.round(view.k / kFit * 100) + '%';
    let len = 50;
    [1, 2, 5, 10, 20, 50].some(l => { len = l; return l * view.k >= 56; });
    $('#scale-line').style.width = Math.round(len * view.k) + 'px';
    $('#scale-text').textContent = len + ' mm';
  }
  function homeBounds() {
    const wide = stage.clientWidth >= 760 && !svg.classList.contains('labels-off');
    return wide ? [-31.5, -4.5, 133, 91] : [-2.5, -4.5, 75, 91];
  }
  function fitTarget() {
    const W = stage.clientWidth, H = stage.clientHeight, b = homeBounds();
    const top = 48, bottom = 54, pad = 12;
    const k = Math.max(K_MIN, Math.min((W - 2 * pad) / b[2], (H - top - bottom) / b[3]));
    return { k, x: (W - b[2] * k) / 2 - b[0] * k, y: top + (H - top - bottom - b[3] * k) / 2 - b[1] * k };
  }
  function animateTo(t, ms) {
    cancelAnimationFrame(anim);
    if (reducedMotion || !ms) { view.k = t.k; view.x = t.x; view.y = t.y; applyView(); return; }
    const s = { k: view.k, x: view.x, y: view.y }, t0 = performance.now();
    const step = now => {
      const u = clamp((now - t0) / ms, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      view.k = s.k * Math.pow(t.k / s.k, e); view.x = s.x + (t.x - s.x) * e; view.y = s.y + (t.y - s.y) * e;
      applyView();
      if (u < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function fit(ms) { const t = fitTarget(); kFit = t.k; state.isFit = true; animateTo(t, ms); }
  function zoomTo(k2, cx, cy, ms) {
    k2 = clamp(k2, K_MIN, K_MAX);
    const t = { k: k2, x: cx - (cx - view.x) * (k2 / view.k), y: cy - (cy - view.y) * (k2 / view.k) };
    state.isFit = false;
    animateTo(t, ms);
  }
  function zoomBy(f, ms) { zoomTo(view.k * f, stage.clientWidth / 2, stage.clientHeight / 2, ms); }
  function locate(id) {
    const n = nodes.get(id), p = POS[state.side][id];
    if (!n || !p) return;
    const want = n.kind === 'mcupin' ? 36 : n.kind === 'sb' ? 22 : n.kind === 'pin' && n.c.kind === 'debug' ? 30 : 13;
    const k = clamp(Math.max(view.k, want), K_MIN, K_MAX);
    state.isFit = false;
    animateTo({ k, x: stage.clientWidth / 2 - p[0] * k, y: stage.clientHeight / 2 - p[1] * k }, 320);
  }

  /* ====================================================================== highlight and selection */

  const elsById = new Map(), elsByNet = new Map();
  let hoverKey = null, hoverEls = [], marked = [];

  function setHover(id, net) {
    const key = id || (net ? 'net:' + net : null);
    if (key === hoverKey) return;
    hoverEls.forEach(el => el.classList.remove('hov'));
    hoverEls = []; hoverKey = key;
    if (!key) return;
    let els = [];
    if (id) {
      els = (elsById.get(id) || []).slice();
      const n = nodes.get(id);
      if (n && (n.kind === 'pin' || n.kind === 'mcupin') && n.net !== 'NC') els = els.concat(elsByNet.get(n.net) || []);
    } else els = (elsByNet.get(net) || []).slice();
    els.forEach(el => el.classList.add('hov'));
    hoverEls = els;
  }

  function linkedOf(id) {
    const n = nodes.get(id), lnk = new Set(), alt = new Set();
    if (!n) return { lnk, alt };
    if (n.kind === 'pin' || n.kind === 'mcupin') {
      if (n.net !== 'NC') {
        (members.get(n.net) || []).forEach(i => lnk.add(i));
        (altMembers.get(n.net) || []).forEach(i => alt.add(i));
        (NET_PARTS[n.net] || []).forEach(i => lnk.add(i));
        const key = n.net === 'NRST' ? 'PG10' : n.net;
        (sbOfNet.get(key) || []).forEach(i => lnk.add(i));
      }
      (n.o.alt || []).forEach(a => alt.add(a[1]));
    } else {
      (n.rel || []).forEach(r => { if (nodes.has(r)) lnk.add(r); });
      if (n.kind === 'sb') (N.sbSignals[id] || []).forEach(sig => { const p = gpio.get(sig); if (p) lnk.add('U13.' + p.pos); });
      if (n.kind === 'conn') n.c.pins.forEach(([pn]) => lnk.add(id + '.' + pn));
    }
    lnk.delete(id); alt.delete(id);
    return { lnk, alt };
  }

  function applySelection() {
    marked.forEach(m => m[0].classList.remove(m[1]));
    marked = [];
    const mark = (els, cls) => (els || []).forEach(el => { el.classList.add(cls); marked.push([el, cls]); });
    $$('.links').forEach(g => { g.innerHTML = ''; });
    const id = state.sel;
    if (!id) {
      if (state.netHi) mark(elsByNet.get(state.netHi), 'lnk');
      return;
    }
    mark(elsById.get(id), 'sel');
    const L = linkedOf(id);
    L.lnk.forEach(i => mark(elsById.get(i), 'lnk'));
    L.alt.forEach(i => { if (!L.lnk.has(i)) mark(elsById.get(i), 'alt'); });
    const n = nodes.get(id), P = POS[state.side], a = P[id];
    if (!a || n.kind === 'conn') return;
    const ids = Array.from(L.lnk).filter(i => P[i]);
    if (ids.length > 12) return;
    const path = (b, cls) => {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      return '<path class="' + cls + '" d="M' + num(a[0]) + ' ' + num(a[1]) + 'Q' + num((a[0] + b[0]) / 2 - dy * 0.12) + ' ' + num((a[1] + b[1]) / 2 + dx * 0.12) + ' ' + num(b[0]) + ' ' + num(b[1]) + '"/>';
    };
    let s = '';
    ids.forEach(i => { s += path(P[i], ''); });
    Array.from(L.alt).filter(i => P[i] && !L.lnk.has(i)).forEach(i => { s += path(P[i], 'alt'); });
    const g = $('.view-' + state.side + ' .links');
    if (g) g.innerHTML = s;
  }

  function shortTag(labels, room) {
    if (!labels.length) return '';
    let t = labels[0];
    const more = labels.length > 1 ? ' +' + (labels.length - 1) : '';
    if (t.length + more.length > room) t = t.slice(0, Math.max(1, room - more.length - 1)) + '…';
    return t + more;
  }
  function applyHighlight() {
    $$('#scene .match').forEach(el => el.classList.remove('match'));
    $$('#scene .chip').forEach(el => { const t = el.querySelector('.chip-tag'); if (t) t.textContent = el.dataset.tag || ''; });
    svg.classList.toggle('filtering', !!state.hl);
    if (state.hl) state.hl.map.forEach((labels, net) => {
      (elsByNet.get(net) || []).forEach(el => {
        el.classList.add('match');
        if (el.classList.contains('chip') && labels.length) {
          const t = el.querySelector('.chip-tag');
          if (t) t.textContent = shortTag(labels, Math.floor((8.6 - netLabel(net).length * 0.84) / 0.6));
        }
      });
    });
    renderFilterBar();
  }
  function setHighlight(hl) { state.hl = hl; applyHighlight(); }

  function setSide(side) {
    if (state.side === side) return;
    state.side = side;
    $$('#scene .view').forEach(g => { g.style.display = g.dataset.side === side ? '' : 'none'; });
    ['top', 'bottom'].forEach(sd => { const b = $('#side-' + sd); b.classList.toggle('is-on', sd === side); b.setAttribute('aria-pressed', sd === side); });
    applySelection();
  }

  /* ====================================================================== text helpers for the panel */

  function refLabel(id) {
    const m = /^(CN\d+)\.(\d+)$/.exec(id);
    if (m) return m[1] + ' pin ' + m[2];
    const u = /^U13\.(\d+)$/.exec(id);
    if (u) return 'U13 pin ' + u[1];
    if (id.indexOf('rail:') === 0) return netLabel(id.slice(5));
    if (id.indexOf('guide:') === 0) { const g = N.guides.find(x => x.id === id.slice(6)); return g ? g.title : id; }
    if (id.indexOf(':') > 0) return id.slice(id.indexOf(':') + 1);
    return id;
  }
  const refBtn = (id, label) => '<button type="button" class="ref" data-ref="' + esc(id) + '">' + (label || esc(refLabel(id))) + '</button>';
  function rich(s, noRefs) {
    return esc(s)
      .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, id, label) => (noRefs ? (label || esc(refLabel(id))) : refBtn(id, label)))
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }
  const plain = s => rich(s, true);
  const sec = (title, inner) => '<section class="sec"><h3>' + esc(title) + '</h3>' + inner + '</section>';
  const kv = rows => '<dl class="kv">' + rows.map(r => '<div><dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd></div>').join('') + '</dl>';
  const paras = list => (list || []).map(t => '<p>' + rich(t) + '</p>').join('');
  const callout = (t, kind) => '<p class="callout ' + (kind || 'note') + '">' + (kind === 'warn' ? '<b class="lbl">Caution</b>' : '') + rich(t) + '</p>';
  const srcList = list => (list && list.length ? sec('Sources', '<ul class="src">' + list.map(x => '<li>' + esc(expandSrc(x)) + '</li>').join('') + '</ul>') : '');
  function expandSrc(x) {
    return x.replace(/^(UM|DS|SCH|RM|DB)\b/, (m, k) => ({ UM: 'UM2505 Rev 7', DS: 'DS12288 Rev 6', SCH: 'MB1367-C04 schematic', RM: 'RM0440', DB: 'STM32CubeMX pin database' }[k]));
  }
  function row(ref, idText, main, sub, tag, cat) {
    return '<li><button type="button" class="row" data-ref="' + esc(ref) + '"><span class="r-id">' + (cat ? '<i class="dot c-' + cat + '"></i>' : '') + esc(idText) + '</span>' +
      '<span class="r-main">' + main + (sub ? '<span class="r-sub">' + sub + '</span>' : '') + '</span><span class="r-tag">' + (tag || '') + '</span></button></li>';
  }
  const list = rows => '<ul class="list">' + rows.join('') + '</ul>';
  const code = (text) => '<div class="codeblock"><pre>' + esc(text) + '</pre><button type="button" class="copy" data-copy="' + esc(text) + '">Copy</button></div>';
  const stateBadge = def => '<span class="state ' + (def === 'ON' ? 'on' : 'off') + '">' + (def === 'ON' ? 'closed' : 'open') + '</span>';

  function whereShort(net) {
    const out = [];
    (members.get(net) || []).forEach(id => {
      const n = nodes.get(id);
      if (n.kind !== 'pin' || n.o.open || n.c.kind === 'debug') return;
      if (n.o.ard) out.unshift(n.o.ard); else out.push(n.cid + '-' + n.n);
    });
    return out.length ? out.join(', ') : 'no header pin by default';
  }
  const STATUS = { free: ['free', 'ok'], shared: ['shared', 'warn'], board: ['used by the board', 'no'] };

  /* ====================================================================== page: a GPIO signal */

  function structInfo(st) {
    const base = st.split('_')[0], opt = st.split('_')[1] || '';
    const o = { opts: [] };
    if (base === 'FT') {
      o.tolerant = true;
      o.tol = '5 V tolerant';
      o.vin = opt.indexOf('c') >= 0 ? 'up to 5.0 V in operation (absolute maximum 5.5 V)' : 'up to min(VDD, VDDA) + 3.6 V, capped at 5.5 V, in operation. The absolute maximum is min(VDD, VDDA) + 4.0 V. Above VDD + 0.3 V the internal pull-up and pull-down must be off.';
    } else if (base === 'TT') {
      o.tolerant = false;
      o.tol = '3.6 V tolerant only';
      o.vin = 'up to VDD + 0.3 V in operation, about 3.6 V on this board (absolute maximum 4.0 V). Not 5 V tolerant.';
    } else {
      o.tolerant = false;
      o.tol = 'reset pin';
      o.vin = 'up to VDD + 0.3 V as NRST. It becomes 5 V tolerant only when option bytes turn it into the PG10 GPIO.';
    }
    if (opt.indexOf('a') >= 0) o.opts.push('<b class="mono">_a</b> analog switch function, supplied by VDDA');
    if (opt.indexOf('f') >= 0) o.opts.push('<b class="mono">_f</b> I2C Fm+ capable: sinks 20 mA at 0.4 V');
    if (opt.indexOf('u') >= 0) o.opts.push('<b class="mono">_u</b> USB function');
    if (opt.indexOf('c') >= 0) o.opts.push('<b class="mono">_c</b> USB Type-C power delivery capable');
    if (opt.indexOf('d') >= 0) o.opts.push('<b class="mono">_d</b> USB Type-C dead-battery function');
    return o;
  }
  const RESET_STATE = {
    PA13: 'Debug function SWDIO / JTMS, internal pull-up on',
    PA14: 'Debug function SWCLK / JTCK, internal pull-down on',
    PA15: 'Debug function JTDI, internal pull-up on',
    PB3: 'Debug function JTDO / SWO',
    PB4: 'Debug function NJTRST, internal pull-up on',
    PG10: 'Reset input NRST with its internal pull-up',
    PB8: 'Sampled as BOOT0 while reset is released (unless option bit nSWBOOT0 is 0), then analog mode',
  };

  function signalSections(id) {
    const p = gpio.get(id), g = N.gpio[id] || {}, st = structInfo(p.st);
    const port = id[1], bit = +id.slice(2);
    const backup = /^PC1[345]$/.test(id);
    let s = '';

    const stt = STATUS[g.status || 'free'];
    s += '<div class="badges">' +
      '<span class="badge"><i class="dot c-' + netCat(id) + '"></i>LQFP64 pin ' + p.pos + '</span>' +
      (ardOf[id] ? '<span class="badge">Arduino ' + ardOf[id] + '</span>' : '') +
      '<span class="badge">' + esc(p.st) + '</span>' +
      (p.st === 'NRST' ? '' : '<span class="badge ' + (st.tolerant ? 'ok' : 'no') + '">' + (st.tolerant ? '5 V tolerant' : '3.6 V max') + '</span>') +
      '<span class="badge ' + stt[1] + '">' + stt[0] + '</span></div>';

    if (g.warn) s += '<div class="sec">' + g.warn.map(w => callout(w, 'warn')).join('') + '</div>';
    if (g.notes) s += sec('On this board', paras(g.notes));

    /* where */
    const rows = [];
    const key = id === 'PG10' ? 'NRST' : id;
    (members.get(key) || []).forEach(nid => {
      const n = nodes.get(nid);
      if (n.kind === 'pin') {
        rows.push(row(nid, n.cid + '-' + n.n, (n.o.ard ? '<b>Arduino ' + n.o.ard + '</b>, ' : '') + esc(n.c.title), n.o.label && n.o.label !== id ? esc(n.o.label) : '',
          n.o.open ? 'open, fit ' + n.o.via : (n.o.via ? 'via ' + n.o.via : ''), netCat(key)));
      } else rows.push(row(nid, 'U13-' + n.p.pos, 'STM32G474 package pin', esc(n.p.name), '', netCat(key)));
    });
    (altMembers.get(id) || []).forEach(nid => {
      const n = nodes.get(nid), a = n.o.alt.find(x => x[0] === id);
      rows.push(row(nid, n.cid + '-' + n.n, (n.o.ard ? '<b>Arduino ' + n.o.ard + '</b>, ' : '') + esc(n.c.title), 'not connected by default', 'fit ' + a[1], 'nc'));
    });
    (NET_PARTS[key] || []).forEach(pid => {
      const n = nodes.get(pid);
      rows.push(row(pid, pid, esc(n.kind === 'part' ? n.part.title : n.jp.title), n.kind === 'part' ? esc(n.part.sub) : 'jumper', ''));
    });
    s += sec('Where to find it', list(rows));

    const sbs = sbOfNet.get(id) || [];
    if (sbs.length) {
      s += sec('Solder bridges on this pin', list(sbs.slice().sort(natural).map(sid => {
        const sb = sbById.get(sid);
        return row(sid, sid, esc(sb.ctl), esc(sb.def === 'ON' ? sb.on : sb.off), stateBadge(sb.def));
      })));
    }

    /* alternate functions */
    const typ = TYPICAL[id] || [];
    let af = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>AF</th><th>Signal</th><th>HAL constant</th></tr></thead><tbody>';
    Object.keys(p.af).map(Number).sort((a, b) => a - b).forEach(n => {
      const l = p.af[n];
      const isTyp = l.some(e => typ.indexOf(e[0]) >= 0);
      af += '<tr' + (isTyp ? ' class="is-def"' : '') + '><td class="num">AF' + n + '</td><td>' +
        l.map(e => '<button type="button" class="ref" data-ref="fn:' + esc(e[0]) + '">' + esc(e[0]) + '</button>').join('<br>') + '</td><td class="macro">' +
        Array.from(new Set(l.map(e => e[1]))).map(esc).join('<br>') + '</td></tr>';
    });
    af += '</tbody></table></div><p class="small muted" style="margin-top:8px">Selected with the GPIO' + port + '_AFR' + (bit < 8 ? 'L' : 'H') + ' register, pin mode "alternate function".' + (typ.length ? ' Shaded rows are what this board uses the pin for.' : '') + '</p>';
    s += sec('Alternate functions', af);

    const fnChips = l => '<div class="fnlist">' + l.map(x => '<button type="button" class="fn' + (typ.indexOf(x) >= 0 ? ' is-typ' : '') + '" data-ref="fn:' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div>';
    if (p.an) s += sec('Analog functions', fnChips(p.an) + '<p class="small muted" style="margin-top:8px">Enabled from the peripheral itself, with the pin in analog mode.</p>');
    if (p.sy) s += sec('System functions', fnChips(p.sy));
    if (p.tr) s += sec('Trigger inputs', fnChips(p.tr) + '<p class="small muted" style="margin-top:8px">This pin can start ADC or DAC conversions through its external interrupt line.</p>');

    /* electrical */
    const drive = backup ? 'Weak: 3 mA at most, 2 MHz, 30 pF. It must not source current into a load.'
      : (p.st.indexOf('_c') > 0 ? '2 mA at a 0.4 V drop.' : '8 mA at a 0.4 V drop, 20 mA at a 1.3 V drop (VDD at least 2.7 V).') + ' Absolute limits: 20 mA per pin, 100 mA for all I/Os together.';
    const el = [
      ['I/O structure', '<b class="mono">' + esc(p.st) + '</b>, ' + st.tol + (st.opts.length ? '<br><span class="small">' + st.opts.join('<br>') + '</span>' : '')],
      ['Input voltage', st.vin],
      ['Logic levels', 'low below 0.3 x VDD (0.99 V at 3.3 V), high above 0.7 x VDD (2.31 V), about 200 mV of hysteresis'],
      ['Output drive', drive],
      ['Pull resistors', 'internal pull-up or pull-down, 25 / 40 / 55 kΩ (min / typ / max)'],
      ['Pin capacitance', '5 pF typical'],
      ['After reset', RESET_STATE[id] || 'High impedance: the mode register resets to analog mode on the STM32G4'],
      ['Interrupt line', 'EXTI' + bit + ', handler <code>' + (bit < 5 ? 'EXTI' + bit + '_IRQHandler' : bit < 10 ? 'EXTI9_5_IRQHandler' : 'EXTI15_10_IRQHandler') + '</code>. Bit ' + bit + ' of only one port can use the line at a time.'],
    ];
    s += sec('Electrical', kv(el));

    /* names and code */
    const lo = port.toLowerCase();
    const names = [
      ['HAL', '<code>GPIO' + port + '</code>, <code>GPIO_PIN_' + bit + '</code>'],
      ['Clock enable', '<code>__HAL_RCC_GPIO' + port + '_CLK_ENABLE()</code>'],
      ['LL', '<code>LL_GPIO_PIN_' + bit + '</code>'],
      ['Registers', '<code>GPIO' + port + '->MODER</code> bits ' + (2 * bit + 1) + ':' + (2 * bit) + ', <code>GPIO' + port + '->AFR[' + (bit < 8 ? 0 : 1) + ']</code> bits ' + (4 * (bit % 8) + 3) + ':' + (4 * (bit % 8))],
      ['Arduino core', '<code>' + id + '</code>' + (ardOf[id] ? ' or <code>' + ardOf[id] + '</code>' : '')],
      ['Mbed', '<code>' + id.slice(0, 2) + '_' + bit + '</code>'],
      ['Zephyr', '<code>&amp;gpio' + lo + ' ' + bit + '</code>'],
    ];
    s += sec('Names in code', kv(names));
    let pick = null;
    Object.keys(p.af).map(Number).sort((a, b) => a - b).forEach(n => p.af[n].forEach(e => { if (!pick && typ.indexOf(e[0]) >= 0) pick = e; }));
    if (!pick) Object.keys(p.af).map(Number).sort((a, b) => a - b).forEach(n => p.af[n].forEach(e => { if (!pick && e[0] !== 'EVENTOUT' && !/^SYS_/.test(e[0])) pick = e; }));
    const pre = '__HAL_RCC_GPIO' + port + '_CLK_ENABLE();\nGPIO_InitTypeDef io = {0};\nio.Pin   = GPIO_PIN_' + bit + ';\n';
    let ex = code('// ' + id + ' as a push-pull output\n' + pre + 'io.Mode  = GPIO_MODE_OUTPUT_PP;\nio.Pull  = GPIO_NOPULL;\nio.Speed = GPIO_SPEED_FREQ_LOW;\nHAL_GPIO_Init(GPIO' + port + ', &io);\nHAL_GPIO_WritePin(GPIO' + port + ', GPIO_PIN_' + bit + ', GPIO_PIN_SET);');
    if (pick) ex += code('// ' + id + ' as ' + pick[0] + '\n' + pre + 'io.Mode      = GPIO_MODE_AF_' + (/^I2C/.test(pick[0]) ? 'OD' : 'PP') + ';\nio.Pull      = GPIO_NOPULL;\nio.Speed     = GPIO_SPEED_FREQ_LOW;\nio.Alternate = ' + pick[1] + ';\nHAL_GPIO_Init(GPIO' + port + ', &io);');
    s += sec('HAL examples', ex);

    s += srcList(['UM Table 15, Table 16, Table 17', 'DS Table 12 (pin definition), Table 13 (alternate functions), Tables 14, 15, 17, 54, 55', 'DB', 'SCH sheets 3 and 5']);
    return s;
  }

  /* ====================================================================== page: rails */

  function railSections(net, withLocations) {
    const r = N.rails[net];
    if (!r) return '';
    let s = '';
    if (r.warn) s += '<div class="sec">' + r.warn.map(w => callout(w, 'warn')).join('') + '</div>';
    if (r.facts) s += sec('Key facts', kv([['Voltage', esc(r.volts)]].concat(r.facts.map(f => [f[0], rich(f[1])]))));
    else if (r.volts) s += sec('Key facts', kv([['Voltage', esc(r.volts)]]));
    s += sec('About this net', paras(r.body));
    if (withLocations !== false && net !== 'NC') {
      const rows = [];
      (members.get(net) || []).forEach(nid => {
        const n = nodes.get(nid);
        if (n.kind === 'pin') rows.push(row(nid, n.cid + '-' + n.n, esc(n.c.title), n.o.label && n.o.label !== netLabel(net) ? esc(n.o.label) : '', '', r.cat));
        else rows.push(row(nid, 'U13-' + n.p.pos, 'STM32G474 package pin', esc(n.p.name), '', r.cat));
      });
      (NET_PARTS[net] || []).forEach(pid => { const n = nodes.get(pid); rows.push(row(pid, pid, esc(n.kind === 'part' ? n.part.title : n.jp.title), '', '')); });
      if (rows.length) s += sec('Where to find it', list(rows));
    }
    s += srcList(r.src);
    return s;
  }

  /* ====================================================================== page: board elements */

  function pinPage(n) {
    const c = n.c, o = n.o, net = n.net, g = isGpio(net);
    const rows = [['Connector', refBtn(n.cid, esc(n.cid + ', ' + c.title))],
      ['Pin number', n.n + ' of ' + c.pins.length + (c.kind === 'morpho' ? (n.n % 2 ? ', odd column' : ', even column') : '')]];
    if (o.ard) rows.push(['Arduino name', '<b class="mono">' + o.ard + '</b>' + (o.fn ? ', marked ' + esc(o.fn) + ' on the board' : '')]);
    if (o.ardFn) rows.push(['Function in the manual', esc(o.ardFn)]);
    if (o.label && o.label !== netLabel(net)) rows.push(['Name in the manual', esc(o.label)]);
    rows.push(['Connected to', net === 'NC' ? 'nothing' : g ? 'MCU pin ' + refBtn('U13.' + gpio.get(net).pos, esc(gpio.get(net).name)) + ' (package pin ' + gpio.get(net).pos + ')' : refBtn('rail:' + net, esc(netLabel(net))) + ', ' + esc((N.rails[net] || {}).name || '')]);
    if (o.via) rows.push(['Through', refBtn(o.via) + ' ' + stateBadge(o.open ? 'OFF' : 'ON') + ' by default']);
    if (o.alt) rows.push(['Can also carry', o.alt.map(a => refBtn(a[0]) + ' when ' + refBtn(a[1]) + ' is fitted').join('<br>')]);
    rows.push(['Hardware', esc(c.part)]);
    rows.push(['Position', 'x ' + n.x.toFixed(2) + ' mm, y ' + n.y.toFixed(2) + ' mm from the top-left corner, top view']);
    let body = '';
    if (o.open) body += '<div class="sec">' + callout('This header pin is **not connected** in the default configuration: ' + '[[' + o.via + ']] is open because ' + net + ' is used by a crystal. Fit the bridge to bring ' + net + ' out here.', 'warn') + '</div>';
    if (o.note) body += '<div class="sec"><p>' + rich(o.note) + '</p></div>';
    body += sec('This header pin', kv(rows));
    body += g ? signalSections(net) : railSections(net);
    return {
      eyebrow: n.cid + ' · pin ' + n.n, title: (o.ard ? o.ard + ' · ' : '') + netLabel(net),
      sub: g ? netUse(net) : ((N.rails[net] || {}).name || ''), body, locate: true,
    };
  }

  function mcuPinPage(n) {
    const p = n.p, net = n.net;
    const edge = ['bottom', 'right', 'top', 'left'][Math.floor((p.pos - 1) / 16)];
    const rows = [['Package pin', p.pos + ' of 64, LQFP64'], ['Pin name', '<b class="mono">' + esc(p.name) + '</b>'],
      ['Pin type', p.io ? 'input / output' : 'supply'], ['Package edge', edge + ' edge as the board is drawn, 0.5 mm pitch'],
      ['Part', refBtn('U13', 'STM32G474RET6')]];
    let body = sec('This package pin', kv(rows));
    if (p.io) { body += signalSections(p.id); if (p.id === 'PG10') body += railSections('NRST', false); }
    else body += railSections(net);
    return { eyebrow: 'U13 · pin ' + p.pos, title: p.name, sub: p.io ? netUse(p.id) : ((N.rails[net] || {}).name || ''), body, locate: true };
  }

  function mcuDiagram() {
    const b0 = 104, b1 = 296, pitch = 11.2;
    let s = '<svg class="mcu-diag" viewBox="0 0 400 400" role="img" aria-label="STM32G474RET6 pinout, LQFP64">';
    s += '<rect class="body" x="' + b0 + '" y="' + b0 + '" width="192" height="192" rx="7"/><circle cx="' + (b0 + 16) + '" cy="' + (b1 - 16) + '" r="4.5" fill="#6c7482"/>';
    s += '<text class="body-t" x="200" y="194" text-anchor="middle">STM32G474RET6</text><text class="body-s" x="200" y="210" text-anchor="middle">LQFP64 · top view</text>';
    N.mcuPins.forEach(p => {
      const k = p.pos - 1, sd = Math.floor(k / 16), i = k % 16, net = mcuNet(p);
      let lead, name, numT, hit;
      if (sd === 0) { const x = b0 + 12 + pitch * i; lead = [x - 2.6, b1, 5.2, 9]; name = '<text class="d-name" transform="translate(' + (x + 3) + ' ' + (b1 + 13) + ') rotate(-90)" text-anchor="end">' + esc(p.id) + '</text>'; numT = '<text class="d-num" transform="translate(' + (x + 2.3) + ' ' + (b1 - 4) + ') rotate(-90)">' + p.pos + '</text>'; hit = [x - pitch / 2, b1, pitch, 100]; }
      else if (sd === 1) { const y = b1 - 12 - pitch * i; lead = [b1, y - 2.6, 9, 5.2]; name = '<text class="d-name" x="' + (b1 + 13) + '" y="' + (y + 3) + '">' + esc(p.id) + '</text>'; numT = '<text class="d-num" x="' + (b1 - 4) + '" y="' + (y + 2.3) + '" text-anchor="end">' + p.pos + '</text>'; hit = [b1, y - pitch / 2, 100, pitch]; }
      else if (sd === 2) { const x = b1 - 12 - pitch * i; lead = [x - 2.6, b0 - 9, 5.2, 9]; name = '<text class="d-name" transform="translate(' + (x + 3) + ' ' + (b0 - 13) + ') rotate(-90)">' + esc(p.id) + '</text>'; numT = '<text class="d-num" transform="translate(' + (x + 2.3) + ' ' + (b0 + 4) + ') rotate(-90)" text-anchor="end">' + p.pos + '</text>'; hit = [x - pitch / 2, b0 - 100, pitch, 100]; }
      else { const y = b0 + 12 + pitch * i; lead = [b0 - 9, y - 2.6, 9, 5.2]; name = '<text class="d-name" x="' + (b0 - 13) + '" y="' + (y + 3) + '" text-anchor="end">' + esc(p.id) + '</text>'; numT = '<text class="d-num" x="' + (b0 + 4) + '" y="' + (y + 2.3) + '">' + p.pos + '</text>'; hit = [b0 - 100, y - pitch / 2, 100, pitch]; }
      s += '<g class="d-pin c-' + netCat(net) + '" data-ref="U13.' + p.pos + '"><rect class="d-hit" x="' + num(hit[0]) + '" y="' + num(hit[1]) + '" width="' + num(hit[2]) + '" height="' + num(hit[3]) + '" rx="2"/>' +
        '<rect class="d-lead" x="' + num(lead[0]) + '" y="' + num(lead[1]) + '" width="' + lead[2] + '" height="' + lead[3] + '"/>' + name + numT + '<title>Pin ' + p.pos + ': ' + esc(p.name) + '</title></g>';
    });
    return s + '</svg>';
  }

  function partPage(n) {
    const p = n.part;
    let body = '';
    if (p.facts) body += sec('Key facts', kv(p.facts.map(f => [f[0], rich(f[1])])));
    body += sec('What it does', paras(p.body));
    if (p.mcuDiagram) {
      body += sec('Pinout', mcuDiagram() + '<p class="small muted" style="margin-top:8px">Same orientation as on the board. Click a pin for its details.</p>');
      body += sec('Peripherals in this package', periphChips());
    }
    if (p.code) body += sec('Example', code(p.code));
    const rel = (p.rel || []).filter(r => nodes.has(r));
    if (rel.length) body += sec('Related', list(rel.map(r => relRow(r))));
    body += srcList(p.src);
    return { eyebrow: p.id === p.title ? 'Part' : p.id, title: p.title, sub: p.sub, body, locate: true, text: p.title.length > 16 };
  }
  function relRow(id) {
    const n = nodes.get(id);
    if (n.kind === 'pin') return row(id, n.cid + '-' + n.n, '<b class="mono">' + esc((n.o.ard ? n.o.ard + ' · ' : '') + netLabel(n.net)) + '</b>', esc(n.c.title), '', netCat(n.net));
    if (n.kind === 'mcupin') return row(id, 'U13-' + n.p.pos, '<b class="mono">' + esc(n.p.name) + '</b>', 'MCU package pin', '', netCat(n.net));
    if (n.kind === 'part') return row(id, id, esc(n.part.title), esc(n.part.sub), '');
    if (n.kind === 'jumper') return row(id, id, esc(n.jp.title), 'default ' + esc(n.jp.def), '');
    if (n.kind === 'sb') return row(id, id, esc(n.sb.ctl), esc(n.sb.def === 'ON' ? n.sb.on : n.sb.off), stateBadge(n.sb.def));
    return row(id, id, esc(n.c.title), esc(n.c.part), '');
  }

  function jumperPage(n) {
    const j = n.jp;
    let t = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Position</th><th>Effect</th></tr></thead><tbody>';
    j.positions.forEach(p => { t += '<tr' + (p[1] ? ' class="is-def"' : '') + '><td class="num"><b>' + esc(p[0]) + '</b>' + (p[1] ? '<br>default' : '') + '</td><td>' + rich(p[2]) + '</td></tr>'; });
    t += '</tbody></table></div>';
    let body = '<div class="badges"><span class="badge">default ' + esc(j.def) + '</span><span class="badge">silkscreen ' + esc(j.silk) + '</span><span class="badge">' + j.pins.length + ' pins</span></div>';
    body += sec('Positions', t) + sec('What it is for', paras(j.body));
    const rel = (j.rel || []).filter(r => nodes.has(r));
    if (rel.length) body += sec('Related', list(rel.map(relRow)));
    body += srcList(j.src);
    return { eyebrow: 'Jumper', title: n.id, sub: j.title, body, locate: true };
  }

  function sbPage(n) {
    const sb = n.sb;
    let t = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>State</th><th>Effect</th></tr></thead><tbody>';
    [['ON', 'closed', sb.on], ['OFF', 'open', sb.off]].forEach(r => { t += '<tr' + (sb.def === r[0] ? ' class="is-def"' : '') + '><td class="num"><b>' + r[0] + '</b> (' + r[1] + ')' + (sb.def === r[0] ? '<br>default' : '') + '</td><td>' + esc(r[2]) + '</td></tr>'; });
    t += '</tbody></table></div>';
    let body = '<div class="badges"><span class="badge ' + (sb.def === 'ON' ? 'ok' : '') + '">default ' + sb.def + (sb.def === 'ON' ? ', closed' : ', open') + '</span><span class="badge">bottom side</span></div>';
    body += sec('States', t);
    if (sb.note) body += '<div class="sec">' + callout(sb.note) + '</div>';
    const sigs = (N.sbSignals[n.id] || []);
    const rel = sigs.map(sg => 'U13.' + gpio.get(sg).pos).concat(sb.rel.filter(r => nodes.has(r)));
    if (rel.length) body += sec('What it connects', list(rel.map(relRow)));
    body += sec('Working on it', paras([
      'All 41 solder bridges are on the bottom side of the board. Closed bridges carry a 0 Ω resistor (or a solder blob); open ones are two bare pads.',
      'Its place on this drawing is scaled from the photo in the manual and is approximate. Go by the label printed next to the pads on your board.',
    ]));
    body += srcList(['UM section 7.7, Table 12', 'UM Figure 5 (bottom layout)', 'SCH']);
    return { eyebrow: 'Solder bridge', title: n.id, sub: sb.ctl, body, locate: true };
  }

  function connPage(n) {
    const c = n.c;
    let body = '<div class="badges"><span class="badge">' + c.pins.length + ' pins</span><span class="badge">' + esc(c.part) + '</span></div>';
    body += sec('About', paras(c.body));
    body += sec('Pins', list(c.pins.map(([pn, net, o]) => {
      o = o || {};
      const name = (o.ard ? o.ard + ' · ' : '') + (o.label && !isGpio(net) ? o.label : netLabel(net));
      return row(n.id + '.' + pn, String(pn), '<b class="mono">' + esc(name) + '</b>', esc(o.label && isGpio(net) ? o.label + ', ' + netUse(net) : netUse(net)), o.open ? 'open' : (o.via || ''), netCat(net));
    })));
    body += srcList(c.src);
    return { eyebrow: 'Connector', title: n.id, sub: c.title, body, locate: true };
  }

  /* ====================================================================== pages without a board element */

  function railPage(net) {
    const r = N.rails[net];
    return { eyebrow: 'Net', title: netLabel(net), sub: r.name, body: railSections(net) };
  }

  function pinOptions(entries) {
    return entries.map(e => {
      const stt = STATUS[(N.gpio[e.pin] || {}).status || 'free'];
      return '<tr><td>' + refBtn(e.pin) + '</td><td class="num">' + (e.af == null ? 'analog' : 'AF' + e.af) + '</td><td>' + esc(whereShort(e.pin)) + '</td><td><span class="badge ' + stt[1] + '">' + stt[0] + '</span></td></tr>';
    }).join('');
  }
  function fnPage(sig) {
    const entries = fnIndex.get(sig) || [];
    const per = (/^([A-Z0-9]+)_/.exec(sig) || [])[1];
    let body = '<div class="tbl-wrap sec"><table class="tbl"><thead><tr><th>Pin</th><th>Select</th><th>On the headers</th><th>Status</th></tr></thead><tbody>' + pinOptions(entries) + '</tbody></table></div>';
    const macro = entries.find(e => e.macro);
    body += sec('How to use it', '<p>' + (macro ? 'Put the pin in alternate-function mode and select the AF number shown, for example <code>' + esc(macro.macro) + '</code>.' : 'Put the pin in analog mode; the function is switched on from the peripheral registers, not through an AF number.') + '</p>' +
      (per && periphs.has(per) ? '<p>Part of ' + refBtn('periph:' + per, esc(per)) + '.</p>' : ''));
    body += srcList(['DB', 'DS Table 12, Table 13']);
    return { eyebrow: 'Function', title: sig, sub: entries.length + (entries.length === 1 ? ' pin offers' : ' pins offer') + ' this signal on the 64-pin package', body };
  }
  function periphPage(per) {
    const sigs = periphs.get(per);
    let t = '<div class="tbl-wrap sec"><table class="tbl"><thead><tr><th>Signal</th><th>Pin choices</th></tr></thead><tbody>';
    Array.from(sigs.keys()).sort(natural).forEach(sig => {
      t += '<tr><td><button type="button" class="ref" data-ref="fn:' + esc(sig) + '">' + esc(sig.replace(per + '_', '')) + '</button></td><td>' +
        sigs.get(sig).map(e => refBtn(e.pin) + ' <span class="num">' + (e.af == null ? 'analog' : 'AF' + e.af) + '</span> <span class="small muted">' + esc(whereShort(e.pin)) + '</span>').join('<br>') + '</td></tr>';
    });
    t += '</tbody></table></div>';
    return { eyebrow: 'Peripheral', title: per, sub: sigs.size + ' signals reachable on this board. Every pin that carries one is highlighted.', body: t + srcList(['DB', 'DS Table 13']) };
  }
  function periphChips() {
    let s = '';
    FAMILIES.forEach(f => {
      const names = Array.from(periphs.keys()).filter(n => f[1].test(n)).sort(natural);
      if (!names.length) return;
      s += '<p class="small muted" style="margin:10px 0 5px">' + esc(f[0]) + '</p><div class="fnlist">' + names.map(nm => '<button type="button" class="fn" data-ref="periph:' + esc(nm) + '">' + esc(nm) + '</button>').join('') + '</div>';
    });
    return s;
  }
  function filterPage(pre) {
    const map = presetMatches(pre);
    const ids = Array.from(map.keys()).sort(natural);
    const rows = ids.map(id => row(id, id, esc(map.get(id).join(', ') || netUse(id)), esc(whereShort(id)), ardOf[id] || '', netCat(id)));
    return { eyebrow: 'Highlight', title: pre.label, text: true, sub: ids.length + ' of 52 I/O pins', body: '<div class="sec"><p>' + esc(pre.text) + '</p></div>' + sec('Matching pins', list(rows)) + srcList(['DS Table 12, Table 13', 'DB']) };
  }

  function guidePage(g) {
    let s = '';
    g.blocks.forEach(b => {
      if (b.h) s += '<h3 style="margin:20px 0 8px;font-size:15px">' + esc(b.h) + '</h3>';
      else if (b.p) s += '<p>' + rich(b.p) + '</p>';
      else if (b.ol) s += '<ol class="steps">' + b.ol.map(x => '<li>' + rich(x) + '</li>').join('') + '</ol>';
      else if (b.ul) s += '<ul class="bul">' + b.ul.map(x => '<li>' + rich(x) + '</li>').join('') + '</ul>';
      else if (b.note) s += callout(b.note);
      else if (b.warn) s += callout(b.warn, 'warn');
      else if (b.table) s += '<div class="tbl-wrap" style="margin-bottom:10px"><table class="tbl"><thead><tr>' + b.table.head.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
        b.table.rows.map(r => '<tr>' + r.map(c => '<td>' + rich(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
      else if (b.dyn === 'ttArduino') {
        const names = Object.keys(ardPin).sort(natural);
        s += '<div class="tbl-wrap" style="margin-bottom:10px"><table class="tbl"><thead><tr><th>Arduino</th><th>MCU pin</th><th>Structure</th><th>5 V input</th></tr></thead><tbody>' +
          names.map(a => { const nd = nodes.get(ardPin[a]), p = gpio.get(nd.net), ok = /^FT/.test(p.st); return '<tr><td>' + refBtn(ardPin[a], a) + '</td><td class="num">' + p.id + '</td><td class="num">' + p.st + '</td><td><span class="badge ' + (ok ? 'ok' : 'no') + '">' + (ok ? 'tolerant' : 'no, 3.6 V max') + '</span></td></tr>'; }).join('') + '</tbody></table></div>';
      } else if (b.src) s += srcList(b.src);
    });
    return { eyebrow: 'Guide', title: g.title, text: true, sub: g.blurb, body: '<div class="sec">' + s + '</div>' };
  }

  /* ====================================================================== home */

  function homePage() {
    let body = '';
    if (state.tab === 'overview') {
      body += '<p class="lede">ST’s 64-pin Nucleo board for the STM32G474RE: a 170 MHz Cortex-M4 with a built-in ST-LINK/V3E debugger, Arduino Uno V3 sockets and ST morpho headers.</p>';
      body += '<div class="sec"><div class="facts">' + [
        ['STM32G474RET6', 'Cortex-M4 with FPU, 170 MHz'], ['512 KB / 128 KB', 'flash / RAM'], ['52 I/Os', 'on a 64-pin LQFP'],
        ['24 MHz + 32.768 kHz', 'HSE and LSE crystals'], ['ST-LINK/V3E', 'SWD, virtual COM port, drag-and-drop flashing'], ['70 x 82.5 mm', 'board outline'],
      ].map(f => '<div class="fact"><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></div>').join('') + '</div></div>';
      body += sec('Using this page', '<div class="keys">' + [
        ['Scroll', 'zoom in and out; drag to move the board'], ['Hover', 'a pin or part for a one-line summary'], ['Click', 'anything for every detail, here in this panel'],
        ['Bottom', 'flips the board to show the 41 solder bridges'], ['Highlight', 'buttons above the board find pins by capability'], ['/', 'jumps to search; try PA5, D13, I2C1_SCL or SB17'],
        ['+  -  0', 'zoom in, zoom out, fit'], ['Esc', 'clears the selection'],
      ].map(k => '<kbd>' + esc(k[0]) + '</kbd><span>' + esc(k[1]) + '</span>').join('') + '</div>');
      body += sec('Worth knowing before you wire anything', list(N.gotchas.map(g => '<li><button type="button" class="row" data-ref="' + esc(g[2]) + '"><span class="r-main" style="grid-column:1 / span 3"><b>' + esc(g[0]) + '</b><span class="r-sub">' + esc(g[1]) + '</span></span></button></li>')));
      body += sec('Jumpers as shipped', list(Object.keys(N.jumpers).map(id => { const j = N.jumpers[id]; return row(id, id, esc(j.title), plain((j.positions.find(p => p[1]) || [])[2] || ''), esc(j.def)); })));
      body += sec('Colour key', '<div class="legend">' + [['pwr', 'Power'], ['gnd', 'Ground'], ['io', 'General I/O'], ['dbg', 'Debug and ST-LINK'], ['clk', 'Clock crystal'], ['sys', 'Reset'], ['nc', 'Not connected']]
        .map(l => '<span><i class="dot c-' + l[0] + '"></i>' + l[1] + '</span>').join('') + '</div><p class="small muted" style="margin-top:10px">A dashed outline means the pin is disconnected until a solder bridge is fitted.</p>');
      body += sec('Sources', '<ul class="src">' + Object.keys(N.sources).map(k => '<li>' + esc(N.sources[k]) + '</li>').join('') + '</ul><p class="small muted" style="margin-top:8px">Part positions come from the mechanical drawing and the photos in the manual. Solder-bridge positions are approximate.</p>');
    } else if (state.tab === 'browse') {
      const grp = (title, sub, rows, open) => '<details class="grp"' + (open ? ' open' : '') + '><summary>' + esc(title) + (sub ? ' <span class="g-sub">' + esc(sub) + '</span>' : '') + '<span class="cnt">' + rows.length + '</span></summary>' + list(rows) + '</details>';
      const pinRow = id => { const n = nodes.get(id); return row(id, n.o.ard || String(n.n), '<b class="mono">' + esc((n.o.label && !isGpio(n.net) ? n.o.label : netLabel(n.net))) + '</b>', esc(netUse(n.net)), n.o.open ? 'open' : (n.o.ard ? n.cid + '-' + n.n : (ardOf[n.net] && isGpio(n.net) ? ardOf[n.net] : '')), netCat(n.net)); };
      body += '<div class="sec">';
      body += grp('Arduino pins', 'D0 to D15, A0 to A5', Object.keys(ardPin).sort(natural).map(a => pinRow(ardPin[a])), true);
      Object.keys(N.connectors).forEach(cid => { const c = N.connectors[cid]; body += grp(cid, c.title, c.pins.map(p => pinRow(cid + '.' + p[0]))); });
      body += grp('Jumpers', '', Object.keys(N.jumpers).map(relRow));
      body += grp('Solder bridges', 'bottom side', Array.from(sbById.keys()).map(relRow));
      body += grp('Buttons and LEDs', '', N.parts.filter(p => p.shape === 'button' || p.shape === 'led').map(p => relRow(p.id)));
      body += grp('Chips and other parts', '', N.parts.filter(p => p.shape !== 'button' && p.shape !== 'led').map(p => relRow(p.id)));
      body += grp('Power rails and nets', '', Object.keys(N.rails).filter(k => k !== 'NC').map(k => row('rail:' + k, netLabel(k), esc(N.rails[k].name), esc(N.rails[k].volts), '', N.rails[k].cat)));
      body += grp('MCU pins', 'LQFP64, 1 to 64', N.mcuPins.map(p => row('U13.' + p.pos, String(p.pos), '<b class="mono">' + esc(p.name) + '</b>', esc(p.io ? netUse(p.id) : (N.rails[mcuNet(p)] || {}).name || ''), p.io ? esc(p.st) : '', netCat(mcuNet(p)))));
      body += '</div>';
    } else if (state.tab === 'periph') {
      body += '<div class="sec"><p>Pick a peripheral to see which pins can carry each of its signals, and where those pins are on the headers.</p>' + periphChips() + '</div>';
    } else {
      body += '<div class="sec"><div class="cards">' + N.guides.map(g => '<button type="button" class="card" data-ref="guide:' + g.id + '"><b>' + esc(g.title) + '</b><span>' + esc(g.blurb) + '</span></button>').join('') + '</div></div>';
    }
    const tabs = '<div class="tabs" role="tablist">' + [['overview', 'Overview'], ['browse', 'Browse'], ['periph', 'Peripherals'], ['guides', 'Guides']]
      .map(t => '<button type="button" role="tab" data-tab="' + t[0] + '" class="' + (state.tab === t[0] ? 'is-on' : '') + '" aria-selected="' + (state.tab === t[0]) + '">' + t[1] + '</button>').join('') + '</div>';
    return { eyebrow: 'STM32G4 Nucleo-64 · MB1367', title: 'NUCLEO-G474RE', sub: '', tabs, body, home: true };
  }

  /* ====================================================================== panel plumbing */

  function pageFor(ref) {
    if (ref === 'home') return homePage();
    const n = nodes.get(ref);
    if (n) return n.kind === 'pin' ? pinPage(n) : n.kind === 'mcupin' ? mcuPinPage(n) : n.kind === 'part' ? partPage(n) : n.kind === 'jumper' ? jumperPage(n) : n.kind === 'sb' ? sbPage(n) : connPage(n);
    const k = ref.slice(0, ref.indexOf(':')), v = ref.slice(ref.indexOf(':') + 1);
    if (k === 'rail') return railPage(v);
    if (k === 'guide') return guidePage(N.guides.find(g => g.id === v));
    if (k === 'periph') return periphPage(v);
    if (k === 'fn') return fnPage(v);
    if (k === 'filter') return filterPage(PRESETS.find(p => p.id === v));
    return homePage();
  }
  function validRef(ref) {
    if (!ref) return false;
    if (ref === 'home' || nodes.has(ref) || gpio.has(ref)) return true;
    const i = ref.indexOf(':');
    if (i < 1) return false;
    const k = ref.slice(0, i), v = ref.slice(i + 1);
    return (k === 'rail' && !!N.rails[v]) || (k === 'guide' && N.guides.some(g => g.id === v)) || (k === 'periph' && periphs.has(v)) || (k === 'fn' && fnIndex.has(v)) || (k === 'filter' && PRESETS.some(p => p.id === v));
  }

  function renderPanel(keepScroll) {
    const pg = pageFor(state.ref);
    const head = '<div class="p-head"><div class="p-nav">' +
      (pg.home ? '' : '<button type="button" class="p-back" data-act="back">← Back</button>') +
      '<span class="p-eyebrow">' + esc(pg.eyebrow || '') + '</span>' +
      '<div class="p-actions">' + (pg.locate ? '<button type="button" data-act="locate">Show on board</button>' : '') + (pg.home ? '' : '<button type="button" data-act="home">Home</button>') + '</div></div>' +
      '<h2 class="p-title' + (pg.text ? ' is-text' : '') + '">' + esc(pg.title) + '</h2>' + (pg.sub ? '<p class="p-sub">' + esc(pg.sub) + '</p>' : '') + (pg.tabs || '') + '</div>';
    const inner = $('#panel-inner');
    inner.innerHTML = head + '<div class="p-body">' + pg.body + '</div>';
    if (!keepScroll) $('#panel').scrollTop = 0;
  }

  function open(ref, opt) {
    opt = opt || {};
    if (!validRef(ref)) return;
    if (gpio.has(ref)) ref = primaryNode(ref) || ref;
    if (opt.push !== false && state.ref !== ref) { state.stack.push(state.ref); if (state.stack.length > 60) state.stack.shift(); }
    state.ref = ref;
    const n = nodes.get(ref);
    state.sel = n ? ref : null;
    state.netHi = null;
    const i = ref.indexOf(':'), k = i > 0 ? ref.slice(0, i) : '', v = ref.slice(i + 1);
    if (k === 'rail' && v !== 'NC') state.netHi = v;
    if (k === 'filter') { const pre = PRESETS.find(p => p.id === v); setHighlight({ id: v, label: pre.label, map: presetMatches(pre) }); }
    else if (k === 'fn') { const m = new Map(); (fnIndex.get(v) || []).forEach(e => m.set(e.pin, [e.af == null ? 'analog' : 'AF' + e.af])); setHighlight({ id: 'custom', label: v, map: m }); }
    else if (k === 'periph') { const m = new Map(); periphs.get(v).forEach((ents, sig) => ents.forEach(e => { if (!m.has(e.pin)) m.set(e.pin, []); m.get(e.pin).push(sig.replace(v + '_', '')); })); setHighlight({ id: 'custom', label: v, map: m }); }
    if (n && n.sides.indexOf(state.side) < 0) setSide(n.sides[0]);
    applySelection();
    renderPanel();
    if (n && opt.zoom) locate(ref);
    try { history.replaceState(null, '', ref === 'home' ? location.pathname + location.search : '#' + encodeURIComponent(ref)); } catch (e) { /* file:// in some browsers */ }
  }
  function back() {
    const prev = state.stack.pop();
    open(prev || 'home', { push: false });
  }

  /* ====================================================================== filter bar, tooltip, search */

  function renderFilterBar() {
    const hl = state.hl;
    let s = '<span class="fb-label">Highlight</span>';
    if (hl && hl.id === 'custom') s += '<button type="button" class="fchip is-on" data-filter="clear" title="Clear this highlight">' + esc(hl.label) + ' ×</button>';
    PRESETS.forEach(p => { s += '<button type="button" class="fchip' + (hl && hl.id === p.id ? ' is-on' : '') + '" data-filter="' + p.id + '" aria-pressed="' + !!(hl && hl.id === p.id) + '" title="' + esc(p.text) + '">' + esc(p.label) + '</button>'; });
    $('#filterbar').innerHTML = s;
  }

  const tip = $('#tip');
  let tipId = null;
  function tipHTML(id) {
    const n = nodes.get(id);
    if (!n) return '';
    const hint = '<div class="tt-hint">Click for details</div>';
    if (n.kind === 'pin') {
      return '<b>' + esc((n.o.ard ? n.o.ard + ' · ' : '') + netLabel(n.net)) + '</b><div class="tt-sub">' + n.cid + ' pin ' + n.n + (n.o.label && n.o.label !== netLabel(n.net) ? ' · ' + esc(n.o.label) : '') + '</div><div>' +
        esc(n.o.open ? 'Not connected by default (' + n.o.via + ' is open)' : netUse(n.net)) + '</div>' + hint;
    }
    if (n.kind === 'mcupin') return '<b>' + esc(n.p.name) + '</b><div class="tt-sub">U13 pin ' + n.p.pos + (n.p.io ? ' · ' + n.p.st : '') + '</div><div>' + esc(n.p.io ? netUse(n.p.id) : (N.rails[n.net] || {}).name || '') + '</div>' + hint;
    if (n.kind === 'part') return '<b>' + esc(n.part.title) + '</b><div class="tt-sub">' + (n.part.id !== n.part.title ? esc(n.part.id) + ' · ' : '') + esc(n.part.sub) + '</div>' + hint;
    if (n.kind === 'jumper') return '<b>' + id + ' · ' + esc(n.jp.silk) + '</b><div class="tt-sub">' + esc(n.jp.title) + '</div><div>Default: ' + esc(n.jp.def) + '</div>' + hint;
    if (n.kind === 'sb') return '<b>' + id + '</b><div class="tt-sub">' + esc(n.sb.ctl) + '</div><div>Default ' + (n.sb.def === 'ON' ? 'closed' : 'open') + ': ' + esc(n.sb.def === 'ON' ? n.sb.on : n.sb.off) + '</div>' + hint;
    return '<b>' + id + '</b><div class="tt-sub">' + esc(n.c.title) + '</div><div>' + esc(n.c.part) + '</div>' + hint;
  }
  function showTip(id, e) {
    if (tipId !== id) { tip.innerHTML = tipHTML(id); tipId = id; }
    tip.hidden = false;
    const r = stage.getBoundingClientRect();
    let x = e.clientX - r.left + 14, y = e.clientY - r.top + 18;
    if (x + tip.offsetWidth > r.width - 8) x = e.clientX - r.left - tip.offsetWidth - 12;
    if (y + tip.offsetHeight > r.height - 8) y = e.clientY - r.top - tip.offsetHeight - 12;
    tip.style.left = Math.max(6, x) + 'px';
    tip.style.top = Math.max(6, y) + 'px';
  }
  function hideTip() { tip.hidden = true; tipId = null; }

  const searchIndex = [];
  function buildSearch() {
    const add = (kind, title, sub, ref, keys, w) => searchIndex.push({ kind, title, sub, ref, key: (title + ' ' + (keys || '') + ' ' + sub).toLowerCase(), t: title.toLowerCase(), w: w || 5 });
    gpio.forEach(p => { if (p.id !== 'PG10') add('MCU pin', p.id, netUse(p.id) + ' · ' + whereShort(p.id), p.id, p.id[0] + p.id[1] + '_' + p.id.slice(2) + ' pin ' + p.pos + ' ' + p.name, 1); });
    Object.keys(ardPin).forEach(a => { const n = nodes.get(ardPin[a]); add('Arduino', a, n.net + ' · ' + n.cid + ' pin ' + n.n + (n.o.ardFn ? ' · ' + n.o.ardFn : ''), ardPin[a], 'arduino ' + (n.o.fn || ''), 1); });
    nodes.forEach(n => {
      if (n.kind === 'pin') add('Header pin', n.cid + ' pin ' + n.n, netLabel(n.net) + (n.o.ard ? ' · ' + n.o.ard : '') + ' · ' + netUse(n.net), n.id, n.cid + '.' + n.n + ' ' + n.cid + '-' + n.n + ' ' + (n.o.label || ''), 6);
      else if (n.kind === 'part') add('Part', n.part.title.indexOf(n.part.id) === 0 ? n.part.title : n.part.id + ' · ' + n.part.title, n.part.sub, n.id, n.part.id, 2);
      else if (n.kind === 'jumper') add('Jumper', n.id, n.jp.title + ' · default ' + n.jp.def, n.id, n.jp.silk, 2);
      else if (n.kind === 'sb') add('Bridge', n.id, n.sb.ctl + ' · default ' + n.sb.def, n.id, 'solder bridge', 2);
      else if (n.kind === 'conn') add('Connector', n.id, n.c.title, n.id, n.c.part, 2);
      else if (n.kind === 'mcupin' && !n.p.io) add('MCU pin', 'U13 pin ' + n.p.pos, n.p.name, n.id, '', 7);
    });
    Object.keys(N.rails).forEach(k => { if (k !== 'NC') add('Net', netLabel(k), N.rails[k].name, 'rail:' + k, k, 3); });
    periphs.forEach((sigs, per) => add('Peripheral', per, sigs.size + ' signals on this board', 'periph:' + per, '', 3));
    fnIndex.forEach((ents, sig) => { if (sig !== 'EVENTOUT') add('Function', sig, ents.map(e => e.pin + (e.af == null ? '' : ' AF' + e.af)).join(', '), 'fn:' + sig, '', 4); });
    N.guides.forEach(g => add('Guide', g.title, g.blurb, 'guide:' + g.id, '', 4));
    PRESETS.forEach(p => add('Highlight', p.label, p.text, 'filter:' + p.id, '', 6));
  }
  function search(q) {
    const toks = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!toks.length) return [];
    const ql = toks.join(' ');
    const res = [];
    searchIndex.forEach(it => {
      if (!toks.every(t => it.key.indexOf(t) >= 0)) return;
      const score = it.t === ql ? 0 : it.t.indexOf(ql) === 0 ? 1 : it.t.indexOf(ql) > 0 ? 2 : 3;
      res.push([score * 10 + it.w, it]);
    });
    res.sort((a, b) => a[0] - b[0] || a[1].title.length - b[1].title.length || natural(a[1].title, b[1].title));
    return res.slice(0, 14).map(r => r[1]);
  }

  /* ====================================================================== events */

  function init() {
    $('#scene').innerHTML = viewSVG('top') + viewSVG('bottom');
    $$('#scene [data-id]').forEach(el => { push(elsById, el.dataset.id, el); if (el.dataset.net && el.dataset.net !== 'NC') push(elsByNet, el.dataset.net, el); });
    buildSearch();
    renderFilterBar();
    fit(0);

    /* board: hover, click, pan, pinch, wheel */
    const pointers = new Map();
    let drag = null, pinch = null, moved = false;
    svg.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      cancelAnimationFrame(anim);
      if (pointers.size === 1) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, on: false }; moved = false; }
      else if (pointers.size === 2) { const p = Array.from(pointers.values()); pinch = { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), k: view.k }; drag = null; moved = true; }
    });
    svg.addEventListener('pointermove', e => {
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, [e.clientX, e.clientY]);
      const r = stage.getBoundingClientRect();
      if (pinch && pointers.size === 2) {
        const p = Array.from(pointers.values()), d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
        zoomTo(pinch.k * d / pinch.d, (p[0][0] + p[1][0]) / 2 - r.left, (p[0][1] + p[1][1]) / 2 - r.top, 0);
        return;
      }
      if (drag && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.on && Math.hypot(dx, dy) > 4) {
          drag.on = true; moved = true; svg.classList.add('is-panning'); hideTip(); setHover(null);
          try { svg.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
        }
        if (drag.on) { view.x = drag.vx + dx; view.y = drag.vy + dy; state.isFit = false; applyView(); return; }
      }
      const wx = (e.clientX - r.left - view.x) / view.k, wy = (e.clientY - r.top - view.y) / view.k;
      const bx = state.side === 'bottom' ? B.w - wx : wx;
      $('#hud-xy').textContent = bx >= 0 && bx <= B.w && wy >= 0 && wy <= B.h ? 'x ' + bx.toFixed(1) + '  y ' + wy.toFixed(1) + ' mm' : '';
      if (e.pointerType === 'touch') return;
      const el = e.target.closest ? e.target.closest('[data-id]') : null;
      if (el) { setHover(el.dataset.id); showTip(el.dataset.id, e); } else { setHover(null); hideTip(); }
    });
    const end = e => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (drag && e.pointerId === drag.id) { svg.classList.remove('is-panning'); drag = null; }
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    svg.addEventListener('pointerleave', () => { setHover(null); hideTip(); $('#hud-xy').textContent = ''; });
    svg.addEventListener('click', e => {
      if (moved) { moved = false; return; }
      const el = e.target.closest ? e.target.closest('[data-id]') : null;
      if (el) open(el.dataset.id);
      else if (state.sel) open('home');
    });
    svg.addEventListener('dblclick', e => { const r = stage.getBoundingClientRect(); zoomTo(view.k * 1.9, e.clientX - r.left, e.clientY - r.top, 200); });
    svg.addEventListener('wheel', e => {
      e.preventDefault();
      const r = stage.getBoundingClientRect();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      zoomTo(view.k * Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX - r.left, e.clientY - r.top, 0);
    }, { passive: false });

    /* zoom buttons */
    $('#z-in').addEventListener('click', () => zoomBy(1.5, 160));
    $('#z-out').addEventListener('click', () => zoomBy(1 / 1.5, 160));
    $('#z-fit').addEventListener('click', () => fit(260));

    /* top bar */
    $('#side-top').addEventListener('click', () => setSide('top'));
    $('#side-bottom').addEventListener('click', () => setSide('bottom'));
    const toggle = (btn, cls, after) => btn.addEventListener('click', () => {
      const on = !btn.classList.contains('is-on');
      btn.classList.toggle('is-on', on); btn.setAttribute('aria-pressed', on);
      svg.classList.toggle(cls, cls === 'labels-off' ? !on : on);
      if (after) after();
    });
    toggle($('#tgl-labels'), 'labels-off', () => { if (state.isFit) fit(220); });
    toggle($('#tgl-photo'), 'photo-on');
    $('#tgl-theme').addEventListener('click', () => {
      const root = document.documentElement;
      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      try { localStorage.setItem('nucleo-theme', root.dataset.theme); } catch (e) { /* storage unavailable */ }
    });
    try { const t = localStorage.getItem('nucleo-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) { /* storage unavailable */ }

    /* filter bar */
    $('#filterbar').addEventListener('click', e => {
      const b = e.target.closest('[data-filter]');
      if (!b) return;
      const id = b.dataset.filter;
      if (id === 'clear' || (state.hl && state.hl.id === id)) {
        setHighlight(null);
        if (/^(filter|fn|periph):/.test(state.ref)) open('home');
      } else open('filter:' + id);
    });

    /* panel */
    const panel = $('#panel');
    panel.addEventListener('click', e => {
      const cp = e.target.closest('[data-copy]');
      if (cp) {
        const done = () => { cp.textContent = 'Copied'; setTimeout(() => { cp.textContent = 'Copy'; }, 1200); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cp.dataset.copy).then(done, () => {});
        return;
      }
      const tab = e.target.closest('[data-tab]');
      if (tab) { state.tab = tab.dataset.tab; renderPanel(); return; }
      const act = e.target.closest('[data-act]');
      if (act) {
        if (act.dataset.act === 'back') back();
        else if (act.dataset.act === 'home') open('home');
        else if (act.dataset.act === 'locate' && state.sel) locate(state.sel);
        return;
      }
      const r = e.target.closest('[data-ref]');
      if (r) open(r.dataset.ref, { zoom: true });
    });
    panel.addEventListener('mouseover', e => {
      const r = e.target.closest('[data-ref]');
      if (!r) { setHover(null); return; }
      const ref = r.dataset.ref;
      if (nodes.has(ref)) setHover(ref);
      else if (gpio.has(ref)) setHover(null, ref);
      else if (ref.indexOf('rail:') === 0) setHover(null, ref.slice(5));
      else setHover(null);
    });
    panel.addEventListener('mouseleave', () => setHover(null));

    /* search */
    const q = $('#q'), box = $('#results');
    let results = [], active = 0;
    const draw = () => {
      if (!q.value.trim()) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = results.length ? results.map((it, i) => '<li role="option" data-i="' + i + '" class="' + (i === active ? 'is-active' : '') + '"><span class="sr-kind">' + esc(it.kind) + '</span><span class="sr-title">' + esc(it.title) + '</span><span class="sr-sub">' + esc(it.sub) + '</span></li>').join('')
        : '<li class="sr-empty">Nothing matches. Try a pin (PB8), an Arduino name (A3), a signal (TIM2_CH1) or a part (JP5).</li>';
    };
    const choose = i => { const it = results[i]; if (!it) return; box.hidden = true; q.blur(); open(it.ref, { zoom: true }); };
    q.addEventListener('input', () => { results = search(q.value); active = 0; draw(); });
    q.addEventListener('focus', () => { if (q.value.trim()) { results = search(q.value); draw(); } });
    q.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { active = Math.min(active + 1, results.length - 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { active = Math.max(active - 1, 0); draw(); e.preventDefault(); }
      else if (e.key === 'Enter') { choose(active); e.preventDefault(); }
      else if (e.key === 'Escape') { box.hidden = true; q.blur(); }
    });
    box.addEventListener('mousedown', e => { const li = e.target.closest('[data-i]'); if (li) { e.preventDefault(); choose(+li.dataset.i); } });
    document.addEventListener('pointerdown', e => { if (!e.target.closest('#search')) box.hidden = true; });

    /* keyboard */
    document.addEventListener('keydown', e => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') { q.focus(); q.select(); e.preventDefault(); }
      else if (e.key === '+' || e.key === '=') zoomBy(1.4, 120);
      else if (e.key === '-' || e.key === '_') zoomBy(1 / 1.4, 120);
      else if (e.key === '0') fit(260);
      else if (e.key === 'Escape') { if (state.ref !== 'home') open('home'); else if (state.hl) setHighlight(null); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (tag === 'button' || tag === 'summary') return;
        const d = 60;
        view.x += e.key === 'ArrowLeft' ? d : e.key === 'ArrowRight' ? -d : 0;
        view.y += e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0;
        state.isFit = false; applyView(); e.preventDefault();
      }
    });

    /* keep the board fitted while the window changes, until the user moves it */
    if (window.ResizeObserver) new ResizeObserver(() => { const t = fitTarget(); kFit = t.k; if (state.isFit) fit(0); else applyView(); }).observe(stage);
    window.addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (validRef(h) && h !== state.ref) open(h, { zoom: true }); });

    const h0 = decodeURIComponent(location.hash.slice(1));
    renderPanel();
    if (validRef(h0) && h0 !== 'home') open(h0, { zoom: true, push: false });
    /* handle for the browser console: NUCLEO.app.open('PA5') */
    N.app = { open, back, fit, setSide, state, nodes, fnIndex, periphs };
  }

  window.addEventListener('error', e => { const el = document.createElement('pre'); el.id = 'boot-error'; el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;background:#b00020;color:#fff;padding:8px 10px;border-radius:6px;font:12px monospace;max-width:70vw;white-space:pre-wrap'; el.textContent = 'Script error: ' + e.message + ' (' + (e.filename || '').split('/').pop() + ':' + e.lineno + ')'; document.body.appendChild(el); });

  init();
})();
