export const costs = [
  ["Tomt", "60000"],
  ["Bolig", "245000"],
  ["Basseng", "25000"],
  ["Opparbeidelse av tomt", "15000"],
  ["Solenergi", "12000"],
  ["Andre tilvalg", "18000"],
  ["Skatter og avgifter", ""],
  ["Gebyrer og tilkoblinger", ""],
  ["Øvrige kostnader og reserve", ""],
] as const;

export const exampleBudget: string[] = costs.map(([, value]) => value);

export function projectBudget(values: string[], included: boolean) {
  let total = 0;
  const missing: string[] = [];
  const lines = costs.map(([label], index) => {
    if (included && index === 0) return "Tomt inkludert i boligprisen";
    const value = values[index];
    if (!/^\d{1,9}$/.test(value)) {
      missing.push(label);
      return label + " – ikke medregnet";
    }
    total += Number(value);
    return label + " – " + Number(value).toLocaleString("nb-NO") + " €";
  });
  return { lines, missing, total: total.toLocaleString("nb-NO") + " €" };
}
