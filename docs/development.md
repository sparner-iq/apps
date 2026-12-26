# Developer guide

How the app works, and how to change, test and publish it. Set up the computer from the [requirements](requirements.md#computer) first.

## How it works

```
car signals ──► kit/runtime/car.js ──► shared/hud.js ──► cluster-render ──► instrument cluster
engine unit ──► kit/runtime/readonly-diag.js ──┘  │
                                                  ├── eva.js          panel pages, effects, start screen
                                                  ├── eva_alerts.js   which word shows now
                                                  ├── eva_words.js    colours and words
                                                  └── eva_shaders.js  the shapes, drawn by the graphics chip
centre screen ◄── shared/page.js ◄── app.json (settings)
```

The `eva` files are the Evangelion-inspired set. `takumi.js` and `takumi_shaders.js` are Takumi, one theme that changes with the drive mode by itself; it takes its warnings, turn signals and start screen timing from `eva.js`. Another set of themes gets files of its own beside them, and the engine and the page stay shared.

- `main.js` starts the drawing at power-up. The page on the centre screen is only for settings.
- `hud.js` reads a layout from `hud/layouts/`, turns it into layers, and sends only what changed.
- Every theme has the same layout. Only its colours differ.
- For the map, `hud.js` asks cluster-render to put Maps on cluster's picture under our backdrop, which has a see-through window. `waze.js` watches whether the map is there.

## Folders

| Path | What is in it |
| --- | --- |
| `apps/sparner_cluster_themes/app.json` | Version, settings and their start values, car signals, engine-unit readings |
| `apps/sparner_cluster_themes/hud/` | Made by the tools: layouts, fonts, previews, start screen. Don't edit by hand |
| `shared/` | The drawing engine, from bimmer-lab/apps, and our `eva*.js` files |
| `kit/` | cauliflowermossgrape's MGU App Kit: build, car signals, page |
| `bench/` | The cluster simulator. [Its options](../bench/README.md) |
| `docs/` | These guides and the pictures in them |
| `tools/` | Makers of fonts, layouts, logo, start screen and previews |
| `test/` | The test of warnings, cold start and page |
| `mgu-repo.json` | Tells the Store how to build every app in `apps/` |

## Start the simulator

On Windows, do this inside WSL.

```sh
git clone https://github.com/sparner-iq/apps
cd apps
node bench/server.js sparner_cluster_themes
```

Open http://localhost:8078. **Manual** there gives you sliders for speed, revs, temperatures and more. Saving a file restarts the app.

For the app's page on the centre screen, in a second terminal:

```sh
node kit/tools/emu.js sparner_cluster_themes
```

Open http://localhost:8077. In a fresh clone, start the first one before this one: it makes the stand-in for BMW's SDK that the build needs. Wait until it runs, because both build into `dist/`.

To see a map in the rev counter, use two terminals:

```sh
node bench/fake-waze.js /tmp/map --target panel
WAZE_STATUS=/tmp/map/status.json node bench/server.js sparner_cluster_themes
```

Then open http://localhost:8078/?backdrop=1&map=1.

The simulator has no engine unit, so battery voltage, oil pressure and intake air show `--` in Manual.

## Change something

| To change | Edit | Then run |
| --- | --- | --- |
| Colours | `shared/eva_words.js` | nothing |
| Status words, same characters | `shared/eva_words.js` | `python3 tools/bake_fonts.py` |
| Status words, new characters | `shared/eva_words.js` | `python3 tools/bake_fonts.py --subset "NotoSerifJP[wght].ttf"`, with the font from [Google Fonts](https://github.com/google/fonts/tree/main/ofl/notoserifjp) |
| Positions and sizes | `tools/gen_eva.py` | `python3 tools/gen_eva.py` |
| The right panel's readings | `PAGES` in `shared/eva.js` | nothing |
| Shapes and effects | `shared/eva_shaders.js` | `node tools/shader_budget.js` |
| Start screen logo | a white and red PNG with a see-through background | `python3 tools/make_splash.py tools/logo/sparner_logo_white.png`, then `python3 tools/gen_eva.py` |
| Takumi: positions, sizes, the dial's characters | `tools/gen_takumi.py` | `python3 tools/gen_takumi.py` |
| Takumi: where the dial goes, how fast, what the stage shows | `shared/takumi.js` | `node test/takumi_test.js` |
| Takumi: shapes and colours | `shared/takumi_shaders.js` | `node tools/shader_budget.js` |
| The app's icon | `tools/make_logo.py` | `python3 tools/make_logo.py` |
| Start value of a setting | `default` in `app.json` | nothing |
| Previews on the Themes page | | `python3 tools/previews.py sparner_cluster_themes 8078` with the simulator running |

**A new warning** needs a row in `ROWS` and its rule in `reason()` in `shared/eva_alerts.js`, a word in `shared/eva_words.js`, the switch `al_<id>` and its limit in `app.json`, and a case in `test/eva_test.js`.

## Test

```sh
node test/eva_test.js            # prints "eva_test: ok"
node test/takumi_test.js         # prints "takumi_test: ok"
node tools/shader_budget.js      # ends with "no layer reaches a crash mark"
```

Before a release, run the test and the simulator on the car's Node version, with the car's layer limit:

```sh
/path/to/node-v8.16.2/bin/node test/eva_test.js
/path/to/node-v8.16.2/bin/node test/takumi_test.js
BENCH_LAYER_CAP=8 BENCH_NODE=/path/to/node-v8.16.2/bin/node node bench/server.js sparner_cluster_themes
```

Old Node versions are at https://nodejs.org/dist/v8.16.2/.

## Publish

**What is on `main` is what cars get.** The Store reads the branch directly, so work on another branch until it is ready.

1. Raise `version` in `app.json`.
2. Add the changes to [CHANGELOG.md](../CHANGELOG.md), and update the version in both READMEs and the requirements.
3. Run the tests above.
4. Merge into `main` and push.
5. Update one car first and check it parked.

## Rules

- Never commit `oap-sdk/`: BMW's SDK may not be shared.
- Never install or share a package from `dist/` on a computer. It holds a stand-in SDK and won't run on a car.
- In `signals`, `"r"` reads a value and `"s"` listens for it. The Store refuses the whole app if the car can't do one of them, and `_optional` doesn't help. `de.bmw.body.Light` can only be listened to.
- Never send anything but reads to a control unit. Use `readonly-diag.js`.
- Keep code to what Node 8 understands.
- Put anything taken from others in the app's `NOTICE`. No artwork, logos or fonts from Evangelion or BMW.
- `shared/cluster_render_client.js` is under the MPL: mark changes in the file and keep its header.
- A new app is a new folder in `apps/` with `app.json` and `main.js`. The Store finds it by itself.
