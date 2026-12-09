// Rechenkern (FR-01/02/04/05): exakte Ganzzahlarithmetik ohne Überlauf.
// BigInt garantiert mindestens 64-Bit-Kapazität; die Ganzzahldivision
// verwirft den Rest (7 / 2 = 3). Unbekannte Operatoren sind ein
// Programmierfehler und werden als RangeError gemeldet.
const OPERATORS = new Set(["+", "-", "*", "/"]);

export function calculate(a: number, b: number, op: string): number {
  if (!OPERATORS.has(op)) {
    throw new RangeError(`Unbekannter Operator: ${op}`);
  }

  const x = BigInt(a);
  const y = BigInt(b);

  let result: bigint;
  switch (op) {
    case "+":
      result = x + y;
      break;
    case "-":
      result = x - y;
      break;
    case "*":
      result = x * y;
      break;
    default:
      // "/" — Ganzzahldivision, Rest wird verworfen.
      result = x / y;
      break;
  }

  return Number(result);
}
