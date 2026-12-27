export const plans = [
  {
    id: "monthly",
    name: "Monthly",
    first: 99,
    period: "First month",
    renew: "Then ₹199 every month",
    amount: 199,
  },
  {
    id: "quarterly",
    name: "Quarterly",
    first: 299,
    period: "First 3 months",
    renew: "Then ₹429 every 3 months",
    amount: 429,
  },
  {
    id: "annual",
    name: "Annual",
    first: 999,
    period: "Full 12 months",
    renew: "Renews at ₹999 every year",
    amount: 999,
  },
] as const;
