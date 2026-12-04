// Validaciones del acceso (lógica pura, testeada en acceso.test.js).

// PROVISIONAL: sin servidor de correo, el código de verificación es siempre este.
export const CODIGO_PRUEBA = '123456'
export const LONGITUD_MINIMA = 8

export const normalizarCorreo = (c) => c.trim().toLowerCase()
export const correoValido = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim())

// Valida solo los campos que ya se ven: paso 0 correo, 1 contraseña, 2 repetirla.
export function errorRegistro({ correo, contrasena, repetida }, paso) {
  if (!correoValido(correo)) return 'Escribe un correo válido, como nombre@universidad.es.'
  if (paso >= 1 && contrasena.length < LONGITUD_MINIMA) return `La contraseña necesita al menos ${LONGITUD_MINIMA} caracteres.`
  if (paso >= 2 && contrasena !== repetida) return 'Las contraseñas no coinciden.'
  return ''
}
