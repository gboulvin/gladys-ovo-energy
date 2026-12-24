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

## [1.1.0] - 2026-12-13

### Added

- OVO Energy cloud client (login, account, daily usage) and two devices, OVO electricity and OVO gas, with the last daily consumption (kWh) and cost (£).
- `new_usage_data` scene trigger, `refresh_usage` scene action and `usage_summary` dashboard widget.
- `test_connection` configuration action; manifest texts in English, French, German and Spanish; UK only (`countries: GB`), cloud transport.

### Fixed

- Manifest: the `username` and `account_id` configuration fields use the `string` type (`text` is not a valid `config_schema` type), which the store requires.
- Cover image drawn for the integration.

### Removed

- The template's demo devices, weather driver, scene trigger, action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-ovo-energy/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-ovo-energy/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-ovo-energy/releases/tag/v1.1.0
