# Sparner apps for BMW iDrive 7

<img src="apps/sparner_cluster_themes/icon.png" alt="Sparner Cluster Themes" width="96">

Our apps for BMW iDrive 7 head units (MGU), installed through the [MGU Store](https://github.com/robertnisipeanu/mgu-store).

| App | Version | What it does |
| --- | --- | --- |
| [Sparner Cluster Themes](apps/sparner_cluster_themes/README.md) | 0.5.0, tried on one car so far (0.3.0) | Redraws the instrument cluster in our own themes |

![Unit-01](docs/images/unit01.png)

![Takumi in Sport](docs/images/takumi-sport.png)

## Documentation

| Read | For |
| --- | --- |
| [Requirements](docs/requirements.md) | What the car and the computer need, and what the app has to do |
| [User guide](docs/guide.md) | Installing, all settings, fixing problems |
| [Developer guide](docs/development.md) | How it works, changing, testing and publishing it |
| [Changelog](CHANGELOG.md) | What changed in each version |

## Quick start

- **On a car:** add `sparner-iq/apps` as a source in the MGU Store, branch `main`. The app also needs cluster-render; the [user guide](docs/guide.md#install) has every step.
- **On a computer** (Linux, macOS or WSL): `node bench/server.js sparner_cluster_themes`, then open http://localhost:8078.

`oap-sdk` must never be committed, and packages from `dist/` must never go on a car.

## Licence

MIT ([LICENSE](LICENSE)), except the parts named in each app's `NOTICE`. The Sparner name and logo are not covered by it.
