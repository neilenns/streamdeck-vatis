/**
 * Weather conditions for ICAO stations, from most to least restrictive:
 * - LVO: Low visibility operations
 * - IMC: Instrument conditions, reduced runway separation (RRS) not possible
 * - IMC_RRS: Instrument conditions, weather permits RRS
 * - VMC: Visual conditions
 * - UNKNOWN: The conditions couldn't be determined
 */
export type IcaoConditions = "LVO" | "IMC" | "IMC_RRS" | "VMC" | "UNKNOWN";

/**
 * LVO applies with a ceiling below 200 ft or an RVR of 600 m or less. The RVR limit is the one used in
 * Germany. ICAO leaves the exact value to the local authority.
 * See https://knowledgebase.vatsim-germany.org/books/practical-procedures/page/low-visibility-operations-lvo.
 */
const LVO_CEILING_FEET = 200;
const LVO_RVR_METERS = 600;

/**
 * VMC minimums for a control zone, from SERA.5005(b).
 */
const VMC_CEILING_FEET = 1500;
const VMC_VISIBILITY_METERS = 5000;

/**
 * RRS minimums, from ICAO Doc 4444 section 7.11.6. The tailwind limit isn't checked since vATIS
 * doesn't provide the active runways.
 */
const RRS_CEILING_FEET = 1000;
const RRS_VISIBILITY_METERS = 5000;

const METERS_PER_FOOT = 0.3048;

const OBSERVATION_TIME = /^\d{6}Z$/;
const TREND_OR_REMARKS = /^(BECMG|TEMPO|NOSIG|RMK)$/;
const VISIBILITY = /^(\d{4})(NDV)?$/;
const NO_CEILING = /^(NCD|NSC|SKC|CLR)$/;
const CLOUDS = /^(FEW|SCT|BKN|OVC|VV)(\d{3}|\/{3})(.*)$/;
const RVR = /^R\d{2}[LCR]?\/[PM]?(\d{4})(?:V[PM]?(\d{4}))?(FT)?\/?[UDN]?$/;
const WEATHER =
  /^[-+]?(?:VC)?(?:MI|BC|PR|DR|BL|SH|TS|FZ)?((?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PO|SQ|FC|SS|DS)+)$/;

/**
 * Precipitation that impairs the braking action and therefore rules out RRS.
 */
const BRAKING_IMPAIRED = /^(?:..)*(?:SN|SG|PL|GR|GS)/;

/**
 * Gets the groups of a METAR that describe the current weather, without the station, trend and remarks.
 */
function getCurrentWeatherGroups(metar: string): string[] {
  const groups = metar.toUpperCase().replace(/=\s*$/, "").trim().split(/\s+/);

  // A station identifier can look like a weather group, so skip everything up to the time.
  const start = groups.findIndex((group) => OBSERVATION_TIME.test(group)) + 1;
  const end = groups.findIndex((group) => TREND_OR_REMARKS.test(group));

  return groups.slice(start, end === -1 ? undefined : end);
}

/**
 * Determines the ICAO weather conditions from a METAR.
 * @param metar The raw METAR.
 * @returns The conditions, or UNKNOWN if visibility or clouds can't be determined.
 */
export function getIcaoConditions(metar?: string): IcaoConditions {
  let visibility: number | undefined;
  let ceiling = Infinity;
  let rvr = Infinity;
  let hasCloudInfo = false;
  let isCeilingUnknown = false;
  let isBrakingImpaired = false;

  for (const group of getCurrentWeatherGroups(metar ?? "")) {
    if (group === "CAVOK") {
      visibility ??= 9999;
      hasCloudInfo = true;
      continue;
    }

    if (NO_CEILING.test(group)) {
      hasCloudInfo = true;
      continue;
    }

    const visibilityMatch = VISIBILITY.exec(group);
    if (visibilityMatch) {
      // Only the first value is the prevailing visibility.
      visibility ??= Number(visibilityMatch[1]);
      continue;
    }

    const cloudMatch = CLOUDS.exec(group);
    if (cloudMatch) {
      const [, amount, height, type] = cloudMatch;
      hasCloudInfo = true;

      if (amount === "FEW" || amount === "SCT") {
        continue;
      }

      if (height !== "///") {
        ceiling = Math.min(ceiling, Number(height) * 100);
      } else if (amount === "VV") {
        // The vertical visibility is too low to be measured.
        ceiling = 0;
      } else if (type !== "CB" && type !== "TCU") {
        // CB and TCU without a height are assumed to be above the VMC minimum.
        isCeilingUnknown = true;
      }
      continue;
    }

    const rvrMatch = RVR.exec(group);
    if (rvrMatch) {
      const [, first, second, feet] = rvrMatch as (string | undefined)[];
      const lowest = Math.min(Number(first), Number(second ?? first));
      rvr = Math.min(rvr, feet ? lowest * METERS_PER_FOOT : lowest);
      continue;
    }

    const weatherMatch = WEATHER.exec(group);
    if (weatherMatch && BRAKING_IMPAIRED.test(weatherMatch[1])) {
      isBrakingImpaired = true;
    }
  }

  // Either value is sufficient for LVO, even if the rest of the METAR is incomplete.
  if (ceiling < LVO_CEILING_FEET || rvr <= LVO_RVR_METERS) {
    return "LVO";
  }

  if (visibility === undefined || !hasCloudInfo || isCeilingUnknown) {
    return "UNKNOWN";
  }

  if (ceiling >= VMC_CEILING_FEET && visibility >= VMC_VISIBILITY_METERS) {
    return "VMC";
  }

  if (
    ceiling >= RRS_CEILING_FEET &&
    visibility >= RRS_VISIBILITY_METERS &&
    !isBrakingImpaired
  ) {
    return "IMC_RRS";
  }

  return "IMC";
}
