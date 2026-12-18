# Vattenfall

Swedish electricity spot prices (Vattenfall, Fortum, E.ON Sverige and other spot contracts).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Vattenfall** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and pick your **bidding area** (SE1 Luleå, SE2 Sundsvall, SE3 Stockholm, SE4 Malmö: it is printed on your electricity bill), the **currency** (SEK or EUR) and the refresh interval. The prices come from the public Nord Pool day-ahead data published by elprisetjustnu.se: no account and no API key. The **Test the price provider** button checks the connection. The service is cloud-only and covers Sweden.

## Devices

The **Spot price** device has four sensors: current price, average, lowest and highest price of the day, in SEK/kWh (or EUR/kWh). Prices are the raw spot prices, without your supplier's margin, taxes or grid fee. Add the device from the Discovery tab.

## Scenes and dashboards

**Triggers**: _Spot price changed_ (each new 15-minute or hourly period, variables `price` and `average`) and _Cheapest period of the day started_, both filterable by area.

**Actions**: _Refresh spot prices_ (outputs `price`, `average_price`, `is_cheap`) and _Find the cheapest period_ (duration in hours; outputs `found`, `start`, `starts_in_minutes`, `average_price`), to start a dishwasher or a car charge at the best time.

**Widget**: _Spot prices_ shows the current price live, its level (cheap, normal, expensive), the daily average, the cheapest and the most expensive period, and a refresh button.

## Usage

Use the device in dashboards, charts and scenes, for example "when the cheapest period starts, switch on the water heater".

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-vattenfall-fortum-e-on-sverige/issues).
