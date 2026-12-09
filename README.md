[简体中文](README.zh-Hans.md) · [繁體中文](README.zh-Hant.md) · English · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md)

# Storm Window · Lights After the Blackout

A miniature city sits inside a window. Push the thundercloud along and light the way for the last tram. After the cloud passes, each household leaves its lights on for a while, then goes to sleep one window at a time. Homecoming Pier is at the lower right: a boat turns into its berth, and the beacon sweeps slowly across the water.

[![Storm Window: the last tram is home, and Homecoming Pier is still lit](aasets/storm-en.png)](aasets/storm-en.mp4)

Select the picture to play the demo, about 37 seconds.

## Run locally

Node.js 20.19+ or 22.12+ is required.

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:4362/](http://127.0.0.1:4362/).

- **The cloud:** Drag it sideways. Once it is steady, keep holding. The cloud swells, and its underside grows brighter. Release to strike. A hold of about three seconds reaches a full charge; a short tap drops a small bolt. Roofs glowing blue are the places a strike can land. Dragging the title bar shakes the cloud inside the window.
- **Bring the last tram home:** Light Old Station to send the tram off, then light the Market and the Bridge. The tram waits wherever the next stretch is still dark. Lights along a stretch it has already passed can fade.
- **The harbor:** Switch among Drizzle, Thunderstorm, and Sea mist. Rain, the water, and the beacon change with the weather. Wait a moment and a fishing boat comes in. Someone walks the pier with a crate of fish.
- **Language:** English is the default. The globe menu at the top right of the title bar switches among 简体中文, 繁體中文, English, 日本語, 한국어, Español, and Français. The choice is remembered in this browser.
- **Keyboard:** Focus the city view, then use the left and right arrow keys to move the cloud. Hold Shift for a larger step. Hold Space to charge and release to strike. With Reduce motion turned on, random lightning stays off, and flashes and ambient motion are quieter.

When the page opens, the windows are dark and a few streetlights stay on. If you are not holding the cloud, the sky still flashes now and then. Those bolts stay in the clouds and do not light the houses. Play demo runs the same demonstration of about 37 seconds.

The 3D scene uses Three.js and WebGL. Buildings, the tram, the iron bridge, and the fishing harbor are procedural geometry. GLSL draws the volumetric clouds and the rain curtain. A rendered plane reflects the water live, and a Canvas 2D layer adds raindrops on the glass. Each window light is controlled on its own through an instance attribute. The lighting rhythm is in [src/power.js](src/power.js). Charging and the tram’s rules are in [src/play.js](src/play.js). Interface copy is in [src/i18n.js](src/i18n.js).

```sh
npm test
npm run build
```

`dist/` can be deployed as a static site. The typeface is Instrument Serif.
