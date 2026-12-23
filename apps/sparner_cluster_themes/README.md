# Sparner Cluster Themes

Redraws the whole iDrive 7 instrument cluster. The first set is four Evangelion-inspired designs. Unofficial fan work, with no artwork, logos or fonts from the series.

**Version 0.1.0 has only run in the simulator. Try it parked first, and check that BMW's warning lights stay visible.**

| MAGI (Comfort) | Unit-01 (Sport) |
| --- | --- |
| ![MAGI](../../docs/images/magi.png) | ![Unit-01](../../docs/images/unit01.png) |
| **Unit-00 (Eco Pro)** | **Unit-02** |
| ![Unit-00](../../docs/images/unit00.png) | ![Unit-02](../../docs/images/unit02.png) |

## The status word

| Word | Shown |
| --- | --- |
| 通常運転 normal operation | Comfort |
| 戦闘配置 battle stations | Sport |
| 節電運転 power saving | Eco Pro |
| 出撃準備 sortie standby | P |
| 後方注意 watch behind | R |
| 同期解除 sync released | N |
| 暖機運転 engine warming up | Oil under 60 °C |
| 活動限界 activity limit | Under 10 % fuel |
| 温度異常 temperature alert | Oil or coolant over its warning limit |

It fades slowly and never blinks. A temperature alert pulses softly twice, then settles. **Japanese status word: Still** stops the movement.

シンクロ率 (synchro rate) is the engine's torque as a share of its peak.

## Settings worth checking

- **Rev counter ends at:** 6000, 7000, 8000 or 9000 rpm. Set **Redline** to match the engine.
- **Fuel tank size:** used for the fuel percentage.
- **Units** start as km/h, °C and bar.

## Install

1. In the MGU Store, install **cluster-render** from `robertnisipeanu/idrive-apps`.
2. Add `sparner-iq/apps` as a source and install Sparner Cluster Themes.
3. If Cluster Themes is installed too, set it to **Off**: only one app can draw the cluster at a time.
