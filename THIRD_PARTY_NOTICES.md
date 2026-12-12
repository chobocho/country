# Third-party notices

## TypeScript 6.0.3 (build tool only)
`tools/vendor/typescript-6.0.3.tgz` is the unmodified npm package of the TypeScript compiler,
Copyright (c) Microsoft Corporation, licensed under the Apache License 2.0 (the full license text is inside the archive as `package/LICENSE.txt`).
It is used only to compile the sources; no part of it is included in `release/index.html`
(`tools/pack.cjs` fails the build if a compiler helper appears in the output).

Everything else in this repository — flags (except those below), texts, data tables, icons and sounds — was created for this project
(sounds by the code synthesizer of https://github.com/chobocho/gamemaker).

## Wikimedia Commons flag files (67 flags with detailed emblems, included in the build)

For the ids below, `asset/flag_svg/<id>.svg` are unmodified files from Wikimedia Commons (the other 126 SVG files there were drawn for this project); `asset/flag_svg/sources.json` lists each file name and URL.
`tools/make_flag_images.py` renders all flag SVGs to 256-colour PNG (headless Chrome, Pillow; gamemaker's PNG reader) into `src/flags/images.ts`.
- 66 files are in the public domain (flags and coats of arms of states are not subject to copyright, or are marked public domain on Commons).
- `Flag of Oman.svg` is licensed under the Omani Government Open License (OGL-om 1.0), as stated on its Commons page
  (https://commons.wikimedia.org/wiki/File:Flag_of_Oman.svg).
The ids are: ad af al ao ar bb bn bo br bt by bz cy dm do ec eg er es fj gd gq gt hr ht iq ir ke kg kh ki kn kz lb li lk ls md me mn mt mx mz ni np om pg pt py rs sa si sk sm sv sy sz tj tm tv ug uy va vc vu zm zw.

## Natural Earth (map data, included in the build)

Country shapes in `src/data/map.ts` are simplified from Natural Earth 1:110m Cultural Vectors, Admin 0 – Countries (https://www.naturalearthdata.com/). Natural Earth is in the public domain; no permission is needed to use it. Shapes are drawn without borders between countries; Somaliland and Northern Cyprus are drawn as part of Somalia and Cyprus.
