import { KeyAction } from "@elgato/streamdeck";
import type { JsonObject } from "@elgato/utils";

/**
 * Interface for all actions supported by this plugin
 */
export interface Controller {
  type: string;
  action: KeyAction<JsonObject>;
  reset(): void;
  refreshDisplay(): void;
}
