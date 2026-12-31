import type { Kit } from "./exercises";
import type { Question } from "./papers";

export function technical(k: Kit): Question[] {
  const {
    e,
    a,
    b,
    c,
    x,
    calc,
    circuit,
    energy,
    waves,
    scale,
    chem,
    atoms,
    derivative,
    integral,
    biology,
    ecology,
    rate,
    time,
    stats,
    probability,
    average,
    evidence,
    logic,
    linear,
    ratio,
    sequence,
    quad,
    geometry,
  } = k;
  const force = calc(
    "Mechanics",
    `A cart of mass ${a} kg changes speed by ${x} m/s in ${b} seconds under a constant net force. Find the force magnitude.`,
    a * a,
    `Divide the speed change by the interval to obtain ${a} m/s². Multiply by the mass, ${a} kg, to find the net force. This assumes straight-line motion in one direction.`,
    "N",
  );
  const torque = calc(
    "Torque",
    `A perpendicular force of ${b * 10} N acts ${a * 10} cm from a shaft. Find the moment about the shaft.`,
    x,
    `Convert the arm to ${a / 10} metres. The force is perpendicular, so its entire magnitude contributes. Multiply ${b * 10} by ${a / 10} to obtain ${x} N m.`,
    "N m",
  );
  const stress = calc(
    "Materials",
    `A tie with cross-section ${a} mm² carries ${x} N in tension. Find its average normal stress.`,
    b,
    `Divide axial load by cross-sectional area. The quotient ${x}/${a} is ${b} N/mm². Each N/mm² equals one MPa, with no further multiplier.`,
    "MPa",
  );
  const flow = calc(
    "Continuity",
    `Water passes through a ${a * 100} cm² opening at a uniform ${c} m/s, normal to it. Find the flow in litres per second.`,
    a * c * 10,
    `Divide the area by 10,000 to express it in square metres. Multiply by ${c} m/s for volume per second, then multiply by 1,000 to convert cubic metres to litres.`,
    "L/s",
  );
  const head = calc(
    "Hydrostatics",
    `A gauge sits ${b} m below a freshwater surface. Take density as 1,000 kg/m³ and gravity as 10 m/s². Find the gauge pressure.`,
    b * 10,
    `Multiply density by gravity and depth to get ${b * 10000} Pa. Divide by 1,000 for kPa. Atmospheric pressure is excluded because the reading is gauge pressure.`,
    "kPa",
  );
  const heat = calc(
    "Heat balance",
    `A ${a} kg solid with specific heat ${c} kJ/(kg K) warms by ${b} K. How much energy is absorbed without a phase change?`,
    x * c,
    `Use heat = mass × specific heat × temperature rise. Heat capacity is ${a * c} kJ/K for the whole sample. Multiply by ${b} K to get ${x * c} kJ.`,
    "kJ",
  );
  const signal = calc(
    "Sampling",
    `A signal contains frequencies up to ${b} kHz. What is the theoretical Nyquist rate for uniform baseband sampling?`,
    2 * b,
    `The spectral copies must be separated by twice the highest frequency. Double ${b} to get ${2 * b} thousand samples per second. Practical filters require additional margin.`,
    "kHz",
  );
  const sensor = calc(
    "Calibration",
    `A linear sensor reads ${a} mV at zero displacement and ${a + x} mV at ${b} mm. What is its output at ${c} mm?`,
    a + a * c,
    `Subtract the offset to obtain a span of ${x} mV. Divide by ${b} mm for sensitivity ${a} mV/mm. At ${c} mm add the offset back after multiplying.`,
    "mV",
  );
  const parallel = calc(
    "Networks",
    `Two resistors of ${3 * a} and ${6 * a} ohms are connected in parallel. Find the equivalent resistance.`,
    2 * a,
    `Use the product divided by the sum. This gives ${18 * a * a} / ${9 * a} = ${2 * a} ohms. The result must be below the smaller branch resistance.`,
    "ohm",
  );
  const production = calc(
    "Process yield",
    `A line makes ${b * 100} parts. Exactly ${a}% fail inspection. How many conforming parts remain?`,
    b * (100 - a),
    `Each hundred contains ${100 - a} conforming parts. There are ${b} hundreds, giving ${b * (100 - a)} good parts. Rejected parts number ${x}, which checks the total.`,
  );
  const mass = calc(
    "Mass balance",
    `A ${b * 100} kg stream contains ${a}% inert solids by mass. Only water evaporates. What mass remains at twice the original solids fraction?`,
    b * 50,
    `The nonvolatile mass is ${x} kg at both ends. At ${a * 2}% by mass the total must be ${x} × 100 / ${2 * a} = ${50 * b} kg. Concentration doubles as total mass halves.`,
    "kg",
  );
  const slope = calc(
    "Surveying",
    `A survey line rises ${a * b} metres over ${b * 100} horizontal metres. Calculate grade as a percentage.`,
    a,
    `Use vertical change divided by horizontal projection, not slope distance. Multiply ${x}/${b * 100} by 100. Cancelling the common factor gives ${a} percent.`,
    "%",
  );
  const map = calc(
    "Spatial data",
    `A square raster pixel is ${a} metres on each side. A parcel covers ${b} whole pixels. What area do they represent?`,
    a * x,
    `A pixel covers ${a * a} m². Multiply by ${b} cells to get ${a * x} m². Multiplying the count by the side alone has units of distance.`,
    "m²",
  );
  const logicBits = calc(
    "Digital systems",
    `A memory has ${a} independent binary address lines and ${c} bytes per address. What is its capacity in bytes?`,
    2 ** a * c,
    `Each line doubles the address space. The ${a} lines yield ${2 ** a} distinct addresses. Multiply by ${c} bytes per address, keeping bytes separate from bits.`,
  );
  const coding = calc(
    "Algorithms",
    `For i from 1 through ${b}, a loop appends exactly i items to an empty list. Find the final length.`,
    (b * (b + 1)) / 2,
    `The work is a triangular sum, not a full square. Pairing the sequence with its reverse gives ${b} pairs of ${b + 1}. Divide the doubled sum by two.`,
  );
  const model = calc(
    "Classification",
    `A classifier flags ${b * 100} items. Exactly ${x} are false positives. What is precision as a percentage?`,
    100 - a,
    `Precision uses predicted positives as its denominator. Subtract ${x} from ${100 * b} to get true positives, then divide by ${100 * b}. Recall would require the missed positives too.`,
    "%",
  );
  const kin = calc(
    "First-order change",
    `A tracer has a half-life of ${a} hours. How many hours are needed to fall from ${8 * b} mg to ${b} mg?`,
    a * 3,
    `Halving gives ${b * 4}, then ${b * 2}, then ${b} mg. Three half-lives elapse, requiring 3 × ${a} hours. The loss per interval is a fraction of what remains.`,
  );
  const photon = calc(
    "Quantum physics",
    `Photons of energy ${b} eV strike a surface of work function ${a} eV. Find the maximum photoelectron kinetic energy.`,
    b - a,
    `Conservation of energy assigns ${a} eV to escape. The remaining ${b} − ${a} eV can become kinetic energy. This is the maximum because additional losses can occur.`,
    "eV",
  );
  const yieldLoad = calc(
    "Structures",
    `A simply supported span of ${b} m carries a central ${2 * x} kN point load. Ignore self-weight. Find the left reaction.`,
    x,
    `Taking moments about the right support gives left reaction × ${b} = ${2 * x} × ${b / 2}. The reactions are equal by symmetry and sum to the applied load.`,
    "kN",
  );
  const mapping: Record<string, Question[]> = {
    ME: [torque, stress, heat, force, flow, derivative],
    CE: [yieldLoad, stress, slope, flow, head, scale],
    EE: [parallel, circuit, sensor, signal, logicBits, derivative],
    EC: [signal, logicBits, parallel, sensor, circuit, waves],
    IN: [sensor, signal, parallel, circuit, logicBits, stats],
    CH: [mass, heat, flow, kin, chem, integral],
    DA: [model, stats, coding, probability, derivative, k.combinations],
    PI: [production, time, stress, torque, average, probability],
    MT: [stress, heat, mass, atoms, production, chem],
    MN: [slope, map, flow, head, stress, production],
    PE: [head, flow, mass, heat, stress, derivative],
    XE: [derivative, integral, flow, stress, heat, torque],
    BT: [biology, chem, stats, probability, kin, mass],
    XL: [chem, atoms, biology, ecology, kin, probability],
    AE: [force, flow, torque, energy, stress, heat],
    AG: [flow, slope, mass, torque, map, production],
    AR: [scale, geometry, map, slope, yieldLoad, ratio],
    BM: [sensor, signal, circuit, kin, probability, stats],
    CY: [chem, kin, atoms, photon, heat, derivative],
    ES: [mass, ecology, flow, head, chem, rate],
    EY: [ecology, biology, stats, probability, map, average],
    GE: [slope, map, scale, stats, geometry, signal],
    GG: [waves, slope, map, scale, head, stress],
    MA: [integral, derivative, quad, k.combinations, probability, sequence],
    NM: [head, flow, torque, stress, energy, force],
    PH: [photon, waves, circuit, energy, integral, force],
    ST: [stats, probability, model, average, k.combinations, integral],
    RA: [torque, sensor, coding, signal, logicBits, force],
    TF: [
      calc(
        "Yarn count",
        `A yarn of length ${a} km weighs ${x} g. Determine its linear density in tex.`,
        b,
        `Tex means grams per thousand metres. The sample contains ${a} such lengths. Divide ${x} grams by ${a}, yielding ${b} tex.`,
      ),
      production,
      stress,
      torque,
      mass,
      time,
    ],
    XH: [evidence, logic, k.english, ratio, average, rate],
  };
  const code = e.name.startsWith("GATE ") ? e.name.slice(5) : "";
  if (Object.hasOwn(mapping, code)) return mapping[code];
  if (/^(GATE|GATE route)$/.test(e.name)) return [k.english, logic, rate, geometry, sequence, average];

  if (e.name === "AP Calculus AB") {
    const tangent = calc(
      "Local linearity",
      `Given f(${b}) = ${x} and f'(${b}) = ${a}, use the tangent line to estimate f(${b + c}).`,
      x + a * c,
      `The change in input is ${c}. Multiply it by the local slope ${a} and add the starting value ${x}. The result ${x + a * c} is an approximation unless the function is linear.`,
    );
    const motion = calc(
      "Accumulation",
      `A particle starts at position ${b} and has velocity ${2 * a}t. What is its position at t = ${c}?`,
      b + a * c * c,
      `Integrate velocity from zero to ${c} to obtain displacement ${a * c * c}. Add the initial position ${b} to the displacement. Giving the integral alone omits the starting offset.`,
    );
    const chain = calc(
      "Chain rule",
      `For f(t) = (${a}t + ${c})² find f'(${b}).`,
      2 * a * (x + c),
      `Differentiate the outer square, keeping the inner expression intact. Multiply by its derivative ${a}. At t = ${b}, the inner value is ${x + c}, giving ${2 * a * (x + c)}.`,
    );
    const mean = calc(
      "Average value",
      `Find the mean value of f(t) = ${2 * c}t on [0, ${b}].`,
      b * c,
      `The integral is ${c} × ${b}². Divide by interval length ${b} to obtain ${b * c}. As a check, the mean of the endpoint values agrees for a straight line.`,
    );
    return [chain, tangent, derivative, integral, motion, mean];
  }
  if (e.name === "JEST") return [photon, waves, integral, force, parallel, heat];
  if (e.name === "DGCA air navigation") {
    const track = calc(
      "Ground speed",
      `An aircraft model moves through the air at ${b * 10} knots directly against a ${a * 5}-knot wind. Find its ground speed in knots.`,
      b * 10 - a * 5,
      `With no crosswind both velocities lie on the same line. A headwind subtracts ${a * 5} knots from ${b * 10}, so ground speed is ${b * 10 - a * 5} knots. A tailwind would increase it.`,
    );
    const leg = calc(
      "Chart work",
      `A leg measures ${a} cm on a 1 to 500,000 chart. Find the actual distance in km.`,
      a * 5,
      `Each centimetre on the chart represents 500,000 cm, or five kilometres. Multiply the chart measurement by five and keep the result in kilometres.`,
    );
    return [track, leg, waves, ratio, rate, geometry];
  }
  if (e.name === "DGCA aviation meteorology") {
    const temp = calc(
      "Lapse rate",
      `In a model atmosphere the temperature falls ${c} degrees per km. The surface is ${a * c + b} °C. Find the temperature at ${a} km in °C.`,
      b,
      `Over ${a} kilometres the temperature drop is ${a * c} degrees. Subtract this from ${a * c + b}. This calculation uses the given linear profile only.`,
    );
    const saturation = k.mc(
      "Cloud formation",
      "Why can an unsaturated rising air parcel form cloud as ambient pressure decreases?",
      "Expansion cools the parcel toward saturation",
      [
        "Expansion raises its temperature",
        "Its water vapour must instantly vanish",
        "Lower pressure prevents condensation",
      ],
      "A rising parcel expands against lower pressure and cools. With sufficient cooling the vapour reaches saturation and droplets may form. Ascent alone does not guarantee clouds.",
    );
    return [temp, saturation, heat, flow, rate, scale];
  }
  if (e.name === "DGCA air regulations") {
    const rule = k.mc(
      "Rule application",
      `A fictional permit requires both a current inspection and at least ${b} logged sessions. A file has ${b + a} sessions and an expired inspection. Does it qualify?`,
      "No, the inspection has expired",
      [
        "Yes, the session minimum is exceeded",
        "Yes, extra sessions offset expiration",
        "No, too few logged sessions",
      ],
      "Apply the two tests independently. The log exceeds the threshold but the inspection is no longer current. Both are necessary, so one passing result cannot cure the other.",
    );
    return [rule, logic, evidence, k.english, rate, average];
  }
  if (/^(TMUA|STEP Mathematics)$/.test(e.name))
    return [derivative, integral, probability, quad, k.combinations, sequence];
  if (/Computer Science|Cyber Olympiad|IT Officer|CRIS |BSNL |RailTel|NIMCET/.test(e.name)) {
    const trace = calc(
      "Tracing code",
      `An integer starts at ${b}. Each of ${c} iterations doubles it and adds one. What is its final value?`,
      (b + 1) * 2 ** c - 1,
      `Let the new variable be the stored value plus one. This variable doubles each round, starting from ${b + 1}. Multiply by ${2 ** c} and subtract one at the end.`,
    );
    const sql = calc(
      "Databases",
      `A table of ${b} accounts is joined to ${a} matching entries per account. How many rows does the inner join produce?`,
      x,
      `Each account is repeated once per match, with no unmatched rows. Multiply the ${b} accounts by ${a} entries. Counting distinct account IDs would instead give ${b}.`,
    );
    return [trace, coding, logicBits, sql, model, probability];
  }
  if (/diploma entrance/i.test(e.name)) return [scale, energy, atoms, linear, ratio, k.logic];
  if (/BArch|NATA/i.test(e.name)) return [scale, geometry, map, linear, ratio, slope];
  if (/NTPC |GRID|DVC |OPGC|NHPC|SJVN|BHEL|NPCIL|electrical/i.test(e.name))
    return [circuit, parallel, heat, energy, sensor, production];
  if (/ONGC|GAIL|IOCL|BPCL|HPCL|OIL India|HURL|NFL |RCF |EIL |Oil|petrol/i.test(e.name))
    return [mass, heat, head, flow, production, rate];
  if (/HAL |AAI |DGCA|Agniveervayu/.test(e.name)) return [waves, force, energy, scale, rate, time];
  if (/NHAI|IRCON|RITES|NBCC|CVPPL|MDSL|Shipyard/.test(e.name))
    return [slope, yieldLoad, stress, head, scale, flow];
  if (/BEL |ECIL|ISRO|DRDO|BARC|RRB Technician/.test(e.name))
    return [circuit, logicBits, signal, sensor, energy, ratio];
  if (/MECON|SAIL|CIL |NALCO|NMDC|MIDHANI|NLCIL|RINL/.test(e.name))
    return [stress, mass, heat, slope, production, time];
  if (/ESAT|IISER|IIT JAM|NEST|TIFR|Science Olympiad|Science$/.test(e.name))
    return [energy, chem, biology, circuit, quad, probability];
  if (e.field === "Vocational" || /Diploma|apprentice|technician|SSC JE|RRB JE/i.test(e.name))
    return [scale, torque, circuit, production, ratio, geometry];
  if (/engineering services|AMIE/i.test(e.name) || e.field === "PSU recruitment")
    return [torque, stress, circuit, heat, production, force];
  if (/TOLC-I/.test(e.name)) return [logic, evidence, linear, quad, energy, chem];
  return [
    k.seed % 2 ? energy : force,
    k.seed % 3 ? circuit : waves,
    chem,
    atoms,
    quad,
    k.seed % 2 ? derivative : probability,
  ];
}
