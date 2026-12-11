// Dungeon Sisters compact number notation.
// Y and higher multipliers are inferred from the observed suffix sequence.
const suffixes = [
    '', 'k', 'M', 'G', 'T', 'P', 'E', 'Z', 'Y',
    ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i).repeat(2)),
];

export function formatNumber(value: number | string): string {
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    const sign = n < 0 ? '-' : '';
    const absolute = Math.abs(n);
    let index = 0;
    while (index < suffixes.length && absolute >= 10 ** ((index + 1) * 3)) {
        index++;
    }
    if (index >= suffixes.length) return n.toExponential(1);
    let rounded = Math.round(absolute / 10 ** (index * 3) * 10) / 10;
    // Promote rounded 1000 to the next suffix (boundary behavior inferred).
    if (rounded >= 1000) {
        index++;
        if (index >= suffixes.length) return n.toExponential(1);
        rounded = 1;
    }
    return (rounded === 0 ? '' : sign) + String(rounded) + suffixes[index];
}
