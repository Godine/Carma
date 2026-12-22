/** Budget bands shown on the home page and the new-car page, in MAD. Safe in client components. */
export const BUDGETS: { label: string; min?: number; max?: number }[] = [
  { label: "Moins de 150 000 MAD", max: 150000 },
  { label: "150 000 à 250 000 MAD", min: 150000, max: 250000 },
  { label: "250 000 à 350 000 MAD", min: 250000, max: 350000 },
  { label: "Plus de 350 000 MAD", min: 350000 },
];
