import { Atis } from "@interfaces/messages";
import actionManager from "@managers/action";
import pressureTrendManager from "@managers/pressureTrend";

/**
 * Receives the state for a single station from TrackAudio and updates the appropriate
 * Stream Deck action with the new data.
 */
export const handleAtisUpdate = (data: Atis) => {
  const { station, metar, pressure } = data.value;

  pressureTrendManager.update(station, metar, pressure?.actualValue);
  actionManager.updateAtisLetter(data);
};
