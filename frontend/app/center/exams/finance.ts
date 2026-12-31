import type { Kit } from "./exercises";
import type { Question } from "./papers";

export function finance(k: Kit): Question[] {
  const {
    e,
    a,
    b,
    c,
    x,
    calc,
    mc,
    written,
    ratio,
    time,
    sequence,
    logic,
    english,
    rate,
    average,
    evidence,
    probability,
    stats,
  } = k;
  const title = e.name;
  const capital = 100 + (k.seed % 8900);
  const interest = calc(
    "Simple interest",
    `A loan of INR ${capital * 100} carries ${a}% simple interest per year for ${c} years. Find the interest alone.`,
    capital * a * c,
    `One year's interest is ${capital * 100} × ${a}/100 = ${capital * a}. No interest is added to principal during the term. Multiply by ${c} to obtain INR ${capital * a * c}.`,
  );
  const compound = calc(
    "Compounding",
    `An investment of INR ${b * 10000} earns ${a}% per year. How much extra does annual compounding earn over simple interest after two years?`,
    b * a * a,
    `Only the first year's interest of ${x * 100} earns additional interest. Apply ${a}% once to that amount. The original principal earns the same base interest in both cases.`,
  );
  const credit = calc(
    "Credit risk",
    `In a hypothetical pool of ${b * 100} loans, default probability is ${a}% per loan. Loss per default is INR ${c * 1000}. Find expected total loss in thousands of INR.`,
    x * c,
    `Sum the probabilities to get ${x} expected defaults. Multiplying by the conditional loss of ${c} thousand yields ${x * c} thousand. Independence is not needed for the mean.`,
  );
  const margin = calc(
    "Cost accounting",
    `A unit sells for ${b + a} with variable cost ${b}. Fixed costs are ${a * capital}. How many units must be sold to break even?`,
    capital,
    `Contribution is ${b + a} − ${b} = ${a} per unit. Set total contribution equal to fixed cost. Dividing ${a * capital} by ${a} gives ${capital} units with zero profit.`,
  );
  const stock = calc(
    "FIFO",
    `A shop buys ${b} units at INR ${a} each and then ${b} at INR ${a + c} each. Under FIFO it sells ${b + c}. Determine closing inventory value in INR.`,
    (b - c) * (a + c),
    `The entire first lot leaves first, followed by ${c} units from the second lot. Each of the remaining ${b - c} units costs ${a + c}, so the carrying value is ${(b - c) * (a + c)}.`,
  );
  const ledger = mc(
    "Double entry",
    `A customer settles an outstanding invoice of INR ${x * 100} by bank transfer. Select the entry for the seller.`,
    "Debit bank and credit trade receivables",
    ["Debit sales and credit bank", "Debit bank and credit sales", "Debit trade receivables and credit bank"],
    "The bank asset increases and the receivable falls by the same amount. Revenue was already recorded when the sale occurred. Crediting sales again would double count it.",
  );
  const audit = written(
    "Audit evidence",
    `A supplier statement exceeds the payable ledger by INR ${x * 100} at year end. Outline a cut-off test.`,
    "Reconcile unmatched invoices against receipt dates and subsequent postings.",
    "Select unmatched items and trace them to goods receipts either side of year end. Where control passed before year end, test for a missing liability. A later payment supports the amount but cannot alone establish the correct period.",
    true,
  );
  const nav = calc(
    "Net asset value",
    `A fund holds assets worth ${x + c} million and liabilities of ${c} million with ${a} million units. Find net asset value per unit.`,
    b,
    `Subtract liabilities before dividing. Net assets are ${x} million and units outstanding are ${a} million. The scale factors cancel, leaving ${b} per unit.`,
  );
  const hedge = calc(
    "Futures",
    `A short position covers ${b} contracts of ${a * 10} units each. The futures price falls by ${c} per unit. Compute the profit before fees.`,
    x * c * 10,
    `A short gains when the closing price is lower. Exposure is ${x * 10} units. Multiply by the decline of ${c} to get ${x * c * 10}. No margin deposit enters this calculation.`,
  );
  const returnRate = calc(
    "Total return",
    `An asset bought for ${100 * b} pays a distribution of ${b * c} and ends at ${b * (100 + a)}. Calculate the holding-period return as a percentage.`,
    a + c,
    `The capital gain of ${x} plus distributions gives ${b * (a + c)}. Divide by the original cost of ${b * 100} and multiply by 100. Ignoring the payout understates return.`,
    "%",
  );
  const claims = calc(
    "Insurance",
    `A portfolio collects earned premium of ${100 * capital} and incurs ${b * capital} in claims plus ${a * capital} in expenses. Find the combined ratio using earned premium for both terms.`,
    b + a,
    `Add claims and expenses to get ${capital * (b + a)}. Divide by earned premium and multiply by 100. The claims ratio alone would omit ${a} percentage points.`,
    "%",
  );
  const review = written(
    "Controls",
    `In a simulated branch, ${a} out of ${b} reviewed account files lack a second check required by policy. Draft a finding and corrective action.`,
    `Report ${a} exceptions in ${b} reviewed files. Request independent review and track closure.`,
    "State the sample size and criterion. Missing checks leave errors undetected. Require a second reviewer to document exceptions and retest a fresh sample. Avoid extrapolating to unexamined accounts.",
    true,
  );
  if (/CA |CMA |ACCA|finance and accounts|Commerce|Registered Valuer/.test(title))
    return [
      ledger,
      stock,
      margin,
      interest,
      /Final|ACCA|Intermediate|Modules/.test(title) ? audit : ratio,
      compound,
    ];
  if (/Insurance|LIC |NIACL|IRDAI|NICL|OICL|GIC |UIIC|ECGC|actuarial|ACET/.test(title))
    return [claims, credit, interest, probability, /actuarial|ACET/.test(title) ? stats : logic, average];
  if (/DSIM|Statistical/.test(title))
    return [stats, probability, k.combinations, k.derivative, credit, evidence];
  if (/CFA|FRM|NISM|SEBI|IFSCA|PFRDA|CFP|REC |PFC /.test(title))
    return [
      /VIII|FRM/.test(title) ? hedge : nav,
      returnRate,
      compound,
      /VIII|FRM/.test(title) ? stats : hedge,
      credit,
      /Level III/.test(title) ? review : interest,
    ];
  if (/AML/.test(title)) {
    const alert = mc(
      "Customer due diligence",
      `A fictional policy flags combined daily deposits above INR ${capital * 100}. A customer makes two deposits of INR ${capital * 60} each. What follows?`,
      "Flag the combined amount for review",
      ["Ignore both smaller deposits", "Presume a crime has occurred", "Add only the larger transaction"],
      `Aggregate the deposits as the policy specifies. INR ${capital * 120} exceeds the threshold. An alert requires review, while the numbers alone cannot prove wrongdoing.`,
    );
    return [alert, review, ledger, evidence, logic, credit];
  }
  if (/Marketing/.test(title)) {
    const leads = calc(
      "Customer acquisition",
      `A campaign spends INR ${x * 100} on ${100 * b} leads. Exactly ${a}% become new customers. What is the cost per new customer in INR?`,
      100,
      `Multiply the lead count by ${a}/100 to find ${x} conversions. Divide actual spend by these conversions. Using leads instead would measure cost per lead.`,
    );
    return [leads, evidence, margin, rate, english, logic];
  }
  if (/Rajbhasha/.test(title)) {
    const hindi = written(
      "Official translation",
      `Translate into Hindi for a branch notice. The branch will reopen on ${b} July. Please bring your passbook.`,
      `शाखा ${b} जुलाई को पुनः खुलेगी। कृपया अपनी पासबुक साथ लाएँ।`,
      "Keep the reopening date exact and distinguish it from a closure date. Use a polite imperative for the request. A direct notice should omit internal administrative wording.",
    );
    return [hindi, english, logic, evidence, interest, review];
  }
  if (/HR Officer|human resources/.test(title)) {
    const conversion = calc(
      "Recruitment funnel",
      `Of ${10000 * capital} invitations, ${b}% produced interviews and ${a}% of interviews led to offers. How many offers were made per 10,000 invites?`,
      x,
      `Apply the two rates in sequence. For each 10,000 invitations ${100 * b} become interviews and ${a}% of those yield ${x} offers. Adding percentages would use different denominators.`,
    );
    return [conversion, average, evidence, english, time, review];
  }
  if (/Agriculture|NABARD/.test(title))
    return [k.ecology, credit, interest, ratio, evidence, /Assistant/.test(title) ? logic : review];
  if (/JAIIB|CAIIB|IIBF|CBO|SO$|EPFO|DEPR|Economic Service|SIDBI|NHB|EXIM/.test(title))
    return [credit, ledger, interest, compound, nav, /Economic|DEPR/.test(title) ? stats : margin];
  if (/Clerk|Assistant|Apprentice/.test(title)) return [interest, sequence, logic, english, rate, time];
  return [
    credit,
    interest,
    logic,
    english,
    k.seed % 2 ? sequence : ratio,
    /Officer|SO|PO/.test(title) ? review : compound,
  ];
}
