# Asset manifest

## Local models, materials and environment

All paths in this table are relative to `public/assets/`. Each link identifies the individual source asset. The files came from [Poly Haven](https://polyhaven.com/license) under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). These assets have no attribution requirement. The table credits their makers and records the actual triangle counts of the downloaded glTF files, before scene instances and variant selection.

| Asset and source | Creator | Local path | Resolution | glTF triangles |
|---|---|---|---|---|
| [Wood Floor](https://polyhaven.com/a/wood_floor) | Dimitrios Savva | pbr/wood_floor-* | 2K color, 1K data | — |
| [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) | Jenelle van Heerden | pbr/oak_veneer_01-* | 2K color, 1K data | — |
| [Wood Table 001](https://polyhaven.com/a/wood_table_001) | Dimitrios Savva, Rico Cilliers | pbr/wood_table_001-* | 1K | — |
| [Rough Linen](https://polyhaven.com/a/rough_linen) | colormass, Rico Cilliers | pbr/rough_linen-* | 1K | — |
| [Denim Fabric 03](https://polyhaven.com/a/denim_fabric_03) | colormass, Rico Cilliers | pbr/denim_fabric_03-* | 1K | — |
| [White Plaster 02](https://polyhaven.com/a/white_plaster_02) | Rob Tuytel | pbr/white_plaster_02-* | 1K | — |
| [Weathered Planks](https://polyhaven.com/a/weathered_planks) | Dario Barresi, Dimitrios Savva | pbr/weathered_planks-* | 1K | — |
| [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) | Rob Tuytel | pbr/concrete_floor_02-* | 1K | — |
| [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | pbr/leafy_grass-* | 2K color, 1K data | — |
| [Trident Maple Bark](https://polyhaven.com/a/trident_maple_bark) | Charlotte Baglioni | pbr/trident_maple_bark-* | 1K | — |
| [Roof Tiles 14](https://polyhaven.com/a/roof_tiles_14) | Rob Tuytel | pbr/roof_tiles_14-* | 1K | — |
| [Blue Painted Planks](https://polyhaven.com/a/blue_painted_planks) | Rob Tuytel | pbr/blue_painted_planks-* | 1K | — |
| [Kloofendal 43d Clear (Pure Sky)](https://polyhaven.com/a/kloofendal_43d_clear_puresky) | Greg Zaal | sky.hdr | 1K | — |
| [Plastic Monobloc Chair 01](https://polyhaven.com/a/plastic_monobloc_chair_01) | Kuutti Siitonen | plastic_monobloc_chair_01/model.gltf | 1K | 3356 |
| [Potted Plant 02](https://polyhaven.com/a/potted_plant_02) | Rico Cilliers | potted_plant_02/model.gltf | 1K | 69806 |
| [Rubber Boots](https://polyhaven.com/a/rubber_boots) | L | rubber_boots/model.gltf | 1K | 56128 |
| [Bananas](https://polyhaven.com/a/bananas) | Alexander Shulha | bananas/model.gltf | 1K | 46868 |
| [Outdoor Table Chair Set 01](https://polyhaven.com/a/outdoor_table_chair_set_01) | James Ray Cock | outdoor_table_chair_set_01/model.gltf | 1K | 9828 |
| [Painted Wooden Chair 01](https://polyhaven.com/a/painted_wooden_chair_01) | Kuutti Siitonen | painted_wooden_chair_01/model.gltf | 1K | 724 |
| [Pot Enamel 01](https://polyhaven.com/a/pot_enamel_01) | Kuutti Siitonen | pot_enamel_01/model.gltf | 1K | 11416 |
| [Shrub 03](https://polyhaven.com/a/shrub_03) | Rico Cilliers | shrub_03/model.gltf | 1K | 8287 |
| [Food Apple 01](https://polyhaven.com/a/food_apple_01) | Oliver Harries | food_apple_01/model.gltf | 1K | 7012 |
| [Garden Hose Wall Mounted 01](https://polyhaven.com/a/garden_hose_wall_mounted_01) | Kuutti Siitonen | garden_hose_wall_mounted_01/model.gltf | 1K | 11684 |
| [Throw Pillows 01](https://polyhaven.com/a/throw_pillows_01) | Serhii Khromov | throw_pillows_01/model.gltf | 1K | 6362 |
| [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant) | Amal Kumar | periwinkle_plant/model.gltf | 1K | 34350 |
| [Shrub 02](https://polyhaven.com/a/shrub_02) | Rico Cilliers | shrub_02/model.gltf | 1K | 27254 |
| [Dandelion 01](https://polyhaven.com/a/dandelion_01) | Rob Tuytel and Rico Cilliers | dandelion_01/model.gltf | 1K | 54764 |

Poly Haven files were matched to the checksums supplied with the individual asset file listings. Each PBR prefix has a color JPEG, a normal KTX2 and an ambient occlusion / roughness / metalness KTX2. Linear maps were mipmapped and encoded with Basis Universal 1.16.3 in UASTC mode. Scans with non-block-aligned heights were resampled to 1024 × 1024. Linen and plaster use a runtime albedo tint. The sky is a 1024 × 512 Radiance HDR. Prop files retain their local texture and buffer subpaths. The banana prop uses only the assembled bunch. Static geometry is grouped spatially and merged per material.

## Textile and sound

| Asset | Credit and terms | Local file and processing |
|---|---|---|
| [Floral and Cloudband carpet](https://www.metmuseum.org/art/collection/search/451184) | The Metropolitan Museum of Art, public domain, Open Access. No credit required | `public/assets/rug.jpg`, cropped textile scan at 1132 × 2048. Applied to a raised rug with linen surface detail |
| [Indiana birds and wind](https://freesound.org/people/3to1video/sounds/680165/) | 3to1video, CC0 1.0. No credit required | `public/assets/audio/garden.mp3`, 27 s preview. Localized near the maple |
| [Indiana field ambience](https://freesound.org/people/3to1video/sounds/680163/) | 3to1video, CC0 1.0. No credit required | `public/assets/audio/summer.mp3`, 98 s excerpt from the high-quality MP3 preview, level adjustment and edge fades, stereo 44.1 kHz |

## Hands and wall art

The arm uses a cropped subset of the [MakeHuman base](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), [rig and weights](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/rigs) and a matching forearm crop from the [system skin pack](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip). Credit goes to the MakeHuman community, Data Collection AB, Joel Palmius and Jonas Hauquier under [CC0](https://www.makehumancommunity.org/mpfb/faq/build_other_chargen.html). The local subset in `models/right-arm.json` is subdivided, weighted and exported to `public/models/arm.glb` by `scripts/arm.js`. Its 15,928 triangles use the arm-only texture `public/assets/arm.jpg`. The player mirrors and poses this mesh in real time.

The wall prints and postcards use Metropolitan Museum of Art Open Access images in the public domain. The files in `public/assets/print<ID>.jpg` carry the collection number. Works include Thomas Cole's [The Oxbow](https://www.metmuseum.org/art/collection/search/10497) and [View on the Catskill—Early Autumn](https://www.metmuseum.org/art/collection/search/10501), and George Inness's [Landscape](https://www.metmuseum.org/art/collection/search/11231) and [Autumn Meadows](https://www.metmuseum.org/art/collection/search/11226).

## Original work and tooling

* The parametric home kit is authored in [models/home.sculta](models/home.sculta). Its 38 named components contain 18,636 triangles before placement. See [per-component dimensions and topology](models/parts.json) and [compressed GLB](public/models/home.glb). The build uses strict Sculta export and EXT_meshopt_compression. Runtime UVs come from metre-scale projections. Each door and cabinet has a local transform relative to its hinge or rail.
* The upholstered furniture, drapes, tree structure, leaf atlas, garden, household details, printed matter, lights, player clothing, hand adaptation and animation are original project code. The local Web Audio synthesizer creates surface-dependent steps, room tone and mechanical sounds. The reference video served as timing and visual guidance only.
* [Sculta](https://github.com/wrong-nebula/sculta) 0.5.1 runs during generation under GPL-3.0-or-later. Its WASM is a development dependency of the workflow. The web application consumes the exported GLB. The verification-only [camera source](models/forma.sculta) can be rebuilt with `npm run model`.
* Browser library notices are in [public/licenses](public/licenses). Three.js and the meshoptimizer decoder use MIT. The Basis Universal transcoder in `public/basis/` comes from the installed Three.js distribution under [Apache 2.0](https://github.com/BinomialLLC/basis_universal/blob/master/LICENSE). The npm lockfile pins build and runtime packages. The application loads assets from its own origin.
