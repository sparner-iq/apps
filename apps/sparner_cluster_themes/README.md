# Sparner Cluster Themes

![Start screen](../../docs/images/splash.png)

Redraws the whole iDrive 7 instrument cluster. The first set is four Evangelion-inspired designs. Unofficial fan work, with no artwork, logos or fonts from the series.

**An early version: 0.3.0 ran on one car, 0.4.0 only in the simulator so far. Try it parked first, and check that BMW's warning lights stay visible.**

After installing, BMW's own cluster stays until you pick a theme on the **Themes** page.

| MAGI | Unit-01 |
| --- | --- |
| ![MAGI](../../docs/images/magi.png) | ![Unit-01](../../docs/images/unit01.png) |
| **Unit-00** | **Unit-02** |
| ![Unit-00](../../docs/images/unit00.png) | ![Unit-02](../../docs/images/unit02.png) |

## What it shows

- **Left:** speed, fuel, range, clock, trip distance, power, torque and the four tyre pressures.
- **Middle:** rev counter with the gear, or the map with the gear at its foot.
- **Right:** the status word and three readings. The BC button on the left stalk turns the page: oil, water, boost; intake air, oil pressure, battery; cornering, acceleration, 0-100. BMW's own display still reacts to the button too.
- **Top middle:** left empty for the driver camera some cars have there.
- **Below:** outside temperature, battery voltage, average speed.

A reading the car doesn't send shows `--`.

The theme fills the whole display. In BMW's bottom strip only its gear letter and its seat belt and airbag lights stay visible.

## It reacts to the drive

![Hazard lights](../../docs/images/hazard.png)

- **Turn signals:** amber cells run out from the rev counter on that side, and the panel's frame flashes.
- **Hazards:** the same on both sides, with 非常点滅 as the status word.
- **Accelerating:** the rev counter glows and lines rush outwards, with 全力出撃 when you push hard.
- **Braking:** the lines run back in the warning colour.

The turn signal effects and the driving effects each have a switch. **Effects: Calm** turns the driving effects off too.

## Map

![Map](../../docs/images/map.png)

- **Phone map:** install Maps on cluster (0.14.5 or newer) from `robertnisipeanu/idrive-apps`. Its CarPlay or Android Auto map then shows inside the rev counter. Its turn card needs 0.20.0. The map in these pictures is a made-up one from the simulator.
- **BMW's own map:** set the cluster's central display area to Map view, then turn on **BMW's own map in the rev counter**.

## Cold start

![Cold start](../../docs/images/cold.png)

暖機運転 shows the oil temperature against the target, with a bar that fills up. Going over 3500 rpm before then shows 回転注意. At 80 °C oil and 70 °C coolant, 準備完了 "ready to drive" shows in green for 10 seconds. The oil target and the rev limit can be changed.

## Warnings

Each has its own switch on the **Alerts** page, and most have a limit you can change. **Show each warning** plays them all while parked.

| Warning | Starts at | On at first |
| --- | --- | --- |
| Oil hot | 130 °C | yes |
| Coolant hot | 115 °C | yes |
| Rev limit | the redline | yes |
| Tyre pressure low | 1.9 bar | yes |
| Battery voltage low | 11.8 V | yes |
| Fuel low | 10 % | yes |
| Ice risk | 3 °C outside | yes |
| Break | 2 hours of driving | yes |
| Oil pressure low | 0.8 bar | no |
| Overboost | 1.6 bar | no |
| Speed over | 120 km/h | no |
| Intake air hot | 70 °C | no |

There are none for doors, seat belts or the handbrake: we know of no iDrive 7 signal for them. BMW shows its own. Our warnings are an extra, not a replacement.

## The status word

With no warning, it follows the drive mode: 通常運転 normal operation (Comfort), 戦闘配置 battle stations (Sport), 節電運転 power saving (Eco Pro), 出撃準備 sortie standby (P), 後方注意 watch behind (R), 同期解除 sync released (N). It fades slowly and never blinks. **Japanese status word: Still** stops the movement.

## Install and settings

See the [user guide](../../docs/guide.md) and the [requirements](../../docs/requirements.md). In short: install **cluster-render** from `robertnisipeanu/idrive-apps`, then this app from `sparner-iq/apps`, and set any other cluster app to **Off**.
