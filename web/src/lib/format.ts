/** Pure formatting helpers, safe to import from client components. */
export function formatMad(price: number | null): string {
  return price === null ? "Prix à venir" : `${price.toLocaleString("fr-FR")} MAD`;
}
