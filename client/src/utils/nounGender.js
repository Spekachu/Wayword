// Subtle text-color tints for gendered nouns:
// - Masculine ('m'): dark indigo on light pills, soft indigo tint on dark pills
// - Feminine ('f'): dark violet on light pills, soft violet tint on dark pills
// - Neuter ('n'): dark grey on light pills, soft grey tint on dark pills

export function getNounGenderTextColor(gender, isLightSurface) {
  if (!gender) return undefined;
  if (isLightSurface) {
    if (gender === 'm') return '#2e2778'; // dark indigo
    if (gender === 'f') return '#4c1d78'; // dark violet
    if (gender === 'n') return '#374151'; // dark grey
    return undefined;
  }
  // Dark surface (unmarked dark pill / unhighlighted detail header): keep legible high-contrast tint
  if (gender === 'm') return '#c7d2fe';
  if (gender === 'f') return '#e9d5ff';
  if (gender === 'n') return '#cbd5e1';
  return undefined;
}
