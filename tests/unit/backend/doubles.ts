// Testdoubles und deterministische Testdaten für das Backend.
// DB und MQTT werden an der Systemgrenze ersetzt; es läuft kein echter Stack.
import { vi } from 'vitest';
import type {
  CalculationRecord,
  DbWriter,
  MqttPublisher,
} from '../../../src/backend/src/service';

export const REQUEST_ID = '3f2b8c1e-9d4a-4f6b-8c2e-1a5d7e9f0b3c';
export const TIMESTAMP = '2026-11-30T19:40:00.123Z';
export const fixedNow = (): Date => new Date(TIMESTAMP);

export function validRequest(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    requestId: REQUEST_ID,
    operandA: 3,
    operandB: 4,
    operator: '+',
    ...overrides,
  };
}

export interface DbDouble extends DbWriter {
  records: CalculationRecord[];
}

export function recordingDb(seq = 42): DbDouble {
  const records: CalculationRecord[] = [];
  return {
    records,
    insert: vi.fn(async (record: CalculationRecord) => {
      records.push(record);
      return { seq };
    }),
  };
}

export interface MqttMessage {
  topic: string;
  payload: string;
  options: { qos: number; retain: boolean };
}

export interface MqttDouble extends MqttPublisher {
  messages: MqttMessage[];
}

export function recordingMqtt(): MqttDouble {
  const messages: MqttMessage[] = [];
  return {
    messages,
    publish: vi.fn(
      async (
        topic: string,
        payload: string,
        options: { qos: 0 | 1 | 2; retain: boolean },
      ) => {
        messages.push({ topic, payload, options });
      },
    ),
  };
}
