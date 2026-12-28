// TASK-65.1.2: Harness fuer die REST-Vertragstests.
// Startet die kuenftige Frontend-App (src/frontend/src/app.ts) mit
// kontrolliert ersetzten Abhaengigkeiten (docs/testing.md: "Einzelne Tests
// koennen Infrastruktur kontrolliert ersetzen"). gRPC, DB und MQTT werden
// hier durch Fakes ersetzt; der echte Stack folgt in TASK-65.5.1.
import { futureImport } from "./future.js";
import type {
  CalculationInput,
  FrontendApp,
  FrontendAppModule,
  FrontendDeps,
  ResultPayload,
  ResultStore,
  ResultStoreModule,
} from "./contracts.js";

export async function createResultStore(): Promise<ResultStore> {
  const mod = await futureImport<ResultStoreModule>(
    "src/frontend/src/result-store.ts"
  );
  return mod.createResultStore();
}

export interface RunningFrontend {
  baseUrl: string;
  close(): Promise<void>;
}

export async function startFrontend(
  deps: FrontendDeps
): Promise<RunningFrontend> {
  const mod = await futureImport<FrontendAppModule>("src/frontend/src/app.ts");
  const app: FrontendApp = mod.createFrontendApp(deps);
  const port = await app.listen(0);
  return {
    baseUrl: `http://localhost:${port}`,
    close: () => app.close(),
  };
}

export interface BackendFake {
  calls: CalculationInput[];
  calculate: FrontendDeps["calculate"];
}

/** gRPC-Client-Fake: bestaetigt standardmaessig mit { status: "accepted" }. */
export function backendFake(impl?: FrontendDeps["calculate"]): BackendFake {
  const calls: CalculationInput[] = [];
  const calculate: FrontendDeps["calculate"] = async (req) => {
    calls.push(req);
    if (impl) {
      return impl(req);
    }
    return { status: "accepted" };
  };
  return { calls, calculate };
}

export interface HistoryFake {
  calls: (number | undefined)[];
  readHistory: FrontendDeps["readHistory"];
}

/** DB-Read-Fake: liefert die uebergebenen Eintraege und protokolliert beforeSeq. */
export function historyFake(
  entries: ResultPayload[],
  impl?: FrontendDeps["readHistory"]
): HistoryFake {
  const calls: (number | undefined)[] = [];
  const readHistory: FrontendDeps["readHistory"] = async (beforeSeq) => {
    calls.push(beforeSeq);
    if (impl) {
      return impl(beforeSeq);
    }
    return entries;
  };
  return { calls, readHistory };
}

export async function postJson(
  baseUrl: string,
  path: string,
  body: string
): Promise<Response> {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}
