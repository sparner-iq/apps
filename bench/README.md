# Bench

Stands in for the car's instrument cluster, so an app can be seen in a browser. Starting it, and showing a map: [developer guide](../docs/development.md#start-the-simulator).

| File | What it does |
| --- | --- |
| `server.js` | Builds the app, runs it, and plays the part of cluster-render, with its limits |
| `run-app.js` | Runs the built app in a stand-in head unit and feeds it car signals |
| `page.html` | Draws the layers. The effects run the app's real shaders in WebGL |
| `fake-waze.js` | Plays the part of Maps on cluster |
| `fake-nav.js` | Plays the part of the car's route guidance. None of our themes shows directions yet |

## Options

| Before the command | What it does |
| --- | --- |
| `BENCH_PORT=8079` | Another port |
| `BENCH_LAYER_CAP=8` | The car's limit of 8 layers per connection |
| `BENCH_NODE=/path/to/node` | Runs the app on that Node. The car has 8.16.2 |
| `BENCH_PIXEL_MIB=4` | Less picture memory than the real 16 MiB, to see what happens. 0 turns the limit off |
| `BENCH_STALL_MS=7000` | Pictures take that long to arrive |
| `WAZE_STATUS=<folder>/status.json` | Where `fake-waze.js` writes |

| In the address | What it does |
| --- | --- |
| `?only=1` | Only the cluster, at its real size |
| `?clean=1` | No outlines round the layers |
| `?backdrop=1` | BMW's own cluster behind ours, roughly |
| `?map=1` | A made-up map, with `backdrop=1` and `fake-waze.js` |
| `?car=0` | Without the parts the hood and BMW hide |

## What it can't show

- Whether a signal arrives on the car, or the Store accepts the app's list of signals.
- Real brightness, speed of the graphics chip, and what BMW draws over us.
- Battery voltage, oil pressure and intake air: it has no engine unit.

Settings are kept in `bench/.data/<app>/`. Delete that folder to start afresh. `POST /signals`, `/drive`, `/setting` and `/demo` change things from a script; `tools/previews.py` is an example.

From bimmer-lab/apps (MIT).
