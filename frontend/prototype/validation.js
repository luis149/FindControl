// Validación UX de datos ficticios; nunca sustituye validación/autorización API.
'use strict';
function prototypeCents(value) {
  if (!/^(?:0|[1-9]\d{0,11})(?:[.,]\d{1,2})?$/.test(value)) return null;
  const [whole, decimal = ''] = value.replace(',', '.').split('.');
  return BigInt(whole) * 100n + BigInt(decimal.padEnd(2, '0'));
}
function prototypeValidation(kind, values) {
  if (Object.hasOwn(values, 'amount')) {
    const cents = prototypeCents(values.amount.trim());
    const zeroAllowed = kind === 'budget';
    if (cents === null || (!zeroAllowed && cents === 0n)) {
      return { field: 'amount', message: `Ingresa un monto ${zeroAllowed ? 'mayor o igual a cero' : 'positivo'}, con hasta dos decimales.` };
    }
    if (kind === 'withdrawal' && cents > prototypeCents(values.available)) {
      return { field: 'amount', message: `No puedes retirar más del acumulado de ejemplo: $ ${values.available}.` };
    }
  }
  if (values.from && values.to && values.from > values.to) {
    return { field: 'to', message: 'La fecha final no puede ser anterior a la inicial.' };
  }
  if (['register', 'reset-password'].includes(kind)) {
    const length = [...values.password].length;
    if (length < 15 || length > 128) return { field: 'password', message: 'Usa entre 15 y 128 caracteres de ejemplo, sin recortes.' };
    if (values.password !== values.confirmPassword) return { field: 'confirm-password', message: 'Las contraseñas de ejemplo no coinciden.' };
  }
  if (kind === 'delete-account' && values.confirmation !== 'ELIMINAR') {
    return { field: 'confirmation', message: 'Escribe ELIMINAR para ensayar la confirmación explícita.' };
  }
  return null;
}
