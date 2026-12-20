/**
 * Motor de Taller 9V.
 * La pantalla solo muestra lo que sale de aquí.
 *
 * Reglas:
 * - ohm.corriente, ohm.tension, ohm.resistencia, ohm.potencia
 * - red.serie, red.paralelo, red.dos, red.divisor
 * - eia.e12 (IEC 60063, serie E12)
 * - eia.bandas4 (IEC 60062, cuatro bandas)
 * - led.limitadora (E12 hacia arriba: no quedar por debajo del mínimo)
 * - rc.tau, rc.carga, rc.energia
 * - llave.saturacion
 *     Rc hacia arriba (no pasarse de corriente en el LED)
 *     Rb hacia abajo (no quedarse corto de corriente de base)
 *     Vbe, VceSat y beta forzada son hipótesis de diseño, no medidas
 */
globalThis.MotorBanco = (function () {
  const HIPOTESIS_LLAVE = Object.freeze({
    vbe: 0.7,
    vceSat: 0.2,
    betaForzada: 10,
  });

  const POTENCIA_CUARTO_W = 0.25;
  const POTENCIA_HOLGURA_W = 0.15;

  const ESCENAS = Object.freeze({
    camino: { v: 9, rLampara: 1000 },
    led: { vs: 9, vf: 2, ifmA: 15 },
    redes: { v: 9, r1: 1000, r2: 1000 },
    rc: { v: 9, r: 2200, cUf: 100, vfLed: 2 },
    llave: { vs: 9, vf: 2, icmA: 15 },
  });

  const NOMBRE_DIGITO = [
    "negro",
    "marron",
    "rojo",
    "naranja",
    "amarillo",
    "verde",
    "azul",
    "violeta",
    "gris",
    "blanco",
  ];

  const NOMBRE_VISIBLE = {
    negro: "negro",
    marron: "marrón",
    rojo: "rojo",
    naranja: "naranja",
    amarillo: "amarillo",
    verde: "verde",
    azul: "azul",
    violeta: "violeta",
    gris: "gris",
    blanco: "blanco",
    oro: "oro",
    plata: "plata",
  };

  const DIGITOS = {
    negro: 0,
    marron: 1,
    rojo: 2,
    naranja: 3,
    amarillo: 4,
    verde: 5,
    azul: 6,
    violeta: 7,
    gris: 8,
    blanco: 9,
  };

  const MULT_EXP = {
    negro: 0,
    marron: 1,
    rojo: 2,
    naranja: 3,
    amarillo: 4,
    verde: 5,
    azul: 6,
    violeta: 7,
    gris: 8,
    blanco: 9,
    oro: -1,
    plata: -2,
  };

  const TOLERANCIA = {
    marron: 0.01,
    rojo: 0.02,
    verde: 0.005,
    azul: 0.0025,
    violeta: 0.001,
    gris: 0.0005,
    oro: 0.05,
    plata: 0.1,
  };

  const CATALOGO_BANDAS = [
    { id: "negro", nombre: "Negro", hex: "#1b1b1b", digito: true, mult: true, tol: false },
    { id: "marron", nombre: "Marrón", hex: "#7a3e22", digito: true, mult: true, tol: true },
    { id: "rojo", nombre: "Rojo", hex: "#d23b2f", digito: true, mult: true, tol: true },
    { id: "naranja", nombre: "Naranja", hex: "#ef7d1a", digito: true, mult: true, tol: false },
    { id: "amarillo", nombre: "Amarillo", hex: "#f2c200", digito: true, mult: true, tol: false },
    { id: "verde", nombre: "Verde", hex: "#3e9d45", digito: true, mult: true, tol: false },
    { id: "azul", nombre: "Azul", hex: "#2f6fdb", digito: true, mult: true, tol: false },
    { id: "violeta", nombre: "Violeta", hex: "#7a45b5", digito: true, mult: true, tol: false },
    { id: "gris", nombre: "Gris", hex: "#9aa0a6", digito: true, mult: true, tol: false },
    { id: "blanco", nombre: "Blanco", hex: "#f4f1ea", digito: true, mult: true, tol: false },
    { id: "oro", nombre: "Oro", hex: "#d4a017", digito: false, mult: true, tol: true },
    { id: "plata", nombre: "Plata", hex: "#c5ccd3", digito: false, mult: true, tol: true },
  ];

  const MANTISAS_E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];

  function finito(n) {
    return typeof n === "number" && Number.isFinite(n);
  }

  function bonito(n) {
    if (!finito(n)) return n;
    const cerca = Math.round(n);
    if (Math.abs(n - cerca) <= 1e-6 * Math.max(1, Math.abs(cerca))) return cerca;
    return n;
  }

  function corriente(tensionV, resistenciaOhm) {
    if (!finito(tensionV) || !finito(resistenciaOhm) || resistenciaOhm === 0) return null;
    return tensionV / resistenciaOhm;
  }

  function tension(corrienteA, resistenciaOhm) {
    if (!finito(corrienteA) || !finito(resistenciaOhm)) return null;
    return corrienteA * resistenciaOhm;
  }

  function resistencia(tensionV, corrienteA) {
    if (!finito(tensionV) || !finito(corrienteA) || corrienteA === 0) return null;
    return tensionV / corrienteA;
  }

  function potencia(tensionV, corrienteA) {
    if (!finito(tensionV) || !finito(corrienteA)) return null;
    return tensionV * corrienteA;
  }

  function serie(resistencias) {
    if (!Array.isArray(resistencias) || resistencias.length === 0) return null;
    if (resistencias.some((r) => !finito(r) || r < 0)) return null;
    return resistencias.reduce((suma, r) => suma + r, 0);
  }

  function paralelo(resistencias) {
    if (!Array.isArray(resistencias) || resistencias.length === 0) return null;
    if (resistencias.some((r) => !finito(r) || r <= 0)) return null;
    const inversas = resistencias.reduce((suma, r) => suma + 1 / r, 0);
    return 1 / inversas;
  }

  function redDos(modo, tensionV, r1, r2) {
    if (!finito(tensionV) || !finito(r1) || !finito(r2) || r1 <= 0 || r2 <= 0) return null;
    if (modo === "serie") {
      const req = r1 + r2;
      const i = tensionV / req;
      return { modo, req, i, i1: i, i2: i, v1: i * r1, v2: i * r2, v: tensionV };
    }
    if (modo === "paralelo") {
      const i1 = tensionV / r1;
      const i2 = tensionV / r2;
      const i = i1 + i2;
      const req = i === 0 ? paralelo([r1, r2]) : tensionV / i;
      return { modo, req, i, i1, i2, v1: tensionV, v2: tensionV, v: tensionV };
    }
    return null;
  }

  function cierraRed(red) {
    if (!red) return false;
    if (red.modo === "serie") return Math.abs(red.v1 + red.v2 - red.v) < 1e-4;
    return Math.abs(red.i1 + red.i2 - red.i) < 1e-6;
  }

  function divisor(vin, fraccion) {
    if (!finito(vin) || !finito(fraccion) || fraccion < 0 || fraccion > 1) return null;
    return vin * fraccion;
  }

  function recorrerE12(visita) {
    for (let exp = -1; exp <= 8; exp += 1) {
      for (const mantisa of MANTISAS_E12) {
        const valor = mantisa * 10 ** (exp - 1);
        const micro = Math.round(valor * 1e6);
        const seguir = visita(micro, micro / 1e6);
        if (seguir === false) return;
      }
    }
  }

  function siguienteE12(ohm) {
    if (!finito(ohm) || ohm <= 0) return null;
    const objetivo = Math.round(ohm * 1e6);
    let elegido = null;
    recorrerE12((micro, valor) => {
      if (micro + 1 >= objetivo) {
        elegido = valor;
        return false;
      }
      return true;
    });
    return elegido;
  }

  function e12NoMayor(ohm) {
    if (!finito(ohm) || ohm <= 0) return null;
    const objetivo = Math.round(ohm * 1e6);
    let mejor = null;
    recorrerE12((micro, valor) => {
      if (micro <= objetivo + 1) {
        mejor = valor;
        return true;
      }
      return false;
    });
    return mejor;
  }

  function valorBandas4(d1, d2, mult, tol) {
    if (!(d1 in DIGITOS) || !(d2 in DIGITOS) || !(mult in MULT_EXP)) return null;
    const base = 10 * DIGITOS[d1] + DIGITOS[d2];
    const exp = MULT_EXP[mult];
    const ohm = exp >= 0 ? base * 10 ** exp : base / 10 ** -exp;
    return {
      ohm,
      tolerancia: tol in TOLERANCIA ? TOLERANCIA[tol] : null,
    };
  }

  function bandasNominal(ohm) {
    if (!finito(ohm) || ohm < 1) return null;
    const limpio = bonito(ohm);
    let exp = Math.floor(Math.log10(limpio)) - 1;
    let base = Math.round(limpio / 10 ** exp);
    if (base >= 100) {
      base = Math.round(base / 10);
      exp += 1;
    }
    if (base < 10 || base > 99 || exp < 0 || exp > 9) return null;
    const d1 = NOMBRE_DIGITO[Math.floor(base / 10)];
    const d2 = NOMBRE_DIGITO[base % 10];
    const mult = NOMBRE_DIGITO[exp];
    const comprobacion = valorBandas4(d1, d2, mult, "oro");
    if (!comprobacion || Math.abs(comprobacion.ohm - limpio) / limpio > 0.02) return null;
    const texto = `${NOMBRE_VISIBLE[d1]}, ${NOMBRE_VISIBLE[d2]}, ${NOMBRE_VISIBLE[mult]}`;
    return { d1, d2, mult, texto, conOro: `${texto} y oro` };
  }

  function resistenciaLed(vs, vf, ifmA) {
    if (!finito(vs) || !finito(vf) || !finito(ifmA) || ifmA <= 0) {
      return { ok: false, motivo: "datos" };
    }
    if (vs <= vf) return { ok: false, motivo: "fuente" };
    const minima = ((vs - vf) * 1000) / ifmA;
    const e12 = siguienteE12(minima);
    if (e12 == null) return { ok: false, motivo: "datos" };
    const corrienteA = (vs - vf) / e12;
    return {
      ok: true,
      minima,
      e12,
      corrienteA,
      potenciaW: corrienteA * corrienteA * e12,
      bandas: bandasNominal(e12),
    };
  }

  function tau(resistenciaOhm, capacidadF) {
    if (!finito(resistenciaOhm) || !finito(capacidadF)) return null;
    if (resistenciaOhm < 0 || capacidadF < 0) return null;
    return resistenciaOhm * capacidadF;
  }

  function tensionCarga(vFuente, tSeg, tauSeg) {
    if (!finito(vFuente) || !finito(tSeg) || !finito(tauSeg)) return null;
    if (tSeg < 0 || tauSeg < 0) return null;
    if (tauSeg === 0) return vFuente;
    return vFuente * (1 - Math.exp(-tSeg / tauSeg));
  }

  function energiaCondensador(capacidadF, tensionV) {
    if (!finito(capacidadF) || !finito(tensionV)) return null;
    return 0.5 * capacidadF * tensionV * tensionV;
  }

  function disenoLlave(vs, vf, icmA) {
    if (!finito(vs) || !finito(vf) || !finito(icmA) || icmA <= 0) {
      return { ok: false, motivo: "datos", hipotesis: HIPOTESIS_LLAVE };
    }
    const { vbe, vceSat, betaForzada } = HIPOTESIS_LLAVE;
    const caida = vs - vf - vceSat;
    if (caida <= 0 || vs <= vbe) {
      return { ok: false, motivo: "fuente", hipotesis: HIPOTESIS_LLAVE };
    }
    const rcMin = (caida * 1000) / icmA;
    const rbMin = ((vs - vbe) * betaForzada * 1000) / icmA;
    const rcE12 = siguienteE12(rcMin);
    const rbE12 = e12NoMayor(rbMin);
    if (rcE12 == null || rbE12 == null) {
      return { ok: false, motivo: "datos", hipotesis: HIPOTESIS_LLAVE };
    }
    return {
      ok: true,
      hipotesis: HIPOTESIS_LLAVE,
      icmA,
      ibmA: icmA / betaForzada,
      rcMin,
      rbMin,
      rcE12,
      rbE12,
      corrienteConE12A: caida / rcE12,
      ibConE12A: (vs - vbe) / rbE12,
      bandasRc: bandasNominal(rcE12),
      bandasRb: bandasNominal(rbE12),
    };
  }

  function coma(n, maxDec) {
    if (!finito(n)) return "—";
    return new Intl.NumberFormat("es-ES", {
      maximumFractionDigits: maxDec ?? 2,
      minimumFractionDigits: 0,
    }).format(bonito(n));
  }

  function formatoOhm(ohm) {
    if (!finito(ohm)) return "—";
    const signo = ohm < 0 ? "−" : "";
    const abs = Math.abs(ohm);
    if (abs >= 1e6) return `${signo}${coma(abs / 1e6)} MΩ`;
    if (abs >= 1000) return `${signo}${coma(abs / 1000)} kΩ`;
    return `${signo}${coma(abs)} Ω`;
  }

  function formatoTension(v) {
    if (!finito(v)) return "—";
    return `${coma(v)} V`;
  }

  function formatoCorriente(a) {
    if (!finito(a)) return "—";
    if (a === 0) return "0 mA";
    const signo = a < 0 ? "−" : "";
    const abs = Math.abs(a);
    if (abs >= 1) return `${signo}${coma(abs)} A`;
    if (abs >= 1e-3) return `${signo}${coma(abs * 1e3)} mA`;
    return `${signo}${coma(abs * 1e6)} µA`;
  }

  function formatoPotencia(w) {
    if (!finito(w)) return "—";
    const abs = Math.abs(w);
    if (abs >= 1) return `${coma(abs)} W`;
    return `${coma(abs * 1000)} mW`;
  }

  function formatoTau(s) {
    if (!finito(s)) return "—";
    if (s >= 1) return `${coma(s)} s`;
    if (s >= 1e-3) return `${coma(s * 1e3)} ms`;
    return `${coma(s * 1e6)} µs`;
  }

  function formatoPorcentaje(fraccion) {
    if (!finito(fraccion)) return "—";
    return `${coma(fraccion * 100, 1)} %`;
  }

  function formatoEnergia(julios) {
    if (!finito(julios)) return "—";
    const abs = Math.abs(julios);
    if (abs >= 1) return `${coma(abs)} J`;
    return `${coma(abs * 1000)} mJ`;
  }

  function zonaPotencia(vatios) {
    if (!finito(vatios) || vatios < 0) return null;
    if (vatios > POTENCIA_CUARTO_W) return "caliente";
    if (vatios >= POTENCIA_HOLGURA_W) return "ambar";
    return "holgada";
  }

  function mismoNumero(a, b) {
    if (!finito(a) || !finito(b)) return false;
    return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
  }

  function preguntasRepaso() {
    const iOhm = corriente(12, 2000);
    const reqSerie = serie([1000, 1000]);
    const reqPar = paralelo([1000, 1000]);
    const bandas = valorBandas4("marron", "negro", "rojo", "oro");
    const fraccionTau = tensionCarga(1, 1, 1);
    const voutMedio = divisor(9, 0.5);

    return [
      {
        id: "abierto",
        estacion: "camino",
        texto: "El interruptor está abierto. La pila sigue bien. ¿Qué corriente circula por la lámpara?",
        opciones: [
          { texto: "Ninguna. El circuito está abierto.", ok: true },
          { texto: "La misma que si estuviera cerrado.", ok: false },
          { texto: "Sube, porque la tensión no tiene dónde caer.", ok: false },
        ],
        porque: "Sin circuito cerrado no hay corriente. La pila puede seguir marcando tensión entre sus bornes.",
      },
      {
        id: "ohm",
        estacion: "ohm",
        texto: "Una pila de 12 V alimenta una resistencia de 2 kΩ. ¿Qué corriente circula?",
        opciones: [
          { texto: formatoCorriente(iOhm), ok: true },
          { texto: formatoCorriente(corriente(12, 500)), ok: false },
          { texto: formatoCorriente(corriente(12, 200)), ok: false },
          { texto: formatoCorriente(corriente(24, 2000)), ok: false },
        ],
        porque: `I = V / R = 12 V / 2 kΩ = ${formatoCorriente(iOhm)}.`,
      },
      {
        id: "serie",
        estacion: "redes",
        texto: "Dos resistencias de 1 kΩ en serie. ¿Cuál es la equivalente?",
        opciones: [
          { texto: formatoOhm(reqSerie), ok: true },
          { texto: formatoOhm(reqPar), ok: false },
          { texto: formatoOhm(1000), ok: false },
        ],
        porque: `En serie se suman: 1 kΩ + 1 kΩ = ${formatoOhm(reqSerie)}.`,
      },
      {
        id: "paralelo",
        estacion: "redes",
        texto: "Dos resistencias de 1 kΩ en paralelo. ¿Cuál es la equivalente?",
        opciones: [
          { texto: formatoOhm(reqPar), ok: true },
          { texto: formatoOhm(reqSerie), ok: false },
          { texto: formatoOhm(250), ok: false },
        ],
        porque: `Dos iguales en paralelo bajan a la mitad: ${formatoOhm(reqPar)}.`,
      },
      {
        id: "color",
        estacion: "colores",
        texto: "Bandas marrón, negro, rojo y oro. ¿Qué resistencia es?",
        opciones: [
          { texto: `${formatoOhm(bandas.ohm)} al ${formatoPorcentaje(bandas.tolerancia)}`, ok: true },
          { texto: "100 Ω al 5 %", ok: false },
          { texto: "10 kΩ al 10 %", ok: false },
        ],
        porque: `Marrón y negro arman el 10. El rojo multiplica por 100. El oro es ±5 %. Da ${formatoOhm(bandas.ohm)}.`,
      },
      {
        id: "led",
        estacion: "led",
        texto: "Vas a conectar un LED rojo a una pila de 9 V. ¿Qué componente debe ir siempre en serie?",
        opciones: [
          { texto: "Una resistencia que limite la corriente.", ok: true },
          { texto: "Nada: el LED ya trae su propio límite.", ok: false },
          { texto: "Solo un condensador grande.", ok: false },
        ],
        porque: "El LED no limita su propia corriente. La resistencia en serie es la que la mantiene en un valor seguro.",
      },
      {
        id: "metro",
        estacion: "medir",
        texto: "Quieres la tensión en una resistencia que está encendida. ¿Dónde van las puntas?",
        opciones: [
          { texto: "En paralelo con ella, sin abrir el circuito.", ok: true },
          { texto: "En serie, abriendo el circuito, como el amperímetro.", ok: false },
          { texto: "En ohmios, con la pila conectada.", ok: false },
        ],
        porque: "El voltímetro va en paralelo. El amperímetro va en serie. Los ohmios, con el circuito sin alimentación.",
      },
      {
        id: "rc",
        estacion: "condensador",
        texto: "Un condensador se carga a través de una resistencia. Cuando ha pasado un tiempo τ = R·C, ¿qué fracción de la tensión de la fuente lleva ya?",
        opciones: [
          { texto: `Cerca de ${formatoPorcentaje(fraccionTau)}`, ok: true },
          { texto: "El 100 %", ok: false },
          { texto: "El 10 %", ok: false },
        ],
        porque: `A t = τ la carga vale 1 − e⁻¹, cerca de ${formatoPorcentaje(fraccionTau)}. Todavía no está lleno.`,
      },
      {
        id: "divisor",
        estacion: "divisor",
        texto: "Divisor ideal, sin carga: 9 V de entrada y el cursor a la mitad. ¿Qué tensión hay en la salida?",
        opciones: [
          { texto: formatoTension(voutMedio), ok: true },
          { texto: formatoTension(9), ok: false },
          { texto: formatoTension(divisor(9, 0.25)), ok: false },
          { texto: formatoTension(0), ok: false },
        ],
        porque: `Vout = Vin × fracción = 9 V × 0,5 = ${formatoTension(voutMedio)}. Si cuelgas una carga, esa cuenta deja de valer.`,
      },
      {
        id: "llave",
        estacion: "llave",
        texto: "Para usar el transistor como interruptor del LED, ¿cómo se elige la corriente de base en este curso?",
        opciones: [
          { texto: `Por encima de la mínima de catálogo: beta forzada de ${HIPOTESIS_LLAVE.betaForzada}, para saturarlo.`, ok: true },
          { texto: "Con la beta del datasheet, sin margen.", ok: false },
          { texto: "No hace falta corriente de base.", ok: false },
        ],
        porque: `La beta forzada de ${HIPOTESIS_LLAVE.betaForzada} pide más corriente de base que la mínima de catálogo. Vbe ${coma(HIPOTESIS_LLAVE.vbe)} V y Vce ${coma(HIPOTESIS_LLAVE.vceSat)} V siguen siendo hipótesis de diseño, no una medida de tu pieza.`,
      },
    ];
  }

  return {
    HIPOTESIS_LLAVE,
    POTENCIA_CUARTO_W,
    POTENCIA_HOLGURA_W,
    zonaPotencia,
    ESCENAS,
    CATALOGO_BANDAS,
    NOMBRE_VISIBLE,
    corriente,
    tension,
    resistencia,
    potencia,
    serie,
    paralelo,
    redDos,
    cierraRed,
    divisor,
    siguienteE12,
    e12NoMayor,
    valorBandas4,
    bandasNominal,
    resistenciaLed,
    tau,
    tensionCarga,
    energiaCondensador,
    disenoLlave,
    coma,
    formatoOhm,
    formatoTension,
    formatoCorriente,
    formatoPotencia,
    formatoTau,
    formatoPorcentaje,
    formatoEnergia,
    mismoNumero,
    preguntasRepaso,
  };
})();
