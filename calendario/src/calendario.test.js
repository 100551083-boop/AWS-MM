import { test } from 'node:test'
import assert from 'node:assert/strict'
import { diasDelMes, filtrarPorEtiquetas, avisosPendientes, buscarAsociaciones, sugerencias, miembrosVisibles, moverA, leerEnlaces, textoSobre, anadirEtiqueta } from './calendario.js'

test('diciembre 2026 empieza en martes y tiene 31 días', () => {
  const c = diasDelMes(2026, 11)
  assert.equal(c[0], null)
  assert.equal(c[1], '2026-12-01')
  assert.equal(c.filter(Boolean).length, 31)
  assert.equal(c.length % 7, 0)
})

test('un mes que empieza en domingo deja 6 huecos', () => {
  const c = diasDelMes(2026, 1) // febrero 2026
  assert.deepEqual(c.slice(0, 7), [null, null, null, null, null, null, '2026-02-01'])
  assert.equal(c.at(-1), null)
  assert.equal(c.filter(Boolean).at(-1), '2026-02-28')
})

const ev = (id, etiquetas, fecha = '2026-12-10', hora = '18:00') => ({ id, etiquetas, fecha, hora })

test('filtrar por etiquetas: vacío = todos, si no, cualquiera que coincida', () => {
  const lista = [ev('a', ['Hackathon']), ev('b', ['Networking', 'Charla']), ev('c', [])]
  assert.equal(filtrarPorEtiquetas(lista, []).length, 3)
  assert.deepEqual(filtrarPorEtiquetas(lista, ['Charla', 'Hackathon']).map((e) => e.id), ['a', 'b'])
})

test('avisos: solo los marcados, no enviados y que empiezan en la próxima hora', () => {
  const lista = [ev('pronto', []), ev('lejos', [], '2026-12-11'), ev('enviado', []), ev('sin-aviso', [])]
  const avisos = { pronto: false, lejos: false, enviado: true }
  const ahora = new Date(2026, 11, 10, 17, 30)
  assert.deepEqual(avisosPendientes(lista, avisos, ahora).map((e) => e.id), ['pronto'])
  assert.deepEqual(avisosPendientes(lista, avisos, new Date(2026, 11, 10, 18, 1)), [], 'ya empezó')
})

const asocs = [
  { nombre: 'Garaje UPM', universidad: 'Universidad Politécnica de Madrid' },
  { nombre: 'Raíz US', universidad: 'Universidad de Sevilla' },
  { nombre: 'Semilla UAM', universidad: 'Universidad Autónoma de Madrid' },
]

test('buscar asociaciones: por nombre o universidad, sin tildes ni mayúsculas', () => {
  assert.deepEqual(buscarAsociaciones(asocs, ' raiz ').map((a) => a.nombre), ['Raíz US'])
  assert.deepEqual(buscarAsociaciones(asocs, 'madrid').map((a) => a.nombre), ['Garaje UPM', 'Semilla UAM'])
})

test('sugerencias: quita las propias y ordena por categorías en común', () => {
  const evs = [
    { asociacion: 'Garaje UPM', etiquetas: ['Pitch', 'Taller'] },
    { asociacion: 'Raíz US', etiquetas: ['Networking'] },
    { asociacion: 'Semilla UAM', etiquetas: ['Pitch'] },
  ]
  const s = sugerencias(asocs, evs, ['Garaje UPM'])
  assert.deepEqual(s.map((a) => [a.nombre, a.comunes]), [['Semilla UAM', ['Pitch']], ['Raíz US', []]])
})

test('miembros: busca sin tildes, filtra por rol y ordena por importancia del rol', () => {
  const roles = [{ id: 'p' }, { id: 'j' }, { id: 'm' }]
  const ms = [
    { nombre: 'Marta', rol: 'm' },
    { nombre: 'Álvaro', rol: 'm' },
    { nombre: 'Lucía', rol: 'p' },
    { nombre: 'Dani', rol: 'j' },
  ]
  assert.deepEqual(miembrosVisibles(ms, roles, '', '').map((m) => m.nombre), ['Lucía', 'Dani', 'Álvaro', 'Marta'])
  assert.deepEqual(miembrosVisibles(ms, roles, ' LUCIA', '').map((m) => m.nombre), ['Lucía'])
  assert.deepEqual(miembrosVisibles(ms, roles, '', 'm').map((m) => m.nombre), ['Álvaro', 'Marta'])
})

test('moverA lleva un elemento a una posición y acota las que se pasan', () => {
  assert.deepEqual(moverA(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd'])
  assert.deepEqual(moverA(['a', 'b', 'c', 'd'], 3, 0), ['d', 'a', 'b', 'c'])
  assert.deepEqual(moverA(['a', 'b', 'c', 'd'], 1, 99), ['a', 'c', 'd', 'b'])
  assert.deepEqual(moverA(['a', 'b', 'c', 'd'], 2, -5), ['c', 'a', 'b', 'd'])
})

test('leerEnlaces: uno por línea, añade https y rechaza lo que no es http(s)', () => {
  assert.deepEqual(leerEnlaces(' https://sea.es/a \n\n www.upm.es '), { enlaces: ['https://sea.es/a', 'https://www.upm.es/'] })
  assert.deepEqual(leerEnlaces(''), { enlaces: [] })
  assert.deepEqual(leerEnlaces('javascript:alert(1)'), { invalido: 'javascript:alert(1)' })
  assert.deepEqual(leerEnlaces('ftp://x.es'), { invalido: 'ftp://x.es' })
  assert.deepEqual(leerEnlaces('no es un enlace'), { invalido: 'no es un enlace' })
})

test('textoSobre: negro en fondos claros, blanco en oscuros', () => {
  assert.equal(textoSobre('#eb5a3f'), '#171717')
  assert.equal(textoSobre('#ffff00'), '#171717')
  assert.equal(textoSobre('#171717'), '#ffffff')
  assert.equal(textoSobre('#2f5bd3'), '#ffffff')
})

test('anadirEtiqueta: limpia espacios y no repite ni añade vacías', () => {
  assert.deepEqual(anadirEtiqueta([], '  Diseño   UX '), ['Diseño UX'])
  assert.deepEqual(anadirEtiqueta(['Python'], 'python'), ['Python'])
  assert.deepEqual(anadirEtiqueta(['Python'], '   '), ['Python'])
})
