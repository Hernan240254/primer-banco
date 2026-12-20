(function () {
  "use strict";

  globalThis.ConfigPublico = {
    fase: "prueba-exploratoria",
    urlPublica: "https://hernan240254.github.io/primer-banco/",
    campana: "prueba-taller9v-dec2026",
    formularioOpinion:
      "https://docs.google.com/forms/d/1E_EYdhIjm_KPtvqEeF8Lqvx90i9zbFyKYDExUIorpX8/viewform",
    goatCounter: "",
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