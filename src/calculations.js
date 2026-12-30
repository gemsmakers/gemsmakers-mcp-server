import { z } from "zod";

const positive = z.number().positive();
const text = z.string().trim().min(1).max(120);

export const calculations = {
  archaeological_dating: {
    description: "Estimate the earliest possible date from a UK Registered Design number, a backstamp, a lozenge class or an assay office plus letter. An estimate cannot authenticate an object.",
    inputSchema: z.strictObject({
      rd_number: z.int().positive().optional().describe("UK Registered Design number from the 1884+ sequence"),
      backstamp: text.optional().describe("Country mark such as Made in England"),
      lozenge_class: z.enum(["I", "II", "III", "IV"]).optional(),
      hallmark_office: text.optional().describe("British assay office, paired with letter"),
      letter: z.string().trim().regex(/^[a-zA-Z]$/).optional(),
    }).refine(a => !!(a.rd_number || a.backstamp || a.lozenge_class || a.hallmark_office),
      "Supply at least one dating clue").refine(a => Boolean(a.hallmark_office) === Boolean(a.letter),
      "Provide both hallmark_office and letter"),
  },
  bullion_melt: {
    description: "Calculate fine metal content and melt value using a caller-supplied spot price.",
    inputSchema: z.strictObject({
      weight_g: positive,
      karat: positive.max(24).optional(),
      purity_pct: z.number().min(0).max(100).optional(),
      spot_per_oz: z.number().nonnegative().describe("USD per troy ounce"),
      metal: z.enum(["gold", "silver", "platinum", "palladium"]).optional(),
    }),
  },
  specific_gravity: {
    description: "Estimate specific gravity from air and submerged weights in grams and suggest possible alloy matches.",
    inputSchema: z.strictObject({
      weight_air: positive, weight_water: z.number(),
    }).refine(a => a.weight_water < a.weight_air, "Submerged weight must be lower than weight in air"),
  },
  watch_beat_math: {
    description: "Convert a mechanical watch beat rate to frequency and ticks per second.",
    inputSchema: z.strictObject({
      bph: z.int().positive().describe("Beats per hour"),
      lift_angle: positive.optional().describe("Degrees"),
      rate_sec_day: z.number().optional().describe("Seconds gained or lost per day"),
    }),
  },
  beam_deflection: {
    description: "Estimate midspan deflection of a simply supported beam under a uniform line load. For educational use.",
    inputSchema: z.strictObject({
      load_n: positive.describe("Uniform line load in N/m. Divide total newtons by length in meters first."),
      length_m: positive, elasticity_gpa: positive, inertia_cm4: positive,
    }),
  },
  fossil_age_overlap: {
    description: "Find the overlapping age range of index fossil taxa in millions of years.",
    inputSchema: z.strictObject({
      taxa: z.string().trim().max(500).refine(value => value.split(",").filter(t => t.trim()).length >= 2,
        "Enter two or more comma-separated fossil names").describe("Comma-separated names, e.g. Scaphites,Belemnitella"),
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
