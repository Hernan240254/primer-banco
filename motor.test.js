import test from "node:test";
import assert from "node:assert/strict";

await import("./motor.js");
const M = globalThis.MotorBanco;

test("ley de Ohm", () => {
  assert.equal(M.corriente(12, 2000), 0.006);
  assert.equal(M.tension(0.006, 2000), 12);
  assert.equal(M.resistencia(12, 0.006), 2000);
  assert.equal(M.corriente(9, 0), null);
  assert.equal(M.resistencia(9, 0), null);
  assert.equal(M.formatoCorriente(0.006), "6 mA");
  assert.equal(M.formatoCorriente(0), "0 mA");
  assert.equal(M.formatoOhm(1000), "1 kΩ");
  assert.equal(M.formatoOhm(5600), "5,6 kΩ");
  assert.equal(M.formatoTension(4.5), "4,5 V");
});

test("serie, paralelo y divisor", () => {
  assert.equal(M.serie([1000, 1000]), 2000);
  assert.ok(Math.abs(M.paralelo([1000, 1000]) - 500) < 1e-6);
  assert.equal(M.formatoOhm(M.paralelo([1000, 1000])), "500 Ω");
  const serie = M.redDos("serie", 9, 1000, 1000);
  assert.ok(M.cierraRed(serie));
  assert.ok(Math.abs(serie.v1 - 4.5) < 1e-9);
  assert.equal(serie.i1, serie.i2);
  const paralelo = M.redDos("paralelo", 9, 1000, 2200);
  assert.ok(M.cierraRed(paralelo));
  assert.equal(paralelo.v1, 9);
  assert.ok(Math.abs(paralelo.i - (paralelo.i1 + paralelo.i2)) < 1e-9);
  assert.equal(M.divisor(9, 0.5), 4.5);
  assert.equal(M.divisor(9, 0), 0);
  assert.equal(M.divisor(9, 1), 9);
  assert.equal(M.divisor(9, 1.2), null);
});

test("serie E12", () => {
  assert.equal(M.siguienteE12(100), 100);
  assert.equal(M.siguienteE12(200), 220);
  assert.equal(M.siguienteE12(220), 220);
  assert.equal(M.siguienteE12(453.333333), 470);
  assert.equal(M.siguienteE12(999), 1000);
  assert.equal(M.siguienteE12(0.9), 1);
  assert.equal(M.e12NoMayor(5533.333333), 4700);
  assert.equal(M.e12NoMayor(470), 470);
  assert.equal(M.e12NoMayor(1000), 1000);
});

test("código de colores", () => {
  const mil = M.valorBandas4("marron", "negro", "rojo", "oro");
  assert.equal(mil.ohm, 1000);
  assert.equal(mil.tolerancia, 0.05);
  assert.equal(M.formatoOhm(mil.ohm), "1 kΩ");
  assert.equal(M.bandasNominal(470).conOro, "amarillo, violeta, marrón y oro");
  assert.equal(M.bandasNominal(1000).texto, "marrón, negro, rojo");
  assert.equal(M.bandasNominal(2200).texto, "rojo, rojo, rojo");
  assert.equal(M.bandasNominal(5600).texto, "verde, azul, rojo");
  assert.equal(M.bandasNominal(220).conOro, "rojo, rojo, marrón y oro");
});

test("LED, condensador y llave usan las escenas del curso", () => {
  const led = M.resistenciaLed(M.ESCENAS.led.vs, M.ESCENAS.led.vf, M.ESCENAS.led.ifmA);
  assert.equal(led.ok, true);
  assert.ok(Math.abs(led.minima - 7000 / 15) < 1e-9);
  assert.equal(led.e12, 470);
  assert.ok(led.e12 >= led.minima);
  assert.ok(led.corrienteA < M.ESCENAS.led.ifmA / 1000);
  assert.equal(M.resistenciaLed(3, 3.2, 15).motivo, "fuente");

  const tau = M.tau(M.ESCENAS.rc.r, M.ESCENAS.rc.cUf * 1e-6);
  assert.ok(Math.abs(tau - 0.22) < 1e-12);
  const aTau = M.tensionCarga(M.ESCENAS.rc.v, tau, tau);
  assert.ok(Math.abs(aTau / M.ESCENAS.rc.v - (1 - Math.exp(-1))) < 1e-12);
  const energia = M.energiaCondensador(100e-6, 9);
  assert.ok(Math.abs(energia - 0.00405) < 1e-12);
  assert.equal(M.formatoEnergia(energia), "4,05 mJ");

  const llave = M.disenoLlave(M.ESCENAS.llave.vs, M.ESCENAS.llave.vf, M.ESCENAS.llave.icmA);
  assert.equal(llave.ok, true);
  assert.equal(llave.rcE12, M.siguienteE12(llave.rcMin));
  assert.equal(llave.rbE12, M.e12NoMayor(llave.rbMin));
  assert.equal(llave.rcE12, 470);
  assert.equal(llave.rbE12, 4700);
  assert.ok(llave.rcE12 >= llave.rcMin);
  assert.ok(llave.rbE12 <= llave.rbMin);
  assert.equal(M.disenoLlave(3, 3.2, 15).motivo, "fuente");
  assert.equal(llave.hipotesis.betaForzada, 10);
  assert.equal(llave.hipotesis.vbe, 0.7);
});

test("zona térmica frente a 1/4 W", () => {
  assert.equal(M.POTENCIA_CUARTO_W, 0.25);
  assert.equal(M.POTENCIA_HOLGURA_W, 0.15);
  const p220 = M.potencia(9, M.corriente(9, 220));
  assert.ok(Math.abs(p220 - 81 / 220) < 1e-12);
  assert.equal(M.zonaPotencia(p220), "caliente");
  assert.equal(M.zonaPotencia(M.potencia(9, M.corriente(9, 1000))), "holgada");
  assert.equal(M.zonaPotencia(0.15), "ambar");
  assert.equal(M.zonaPotencia(0.25), "ambar");
  assert.equal(M.zonaPotencia(0.2500001), "caliente");
});

test("el repaso tiene una sola respuesta y los números salen del motor", () => {
  const preguntas = M.preguntasRepaso();
  assert.equal(preguntas.length, 10);
  const cubiertas = new Set(preguntas.map((p) => p.estacion));
  for (const id of ["camino", "ohm", "colores", "redes", "led", "divisor", "condensador", "llave", "medir"]) {
    assert.ok(cubiertas.has(id), id);
  }
  const divisor = preguntas.find((p) => p.id === "divisor");
  assert.equal(divisor.opciones.find((op) => op.ok).texto, "4,5 V");
  for (const pregunta of preguntas) {
    const buenas = pregunta.opciones.filter((op) => op.ok);
    assert.equal(buenas.length, 1, pregunta.id);
    assert.equal(new Set(pregunta.opciones.map((op) => op.texto)).size, pregunta.opciones.length);
  }
  const ohm = preguntas.find((p) => p.id === "ohm");
  assert.equal(ohm.opciones.find((op) => op.ok).texto, "6 mA");
  const color = preguntas.find((p) => p.id === "color");
  assert.match(color.opciones.find((op) => op.ok).texto, /^1 kΩ/);
  const rc = preguntas.find((p) => p.id === "rc");
  assert.match(rc.opciones.find((op) => op.ok).texto, /63,2 %/);
});
