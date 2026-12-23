/**
 * Símbolos del banco. Las cuentas no viven aquí.
 * Un cable termina en un terminal y nace en el otro: no atraviesa la pieza.
 */
globalThis.DibujoBanco = (function () {
  const AGUA = { x: 28, ancho: 72, yBase: 156, altoMax: 128 };

  function portadores(via, n, id) {
    const total = n || 4;
    const idAttr = id ? ` id="${id}"` : "";
    let s = `<g class="portadores"${idAttr} style="--via:path('${via}')">`;
    for (let i = 0; i < total; i += 1) {
      const dist = Math.round(((i + 0.5) / total) * 100);
      const delay = (i / total).toFixed(3);
      s += `<polygon class="portador" points="-1.5,-3.1 6.2,0 -1.5,3.1" style="offset-distance:${dist}%;animation-delay:calc(${delay} * var(--flujo, 2.2s) * -1)"/>`;
    }
    return `${s}</g>`;
  }

  function pila(x, yMas) {
    /* IEEE/ANSI: placa larga y fina = +, corta y gruesa = −; centradas en el cable vertical. */
    const yMenos = yMas + 18;
    return {
      yMas,
      yMenos,
      svg: `<g class="simbolo-pila">
        <line class="placa-mas" x1="${x - 17}" y1="${yMas}" x2="${x + 17}" y2="${yMas}"/>
        <line class="placa-menos" x1="${x - 7}" y1="${yMenos}" x2="${x + 7}" y2="${yMenos}"/>
        <text class="polaridad" x="${x + 22}" y="${yMas + 4}">+</text>
        <text class="polaridad" x="${x + 22}" y="${yMenos + 5}">−</text>
      </g>`,
    };
  }

  /** Pila en el centro de la rama vertical izquierda (nunca en la esquina). */
  function pilaRama(x, yTop, yBot) {
    const yMas = Math.round((yTop + yBot) / 2 - 9);
    const bat = pila(x, yMas);
    return { x, yTop, yBot, yMas: bat.yMas, yMenos: bat.yMenos, svg: bat.svg };
  }

  function zig(x, y) {
    const pts = [
      [x, y],
      [x + 8, y - 12],
      [x + 16, y + 12],
      [x + 24, y - 12],
      [x + 32, y + 12],
      [x + 40, y - 12],
      [x + 48, y],
    ];
    return {
      x,
      fin: x + 48,
      svg: `<polyline class="zig" points="${pts.map((p) => p.join(",")).join(" ")}"/>`,
    };
  }

  function flecha(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const largo = Math.hypot(dx, dy) || 1;
    const ux = dx / largo;
    const uy = dy / largo;
    const px = -uy;
    const py = ux;
    const bx = x2 - ux * 4.5;
    const by = y2 - uy * 4.5;
    return `<line class="emision" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}"/>
      <polygon class="emision-punta" points="${x2.toFixed(1)},${y2.toFixed(1)} ${(bx + px * 2.6).toFixed(1)},${(by + py * 2.6).toFixed(1)} ${(bx - px * 2.6).toFixed(1)},${(by - py * 2.6).toFixed(1)}"/>`;
  }

  function led(x, y) {
    const catodo = x + 18;
    return {
      catodo,
      svg: `<g class="simbolo-led">
        <circle class="halo" cx="${x + 8}" cy="${y}" r="15"/>
        <polygon class="led-cuerpo" points="${x},${y - 11} ${catodo},${y} ${x},${y + 11}"/>
        <line class="catodo" x1="${catodo}" y1="${y - 12}" x2="${catodo}" y2="${y + 12}"/>
        ${flecha(x + 6, y - 13, x + 17, y - 24)}
        ${flecha(x + 13, y - 7, x + 24, y - 18)}
      </g>`,
    };
  }

  function lampara(cx, cy) {
    return `<g class="lampara" transform="translate(${cx},${cy})">
      <circle class="halo" r="20"/>
      <circle class="vidrio" r="14"/>
      <path class="filamento" d="M-6 6 L-6 0 C-8 -8, -2 -8, -2 0 L-2 6 M2 6 L2 0 C2 -8, 8 -8, 6 0 L6 6"/>
    </g>`;
  }

  function zigLargo(x, y, dientes) {
    const pts = [[x, y]];
    let px = x;
    for (let i = 0; i < dientes; i += 1) {
      px += 8;
      pts.push([px, y + (i % 2 === 0 ? -10 : 10)]);
      px += 8;
      pts.push([px, y]);
    }
    return {
      x,
      fin: px,
      svg: `<polyline class="zig" points="${pts.map((p) => p.join(",")).join(" ")}"/>`,
    };
  }

  function npn(cx, cy) {
    const r = 30;
    const baseX = cx - 12;
    return {
      c: { x: cx, y: cy - r },
      e: { x: cx, y: cy + r },
      b: { x: cx - r, y: cy },
      svg: `<g class="simbolo-npn">
        <circle class="caja-bjt" cx="${cx}" cy="${cy}" r="${r}"/>
        <line class="cable" x1="${baseX}" y1="${cy - 14}" x2="${baseX}" y2="${cy + 14}"/>
        <line class="cable" x1="${cx - r}" y1="${cy}" x2="${baseX}" y2="${cy}"/>
        <line class="cable" x1="${baseX}" y1="${cy - 6}" x2="${cx}" y2="${cy - r}"/>
        <line class="cable" x1="${baseX}" y1="${cy + 6}" x2="${cx}" y2="${cy + r - 9}"/>
        <polygon class="flecha-e" points="${cx},${cy + r} ${cx - 6},${cy + r - 10} ${cx + 6},${cy + r - 10}"/>
        <text class="etiqueta" x="${cx + 12}" y="${cy - r - 2}">C</text>
        <text class="etiqueta" x="${cx - r - 12}" y="${cy - 8}">B</text>
        <text class="etiqueta" x="${cx + 12}" y="${cy + r + 10}">E</text>
      </g>`,
    };
  }

  function apertura(ohm) {
    const bajo = Math.log10(220);
    const alto = Math.log10(100000);
    const log = Math.log10(Math.max(220, Math.min(100000, ohm || 220)));
    const t = (log - bajo) / (alto - bajo);
    return 14 - t * 11;
  }

  function formaValvula(garganta) {
    const y = 150;
    const h = 13;
    const a = garganta;
    return `M 104 ${y - h} H 148 C 164 ${y - h} 164 ${y - a} 182 ${y - a} H 206 C 224 ${y - a} 224 ${y - h} 240 ${y - h} H 328 V ${y + h} H 240 C 224 ${y + h} 224 ${y + a} 206 ${y + a} H 182 C 164 ${y + a} 164 ${y + h} 148 ${y + h} H 104 Z`;
  }

  function visorWrap(badgeId, badgeTxt, bodyHtml, visorId) {
    const idAttr = visorId ? ` id="${visorId}"` : "";
    const bId = badgeId ? ` id="${badgeId}"` : "";
    return `<div class="visor-circuito"${idAttr}>
      <div class="visor-cab">
        <span class="visor-titulo">Banco de pruebas</span>
        <span class="visor-estado"${bId}>${badgeTxt}</span>
      </div>
      ${bodyHtml}
    </div>`;
  }

  function capsula(cx, cy, w, textId, txt, extraCls) {
    const idAttr = textId ? ` id="${textId}"` : "";
    const cls = extraCls ? `capsula-etiq ${extraCls}` : "capsula-etiq";
    return `<g class="${cls}">
      <rect x="${cx - w / 2}" y="${cy - 12}" width="${w}" height="24" rx="12"/>
      <text${idAttr} x="${cx}" y="${cy + 4}" text-anchor="middle">${txt || ""}</text>
    </g>`;
  }

  function camino() {
    const x = 52;
    const yTop = 58;
    const yBot = 176;
    const yMas = 108;
    const yMenos = 126;
    const xLamp = 190;
    const xSwA = 146;
    const xSwB = 222;
    const via = `M ${x} ${yMas} V ${yTop} H 308 V ${yBot} H ${x} V ${yMenos}`;
    const svg = `<svg id="lazo" viewBox="0 0 360 228" class="dibujo dibujo-visor" role="img" aria-label="Circuito con pila, lámpara e interruptor">
        <defs>
          <radialGradient id="halo-ambar" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fde68a" stop-opacity="0.95"/>
            <stop offset="40%" stop-color="#f59e0b" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
          </radialGradient>
          <filter id="glow-cian" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.6" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        <path class="cable-halo" d="M ${x} ${yMas} V ${yTop} H ${xLamp - 20}"/>
        <path class="cable-halo" d="M ${xLamp + 20} ${yTop} H 308 V ${yBot} H ${xSwB}"/>
        <path class="cable-halo" d="M ${xSwA} ${yBot} H ${x} V ${yMenos}"/>

        <path class="cable-camino" d="M ${x} ${yMas} V ${yTop} H ${xLamp - 20}"/>
        <path class="cable-camino" d="M ${xLamp + 20} ${yTop} H 308 V ${yBot} H ${xSwB}"/>
        <path class="cable-camino" d="M ${xSwA} ${yBot} H ${x} V ${yMenos}"/>

        <path class="flujo-linea" d="M ${x} ${yMas} V ${yTop} H ${xLamp - 20}"/>
        <path class="flujo-linea" d="M ${xLamp + 20} ${yTop} H 308 V ${yBot} H ${xSwB}"/>
        <path class="flujo-linea" d="M ${xSwA} ${yBot} H ${x} V ${yMenos}"/>

        <g class="simbolo-pila simbolo-pila-visor">
          <line class="placa-mas-v" x1="${x - 20}" y1="${yMas}" x2="${x + 20}" y2="${yMas}"/>
          <line class="placa-menos-v" x1="${x - 10}" y1="${yMenos}" x2="${x + 10}" y2="${yMenos}"/>
          <text class="polaridad-v" x="${x - 32}" y="${yMas + 5}">+</text>
          <text class="polaridad-v" x="${x - 32}" y="${yMenos + 5}">−</text>
        </g>

        <g class="lampara-visor" transform="translate(${xLamp},${yTop})">
          <circle class="halo-v" r="34" fill="url(#halo-ambar)"/>
          <circle class="vidrio-v" r="17"/>
          <path class="filamento-v" d="M-7 8 L-7 1 C-9 -9, -3 -9, -2 1 L-2 8 M2 8 L2 1 C3 -9, 9 -9, 7 1 L7 8"/>
          <rect class="casquillo-v" x="-8" y="13" width="16" height="6" rx="2"/>
        </g>

        <g id="interruptor" class="interruptor-visor">
          <g id="palanca-brazo" class="palanca-brazo" transform="translate(${xSwA},${yBot}) rotate(-28)">
            <line class="palanca-v" x1="0" y1="0" x2="${xSwB - xSwA}" y2="0"/>
            <circle class="palanca-punta" cx="${xSwB - xSwA}" cy="0" r="3.2"/>
          </g>
          <circle class="contacto-v" cx="${xSwA}" cy="${yBot}" r="5"/>
          <circle class="contacto-v" cx="${xSwB}" cy="${yBot}" r="5"/>
        </g>

        ${portadores(via, 6)}

        ${capsula(124, 117, 84, "etiq-vpila", "Pila 9 V")}
        ${capsula(xLamp, 22, 108, "etiq-vlamp", "Lámpara 0 V")}
        ${capsula((xSwA + xSwB) / 2, 206, 116, "etiq-vsw", "Interruptor 9 V")}
      </svg>`;
    return visorWrap("estado-camino", "Abierto", svg, "visor-camino");
  }

  function ohmAgua() {
    const nivelY = (v) => (AGUA.yBase - (v / 12) * AGUA.altoMax).toFixed(1);
    const marcas = [0, 3, 6, 9, 12]
      .map((v) => {
        const y = nivelY(v);
        const esMayor = v === 0 || v === 6 || v === 12;
        const xFin = esMayor ? 36 : 31;
        return `<line class="tanque-marca${esMayor ? " mayor" : ""}" x1="23" y1="${y}" x2="${xFin}" y2="${y}"/>${
          esMayor ? `<text class="tanque-marca-txt" x="17" y="${(Number(y) + 3).toFixed(1)}" text-anchor="end">${v}V</text>` : ""
        }`;
      })
      .join("");
    const svg = `<svg id="tanque" viewBox="0 0 360 212" class="dibujo dibujo-visor" role="img" aria-label="Tanque, válvula y caudal">
      <defs>
        <clipPath id="recorte-vaso"><rect x="${AGUA.x}" y="24" width="${AGUA.ancho}" height="132" rx="8"/></clipPath>
        <linearGradient id="grad-agua" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.92"/>
          <stop offset="55%" stop-color="#0284c7" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="#0369a1" stop-opacity="0.96"/>
        </linearGradient>
        <linearGradient id="grad-vidrio" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#94a3b8" stop-opacity="0.16"/>
          <stop offset="22%" stop-color="#e0f2fe" stop-opacity="0.12"/>
          <stop offset="50%" stop-color="#0f172a" stop-opacity="0.0"/>
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.08"/>
        </linearGradient>
      </defs>
      <rect class="vaso" x="23" y="20" width="82" height="144" rx="12"/>
      <g clip-path="url(#recorte-vaso)">
        <rect id="agua" class="agua" x="${AGUA.x}" y="${AGUA.yBase}" width="${AGUA.ancho}" height="0" fill="url(#grad-agua)"/>
        <rect class="agua-brillo" x="${AGUA.x}" y="24" width="14" height="132"/>
      </g>
      <rect class="vaso-vidrio" x="23" y="20" width="82" height="144" rx="12" fill="url(#grad-vidrio)"/>
      <rect class="vaso-borde" x="23" y="20" width="82" height="144" rx="12"/>
      ${marcas}
      <path id="valvula" class="valvula" d="${formaValvula(8)}"/>
      <path class="valvula-borde" d="${formaValvula(8)}" id="valvula-borde"/>
      <g class="valvula-mecanica" aria-hidden="true">
        <rect class="brida" x="142" y="128" width="8" height="44" rx="2"/>
        <rect class="brida" x="238" y="128" width="8" height="44" rx="2"/>
        <line class="vastago" x1="194" y1="114" x2="194" y2="140"/>
        <rect class="bonete" x="184" y="130" width="20" height="8" rx="2"/>
        <rect class="volante" x="174" y="109" width="40" height="6" rx="3"/>
        <circle class="volante-eje" cx="194" cy="112" r="3.5"/>
      </g>
      <path id="chorro" class="chorro" d="M328 150 H352"/>
      ${portadores("M 110 150 H 346", 5)}
      ${capsula(64, 188, 86, "", "Nivel · V")}
      ${capsula(194, 88, 96, "", "Válvula · R")}
      ${capsula(290, 188, 96, "", "Caudal · I")}
    </svg>`;
    return visorWrap("", "Analogía del agua", svg);
  }

  function ohmEsquema() {
    const x = 52;
    const yTop = 62;
    const yBot = 166;
    const yMas = 105;
    const yMenos = 123;
    const r = zig(156, yTop);
    const via = `M ${x} ${yMas} V ${yTop} H 308 V ${yBot} H ${x} V ${yMenos}`;
    const svg = `<svg id="esquema-ohm" viewBox="0 0 360 202" class="dibujo dibujo-visor" role="img" aria-label="Esquema de la ley de Ohm">
      <defs>
        <filter id="glow-ohm" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <path class="cable-halo" d="M ${x} ${yMas} V ${yTop} H ${r.x}"/>
      <path class="cable-halo" d="M ${r.fin} ${yTop} H 308 V ${yBot} H ${x} V ${yMenos}"/>

      <path class="cable-camino" d="M ${x} ${yMas} V ${yTop} H ${r.x}"/>
      ${r.svg}
      <path class="cable-camino" d="M ${r.fin} ${yTop} H 308 V ${yBot} H ${x} V ${yMenos}"/>

      <path class="flujo-linea" d="M ${x} ${yMas} V ${yTop} H ${r.x}"/>
      <path class="flujo-linea" d="M ${r.fin} ${yTop} H 308 V ${yBot} H ${x} V ${yMenos}"/>

      <g class="simbolo-pila simbolo-pila-visor">
        <line class="placa-mas-v" x1="${x - 20}" y1="${yMas}" x2="${x + 20}" y2="${yMas}"/>
        <line class="placa-menos-v" x1="${x - 10}" y1="${yMenos}" x2="${x + 10}" y2="${yMenos}"/>
        <text class="polaridad-v" x="${x - 32}" y="${yMas + 5}">+</text>
        <text class="polaridad-v" x="${x - 32}" y="${yMenos + 5}">−</text>
      </g>

      ${portadores(via, 5)}

      ${capsula(120, 114, 78, "esq-v", "9 V")}
      ${capsula((r.x + r.fin) / 2, 24, 90, "esq-r", "1 kΩ")}
      ${capsula(252, 114, 86, "esq-i", "9 mA")}
    </svg>`;
    return visorWrap("", "Esquema eléctrico", svg);
  }

  function redesSerie() {
    const x = 48;
    const yTop = 82;
    const yBot = 178;
    const yMas = 121;
    const yMenos = 139;
    const r1 = zig(92, yTop);
    const r2 = zig(212, yTop);
    const via = `M ${x} ${yMas} V ${yTop} H 312 V ${yBot} H ${x} V ${yMenos}`;
    const svg = `<svg id="svg-serie" viewBox="0 0 360 212" class="dibujo dibujo-visor" role="img" aria-label="Dos resistencias en serie con la pila">
      <defs>
        <filter id="glow-ser" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <path class="cable-halo" d="M ${x} ${yMas} V ${yTop} H ${r1.x}"/>
      <path class="cable-halo" d="M ${r1.fin} ${yTop} H ${r2.x}"/>
      <path class="cable-halo" d="M ${r2.fin} ${yTop} H 312 V ${yBot} H ${x} V ${yMenos}"/>

      <path class="cable-camino" d="M ${x} ${yMas} V ${yTop} H ${r1.x}"/>
      ${r1.svg}
      <path class="cable-camino" d="M ${r1.fin} ${yTop} H ${r2.x}"/>
      ${r2.svg}
      <path class="cable-camino" d="M ${r2.fin} ${yTop} H 312 V ${yBot} H ${x} V ${yMenos}"/>

      <path class="flujo-linea" d="M ${x} ${yMas} V ${yTop} H ${r1.x}"/>
      <path class="flujo-linea" d="M ${r1.fin} ${yTop} H ${r2.x}"/>
      <path class="flujo-linea" d="M ${r2.fin} ${yTop} H 312 V ${yBot} H ${x} V ${yMenos}"/>

      <g class="simbolo-pila simbolo-pila-visor">
        <line class="placa-mas-v" x1="${x - 20}" y1="${yMas}" x2="${x + 20}" y2="${yMas}"/>
        <line class="placa-menos-v" x1="${x - 10}" y1="${yMenos}" x2="${x + 10}" y2="${yMenos}"/>
        <text class="polaridad-v" x="${x - 32}" y="${yMas + 5}">+</text>
        <text class="polaridad-v" x="${x - 32}" y="${yMenos + 5}">−</text>
      </g>

      ${portadores(via, 5)}

      ${capsula((r1.x + r1.fin) / 2, 24, 78, "ser-v1", "")}
      ${capsula((r2.x + r2.fin) / 2, 24, 78, "ser-v2", "")}
      ${capsula((r1.x + r1.fin) / 2, 52, 42, "", "R1")}
      ${capsula((r2.x + r2.fin) / 2, 52, 42, "", "R2")}
      ${capsula((r1.x + r1.fin) / 2, 130, 82, "ser-i1", "")}
      ${capsula((r2.x + r2.fin) / 2, 130, 82, "ser-i2", "")}
    </svg>`;
    return visorWrap("", "Serie · 1 camino", svg);
  }

  function redesParalelo() {
    const x = 38;
    const yTop = 76;
    const yMid = 176;
    const yBot = 228;
    const yMas = 122;
    const yMenos = 140;
    const xSplit = 124;
    const xJoin = 312;
    const r1 = zig(150, yTop);
    const r2 = zig(150, yMid);
    const viaR1 = `M ${xSplit} ${yTop} H ${xJoin}`;
    const viaR2 = `M ${xSplit} ${yMid} H ${xJoin}`;
    const viaRetorno = `M ${xJoin} ${yBot} H ${x} V ${yMenos}`;
    const svg = `<svg id="svg-par" viewBox="0 0 360 256" class="dibujo dibujo-visor" role="img" aria-label="Dos resistencias en paralelo con la pila">
      <defs>
        <filter id="glow-par" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <path class="cable-halo" d="M ${x} ${yMas} V ${yTop} H ${r1.x}"/>
      <path class="cable-halo" d="M ${r1.fin} ${yTop} H ${xJoin}"/>
      <path class="cable-halo" d="M ${xSplit} ${yTop} V ${yMid} H ${r2.x}"/>
      <path class="cable-halo" d="M ${r2.fin} ${yMid} H ${xJoin}"/>
      <path class="cable-halo" d="M ${xJoin} ${yTop} V ${yBot} H ${x} V ${yMenos}"/>

      <path class="cable-camino" d="M ${x} ${yMas} V ${yTop} H ${r1.x}"/>
      ${r1.svg}
      <path class="cable-camino" d="M ${r1.fin} ${yTop} H ${xJoin}"/>
      <path class="cable-camino" d="M ${xSplit} ${yTop} V ${yMid} H ${r2.x}"/>
      ${r2.svg}
      <path class="cable-camino" d="M ${r2.fin} ${yMid} H ${xJoin}"/>
      <path class="cable-camino" d="M ${xJoin} ${yTop} V ${yBot} H ${x} V ${yMenos}"/>

      <circle class="contacto-v" cx="${xSplit}" cy="${yTop}" r="4.2"/>
      <circle class="contacto-v" cx="${xJoin}" cy="${yTop}" r="4.2"/>
      <circle class="contacto-v" cx="${xSplit}" cy="${yMid}" r="4.2"/>
      <circle class="contacto-v" cx="${xJoin}" cy="${yMid}" r="4.2"/>

      <path class="flujo-linea" d="M ${x} ${yMas} V ${yTop} H ${r1.x}"/>
      <path class="flujo-linea" d="M ${r1.fin} ${yTop} H ${xJoin}"/>
      <path class="flujo-linea" d="M ${xSplit} ${yTop} V ${yMid} H ${r2.x}"/>
      <path class="flujo-linea" d="M ${r2.fin} ${yMid} H ${xJoin}"/>
      <path class="flujo-linea" d="M ${xJoin} ${yTop} V ${yBot} H ${x} V ${yMenos}"/>

      <g class="simbolo-pila simbolo-pila-visor">
        <line class="placa-mas-v" x1="${x - 20}" y1="${yMas}" x2="${x + 20}" y2="${yMas}"/>
        <line class="placa-menos-v" x1="${x - 10}" y1="${yMenos}" x2="${x + 10}" y2="${yMenos}"/>
        <text class="polaridad-v" x="${x - 32}" y="${yMas + 5}">+</text>
        <text class="polaridad-v" x="${x - 32}" y="${yMenos + 5}">−</text>
      </g>

      ${portadores(viaR1, 3, "par-flujo-1")}
      ${portadores(viaR2, 3, "par-flujo-2")}
      ${portadores(viaRetorno, 3, "par-flujo-ret")}

      ${capsula(92, 131, 50, "par-v", "9 V")}
      ${capsula(174, 28, 46, "", "R1")}
      ${capsula(254, 28, 86, "par-i1", "")}
      ${capsula(174, 126, 46, "", "R2")}
      ${capsula(254, 126, 86, "par-i2", "")}
    </svg>`;
    return visorWrap("", "Paralelo · 2 ramas", svg);
  }

  function ledCircuito() {
    const x = 50;
    const yTop = 76;
    const yBot = 166;
    const yMas = 112;
    const yMenos = 130;
    const r = zig(98, yTop);
    const diodo = led(206, yTop);
    const via = `M ${x} ${yMas} V ${yTop} H 310 V ${yBot} H ${x} V ${yMenos}`;
    const svg = `<svg id="led-dibujo" viewBox="0 0 360 206" class="dibujo dibujo-visor" role="img" aria-label="Pila, resistencia y LED en serie">
      <defs>
        <filter id="glow-led" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <path class="cable-halo" d="M ${x} ${yMas} V ${yTop} H 98"/>
      <path class="cable-halo" d="M ${r.fin} ${yTop} H 206"/>
      <path class="cable-halo" d="M ${diodo.catodo} ${yTop} H 310 V ${yBot} H ${x} V ${yMenos}"/>

      <path class="cable-camino" d="M ${x} ${yMas} V ${yTop} H 98"/>
      <g id="zig-led">${r.svg}</g>
      <path id="puente-led" class="cable-camino" d="M 98 ${yTop} H ${r.fin}" hidden/>
      <path class="cable-camino" d="M ${r.fin} ${yTop} H 206"/>
      ${diodo.svg}
      <path class="cable-camino" d="M ${diodo.catodo} ${yTop} H 310 V ${yBot} H ${x} V ${yMenos}"/>

      <path class="flujo-linea" d="M ${x} ${yMas} V ${yTop} H 98"/>
      <path class="flujo-linea" d="M ${r.fin} ${yTop} H 206"/>
      <path class="flujo-linea" d="M ${diodo.catodo} ${yTop} H 310 V ${yBot} H ${x} V ${yMenos}"/>

      <g class="simbolo-pila simbolo-pila-visor">
        <line class="placa-mas-v" x1="${x - 20}" y1="${yMas}" x2="${x + 20}" y2="${yMas}"/>
        <line class="placa-menos-v" x1="${x - 10}" y1="${yMenos}" x2="${x + 10}" y2="${yMenos}"/>
        <text class="polaridad-v" x="${x - 32}" y="${yMas + 5}">+</text>
        <text class="polaridad-v" x="${x - 32}" y="${yMenos + 5}">−</text>
      </g>

      ${portadores(via, 5)}

      ${capsula((r.x + r.fin) / 2, 114, 42, "", "R")}
      ${capsula(216, 114, 58, "", "LED")}
    </svg>`;
    return visorWrap("estado-led", "Protegido", svg, "visor-led");
  }

  function divisor() {
    const x = 46;
    const yTop = 76;
    const yBot = 166;
    const yMas = 112;
    const yMenos = 130;
    const cuerpo = zigLargo(98, yTop, 9);
    const svg = `<svg id="pot-svg" viewBox="0 0 360 198" class="dibujo dibujo-visor vivo" role="img" aria-label="Potenciómetro como divisor de tensión">
      <path class="cable-halo" d="M ${x} ${yMas} V ${yTop} H ${cuerpo.x}"/>
      <path class="cable-halo" d="M ${cuerpo.fin} ${yTop} H 312 V ${yBot} H ${x} V ${yMenos}"/>
      <path class="cable-halo" d="M 100 44 H 268"/>

      <path class="cable-camino" d="M ${x} ${yMas} V ${yTop} H ${cuerpo.x}"/>
      ${cuerpo.svg}
      <path class="cable-camino" d="M ${cuerpo.fin} ${yTop} H 312 V ${yBot} H ${x} V ${yMenos}"/>

      <path class="riel-salida" d="M 100 44 H 268"/>
      <line class="guia-nodo" x1="98" y1="36" x2="98" y2="72"/>
      <line class="guia-nodo" x1="242" y1="80" x2="242" y2="112"/>

      <g class="simbolo-pila simbolo-pila-visor">
        <line class="placa-mas-v" x1="${x - 20}" y1="${yMas}" x2="${x + 20}" y2="${yMas}"/>
        <line class="placa-menos-v" x1="${x - 10}" y1="${yMenos}" x2="${x + 10}" y2="${yMenos}"/>
        <text class="polaridad-v" x="${x - 32}" y="${yMas + 5}">+</text>
        <text class="polaridad-v" x="${x - 32}" y="${yMenos + 5}">−</text>
      </g>

      <circle class="contacto-v" cx="98" cy="${yTop}" r="4.2"/>
      <circle class="contacto-v" cx="242" cy="${yTop}" r="4.2"/>
      <circle class="borne-salida-halo" cx="268" cy="44" r="7.5"/>
      <circle class="borne-salida" cx="268" cy="44" r="4.2"/>

      <path id="cursor" class="palanca-v" d="M 160 44 L 168 62"/>
      <polygon id="cursor-punta" class="flecha-cursor-v" points="170,68 161,58 171,54"/>

      ${capsula(98, 22, 72, "", "Entrada")}
      ${capsula(282, 20, 114, "etiq-vout", "Salida · 4,5 V")}
      ${capsula(242, 126, 90, "", "Referencia")}
    </svg>`;
    return visorWrap("estado-div", "Divisor ideal", svg, "visor-div");
  }

  function rcMini() {
    const x = 36;
    const yTop = 44;
    const yBot = 122;
    const yMas = 74;
    const yMenos = 92;
    const r = zig(72, yTop);
    const via = `M ${x} ${yMas} V ${yTop} H 196 V ${yBot} H ${x} V ${yMenos}`;
    const svg = `<svg id="rc-esquema" viewBox="0 0 228 148" class="dibujo dibujo-visor" role="img" aria-label="Resistencia y condensador electrolítico en serie">
      <path class="cable-halo" d="M ${x} ${yMas} V ${yTop} H ${r.x}"/>
      <path class="cable-halo" d="M ${r.fin} ${yTop} H 142"/>
      <path class="cable-halo" d="M 164 ${yTop} H 196 V ${yBot} H ${x} V ${yMenos}"/>

      <path class="cable-camino" d="M ${x} ${yMas} V ${yTop} H ${r.x}"/>
      ${r.svg}
      <path class="cable-camino" d="M ${r.fin} ${yTop} H 142"/>
      <line class="placa-mas-v" x1="142" y1="28" x2="142" y2="60"/>
      <path class="placa-curva-v" d="M 160 28 Q 148 44 160 60"/>
      <rect id="rc-nivel" class="carga-v" x="147" y="42" width="7" height="0"/>
      <text class="polaridad-v" x="132" y="22">+</text>
      <text class="polaridad-v" x="163" y="22">−</text>
      <path class="cable-camino" d="M 160 ${yTop} H 196 V ${yBot} H ${x} V ${yMenos}"/>

      <path class="flujo-linea" d="M ${x} ${yMas} V ${yTop} H ${r.x}"/>
      <path class="flujo-linea" d="M ${r.fin} ${yTop} H 142"/>
      <path class="flujo-linea" d="M 160 ${yTop} H 196 V ${yBot} H ${x} V ${yMenos}"/>

      <g class="simbolo-pila simbolo-pila-visor">
        <line class="placa-mas-v" x1="${x - 16}" y1="${yMas}" x2="${x + 16}" y2="${yMas}"/>
        <line class="placa-menos-v" x1="${x - 8}" y1="${yMenos}" x2="${x + 8}" y2="${yMenos}"/>
        <text class="polaridad-v" x="${x - 27}" y="${yMas + 5}">+</text>
        <text class="polaridad-v" x="${x - 27}" y="${yMenos + 5}">−</text>
      </g>

      ${portadores(via, 4)}

      ${capsula((r.x + r.fin) / 2, 78, 34, "", "R")}
      ${capsula(151, 86, 34, "", "C")}
    </svg>`;
    return visorWrap("estado-rc", "En reposo", svg, "visor-rc");
  }

  function llave() {
    const x = 40;
    const yTop = 44;
    const yBase = 128;
    const yBot = 198;
    const yMas = 114;
    const yMenos = 132;
    const xTap = 66;
    const ySwA = 70;
    const ySwB = 104;
    const rc = zig(92, yTop);
    const diodo = led(190, yTop);
    const rb = zig(112, yBase);
    const bjt = npn(266, yBase);
    const via = `M ${x} ${yMas} V ${yTop} H ${bjt.c.x} V ${yBot} H ${x} V ${yMenos}`;
    const viaBase = `M ${xTap} ${yTop} V ${yBase} H ${bjt.b.x}`;
    const svg = `<svg id="llave-svg" viewBox="0 0 360 228" class="dibujo dibujo-visor" role="img" aria-label="Transistor NPN como interruptor de un LED">
      <path class="cable-halo" d="M ${x} ${yMas} V ${yTop} H ${rc.x}"/>
      <path class="cable-halo" d="M ${rc.fin} ${yTop} H 190"/>
      <path class="cable-halo" d="M ${diodo.catodo} ${yTop} H ${bjt.c.x} V ${bjt.c.y}"/>
      <path class="cable-halo" d="M ${bjt.e.x} ${bjt.e.y} V ${yBot} H ${x} V ${yMenos}"/>
      <path class="cable-halo" d="M ${xTap} ${yTop} V ${ySwA}"/>
      <path class="cable-halo" d="M ${xTap} ${ySwB} V ${yBase} H ${rb.x}"/>
      <path class="cable-halo" d="M ${rb.fin} ${yBase} H ${bjt.b.x}"/>

      <path class="cable-camino" d="M ${x} ${yMas} V ${yTop} H ${rc.x}"/>
      ${rc.svg}
      <path class="cable-camino" d="M ${rc.fin} ${yTop} H 190"/>
      ${diodo.svg}
      <path class="cable-camino" d="M ${diodo.catodo} ${yTop} H ${bjt.c.x} V ${bjt.c.y}"/>
      ${bjt.svg}
      <path class="cable-camino" d="M ${bjt.e.x} ${bjt.e.y} V ${yBot} H ${x} V ${yMenos}"/>

      <path class="cable-camino" d="M ${xTap} ${yTop} V ${ySwA}"/>
      <g id="sw-llave-brazo" class="palanca-brazo" transform="translate(${xTap},${ySwA}) rotate(-32)">
        <line class="palanca-v" x1="0" y1="0" x2="0" y2="${ySwB - ySwA}"/>
        <circle class="palanca-punta" cx="0" cy="${ySwB - ySwA}" r="3"/>
      </g>
      <circle class="contacto-v" cx="${xTap}" cy="${ySwA}" r="4.5"/>
      <circle class="contacto-v" cx="${xTap}" cy="${ySwB}" r="4.5"/>
      <path class="cable-camino" d="M ${xTap} ${ySwB} V ${yBase} H ${rb.x}"/>
      ${rb.svg}
      <path class="cable-camino" d="M ${rb.fin} ${yBase} H ${bjt.b.x}"/>

      <path class="flujo-linea" d="M ${x} ${yMas} V ${yTop} H ${bjt.c.x} V ${yBot} H ${x} V ${yMenos}"/>
      <path class="flujo-linea" d="M ${xTap} ${yTop} V ${yBase} H ${bjt.b.x}"/>

      <g class="simbolo-pila simbolo-pila-visor">
        <line class="placa-mas-v" x1="${x - 18}" y1="${yMas}" x2="${x + 18}" y2="${yMas}"/>
        <line class="placa-menos-v" x1="${x - 9}" y1="${yMenos}" x2="${x + 9}" y2="${yMenos}"/>
        <text class="polaridad-v" x="${x - 29}" y="${yMas + 5}">+</text>
        <text class="polaridad-v" x="${x - 29}" y="${yMenos + 5}">−</text>
      </g>

      ${portadores(via, 5)}
      ${portadores(viaBase, 2)}

      ${capsula((rc.x + rc.fin) / 2, 78, 44, "", "Rc")}
      ${capsula(202, 78, 52, "", "LED")}
      ${capsula((rb.x + rb.fin) / 2, 162, 44, "", "Rb")}
    </svg>`;
    return `${visorWrap("estado-llave", "Corte · apagado", svg, "visor-llave")}
    <div class="to92" aria-hidden="true">
      <div class="cara"><span>BC547<br>cara plana</span></div>
      <div class="patas-to"><i>C</i><i>B</i><i>E</i></div>
    </div>`;
  }

  function multimetroCompacto(cx, topY, modo, lecturaCustom) {
    const lectura =
      lecturaCustom ||
      (modo === "corriente" ? "9,0 mA" : modo === "ohm" ? "1,00 kΩ" : "9,00 V");
    const ang = modo === "corriente" ? 0 : modo === "ohm" ? 42 : -42;
    const jackY = topY + 97;
    const ma = { x: cx - 26, y: jackY };
    const com = { x: cx, y: jackY };
    const vo = { x: cx + 26, y: jackY };
    const maAct = modo === "corriente";
    const voAct = modo !== "corriente";
    const svg = `<g class="dmm-compacto">
      <rect class="dmm-cuerpo" x="${cx - 46}" y="${topY}" width="92" height="114" rx="10"/>
      <rect class="dmm-lcd" x="${cx - 36}" y="${topY + 8}" width="72" height="23" rx="4"/>
      <text class="dmm-lcd-txt" x="${cx + 31}" y="${topY + 24}" text-anchor="end">${lectura}</text>

      <g class="dmm-dial" transform="translate(${cx},${topY + 62})">
        <circle class="dmm-aro" r="16"/>
        <text class="dmm-marca${modo === "tension" ? " act" : ""}" x="-17" y="-11" text-anchor="end">V</text>
        <text class="dmm-marca${modo === "corriente" ? " act" : ""}" x="0" y="-20" text-anchor="middle">mA</text>
        <text class="dmm-marca${modo === "ohm" ? " act" : ""}" x="17" y="-11" text-anchor="start">Ω</text>
        <g transform="rotate(${ang})">
          <rect class="dmm-perilla" x="-3" y="-12" width="6" height="24" rx="3"/>
          <circle class="dmm-punta" cx="0" cy="-8.5" r="2.1"/>
        </g>
      </g>

      <text class="dmm-borna-txt" x="${ma.x}" y="${jackY - 9}" text-anchor="middle">mA</text>
      <text class="dmm-borna-txt" x="${com.x}" y="${jackY - 9}" text-anchor="middle">COM</text>
      <text class="dmm-borna-txt" x="${vo.x}" y="${jackY - 9}" text-anchor="middle">VΩ</text>

      <circle class="dmm-borna${maAct ? " roja" : ""}" cx="${ma.x}" cy="${jackY}" r="5.5"/>
      <circle class="dmm-borna negra" cx="${com.x}" cy="${jackY}" r="5.5"/>
      <circle class="dmm-borna${voAct ? " roja" : ""}" cx="${vo.x}" cy="${jackY}" r="5.5"/>
    </g>`;
    return { ma, com, vo, svg };
  }

  function puntaCola(tipX, tipY, angDeg) {
    const rad = (angDeg * Math.PI) / 180;
    return {
      x: +(tipX - Math.sin(rad) * 32).toFixed(1),
      y: +(tipY + Math.cos(rad) * 32).toFixed(1),
    };
  }

  function puntaPrueba(tipX, tipY, angDeg, esRoja) {
    const cls = esRoja ? "punta-mango roja" : "punta-mango negra";
    return `<g transform="translate(${tipX},${tipY}) rotate(${angDeg})">
      <line class="punta-aguja" x1="0" y1="0" x2="0" y2="11"/>
      <rect class="punta-collar" x="-4.5" y="10" width="9" height="4" rx="1.5"/>
      <rect class="${cls}" x="-3.8" y="14" width="7.6" height="20" rx="3"/>
    </g>`;
  }

  function medirTension() {
    const x = 42;
    const yTop = 64;
    const yBot = 244;
    const yMas = 136;
    const yMenos = 154;
    const r = zig(156, yTop);
    const dmm = multimetroCompacto(180, 96, "tension");
    const cRed = puntaCola(r.x, yTop + 2, 32);
    const cBlk = puntaCola(r.fin, yTop + 2, -32);
    const svg = `<svg viewBox="0 0 360 262" class="dibujo dibujo-visor vivo" role="img" aria-label="Multímetro digital en paralelo midiendo +9,00 V con punta roja en el lado positivo">
      <path class="cable-halo" d="M ${x} ${yMas} V ${yTop} H ${r.x}"/>
      <path class="cable-halo" d="M ${r.fin} ${yTop} H 318 V ${yBot} H ${x} V ${yMenos}"/>

      <path class="cable-camino" d="M ${x} ${yMas} V ${yTop} H ${r.x}"/>
      ${r.svg}
      <path class="cable-camino" d="M ${r.fin} ${yTop} H 318 V ${yBot} H ${x} V ${yMenos}"/>

      <g class="simbolo-pila simbolo-pila-visor">
        <line class="placa-mas-v" x1="${x - 20}" y1="${yMas}" x2="${x + 20}" y2="${yMas}"/>
        <line class="placa-menos-v" x1="${x - 10}" y1="${yMenos}" x2="${x + 10}" y2="${yMenos}"/>
        <text class="polaridad-v" x="${x - 32}" y="${yMas + 5}">+</text>
        <text class="polaridad-v" x="${x - 32}" y="${yMenos + 5}">−</text>
      </g>

      ${dmm.svg}
      <path class="cable-dmm-negro" d="M ${dmm.com.x} ${dmm.com.y} C ${dmm.com.x} 214, 266 226, 260 156 C 256 124, 240 112, ${cBlk.x} ${cBlk.y}"/>
      <path d="M ${dmm.vo.x} ${dmm.vo.y} C ${dmm.vo.x + 10} 232, 92 238, 98 158 C 102 124, 118 112, ${cRed.x} ${cRed.y}" fill="none" stroke="#0b1117" stroke-width="5.6" stroke-linecap="round"/>
      <path class="cable-dmm-rojo" d="M ${dmm.vo.x} ${dmm.vo.y} C ${dmm.vo.x + 10} 232, 92 238, 98 158 C 102 124, 118 112, ${cRed.x} ${cRed.y}"/>
      <circle fill="#ef4444" stroke="#fca5a5" stroke-width="0.9" cx="${dmm.vo.x}" cy="${dmm.vo.y}" r="3.6"/>
      <circle fill="#cbd5e1" stroke="#f8fafc" stroke-width="0.9" cx="${dmm.com.x}" cy="${dmm.com.y}" r="3.6"/>

      ${puntaPrueba(r.x, yTop + 2, 32, true)}
      ${puntaPrueba(r.fin, yTop + 2, -32, false)}
      <circle class="contacto-v" cx="${r.x}" cy="${yTop}" r="3.5"/>
      <circle class="contacto-v" cx="${r.fin}" cy="${yTop}" r="3.5"/>

      ${capsula((r.x + r.fin) / 2, 24, 44, "", "R")}
      ${capsula(114, 42, 32, "", "+")}
      ${capsula(246, 42, 32, "", "−")}
    </svg>`;
    return visorWrap("", "En paralelo · con pila", svg);
  }

  function medirCorriente() {
    const x = 42;
    const yTop = 62;
    const yBot = 236;
    const yMas = 132;
    const yMenos = 150;
    const r = zig(156, yTop);
    const dmm = multimetroCompacto(180, 92, "corriente");
    const cBlk = puntaCola(124, yBot, -108);
    const cRed = puntaCola(236, yBot, 108);
    const svg = `<svg viewBox="0 0 360 262" class="dibujo dibujo-visor vivo" role="img" aria-label="Multímetro digital en serie midiendo +9,0 mA con punta roja donde entra la corriente">
      <path class="cable-halo" d="M ${x} ${yMas} V ${yTop} H ${r.x}"/>
      <path class="cable-halo" d="M ${r.fin} ${yTop} H 318 V ${yBot} H 236"/>
      <path class="cable-halo" d="M 124 ${yBot} H ${x} V ${yMenos}"/>

      <path class="cable-camino" d="M ${x} ${yMas} V ${yTop} H ${r.x}"/>
      ${r.svg}
      <path class="cable-camino" d="M ${r.fin} ${yTop} H 318 V ${yBot} H 236"/>
      <path class="cable-camino" d="M 124 ${yBot} H ${x} V ${yMenos}"/>

      <g class="simbolo-pila simbolo-pila-visor">
        <line class="placa-mas-v" x1="${x - 20}" y1="${yMas}" x2="${x + 20}" y2="${yMas}"/>
        <line class="placa-menos-v" x1="${x - 10}" y1="${yMenos}" x2="${x + 10}" y2="${yMenos}"/>
        <text class="polaridad-v" x="${x - 32}" y="${yMas + 5}">+</text>
        <text class="polaridad-v" x="${x - 32}" y="${yMenos + 5}">−</text>
      </g>

      ${dmm.svg}
      <path class="cable-dmm-negro" d="M ${dmm.com.x} ${dmm.com.y} C ${dmm.com.x - 14} 214, 98 206, ${cBlk.x} ${cBlk.y}"/>
      <path d="M ${dmm.ma.x} ${dmm.ma.y} C ${dmm.ma.x + 8} 222, 268 206, ${cRed.x} ${cRed.y}" fill="none" stroke="#0b1117" stroke-width="5.6" stroke-linecap="round"/>
      <path class="cable-dmm-rojo" d="M ${dmm.ma.x} ${dmm.ma.y} C ${dmm.ma.x + 8} 222, 268 206, ${cRed.x} ${cRed.y}"/>
      <circle fill="#ef4444" stroke="#fca5a5" stroke-width="0.9" cx="${dmm.ma.x}" cy="${dmm.ma.y}" r="3.6"/>
      <circle fill="#cbd5e1" stroke="#f8fafc" stroke-width="0.9" cx="${dmm.com.x}" cy="${dmm.com.y}" r="3.6"/>

      ${puntaPrueba(236, yBot, 108, true)}
      ${puntaPrueba(124, yBot, -108, false)}
      <circle class="contacto-v" cx="124" cy="${yBot}" r="3.8"/>
      <circle class="contacto-v" cx="236" cy="${yBot}" r="3.8"/>

      ${capsula((r.x + r.fin) / 2, 24, 44, "", "R")}
      ${capsula(276, 114, 74, "", "En serie")}
    </svg>`;
    return visorWrap("", "En serie · clavija mA", svg);
  }

  function medirOhm() {
    const r = zig(156, 76);
    const dmm = multimetroCompacto(180, 120, "ohm");
    const cRed = puntaCola(r.fin, 78, -32);
    const cBlk = puntaCola(r.x, 78, 32);
    const svg = `<svg viewBox="0 0 360 258" class="dibujo dibujo-visor" role="img" aria-label="Multímetro digital midiendo 1,00 kΩ sin pila">
      <path class="cable-camino" d="M 88 76 H ${r.x}"/>
      ${r.svg}
      <path class="cable-camino" d="M ${r.fin} 76 H 272"/>

      ${dmm.svg}
      <path class="cable-dmm-rojo" d="M ${dmm.vo.x} ${dmm.vo.y} C ${dmm.vo.x + 26} ${dmm.vo.y + 18}, 270 218, 258 162 C 252 132, 236 118, ${cRed.x} ${cRed.y}"/>
      <path class="cable-dmm-negro" d="M ${dmm.com.x} ${dmm.com.y} C ${dmm.com.x - 10} ${dmm.com.y + 28}, 96 246, 98 168 C 99 134, 118 118, ${cBlk.x} ${cBlk.y}"/>
      <circle fill="#ef4444" stroke="#fca5a5" stroke-width="0.9" cx="${dmm.vo.x}" cy="${dmm.vo.y}" r="3.6"/>
      <circle fill="#cbd5e1" stroke="#f8fafc" stroke-width="0.9" cx="${dmm.com.x}" cy="${dmm.com.y}" r="3.6"/>

      ${puntaPrueba(r.fin, 78, -32, true)}
      ${puntaPrueba(r.x, 78, 32, false)}
      <circle class="contacto-v" cx="${r.x}" cy="76" r="3.5"/>
      <circle class="contacto-v" cx="${r.fin}" cy="76" r="3.5"/>

      ${capsula(82, 24, 134, "", "Pila desconectada")}
      ${capsula((r.x + r.fin) / 2, 46, 44, "", "R")}
    </svg>`;
    return visorWrap("", "Sin pila · en reposo", svg);
  }

  function icono(id) {
    const s = 'fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    const cuerpo = {
      camino: `<line class="icono-trazo" ${s} x1="2" y1="12" x2="8" y2="12"/>
        <circle class="icono-nodo" cx="8" cy="12" r="1.8"/>
        <line class="icono-acento" ${s} x1="8.5" y1="12" x2="15.5" y2="5.5"/>
        <circle class="icono-nodo" cx="16" cy="12" r="1.8"/>
        <line class="icono-trazo" ${s} x1="16" y1="12" x2="22" y2="12"/>`,
      ohm: `<text class="icono-omega" x="12" y="17.5">Ω</text>`,
      colores: `<line class="icono-trazo" ${s} x1="1" y1="12" x2="4" y2="12"/>
        <rect class="icono-trazo" x="4" y="8" width="16" height="8" rx="2" fill="none" stroke-width="2"/>
        <line x1="8" y1="8" x2="8" y2="16" stroke="#7a3e22" stroke-width="2"/>
        <line x1="11" y1="8" x2="11" y2="16" stroke="#1b1b1b" stroke-width="2"/>
        <line x1="14" y1="8" x2="14" y2="16" stroke="#d23b2f" stroke-width="2"/>
        <line class="icono-trazo" ${s} x1="20" y1="12" x2="23" y2="12"/>`,
      redes: `<path class="icono-trazo" ${s} d="M2 6 H6 M2 18 H6 M6 6 V18 M18 6 V18 M18 6 H22 M18 18 H22"/>
        <circle class="icono-nodo" cx="6" cy="6" r="1.5"/><circle class="icono-nodo" cx="6" cy="18" r="1.5"/>
        <circle class="icono-nodo" cx="18" cy="6" r="1.5"/><circle class="icono-nodo" cx="18" cy="18" r="1.5"/>
        <polyline class="icono-acento" ${s} points="6,6 9,3 12,9 15,3 18,6"/>
        <polyline class="icono-acento" ${s} points="6,18 9,15 12,21 15,15 18,18"/>`,
      led: `<line class="icono-trazo" ${s} x1="2" y1="12" x2="7" y2="12"/>
        <path class="icono-trazo" ${s} d="M7 7 L14 12 L7 17 Z"/>
        <line class="icono-trazo" ${s} x1="14" y1="7" x2="14" y2="17"/>
        <line class="icono-trazo" ${s} x1="14" y1="12" x2="22" y2="12"/>
        <path class="icono-acento" ${s} d="M16.5 5.5 l4 -3.2 M18.5 8 l4 -3.2"/>`,
      divisor: `<polyline class="icono-trazo" ${s} points="2,12 5,8 8,16 11,8 14,16 17,8 20,12 22,12"/>
        <path class="icono-acento" ${s} d="M8 4.5 L14.5 13.5"/>
        <path class="icono-acento" ${s} d="M14.5 13.5 l-3.4 -1.1 0.5 3.5"/>`,
      condensador: `<line class="icono-trazo" ${s} x1="2" y1="12" x2="9" y2="12"/>
        <line class="icono-trazo" ${s} x1="9" y1="5" x2="9" y2="19"/>
        <path class="icono-trazo" ${s} d="M15 5 Q10.5 12 15 19"/>
        <line class="icono-trazo" ${s} x1="15.5" y1="12" x2="22" y2="12"/>
        <text class="icono-mas" x="11.2" y="4.2">+</text>`,
      llave: `<circle class="icono-trazo" ${s} cx="13" cy="12" r="7"/>
        <line class="icono-trazo" ${s} x1="2" y1="12" x2="9" y2="12"/>
        <line class="icono-trazo" ${s} x1="9" y1="7.2" x2="9" y2="16.8"/>
        <line class="icono-trazo" ${s} x1="9" y1="8.2" x2="13" y2="4.5"/>
        <line class="icono-trazo" ${s} x1="13" y1="4.5" x2="13" y2="1.5"/>
        <line class="icono-trazo" ${s} x1="9" y1="15.8" x2="13" y2="18.2"/>
        <path class="icono-acento" ${s} d="M13 18.2 L13 22.5"/>
        <path class="icono-acento" ${s} d="M13 22.5 l-2.4 -2.5 3.4 -0.1"/>`,
      medir: `<circle class="icono-trazo" ${s} cx="12" cy="12" r="7"/>
        <text class="icono-v" x="12" y="15.8">V</text>
        <line class="icono-acento" ${s} x1="1.5" y1="12" x2="5" y2="12"/>
        <line class="icono-acento" ${s} x1="19" y1="12" x2="22.5" y2="12"/>`,
    };
    const interior = cuerpo[id] || cuerpo.camino;
    return `<svg class="icono-est" viewBox="0 0 24 24" aria-hidden="true">${interior}</svg>`;
  }

  function mini(id, interior) {
    const svg = `<svg class="dibujo dibujo-visor quiz-svg" viewBox="0 0 360 92" role="img" aria-label="${id}">${interior}</svg>`;
    return visorWrap("", "Repaso", svg);
  }

  function quiz(id) {
    const r = zig(150, 36);
    const mapas = {
      abierto: mini(
        "camino",
        `<path class="cable-camino ok-luz mal-luz" d="M40 46 H164 M196 46 H300"/>
         <g class="lampara-visor" transform="translate(180,46)">
           <circle class="vidrio-v" r="16"/>
           <path class="filamento-v" d="M-6 7 L-6 1 C-8 -8, -2 -8, -2 1 L-2 7 M2 7 L2 1 C2 -8, 8 -8, 6 1 L6 7"/>
           <rect class="casquillo-v" x="-7" y="12" width="14" height="5" rx="2"/>
         </g>`,
      ),
      ohm: mini(
        "ohm",
        `${capsula(180, 46, 136, "", "I = V / R", "quiz-capsula ok-luz mal-luz")}`,
      ),
      serie: mini(
        "serie",
        `<path class="cable-camino ok-luz mal-luz" d="M40 46 H86 M134 46 H186 M234 46 H320"/>
         ${zig(86, 46).svg}${zig(186, 46).svg}
         <circle class="contacto-v ok-luz mal-luz" cx="40" cy="46" r="3.5"/>
         <circle class="contacto-v ok-luz mal-luz" cx="320" cy="46" r="3.5"/>
         ${capsula(110, 74, 42, "", "R1")}
         ${capsula(210, 74, 42, "", "R2")}`,
      ),
      paralelo: mini(
        "paralelo",
        `<path class="cable-camino ok-luz mal-luz" d="M48 46 H92 M92 26 V66 M92 26 H156 M204 26 H268 M92 66 H156 M204 66 H268 M268 26 V66 M268 46 H312"/>
         ${zig(156, 26).svg}${zig(156, 66).svg}
         <circle class="contacto-v ok-luz mal-luz" cx="92" cy="46" r="3.6"/>
         <circle class="contacto-v ok-luz mal-luz" cx="268" cy="46" r="3.6"/>
         <circle class="contacto-v" cx="92" cy="26" r="3"/>
         <circle class="contacto-v" cx="268" cy="26" r="3"/>
         <circle class="contacto-v" cx="92" cy="66" r="3"/>
         <circle class="contacto-v" cx="268" cy="66" r="3"/>`,
      ),
      color: mini(
        "color",
        `<path class="cable-camino" d="M36 46 H90 M270 46 H324"/>
         <rect class="quiz-res-cuerpo" x="90" y="34" width="180" height="24" rx="12"/>
         <line x1="122" y1="34" x2="122" y2="58" stroke="#7a3e22" stroke-width="8"/>
         <line x1="146" y1="34" x2="146" y2="58" stroke="#1b1b1b" stroke-width="8"/>
         <line x1="170" y1="34" x2="170" y2="58" stroke="#d23b2f" stroke-width="8"/>
         <line class="ok-luz mal-luz" x1="234" y1="34" x2="234" y2="58" stroke="#d4a017" stroke-width="8"/>`,
      ),
      led: mini(
        "led",
        `<path class="cable-camino ok-luz mal-luz" d="M70 46 H162 M180 46 H290"/>
         ${led(162, 46).svg}
         ${capsula(228, 72, 66, "", "cátodo")}`,
      ),
      metro: mini(
        "metro",
        `<path class="cable-camino" d="M84 36 H150 M198 36 H264"/>
         ${r.svg}
         <path class="cable-dmm-rojo ok-luz mal-luz" d="M168 68 L150 42"/>
         <path class="cable-dmm-negro ok-luz mal-luz" d="M180 68 L198 42"/>
         <circle class="contacto-v" cx="150" cy="36" r="3.4"/>
         <circle class="contacto-v" cx="198" cy="36" r="3.4"/>
         <circle class="medidor-v" cx="174" cy="68" r="13"/>
         <text class="sim-v quiz-sim-v" x="174" y="73" text-anchor="middle">V</text>`,
      ),
      rc: mini(
        "rc",
        `<path class="quiz-curva ok-luz mal-luz" d="M36 68 C82 68 92 30 142 30 C182 30 192 40 232 28"/>
         <path class="cable-camino" d="M236 46 H252 M270 46 H308"/>
         <line class="placa-mas-v" x1="252" y1="26" x2="252" y2="66"/>
         <path class="placa-curva-v" d="M272 26 Q260 46 272 66"/>
         <text class="polaridad-v" x="239" y="24">+</text>
         ${capsula(138, 16, 30, "", "τ")}`,
      ),
      divisor: mini(
        "divisor",
        `<path class="cable-camino" d="M40 52 H96 M224 52 H320"/>
         ${zigLargo(96, 52, 8).svg}
         <path class="palanca-v ok-luz mal-luz" d="M148 24 L160 44"/>
         <polygon class="flecha-cursor-v ok-luz mal-luz" points="164,50 153,40 164,37"/>
         ${capsula(226, 24, 72, "", "salida")}`,
      ),
      llave: mini(
        "llave",
        `<path class="cable-camino ok-luz mal-luz" d="M90 46 H150 M180 16 V6 M180 76 V86"/>
         ${npn(180, 46).svg}`,
      ),
    };
    return mapas[id] || mini(id, "");
  }

  function huecos() {
    let s = "";
    for (let i = 0; i < 12; i += 1) {
      const x = 46 + i * 17;
      s += `<circle class="hoyo-d" cx="${x}" cy="22" r="2.4"/><circle class="hoyo-d" cx="${x}" cy="40" r="2.4"/>`;
    }
    const xs = [56, 72, 88, 104, 120, 168, 184, 200, 216, 232];
    [74, 94, 114, 134, 154].forEach((y) => {
      xs.forEach((x) => {
        s += `<circle class="hoyo-d" cx="${x}" cy="${y}" r="2.6"/>`;
      });
    });
    return s;
  }

  function etiquetaClara(x, y, texto, ancla) {
    const anchor = ancla || "start";
    const w = Math.max(34, [...String(texto)].length * 6.5 + 10);
    let rx = x - 4;
    if (anchor === "middle") rx = x - w / 2;
    if (anchor === "end") rx = x - w + 4;
    return `<g class="etiq-grupo">
      <rect class="etiq-fondo" x="${rx}" y="${y - 11}" width="${w}" height="15" rx="3"/>
      <text class="etiqueta-clara" text-anchor="${anchor}" x="${x}" y="${y}">${texto}</text>
    </g>`;
  }

  function resVert(x, yA, yB, bandas) {
    const y0 = Math.min(yA, yB);
    const y1 = Math.max(yA, yB);
    const span = y1 - y0;
    const pad = span >= 36 ? 9 : 5;
    const top = y0 + pad;
    const bot = y1 - pad;
    const h = Math.max(14, bot - top);
    const cols = bandas || ["#7a3e22", "#1b1b1b", "#d23b2f", "#c9a227"];
    let s = `<line class="pata-res" x1="${x}" y1="${y0}" x2="${x}" y2="${top}"/>`;
    s += `<line class="pata-res" x1="${x}" y1="${bot}" x2="${x}" y2="${y1}"/>`;
    s += `<rect class="res-cuerpo" x="${x - 6}" y="${top}" width="12" height="${h}" rx="2.5"/>`;
    cols.forEach((c, i) => {
      const by = top + 4 + (i * (h - 8)) / Math.max(1, cols.length - 1);
      s += `<line x1="${x - 5.5}" y1="${by.toFixed(1)}" x2="${x + 5.5}" y2="${by.toFixed(1)}" stroke="${c}" stroke-width="2.2"/>`;
    });
    return s;
  }

  function ledFisico(xLarga, yLarga, xCorta, yCorta) {
    const cx = (xLarga + xCorta) / 2;
    const cy = (yLarga + yCorta) / 2;
    return `<g class="led-fisico">
      <line class="pata-res" x1="${xLarga}" y1="${yLarga}" x2="${cx - 2}" y2="${cy}"/>
      <line class="pata-corta" x1="${xCorta}" y1="${yCorta}" x2="${cx + 4}" y2="${cy}"/>
      <ellipse class="led-capsula" cx="${cx}" cy="${cy}" rx="9" ry="7"/>
      <line class="led-plana" x1="${cx + 7}" y1="${cy - 5}" x2="${cx + 7}" y2="${cy + 5}"/>
    </g>`;
  }

  function electroFisico(cx, yPlus, yMinus) {
    const y0 = Math.min(yPlus, yMinus);
    const y1 = Math.max(yPlus, yMinus);
    const top = y0 + 4;
    const h = Math.max(18, y1 - y0 - 8);
    const stripeX = cx + 5;
    return `<g class="electro-fisico">
      <line class="pata-res" x1="${cx}" y1="${yPlus}" x2="${cx}" y2="${top}"/>
      <line class="pata-res" x1="${cx}" y1="${top + h}" x2="${cx}" y2="${yMinus}"/>
      <rect class="electro-cuerpo" x="${cx - 9}" y="${top}" width="18" height="${h}" rx="4"/>
      <rect class="electro-raya" x="${stripeX}" y="${top + 2}" width="3.5" height="${h - 4}" rx="1"/>
      <text class="polaridad" x="${cx - 14}" y="${top + 10}">+</text>
    </g>`;
  }

  function tablero(extra, nota, estadoTxt, conMedidor) {
    const bandas = [74, 94, 114, 134, 154]
      .map(
        (y) =>
          `<rect class="neto-v" x="48" y="${y - 7}" width="80" height="14" rx="4"/><rect class="neto-v" x="160" y="${y - 7}" width="80" height="14" rx="4"/>`,
      )
      .join("");
    const vbW = conMedidor ? 364 : 292;
    const body = `<svg viewBox="0 0 ${vbW} 186" class="dibujo dibujo-visor dibujo-proto" role="img" aria-label="Protoboard en banco de pruebas">
        <rect class="cuerpo-proto-v" x="10" y="8" width="248" height="170" rx="12"/>
        <rect class="riel-mas-v" x="34" y="14" width="214" height="16" rx="4"/>
        <rect class="riel-menos-v" x="34" y="32" width="214" height="16" rx="4"/>
        <text class="polaridad-riel mas" x="22" y="26" text-anchor="middle">+</text>
        <text class="polaridad-riel menos" x="22" y="44" text-anchor="middle">−</text>
        <rect class="zanja-v" x="136" y="64" width="16" height="104" rx="3"/>
        ${bandas}
        ${huecos()}
        ${extra}
      </svg>`;
    return `<figure class="placa-fig placa-fig-visor">
      ${visorWrap("", estadoTxt || "Banco de pruebas", body)}
      <figcaption>${nota}</figcaption>
    </figure>`;
  }

  function medidorLateral(modo, lectura, tipRed, tipBlk, angRed, angBlk) {
    const scale = 0.84;
    const ox = 270;
    const oy = 42;
    const dmm = multimetroCompacto(46, 0, modo, lectura);
    const sx = (p) => +(ox + p.x * scale).toFixed(1);
    const sy = (p) => +(oy + p.y * scale).toFixed(1);
    const voPt = { x: sx(dmm.vo), y: sy(dmm.vo) };
    const maPt = { x: sx(dmm.ma), y: sy(dmm.ma) };
    const comPt = { x: sx(dmm.com), y: sy(dmm.com) };
    const rJack = modo === "corriente" ? maPt : voPt;
    const cRed = puntaCola(tipRed.x, tipRed.y, angRed);
    const cBlk = puntaCola(tipBlk.x, tipBlk.y, angBlk);
    return `<g transform="translate(${ox},${oy}) scale(${scale})">${dmm.svg}</g>
      <path class="cable-dmm-negro" d="M ${comPt.x} ${comPt.y} C ${comPt.x - 16} 166, 224 166, ${cBlk.x} ${cBlk.y}"/>
      <path d="M ${rJack.x} ${rJack.y} C ${rJack.x - 2} 174, 208 174, ${cRed.x} ${cRed.y}" fill="none" stroke="#0b1117" stroke-width="5" stroke-linecap="round"/>
      <path class="cable-dmm-rojo" d="M ${rJack.x} ${rJack.y} C ${rJack.x - 2} 174, 208 174, ${cRed.x} ${cRed.y}"/>
      <circle fill="#ef4444" stroke="#fca5a5" stroke-width="0.9" cx="${rJack.x}" cy="${rJack.y}" r="3.2"/>
      <circle fill="#cbd5e1" stroke="#f8fafc" stroke-width="0.9" cx="${comPt.x}" cy="${comPt.y}" r="3.2"/>
      ${puntaPrueba(tipRed.x, tipRed.y, angRed, true)}
      ${puntaPrueba(tipBlk.x, tipBlk.y, angBlk, false)}
      <circle class="contacto-v" cx="${tipRed.x}" cy="${tipRed.y}" r="3"/>
      <circle class="contacto-v" cx="${tipBlk.x}" cy="${tipBlk.y}" r="3"/>`;
  }

  function mesa(id) {
    const notas = {
      proto: tablero(
        `<path class="puente-rojo" d="M56 74 H120"/>
         <path class="cable-proto-puente" d="M104 74 C118 58, 154 58, 168 74"/>
         ${capsula(198, 58, 70, "", "Canaleta")}`,
        "Cada riel es un solo nodo. En cada mitad, los cinco agujeros de una fila están conectados. La canaleta central separa las dos mitades: solo un cable las une.",
        "Sin pila · continuidad",
        false,
      ),
      luz: tablero(
        `<path class="puente-rojo" d="M63 22 V62 H72 V74"/>
         ${resVert(88, 74, 114, ["#d23b2f", "#d23b2f", "#1b1b1b", "#c9a227"])}
         ${ledFisico(104, 114, 168, 114)}
         <path class="puente-negro-v" d="M200 114 V134 H233 V40"/>
         ${capsula(68, 146, 82, "", "Pata larga")}
         ${capsula(190, 84, 52, "", "Plana")}`,
        "Cada pata y cada puente va en su propio orificio: el puente rojo entra a la fila 1; la resistencia baja de la fila 1 a la 3 dejando ver ambas patas; el LED cruza la canaleta en la fila 3, y la salida va al riel −.",
        "Con pila 9 V",
        false,
      ),
      colores: tablero(
        `${resVert(88, 94, 134, ["#7a3e22", "#1b1b1b", "#d23b2f", "#c9a227"])}
         ${capsula(88, 66, 56, "", "1 kΩ")}
         ${medidorLateral("ohm", "1,00 kΩ", { x: 104, y: 94 }, { x: 104, y: 134 }, -74, -96)}`,
        "La resistencia se mide sola, en dos filas distintas y sin la pila. Las puntas apoyan en orificios libres de esas mismas filas.",
        "Sin pila · óhmetro",
        true,
      ),
      serie: tablero(
        `<path class="puente-rojo" d="M63 22 V62 H56 V74"/>
         ${resVert(72, 74, 114, ["#7a3e22", "#1b1b1b", "#d23b2f", "#c9a227"])}
         ${resVert(88, 114, 154, ["#d23b2f", "#d23b2f", "#1b1b1b", "#c9a227"])}
         <path class="puente-negro-v" d="M104 154 H233 V40"/>
         ${capsula(38, 94, 30, "", "R1")}
         ${capsula(50, 134, 30, "", "R2")}
         ${medidorLateral("tension", "4,50 V", { x: 104, y: 74 }, { x: 104, y: 114 }, -74, -96)}`,
        "Cada terminal ocupa su propio orificio y ambas resistencias saltan una fila libre para mostrar sus dos patas. El voltímetro apoya sus puntas en orificios libres de las filas de R1.",
        "Con pila · voltímetro",
        true,
      ),
      paralelo: tablero(
        `${resVert(72, 74, 114, ["#7a3e22", "#1b1b1b", "#d23b2f", "#c9a227"])}
         ${resVert(104, 74, 114, ["#d23b2f", "#d23b2f", "#1b1b1b", "#c9a227"])}
         ${capsula(72, 58, 34, "", "R1")}
         ${capsula(112, 58, 34, "", "R2")}
         ${medidorLateral("ohm", "500 Ω", { x: 120, y: 74 }, { x: 120, y: 114 }, -74, -96)}`,
        "R1 y R2 van en columnas distintas saltando una fila libre para ver sus patas, y comparten las filas 1 y 3 por dentro. Las puntas del óhmetro apoyan en orificios libres de esas mismas filas.",
        "Sin pila · óhmetro",
        true,
      ),
      rc: tablero(
        `<path class="puente-rojo" d="M63 22 V62 H56 V74"/>
         ${electroFisico(72, 74, 40)}
         <path class="puente-negro-v" d="M72 40 H80"/>
         ${ledFisico(104, 74, 104, 114)}
         <path class="puente-negro-v" d="M120 114 H216 V40"/>
         ${capsula(190, 56, 62, "", "Raya −")}
         ${capsula(54, 122, 82, "", "Pata larga")}`,
        "El puente rojo, el positivo del electrolítico y la pata larga del LED van en orificios distintos de la misma fila. El negativo del electrolítico y el retorno del LED llegan al riel −.",
        "Con pila 9 V · RC",
        false,
      ),
      llave: tablero(
        `<path class="cara-mini-v" d="M172 70 h38 a16 16 0 0 1 0 32 h-38 z"/>
         ${capsula(208, 54, 54, "", "Plana")}
         <path class="pieza" d="M180 102 L184 94"/>
         <path class="pieza" d="M192 102 L184 114"/>
         <path class="pieza" d="M204 102 L184 134"/>
         ${capsula(152, 94, 28, "", "C")}
         ${capsula(224, 114, 28, "", "B")}
         ${capsula(224, 134, 28, "", "E")}`,
        "Con la cara plana hacia ti y las patas hacia abajo: C, B y E, cada una en su propia fila y orificio. Un 2N2222 tiene otro orden: verifica su datasheet (pinout).",
        "Con pila 9 V · BC547",
        false,
      ),
    };
    return notas[id] || "";
  }

  function guiaMultimetro(modo) {
    const clave = modo === "corriente" || modo === "ohm" ? modo : "tension";
    const estados = {
      tension: "Voltaje DC",
      corriente: "Corriente · mA",
      ohm: "Resistencia / Ω",
    };
    const lecturas = { tension: "9.00 V", corriente: "14.89 mA", ohm: "470 Ω" };
    const angulos = { tension: -52, corriente: 28, ohm: 108 };
    const ang = angulos[clave];
    const lectura = lecturas[clave];
    const marcas = [
      [-110, "OFF"],
      [-80, "750~"],
      [-52, "20V"],
      [-20, "200m"],
      [10, "10A"],
      [28, "200mA"],
      [55, "2mA"],
      [80, "→|←"],
      [108, "20k"],
      [135, "200"],
      [160, "2k"],
    ];
    const ticks = marcas
      .map(([a, et]) => {
        const r1 = 52;
        const r2 = 60;
        const rad = (a * Math.PI) / 180;
        const x1 = (Math.sin(rad) * r1).toFixed(1);
        const y1 = (-Math.cos(rad) * r1).toFixed(1);
        const x2 = (Math.sin(rad) * r2).toFixed(1);
        const y2 = (-Math.cos(rad) * r2).toFixed(1);
        const tx = (Math.sin(rad) * 71).toFixed(1);
        const ty = (-Math.cos(rad) * 71 + 3).toFixed(1);
        const act = a === ang ? " act" : "";
        return `<line class="metro-tick${act}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>
          <text class="metro-tick-txt${act}" x="${tx}" y="${ty}">${et}</text>`;
      })
      .join("");
    const svg = `<svg viewBox="0 0 320 304" class="dibujo dibujo-visor metro-svg" role="img" aria-label="Multímetro digital de bolsillo">
      <rect class="metro-caja" x="36" y="10" width="248" height="284" rx="18"/>
      <rect class="metro-lcd" x="58" y="26" width="204" height="52" rx="6"/>
      <text class="metro-lcd-txt" id="metro-lcd" x="250" y="60" text-anchor="end">${lectura}</text>
      <g class="metro-dial" transform="translate(160,150)">
        <circle class="metro-aro" r="78"/>
        <circle class="metro-disco" r="62"/>
        ${ticks}
        <g class="metro-aguja" transform="rotate(${ang})">
          <polygon class="metro-punta" points="0,-48 -5,8 5,8"/>
          <circle class="metro-eje" r="8"/>
        </g>
      </g>
      <g class="metro-bornes">
        <circle class="borne borne-10a" cx="88" cy="258" r="14"/>
        <circle class="borne borne-vom" cx="160" cy="258" r="14"/>
        <circle class="borne borne-com" cx="232" cy="258" r="14"/>
        <text class="metro-borne-txt" x="88" y="286" text-anchor="middle">10A</text>
        <text class="metro-borne-txt" x="160" y="286" text-anchor="middle">VΩmA</text>
        <text class="metro-borne-txt" x="232" y="286" text-anchor="middle">COM</text>
        <text class="metro-aviso-10a" x="88" y="238" text-anchor="middle">libre</text>
        <path class="cable-guia-halo" d="M 160 258 C 134 258, 134 220, 108 214 C 82 208, 48 212, 20 202"/>
        <path class="cable-guia-halo" d="M 232 258 C 258 258, 266 238, 276 220 C 284 206, 294 198, 304 194"/>
        <path class="cable-rojo-guia" d="M 160 258 C 134 258, 134 220, 108 214 C 82 208, 48 212, 20 202"/>
        <path class="cable-negro-guia" d="M 232 258 C 258 258, 266 238, 276 220 C 284 206, 294 198, 304 194"/>
        <circle class="ficha-roja-cabeza" cx="160" cy="258" r="8"/>
        <circle class="ficha-centro" cx="160" cy="258" r="2.8"/>
        <circle class="ficha-negra-cabeza" cx="232" cy="258" r="8"/>
        <circle class="ficha-centro" cx="232" cy="258" r="2.8"/>
        <circle class="punta-tip roja" cx="20" cy="202" r="3.4"/>
        <circle class="punta-tip negra" cx="304" cy="194" r="3.4"/>
      </g>
    </svg>`;
    return visorWrap("", estados[clave], svg);
  }

  return {
    AGUA,
    apertura,
    formaValvula,
    camino,
    ohmAgua,
    ohmEsquema,
    redesSerie,
    redesParalelo,
    ledCircuito,
    divisor,
    rcMini,
    llave,
    medirTension,
    medirCorriente,
    medirOhm,
    guiaMultimetro,
    icono,
    quiz,
    mesa,
  };
})();
