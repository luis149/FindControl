export class ApiFailure extends Error {
  constructor(readonly status: number) { super('No se pudo completar la solicitud.'); }
}
