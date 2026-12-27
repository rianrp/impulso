<div align="center">

[Português](README.md) · English

# IMPULSO

**Fly over real cities in a cape, from the Eiffel Tower to the streets of São Paulo.**

<a href="https://rianrp.github.io/impulso/"><strong>▶ Play in your browser</strong></a> &nbsp; · &nbsp; <a href="https://youtube.com/shorts/9u5qns5fVMQ">Watch the Short</a> &nbsp; · &nbsp; <a href="#start">Run locally</a> &nbsp; · &nbsp; <a href="GUIA.md">Flight guide (PT)</a> &nbsp; · &nbsp; <a href="LICENSE">MIT</a>

<a href="https://rianrp.github.io/impulso/?voo=copacabana"><img src="media/copacabana.jpg" width="100%" alt="Sunset flight over Copacabana Beach"></a>

**Three.js** &nbsp; / &nbsp; **WebGL 2** &nbsp; / &nbsp; **OpenStreetMap** &nbsp; / &nbsp; **v9.0**

</div>

Impulso is a free, open-source 3D flight game. Find your hometown, weave between buildings and record your flight. The browser builds the scenery as you fly using public geographic data. You need an internet connection and WebGL 2. A keyboard and mouse give you full control.

## Your first flight

For a local copy, [download the ZIP](https://github.com/rianrp/impulso/raw/refs/heads/main/download/Impulso.zip), unzip it and open `Impulso.html` in Chrome. The online demo is in English and the downloadable game is in Portuguese.

Click the city name to change destinations. Try these three flights.

- **[Copacabana](https://rianrp.github.io/impulso/?voo=copacabana)** — Follow the coast and press **T** for sunset.
- **[Travessia · SP](https://rianrp.github.io/impulso/?voo=travessia)** — Hover over Paulista Avenue and watch pedestrians cross when traffic stops.
- **[Paris](https://rianrp.github.io/impulso/?voo=paris)** — Circle the tower, change cameras with **C** and record with **G**.

| W / S | A / D | ↑ / ↓ | Shift | B | G |
| --- | --- | --- | --- | --- | --- |
| Speed / brake | Turn | Climb / dive | Boost | Hover | Record / save |

<p align="center"><img src="media/paris.jpg" width="49%" alt="Paris"> <img src="media/sao-paulo.jpg" width="49%" alt="São Paulo"></p>

<a id="start"></a>

## Run locally

Node.js 22.12+ · npm

```sh
git clone https://github.com/rianrp/impulso.git
cd impulso
npm ci
npm run dev
```

Open the address printed by Vite. Run `npm test` for checks. Run `npm run build` to generate a static site in `dist/` and a portable `dist/Impulso.html`. Map data still requires internet access. Run `npm run pages` to rebuild the English demo in `docs/index.html`.

## How it works

A Web Worker processes terrain and building footprints. At street level, the game adds storefronts, traffic lights and up to 88 GPU-animated pedestrians. Traffic and façades are simulated. Coverage varies and public map servers may rate-limit requests.

[Technical guide and credits (PT)](GUIA.md) · [Contributing (PT)](CONTRIBUTING.md) · [Report an issue](https://github.com/rianrp/impulso/issues/new/choose)

## Share your flight

What did you recognize from above? Press **G** to record a clip and share it with the city name. If you enjoyed flying, give the project a ⭐ on GitHub.

Original code is [MIT licensed](LICENSE). Maps, imagery, fonts and libraries retain their [own credits and licenses](GUIA.md#dados-e-créditos).
