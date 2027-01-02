import actionManager from "@managers/action";
import pressureTrendManager from "@managers/pressureTrend";

export const handleDisconnected = () => {
  pressureTrendManager.reset();
  actionManager.resetAll();
};
