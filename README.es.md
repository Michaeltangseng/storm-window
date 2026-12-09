[简体中文](README.zh-Hans.md) · [繁體中文](README.zh-Hant.md) · [English](README.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · Español · [Français](README.fr.md)

# Storm Window · Luces tras el apagón

Dentro de una ventana hay una ciudad en miniatura. Empuja la nube de tormenta y alumbra el camino del último tranvía. Cuando la nube pasa, cada casa deja las luces encendidas un rato y luego se duerme, ventana a ventana. Abajo a la derecha está el muelle pesquero: una barca entra en su amarre y la baliza recorre despacio el agua.

[![Storm Window: el último tranvía ya está en casa y el muelle pesquero sigue iluminado. La interfaz está en inglés](aasets/storm-en.png)](aasets/storm-en.mp4)

Pulsa la imagen para ver la demo, unos 37 segundos. La captura está en inglés; el idioma se cambia en la barra de título.

## En local

Hace falta Node.js 20.19 o superior, o 22.12 o superior.

```sh
npm ci
npm run dev
```

Abre [http://127.0.0.1:4362/](http://127.0.0.1:4362/).

- **La nube:** Arrástrala en horizontal. Cuando se detenga, sigue pulsando. La nube se hincha y el brillo de su base crece. Suelta para lanzar el rayo. Unos tres segundos bastan para una carga completa; un toque breve deja caer un rayo pequeño. Los tejados que brillan en azul indican dónde puede caer. Arrastrar la barra de título también mueve la nube dentro de la ventana.
- **Llevar el último tranvía a casa:** Enciende la estación vieja para que salga, y después el mercado y el puente. Si el tramo de delante sigue a oscuras, el tranvía espera. Las luces de un tramo ya recorrido pueden apagarse poco a poco.
- **El puerto:** Puedes pasar de llovizna a tormenta o a niebla marina. La lluvia, el agua y el haz de la baliza cambian con el tiempo. Espera un momento: llega un pesquero y alguien cruza el muelle con una caja de pescado.
- **Idioma:** El predeterminado es el inglés. El menú del globo, arriba a la derecha de la barra de título, cambia entre 简体中文, 繁體中文, English, 日本語, 한국어, Español y Français. La elección se recuerda en este navegador.
- **Teclado:** Con el visor enfocado, las flechas izquierda y derecha mueven la nube. Mantén Mayús para un paso mayor. Mantén la barra espaciadora para cargar y suéltala para lanzar el rayo. Con «Reducir movimiento» activado no hay relámpagos al azar, y los destellos y el movimiento del entorno se atenúan.

Al abrir la página, las ventanas están apagadas y unas pocas farolas siguen encendidas. Si no sujetas la nube, el cielo aún relampaguea de vez en cuando. Esos rayos se quedan en las nubes y no encienden las casas. «Ver demo» reproduce la misma demostración de unos 37 segundos.

La escena 3D usa Three.js y WebGL. Los edificios, el tranvía, el puente de hierro y el puerto pesquero son geometría procedural. GLSL dibuja las nubes volumétricas y la cortina de lluvia. Un plano de render refleja el agua en tiempo real, y un lienzo Canvas 2D añade las gotas sobre el cristal. Cada luz de ventana se controla por separado mediante un atributo de instancia. El ritmo de las luces está en [src/power.js](src/power.js). La carga y las reglas del tranvía están en [src/play.js](src/play.js). Los textos de la interfaz están en [src/i18n.js](src/i18n.js).

```sh
npm test
npm run build
```

`dist/` se puede publicar como sitio estático. La tipografía es Instrument Serif.
