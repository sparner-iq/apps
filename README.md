# Sparner apps for BMW iDrive 7

Our apps for BMW iDrive 7 head units (MGU), installed through the [MGU Store](https://github.com/robertnisipeanu/mgu-store).

| App | Version | What it does |
| --- | --- | --- |
| [Sparner Cluster Themes](apps/sparner_cluster_themes/README.md) | 0.2.0, not tried on a car yet | Redraws the instrument cluster in our own themes |

![Unit-01](docs/images/unit01.png)

## Working on it

| Folder | What is in it |
| --- | --- |
| `apps/<id>/` | One folder per app |
| `shared/` | The drawing engine, from [bimmer-lab/apps](https://github.com/bimmer-lab/apps). Ours: `eva.js`, `eva_words.js`, `eva_alerts.js`, `eva_shaders.js` |
| `kit/` | [cauliflowermossgrape's MGU App Kit](https://github.com/cauliflowermossgrape/idrive7-apps), which builds the apps |
| `tools/` | Layout, font, logo and preview makers |
| `bench/` | The simulator |

```sh
node bench/server.js sparner_cluster_themes    # the cluster, at http://localhost:8078
node kit/tools/emu.js sparner_cluster_themes   # the app's page on the centre screen, at http://localhost:8077
node test/eva_test.js
```

| To change | Edit | Then run |
| --- | --- | --- |
| Colours | `shared/eva_words.js` | nothing |
| Status words | `shared/eva_words.js` | `python3 tools/bake_fonts.py --subset NotoSerifJP[wght].ttf` (needs Pillow and fonttools) |
| Positions and sizes | `tools/gen_eva.py` | `python3 tools/gen_eva.py` |
| Warnings | `shared/eva_alerts.js`, and their switches in `app.json` | `node test/eva_test.js` |
| Start screen logo | `tools/logo/` | `python3 tools/make_splash.py` |
| Shapes and effects | `shared/eva_shaders.js` | `node tools/shader_budget.js` |

The simulator builds with a stand-in for BMW's `oap-sdk`. Never install or share a package from `dist/`; the Store builds the real one on the car. `oap-sdk` must never be committed.

## Licence

MIT ([LICENSE](LICENSE)), except the parts named in each app's `NOTICE`. The Sparner name and logo are not covered by it.
