// ISO alpha-2 country/area codes from UN M49 plus TW. XK is a separate user choice.
// https://unstats.un.org/unsd/methodology/m49/overview/
const codes =
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW".split(
    " ",
  );
const labels = new Intl.DisplayNames(["en"], { type: "region" });
const groups: Record<string, string> = {
  WORLD: "International",
  EUROPE: "Europe",
  INT: "Multi-country",
  EU: "European Union",
  XK: "Kosovo",
};
export const countryName = (code: string) => groups[code] ?? labels.of(code) ?? code;
export const countries = codes.sort((a, b) => countryName(a).localeCompare(countryName(b), "en"));
export const europe = new Set(
  "AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA XK CY TR EU".split(
    " ",
  ),
);
export function inArea(code: string, scope: string) {
  if (scope === "WORLD") return code !== "IN";
  if (scope === "EUROPE") return europe.has(code);
  return code === scope;
}
