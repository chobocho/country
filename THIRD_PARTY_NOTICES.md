# Third-party notices

## TypeScript 6.0.3 (build tool only)
`tools/vendor/typescript-6.0.3.tgz` is the unmodified npm package of the TypeScript compiler,
Copyright (c) Microsoft Corporation, licensed under the Apache License 2.0 (the full license text is inside the archive as `package/LICENSE.txt`).
It is used only to compile the sources; no part of it is included in `release/index.html`
(`tools/pack.cjs` fails the build if a compiler helper appears in the output).

Everything else in this repository — flags, texts, data tables, icons and sounds — was created for this project
(sounds by the code synthesizer of https://github.com/chobocho/gamemaker).

## Natural Earth (map data, included in the build)

Country shapes in `src/data/map.ts` are simplified from Natural Earth 1:110m Cultural Vectors, Admin 0 – Countries (https://www.naturalearthdata.com/); South Korea from the 1:10m edition of the same layer. Natural Earth is in the public domain; no permission is needed to use it. Shapes are drawn without borders between countries; Somaliland and Northern Cyprus are drawn as part of Somalia and Cyprus.
