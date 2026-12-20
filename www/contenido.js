/**
 * Textos del curso. Los números de las prácticas no viven aquí:
 * los pinta la pantalla con el motor, a partir de MotorBanco.ESCENAS.
 */
globalThis.ContenidoBanco = {
  estaciones: [
    {
      id: "camino",
      titulo: "Circuito abierto y cerrado",
      linea: "Sin circuito cerrado no hay corriente.",
      cita: "Una pila cargada no basta: la lámpara solo enciende si el circuito está cerrado.",
      llevatelo:
        "Con el interruptor abierto, la pila mantiene su tensión, pero no circula corriente. Al cerrarlo, la corriente recorre todo el circuito y la tensión cae en la lámpara.",
      practica: "proto",
    },
    {
      id: "ohm",
      titulo: "Ley de Ohm",
      linea: "La relación entre tensión, corriente y resistencia.",
      cita: "Con la misma resistencia, más tensión significa más corriente.",
      llevatelo:
        "En la Ley de Ohm (I = V / R), si fijas dos variables, la tercera queda determinada. La analogía del agua ayuda a intuirlo, pero en el laboratorio siempre mandan las fórmulas.",
      practica: "serie",
    },
    {
      id: "colores",
      titulo: "Código de colores",
      linea: "Cómo leer el valor de una resistencia.",
      cita: "Empieza por la banda más cercana a un extremo. La de tolerancia, casi siempre oro o plata, está más separada.",
      llevatelo:
        "Las dos primeras bandas son cifras, la tercera es el multiplicador y la cuarta, la tolerancia. Oro significa ±5 %. Para confirmar el valor, mide con el óhmetro y la resistencia fuera del circuito.",
      practica: "colores",
    },
    {
      id: "redes",
      titulo: "Serie y paralelo",
      linea: "Cómo se reparten tensión y corriente.",
      cita: "En serie, la corriente es la misma en todo el circuito. En paralelo, todas las ramas tienen la misma tensión.",
      llevatelo:
        "En serie, las resistencias se suman y la tensión de la pila se reparte entre ellas. En paralelo, las corrientes de las ramas se suman y la resistencia equivalente baja. Las caídas siempre deben sumar la tensión de la pila.",
      practica: "serie",
    },
    {
      id: "led",
      titulo: "El LED y su resistencia",
      linea: "Conduce en un solo sentido y necesita limitar su corriente.",
      cita: "Sin resistencia, la pila entrega más corriente de la que el LED puede soportar.",
      llevatelo:
        "Calcula R = (Vfuente − Vled) / I y elige el valor comercial E12 inmediatamente superior. La pata larga del LED es el ánodo y va hacia el positivo.",
      practica: "luz",
    },
    {
      id: "divisor",
      titulo: "El potenciómetro",
      linea: "Divisor de tensión.",
      cita: "Al mover el cursor eliges qué fracción de la tensión de entrada sale por el terminal central.",
      llevatelo:
        "En un divisor ideal, sin carga en la salida, Vout = Vin × fracción del cursor. Si conectas algo que consuma corriente, la tensión de salida baja.",
      practica: null,
    },
    {
      id: "condensador",
      titulo: "El condensador (Circuito RC)",
      linea: "Carga y descarga.",
      cita: "τ = R · C es la constante de tiempo, no el final de la carga.",
      llevatelo:
        "Pasado un τ, el condensador alcanza cerca del 63 % de la tensión de la fuente; en unos 5τ se considera cargado. El electrolítico tiene polaridad: la raya marca el negativo.",
      practica: "rc",
    },
    {
      id: "llave",
      titulo: "El transistor como interruptor",
      linea: "Corte y saturación.",
      cita: "Aquí el transistor no amplifica: solo enciende y apaga el LED.",
      llevatelo:
        "Para asegurar la saturación se da más corriente de base de la mínima; este curso usa una beta forzada de 10. Vbe y Vce son valores supuestos de diseño. El pinout, siempre del datasheet.",
      practica: "llave",
    },
    {
      id: "medir",
      titulo: "Medir sin dañar el multímetro",
      linea: "Dónde va cada instrumento.",
      cita: "El voltímetro va en paralelo, el amperímetro en serie y el óhmetro, con el circuito sin alimentación.",
      llevatelo:
        "Por dentro, el amperímetro tiene muy poca resistencia. Conectado en paralelo es casi un cortocircuito y funde su fusible. Es el error más común en el laboratorio.",
      practica: "colores",
    },
  ],
  proto: {
    id: "proto",
    titulo: "Mapa del protoboard",
    linea: "Qué agujeros están conectados por dentro.",
    cita: "La canaleta central divide cada fila en dos. Los rieles de los bordes recorren todo el tablero.",
    llevatelo:
      "Antes de culpar al LED, revisa las filas. Dos patas en la misma fila y la misma mitad quedan en cortocircuito. A cada lado de la canaleta, no están conectadas.",
    practica: "proto",
  },
  retosColor: [
    ["marron", "negro", "rojo", "oro"],
    ["amarillo", "violeta", "marron", "oro"],
    ["rojo", "rojo", "marron", "oro"],
    ["marron", "negro", "naranja", "oro"],
    ["rojo", "rojo", "rojo", "oro"],
    ["marron", "negro", "marron", "oro"],
  ],
  practicas: [
    {
      id: "proto",
      titulo: "Continuidad en el protoboard",
      estacion: "proto",
      ver: "El multímetro pita dentro de una misma fila y a lo largo de cada riel. No pita al cruzar la canaleta ni entre el riel rojo y el azul.",
      sino: [
        "Si nunca pita, revisa que el multímetro esté en continuidad y que las puntas hagan buen contacto.",
        "Si pita siempre, probablemente estás midiendo dentro del mismo riel.",
      ],
      pasos: [
        "No conectes la pila. Pon el multímetro en continuidad (el símbolo del diodo o del pitido).",
        "Abre el mapa del protoboard y toca agujeros: se iluminan los que están conectados por dentro.",
        "En el tablero real, prueba dos agujeros de la misma fila y del mismo lado de la canaleta. Debe pitar.",
        "Prueba un agujero a cada lado de la canaleta. No debe pitar.",
        "Prueba dos puntos alejados del riel rojo: debe pitar. Igual con el azul. Entre rojo y azul, no.",
      ],
    },
    {
      id: "luz",
      titulo: "LED con resistencia limitadora",
      estacion: "led",
      ver: "El LED enciende con luz roja estable y la resistencia se mantiene fría o apenas tibia.",
      sino: [
        "Si no enciende, gira el LED: la pata larga va hacia el positivo.",
        "Si la resistencia se calienta mucho, quita la pila. Puede ser otro valor o haber un cortocircuito entre filas.",
        "Si las dos patas del LED están en la misma fila, quedan unidas y el circuito no funciona.",
      ],
      pasos: [
        "Usa la resistencia indicada arriba, la pila de 9 V y un LED rojo de 5 mm.",
        "La pata larga del LED es el ánodo y va del lado del positivo.",
        "Arma el circuito en serie: positivo, resistencia, ánodo, cátodo y negativo. La resistencia puede ir antes o después del LED, pero nunca puede faltar.",
        "Conecta la pila al final.",
        "Revisa que cada pata quede en una fila distinta y que cada cable llegue a la fila correcta.",
      ],
    },
    {
      id: "colores",
      titulo: "Código de colores frente al óhmetro",
      estacion: "colores",
      ver: "La medida cae dentro del rango de tolerancia indicado arriba. No tiene que coincidir exactamente con el valor de las bandas.",
      sino: [
        "Si la lectura es infinita o inestable, las puntas no están bien apoyadas.",
        "Si el valor es mucho menor, estás midiendo algo más en paralelo o la resistencia sigue en el circuito.",
        "Con la pila conectada, la medida en ohmios no es válida.",
      ],
      pasos: [
        "Desconecta la pila y mide la resistencia sola, fuera del circuito.",
        "Lee las bandas en la estación y anota el valor y la tolerancia.",
        "Pon el multímetro en ohmios, en una escala que cubra ese valor.",
        "Compara. Con banda oro, la medida puede variar un 5 % hacia arriba o hacia abajo.",
      ],
    },
    {
      id: "serie",
      titulo: "Resistencias en serie",
      estacion: "redes",
      ver: "Cada resistencia marca una tensión parecida a la indicada arriba, y entre las dos suman casi la tensión de la pila.",
      sino: [
        "Si una marca casi toda la tensión y la otra cero, la segunda está en cortocircuito o fuera del circuito.",
        "Si las dos marcan cero, la pila no llega o el circuito está abierto.",
      ],
      pasos: [
        "Toma dos resistencias de 1 kΩ (marrón, negro, rojo y oro).",
        "Conéctalas en serie entre el positivo y el negativo de la pila de 9 V.",
        "Mide la tensión de la pila con las puntas en paralelo con el conector.",
        "Mide en paralelo con cada resistencia, sin desarmar nada: el voltímetro no abre el circuito.",
        "Suma las dos lecturas: deben dar casi la tensión de la pila. La tolerancia y la pila real causan pequeñas diferencias.",
      ],
    },
    {
      id: "paralelo",
      titulo: "Resistencias en paralelo",
      estacion: "redes",
      ver: "Sin pila, el óhmetro marca un valor cercano a la resistencia equivalente indicada arriba. No será exacto, porque cada resistencia tiene un 5 % de tolerancia.",
      sino: [
        "Si lees cerca de 1 kΩ, las resistencias no están en paralelo: falta un puente o la canaleta las separa.",
        "Si lees casi cero, hay un cortocircuito entre los dos nodos.",
      ],
      pasos: [
        "Quita la pila antes de medir resistencia.",
        "Une las dos resistencias de 1 kΩ por ambos extremos: eso es un paralelo.",
        "Mide entre los dos nodos y compara con el valor indicado arriba.",
        "Si después alimentas el circuito, las dos ramas tendrán la tensión de la pila.",
        "Para medir la corriente de una rama hay que abrirla y poner el amperímetro en serie. Lo verás en la estación de medición.",
      ],
    },
    {
      id: "rc",
      titulo: "Descarga de un condensador (RC)",
      estacion: "condensador",
      ver: "Con el pulsador apretado, el LED enciende. Al soltarlo, se apaga de forma gradual en una fracción de segundo.",
      sino: [
        "Si el LED no enciende ni con el pulsador apretado, está al revés o una fila no hace contacto.",
        "Si el condensador se calienta, quita la pila: la raya no va al negativo o su tensión nominal es menor que la de la pila.",
        "Si no notas el apagado gradual, observa con atención al soltar: dura muy poco.",
      ],
      pasos: [
        "Usa un electrolítico de 100 µF y 16 V o más. La raya es el negativo y va al negativo de la pila.",
        "Conecta el positivo de la pila al pulsador. El otro terminal del pulsador forma un nodo.",
        "Entre ese nodo y el negativo va el condensador, con la pata positiva en el nodo.",
        "Entre el mismo nodo y el negativo va la resistencia indicada arriba en serie con el LED. La pata larga del LED va hacia el nodo.",
        "Aprieta el pulsador: el LED enciende y el condensador se carga.",
        "Suelta y observa el LED: el apagado gradual es la descarga. El τ indicado arriba es la constante de tiempo de esa curva.",
      ],
    },
    {
      id: "llave",
      titulo: "Transistor como interruptor",
      estacion: "llave",
      ver: "El LED enciende solo mientras mantienes apretado el pulsador.",
      sino: [
        "Si enciende siempre, la base recibe corriente sin pasar por el pulsador, o colector y emisor están invertidos.",
        "Si no enciende, revisa el orden de las patas. Esta guía corresponde a un BC547 con la cara plana hacia ti.",
        "Si algo se calienta, desconecta la pila. La base nunca va directa al positivo: siempre lleva su resistencia.",
      ],
      pasos: [
        "Transistor BC547 con la cara plana hacia ti y las patas hacia abajo: colector, base y emisor, de izquierda a derecha. Si tienes un 2N2222 o PN2222, detente: el orden cambia, así que verifica su datasheet (pinout).",
        "Conecta el emisor al negativo de la pila.",
        "Del positivo de la pila: resistencia de colector, pata larga del LED, pata corta y colector.",
        "Del positivo de la pila: pulsador, resistencia de base y base.",
        "Aprieta y suelta el pulsador: el LED debe seguirlo.",
      ],
    },
  ],
};
