// Fechas como texto 'YYYY-MM-DD' (hora local) para no pelearnos con zonas horarias.
export const iso = (anio, mes, dia) =>
  `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`

export const deIso = (texto) => {
  const [a, m, d] = texto.split('-').map(Number)
  return new Date(a, m - 1, d)
}

// Celdas del mes (mes 0-11) en semanas que empiezan en lunes; null = hueco.
export function diasDelMes(anio, mes) {
  const hueco = (new Date(anio, mes, 1).getDay() + 6) % 7
  const total = new Date(anio, mes + 1, 0).getDate()
  const celdas = Array(hueco).fill(null)
  for (let d = 1; d <= total; d++) celdas.push(iso(anio, mes, d))
  while (celdas.length % 7) celdas.push(null)
  return celdas
}

// Sin etiquetas elegidas se ven todos; si no, los que tengan alguna de ellas.
export const filtrarPorEtiquetas = (eventos, elegidas) =>
  elegidas.length ? eventos.filter((e) => e.etiquetas.some((t) => elegidas.includes(t))) : eventos

export const MINUTOS_AVISO = 60

// avisos: { [idEvento]: yaEnviado }. Devuelve los que toca avisar ahora (empiezan en menos de MINUTOS_AVISO).
export function avisosPendientes(eventos, avisos, ahora) {
  return eventos.filter((e) => {
    if (avisos[e.id] !== false) return false
    const falta = new Date(`${e.fecha}T${e.hora}`) - ahora
    return falta > 0 && falta <= MINUTOS_AVISO * 60_000
  })
}

const sinAcentos = (t) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

// Por nombre o universidad, sin importar mayúsculas ni tildes.
export function buscarAsociaciones(asociaciones, texto) {
  const q = sinAcentos(texto.trim())
  return asociaciones.filter((a) => sinAcentos(`${a.nombre} ${a.universidad}`).includes(q))
}

// Las que no son tuyas (propias = nombres), primero las que más categorías de eventos comparten con las tuyas.
export function sugerencias(asociaciones, eventos, propias) {
  const etiquetasDe = (nombre) => new Set(eventos.filter((e) => e.asociacion === nombre).flatMap((e) => e.etiquetas))
  const tuyas = new Set(propias.flatMap((n) => [...etiquetasDe(n)]))
  return asociaciones
    .filter((a) => !propias.includes(a.nombre))
    .map((a) => ({ ...a, comunes: [...etiquetasDe(a.nombre)].filter((t) => tuyas.has(t)) }))
    .sort((x, y) => y.comunes.length - x.comunes.length)
}

// Por nombre (sin tildes) y rol ('' = todos), del rol más importante al menos; dentro del rol, por nombre.
export function miembrosVisibles(miembros, roles, texto, rol) {
  const q = sinAcentos(texto.trim())
  const puesto = (m) => {
    const i = roles.findIndex((r) => r.id === m.rol)
    return i < 0 ? roles.length : i
  }
  return miembros
    .filter((m) => (!rol || m.rol === rol) && sinAcentos(m.nombre).includes(q))
    .sort((a, b) => puesto(a) - puesto(b) || a.nombre.localeCompare(b.nombre, 'es'))
}

// Mueve el elemento `desde` a la posición `hasta` (0 = primero); fuera de rango va al principio o al final.
export function moverA(lista, desde, hasta) {
  const n = [...lista]
  const [x] = n.splice(desde, 1)
  n.splice(Math.max(0, Math.min(hasta, n.length)), 0, x)
  return n
}

// Un enlace por línea; sin esquema se asume https. Solo http(s): nada de javascript: en un href.
// Devuelve { enlaces } o { invalido: línea } con la primera que no vale.
export function leerEnlaces(texto) {
  const enlaces = []
  for (const linea of texto.split('\n').map((l) => l.trim()).filter(Boolean)) {
    try {
      const u = new URL(linea.includes('://') ? linea : `https://${linea}`)
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return { invalido: linea }
      enlaces.push(u.href)
    } catch {
      return { invalido: linea }
    }
  }
  return { enlaces }
}

// Texto negro o blanco según lo claro que sea el fondo (#rrggbb), para que la etiqueta se lea con cualquier color.
export function textoSobre(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return (r * 299 + g * 587 + b * 114) / 1000 > 125 ? '#171717' : '#ffffff'
}

// Añade una etiqueta de perfil: sin espacios sobrantes, sin vacías y sin repetir (ignora mayúsculas).
export function anadirEtiqueta(lista, texto) {
  const t = texto.trim().replace(/\s+/g, ' ')
  return !t || lista.some((e) => e.toLowerCase() === t.toLowerCase()) ? lista : [...lista, t]
}
