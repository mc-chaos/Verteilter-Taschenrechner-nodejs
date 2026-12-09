// Rechenkern (AC-3, FR-01/02/04/05): Verhalten an der Schnittstelle.
// BigInt ist die Implementierungswahl des Smith; prüfbar ist die exakte
// Ganzzahlarithmetik ohne Überlauf und der RangeError bei unbekanntem Operator.
import { describe, it, expect } from 'vitest';
import { calculate } from '../../../src/backend/src/calculator';

describe('Rechenkern calculate', () => {
  it.each([
    [3, 4, '+', 7],
    [1, 1, '+', 2],
    [9999, 9999, '+', 19998],
    [7, 2, '/', 3],
    [10, 3, '/', 3],
    [1, 9999, '/', 0],
    [9999, 1, '/', 9999],
    [3, 7, '-', -4],
    [1, 9999, '-', -9998],
    [9999, 9999, '*', 99980001],
    [2, 3, '*', 6],
  ])('calculate(%i, %i, %s) = %i', (a, b, op, expected) => {
    expect(calculate(a, b, op)).toBe(expected);
  });

  it('Ganzzahldivision verwirft den Rest: 7/2 = 3, nicht 3.5', () => {
    const result = calculate(7, 2, '/');
    expect(result).toBe(3);
    expect(Number.isInteger(result)).toBe(true);
  });

  it('Subtraktion darf negativ sein: 3 - 7 = -4', () => {
    expect(calculate(3, 7, '-')).toBe(-4);
  });

  it('größtes Produkt 9999 * 9999 = 99980001 ohne Überlauf', () => {
    expect(calculate(9999, 9999, '*')).toBe(99980001);
  });

  it.each(['%', '^', 'x', '', '++', 'MOD', '÷'])(
    'unbekannter Operator %j wirft RangeError',
    (op) => {
      expect(() => calculate(3, 4, op)).toThrow(RangeError);
    },
  );

  it('Ergebnis ist eine JSON-sichere Ganzzahl', () => {
    const result = calculate(9999, 9999, '*');
    expect(typeof result).toBe('number');
    expect(Number.isSafeInteger(result)).toBe(true);
    expect(JSON.parse(JSON.stringify(result))).toBe(result);
  });
});
