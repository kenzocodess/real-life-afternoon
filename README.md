# Real Life

[Open the live experience](https://real-life-afternoon.vercel.app/)

A first-person summer afternoon built with Three.js 0.188.0, Sculta 0.5.1 and Vite 8.4.6. The camera starts in a fabric armchair, follows a continuous 60-second route through the garden and returns through the same doorway. Both modes use the same live scene.

## How it was built

The scene uses Three.js 0.188 (WebGPU, TSL and WebGL 2 fallback), Sculta 0.5.1 for the 38-part parametric house kit, Vite 8.4.6, glTF Transform 4.5.1 with Meshopt and KTX2/Basis textures, Poly Haven CC0 models and materials, Node.js and headless Chrome for automated visual and performance checks.

[Open the local development server](http://127.0.0.1:5173/) · [Screenshot gallery](tests/screenshots/index.html) · [Reference notes](REFERENCE_ANALYSIS.md) · [Asset manifest](ASSET_MANIFEST.md) · [Performance](PERFORMANCE_REPORT.md)

## Run locally

Tested with Node 20.19.6 and npm 10.8.2 on Windows. For a new checkout use a Vite-compatible Node release such as Node 22.12 or later on the 22.x line. Run in this directory.

```sh
npm ci
npm run dev
```

The local URL is printed by Vite. Open it in a hardware-accelerated desktop browser. Use localhost or HTTPS for WebGPU. The first load fetches the models, scanned surfaces, sky and ambient recordings from the same server and warms the scene shaders. Settings shows the active renderer and GPU timing if the device supports it. The loading bar counts completed asset tasks with separate steps for scene setup and shader preparation.

| Command | Purpose |
| --- | --- |
| `npm run assets` | Regenerate the 38-part Meshopt GLB from `models/home.sculta`, build the skinned arm GLB, parse the models with GLTFLoader and write bounds and counts |
| `npm run model` | Reproduce the independent 58-mesh camera verification in `tests/forma.glb` |
| `npm run dev` | Generate assets and serve a local development build |
| `npm run build` | Generate assets and compile the production directory `dist/` |
| `npm run preview` | Serve the most recent build on the loopback interface |
| `npm test` | Sample the cinematic route against saved collision volumes and check the door |
| `npm run test:closeups` | Check seated and standing hands, the latch, the kitchen, upholstery and exterior details in 12 views |
| `npm run test:gallery` | Refresh the 17 in-engine views and collision snapshot from the latest production build |
| `npm run test:browser` | Run the GPU and interaction suite on the production build |
| `npm run test:playback` | Play a complete 60-second run in a 1920 × 1080 viewport at 125%, save hardware, pacing and render counters and check replay |
| `npm run test:fallback` | Exercise WebGL 2 by withholding the WebGPU API in a separate test browser |

Captured images and machine-specific benchmark data stay local. Run `npm run test:gallery` to populate the gallery. Run browser suites one at a time after building. They start a temporary Vite preview, launch local headless Chrome with its own profile under `.local/`, and close both afterward. Set `CHROME_PATH` for a different Chrome executable. The GPU suites explicitly check WebGPU, a non-fallback adapter, completed work and a positive GPU timestamp. The navigation test uses the collider snapshot from the gallery run. Regenerate that snapshot after changing the layout.

## Controls

Choose **Start Experience** for the automatic walk or **Free Exploration** to begin seated. Audio starts with the first user gesture. **E** transfers control from the cinematic without loading a different scene. In exploration, look toward a handle, seat or object until the action appears. Take a small step back if the door has no room to swing. In a browser without pointer lock, drag to look.

| Input | Action |
|---|---|
| WASD and mouse | Move and look |
| Shift and C | Hold to run or crouch |
| E | Stand, sit, operate the door, switch, drawers, upper cabinets and fridge, inspect or put down the phone and remote |
| F | Toggle fullscreen |
| Escape | Pause, release the pointer, return from settings or resume |
| R while paused | Restart the cinematic |

The default is Ultra at 125% resolution with motion blur and adaptive resolution off. A 1920 × 1080 viewport at device pixel ratio 1 renders at 2400 × 1350. A 9.8-megapixel cap bounds render-target memory for large or high-DPI displays. High and Ultra use a live floor reflection on WebGPU. The four quality levels affect resolution, ground cover density, occlusion sampling and filtering. Adaptive resolution can lower the drawing buffer under sustained load. Reduced motion suppresses gait movement and rotational blur. The center dot and performance readout are optional in exploration.

## Project layout

* `models/` and `scripts/` contain the Sculta source, model conversion and validation. The generated house kit is in `public/models/home.glb`. Asset generation is local and works offline once dependencies are installed.
* `src/world/` places the kit and local glTF props in metres and generates fabric, furniture, garden features and vegetation.
* `src/core/` loads KTX2 maps, initializes WebGPURenderer, configures lighting, meters exposure and runs the TSL image pipeline.
* `src/player/`, `src/systems/` and `src/cinematic/` share movement, collision, body pose, audio and timing. The timeline uses monotone cubic interpolation in seconds.
* `src/ui.js` contains controls, accessible form fields and the menu state. `tests/` contains repeatable checks and their local results.

## Vercel

Pushes to [the main branch](https://github.com/kenzocodess/real-life-afternoon/tree/main) publish to [real-life-afternoon.vercel.app](https://real-life-afternoon.vercel.app/). Run `npm test` and `npm run build` before pushing. Check the deployment's commit on Vercel and test the public address in a signed-out browser. The repository includes the project's runtime assets. Visitors download the built JavaScript and media through the public site.

The public source is available on [GitHub](https://github.com/kenzocodess/real-life-afternoon). The Vercel production project is `real-life-afternoon` and the production branch is `main`. Keep the lockfile, models, scripts and all of `public/` in the deployment source. The included `vercel.json` selects `npm ci`, `npm run build` and `dist`. Include dev dependencies for the build. No API key, backend or external runtime asset service is required. Deploy at the origin root, then check the HTTPS preview's Settings panel and play through the garden. See the [Vercel Vite guide](https://vercel.com/docs/frameworks/frontend/vite) and [Vite deployment instructions](https://vite.dev/guide/static-deploy.html#vercel).

## Current limits

This is a real-time 3D reconstruction. The procedural figure, hand contact and cloth, repeating foliage and distant houses remain visibly synthetic at close range. Direct lighting uses shadow maps, with an HDR environment, local bounce lights and screen-space occlusion. The arms use skinned hand and forearm meshes, articulated fingers and two-link inverse kinematics. Foot placement follows the floor profile, with some slide during direction changes. The capsule uses oriented volumes and authored surface heights. Small clutter and vegetation are passable. Interior bedroom and bathroom doors remain closed. The garden door is operable. The application targets desktop mouse and keyboard. Full touch navigation is not available.
