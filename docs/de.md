# OVO Energy

OVO Energy (Großbritannien): täglicher Strom- und Gasverbrauch samt Kosten.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store der externen Integrationen. Suchen Sie **OVO Energy** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie Ihren OVO-Energy-**Benutzernamen** (E-Mail) und das **Passwort** ein (wie bei my.ovoenergy.com). Die Kontonummer ist optional: leer lassen, um das erste Konto Ihres Logins zu verwenden. **Verbindung testen** prüft die Angaben. Das Aktualisierungsintervall beträgt standardmäßig 30 Minuten. Nur OVO-Energy-Kunden in Großbritannien (Land GB) können die Integration nutzen; sie arbeitet über die OVO-Cloud.

## Nutzung

Es werden zwei Geräte gefunden: **OVO electricity** und **OVO gas**. Jedes liefert den letzten Tagesverbrauch (kWh) und die Tageskosten (£). OVO veröffentlicht die Werte ein bis zwei Tage verspätet: angezeigt wird der letzte verfügbare Tag.

## Szenen und Dashboards

- Auslöser **Neue Verbrauchsdaten**: wird ausgelöst, wenn OVO einen neuen Tageswert veröffentlicht (Filter nach Energieträger; Variablen: fuel, consumption, cost, date). Kein Auslösen für den ersten Wert nach einem Neustart.
- Szenenaktion **OVO-Verbrauch aktualisieren**: liest OVO sofort; Ausgaben: kWh und Kosten für Strom und Gas sowie ob Daten eingegangen sind.
- Widget **OVO-Verbrauch**: Kacheln für Verbrauch und Kosten beider Energieträger und eine Schaltfläche zum Aktualisieren.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-ovo-energy/issues). Diese Integration steht in keiner Verbindung zu OVO Energy.
