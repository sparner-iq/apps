# Car test list

For the first time on a car, and after bigger changes. **Do steps 1 to 5 parked.** Take a photo when something looks wrong, and note the model, engine and head-unit software version.

## Parked

1. **It draws.** Open the app. The status line says **Cluster on**. Note any "not drawn" or "refused" in it.
2. **BMW's lights stay visible.** Switch the ignition on and watch the warning lights come up. Open a door, and unbuckle the belt. Every BMW message must be readable. If one is covered, pick **Off (BMW's own cluster)** and report it.
3. **Start screen.** Switch the car off, wait until the cluster is dark, start again. The logo plays once, then the gauges appear.
4. **Warnings.** On the **Alerts** page, press **Show each warning**.
5. **Turning it off.** Pick **Off (BMW's own cluster)**. BMW's gauges must come back within a few seconds.

## Driving

Have a passenger look, not the driver.

| Check | Compare with | If it's wrong |
| --- | --- | --- |
| Speed, revs, gear | BMW's own cluster | Turn the theme off |
| Oil and coolant temperature, boost | BMW's Sport displays | Note the difference |
| Cold start bar and "ready to drive" | Oil temperature | Note both numbers |
| Power and torque | BMW's Sport displays | Note the engine: without the car's own torque share, the peaks in `app.json` are used, and those are an S58's |
| Fuel in percent | BMW's gauge | Set **Fuel tank size** |
| Four tyre pressures | iDrive's tyre page | Note both |
| Battery voltage | A meter at the battery | `--` means the engine unit didn't answer |
| Oil pressure, intake air | A diagnostic tool | `--` means the same |
| BC button turns the right panel's page | | Set **Right panel starts on** instead |
| Phone map in the rev counter | | See [the map doesn't show](guide.md#something-is-wrong) |
| BMW's own map in the rev counter | | Note what shows in the window |
| Drive modes change the design | | The status line names the mode it saw |

## Report

Write down for each check: works, wrong, or shows `--`. Then update the "State" column in [requirements.md](requirements.md).
