// Flüchtiger Ergebnis-Speicher des Frontends (mqtt.md §5.2).
// Hält ausschließlich das zuletzt über MQTT empfangene gültige Ergebnis samt
// seiner Sequenznummer. Es wird nichts persistiert (FR-15).

export interface CalculationResult {
  seq: number;
  requestId: string;
  operandA: number;
  operandB: number;
  operator: string;
  result: number;
  timestamp: string;
}

export interface ResultStore {
  getLatest(): CalculationResult | null;
  getLastSeq(): number;
  update(payload: CalculationResult): void;
}

export function createResultStore(): ResultStore {
  let latest: CalculationResult | null = null;
  let lastSeq = 0;

  return {
    getLatest(): CalculationResult | null {
      return latest;
    },
    getLastSeq(): number {
      return lastSeq;
    },
    update(payload: CalculationResult): void {
      latest = payload;
      lastSeq = payload.seq;
    },
  };
}
