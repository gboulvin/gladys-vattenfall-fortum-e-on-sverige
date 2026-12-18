# Vattenfall

Schwedische Strom-Spotpreise (Vattenfall, Fortum, E.ON Sverige und andere Spotverträge).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Vattenfall** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und wählen Sie Ihr **Preisgebiet** (SE1 Luleå, SE2 Sundsvall, SE3 Stockholm, SE4 Malmö: steht auf Ihrer Stromrechnung), die **Währung** (SEK oder EUR) und das Aktualisierungsintervall. Die Preise stammen aus den öffentlichen Nord-Pool-Day-Ahead-Daten von elprisetjustnu.se: kein Konto, kein API-Schlüssel. Die Schaltfläche **Preisanbieter testen** prüft die Verbindung. Der Dienst arbeitet nur online und deckt Schweden ab.

## Geräte

Das Gerät **Spotpreis** hat vier Sensoren: aktueller Preis, Durchschnitt, niedrigster und höchster Preis des Tages, in SEK/kWh (oder EUR/kWh). Es sind reine Spotpreise, ohne Marge Ihres Anbieters, Steuern und Netzentgelt. Fügen Sie das Gerät im Tab Erkennung hinzu.

## Szenen und Dashboards

**Auslöser**: _Spotpreis geändert_ (jeder neue 15-Minuten- oder Stundenzeitraum, Variablen `price` und `average`) und _Günstigster Zeitraum des Tages begonnen_, jeweils nach Gebiet filterbar.

**Aktionen**: _Spotpreise aktualisieren_ (Ausgaben `price`, `average_price`, `is_cheap`) und _Günstigsten Zeitraum finden_ (Dauer in Stunden; Ausgaben `found`, `start`, `starts_in_minutes`, `average_price`), um Spülmaschine oder Autoladung zum besten Zeitpunkt zu starten.

**Widget**: _Spotpreise_ zeigt den aktuellen Preis live, sein Niveau (günstig, normal, teuer), das Tagesmittel, den günstigsten und teuersten Zeitraum sowie eine Aktualisierungsschaltfläche.

## Verwendung

Nutzen Sie das Gerät in Dashboards, Diagrammen und Szenen, zum Beispiel „wenn der günstigste Zeitraum beginnt, den Warmwasserspeicher einschalten“.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-vattenfall-fortum-e-on-sverige/issues).
