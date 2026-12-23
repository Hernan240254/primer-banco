(function () {
  const M = globalThis.MotorBanco;
  const C = globalThis.ContenidoBanco;
  const D = globalThis.DibujoBanco;
  const vista = document.getElementById("vista");
  if (!M || !C || !D || !vista) {
    if (vista) vista.textContent = "No cargó el curso.";
    return;
  }

  const CLAVE = "primer-banco-v1";
  const CLAVE_TEMA = "primer-banco-tema";
  const VALORES = [220, 470, 1000, 2200, 4700, 10000, 47000, 100000];
  const VALORES_RC = [1000, 2200, 4700, 10000];
  const CAPS = [10, 100, 470];
  let rcReloj = null;
  let audioCtx = null;

  function leerTema() {
    try {
      const guardado = localStorage.getItem(CLAVE_TEMA);
      if (guardado === "light" || guardado === "dark") return guardado;
    } catch (error) {
      /* sin almacén */
    }
    return "dark";
  }

  function aplicarTema(tema) {
    const modo = tema === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", modo);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", modo === "light" ? "#F8FAFC" : "#0F1419");
    const boton = document.getElementById("btn-tema");
    if (boton) {
      boton.setAttribute("aria-pressed", modo === "light" ? "true" : "false");
      boton.textContent = modo === "light" ? "Oscuro" : "Claro";
      boton.setAttribute("aria-label", modo === "light" ? "Pasar a Grafito técnico" : "Pasar a Modo claro");
    }
    try {
      localStorage.setItem(CLAVE_TEMA, modo);
    } catch (error) {
      /* sin almacén */
    }
  }

  function defecto() {
    return {
      intro: true,
      sonido: false,
      sellos: {},
      vistas: {},
      hechas: {},
      quizUltimo: null,
      camino: { cerrado: false },
      ohm: { busca: "I", v: 9, r: 1000, iMa: 10, vista: "agua" },
      colores: {
        d1: "marron",
        d2: "negro",
        m: "marron",
        t: "oro",
        banda: 0,
        aciertos: 0,
        reto: 0,
        mensaje: "",
      },
      redes: { modo: "serie", r1: 1000, r2: 1000, v: 9 },
      led: { vs: 9, vf: 2, ifmA: 15, sinR: false },
      divisor: { vin: 9, p: 0.5 },
      rc: { r: 2200, cUf: 100, playing: false },
      llave: { vs: 9, vf: 2, icmA: 15, pulsado: false },
      metro: { modo: "tension", trampa: false },
      guiaMetro: "tension",
      proto: { hoyo: "" },
      repaso: { idx: 0, eleccion: null, respuestas: [], fin: false },
    };
  }

  function mezclar(base, extra) {
    if (typeof base !== "object" || base === null || Array.isArray(base)) {
      return extra === undefined ? base : extra;
    }
    const out = { ...base };
    if (typeof extra !== "object" || extra === null || Array.isArray(extra)) return out;
    for (const clave of Object.keys(base)) {
      if (extra[clave] === undefined) continue;
      if (typeof base[clave] === "object" && base[clave] !== null && !Array.isArray(base[clave])) {
        out[clave] = mezclar(base[clave], extra[clave]);
      } else {
        out[clave] = extra[clave];
      }
    }
    return out;
  }

  function cargar() {
    try {
      const raw = localStorage.getItem(CLAVE);
      if (!raw) return defecto();
      return mezclar(defecto(), JSON.parse(raw));
    } catch (error) {
      return defecto();
    }
  }

  const state = cargar();

  function guardar() {
    try {
      const copia = JSON.parse(JSON.stringify(state));
      copia.rc.playing = false;
      copia.llave.pulsado = false;
      localStorage.setItem(CLAVE, JSON.stringify(copia));
    } catch (error) {
      /* el banco sigue en memoria si el navegador niega el almacén */
    }
  }

  function tic(bien) {
    if (!state.sonido) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx || new Ctx();
    const osc = audioCtx.createOscillator();
    const gan = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.value = bien === false ? 196 : 660;
    gan.gain.setValueAtTime(0.03, audioCtx.currentTime);
    gan.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
    osc.connect(gan);
    gan.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.09);
  }

  function leerRuta() {
    const partes = (location.hash || "#/inicio").replace(/^#/, "").split("/").filter(Boolean);
    return { seccion: partes[0] || "inicio", id: partes[1] || null };
  }

  function ir(hash) {
    if (location.hash === hash) pintar();
    else location.hash = hash;
  }

  function txt(id, valor) {
    const nodo = document.getElementById(id);
    if (nodo) nodo.textContent = valor;
  }

  function ponerAviso(texto) {
    const nodo = document.getElementById("aviso");
    if (!nodo) return;
    nodo.hidden = !texto;
    nodo.textContent = texto || "";
  }

  function htmlChips(accion, valores, formato) {
    return `<div class="chips">${valores
      .map((valor) => {
        const rotulo = formato ? formato(valor) : M.formatoOhm(valor);
        return `<button type="button" class="chip" data-accion="${accion}" data-valor="${valor}">${rotulo}</button>`;
      })
      .join("")}</div>`;
  }

  function marcar(accion, valor) {
    document.querySelectorAll(`[data-accion="${accion}"]`).forEach((boton) => {
      const activo = String(boton.dataset.valor) === String(valor);
      boton.classList.toggle("activa", activo);
      boton.setAttribute("aria-pressed", activo ? "true" : "false");
    });
  }

  function segundosFlujo(amperios) {
    if (!amperios || amperios < 0.00005) return null;
    return Math.min(2.2, Math.max(0.28, 0.012 / amperios));
  }

  function brilloDe(amperios) {
    if (!amperios || amperios < 0.0005) return 0;
    return Math.max(0, Math.min(1, amperios / 0.02));
  }

  function pintarLuz(id, brillo) {
    const nodo = document.getElementById(id);
    if (!nodo) return;
    nodo.style.background = brillo > 0 ? `rgba(255, 200, 87, ${0.3 + brillo * 0.7})` : "#2a2116";
    nodo.style.boxShadow = brillo > 0 ? `0 0 ${8 + brillo * 18}px rgba(255, 200, 87, ${brillo})` : "none";
  }

  function pintarFlujo(nodo, amperios) {
    if (!nodo) return;
    const seg = segundosFlujo(amperios);
    nodo.classList.toggle("vivo", Boolean(seg));
    nodo.style.setProperty("--brillo", String(brilloDe(amperios)));
    if (seg) nodo.style.setProperty("--flujo", `${seg}s`);
  }

  function nivelRc(fraccion) {
    const n = document.getElementById("rc-nivel");
    if (!n) return;
    const alto = Math.max(0, Math.min(28, fraccion * 28));
    n.setAttribute("height", alto.toFixed(1));
    n.setAttribute("y", (58 - alto).toFixed(1));
  }

  function hexDe(id) {
    const item = M.CATALOGO_BANDAS.find((color) => color.id === id);
    return item ? item.hex : "#222";
  }

  function nombreDe(id) {
    const item = M.CATALOGO_BANDAS.find((color) => color.id === id);
    return item ? item.nombre : id;
  }

  function estacionDe(id) {
    return C.estaciones.find((est) => est.id === id) || (id === "proto" ? C.proto : null);
  }

  function fichaNumeros(id) {
    if (id === "luz") {
      const led = M.resistenciaLed(M.ESCENAS.led.vs, M.ESCENAS.led.vf, M.ESCENAS.led.ifmA);
      return {
        corto: M.formatoOhm(led.e12),
        largo: `Resistencia de ${M.formatoOhm(led.e12)} (${led.bandas.conOro}), calculada para un LED de ${M.formatoTension(M.ESCENAS.led.vf)} a ${M.ESCENAS.led.ifmA} mA con pila de ${M.formatoTension(M.ESCENAS.led.vs)}. Al redondear al E12 superior, la corriente queda en ${M.formatoCorriente(led.corrienteA)}.`,
      };
    }
    if (id === "serie") {
      const red = M.redDos("serie", M.ESCENAS.redes.v, M.ESCENAS.redes.r1, M.ESCENAS.redes.r2);
      const bandas = M.bandasNominal(M.ESCENAS.redes.r1);
      return {
        corto: `${M.formatoTension(red.v1)} + ${M.formatoTension(red.v2)}`,
        largo: `Dos resistencias de ${M.formatoOhm(M.ESCENAS.redes.r1)} (${bandas.conOro}) en serie con ${M.formatoTension(M.ESCENAS.redes.v)}. En teoría cada una cae ${M.formatoTension(red.v1)}; en el protoboard, la tolerancia y la pila real dan pequeñas diferencias.`,
      };
    }
    if (id === "paralelo") {
      const red = M.redDos("paralelo", M.ESCENAS.redes.v, M.ESCENAS.redes.r1, M.ESCENAS.redes.r2);
      return {
        corto: M.formatoOhm(red.req),
        largo: `Dos resistencias de ${M.formatoOhm(M.ESCENAS.redes.r1)} en paralelo: la equivalente teórica es ${M.formatoOhm(red.req)}. Mide sin la pila. Por la tolerancia del 5 %, la lectura no será exacta.`,
      };
    }
    if (id === "rc") {
      const r = M.ESCENAS.rc.r;
      const cF = M.ESCENAS.rc.cUf * 1e-6;
      const tau = M.tau(r, cF);
      const corriente = M.corriente(M.ESCENAS.rc.v - M.ESCENAS.rc.vfLed, r);
      return {
        corto: `τ = ${M.formatoTau(tau)}`,
        largo: `Resistencia de ${M.formatoOhm(r)} (${M.bandasNominal(r).conOro}) y condensador de ${M.ESCENAS.rc.cUf} µF: τ = ${M.formatoTau(tau)}. Con un LED de ${M.formatoTension(M.ESCENAS.rc.vfLed)}, la corriente teórica al empezar la descarga es de ${M.formatoCorriente(corriente)}.`,
      };
    }
    if (id === "llave") {
      const diseno = M.disenoLlave(M.ESCENAS.llave.vs, M.ESCENAS.llave.vf, M.ESCENAS.llave.icmA);
      return {
        corto: `${M.formatoOhm(diseno.rcE12)} y ${M.formatoOhm(diseno.rbE12)}`,
        largo: `Rc = ${M.formatoOhm(diseno.rcE12)} (${diseno.bandasRc.conOro}), redondeada hacia arriba para no exceder la corriente del LED. Rb = ${M.formatoOhm(diseno.rbE12)} (${diseno.bandasRb.conOro}), redondeada hacia abajo para asegurar la corriente de base. Supuestos: Vbe = ${M.coma(diseno.hipotesis.vbe)} V, Vce(sat) = ${M.coma(diseno.hipotesis.vceSat)} V y beta forzada de ${diseno.hipotesis.betaForzada}.`,
      };
    }
    if (id === "colores") {
      const bandas = M.valorBandas4("marron", "negro", "rojo", "oro");
      const bajo = bandas.ohm * (1 - bandas.tolerancia);
      const alto = bandas.ohm * (1 + bandas.tolerancia);
      return {
        corto: "sin pila",
        largo: `Una resistencia de ${M.formatoOhm(bandas.ohm)} al ${M.formatoPorcentaje(bandas.tolerancia)} (marrón, negro, rojo y oro) puede medir entre ${M.formatoOhm(bajo)} y ${M.formatoOhm(alto)}.`,
      };
    }
    return { corto: "sin pila", largo: "Esta práctica no usa pila: solo el multímetro en continuidad y el mapa del protoboard." };
  }

  function htmlSeguridad() {
    return `<aside class="seguridad"><p class="kicker">Regla de laboratorio</p><p>Usa solo una pila de 9 V, nunca la red de 120 V o 220 V. Si algo se calienta o huele raro, desconecta la pila. En el electrolítico, la raya marca el negativo; en el LED, la pata larga es el positivo.</p></aside>`;
  }

  function htmlLeccion(est, cuerpo) {
    const indice = C.estaciones.findIndex((item) => item.id === est.id);
    const puesto = Boolean(state.sellos[est.id]);
    const kicker = indice >= 0 ? `Estación ${indice + 1} de ${C.estaciones.length}` : "Instrumento";
    const practicaId =
      est.id === "redes"
        ? state.redes.modo === "paralelo"
          ? "paralelo"
          : "serie"
        : est.practica;
    const mesa = practicaId
      ? `<p><a href="#/practica/${practicaId}"${est.id === "redes" ? ' id="enlace-practica-redes"' : ""}>Ver práctica en protoboard</a></p>`
      : "";
    const media = est.imagen
      ? `<figure class="est-media">
          <img src="${est.imagen}" alt="${est.alt || est.titulo}" width="1280" height="720" loading="eager" />
          ${est.pie ? `<figcaption>${est.pie}</figcaption>` : ""}
        </figure>`
      : "";
    const gancho = est.gancho ? `<p class="est-gancho">${est.gancho}</p>` : "";
    const video = est.video
      ? `<figure class="est-video">
          <video controls playsinline preload="metadata" src="${est.video}"${est.imagen ? ` poster="${est.imagen}"` : ""}></video>
        </figure>`
      : "";
    return `
      <article>
        <p class="kicker">${kicker}</p>
        <h1>${est.titulo}</h1>
        <p class="cita">${est.cita}</p>
        ${gancho}
        ${media}
        ${video}
        ${cuerpo}
        <aside class="llevatelo"><p class="kicker">Concepto clave</p><p>${est.llevatelo}</p></aside>
        ${mesa}
        <button type="button" class="principal" data-accion="sello" data-id="${est.id}">${puesto ? "Completado. Seguir" : "Marcar como completado"}</button>
      </article>`;
  }

  const MINI_LED_VALORES = [2200, 1500, 1000, 680, 470, 390, 330, 270, 220, 150, 100];
  let miniLedIdx = 4; // 470 Ω por defecto (brillo seguro con 9 V)

  function syncMiniLed() {
    const r = MINI_LED_VALORES[miniLedIdx] ?? 470;
    const vs = M.ESCENAS.led.vs;
    const vf = M.ESCENAS.led.vf;
    const i = M.corriente(vs - vf, r);
    const iMa = i * 1000;
    const brillo = Math.max(0.15, Math.min(1, iMa / 20));
    const peligro = iMa > 25;
    const suave = iMa < 10;

    const bulb = document.getElementById("mini-led-luz");
    const box = document.getElementById("mini-led-box");
    if (box) {
      box.classList.toggle("en-peligro", peligro);
      box.classList.toggle("en-ideal", !peligro && !suave);
    }
    if (bulb) {
      if (peligro) {
        bulb.style.setProperty("--led-op", "1");
        bulb.style.setProperty("--led-color", "#ef4444");
      } else {
        bulb.style.setProperty("--led-op", brillo.toFixed(2));
        bulb.style.setProperty("--led-color", "#f59e0b");
      }
    }
    txt("mini-led-r", M.formatoOhm(r));
    txt("mini-led-i", M.formatoCorriente(i));
    const msg = document.getElementById("mini-led-msg");
    if (msg) {
      if (peligro) {
        msg.textContent = "¡Te pasaste! En un banco de pruebas real este LED se quemaría. Aquí no dañas nada: retrocede el control.";
      } else if (suave) {
        msg.textContent = "Luz suave y muy segura: la batería dura muchísimo más.";
      } else {
        msg.textContent = "¡Brillo ideal! La resistencia frena justo lo necesario para proteger el LED.";
      }
    }
    const slider = document.getElementById("mini-led-ctrl");
    if (slider && document.activeElement !== slider) slider.value = String(miniLedIdx);
  }

  function htmlInicio() {
    const hechas = C.estaciones.filter((est) => state.sellos[est.id]).length;
    const total = C.estaciones.length;
    const pct = total ? Math.round((hechas / total) * 100) : 0;
    const seguir = C.estaciones.find((est) => !state.sellos[est.id]) || C.estaciones[0];
    const cfg = globalThis.ConfigPublico || {};
    const form = cfg.formularioOpinion;
    const escucha = cfg.escuchaActiva !== false && form;
    return `
      <section class="hero">
        <figure class="hero-media">
          <img src="img/portada.jpg" alt="Protoboard iluminado con LEDs ámbar alimentados por una pila de 9 V" width="1280" height="720" loading="eager" />
        </figure>
        <p class="kicker">Electrónica básica · pila de 9 V</p>
        <h1>Detrás de cada <span>pantalla, dron y canción</span> hay circuitos</h1>
        <p class="lead">Tu teléfono, un auto eléctrico y tus audífonos funcionan con las mismas ideas que vas a descubrir aquí. Empieza jugando con una pila de 9 V, mira qué pasa al instante y llévalo a tu propio banco de pruebas sin miedo a quemar nada.</p>
        <div class="hero-acciones">
          <a class="principal" href="#/estacion/${seguir.id}">${hechas ? `Seguir: ${seguir.titulo}` : "Empezar el recorrido"}</a>
          <div class="hero-secundarios">
            <a class="btn-sec" href="#/mapa">Ver temario</a>
            <a class="btn-sec" href="#/banco">Abrir simulador</a>
          </div>
        </div>
      </section>

      <section class="mini-lab" id="mini-led-box" aria-label="Mini-experimento: enciende un LED sin quemarlo">
        <div class="mini-lab-cab">
          <div>
            <p class="kicker">Pruébalo aquí mismo</p>
            <h2>¿Cuánta corriente aguanta un LED?</h2>
          </div>
          <div class="mini-led-visual" aria-hidden="true">
            <span class="mini-led-bulbo" id="mini-led-luz"></span>
            <span class="mini-led-base"></span>
          </div>
        </div>
        <div class="mini-lab-datos">
          <div><span>Resistencia</span><strong id="mini-led-r">470 Ω</strong></div>
          <div><span>Corriente</span><strong id="mini-led-i">14,9 mA</strong></div>
        </div>
        <label class="mini-lab-slider" for="mini-led-ctrl">
          <span class="slider-extremos"><span>Más protección</span><span>Más corriente</span></span>
          <input id="mini-led-ctrl" data-campo="mini-led" type="range" min="0" max="${MINI_LED_VALORES.length - 1}" step="1" value="${miniLedIdx}" />
        </label>
        <p class="mini-lab-msg" id="mini-led-msg" aria-live="polite">¡Brillo ideal! La resistencia frena justo lo necesario para proteger el LED.</p>
      </section>

      ${
        escucha
          ? `<div class="aviso-beta"><strong>¿Te sirvió?</strong> Si ya probaste el taller, puedes dejar un comentario breve (opcional). <a href="${form}" target="_blank" rel="noopener">Dejar mi opinión</a></div>`
          : ""
      }
      <div class="inicio-avance">
        <strong>Tu avance · ${hechas} de ${total} estaciones</strong>
        <div class="avance" aria-hidden="true"><span style="width:${pct}%"></span></div>
      </div>
      <h2 class="inicio-sub">Qué construye un ingeniero electrónico</h2>
      <div class="rejilla-inicio">
        <a class="tarjeta-inicio" href="#/estacion/ohm">
          <span class="icono-caja">${D.icono("ohm")}</span>
          <strong>Smartphones y consolas</strong>
          <span class="muted">Circuitos que cuidan la batería y le dan vida a cada pantalla.</span>
        </a>
        <a class="tarjeta-inicio" href="#/estacion/llave">
          <span class="icono-caja">${D.icono("llave")}</span>
          <strong>Drones y autos eléctricos</strong>
          <span class="muted">Controlar cuánta energía llega a cada motor en el momento exacto.</span>
        </a>
        <a class="tarjeta-inicio" href="#/estacion/led">
          <span class="icono-caja">${D.icono("led")}</span>
          <strong>Audio y luces inteligentes</strong>
          <span class="muted">Componentes que miden, atenúan y encienden al instante.</span>
        </a>
        <a class="tarjeta-inicio" href="#/estacion/medir">
          <span class="icono-caja">${D.icono("medir")}</span>
          <strong>Tu propio banco de pruebas</strong>
          <span class="muted">Armar y medir circuitos reales con una pila de 9 V y el multímetro.</span>
        </a>
      </div>
      <p class="hero-nota"><strong>Siempre con la misma pila de 9 V:</strong> las ${total} estaciones y las ${C.practicas.length} prácticas usan valores reales de taller para que lo que pruebas en pantalla coincida con lo que mides en tu banco de pruebas.</p>
      <a class="btn-sec btn-practicas-inicio" href="#/practicas">Ir a las ${C.practicas.length} prácticas en protoboard</a>`;
  }

  function htmlMapa() {
    const hechas = C.estaciones.filter((est) => state.sellos[est.id]).length;
    const seguir = C.estaciones.find((est) => !state.sellos[est.id]) || C.estaciones[0];
    const ancho = (hechas / C.estaciones.length) * 100;
    const intro = state.intro
      ? `<section class="bienvenida">
          <p class="kicker">Primera vez en el curso</p>
          <p>Cada estación es un circuito interactivo: cierras un interruptor, lees una resistencia o enciendes un LED. Después lo armas en el protoboard con una pila de 9 V. En este curso nunca se usa la red eléctrica.</p>
          <button type="button" class="principal" data-accion="empezar">Empezar por circuito abierto y cerrado</button>
        </section>`
      : "";
    const tarjetas = C.estaciones
      .map((est, numero) => {
        const sello = state.sellos[est.id] ? `<span class="sello">listo</span>` : "";
        const clase = state.sellos[est.id] ? "con-sello" : state.vistas[est.id] ? "vista" : "pendiente";
        const orden = String(numero + 1).padStart(2, "0");
        return `<a class="tarjeta ${clase}" href="#/estacion/${est.id}">
          <span class="icono-caja">${D.icono(est.id)}</span>
          <span class="tarjeta-cuerpo">
            <span class="num-est">${orden}</span>
            <strong>${est.titulo}</strong>
            <em>${est.linea}</em>
          </span>
          ${sello}
          <span class="flecha" aria-hidden="true">›</span>
        </a>`;
      })
      .join("");
    return `
      ${intro}
      <header class="cabecera-temario">
        <p class="kicker">Primer semestre</p>
        <h1>Temario</h1>
        <p class="lead">${C.estaciones.length} estaciones interactivas. Los montajes reales están en Prácticas.</p>
        <p class="nota progreso-txt">${hechas} de ${C.estaciones.length} completados.</p>
        <div class="avance" aria-hidden="true"><span style="width:${ancho}%"></span></div>
      </header>
      <a class="principal" href="#/estacion/${seguir.id}">Seguir: ${seguir.titulo}</a>
      <div class="camino">${tarjetas}</div>
      <button type="button" class="texto" data-accion="reiniciar">Borrar completados y el repaso</button>`;
  }

  function htmlBanco() {
    const items = [...C.estaciones, C.proto];
    const tarjetas = items
      .map((est, numero) => {
        const orden = String(numero + 1).padStart(2, "0");
        return `<a class="tarjeta" href="#/estacion/${est.id}">
          <span class="icono-caja">${D.icono(est.id)}</span>
          <span class="tarjeta-cuerpo">
            <span class="num-est">${orden}</span>
            <strong>${est.titulo}</strong>
            <em>${est.linea}</em>
          </span>
          <span class="flecha" aria-hidden="true">›</span>
        </a>`;
      })
      .join("");
    return `
      <p class="kicker">Instrumentos</p>
      <h1>Simulador</h1>
      <p class="lead">Los mismos circuitos, para probar valores sin seguir el orden del temario.</p>
      <div class="lista">${tarjetas}</div>`;
  }

  function htmlPracticas() {
    const tarjetas = C.practicas
      .map((practica, indice) => {
        const ficha = fichaNumeros(practica.id);
        const hecho = state.hechas[practica.id] ? `<span class="sello">hecho</span>` : "<span></span>";
        const ritmo = {
          proto: "Práctica corta",
          luz: "Práctica corta",
          colores: "Práctica corta",
          serie: "Práctica media",
          paralelo: "Práctica media",
          rc: "Práctica media",
          llave: "Práctica media",
        }[practica.id];
        const orden = String(indice + 1).padStart(2, "0");
        return `<a class="tarjeta tarjeta-practica" href="#/practica/${practica.id}">
          <span class="tarjeta-cuerpo">
            <span class="num-est">${orden}</span>
            <strong>${practica.titulo}</strong>
            <em>${ritmo} · ${ficha.corto}</em>
          </span>
          ${hecho}
          <span class="flecha" aria-hidden="true">›</span>
        </a>`;
      })
      .join("");
    return `
      <p class="kicker">Prácticas</p>
      <h1>Prácticas con pila</h1>
      ${htmlSeguridad()}
      <p class="lead">Necesitas una pila de 9 V con conector, un protoboard, cables, un pulsador, un multímetro, un LED rojo de 5 mm, un BC547, un electrolítico de 100 µF (16 V o más) y las resistencias indicadas en cada práctica.</p>
      ${htmlGuiaMetro()}
      <div class="lista">${tarjetas}</div>
      <p class="nota">Para instalarla en el teléfono, ábrela en el navegador y elige «Añadir a la pantalla de inicio».</p>`;
  }

  function htmlGuiaMetro() {
    const modo = state.guiaMetro === "corriente" || state.guiaMetro === "ohm" ? state.guiaMetro : "tension";
    const tips = {
      tension: [
        "Perilla en <strong>20 V⎓</strong> (tensión continua, rango por encima de 9 V).",
        "Negra en <strong>COM</strong>, roja en <strong>VΩmA</strong>. El borne <strong>10A</strong> queda libre.",
        "Apoya las puntas <strong>en paralelo</strong> con la pila o con el componente: no abras el circuito.",
      ],
      corriente: [
        "Perilla en <strong>200 mA⎓</strong> (corriente continua). Con pila de 9 V no uses el borne 10 A.",
        "Negra en <strong>COM</strong>, roja en <strong>VΩmA</strong>. Si te equivocas y pones el amperímetro en paralelo, se funde el fusible.",
        "Abre el circuito e <strong>intercala</strong> el medidor en serie: la corriente debe atravesar el multímetro.",
      ],
      ohm: [
        "Perilla en <strong>20 kΩ</strong> (o el rango que cubra tu resistencia).",
        "Negra en <strong>COM</strong>, roja en <strong>VΩmA</strong>. El borne 10A no se usa.",
        "Mide <strong>sin pila</strong>: una punta en cada pata de la resistencia, fuera del circuito o con la alimentación desconectada.",
      ],
    };
    const lista = tips[modo].map((t) => `<li>${t}</li>`).join("");
    return `
      <details class="guia-metro" open>
        <summary>Cómo usar el multímetro en estas prácticas</summary>
        <div class="modos" role="group" aria-label="Función del multímetro">
          <button type="button" data-accion="guia-metro" data-valor="tension" class="${modo === "tension" ? "activa" : ""}" aria-pressed="${modo === "tension"}">Voltaje DC</button>
          <button type="button" data-accion="guia-metro" data-valor="corriente" class="${modo === "corriente" ? "activa" : ""}" aria-pressed="${modo === "corriente"}">Corriente (mA)</button>
          <button type="button" data-accion="guia-metro" data-valor="ohm" class="${modo === "ohm" ? "activa" : ""}" aria-pressed="${modo === "ohm"}">Resistencia / Continuidad</button>
        </div>
        <div id="dibujo-guia-metro">${D.guiaMultimetro(modo)}</div>
        <ol class="pasos guia-metro-tips">${lista}</ol>
      </details>`;
  }

  function htmlPractica(id) {
    const practica = C.practicas.find((item) => item.id === id);
    if (!practica) return htmlPracticas();
    const ficha = fichaNumeros(id);
    const pasos = practica.pasos.map((paso) => `<li>${paso}</li>`).join("");
    const sino = practica.sino.map((paso) => `<li>${paso}</li>`).join("");
    const hecho = state.hechas[id];
    return `
      <p class="kicker"><a href="#/practicas">Prácticas</a></p>
      <h1>${practica.titulo}</h1>
      ${htmlSeguridad()}
      <aside class="recuadro"><p class="kicker">Valores de esta práctica</p><p>${ficha.largo}</p></aside>
      ${D.mesa(id)}
      <p class="kicker">Pasos</p>
      <ol class="pasos">${pasos}</ol>
      <p class="kicker">Resultado esperado</p>
      <p>${practica.ver}</p>
      <p class="kicker">Si no funciona</p>
      <ul>${sino}</ul>
      <p><a href="#/estacion/${practica.estacion}">Volver a la estación</a></p>
      <button type="button" class="principal" data-accion="hecha" data-id="${id}">${hecho ? "Hecho en el protoboard. Desmarcar" : "Ya lo armé en el protoboard"}</button>`;
  }

  function htmlRepaso() {
    const preguntas = M.preguntasRepaso();
    if (state.repaso.idx >= preguntas.length) state.repaso.fin = true;
    if (state.repaso.fin) {
      const buenas = state.repaso.respuestas.filter((item) => item.ok).length;
      const total = state.repaso.respuestas.length;
      const fallos = state.repaso.respuestas.filter((item) => !item.ok);
      let cierre = "Conviene repasar las estaciones de las preguntas que fallaste.";
      if (buenas === total) cierre = "Todas correctas. Ya puedes pasar a las prácticas.";
      else if (buenas >= total - 2) cierre = "Buen resultado. Revisa las que fallaste y pasa a las prácticas.";
      const lista = fallos
        .map((fallo) => {
          const pregunta = preguntas.find((item) => item.id === fallo.id);
          return `<li><a href="#/estacion/${pregunta.estacion}">${pregunta.porque}</a></li>`;
        })
        .join("");
      return `
        <p class="kicker">Resultado</p>
        <h1>${buenas} de ${total}</h1>
        <p>${cierre}</p>
        ${lista ? `<ul>${lista}</ul>` : ""}
        <button type="button" class="principal" data-accion="quiz-otra">Repetir el repaso</button>`;
    }
    const pregunta = preguntas[state.repaso.idx];
    const elegida = state.repaso.eleccion;
    const opciones = pregunta.opciones
      .map((opcion, indice) => {
        let clase = "opcion";
        if (elegida != null && opcion.ok) clase += " buena";
        if (elegida === indice && !opcion.ok) clase += " mala";
        const disabled = elegida != null ? "disabled" : "";
        return `<button type="button" class="${clase}" ${disabled} data-accion="quiz" data-i="${indice}">${opcion.texto}</button>`;
      })
      .join("");
    const figClase =
      elegida == null ? "quiz-fig" : `quiz-fig ${pregunta.opciones[elegida].ok ? "acierto" : "fallo"}`;
    const sigue =
      elegida == null
        ? ""
        : `<aside class="llevatelo"><p>${pregunta.porque}</p></aside><button type="button" class="principal" data-accion="quiz-siguiente">${state.repaso.idx === preguntas.length - 1 ? "Ver resultado" : "Siguiente"}</button>`;
    return `
      <p class="kicker">Repaso ${state.repaso.idx + 1} de ${preguntas.length}</p>
      <h1 class="pregunta">${pregunta.texto}</h1>
      <div class="${figClase}">${D.quiz(pregunta.id)}</div>
      ${opciones}
      ${sigue}`;
  }

  function htmlCamino() {
    return `
      ${D.camino()}
      <button type="button" class="principal" id="btn-interruptor" data-accion="interruptor">Cerrar circuito</button>
      <dl class="medidas">
        <div><dt>Pila</dt><dd id="camino-vpila"></dd></div>
        <div><dt>Lámpara</dt><dd id="camino-vlamp"></dd></div>
        <div><dt>Interruptor</dt><dd id="camino-vsw"></dd></div>
      </dl>
      <p class="cifra" id="cifra"></p>
      <p id="lectura" class="lectura" aria-live="polite"></p>
      <p class="nota">En este modelo la lámpara equivale a una resistencia de ${M.formatoOhm(M.ESCENAS.camino.rLampara)} y los cables no tienen resistencia. Una lámpara real cambia de resistencia al calentarse.</p>`;
  }

  function htmlOhm() {
    return `
      <div id="escenario">
        <div class="modos" role="group" aria-label="Qué quieres calcular">
          <button type="button" data-accion="ohm-busca" data-valor="I">Corriente</button>
          <button type="button" data-accion="ohm-busca" data-valor="V">Tensión</button>
          <button type="button" data-accion="ohm-busca" data-valor="R">Resistencia</button>
        </div>
        <div class="modos" role="group" aria-label="Analogía o esquema">
          <button type="button" data-accion="ohm-vista" data-valor="agua">Analogía</button>
          <button type="button" data-accion="ohm-vista" data-valor="esquema">Esquema</button>
        </div>
        <div id="vista-agua">${D.ohmAgua()}</div>
        <div id="vista-esquema">${D.ohmEsquema()}</div>
        <p class="kicker" id="ohm-rol">Incógnita</p>
        <p class="cifra" id="cifra"></p>
        <p class="formula" id="formula"></p>
        <label class="ctrl ctrl-v">Tensión de la fuente
          <input id="ohm-v" data-campo="ohm-v" type="range" min="0" max="12" step="0.1" aria-valuemin="0" aria-valuemax="12" />
          <span id="ohm-v-leyenda"></span>
        </label>
        <div class="ctrl ctrl-i">
          <label>Corriente
            <input id="ohm-i" data-campo="ohm-i" type="range" min="1" max="40" step="1" />
          </label>
          <span id="ohm-i-leyenda"></span>
        </div>
        <div class="ctrl ctrl-r">
          <p class="kicker">Resistencia</p>
          ${htmlChips("ohm-r", VALORES)}
        </div>
        <div id="termo" class="termo" aria-live="polite">
          <span id="termo-zona"></span>
          <strong id="termo-p"></strong>
          <p id="termo-ref"></p>
        </div>
        <p id="lectura" class="lectura" aria-live="polite"></p>
        <p id="aviso" class="aviso" hidden></p>
        <p class="nota">La analogía del agua tiene límites: los electrones no se consumen en el circuito y la pila no se vacía como un tanque. Para calcular, usa siempre la fórmula.</p>
      </div>`;
  }

  function htmlColores() {
    const marca = {
      negro: "0",
      marron: "1",
      rojo: "2",
      naranja: "3",
      amarillo: "4",
      verde: "5",
      azul: "6",
      violeta: "7",
      gris: "8",
      blanco: "9",
      oro: "5%",
      plata: "10%",
    };
    const oscuros = new Set(["negro", "marron", "rojo", "azul", "violeta"]);
    const gotas = M.CATALOGO_BANDAS.map((color) => {
      const tinta = oscuros.has(color.id) ? " tinta-oscura" : "";
      return `<button type="button" class="gota-color${tinta}" data-accion="color" data-valor="${color.id}" style="--tinta:${color.hex}" aria-label="${color.nombre}">${marca[color.id] || ""}</button>`;
    }).join("");
    return `
      <div class="visor-circuito">
        <div class="visor-cab">
          <span class="visor-titulo">Banco de pruebas</span>
          <span class="visor-estado">4 bandas</span>
        </div>
        <div class="visor-resistor">
          <div class="resistor" aria-hidden="true">
            <div class="pata"></div>
            <div class="cuerpo">
              <i id="franja-0"></i><i id="franja-1"></i><i id="franja-2"></i><i id="franja-3"></i>
            </div>
            <div class="pata"></div>
          </div>
        </div>
      </div>
      <div class="bandas-elegir">
        <button type="button" data-accion="banda" data-valor="0" id="sel-0"></button>
        <button type="button" data-accion="banda" data-valor="1" id="sel-1"></button>
        <button type="button" data-accion="banda" data-valor="2" id="sel-2"></button>
        <button type="button" data-accion="banda" data-valor="3" id="sel-3"></button>
      </div>
      <div class="paleta">${gotas}</div>
      <p class="cifra" id="cifra"></p>
      <p id="lectura" class="lectura"></p>
      <p class="kicker" id="reto"></p>
      <button type="button" class="principal" data-accion="comprobar">Comprobar lectura</button>
      <p id="mensaje-color"></p>
      <p class="nota" id="aciertos"></p>
      <p class="nota">La serie E12 es la más común en el taller: 1,0 · 1,2 · 1,5 · 1,8 · 2,2 · 2,7 · 3,3 · 3,9 · 4,7 · 5,6 · 6,8 · 8,2 y sus múltiplos de 10. Muchas resistencias de ±5 % siguen la E24, más fina; en este curso usamos la E12.</p>`;
  }

  function htmlRedes() {
    return `
      <div class="modos">
        <button type="button" data-accion="redes-modo" data-valor="serie">Serie</button>
        <button type="button" data-accion="redes-modo" data-valor="paralelo">Paralelo</button>
      </div>
      <div id="dibujo-serie">${D.redesSerie()}</div>
      <div id="dibujo-paralelo">${D.redesParalelo()}</div>
      <div class="trio">
        <div><span>Equivalente</span><strong id="red-req"></strong></div>
        <div><span>Corriente total</span><strong id="red-i"></strong></div>
        <div><span id="red-extra-n">Caídas</span><strong id="red-extra"></strong></div>
      </div>
      <p class="kicker">R1</p>
      ${htmlChips("redes-r1", VALORES)}
      <p class="kicker">R2</p>
      ${htmlChips("redes-r2", VALORES)}
      <p class="kicker">Fuente</p>
      ${htmlChips("redes-v", [5, 9, 12], (valor) => M.formatoTension(valor))}
      <p id="lectura" class="lectura" aria-live="polite"></p>
      <p id="aviso" class="aviso" hidden></p>`;
  }

  function htmlLed() {
    return `
      ${D.ledCircuito()}
      <p class="kicker">Tensión de la fuente</p>
      ${htmlChips("led-vs", [3, 5, 9, 12], (valor) => M.formatoTension(valor))}
      <p class="kicker">Tensión directa del LED (Vf)</p>
      ${htmlChips("led-vf", [1.8, 2, 2.1, 3.2], (valor) => M.formatoTension(valor))}
      <p class="kicker">Corriente de diseño</p>
      ${htmlChips("led-if", [5, 10, 15, 20], (valor) => `${valor} mA`)}
      <p class="cifra" id="cifra"></p>
      <p id="lectura" class="lectura" aria-live="polite"></p>
      <p id="aviso" class="aviso" hidden></p>
      <button type="button" class="secundario" data-accion="led-peligro">Ver qué pasa si olvidas la resistencia</button>
      <p class="nota">Los 2 V son un valor típico de un LED rojo, no una medida de tu pieza. La pata larga es el ánodo.</p>`;
  }

  function htmlDivisor() {
    return `
      ${D.divisor()}
      <p class="cifra" id="cifra"></p>
      <div class="perilla" id="perilla" aria-hidden="true"><div class="aguja"></div></div>
      <p class="kicker">Posición del cursor</p>
      <input id="div-p" data-campo="div-p" type="range" min="0" max="100" step="1" aria-label="Posición del cursor" />
      <p class="kicker">Tensión de entrada</p>
      ${htmlChips("div-vin", [5, 9, 12], (valor) => M.formatoTension(valor))}
      <p id="lectura" class="lectura" aria-live="polite"></p>
      <p class="nota">Es un divisor ideal, sin carga. Si conectas un LED a la salida, la tensión baja y este cálculo deja de valer.</p>`;
  }

  function htmlRc() {
    return `
      <div class="rc-par">
        <div class="visor-circuito">
          <div class="visor-cab">
            <span class="visor-titulo">Banco de pruebas</span>
            <span class="visor-estado">Curva de carga</span>
          </div>
          <svg id="curva" viewBox="0 0 360 186" class="dibujo dibujo-visor" role="img" aria-label="Curva de carga del condensador">
            <path class="eje" d="M72 148 H344"/>
            <path class="eje" d="M72 148 V28"/>
            <path id="rc-trazo" class="trazo" d=""/>
            <path id="rc-tau" class="pista" d="M126 148 V28"/>
            <circle id="rc-punto" class="rc-punto" cx="72" cy="148" r="6"/>
            <text class="etiqueta" x="8" y="20">V</text>
            <text id="eje-v-fuente" class="etiqueta" x="8" y="44"></text>
            <text id="eje-v-tau" class="v-sobre" x="8" y="96"></text>
            <text id="eje-v-cero" class="etiqueta" x="8" y="152"></text>
            <text class="etiqueta" x="338" y="172">t</text>
            <text class="etiqueta" x="66" y="170">0</text>
            <text id="eje-t-tau" class="etiqueta" x="126" y="170">τ</text>
            <text id="eje-t-5" class="etiqueta" x="300" y="170">5τ</text>
            <text id="rc-tau-etiq" class="etiqueta" x="132" y="24">τ</text>
          </svg>
        </div>
        ${D.rcMini()}
      </div>
      <p class="cifra" id="cifra"></p>
      <p id="rc-instante" class="formula"></p>
      <p id="lectura" class="lectura"></p>
      <button type="button" class="principal" id="btn-rc" data-accion="rc-play">Cargar</button>
      <p class="kicker">Resistencia</p>
      ${htmlChips("rc-r", VALORES_RC)}
      <p class="kicker">Condensador</p>
      ${htmlChips("rc-c", CAPS, (valor) => `${valor} µF`)}
      <p class="nota">A 9 V este condensador guarda muy poca energía. Aun así, respeta la polaridad (la raya es el negativo) y usa uno con tensión nominal mayor que la de la pila.</p>`;
  }

  function htmlLlave() {
    return `
      ${D.llave()}
      <p class="nota">BC547 con la cara plana hacia ti y las patas hacia abajo. Un 2N2222 no usa este orden: verifica su datasheet (pinout).</p>
      <button type="button" class="principal" id="btn-pulsar" data-accion="pulsar" aria-pressed="false">Cerrar switch de base (Saturación)</button>
      <p class="cifra" id="cifra"></p>
      <p id="lectura" class="lectura" aria-live="polite"></p>
      <p id="aviso" class="aviso" hidden></p>
      <p class="kicker">Tensión de la fuente</p>
      ${htmlChips("llave-vs", [3, 5, 9], (valor) => M.formatoTension(valor))}
      <p class="kicker">Tensión directa del LED (Vf)</p>
      ${htmlChips("llave-vf", [2, 3.2], (valor) => M.formatoTension(valor))}
      <p class="kicker">Corriente de colector de diseño</p>
      ${htmlChips("llave-ic", [10, 15], (valor) => `${valor} mA`)}
      <p class="nota">Aquí el transistor es un interruptor ideal: abierto o cerrado. Uno real tiene pequeñas fugas y tarda un poco en conmutar.</p>`;
  }

  function htmlMedir() {
    return `
      <div class="modos">
        <button type="button" data-accion="metro" data-valor="tension">Tensión</button>
        <button type="button" data-accion="metro" data-valor="corriente">Corriente</button>
        <button type="button" data-accion="metro" data-valor="ohm">Resistencia</button>
      </div>
      <div id="dibujo-tension">${D.medirTension()}</div>
      <div id="dibujo-corriente">${D.medirCorriente()}</div>
      <div id="dibujo-ohm">${D.medirOhm()}</div>
      <p class="cita" id="metro-cita"></p>
      <p id="lectura" class="lectura"></p>
      <button type="button" class="secundario" data-accion="trampa">¿Y si conecto el amperímetro en paralelo?</button>
      <p id="aviso" class="aviso" hidden></p>`;
  }

  function htmlProto() {
    const hoyo = (grupo, nombre) =>
      `<button type="button" class="hoyo" data-accion="hoyo" data-valor="${grupo}" aria-label="${nombre}"></button>`;
    const rail = (grupo, nombre) =>
      `<div class="rail">${Array.from({ length: 8 }, (_, indice) => hoyo(grupo, `${nombre} ${indice + 1}`)).join("")}</div>`;
    const lado = (grupo, cols) =>
      `<div class="mitad">${cols.map((col) => hoyo(grupo, `${col} fila ${grupo.slice(1)}`)).join("")}</div>`;
    const filas = [1, 2, 3, 4, 5, 6]
      .map(
        (fila) =>
          `<div class="mitades">${lado(`L${fila}`, ["a", "b", "c", "d", "e"])}<div class="zanja"></div>${lado(`R${fila}`, ["f", "g", "h", "i", "j"])}</div>`,
      )
      .join("");
    return `
      <div class="proto">
        ${rail("P", "riel positivo")}
        ${rail("N", "riel negativo")}
        <p class="letras"><span>a b c d e</span><span>f g h i j</span></p>
        ${filas}
      </div>
      <p id="lectura" class="lectura" aria-live="polite"></p>
      <p class="nota">Toca un agujero: se iluminan los que están conectados por dentro del tablero.</p>`;
  }

  function htmlEstacion(id) {
    const est = estacionDe(id);
    const cuerpos = {
      camino: htmlCamino,
      ohm: htmlOhm,
      colores: htmlColores,
      redes: htmlRedes,
      led: htmlLed,
      divisor: htmlDivisor,
      condensador: htmlRc,
      llave: htmlLlave,
      medir: htmlMedir,
      proto: htmlProto,
    };
    if (!est || !cuerpos[id]) return htmlMapa();
    return htmlLeccion(est, cuerpos[id]());
  }

  function pararRc() {
    if (rcReloj != null) cancelAnimationFrame(rcReloj);
    rcReloj = null;
    state.rc.playing = false;
  }

  function datosOhm() {
    const o = state.ohm;
    if (o.busca === "V") {
      const i = o.iMa / 1000;
      return { busca: "V", i, r: o.r, v: M.tension(i, o.r) };
    }
    if (o.busca === "R") {
      const i = o.iMa / 1000;
      return { busca: "R", v: o.v, i, r: M.resistencia(o.v, i) };
    }
    return { busca: "I", v: o.v, r: o.r, i: M.corriente(o.v, o.r) };
  }

  function anchoTubo(ohm) {
    const log = Math.log10(Math.max(10, ohm));
    const t = Math.min(1, Math.max(0, (log - 2.3) / (5 - 2.3)));
    return 36 - t * 26;
  }

  function syncCamino() {
    const escena = M.ESCENAS.camino;
    const cerrado = state.camino.cerrado;
    const i = cerrado ? M.corriente(escena.v, escena.rLampara) : 0;
    const vLamp = M.tension(i, escena.rLampara);
    const vSw = escena.v - vLamp;
    const lazo = document.getElementById("lazo");
    const visor = document.getElementById("visor-camino");
    const seg = segundosFlujo(i);
    if (lazo) {
      lazo.classList.toggle("vivo", Boolean(seg));
      lazo.style.setProperty("--brillo", String(brilloDe(i)));
      if (seg) lazo.style.setProperty("--flujo", `${seg}s`);
    }
    if (visor) visor.classList.toggle("vivo", Boolean(seg));
    txt("estado-camino", cerrado ? "Cerrado · fluye corriente" : "Abierto · en reposo");
    const brazo = document.getElementById("palanca-brazo");
    if (brazo) {
      brazo.setAttribute("transform", `translate(146,176) rotate(${cerrado ? 0 : -28})`);
    }
    const boton = document.getElementById("btn-interruptor");
    if (boton) {
      boton.textContent = cerrado ? "Abrir circuito" : "Cerrar circuito";
      boton.setAttribute("aria-pressed", cerrado ? "true" : "false");
    }
    txt("camino-vpila", M.formatoTension(escena.v));
    txt("camino-vlamp", M.formatoTension(vLamp));
    txt("camino-vsw", M.formatoTension(vSw));
    txt("etiq-vpila", `Pila ${M.formatoTension(escena.v)}`);
    txt("etiq-vlamp", `Lámpara ${M.formatoTension(vLamp)}`);
    txt("etiq-vsw", `Interruptor ${M.formatoTension(vSw)}`);
    txt("cifra", M.formatoCorriente(i));
    txt(
      "lectura",
      cerrado
        ? "Circuito cerrado: circula corriente. Toda la tensión de la pila cae en la lámpara, porque un interruptor ideal no tiene caída."
        : "Circuito abierto: no circula corriente. La lámpara queda en 0 V y toda la tensión de la pila aparece entre los contactos del interruptor.",
    );
  }

  function syncOhm() {
    const c = datosOhm();
    const escenario = document.getElementById("escenario");
    if (escenario) escenario.dataset.busca = c.busca;
    marcar("ohm-busca", c.busca);
    marcar("ohm-r", state.ohm.r);
    const vIn = document.getElementById("ohm-v");
    if (vIn && document.activeElement !== vIn) vIn.value = String(state.ohm.v);
    const iIn = document.getElementById("ohm-i");
    if (iIn && document.activeElement !== iIn) iIn.value = String(state.ohm.iMa);
    txt("ohm-v-leyenda", M.formatoTension(state.ohm.v));
    txt("ohm-i-leyenda", M.formatoCorriente(state.ohm.iMa / 1000));
    const roles = { I: "Corriente", V: "Tensión", R: "Resistencia" };
    const formulas = { I: "I = V / R", V: "V = I × R", R: "R = V / I" };
    txt("ohm-rol", roles[c.busca]);
    txt("formula", formulas[c.busca]);
    const cifra =
      c.busca === "I" ? M.formatoCorriente(c.i) : c.busca === "V" ? M.formatoTension(c.v) : M.formatoOhm(c.r);
    txt("cifra", cifra);
    const potenciaTxt = M.formatoPotencia(M.potencia(c.v, c.i));
    let frase = "";
    if (c.busca === "I") {
      frase = `Con ${M.formatoTension(c.v)} sobre ${M.formatoOhm(c.r)} circulan ${M.formatoCorriente(c.i)}. La resistencia disipa ${potenciaTxt}.`;
    } else if (c.busca === "V") {
      frase = `Para que circulen ${M.formatoCorriente(c.i)} por ${M.formatoOhm(c.r)} hacen falta ${M.formatoTension(c.v)}. La resistencia disipa ${potenciaTxt}.`;
    } else {
      frase = `Para ${M.formatoTension(c.v)} y ${M.formatoCorriente(c.i)} necesitas ${M.formatoOhm(c.r)} (${potenciaTxt}).`;
      const arriba = c.r ? M.siguienteE12(c.r) : null;
      const abajo = c.r ? M.e12NoMayor(c.r) : null;
      if (arriba != null && abajo != null && !M.mismoNumero(arriba, abajo)) {
        frase += ` Como ${M.formatoOhm(c.r)} no existe en la serie comercial E12, en la práctica elegirías ${M.formatoOhm(abajo)} o ${M.formatoOhm(arriba)}.`;
      } else if (arriba != null) {
        frase += " Es un valor comercial de la serie E12.";
      }
    }
    txt("lectura", frase);
    const avisos = [];
    if (c.v > 12) {
      avisos.push(`El resultado da ${M.formatoTension(c.v)}. Las prácticas de este curso no pasan de 12 V, por eso el dibujo se queda en ese tope.`);
    }
    ponerAviso(avisos.join(" "));
    const p = M.potencia(c.v, c.i);
    const zona = M.zonaPotencia(p);
    const termo = document.getElementById("termo");
    if (termo && zona) {
      termo.className = `termo ${zona}`;
      const cuarto = M.formatoPotencia(M.POTENCIA_CUARTO_W);
      const textos = {
        holgada: ["Potencia segura:", `Una resistencia estándar de 1/4 W (${cuarto}) trabaja fría y sin riesgo a este valor.`],
        ambar: ["Cerca del límite:", `Una resistencia de 1/4 W (${cuarto}) aguanta, pero se calienta. Conviene dejar más margen.`],
        caliente: ["Potencia excesiva:", `Supera los ${cuarto} de una resistencia de 1/4 W: se recalienta y puede quemarse. Hace falta una de mayor potencia.`],
      }[zona];
      txt("termo-zona", textos[0]);
      txt("termo-p", M.formatoPotencia(p));
      txt("termo-ref", textos[1]);
    }
    const aguaVista = document.getElementById("vista-agua");
    const esquemaVista = document.getElementById("vista-esquema");
    const vistaOhm = state.ohm.vista === "esquema" ? "esquema" : "agua";
    if (aguaVista) aguaVista.hidden = vistaOhm !== "agua";
    if (esquemaVista) esquemaVista.hidden = vistaOhm !== "esquema";
    marcar("ohm-vista", vistaOhm);
    txt("esq-v", M.formatoTension(c.v));
    txt("esq-r", M.formatoOhm(c.r));
    txt("esq-i", M.formatoCorriente(c.i));
    const agua = document.getElementById("agua");
    const valvula = document.getElementById("valvula");
    const borde = document.getElementById("valvula-borde");
    const chorro = document.getElementById("chorro");
    if (agua && c.v != null) {
      const vVisual = Math.max(0, Math.min(12, c.v));
      const alto = (vVisual / 12) * D.AGUA.altoMax;
      agua.setAttribute("y", String(D.AGUA.yBase - alto));
      agua.setAttribute("height", String(alto));
    }
    if (valvula && c.r) {
      const d = D.formaValvula(D.apertura(c.r));
      valvula.setAttribute("d", d);
      if (borde) borde.setAttribute("d", d);
    }
    if (chorro && c.i != null) {
      const grosor = Math.max(1.4, Math.min(9, (c.i / 0.02) * 9));
      chorro.setAttribute("stroke-width", String(grosor));
    }
    if (escenario && c.i != null) {
      const seg = segundosFlujo(c.i);
      escenario.classList.toggle("vivo", Boolean(seg));
      if (seg) escenario.style.setProperty("--flujo", `${seg}s`);
    }
  }

  function syncColores() {
    const claves = ["d1", "d2", "m", "t"];
    claves.forEach((clave, indice) => {
      const franja = document.getElementById(`franja-${indice}`);
      const color = state.colores[clave];
      if (franja) {
        franja.style.background = hexDe(color);
        franja.classList.toggle("activa", state.colores.banda === indice);
      }
      const boton = document.getElementById(`sel-${indice}`);
      if (boton) boton.textContent = nombreDe(color);
    });
    marcar("banda", state.colores.banda);
    const indice = state.colores.banda;
    const permitidos = new Set(
      M.CATALOGO_BANDAS.filter((color) => {
        if (indice === 0 || indice === 1) return color.digito;
        if (indice === 2) return color.mult;
        return color.tol;
      }).map((color) => color.id),
    );
    document.querySelectorAll('[data-accion="color"]').forEach((boton) => {
      boton.hidden = !permitidos.has(boton.dataset.valor);
      boton.classList.toggle("activa", boton.dataset.valor === state.colores[claves[indice]]);
    });
    const valor = M.valorBandas4(state.colores.d1, state.colores.d2, state.colores.m, state.colores.t);
    txt("cifra", valor ? M.formatoOhm(valor.ohm) : "—");
    txt("lectura", valor && valor.tolerancia != null ? `Tolerancia ${M.formatoPorcentaje(valor.tolerancia)}.` : "");
    const reto = C.retosColor[state.colores.reto % C.retosColor.length];
    const esperado = M.valorBandas4(reto[0], reto[1], reto[2], reto[3]);
    txt("reto", `Reto: arma una resistencia de ${M.formatoOhm(esperado.ohm)} al ${M.formatoPorcentaje(esperado.tolerancia)}.`);
    txt("mensaje-color", state.colores.mensaje);
    txt("aciertos", `Lecturas correctas: ${state.colores.aciertos}. Con tres, el módulo queda completado.`);
  }

  function syncRedes() {
    const redes = state.redes;
    const red = M.redDos(redes.modo, redes.v, redes.r1, redes.r2);
    marcar("redes-modo", redes.modo);
    marcar("redes-r1", redes.r1);
    marcar("redes-r2", redes.r2);
    marcar("redes-v", redes.v);
    const serie = document.getElementById("dibujo-serie");
    const paralelo = document.getElementById("dibujo-paralelo");
    if (serie) serie.hidden = redes.modo !== "serie";
    if (paralelo) paralelo.hidden = redes.modo !== "paralelo";
    const enlacePractica = document.getElementById("enlace-practica-redes");
    if (enlacePractica) {
      enlacePractica.setAttribute(
        "href",
        `#/practica/${redes.modo === "paralelo" ? "paralelo" : "serie"}`,
      );
    }
    if (!red) return;
    txt("red-req", M.formatoOhm(red.req));
    txt("red-i", M.formatoCorriente(red.i));
    if (red.modo === "serie") {
      txt("red-extra-n", "Caídas");
      txt("red-extra", `${M.formatoTension(red.v1)} + ${M.formatoTension(red.v2)}`);
      txt(
        "lectura",
        M.cierraRed(red)
          ? "La corriente es la misma en las dos resistencias, y sus caídas suman la tensión de la pila."
          : "Las caídas no suman la tensión de la pila. Revisa los valores.",
      );
    } else {
      const iguales = M.mismoNumero(red.i1, red.i2);
      txt("red-extra-n", iguales ? "Cada rama" : "Ramas");
      txt("red-extra", iguales ? M.formatoCorriente(red.i1) : `${M.formatoCorriente(red.i1)} · ${M.formatoCorriente(red.i2)}`);
      txt(
        "lectura",
        M.cierraRed(red)
          ? "Las dos ramas tienen la tensión de la pila, y la corriente total es la suma de las dos ramas."
          : "Las corrientes de las ramas no suman la total. Revisa los valores.",
      );
    }
    pintarFlujo(document.getElementById("svg-serie"), red.i);
    pintarFlujo(document.getElementById("svg-par"), red.i);
    if (red.modo === "serie") {
      txt("ser-v1", M.formatoTension(red.v1));
      txt("ser-v2", M.formatoTension(red.v2));
      txt("ser-i1", M.formatoCorriente(red.i1));
      txt("ser-i2", M.formatoCorriente(red.i2));
    } else {
      txt("par-v", M.formatoTension(red.v1));
      txt("par-i1", M.formatoCorriente(red.i1));
      txt("par-i2", M.formatoCorriente(red.i2));
      /* Misma longitud de vía: velocidad visual ∝ corriente de cada rama. */
      pintarFlujo(document.getElementById("par-flujo-1"), red.i1);
      pintarFlujo(document.getElementById("par-flujo-2"), red.i2);
      pintarFlujo(document.getElementById("par-flujo-ret"), red.i);
    }
    const p1 = M.potencia(red.v1, red.i1);
    const p2 = M.potencia(red.v2, red.i2);
    const peor = Math.max(p1, p2);
    ponerAviso(
      peor > M.POTENCIA_CUARTO_W
        ? `Al menos una resistencia disipa más de ${M.formatoPotencia(M.POTENCIA_CUARTO_W)}. Una de 1/4 W se recalentaría en el protoboard.`
        : "",
    );
  }

  function syncLed() {
    const led = state.led;
    marcar("led-vs", led.vs);
    marcar("led-vf", led.vf);
    marcar("led-if", led.ifmA);
    const dibujo = document.getElementById("led-dibujo");
    const visorLed = document.getElementById("visor-led");
    const zig = document.getElementById("zig-led");
    const puente = document.getElementById("puente-led");
    const cuenta = M.resistenciaLed(led.vs, led.vf, led.ifmA);
    if (zig) zig.hidden = led.sinR;
    if (puente) puente.hidden = !led.sinR;
    if (led.sinR) {
      if (dibujo) {
        dibujo.classList.add("peligro");
        dibujo.classList.remove("vivo");
        dibujo.style.setProperty("--brillo", "1");
      }
      if (visorLed) {
        visorLed.classList.add("peligro");
        visorLed.classList.remove("vivo");
      }
      txt("estado-led", "¡Sin resistencia!");
      txt("cifra", "Sin límite");
      txt("lectura", "No conectes nunca un LED así.");
      ponerAviso(
        "Sin resistencia, nada limita la corriente. No hay un valor fiable que calcular, porque depende de la pila y del LED, pero el resultado es el mismo: el LED se daña.",
      );
      return;
    }
    if (dibujo) dibujo.classList.remove("peligro");
    if (visorLed) visorLed.classList.remove("peligro");
    if (!cuenta.ok) {
      if (dibujo) {
        dibujo.classList.remove("vivo");
        dibujo.classList.remove("peligro");
        dibujo.style.setProperty("--brillo", "0");
      }
      if (visorLed) visorLed.classList.remove("vivo");
      txt("estado-led", "Sin luz · voltaje bajo");
      txt("cifra", "No alcanza");
      txt("lectura", "La fuente no supera la tensión directa del LED, así que no enciende. Sin corriente, no hay resistencia que calcular.");
      ponerAviso("");
      return;
    }
    if (dibujo) {
      dibujo.classList.remove("peligro");
      const seg = segundosFlujo(cuenta.corrienteA);
      dibujo.classList.toggle("vivo", Boolean(seg));
      dibujo.style.setProperty("--brillo", String(brilloDe(cuenta.corrienteA)));
      if (seg) dibujo.style.setProperty("--flujo", `${seg}s`);
      if (visorLed) visorLed.classList.toggle("vivo", Boolean(seg));
      txt("estado-led", "Encendido · protegido");
    }
    txt("cifra", M.formatoOhm(cuenta.e12));
    txt(
      "lectura",
      `El cálculo pide al menos ${M.formatoOhm(cuenta.minima)}. El valor comercial E12 inmediatamente superior es ${M.formatoOhm(cuenta.e12)} (${cuenta.bandas ? cuenta.bandas.conOro : "E12"}). Con ella circulan ${M.formatoCorriente(cuenta.corrienteA)} y la resistencia disipa ${M.formatoPotencia(cuenta.potenciaW)}.`,
    );
    const avisos = [];
    if (cuenta.potenciaW > M.POTENCIA_CUARTO_W) {
      avisos.push(`La resistencia disiparía más de ${M.formatoPotencia(M.POTENCIA_CUARTO_W)}: una de 1/4 W se recalentaría.`);
    }
    if (led.ifmA > 15) {
      avisos.push("Para un LED rojo de 5 mm este curso trabaja entre 5 y 15 mA. Si quieres más corriente, verifica el datasheet.");
    }
    ponerAviso(avisos.join(" "));
  }

  function syncDivisor() {
    const p = state.divisor.p;
    const vout = M.divisor(state.divisor.vin, p);
    marcar("div-vin", state.divisor.vin);
    const rango = document.getElementById("div-p");
    if (rango && document.activeElement !== rango) rango.value = String(Math.round(p * 100));
    const perilla = document.getElementById("perilla");
    if (perilla) perilla.style.setProperty("--p", String(p));
    const x = 228 - p * 118;
    const cursor = document.getElementById("cursor");
    const punta = document.getElementById("cursor-punta");
    if (cursor) cursor.setAttribute("d", `M ${x - 10} 44 L ${x - 2} 62`);
    if (punta) punta.setAttribute("points", `${x},68 ${x - 9},58 ${x + 1},54`);
    txt("etiq-vout", `Salida · ${M.formatoTension(vout)}`);
    txt("cifra", M.formatoTension(vout));
    txt(
      "lectura",
      `Vout = ${M.formatoTension(state.divisor.vin)} × ${M.coma(p)} = ${M.formatoTension(vout)}.`,
    );
  }

  function geometriaRc(t, tau) {
    const v = M.ESCENAS.rc.v;
    const vc = M.tensionCarga(v, t, tau);
    return {
      x: 72 + (t / (5 * tau)) * 268,
      y: 148 - (vc / v) * 108,
      vc,
    };
  }

  function dibujarCurva() {
    const tau = M.tau(state.rc.r, state.rc.cUf * 1e-6);
    const v = M.ESCENAS.rc.v;
    if (!tau) return null;
    let d = "";
    for (let i = 0; i <= 80; i += 1) {
      const punto = geometriaRc((i / 80) * 5 * tau, tau);
      d += `${i === 0 ? "M" : "L"}${punto.x.toFixed(1)} ${punto.y.toFixed(1)} `;
    }
    const trazo = document.getElementById("rc-trazo");
    if (trazo) trazo.setAttribute("d", d.trim());
    const xTau = geometriaRc(tau, tau).x;
    const linea = document.getElementById("rc-tau");
    const etiq = document.getElementById("rc-tau-etiq");
    if (linea) linea.setAttribute("d", `M${xTau.toFixed(1)} 148 V28`);
    if (etiq) etiq.setAttribute("x", String(xTau + 6));
    const aTau = M.tensionCarga(v, tau, tau);
    txt("eje-v-fuente", M.formatoTension(v));
    txt("eje-v-cero", "0 V");
    txt("eje-v-tau", `${M.formatoTension(aTau)} · ${M.formatoPorcentaje(aTau / v)}`);
    const marcaTau = document.getElementById("eje-v-tau");
    if (marcaTau) {
      marcaTau.setAttribute("x", String(Math.round(xTau + 8)));
      marcaTau.setAttribute("y", String(Math.round(geometriaRc(tau, tau).y - 8)));
    }
    const tTau = document.getElementById("eje-t-tau");
    if (tTau) tTau.setAttribute("x", String(Math.round(xTau - 4)));
    txt("cifra", M.formatoTau(tau));
    txt(
      "lectura",
      `En t = τ el condensador llega a ${M.formatoTension(aTau)}, cerca del ${M.formatoPorcentaje(aTau / v)} de los ${M.formatoTension(v)} de la fuente. Cargado del todo almacena ${M.formatoEnergia(M.energiaCondensador(state.rc.cUf * 1e-6, v))}.`,
    );
    return tau;
  }

  function colocarRc(t, tau) {
    const punto = geometriaRc(t, tau);
    const circulo = document.getElementById("rc-punto");
    if (!circulo) {
      pararRc();
      return;
    }
    circulo.setAttribute("cx", punto.x.toFixed(1));
    circulo.setAttribute("cy", punto.y.toFixed(1));
    nivelRc(punto.vc / M.ESCENAS.rc.v);
    txt("rc-instante", `t = ${M.formatoTau(t)} · ${M.formatoTension(punto.vc)}`);
  }

  function tickRc(inicio) {
    if (!state.rc.playing) return;
    const tau = M.tau(state.rc.r, state.rc.cUf * 1e-6);
    if (!tau) return;
    const transcurrido = (performance.now() - inicio) / 1000;
    const tFin = 5 * tau;
    if (transcurrido >= tFin) {
      colocarRc(tFin, tau);
      state.rc.playing = false;
      rcReloj = null;
      const esquema = document.getElementById("rc-esquema");
      const visorRc = document.getElementById("visor-rc");
      if (esquema) esquema.classList.remove("vivo");
      if (visorRc) visorRc.classList.remove("vivo");
      txt("estado-rc", "Cargado (≈ 99 %)");
      const boton = document.getElementById("btn-rc");
      if (boton) boton.textContent = "Cargar de nuevo";
      return;
    }
    colocarRc(transcurrido, tau);
    rcReloj = requestAnimationFrame(() => tickRc(inicio));
  }

  function syncRc() {
    marcar("rc-r", state.rc.r);
    marcar("rc-c", state.rc.cUf);
    const tau = dibujarCurva();
    const esquema = document.getElementById("rc-esquema");
    const visorRc = document.getElementById("visor-rc");
    if (esquema) esquema.classList.toggle("vivo", state.rc.playing);
    if (visorRc) visorRc.classList.toggle("vivo", state.rc.playing);
    txt("estado-rc", state.rc.playing ? "Cargando…" : "En reposo");
    const boton = document.getElementById("btn-rc");
    if (boton) boton.textContent = state.rc.playing ? "Parar" : "Cargar";
    if (!state.rc.playing && tau) {
      colocarRc(0, tau);
      txt("rc-instante", "En reposo (t = 0). Pulsa Cargar para ver la curva.");
    }
  }

  function syncLlave() {
    const llave = state.llave;
    marcar("llave-vs", llave.vs);
    marcar("llave-vf", llave.vf);
    marcar("llave-ic", llave.icmA);
    const diseno = M.disenoLlave(llave.vs, llave.vf, llave.icmA);
    const svg = document.getElementById("llave-svg");
    const visorLlave = document.getElementById("visor-llave");
    const brazo = document.getElementById("sw-llave-brazo");
    const boton = document.getElementById("btn-pulsar");
    const encendido = Boolean(llave.pulsado && diseno.ok);
    if (brazo) brazo.setAttribute("transform", `translate(66,70) rotate(${encendido ? 0 : -32})`);
    if (svg) {
      svg.classList.toggle("vivo", encendido);
      svg.style.setProperty("--brillo", encendido ? "1" : "0");
      const seg = segundosFlujo(encendido && diseno.ok ? diseno.corrienteConE12A : 0);
      if (seg) svg.style.setProperty("--flujo", `${seg}s`);
    }
    if (visorLlave) visorLlave.classList.toggle("vivo", encendido);
    txt("estado-llave", encendido ? "Saturación · encendido" : "Corte · apagado");
    if (boton) {
      boton.textContent = llave.pulsado ? "Abrir switch de base (Corte)" : "Cerrar switch de base (Saturación)";
      boton.setAttribute("aria-pressed", llave.pulsado ? "true" : "false");
    }
    if (!diseno.ok) {
      txt("cifra", "No alcanza");
      txt("lectura", "La fuente no alcanza para cubrir el LED y la caída del transistor. No hay resistencias que calcular.");
      ponerAviso("");
      return;
    }
    txt("cifra", `${M.formatoOhm(diseno.rcE12)} · ${M.formatoOhm(diseno.rbE12)}`);
    const h = diseno.hipotesis;
    txt(
      "lectura",
      encendido
        ? `Switch de base cerrado: el transistor satura y el LED enciende. Con estas resistencias circulan ${M.formatoCorriente(diseno.corrienteConE12A)} por el colector y ${M.formatoCorriente(diseno.ibConE12A)} por la base.`
        : `Switch de base abierto: sin corriente de base, el transistor está en corte y el LED apagado. Rc = ${M.formatoOhm(diseno.rcE12)} (${diseno.bandasRc.conOro}) y Rb = ${M.formatoOhm(diseno.rbE12)} (${diseno.bandasRb.conOro}).`,
    );
    ponerAviso(
      `Valores supuestos para el diseño, no medidos en tu transistor: Vbe = ${M.coma(h.vbe)} V, Vce(sat) = ${M.coma(h.vceSat)} V y beta forzada de ${h.betaForzada}. Rc se redondea al valor E12 superior y Rb al inferior.`,
    );
  }

  function syncMedir() {
    marcar("metro", state.metro.modo);
    ["tension", "corriente", "ohm"].forEach((modo) => {
      const nodo = document.getElementById(`dibujo-${modo}`);
      if (nodo) nodo.hidden = state.metro.modo !== modo;
    });
    const textos = {
      tension: ["El voltímetro va en paralelo.", "No abras el circuito: apoya las puntas en los dos extremos del componente que quieres medir."],
      corriente: ["El amperímetro va en serie.", "Abre el circuito e intercala el medidor. Por dentro tiene muy poca resistencia; por eso nunca va en paralelo."],
      ohm: ["El óhmetro mide sin alimentación.", "Mide la resistencia sola o con el circuito desconectado. Con la pila puesta, la lectura no es válida."],
    };
    const par = textos[state.metro.modo];
    txt("metro-cita", par[0]);
    txt("lectura", par[1]);
    ponerAviso(
      state.metro.trampa
        ? "Un amperímetro en paralelo es casi un cortocircuito. No hay una corriente segura que calcular: pasará todo lo que la pila pueda entregar y se fundirá el fusible del medidor, o algo peor. No lo hagas."
        : "",
    );
  }

  function syncProto() {
    const grupo = state.proto.hoyo;
    document.querySelectorAll('[data-accion="hoyo"]').forEach((boton) => {
      boton.classList.toggle("unido", Boolean(grupo) && boton.dataset.valor === grupo);
    });
    const frases = {
      P: "El riel positivo funciona como un solo cable largo: todos sus agujeros están conectados, pero no con el riel negativo.",
      N: "El riel negativo también recorre todo el tablero y no está conectado con el positivo.",
    };
    let frase = "Toca un agujero para ver con cuáles está conectado.";
    if (grupo === "P" || grupo === "N") frase = frases[grupo];
    else if (grupo.startsWith("L") || grupo.startsWith("R")) {
      frase = "Los cinco agujeros de esta media fila están conectados. La canaleta central los separa de la otra mitad.";
    }
    txt("lectura", frase);
  }

  function sincronizar() {
    const ruta = leerRuta();
    const sonido = document.getElementById("btn-sonido");
    if (sonido) sonido.setAttribute("aria-pressed", state.sonido ? "true" : "false");
    if (ruta.seccion === "inicio") {
      syncMiniLed();
      return;
    }
    if (ruta.seccion !== "estacion") return;
    const tabla = {
      camino: syncCamino,
      ohm: syncOhm,
      colores: syncColores,
      redes: syncRedes,
      led: syncLed,
      divisor: syncDivisor,
      condensador: syncRc,
      llave: syncLlave,
      medir: syncMedir,
      proto: syncProto,
    };
    if (tabla[ruta.id]) tabla[ruta.id]();
  }

  function navActivo(ruta) {
    if (ruta.seccion === "inicio") return "inicio";
    if (ruta.seccion === "uso" || ruta.seccion === "legal") return "uso";
    if (ruta.seccion === "practicas" || ruta.seccion === "practica") return "practicas";
    if (ruta.seccion === "repaso") return "repaso";
    if (ruta.seccion === "banco" || ruta.id === "proto") return "banco";
    return "mapa";
  }

  function htmlUso() {
    const C = globalThis.ConfigPublico || {};
    const base = C.urlPublica || "https://hernan240254.github.io/primer-banco/";
    const form = C.formularioOpinion;
    const escucha = C.escuchaActiva !== false && form;
    const gc = C.goatCounter;
    return `
      <article class="pagina">
        <p class="kicker">Taller 9V</p>
        <h1>Uso del taller</h1>
        <div class="ficha">
          <p>Material de estudio gratuito en la web. No sustituye la práctica presencial de laboratorio ni el criterio del profesor.</p>
          <p>El avance de las estaciones y prácticas se guarda <strong>solo en este navegador</strong>. No hay cuentas en servidor. Lee <a href="#/legal">términos y privacidad</a>.</p>
          <h2>Enlace del taller</h2>
          <p><strong><a href="${base}" target="_blank" rel="noopener">${base}</a></strong></p>
          <p class="muted">En el móvil: menú del navegador (⋮) → <strong>Añadir a pantalla de inicio</strong> para abrirlo como app. En el PC puedes guardar el enlace en favoritos.</p>
          ${
            gc
              ? `<p class="muted">Este sitio usa un contador de visitas agregado (sin identificar personas). Detalle en <a href="#/legal">términos y privacidad</a>.</p>`
              : ""
          }
        </div>
        ${
          escucha
            ? `<div class="ficha prueba-publica">
          <h2>¿Te sirvió este taller?</h2>
          <p>Si probaste las estaciones, el simulador o las prácticas, puedes contarnos en dos minutos si te resultó útil o qué mejorarías. Es opcional y no requiere crear cuenta en esta web.</p>
          <p><a class="principal" href="${form}" target="_blank" rel="noopener">Dejar mi opinión</a></p>
        </div>`
            : ""
        }
        <p><a href="#/mapa">Volver al temario</a></p>
      </article>`;
  }

  function htmlLegal() {
    const gc = globalThis.ConfigPublico?.goatCounter;
    return `
      <article class="pagina">
        <h1>Términos y privacidad</h1>
        <div class="ficha">
          <h2>Qué es</h2>
          <p>Taller didáctico de electrónica básica con pila de 9 V. No sustituye el laboratorio presencial, una certificación ni la supervisión de un profesor.</p>
          <h2>Datos en el navegador</h2>
          <p>El avance de estaciones, prácticas y repaso se guarda solo en este navegador (almacenamiento local). No hay cuentas de usuario ni servidor de autenticación.</p>
          <h2>Gráficos y audio</h2>
          <p>Los gráficos y circuitos son propios. El audio opcional se genera localmente en el dispositivo.</p>
          <h2>Acceso</h2>
          <p>El taller web es gratuito y de estudio.</p>
          <h2>Formulario de opinión</h2>
          <p>En <a href="#/uso">Uso</a> puedes enviar comentarios opcionales mediante un formulario externo (Google). No hace falta crear cuenta en este sitio.</p>
          ${
            gc
              ? `<h2>Visitas agregadas</h2><p>Usamos GoatCounter para contar visitas de forma agregada (sin identificar personas ni vender datos). Puedes bloquearlo con tu bloqueador de anuncios si lo prefieres.</p>`
              : ""
          }
        </div>
        <p><a href="#/uso">Volver a Uso</a></p>
      </article>`;
  }

  function pintar() {
    pararRc();
    const ruta = leerRuta();
    const activo = navActivo(ruta);
    document.querySelectorAll("[data-nav]").forEach((enlace) => {
      if (enlace.dataset.nav === activo) enlace.setAttribute("aria-current", "page");
      else enlace.removeAttribute("aria-current");
    });
    if (ruta.seccion === "estacion" && ruta.id && !state.vistas[ruta.id]) {
      state.vistas[ruta.id] = true;
      guardar();
    }
    if (ruta.seccion === "banco") vista.innerHTML = htmlBanco();
    else if (ruta.seccion === "estacion") vista.innerHTML = htmlEstacion(ruta.id);
    else if (ruta.seccion === "practicas") vista.innerHTML = htmlPracticas();
    else if (ruta.seccion === "practica") vista.innerHTML = htmlPractica(ruta.id);
    else if (ruta.seccion === "repaso") vista.innerHTML = htmlRepaso();
    else if (ruta.seccion === "uso") vista.innerHTML = htmlUso();
    else if (ruta.seccion === "legal") vista.innerHTML = htmlLegal();
    else if (ruta.seccion === "mapa") vista.innerHTML = htmlMapa();
    else vista.innerHTML = htmlInicio();
    window.scrollTo(0, 0);
    sincronizar();
  }

  function comprobarColor() {
    const reto = C.retosColor[state.colores.reto % C.retosColor.length];
    const esperado = M.valorBandas4(reto[0], reto[1], reto[2], reto[3]);
    const leido = M.valorBandas4(state.colores.d1, state.colores.d2, state.colores.m, state.colores.t);
    const pedido = `${M.formatoOhm(esperado.ohm)} al ${M.formatoPorcentaje(esperado.tolerancia)}`;
    const obtenido = `${M.formatoOhm(leido.ohm)} al ${M.formatoPorcentaje(leido.tolerancia)}`;
    if (M.mismoNumero(leido.ohm, esperado.ohm) && leido.tolerancia === esperado.tolerancia) {
      state.colores.aciertos += 1;
      state.colores.reto += 1;
      state.colores.mensaje = `Correcto: ${pedido}.`;
      if (state.colores.aciertos >= 3) state.sellos.colores = true;
      tic(true);
    } else if (M.mismoNumero(leido.ohm, esperado.ohm)) {
      state.colores.mensaje = `El valor es correcto, pero la tolerancia no. Se pedía ${pedido}.`;
      tic(false);
    } else {
      state.colores.mensaje = `Esas bandas corresponden a ${obtenido}. El reto pide ${pedido}.`;
      tic(false);
    }
    guardar();
    sincronizar();
  }

  function clic(evento) {
    const boton = evento.target.closest("[data-accion]");
    if (!boton) return;
    const accion = boton.dataset.accion;
    const valor = boton.dataset.valor;
    if (accion === "tema") {
      aplicarTema(document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light");
      return;
    }
    if (accion === "sonido") {
      state.sonido = !state.sonido;
      guardar();
      sincronizar();
      tic(true);
      return;
    }
    if (accion === "empezar") {
      state.intro = false;
      guardar();
      ir("#/estacion/camino");
      return;
    }
    if (accion === "reiniciar") {
      const limpio = defecto();
      state.sellos = {};
      state.hechas = {};
      state.quizUltimo = null;
      state.colores.aciertos = 0;
      state.colores.reto = 0;
      state.colores.mensaje = "";
      state.repaso = limpio.repaso;
      guardar();
      pintar();
      return;
    }
    if (accion === "sello") {
      state.sellos[boton.dataset.id] = true;
      guardar();
      tic(true);
      const idx = C.estaciones.findIndex((est) => est.id === boton.dataset.id);
      if (idx >= 0 && C.estaciones[idx + 1]) ir(`#/estacion/${C.estaciones[idx + 1].id}`);
      else if (idx >= 0) ir("#/practicas");
      else pintar();
      return;
    }
    if (accion === "interruptor") {
      state.camino.cerrado = !state.camino.cerrado;
      guardar();
      tic(state.camino.cerrado);
      sincronizar();
      return;
    }
    if (accion === "ohm-busca") {
      state.ohm.busca = valor;
      guardar();
      sincronizar();
      return;
    }
    if (accion === "ohm-vista") {
      state.ohm.vista = valor === "esquema" ? "esquema" : "agua";
      guardar();
      sincronizar();
      return;
    }
    if (accion === "ohm-r") {
      state.ohm.r = Number(valor);
      guardar();
      sincronizar();
      return;
    }
    if (accion === "banda") {
      state.colores.banda = Number(valor);
      sincronizar();
      return;
    }
    if (accion === "color") {
      const claves = ["d1", "d2", "m", "t"];
      state.colores[claves[state.colores.banda]] = valor;
      guardar();
      sincronizar();
      return;
    }
    if (accion === "comprobar") {
      comprobarColor();
      return;
    }
    if (accion === "guia-metro") {
      state.guiaMetro = valor === "corriente" || valor === "ohm" ? valor : "tension";
      guardar();
      pintar();
      return;
    }
    if (accion === "redes-modo") {
      state.redes.modo = valor;
      guardar();
      sincronizar();
      return;
    }
    if (accion === "redes-r1" || accion === "redes-r2" || accion === "redes-v") {
      const campo = accion === "redes-r1" ? "r1" : accion === "redes-r2" ? "r2" : "v";
      state.redes[campo] = Number(valor);
      guardar();
      sincronizar();
      return;
    }
    if (accion === "led-vs" || accion === "led-vf" || accion === "led-if") {
      if (accion === "led-vs") state.led.vs = Number(valor);
      if (accion === "led-vf") state.led.vf = Number(valor);
      if (accion === "led-if") state.led.ifmA = Number(valor);
      state.led.sinR = false;
      guardar();
      sincronizar();
      return;
    }
    if (accion === "led-peligro") {
      state.led.sinR = !state.led.sinR;
      sincronizar();
      return;
    }
    if (accion === "div-vin") {
      state.divisor.vin = Number(valor);
      guardar();
      sincronizar();
      return;
    }
    if (accion === "rc-r") {
      state.rc.r = Number(valor);
      guardar();
      sincronizar();
      return;
    }
    if (accion === "rc-c") {
      state.rc.cUf = Number(valor);
      guardar();
      sincronizar();
      return;
    }
    if (accion === "rc-play") {
      state.rc.playing = !state.rc.playing;
      const esquema = document.getElementById("rc-esquema");
      const visorRc = document.getElementById("visor-rc");
      if (esquema) esquema.classList.toggle("vivo", state.rc.playing);
      if (visorRc) visorRc.classList.toggle("vivo", state.rc.playing);
      txt("estado-rc", state.rc.playing ? "Cargando…" : "En reposo");
      if (state.rc.playing) {
        if (rcReloj != null) cancelAnimationFrame(rcReloj);
        const inicio = performance.now();
        rcReloj = requestAnimationFrame(() => tickRc(inicio));
      } else if (rcReloj != null) {
        cancelAnimationFrame(rcReloj);
        rcReloj = null;
      }
      const botonRc = document.getElementById("btn-rc");
      if (botonRc) botonRc.textContent = state.rc.playing ? "Parar" : "Cargar";
      if (!state.rc.playing) sincronizar();
      return;
    }
    if (accion === "llave-vs" || accion === "llave-vf" || accion === "llave-ic") {
      if (accion === "llave-vs") state.llave.vs = Number(valor);
      if (accion === "llave-vf") state.llave.vf = Number(valor);
      if (accion === "llave-ic") state.llave.icmA = Number(valor);
      state.llave.pulsado = false;
      guardar();
      sincronizar();
      return;
    }
    if (accion === "pulsar") {
      state.llave.pulsado = !state.llave.pulsado;
      tic(state.llave.pulsado);
      sincronizar();
      return;
    }
    if (accion === "metro") {
      state.metro.modo = valor;
      state.metro.trampa = false;
      guardar();
      sincronizar();
      return;
    }
    if (accion === "trampa") {
      state.metro.trampa = !state.metro.trampa;
      sincronizar();
      return;
    }
    if (accion === "hoyo") {
      state.proto.hoyo = valor;
      guardar();
      sincronizar();
      return;
    }
    if (accion === "hecha") {
      state.hechas[boton.dataset.id] = !state.hechas[boton.dataset.id];
      guardar();
      pintar();
      return;
    }
    if (accion === "quiz") {
      if (state.repaso.eleccion != null) return;
      const indice = Number(boton.dataset.i);
      state.repaso.eleccion = indice;
      const pregunta = M.preguntasRepaso()[state.repaso.idx];
      tic(pregunta.opciones[indice].ok);
      guardar();
      pintar();
      return;
    }
    if (accion === "quiz-siguiente") {
      const pregunta = M.preguntasRepaso()[state.repaso.idx];
      state.repaso.respuestas.push({
        id: pregunta.id,
        ok: Boolean(pregunta.opciones[state.repaso.eleccion].ok),
      });
      state.repaso.eleccion = null;
      state.repaso.idx += 1;
      if (state.repaso.idx >= M.preguntasRepaso().length) {
        state.repaso.fin = true;
        state.quizUltimo = {
          buenas: state.repaso.respuestas.filter((item) => item.ok).length,
          total: state.repaso.respuestas.length,
        };
      }
      guardar();
      pintar();
      return;
    }
    if (accion === "quiz-otra") {
      state.repaso = defecto().repaso;
      guardar();
      pintar();
    }
  }

  function entrada(evento) {
    const campo = evento.target.dataset.campo;
    if (!campo) return;
    if (campo === "mini-led") {
      miniLedIdx = Math.max(0, Math.min(MINI_LED_VALORES.length - 1, Number(evento.target.value) || 0));
      syncMiniLed();
      return;
    }
    if (campo === "ohm-v") state.ohm.v = Number(evento.target.value);
    if (campo === "ohm-i") state.ohm.iMa = Number(evento.target.value);
    if (campo === "div-p") state.divisor.p = Number(evento.target.value) / 100;
    guardar();
    sincronizar();
  }

  document.body.addEventListener("click", clic);
  document.body.addEventListener("input", entrada);
  window.addEventListener("hashchange", pintar);
  aplicarTema(leerTema());
  if (!location.hash) location.hash = "#/inicio";
  else pintar();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
