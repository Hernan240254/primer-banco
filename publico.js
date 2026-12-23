(function () {
  "use strict";

  /** Configuración pública: enlace canónico, formulario de utilidad y visitas agregadas (opcional). */
  globalThis.ConfigPublico = {
    urlPublica: "https://hernan240254.github.io/primer-banco/",
    /** Mostrar aviso en inicio y sección de opinión en Uso. */
    escuchaActiva: true,
    campana: "prueba-taller9v-dec2026",
    /** Google Forms: «cualquier persona con el vínculo». */
    formularioOpinion:
      "https://docs.google.com/forms/d/1E_EYdhIjm_KPtvqEeF8Lqvx90i9zbFyKYDExUIorpX8/viewform",
    /** GoatCounter: código de sitio (vacío = no se envían visitas a terceros). */
    goatCounter: "",
    cuentasPublicas: false,
  };

  globalThis.ConfigPublico.enlaceConUtm = function (medium) {
    const base = globalThis.ConfigPublico.urlPublica.replace(/\/?$/, "/");
    const q = new URLSearchParams({
      utm_source: "hernan",
      utm_medium: medium,
      utm_campaign: globalThis.ConfigPublico.campana,
    });
    return `${base}?${q.toString()}`;
  };
})();