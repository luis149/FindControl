import { ApiError } from '../shared/errors.js';

// Una instancia local. Reserva puestos antes del await y los transfiere sin carrera.
// No se deben construir colas por petición: la instancia de autenticación será única.
export class HashWorkQueue {
  private active = 0;
  private readonly waiting: Array<() => void> = [];
  constructor(private readonly parallel = 2, private readonly maxWaiting = 8) {
    if (!Number.isInteger(parallel) || parallel < 1 || parallel > 4
      || !Number.isInteger(maxWaiting) || maxWaiting < 0 || maxWaiting > 32) throw Error('INVALID_HASH_QUEUE');
  }
  private acquire(): Promise<void> {
    if (this.active < this.parallel) {
      this.active += 1;
      return Promise.resolve();
    }
    if (this.waiting.length >= this.maxWaiting) {
      return Promise.reject(new ApiError(503, 'DEPENDENCY_UNAVAILABLE', 'Servicio no disponible.'));
    }
    return new Promise(resolve => { this.waiting.push(resolve); });
  }
  private release(): void {
    const next = this.waiting.shift();
    if (next) next(); // El puesto sigue reservado para la tarea que despierta.
    else this.active -= 1;
  }
  async run<T>(operation: () => Promise<T>): Promise<T> {
    await this.acquire();
    try { return await operation(); } finally { this.release(); }
  }
}
