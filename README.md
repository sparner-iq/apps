# Sparner apps for BMW iDrive 7

Our apps for BMW iDrive 7 head units (MGU), installed through the [MGU Store](https://github.com/robertnisipeanu/mgu-store).

No apps are published here yet. The first planned one is a set of custom instrument cluster themes.

## Layout

| Folder | What goes in it |
| --- | --- |
| `apps/<id>/` | One folder per app, with its own README |

Each app needs an id of its own that no other Store source uses, such as `sparner_<name>`.

## Code from other projects

Code brought in from another project keeps its licence and credits its authors in the app's `NOTICE` file.

BMW's `oap-sdk` must never be committed here. The head unit supplies its own copy when it builds an app.
