# OVO Energy

OVO Energy supplier (UK): daily electricity and gas consumption and costs.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **OVO Energy** and click **Install**. Wait for the container to start.

## Configuration

Open the **Configuration** tab and fill in your OVO Energy **username** (email) and **password** (the ones of my.ovoenergy.com). The account number is optional: leave it empty to use the first account of your login. Use **Test the connection** to check. The refresh interval defaults to 30 minutes. Only customers of OVO Energy in the UK (country GB) can use this integration; it works through the OVO cloud.

## Usage

Two devices are discovered: **OVO electricity** and **OVO gas**. Each has the last daily consumption (kWh) and the daily cost (£). OVO publishes daily figures with a delay of a day or two: the values are those of the last day available.

## Scenes and dashboards

- Trigger **New usage data**: fires when OVO publishes a new daily reading (filter by fuel; variables: fuel, consumption, cost, date). It does not fire for the first reading after a restart.
- Scene action **Refresh OVO usage**: reads OVO now; outputs: electricity and gas kWh and cost, and whether data was received.
- Widget **OVO usage**: consumption and cost tiles for both fuels and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-ovo-energy/issues). This integration is not affiliated with OVO Energy.
