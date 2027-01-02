import EventEmitter from "events";

export type PressureTrend = "RISING" | "FALLING";

/**
 * The length of time in ms after which a pressure trend is no longer shown.
 */
export const PRESSURE_TREND_DURATION = 1000 * 60 * 15; // 15 minutes

interface StationPressure {
  metar: string;
  pressure: number;
  trend?: PressureTrend;
  expiryTimer?: NodeJS.Timeout;
}

/**
 * Tracks whether the pressure of a station rose or fell with its latest METAR. The stations are
 * tracked independently of the actions so the trend isn't lost when the Stream Deck page changes.
 * Emits a trendExpired event with the station name when a trend is no longer current.
 */
export class PressureTrendManager extends EventEmitter {
  private static instance: PressureTrendManager | null = null;
  private stations = new Map<string, StationPressure>();

  /**
   * Provides access to the PressureTrendManager instance.
   * @returns The instance of PressureTrendManager
   */
  public static getInstance(): PressureTrendManager {
    PressureTrendManager.instance ??= new PressureTrendManager();
    return PressureTrendManager.instance;
  }

  /**
   * Updates the trend of a station. vATIS repeatedly sends the same METAR, so the trend only
   * changes with a new one: It is removed if the pressure is the same as in the previous METAR.
   * @param station The station name
   * @param metar The raw METAR
   * @param pressure The pressure from the METAR
   */
  public update(station?: string, metar?: string, pressure?: number) {
    if (!station || !metar || pressure === undefined) {
      return;
    }

    const key = station.toUpperCase();
    const previous = this.stations.get(key);

    if (previous?.metar === metar) {
      return;
    }

    clearTimeout(previous?.expiryTimer);

    const current: StationPressure = { metar, pressure };
    this.stations.set(key, current);

    if (!previous || previous.pressure === pressure) {
      return;
    }

    current.trend = pressure > previous.pressure ? "RISING" : "FALLING";
    current.expiryTimer = setTimeout(() => {
      current.trend = undefined;
      this.emit("trendExpired", key);
    }, PRESSURE_TREND_DURATION);
  }

  /**
   * Gets the current trend of a station.
   * @param station The station name
   * @returns The trend or undefined if the pressure didn't change recently
   */
  public getTrend(station?: string): PressureTrend | undefined {
    return station
      ? this.stations.get(station.toUpperCase())?.trend
      : undefined;
  }

  /**
   * Removes all tracked stations.
   */
  public reset() {
    this.stations.forEach((entry) => {
      clearTimeout(entry.expiryTimer);
    });
    this.stations.clear();
  }
}

const pressureTrendManagerInstance = PressureTrendManager.getInstance();
export default pressureTrendManagerInstance;
