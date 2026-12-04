import { test } from 'node:test'
import assert from 'node:assert/strict'
import { correoValido, errorRegistro, normalizarCorreo } from './acceso.js'

test('correoValido', () => {
  assert.ok(correoValido('ana@uam.es'))
  assert.ok(correoValido('  ana@uam.es '))
  assert.ok(!correoValido('ana@uam'))
  assert.ok(!correoValido('ana uam.es'))
  assert.ok(!correoValido(''))
})

test('normalizarCorreo quita espacios y mayúsculas', () => {
  assert.equal(normalizarCorreo(' Ana@UAM.es '), 'ana@uam.es')
})

test('errorRegistro solo mira los campos del paso actual', () => {
  const vacio = { correo: 'ana@uam.es', contrasena: '', repetida: '' }
  assert.equal(errorRegistro(vacio, 0), '')
  assert.match(errorRegistro(vacio, 1), /8 caracteres/)
  assert.match(errorRegistro({ ...vacio, correo: 'x' }, 0), /correo válido/)
})

test('errorRegistro exige que las contraseñas coincidan', () => {
  const d = { correo: 'ana@uam.es', contrasena: 'secreta123', repetida: 'secreta124' }
  assert.equal(errorRegistro(d, 1), '')
  assert.match(errorRegistro(d, 2), /no coinciden/)
  assert.equal(errorRegistro({ ...d, repetida: 'secreta123' }, 2), '')
})
