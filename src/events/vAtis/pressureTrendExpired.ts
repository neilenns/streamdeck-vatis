import actionManager from "@managers/action";

/**
 * Called when the pressure trend of a station is no longer current. Refreshes the
 * ATIS letter actions so the trend is removed.
 * @param station The station name
 */
export const handlePressureTrendExpired = (station: string) => {
  actionManager
    .getAtisLetterControllers()
    .filter((entry) => entry.station?.toUpperCase() === station)
    .forEach((entry) => {
      entry.refreshDisplay();
    });
};
