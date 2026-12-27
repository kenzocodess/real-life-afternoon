# Real Life development log

The current build runs locally. The yard is in negative Z, with the kitchen to the right on +X. The garden wall sits at Z = 0 and the player starts at (-2.65, 4.55) in the XZ plane. All coordinates use metres.

| Phase | Result |
|---|---|
| 1 | Verified npm pins, a strict Sculta assembly, GLTFLoader, a completed WebGPU queue and NVIDIA Lovelace timestamps on the RTX 4060 Ti. |
| 2 | Reviewed the user clip locally in FFmpeg. REFERENCE_ANALYSIS.md contains the shot plan. |
| 3–4 | Built a 34-part reusable Sculta kit, continuous garden elevation, glazed door, interior, hall and sunlit living area. Compared chair and window views with the reference. |
| 5–7 | Furnished the kitchen and dining area. Added garden, neighbouring structures, patio, instanced foliage, environment lighting, shadows, ambient occlusion and luminance metering. |
| 8–10 | Added articulated first-person body, two-link IK, contact and clearance checks, walking, crouch, a blocked-swing test, curtains, dust and shared wind. |
| 11–13 | Joined a 60-second automatic path and free mode with a pause menu, live controls, local audio and replay. |
| 14–15 | Tested playback in headless Chrome at 1080p. Reviewed all 17 views. Corrected KTX block dimensions, window obstruction, misplaced fruit, indoor light, stride framing and live quality changes. |
| 16 | Built the production site and verified all 108 served files. WebGPU playback, WebGL 2 fallback, replay, navigation and interaction checks passed. Packaged the gallery, performance measurements and Vercel configuration. |

## Visual refinements

The five reported views showed noisy dark edges, a sideways bend at the wrist, rigid upholstery and simplified kitchen and garden objects. Twelve local close-ups now cover the original problem areas and the lever motion. The tabletop, seating, doorway and kitchen were also compared with frames extracted from the reference video.

* Replaced the separate hand and forearm shapes with a continuous, textured skinned mesh, finger joints, seated contact poses and door grip animation.
* Increased the Sculta kit to 38 parts. Detailed the sink, dishes, cabinet hardware, glass and joinery. Added fabric folds, wall prints, book spines, weathered planters, shaped leaves and petals.
* Aligned depth, color and ambient occlusion and removed artificial grain. A depth-aware filter preserves edges. The room now has a static contact volume and WebGPU reflections on the wood floor. A shared sunlight shadow map and distance-based floor reflections avoid extra outdoor rendering.
* Changed the initial preset to Ultra at 125% resolution with adaptive resolution and motion blur off. Verified a 2400 × 1350 drawing buffer in a 1920 × 1080 test viewport. Smaller presets remain available.

## Local preview

The current version is available through `npm run dev` or `npm run preview` after a build. The [gallery](tests/screenshots/index.html) and [performance report](PERFORMANCE_REPORT.md) document the inspected build. The [README](README.md) covers installation, controls, verification commands and deployment. The approved experience is live on [Vercel](https://real-life-afternoon.vercel.app/). The private source repository excludes local sign-ins, screenshots, caches and archives.

## Remaining visual differences

The reconstruction is a real-time approximation. Finger contact during transitions, foot sliding on turns, repeated vegetation and the distant houses are the main visual differences from footage. Primary rooms take priority over the optional bedroom and bathroom. The hall ends at closed doors.
