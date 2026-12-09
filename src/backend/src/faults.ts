// SOAP-Faults (calculator.wsdl, Fault behaviour): Schemaverstöße tragen
// soap:Client, interne Fehler (z. B. DB-Write) tragen soap:Server.
export class ClientFault extends Error {
  readonly faultCode = "soap:Client";

  constructor(message: string) {
    super(message);
    this.name = "ClientFault";
  }
}

export class ServerFault extends Error {
  readonly faultCode = "soap:Server";

  constructor(message: string) {
    super(message);
    this.name = "ServerFault";
  }
}
