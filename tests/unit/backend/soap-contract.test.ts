// SOAP-Vertrag (AC-2/AC-5): Ack-only-Antwort und Fault-Codes.
// Der SOAP-Server wird nicht hochgefahren; der Handler ist die Schnittstelle,
// die Fault-Codes soap:Client / soap:Server trägt die Spec fest.
import { describe, it, expect, vi } from 'vitest';
import { createCalculateHandler } from '../../../src/backend/src/service';
import { ClientFault, ServerFault } from '../../../src/backend/src/faults';
import { validRequest, recordingDb, recordingMqtt, fixedNow } from './doubles';

describe('SOAP-Vertrag Calculate', () => {
  it('antwortet ausschließlich mit status accepted — kein Ergebnis, kein seq, kein timestamp', async () => {
    const db = recordingDb(42);
    const mqtt = recordingMqtt();
    const handler = createCalculateHandler({ db, mqtt, now: fixedNow });

    const response = await handler(validRequest());

    expect(response).toEqual({ status: 'accepted' });
    expect(Object.keys(response)).toEqual(['status']);
    expect(response).not.toHaveProperty('result');
    expect(response).not.toHaveProperty('seq');
    expect(response).not.toHaveProperty('timestamp');
    expect(response).not.toHaveProperty('requestId');
  });

  it('Schemaverstoß → soap:Client, kein DB-Write, kein Publish', async () => {
    const db = recordingDb();
    const mqtt = recordingMqtt();
    const handler = createCalculateHandler({ db, mqtt, now: fixedNow });

    await expect(handler(validRequest({ operandB: 0 }))).rejects.toSatisfy(
      (e) => e instanceof ClientFault && e.faultCode === 'soap:Client',
    );
    expect(db.insert).not.toHaveBeenCalled();
    expect(mqtt.publish).not.toHaveBeenCalled();
  });

  it('interner Fehler (DB-Write schlägt fehl) → soap:Server, kein Publish, kein Ack', async () => {
    const db = {
      insert: vi.fn(async () => {
        throw new Error('DB nicht erreichbar');
      }),
    };
    const mqtt = recordingMqtt();
    const handler = createCalculateHandler({ db, mqtt, now: fixedNow });

    await expect(handler(validRequest())).rejects.toSatisfy(
      (e) => e instanceof ServerFault && e.faultCode === 'soap:Server',
    );
    expect(mqtt.publish).not.toHaveBeenCalled();
  });
});
