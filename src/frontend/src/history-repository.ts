// Lese-Vertrag I-4 des Frontends (database.md §4): der Verlauf wird direkt
// aus PostgreSQL gelesen und nie aus MQTT rekonstruiert (FR-14).

import type { CalculationResult } from "./result-store.js";

export interface HistoryQuery {
  beforeSeq?: number;
  limit: number;
}

export interface HistoryRepository {
  fetchPage(query: HistoryQuery): Promise<CalculationResult[]>;
}
