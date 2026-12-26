# User guide

How to install, set up and fix Sparner Cluster Themes. What each part of the design shows is in the [app's own page](../apps/sparner_cluster_themes/README.md).

## Install

Check the [requirements](requirements.md) first, and keep the car parked until the end.

1. Install the [MGU Store](https://github.com/robertnisipeanu/mgu-store#install) if the car doesn't have it.
2. In the Store, install **cluster-render** from `robertnisipeanu/idrive-apps`. If you install Maps on cluster from there, it comes with it.
3. Open **Sources → Add source**, type `sparner-iq/apps`, and pick the branch `main`.
4. Install **Sparner Cluster Themes**. The head unit builds it itself.
5. If another app draws the cluster, such as Cluster Themes, set it to **Off**.
6. Restart the head unit if the Store asks.
7. Open the app and pick a theme on the **Themes** page. Until then BMW's own cluster stays.
8. While still parked, check that BMW's warning lights stay visible. If one is covered, pick **Off (BMW's own cluster)**.

After that the theme starts with the car. The app only has to be opened to change something.

**Update:** the Store shows a new version under **Installed**. It never updates by itself.

**Remove:** remove it in the Store. BMW's cluster comes back, and the app's settings are deleted. Remove cluster-render only if no other app uses it.

## First settings

| Setting | Set it to |
| --- | --- |
| Rev counter ends at, Redline | Your engine. The start values are 8000 and 7000 rpm |
| Fuel tank size | Your car's tank in litres |
| Time zone | Your own. The clock shows UTC until you do |
| Units | km/h, °C and bar unless changed |
| Tyre pressure low (Alerts page) | A little under your normal pressure |

## All settings

### Design

| Setting | Choices | At first |
| --- | --- | --- |
| Theme (when not by drive mode) | Off (BMW's own cluster) / MAGI (orange) / Unit-01 (purple and green) / Unit-00 (blue and white) / Unit-02 (red) / Takumi | Off (BMW's own cluster) |
| Change with SPORT / COMFORT / ECO PRO | On, Off | Off |
| In Comfort | Off (BMW's own cluster) / MAGI (orange) / Unit-01 (purple and green) / Unit-00 (blue and white) / Unit-02 (red) / Takumi | MAGI (orange) |
| In Sport | Off (BMW's own cluster) / MAGI (orange) / Unit-01 (purple and green) / Unit-00 (blue and white) / Unit-02 (red) / Takumi | Unit-01 (purple and green) |
| In Eco Pro | Off (BMW's own cluster) / MAGI (orange) / Unit-01 (purple and green) / Unit-00 (blue and white) / Unit-02 (red) / Takumi | Unit-00 (blue and white) |
| Sparner start screen | On, Off | On |
| Effects | Full (waves, glow, start animation) / Calm | Full (waves, glow, start animation) |
| Turn signal and hazard effects | On, Off | On |
| Accelerating and braking effects | On, Off | On |
| Japanese status word | Soft (fades slowly) / Still | Soft (fades slowly) |
| Right panel starts on | Oil, water, boost / Intake, oil pressure, battery / G forces, 0-100 time | Oil, water, boost |
| Leave BMW's bottom strip clear | On, Off | Off |
| Cover BMW's gear letter too | On, Off | Off |

**Takumi in every drive mode:** leave **Change with SPORT / COMFORT / ECO PRO** off and pick Takumi, or, with it on, tap Takumi and answer **Every drive mode**. Set for one mode only, its dial can't move from one look to the next.

**Effects** on Calm also turns off the accelerating and braking effects. The turn signal effects have only their own switch.

**Leave BMW's bottom strip clear** takes away our lowest row and shows all of BMW's strip.

**Cover BMW's gear letter too**: normally BMW's own gear letter stays visible in the bottom row. On some cars BMW answers a covered gear letter with a black box over the right panel. If you see one, turn this off again. The seat belt and airbag lights are never covered.

### Map

| Setting | Choices | At first |
| --- | --- | --- |
| Phone map on the cluster (Maps on cluster) | On, Off | On |
| Takumi: the map shows by itself in | Comfort / Comfort and Eco Pro / Every drive mode | Comfort |
| BMW's own map in the rev counter | On, Off | Off |

Takumi doesn't show BMW's own map, only the phone's.

### Rev counter

| Setting | Choices | At first |
| --- | --- | --- |
| Rev counter ends at | 6000 rpm (most diesels) / 7000 rpm / 8000 rpm / 9000 rpm | 8000 rpm |
| Redline (shift light) | 4000 to 8500 rpm | 7000 rpm |
| Shift light (the rev counter turns red) | On, Off | On |
| Shift point before redline | 0 to 1000 rpm | 300 rpm |
| Shift lights | Count in, by how fast the revs climb / Fixed rpm band, as before | Count in, by how fast the revs climb |
| Cold-engine rev guard | On, Off | On |
| Rev counter response | Predictive with gear shifts / Predictive (ahead of the car's readings) / Quick / Instant (may flicker at idle) / Smooth (as BMW's) | Predictive with gear shifts |
| Gear display | From the gearbox (BMW's signal) / Quick (worked out from speed and revs) | From the gearbox (BMW's signal) |

**Cold-engine rev guard** brings the shift light earlier while the oil is cold. It doesn't limit the engine.

### Units and clock

| Setting | Choices | At first |
| --- | --- | --- |
| Units | mph, °F, psi / km/h, °C, bar / mph, °C, bar (UK) | km/h, °C, bar |
| Temperature | Match Units / °C / °F | Match Units |
| Pressure | Match Units / bar / psi | Match Units |
| Clock | 12-hour / 24-hour | 24-hour |
| Time zone (clock) | UTC-12 to UTC+14, or a region | Not set (UTC) |
| Fuel tank size | 30 to 110 L | 65 L |

### Cold start

| Setting | Choices | At first |
| --- | --- | --- |
| Cold start monitor | On, Off | On |
| Ready to drive at | 60 to 90 °C | 80 °C |
| Rev limit while cold | 2000 to 4500 rpm | 3500 rpm |

### Warnings

| Setting | Choices | At first |
| --- | --- | --- |
| Oil temperature warning on | On, Off | On |
| Coolant temperature warning on | On, Off | On |
| Oil pressure warning on | On, Off | Off |
| Rev limit warning on | On, Off | On |
| Overboost warning on | On, Off | Off |
| Low tyre pressure warning on | On, Off | On |
| Low battery voltage warning on | On, Off | On |
| Low fuel warning on | On, Off | On |
| Speed warning on | On, Off | Off |
| Ice warning on | On, Off | On |
| Hot intake air warning on | On, Off | Off |
| Break reminder on | On, Off | On |
| Oil temperature warning | 110 to 150 °C | 130 °C |
| Coolant temperature warning | 100 to 125 °C | 115 °C |
| Boost warning | 0.8 to 2.2 bar | 1.6 bar |
| Oil pressure warning under | 0.5 to 1.5 bar | 0.8 bar |
| Intake air warning | 50 to 90 °C | 70 °C |
| Tyre pressure warning under | 1.5 to 2.8 bar | 1.9 bar |
| Battery warning under | 11.0 to 12.6 V | 11.8 V |
| Fuel warning under | 5 to 25 % | 10 % |
| Speed warning over | 50 to 250 km/h | 120 km/h |
| Ice warning at | 1 to 5 °C | 3 °C |

### Checking

| Setting | Choices | At first |
| --- | --- | --- |
| Demo data | Auto (until the car sends data) / On / Off | Auto (until the car sends data) |
| Readings check (shows readings a second and the longest waits on the status line) | On, Off | Off |

## Something is wrong

Look at the status line on the app's page first.

| You see | Do this |
| --- | --- |
| "cluster-render is not installed or not running" | Install cluster-render in the Store and restart the head unit |
| "not supported on this car" | The head unit's software is too old for cluster-render, or not recognised by it |
| "paused: the car is off or switching on / off" | Normal. It comes back with the car |
| "drive mode not recognised" or "not seen yet" | Turn off **Change with SPORT / COMFORT / ECO PRO**, pick one theme, and report the text |
| BMW's gauges instead of the theme | Check that a theme is picked on the **Themes** page (for this drive mode too, if it changes with it), and that no other app draws the cluster |
| The theme goes away with a door open or a BMW warning | Normal. BMW's cluster takes the space for its message and gives it back afterwards |
| Moving numbers while parked, and "demo data" | The car sends no data yet. If it stays, report it |
| `--` instead of a number | The car doesn't send that reading |
| Wrong clock | Set **Time zone** |
| The phone map doesn't show | Start navigation on the phone. Then check **Status** in Maps on cluster: it must say **Patched**. Its [own help](https://github.com/robertnisipeanu/idrive-apps/tree/main/apps/robertn_waze_cluster#if-the-map-doesnt-show) goes further |
| BMW's own map doesn't show | In the car's settings, set **Instrument cluster > Central display area** to **Map view** |
| A black box over the right panel | Turn off **Cover BMW's gear letter too**. If it stays, turn on **Leave BMW's bottom strip clear** |
| Nothing happens with the turn signals | The car may not send them to the head unit. Send the log: its "turn signal" lines show what came |
| It is distracting | Turn off the turn signal and the accelerating effects, set **Effects** to Calm and **Japanese status word** to Still |

For logs, open **Settings → Logs** on the Store's phone page. Check them for private names before sharing.
