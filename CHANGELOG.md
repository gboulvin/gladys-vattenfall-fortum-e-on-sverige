# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-19

### Added

- First version of the Vattenfall integration, created from the Gladys JavaScript template.
- Swedish spot electricity prices (areas SE1 to SE4, SEK or EUR) read from the public Nord Pool day-ahead data of elprisetjustnu.se: one _Spot price_ device with the current, average, lowest and highest price of the day.
- Scene triggers _Spot price changed_ and _Cheapest period of the day started_, scene actions _Refresh spot prices_ and _Find the cheapest period_, and a _Spot prices_ dashboard widget.
- Manifest `countries` (Sweden), cloud transport, and descriptions in English, French, German and Spanish; documentation in the four languages and a new cover image.

### Removed

- The template demo devices (weather station, plug, light, switch, motion sensor, camera) and the Open-Meteo example.

[Unreleased]: https://github.com/gboulvin/gladys-vattenfall-fortum-e-on-sverige/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-vattenfall-fortum-e-on-sverige/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-vattenfall-fortum-e-on-sverige/releases/tag/v1.1.0
