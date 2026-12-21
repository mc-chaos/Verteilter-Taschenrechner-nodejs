// Fehlerklassen des Verarbeitungskerns: ClientFault ist ein Eingabefehler des
// Aufrufers, ServerFault ein interner Fehler (z. B. DB-Write). Der gRPC-Server
// bildet ClientFault auf INVALID_ARGUMENT und alles andere auf INTERNAL ab.
export class ClientFault extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ClientFault";
  }
}

export class ServerFault extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ServerFault";
  }
}
