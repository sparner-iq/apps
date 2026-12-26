# Requirements

What the car needs, what a computer needs, and what Sparner Cluster Themes has to do. For version 0.5.0, December 2026.

## Car

| Needed | Why | Notes |
| --- | --- | --- |
| iDrive 7 on an MGU head unit | The app is marked iDrive 7 only | The Store refuses it on iDrive 8 |
| Fully digital 1920x720 cluster | The themes cover all of it | A cluster with analogue dials won't work |
| Head-unit software newer than 2019 | cluster-render needs vsomeip 3, which 2019 software doesn't have | On older software it reports "not supported on this car" and draws nothing |
| Root SSH access | To install the MGU Store the first time | [The Store's requirements](https://github.com/robertnisipeanu/mgu-store#requirements) name a tool that sets it up over an ENET cable |
| Stable power while installing | An install should not be cut off | Park, and connect a charger if the ignition stays on for long |

### On the head unit

| Software | Version | Needed for |
| --- | --- | --- |
| [MGU Store](https://github.com/robertnisipeanu/mgu-store) | current | Installing and updating |
| cluster-render, from `robertnisipeanu/idrive-apps` | 0.9.2 or newer | Everything. **Install it yourself: our app doesn't pull it in** |
| Maps on cluster, from `robertnisipeanu/idrive-apps` | 0.14.5 or newer (its `waze-on-cluster` part) | Only the phone map |
| The same | 0.20.0 or newer, with cluster-render 0.11.0 | Only its turn card on that map |

cluster-render 0.9.2 is what current Maps on cluster asks for. We haven't tried older ones.

The phone map also needs a car that Maps on cluster can patch. If its page says **Built in** or **Not supported**, the phone map can't show in our theme.

The app needs no internet once installed. It draws the cluster and listens to the car. Its only requests to control units ask for readings; the code refuses any request that would write, clear or reset something.

## Computer

Only for changing the app. Installing it needs a computer once, for the Store.

| Needed | Version | For |
| --- | --- | --- |
| Linux, macOS, or WSL on Windows | | The simulator uses Unix sockets, so it doesn't run in plain Windows |
| Node.js | checked with 22.24 | Simulator and tests |
| Python | checked with 3.13 | Building; the car itself uses 3.12 |
| A browser with WebGL | | Seeing the simulator |
| Node.js 8.16.2 | exactly | Recommended: the car's own version, for the test before a release |
| `tools/requirements.txt` | | Only for redoing fonts, the start screen or the pictures |
| Playwright | | Only for `tools/previews.py` |

BMW's `oap-sdk` is **not** needed on the computer and must never be committed.

## What the app must do

"Simulator" means checked there. "Car" means seen working in a video of one car with 0.2.4 or 0.3.0, on 23 December 2026.

| # | Requirement | State |
| --- | --- | --- |
| 1 | Run on every iDrive 7 MGU car with the digital cluster, not one model | Built, needs cars |
| 2 | Be our own app, beside Cluster Themes and not inside it | Done |
| 3 | Offer Evangelion-inspired designs without artwork, logos or fonts from the series | Done, four designs |
| 4 | Show a Japanese status word that changes but never blinks | Simulator |
| 5 | Change design with the drive mode | Simulator |
| 6 | Show a map in the rev counter, or beside it in Takumi | Car, Takumi simulator |
| 7 | Show common warnings, each with its own switch | Simulator, 12 warnings |
| 8 | Show the cold start and say when the engine is warm | Simulator |
| 9 | Show the Sparner logo when the cluster starts, never while driving | Car, but interrupted in 0.2.4 and black in 0.3.0. The fix in 0.4.0 needs a car |
| 10 | Leave the places of BMW's warning lights uncovered | Car, seat belt and airbag lights (0.3.0) |
| 11 | Never write to a control unit | Done, enforced in `kit/runtime/readonly-diag.js` |
| 12 | Show `--` for a reading the car doesn't send, and never warn about it | Test and simulator |
| 13 | Keep everything clear of the driver camera above the cluster | Car (0.3.0) |
| 14 | Draw nothing until the driver picks a theme | Test and simulator |
| 15 | Fill the whole display, BMW's bottom strip too, except its warning lights and gear letter | Simulator |
| 16 | React to turn signals, hazards, accelerating and braking, each kind with its own switch | Simulator, the turn signals' data has not been seen on a car |
| 17 | Offer one theme for every drive mode, inspired by the Lexus LFA and LC 500 without their names, logos or artwork: the dial moves and turns white in Sport, and Eco Pro shows an eco animation | Simulator |

### Technical limits

| Limit | Value | Now |
| --- | --- | --- |
| Layers per connection to cluster-render | 8 | None over it |
| Layers in total, all apps together | 32 | 13 with the start screen, 12 after |
| Picture memory, all apps together | 16 MiB | 9.1 MiB with the start screen, 7.9 after |
| JavaScript | What Node 8.16.2 understands: no `?.` or `??` | Checked |
| Characters in the status words | 64 different ones | 62 |

### Not included

- **iDrive 8.** cluster-render has no whole-cluster drawing there, so it would need a different design.
- **Door, seat belt and handbrake warnings.** We know of no iDrive 7 signal for them. BMW shows its own.
