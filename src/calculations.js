import { z } from "zod";

const positive = z.number().positive();
const text = z.string().trim().min(1).max(120);

export const calculations = {
  archaeological_dating: {
    description: "Estimate the earliest possible date from a UK Registered Design number, a backstamp, a lozenge class or an assay office plus letter. An estimate cannot authenticate an object.",
    inputSchema: z.strictObject({
      rd_number: z.int().positive().optional().describe("UK Registered Design number from 1884 onward. Enter digits only, without the Rd prefix."),
      backstamp: text.optional().describe("Country of origin wording on the object, such as Made in England."),
      lozenge_class: z.enum(["I", "II", "III", "IV"]).optional().describe("Roman numeral in the Victorian registration diamond. Use I, II, III or IV."),
      hallmark_office: text.optional().describe("British assay office, such as London. Supply the date letter too."),
      letter: z.string().trim().regex(/^[a-zA-Z]$/).optional().describe("Single date letter stamped beside the hallmark. Requires hallmark_office."),
    }).refine(a => !!(a.rd_number || a.backstamp || a.lozenge_class || a.hallmark_office),
      "Supply at least one dating clue").refine(a => Boolean(a.hallmark_office) === Boolean(a.letter),
      "Provide both hallmark_office and letter"),
  },
  bullion_melt: {
    description: "Calculate fine metal content and melt value using a caller-supplied spot price.",
    inputSchema: z.strictObject({
      weight_g: positive.describe("Total mass of the alloy in grams before accounting for purity."),
      karat: positive.max(24).optional().describe("Gold purity in karats, such as 18 for 18K. Takes precedence over purity_pct."),
      purity_pct: positive.max(100).optional().describe("Fine metal percentage, such as 92.5 for sterling silver. Omitting both purity fields assumes pure metal."),
      spot_per_oz: positive.describe("Spot price of the pure metal in USD per troy ounce. Supply your own price."),
      metal: z.enum(["gold", "silver", "platinum", "palladium"]).optional().describe("Metal being valued. This field does not set the price or purity."),
    }),
  },
  specific_gravity: {
    description: "Estimate specific gravity from air and submerged weights in grams and suggest possible alloy matches.",
    inputSchema: z.strictObject({
      weight_air: positive.describe("Weight of the dry sample in air, in grams."),
      weight_water: positive.describe("Apparent weight in grams while fully submerged in water. Must be below weight_air."),
    }).refine(a => a.weight_water < a.weight_air, "Submerged weight must be lower than weight in air"),
  },
  watch_beat_math: {
    description: "Convert a mechanical watch beat rate to frequency and ticks per second.",
    inputSchema: z.strictObject({
      bph: z.int().positive().describe("Mechanical movement beat rate in beats per hour, such as 28800."),
      lift_angle: positive.optional().describe("Movement lift angle in degrees. Defaults to 52."),
      rate_sec_day: z.number().optional().describe("Daily drift in seconds. Use positive for fast and negative for slow. Defaults to zero."),
    }),
  },
  beam_deflection: {
    description: "Estimate midspan deflection of a simply supported beam under a uniform line load. For educational use.",
    inputSchema: z.strictObject({
      load_n: positive.describe("Uniform line load in N/m. Divide total newtons by length in meters first."),
      length_m: positive.describe("Span between the two supports in meters."),
      elasticity_gpa: positive.describe("Young's modulus of the beam material in gigapascals (GPa)."),
      inertia_cm4: positive.describe("Second moment of area about the bending axis in centimeters to the fourth power (cm⁴)."),
    }),
  },
  fossil_age_overlap: {
    description: "Find the overlapping age range of index fossil taxa in millions of years.",
    inputSchema: z.strictObject({
      taxa: z.string().trim().max(500).refine(value => value.split(",").filter(t => t.trim()).length >= 2,
        "Enter two or more comma-separated fossil names").describe("At least two comma-separated fossil names, such as Scaphites,Belemnitella."),
    }),
  },
};

export async function calculate(action, args, read) {
  const params = new URLSearchParams({ action, ...args });
  const data = JSON.parse(await read("api/v1/calculate.php?" + params));
  if (data?.status !== "success" || data.action !== action || data.results == null) {
    throw new Error("GemsMakers could not calculate this result. Check the inputs.");
  }
  return data;
}
