# Reflection Game

A light puzzle. Bounce one beam off the mirrors, light every crystal, and the sheet develops into a cyanotype engraved with the path your light took. Eight sheets, mouse, touch or keyboard.

**[Play it](https://tolexia.github.io/Reflect-Game/)**

![A solved sheet, developed into a cyanotype](./reflect-game.png)

## How to play

- **Aim**: move the mouse, or touch the point the light should reach. A slow drag fine-tunes. Left and right arrows also turn the beam (hold Shift for small steps).
- **Slide the lamp**: drag it along its rail, or use the up and down arrows.
- **Tinted glass** colours the beam, and the last glass crossed decides. Shapes carry the tint, so colour is never the only cue: squares need amber, triangles need rose.

## How it works

- `src/engine`: ray optics in plain JavaScript, without any rendering dependency. Levels are drawn from their intended light path; mirrors are derived from its corners.
- `src/game`: the simulation, controls, synthesised audio (each crystal holds a note, a solved sheet completes the chord) and saved prints.
- `src/scene`: React Three Fiber. Each beam segment is a line light integrated in closed form, with soft shadows, in a small light map that is redrawn only when the light changes. Nothing renders while nothing moves.

`npm test` solves every level and checks that it has exactly one solution, needs a mirror, is comfortable to aim on a phone, and is not won by blindly sweeping the beam.

```bash
npm install
npm run dev
npm test
npm run build
```

`npm run deploy` publishes `build/` to GitHub Pages.

## Credits

- The first version (2024) started from the [nextjs-prism](https://github.com/pmndrs/examples/tree/main/examples/nextjs-prism) example by [Poimandres](https://github.com/pmndrs) (MIT). Its ray and beam code has since been rewritten.
- Font: [Barlow Condensed](https://github.com/jpt/barlow) by Jeremy Tribby, SIL Open Font License 1.1, bundled through [Fontsource](https://fontsource.org/).
- Models, textures and sounds are generated in code.
