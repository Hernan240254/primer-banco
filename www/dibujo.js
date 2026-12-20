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
        <text class="etiqueta" x="${cx + 6}" y="${cy - r + 2}">C</text>
        <text class="etiqueta" x="${cx - r - 16}" y="${cy + 4}">B</text>
        <text class="etiqueta" x="${cx + 6}" y="${cy + r + 4}">E</text>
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

  function camino() {
    const rama = pilaRama(36, 36, 172);
    const via = `M ${rama.x} ${rama.yMas} V ${rama.yTop} H 320 V ${rama.yBot} H ${rama.x} V ${rama.yMenos}`;
    return `<svg id="lazo" viewBox="0 0 360 200" class="dibujo" role="img" aria-label="Circuito con pila, lámpara e interruptor">
      <path class="cable" d="M ${rama.x} ${rama.yMas} V ${rama.yTop} H 176"/>
      <path class="cable" d="M 224 ${rama.yTop} H 320 V ${rama.yBot} H 224"/>
      <path class="cable" d="M 140 ${rama.yBot} H ${rama.x} V ${rama.yMenos}"/>
      ${rama.svg}
      ${lampara(200, rama.yTop)}
      <g id="interruptor">
        <circle class="nodo" cx="140" cy="${rama.yBot}" r="4"/>
        <circle class="nodo" cx="224" cy="${rama.yBot}" r="4"/>
        <path id="palanca" class="palanca" d=""/>
        <g id="tecla" transform="translate(182,140)">
          <line class="palanca" x1="-16" y1="0" x2="16" y2="0"/>
          <line class="palanca" x1="0" y1="0" x2="0" y2="12"/>
        </g>
      </g>
      <text id="etiq-vpila" class="v-sobre" x="58" y="${rama.yMas - 8}"></text>
      <text id="etiq-vlamp" class="v-sobre" x="228" y="22"></text>
      <text id="etiq-vsw" class="v-sobre" x="148" y="146"></text>
      ${portadores(via, 5)}
    </svg>`;
  }

  function ohmAgua() {
    return `<svg id="tanque" viewBox="0 0 360 210" class="dibujo" role="img" aria-label="Tanque, válvula y caudal">
      <defs>
        <clipPath id="recorte-vaso"><rect x="${AGUA.x}" y="24" width="${AGUA.ancho}" height="132" rx="8"/></clipPath>
      </defs>
      <text class="etiqueta" x="20" y="16">nivel · V</text>
      <rect class="vaso" x="20" y="20" width="84" height="144" rx="12"/>
      <g clip-path="url(#recorte-vaso)"><rect id="agua" class="agua" x="${AGUA.x}" y="${AGUA.yBase}" width="${AGUA.ancho}" height="0"/></g>
      <rect class="vaso-borde" x="20" y="20" width="84" height="144" rx="12"/>
      <path id="valvula" class="valvula" d="${formaValvula(8)}"/>
      <path class="valvula-borde" d="${formaValvula(8)}" id="valvula-borde"/>
      <text class="etiqueta" x="168" y="118">válvula · R</text>
      <path id="chorro" class="chorro" d="M328 150 H352"/>
      <text class="etiqueta" x="250" y="188">caudal · I</text>
      ${portadores("M 110 150 H 340", 5)}
    </svg>`;
  }

  function ohmEsquema() {
    const rama = pilaRama(36, 36, 150);
    const r = zig(96, 36);
    const via = `M ${rama.x} ${rama.yMas} V ${rama.yTop} H 300 V ${rama.yBot} H ${rama.x} V ${rama.yMenos}`;
    return `<svg id="esquema-ohm" viewBox="0 0 360 176" class="dibujo" role="img" aria-label="Esquema de la ley de Ohm">
      <path class="cable" d="M ${rama.x} ${rama.yMas} V ${rama.yTop} H 96"/>
      ${r.svg}
      <path class="cable" d="M ${r.fin} ${rama.yTop} H 300 V ${rama.yBot} H ${rama.x} V ${rama.yMenos}"/>
      ${rama.svg}
      <text id="esq-v" class="v-sobre" x="56" y="${rama.yMas - 6}"></text>
      <text id="esq-r" class="v-sobre" x="96" y="68"></text>
      <text id="esq-i" class="v-sobre" x="248" y="96"></text>
      ${portadores(via, 4)}
    </svg>`;
  }

  function redesSerie() {
    /* Est.4 serie: esquina y=28, placa +=70, placa −=88, esquina y=132 */
    const x = 28;
    const yTop = 28;
    const yBot = 132;
    const yMas = 70;
    const bat = pila(x, yMas);
    const r1 = zig(78, yTop);
    const r2 = zig(r1.fin + 22, yTop);
    const via = `M ${x} ${yMas} V ${yTop} H 332 V ${yBot} H ${x} V ${bat.yMenos}`;
    return `<svg id="svg-serie" viewBox="0 0 360 154" class="dibujo" role="img" aria-label="Dos resistencias en serie con la pila">
      <path class="cable" d="M ${x} ${yMas} V ${yTop} H 78"/>
      ${r1.svg}
      <path class="cable" d="M ${r1.fin} ${yTop} H ${r2.x}"/>
      ${r2.svg}
      <path class="cable" d="M ${r2.fin} ${yTop} H 332 V ${yBot} H ${x} V ${bat.yMenos}"/>
      ${bat.svg}
      <text class="etiqueta" x="86" y="58">R1</text>
      <text class="etiqueta" x="${r2.x + 8}" y="58">R2</text>
      <text id="ser-v1" class="v-sobre" x="74" y="6"></text>
      <text id="ser-i1" class="v-sobre" x="74" y="74"></text>
      <text id="ser-v2" class="v-sobre" x="${r2.x}" y="6"></text>
      <text id="ser-i2" class="v-sobre" x="${r2.x}" y="74"></text>
      ${portadores(via, 4)}
    </svg>`;
  }

  function redesParalelo() {
    /* Est.4 paralelo: esquina y=28, placa +=74, placa −=92, esquina y=140 */
    const x = 28;
    const yTop = 28;
    const yBot = 140;
    const yMas = 74;
    const bat = pila(x, yMas);
    const r1 = zig(118, 36);
    const r2 = zig(118, 104);
    /* Dos vías de la misma longitud: misma velocidad visual si i1 = i2. */
    const viaR1 = `M 108 36 H 300`;
    const viaR2 = `M 108 104 H 300`;
    const viaRetorno = `M 300 ${yBot} H ${x} V ${bat.yMenos}`;
    return `<svg id="svg-par" viewBox="0 0 360 164" class="dibujo" role="img" aria-label="Dos resistencias en paralelo con la pila">
      <path class="cable" d="M ${x} ${yMas} V ${yTop} H 108 V 36 H 118"/>
      ${r1.svg}
      <path class="cable" d="M ${r1.fin} 36 H 300"/>
      <path class="cable" d="M 108 36 V 104 H 118"/>
      ${r2.svg}
      <path class="cable" d="M ${r2.fin} 104 H 300"/>
      <path class="cable" d="M 300 36 V ${yBot} H ${x} V ${bat.yMenos}"/>
      ${bat.svg}
      <text class="etiqueta" x="124" y="18">R1</text>
      <text class="etiqueta" x="124" y="122">R2</text>
      <text id="par-v" class="v-sobre" x="52" y="${yMas - 4}"></text>
      <text id="par-i1" class="v-sobre" x="176" y="22"></text>
      <text id="par-i2" class="v-sobre" x="176" y="128"></text>
      ${portadores(viaR1, 3, "par-flujo-1")}
      ${portadores(viaR2, 3, "par-flujo-2")}
      ${portadores(viaRetorno, 2, "par-flujo-ret")}
    </svg>`;
  }

  function ledCircuito() {
    const rama = pilaRama(32, 32, 140);
    const r = zig(88, rama.yTop);
    const diodo = led(r.fin + 20, rama.yTop);
    const via = `M ${rama.x} ${rama.yMas} V ${rama.yTop} H 320 V ${rama.yBot} H ${rama.x} V ${rama.yMenos}`;
    return `<svg id="led-dibujo" viewBox="0 0 360 164" class="dibujo" role="img" aria-label="Pila, resistencia y LED en serie">
      <path class="cable" d="M ${rama.x} ${rama.yMas} V ${rama.yTop} H 88"/>
      <g id="zig-led">${r.svg}<text class="etiqueta" x="96" y="60">R</text></g>
      <path id="puente-led" class="cable" d="M 88 ${rama.yTop} H ${r.fin}" hidden/>
      <path class="cable" d="M ${r.fin} ${rama.yTop} H ${r.fin + 20}"/>
      ${diodo.svg}
      <text class="etiqueta" x="${r.fin + 18}" y="60">LED</text>
      <path class="cable" d="M ${diodo.catodo} ${rama.yTop} H 320 V ${rama.yBot} H ${rama.x} V ${rama.yMenos}"/>
      ${rama.svg}
      ${portadores(via, 4)}
    </svg>`;
  }

  function divisor() {
    const rama = pilaRama(32, 52, 128);
    const cuerpo = zigLargo(88, rama.yTop, 9);
    return `<svg id="pot-svg" viewBox="0 0 360 156" class="dibujo" role="img" aria-label="Potenciómetro como divisor">
      <path class="cable" d="M ${rama.x} ${rama.yMas} V ${rama.yTop} H 88"/>
      ${cuerpo.svg}
      <path class="cable" d="M ${cuerpo.fin} ${rama.yTop} H 320 V ${rama.yBot} H ${rama.x} V ${rama.yMenos}"/>
      ${rama.svg}
      <text class="etiqueta" x="88" y="28">entrada</text>
      <text class="etiqueta" x="${cuerpo.fin - 78}" y="78">referencia</text>
      <path id="cursor" class="palanca" d="M 142 30 L 154 44"/>
      <polygon id="cursor-punta" class="flecha-e" points="160,52 150,40 156,36"/>
      <text id="etiq-vout" class="v-sobre" x="168" y="28"></text>
      <text id="etiq-salida" class="etiqueta" x="168" y="44">salida</text>
    </svg>`;
  }

  function rcMini() {
    const rama = pilaRama(28, 28, 96);
    const r = zig(64, rama.yTop);
    const via = `M ${rama.x} ${rama.yMas} V ${rama.yTop} H 196 V ${rama.yBot} H ${rama.x} V ${rama.yMenos}`;
    return `<svg id="rc-esquema" viewBox="0 -8 220 126" class="dibujo" role="img" aria-label="Resistencia y condensador electrolítico en serie">
      <path class="cable" d="M ${rama.x} ${rama.yMas} V ${rama.yTop} H 64"/>
      ${r.svg}
      <path class="cable" d="M ${r.fin} ${rama.yTop} H 140"/>
      <line class="placa-mas" x1="140" y1="14" x2="140" y2="42"/>
      <path class="placa-curva" d="M156 14 Q146 28 156 42"/>
      <rect id="rc-nivel" class="carga" x="144" y="42" width="8" height="0"/>
      <text class="polaridad" x="144" y="10">+</text>
      <text class="polaridad" x="168" y="24">−</text>
      <path class="cable" d="M 161 ${rama.yTop} H 196 V ${rama.yBot} H ${rama.x} V ${rama.yMenos}"/>
      ${rama.svg}
      <text class="etiqueta" x="70" y="54">R</text>
      <text class="etiqueta" x="128" y="56">C</text>
      ${portadores(via, 3)}
    </svg>`;
  }

  function llave() {
    const rama = pilaRama(26, 26, 176);
    const rc = zig(64, rama.yTop);
    const diodo = led(rc.fin + 16, rama.yTop);
    const rb = zig(118, 108);
    const bjt = npn(248, 108);
    const via = `M ${rama.x} ${rama.yMas} V ${rama.yTop} H ${bjt.c.x} V ${rama.yBot} H ${rama.x} V ${rama.yMenos}`;
    const viaBase = `M 48 ${rama.yTop} V 108 H ${bjt.b.x}`;
    return `<svg id="llave-svg" viewBox="0 0 360 206" class="dibujo" role="img" aria-label="Transistor NPN como interruptor de un LED">
      <path class="cable" d="M ${rama.x} ${rama.yMas} V ${rama.yTop} H 64"/>
      ${rc.svg}
      <text class="etiqueta" x="74" y="56">Rc</text>
      <path class="cable" d="M ${rc.fin} ${rama.yTop} H ${rc.fin + 16}"/>
      ${diodo.svg}
      <path class="cable" d="M ${diodo.catodo} ${rama.yTop} H ${bjt.c.x} V ${bjt.c.y}"/>
      ${bjt.svg}
      <path class="cable" d="M ${bjt.e.x} ${bjt.e.y} V ${rama.yBot} H ${rama.x} V ${rama.yMenos}"/>
      ${rama.svg}
      <path class="cable" d="M 48 ${rama.yTop} V 58"/>
      <circle class="nodo" cx="48" cy="58" r="4"/>
      <circle class="nodo" cx="48" cy="86" r="4"/>
      <path id="sw-llave" class="palanca" d=""/>
      <g id="tecla-llave" transform="translate(68,72)">
        <line class="palanca" x1="0" y1="-14" x2="0" y2="14"/>
        <line class="palanca" x1="-14" y1="0" x2="0" y2="0"/>
      </g>
      <path class="cable" d="M 48 86 V 108 H 118"/>
      ${rb.svg}
      <text class="etiqueta" x="124" y="138">Rb</text>
      <path class="cable" d="M ${rb.fin} 108 H ${bjt.b.x}"/>
      ${portadores(via, 4)}
      ${portadores(viaBase, 2)}
    </svg>
    <div class="to92" aria-hidden="true">
      <div class="cara"><span>BC547<br>cara plana</span></div>
      <div class="patas-to"><i>C</i><i>B</i><i>E</i></div>
    </div>`;
  }

  function medirTension() {
    const rama = pilaRama(28, 36, 148);
    const r = zig(100, rama.yTop);
    return `<svg viewBox="0 0 360 168" class="dibujo" role="img" aria-label="Voltímetro en paralelo con la resistencia">
      <path class="cable" d="M ${rama.x} ${rama.yMas} V ${rama.yTop} H 100"/>
      ${r.svg}
      <path class="cable" d="M ${r.fin} ${rama.yTop} H 320 V ${rama.yBot} H ${rama.x} V ${rama.yMenos}"/>
      ${rama.svg}
      <line class="punta-roja" x1="112" y1="96" x2="100" y2="42"/>
      <line class="punta-negra" x1="148" y1="96" x2="${r.fin}" y2="42"/>
      <circle class="medidor" cx="130" cy="112" r="22"/>
      <text class="sim" x="122" y="118">V</text>
      <text class="polaridad punta-etiq-roja" x="88" y="58">+</text>
      <text class="polaridad" x="${r.fin - 2}" y="58">−</text>
    </svg>`;
  }

  function medirCorriente() {
    const rama = pilaRama(28, 36, 140);
    const r = zig(108, rama.yTop);
    return `<svg viewBox="0 0 360 168" class="dibujo" role="img" aria-label="Amperímetro en serie, el lazo está abierto donde entra el medidor">
      <path class="cable" d="M ${rama.x} ${rama.yMas} V ${rama.yTop} H 108"/>
      ${r.svg}
      <path class="cable" d="M ${r.fin} ${rama.yTop} H 320 V ${rama.yBot} H 186"/>
      <circle class="medidor" cx="164" cy="${rama.yBot}" r="22"/>
      <text class="sim" x="156" y="${rama.yBot + 6}">A</text>
      <path class="cable" d="M 142 ${rama.yBot} H ${rama.x} V ${rama.yMenos}"/>
      ${rama.svg}
      <text class="etiqueta" x="118" y="68">R</text>
    </svg>`;
  }

  function medirOhm() {
    const r = zig(118, 48);
    return `<svg viewBox="0 0 360 160" class="dibujo" role="img" aria-label="Óhmetro con la resistencia sola y la pila fuera">
      <text class="etiqueta" x="20" y="28">Sin pila</text>
      ${r.svg}
      <line class="punta-roja" x1="128" y1="108" x2="118" y2="54"/>
      <line class="punta-negra" x1="176" y1="108" x2="${r.fin}" y2="54"/>
      <circle class="medidor" cx="152" cy="124" r="22"/>
      <text class="sim" x="142" y="130">Ω</text>
    </svg>`;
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
    return `<svg class="dibujo quiz-svg" viewBox="0 0 360 92" role="img" aria-label="${id}">${interior}</svg>`;
  }

  function quiz(id) {
    const r = zig(150, 46);
    const mapas = {
      abierto: mini(
        "camino",
        `${lampara(180, 46)}<path class="cable ok-luz mal-luz" d="M40 46 H164 M196 46 H300"/>`,
      ),
      ohm: mini("ohm", `<text class="v-sobre ok-luz mal-luz" x="40" y="54">I = V / R</text>`),
      serie: mini(
        "serie",
        `<path class="cable" d="M20 46 H40"/>${zig(40, 46).svg}<path class="cable" d="M88 46 H120"/>${zig(120, 46).svg}<text class="etiqueta ok-luz mal-luz" x="250" y="52">serie</text>`,
      ),
      paralelo: mini(
        "paralelo",
        `<path class="cable" d="M30 30 H80"/>${zig(80, 30).svg}<path class="cable" d="M30 30 V62 H80"/>${zig(80, 62).svg}<text class="etiqueta ok-luz mal-luz" x="220" y="52">paralelo</text>`,
      ),
      color: mini(
        "color",
        `<rect class="pot-cuerpo" x="70" y="36" width="180" height="22" rx="11"/>
         <line x1="100" y1="36" x2="100" y2="58" stroke="#7a3e22" stroke-width="8"/>
         <line x1="122" y1="36" x2="122" y2="58" stroke="#1b1b1b" stroke-width="8"/>
         <line x1="144" y1="36" x2="144" y2="58" stroke="#d23b2f" stroke-width="8"/>
         <line class="ok-luz mal-luz" x1="210" y1="36" x2="210" y2="58" stroke="#d4a017" stroke-width="8"/>`,
      ),
      led: mini("led", `${led(150, 46).svg}<text class="etiqueta ok-luz mal-luz" x="210" y="52">cátodo</text>`),
      metro: mini(
        "metro",
        `${r.svg}<line class="punta-roja ok-luz mal-luz" x1="160" y1="78" x2="150" y2="52"/><line class="punta-negra ok-luz mal-luz" x1="200" y1="78" x2="${r.fin}" y2="52"/><circle class="medidor" cx="180" cy="78" r="12"/><text class="sim" x="174" y="82">V</text>`,
      ),
      rc: mini(
        "rc",
        `<path class="trazo ok-luz mal-luz" d="M24 70 C70 70 80 28 130 28 C170 28 180 40 230 24"/>
         <line class="placa-mas" x1="250" y1="28" x2="250" y2="64"/>
         <path class="placa-curva" d="M266 28 Q256 46 266 64"/>
         <text class="polaridad" x="238" y="24">+</text>
         <text class="etiqueta" x="120" y="18">τ</text>`,
      ),
      divisor: mini(
        "divisor",
        `${zigLargo(70, 50, 8).svg}
         <path class="palanca ok-luz mal-luz" d="M116 30 L130 46"/>
         <polygon class="flecha-e" points="136,52 124,42 130,36"/>
         <text class="etiqueta" x="148" y="36">salida</text>`,
      ),
      llave: mini("llave", npn(180, 46).svg),
    };
    return mapas[id] || mini(id, "");
  }

  function huecos() {
    let s = "";
    for (let i = 0; i < 14; i += 1) {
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
    const top = y0 + 5;
    const bot = y1 - 5;
    const h = Math.max(16, bot - top);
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

  function tablero(extra, nota) {
    const bandas = [74, 94, 114, 134, 154]
      .map(
        (y) =>
          `<rect class="neto" x="50" y="${y - 7}" width="78" height="14" rx="4"/><rect class="neto" x="162" y="${y - 7}" width="78" height="14" rx="4"/>`,
      )
      .join("");
    return `<figure class="placa-fig">
      <svg viewBox="0 0 320 186" class="dibujo" role="img" aria-label="Protoboard">
        <rect class="cuerpo-proto" x="6" y="6" width="308" height="174" rx="14"/>
        <rect class="riel-mas" x="34" y="14" width="250" height="16" rx="4"/>
        <rect class="riel-menos" x="34" y="32" width="250" height="16" rx="4"/>
        <text class="polaridad" x="14" y="26">+</text>
        <text class="polaridad" x="14" y="44">−</text>
        <rect class="zanja" x="138" y="64" width="16" height="104" rx="3"/>
        ${bandas}
        ${huecos()}
        ${extra}
      </svg>
      <figcaption>${nota}</figcaption>
    </figure>`;
  }

  function mesa(id) {
    const notas = {
      proto: tablero(
        `<path class="puente-rojo" d="M56 74 H120"/>
         <path class="puente-rojo" d="M120 74 H138 M154 74 H168"/>
         ${etiquetaClara(248, 58, "canaleta", "middle")}`,
        "Cada riel es un solo nodo. En cada mitad, los cinco agujeros de una fila están conectados. La canaleta central separa las dos mitades: solo un cable las une.",
      ),
      luz: tablero(
        `<path class="puente-rojo" d="M56 22 V74 H104"/>
         ${resVert(104, 74, 94, ["#d23b2f", "#d23b2f", "#1b1b1b", "#c9a227"])}
         ${ledFisico(104, 94, 168, 94)}
         <path class="puente-negro" d="M168 94 H232 V40"/>
         ${etiquetaClara(40, 112, "pata larga")}
         ${etiquetaClara(196, 78, "plana")}`,
        "El puente rojo sale del riel +. La resistencia une dos filas de la misma mitad y el LED pasa a la otra: la pata larga va hacia la resistencia y la cara plana, hacia el riel −.",
      ),
      colores: tablero(
        `${resVert(88, 94, 134, ["#7a3e22", "#1b1b1b", "#d23b2f", "#c9a227"])}
         <line class="punta-roja" x1="48" y1="118" x2="88" y2="94"/>
         <line class="punta-negra" x1="48" y1="148" x2="88" y2="134"/>
         <circle class="medidor" cx="40" cy="136" r="14"/>
         <text class="sim" x="32" y="140">Ω</text>
         ${etiquetaClara(200, 70, "sin pila", "middle")}`,
        "La resistencia se mide sola, con una punta del óhmetro en cada pata y sin la pila en el tablero.",
      ),
      serie: tablero(
        `<path class="puente-rojo" d="M56 22 V74 H88"/>
         ${resVert(88, 74, 94, ["#7a3e22", "#1b1b1b", "#d23b2f", "#c9a227"])}
         ${resVert(88, 94, 114, ["#d23b2f", "#d23b2f", "#1b1b1b", "#c9a227"])}
         <path class="puente-negro" d="M88 114 V154 H232 V40"/>
         <line class="punta-roja" x1="28" y1="68" x2="88" y2="74"/>
         <line class="punta-negra" x1="28" y1="100" x2="88" y2="94"/>
         ${etiquetaClara(108, 86, "R1")}
         ${etiquetaClara(108, 108, "R2")}
         ${etiquetaClara(34, 54, "Voltímetro (en paralelo)")}`,
        "Las dos resistencias están en serie. El voltímetro se conecta en paralelo con cada una, sin abrir el circuito. Las caídas esperadas están en los valores de arriba.",
      ),
      paralelo: tablero(
        `${resVert(72, 74, 94, ["#7a3e22", "#1b1b1b", "#d23b2f", "#c9a227"])}
         ${resVert(104, 74, 94, ["#d23b2f", "#d23b2f", "#1b1b1b", "#c9a227"])}
         <line class="punta-roja" x1="150" y1="64" x2="88" y2="74"/>
         <line class="punta-negra" x1="150" y1="118" x2="88" y2="94"/>
         <circle class="medidor" cx="168" cy="92" r="14"/>
         <text class="sim" x="160" y="96">Ω</text>
         ${etiquetaClara(48, 64, "R1")}
         ${etiquetaClara(112, 64, "R2")}
         ${etiquetaClara(248, 78, "sin pila", "middle")}`,
        "Las dos resistencias comparten la fila de arriba y la de abajo: eso es un paralelo. Mide sin pila; el valor esperado está arriba.",
      ),
      rc: tablero(
        `<path class="puente-rojo" d="M72 22 V74 H88"/>
         ${electroFisico(88, 74, 40)}
         <path class="puente-negro" d="M88 40 H168"/>
         ${ledFisico(120, 74, 120, 114)}
         <path class="puente-rojo" d="M88 74 H120"/>
         <path class="puente-negro" d="M120 114 H216 V40"/>
         ${etiquetaClara(196, 56, "raya −")}
         ${etiquetaClara(40, 108, "pata larga")}`,
        "El positivo del electrolítico va al nodo y la raya, al riel −. La pata larga del LED también va a ese nodo.",
      ),
      llave: tablero(
        `<path class="cara-mini" d="M176 70 h40 a16 16 0 0 1 0 32 h-40 z"/>
         ${etiquetaClara(248, 88, "plana", "middle")}
         <path class="pieza" d="M184 102 V94"/>
         <path class="pieza" d="M196 102 V114"/>
         <path class="pieza" d="M208 102 V134"/>
         ${etiquetaClara(156, 96, "C", "end")}
         ${etiquetaClara(220, 116, "B")}
         ${etiquetaClara(220, 136, "E")}`,
        "Con la cara plana hacia ti y las patas hacia abajo: C, B y E, cada una en su fila. Un 2N2222 tiene otro orden: verifica su datasheet (pinout).",
      ),
    };
    return notas[id] || "";
  }

  function guiaMultimetro(modo) {
    const clave = modo === "corriente" || modo === "ohm" ? modo : "tension";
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
        const tx = (Math.sin(rad) * 70).toFixed(1);
        const ty = (-Math.cos(rad) * 70 + 3).toFixed(1);
        return `<line class="metro-tick" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>
          <text class="metro-tick-txt" x="${tx}" y="${ty}">${et}</text>`;
      })
      .join("");
    return `<svg viewBox="0 0 320 300" class="dibujo metro-svg" role="img" aria-label="Multímetro digital de bolsillo">
      <rect class="metro-caja" x="36" y="8" width="248" height="284" rx="18"/>
      <rect class="metro-lcd" x="58" y="24" width="204" height="52" rx="6"/>
      <text class="metro-lcd-txt" id="metro-lcd" x="250" y="58" text-anchor="end">${lectura}</text>
      <g class="metro-dial" transform="translate(160,148)">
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
        <path class="ficha-roja" d="M160 244 V220 H160"/>
        <circle class="ficha-roja-cabeza" cx="160" cy="214" r="7"/>
        <path class="ficha-negra" d="M232 244 V220 H232"/>
        <circle class="ficha-negra-cabeza" cx="232" cy="214" r="7"/>
        <path class="cable-rojo-guia" d="M160 207 C 160 190, 120 178, 70 170"/>
        <path class="cable-negro-guia" d="M232 207 C 232 190, 260 178, 290 168"/>
        <text class="metro-aviso-10a" x="88" y="242" text-anchor="middle">libre</text>
      </g>
    </svg>`;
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
