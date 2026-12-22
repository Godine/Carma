/** Pure formatting helpers, safe to import from client components. */
export function formatMad(price: number | null): string {
  return price === null ? "Prix à venir" : `${price.toLocaleString("fr-FR")} MAD`;
}

export const FUEL_LABELS: Record<string, string> = {
  essence: "Essence", diesel: "Diesel", hybride: "Hybride",
  hybride_rechargeable: "Hybride rechargeable", electrique: "Électrique",
};

/** "Hybride rechargeable" for "hybride_rechargeable"; unknown values pass through. */
export function fuelLabel(fuel: string): string {
  return FUEL_LABELS[fuel] ?? fuel;
}
