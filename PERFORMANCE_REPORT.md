# Real Life performance and verification

The production build ran in Chrome 159.0.8154.113 on Windows with an NVIDIA GeForce RTX 4060 Ti. The measured cinematic ended at **60.000 seconds** with the door open. The replay button started a fresh run.

## Gameplay measurements

The test selected Start Experience after loading and shader warmup. Chrome ran headless using a 1920 × 1080 viewport, pixel ratio 1, Ultra quality and fixed 125% resolution scale. All 56 samples recorded a 2400 × 1350 drawing buffer. Each sampling window covers approximately 1.05 seconds.

| Metric | Minimum | Mean | Maximum |
| --- | ---: | ---: | ---: |
| Frames per second | 44.48 | 85.11 | 121.25 |
| Frame interval (ms) | 8.25 | 12.32 | 22.48 |
| Draw calls | 652 | 978.3 | 1,675 |
| Submitted triangles | 3,281,282 | 5,287,871 | 8,226,934 |
| Tracked memory (MiB) | 838.7 | 840.3 | 840.8 |

The application computes frame intervals from elapsed time and the number of animation callbacks in each window. FPS is the reciprocal of each window's mean interval. Draw and triangle counts are Three.js render counters sampled at the end of each window, including extra render passes. Memory is the Three.js estimate for tracked resources. Actual VRAM allocation, JavaScript heap size, compositor overhead and display latency were not measured.

### Frame pacing

A second observer sampled 5,100 consecutive browser animation intervals over 60.0417 seconds, averaging 84.94 callbacks per second. The median interval was 12.1 ms. The 95th percentile was 18.3 ms, the 99th percentile was 24.3 ms and the longest interval was 60.7 ms. There were 8 intervals longer than 1/30 second and 0 longer than 100 ms. These times reflect callback scheduling. A visible tab, a different monitor or another GPU workload can give different results.

## Hardware verification

Three.js initialized WebGPURenderer asynchronously. The active backend reported **WebGPU**, vendor **nvidia**, architecture **lovelace** and fallback adapter **false**. Chrome listed the RTX 4060 Ti as the NVIDIA device with driver 32.0.16.2147. A direct scene render at startup submitted 424 drawing commands and 2,591,928 triangles. The WebGPU queue completed, the validation scope returned no error and the timestamp query measured 3.539 ms of GPU time for that draw. This one probe excludes gameplay post-processing. The scene uses rasterization, shadow maps, GTAO and environment lighting. Hardware ray tracing is unused.

The separate WebGL 2 check hid the WebGPU interface from a fresh page and required a nonzero triangle count on the WebGL 2 backend. It passed. Only WebGPU received the full timed benchmark. A low-end device or phone has yet to be benchmarked.

## Reproduction and checks

Raw hardware reports and screenshots are generated locally by the tests.

Run `npm run build`, then run the browser checks individually as described in the [README](README.md).

* GPU information, window measurements and callback timing come from `npm run test:playback`.
* The navigation test sampled 3,601 poses at 60 Hz and checked collision overlap after rising from the armchair. There were no route intersections with the captured obstacles. Peak horizontal speed was 2.154 m/s. A separate check verified blocked, open and obstructed door motion.
* The interaction test used keyboard and mouse events with predefined positions near objects. It exercised standing up, crossing the doorway in both directions, closing the door, the drawer, cupboard and refrigerator, phone inspection, pause, restart, quality selection and cinematic takeover.
* The [gallery](tests/screenshots/index.html) contains 17 individually sampled, visually inspected frames at 1280 × 720. Twelve additional close-ups cover the player, the entry, the kitchen and the yard. These views are independent of the live timed run. The fallback capture is separate.
* The production preview returned all 139 files byte for byte, totaling 80,505,529 bytes on disk. The largest JavaScript chunk is Three.js WebGPU at about 651 kB minified. Vite emits a chunk-size warning. The build succeeds.
