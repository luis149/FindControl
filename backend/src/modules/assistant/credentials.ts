/** Credencial opaca: las claves de autorización pueden contener puntos.
 * Validación de transporte, no certificación de autenticidad o permisos.
 */
export function validGeminiKey(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9._-]{20,300}$/.test(value);
}
