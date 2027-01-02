import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getIcaoConditions,
  type IcaoConditions,
} from "../src/utils/icaoConditions.ts";

const cases: [string, string | undefined, IcaoConditions][] = [
  // VMC
  ["CAVOK", "EDDH 250220Z AUTO 17007KT CAVOK 07/05 Q1003 NOSIG", "VMC"],
  ["VMC limits", "EDDF 081420Z 25005KT 5000 BKN015 10/08 Q1013", "VMC"],
  ["no ceiling", "EDDF 081420Z 25005KT 9999 FEW005 SCT010", "VMC"],
  ["NCD", "EDDF 081420Z AUTO 25005KT 9999 NCD 04/02 Q1023", "VMC"],
  ["visibility with NDV", "EDDF 081420Z AUTO 25005KT 9999NDV NSC", "VMC"],
  ["snow in VMC", "EDDM 121250Z 13003KT 9999 SN BKN020", "VMC"],
  ["TCU without height", "EDDF 081420Z 25005KT 9999 BKN///TCU", "VMC"],

  // IMC, RRS possible
  ["below VMC ceiling", "EDDF 081420Z 25005KT 9999 BKN014", "IMC_RRS"],
  ["RRS limits", "EDDF 081420Z 25005KT 5000 OVC010", "IMC_RRS"],
  ["rain", "EDDF 081420Z 25005KT 6000 -SHRA BKN012", "IMC_RRS"],
  ["recent snow", "EDDF 081420Z 25005KT 6000 BKN012 RESN", "IMC_RRS"],

  // IMC, RRS not possible
  ["ceiling below RRS limit", "EDDF 081420Z 25005KT 9999 BKN009", "IMC"],
  ["visibility below limit", "EDDF 081420Z 25005KT 4900 NSC", "IMC"],
  ["light snow", "EDDF 081420Z 25005KT 6000 -SN BKN012", "IMC"],
  ["snow grains", "EDDF 081420Z 25005KT 6000 SG BKN012", "IMC"],
  ["ice pellets", "EDDF 081420Z 25005KT 6000 RAPL BKN012", "IMC"],
  ["hail", "EDDF 081420Z 25005KT 6000 +TSGR BKN012", "IMC"],
  ["small hail", "EDDF 081420Z 25005KT 6000 SHGS BKN012", "IMC"],
  ["ceiling at 200 ft", "EDDF 081420Z 25005KT 3000 OVC002", "IMC"],
  ["VV at 200 ft", "EDDF 081420Z 25005KT 0800 FG VV002", "IMC"],
  ["low visibility, no RVR", "EDDF 081420Z 25005KT 0300 FG NSC", "IMC"],
  ["RVR above limit", "EDDF 081420Z 25005KT 0800 R25L/0650U NSC", "IMC"],

  // LVO
  ["ceiling below 200 ft", "EDDF 081420Z 25005KT 3000 OVC001", "LVO"],
  ["VV below 200 ft", "EDDF 081420Z 25005KT 0800 FG VV001", "LVO"],
  ["VV not measurable", "EDDF 081420Z 25005KT 0800 FG VV///", "LVO"],
  ["RVR at limit", "EDDF 081420Z 25005KT 0800 R25L/0600N NSC", "LVO"],
  ["lowest RVR", "EDDF 081420Z 0800 R25L/P2000N R25R/0550D NSC", "LVO"],
  ["varying RVR", "EDDF 081420Z 0800 R26L/0400V0800D NSC", "LVO"],
  ["RVR without clouds", "EDDF 081420Z 0200 R25L/M0050 FG", "LVO"],
  ["RVR in feet", "KSEA 081420Z 1/4SM R16L/1800FT FG OVC003", "LVO"],

  // Groups that must not be misread
  ["RVR in feet above limit", "EDDF 081420Z 9999 R16L/2000FT/U NSC", "VMC"],
  ["RVR unavailable", "EDDF 081420Z 9999 R26L///// NSC", "VMC"],
  ["runway state", "EDDF 081420Z 9999 NSC R24/190055", "VMC"],
  ["trend", "EDDF 081420Z CAVOK TEMPO 0200 FG VV001", "VMC"],
  ["station like weather", "SNSG 081420Z 25005KT 6000 BKN012", "IMC_RRS"],
  ["lower case", " metar eddf 081420z cavok= ", "VMC"],

  // Not assessable
  ["missing", undefined, "UNKNOWN"],
  ["empty", "", "UNKNOWN"],
  ["no clouds", "EDDF 081420Z 25005KT 9999 04/02", "UNKNOWN"],
  ["no visibility", "EDDF 081420Z 25005KT BKN020", "UNKNOWN"],
  ["unknown ceiling", "EDDF 081420Z 25005KT 9999 BKN///", "UNKNOWN"],
  ["statute miles", "KSEA 081420Z 25005KT 10SM CLR", "UNKNOWN"],
];

for (const [name, metar, expected] of cases) {
  test(`${expected}: ${name}`, () => {
    assert.equal(getIcaoConditions(metar), expected);
  });
}
