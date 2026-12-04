import { iso, textoSobre } from './calendario.js'

// shortcut: datos de ejemplo + localStorage; cuando haya backend, solo cambia este archivo.
export const ASOCIACIONES = [
  { nombre: 'Garaje UPM', universidad: 'Universidad Politécnica de Madrid' },
  { nombre: 'Semilla UAM', universidad: 'Universidad Autónoma de Madrid' },
  { nombre: 'Impulsa UC3M', universidad: 'Universidad Carlos III de Madrid' },
  { nombre: 'Raíz US', universidad: 'Universidad de Sevilla' },
]

// Categorías para filtrar. Una asociación elige al menos una al publicar.
export const ETIQUETAS = ['Hackathon', 'Networking', 'Taller', 'Charla', 'Mentoría', 'Pitch', 'Inversión']

const uni = (nombre) => ASOCIACIONES.find((a) => a.nombre === nombre).universidad

// Fechas relativas al mes actual para que siempre haya algo que ver.
const hoy = new Date()
const dia = (d) => iso(hoy.getFullYear(), hoy.getMonth(), d)

const EJEMPLO = [
  ['Office hours con inversores', 'Semilla UAM', hoy.getDate(), '13:00', 'Sala de juntas, Facultad de Económicas', 'Reserva 15 minutos con un business angel y resuelve tus dudas sobre la primera ronda.', ['Inversión', 'Mentoría']],
  ['Pitch night', 'Garaje UPM', 3, '18:30', 'Aula 2.1, ETSI Telecomunicación', 'Cinco equipos presentan su idea en tres minutos. El público vota y el ganador entra en el programa de mentoría.', ['Pitch', 'Networking']],
  ['Café con fundadores', 'Semilla UAM', 3, '10:00', 'Cafetería de Ciencias', 'Charla informal con tres fundadores que salieron de la UAM.', ['Networking', 'Charla']],
  ['Valida tu idea en una semana', 'Impulsa UC3M', 8, '17:00', 'Aula 1.0.4, Campus de Getafe', 'Taller práctico: entrevistas con clientes, prototipo en papel y métricas que importan.', ['Taller']],
  ['Networking universitario', 'Raíz US', 12, '19:00', 'Patio del Rectorado', 'Conoce a estudiantes de otras facultades que también quieren montar algo.', ['Networking']],
  ['Finanzas para startups', 'Garaje UPM', 15, '16:00', 'Aula 3.2, ETSI Industriales', 'Cómo leer una cap table, qué es un SAFE y cuánto pedir en tu primera ronda.', ['Taller', 'Inversión']],
  ['Demo day de invierno', 'Semilla UAM', 19, '18:00', 'Auditorio Gómez-Moreno', 'Los proyectos del programa enseñan lo que han construido este cuatrimestre.', ['Pitch']],
  ['Mentoría abierta', 'Raíz US', 19, '12:00', 'Espacio Emprende, Campus Reina Mercedes', 'Trae tu proyecto y recibe feedback de mentores durante una hora.', ['Mentoría']],
  ['Hackathon de impacto social', 'Impulsa UC3M', 22, '09:00', 'Biblioteca María Moliner, Campus de Getafe', 'Doce horas para construir una solución a un reto propuesto por ONG locales.', ['Hackathon']],
].map(([titulo, asociacion, d, hora, lugar, descripcion, etiquetas], i) => ({
  id: `ejemplo-${i}`, titulo, asociacion, universidad: uni(asociacion), fecha: dia(d), hora, lugar, descripcion, etiquetas,
}))

const CLAVE = 'sea-eventos'
const CLAVE_AVISOS = 'sea-avisos'

const leer = (clave, vacio) => {
  try {
    return JSON.parse(localStorage.getItem(clave)) ?? vacio
  } catch {
    return vacio
  }
}

// Los de ejemplo y los publicados antes de existir etiquetas, adjuntos o enlaces no los traen.
export const cargarEventos = () =>
  [...EJEMPLO, ...leer(CLAVE, [])].map((e) => ({ ...e, etiquetas: e.etiquetas ?? [], adjuntos: e.adjuntos ?? [], enlaces: e.enlaces ?? [] }))

// Adjuntos: [{ nombre, tipo, url }] con url = data URL dentro del propio evento.
// shortcut: los archivos van en localStorage (~5 MB en total); con backend, a S3 y aquí solo la URL.
// Lanza QuotaExceededError si no cabe.
export function guardarEvento(evento) {
  localStorage.setItem(CLAVE, JSON.stringify([...leer(CLAVE, []), evento]))
}

// Avisos de este dispositivo: { [idEvento]: yaEnviado }
export const cargarAvisos = () => leer(CLAVE_AVISOS, {})
export const guardarAvisos = (avisos) => localStorage.setItem(CLAVE_AVISOS, JSON.stringify(avisos))

// PROVISIONAL: cuentas simuladas en este dispositivo, con la contraseña en claro.
// Con backend, esto pasa a un servicio de autenticación real (p. ej. Amazon Cognito) y aquí no se guarda nada sensible.
const CLAVE_CUENTAS = 'sea-cuentas'
const CLAVE_SESION = 'sea-sesion'

export const existeCuenta = (correo) => correo in leer(CLAVE_CUENTAS, {})
export const comprobarCuenta = (correo, contrasena) => leer(CLAVE_CUENTAS, {})[correo] === contrasena
export function crearCuenta(correo, contrasena) {
  localStorage.setItem(CLAVE_CUENTAS, JSON.stringify({ ...leer(CLAVE_CUENTAS, {}), [correo]: contrasena }))
}

// Sesión: { correo, proveedor: 'correo' | 'google' | 'aws' }, o null.
export const cargarSesion = () => leer(CLAVE_SESION, null)
export function guardarSesion(sesion) {
  if (sesion) localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
  else localStorage.removeItem(CLAVE_SESION)
}

// Favoritas de este dispositivo: [nombreAsociación]
const CLAVE_FAVORITAS = 'sea-favoritas'
export const cargarFavoritas = () => leer(CLAVE_FAVORITAS, [])
export const guardarFavoritas = (f) => localStorage.setItem(CLAVE_FAVORITAS, JSON.stringify(f))

export const PERMISOS = [['publicar', 'Publicar eventos'], ['miembros', 'Administrar miembros'], ['roles', 'Administrar roles']]

// Roles por asociación, del más al menos importante: { [asociación]: [{ id, nombre, color, permisos }] }.
// Los ids de los de partida son los nombres antiguos, para que los miembros ya guardados sigan encajando.
const CLAVE_ROLES = 'sea-roles'
const ROLES_BASE = [
  { id: 'Presidencia', nombre: 'Presidencia', color: '#eb5a3f', permisos: ['publicar', 'miembros', 'roles'] },
  { id: 'Junta directiva', nombre: 'Junta directiva', color: '#2f5bd3', permisos: ['publicar', 'miembros'] },
  { id: 'Miembro', nombre: 'Miembro', color: '#9a9a9a', permisos: [] },
]
export const cargarRoles = (asociacion) => leer(CLAVE_ROLES, {})[asociacion] ?? ROLES_BASE
export function guardarRoles(asociacion, roles) {
  localStorage.setItem(CLAVE_ROLES, JSON.stringify({ ...leer(CLAVE_ROLES, {}), [asociacion]: roles }))
}

// Solicitudes de membresía: { [asociación]: [{ id: correo, nombre, comentario }] }
const CLAVE_SOLICITUDES = 'sea-solicitudes'
const SOLICITUDES_EJEMPLO = {
  'Garaje UPM': [
    { id: 'irene.soto@alumnos.upm.es', nombre: 'Irene Soto', comentario: 'Estoy en segundo de Teleco y me gustaría ayudar a organizar la próxima pitch night.' },
    { id: 'javier.prieto@alumnos.upm.es', nombre: 'Javier Prieto', comentario: 'Tengo un proyecto de movilidad urbana y busco cofundador técnico.' },
  ],
  'Semilla UAM': [
    { id: 'lara.diez@estudiante.uam.es', nombre: 'Lara Díez', comentario: 'Vine al demo day y quiero presentar mi idea el próximo cuatrimestre.' },
  ],
  'Impulsa UC3M': [
    { id: 'marco.santos@alumnos.uc3m.es', nombre: 'Marco Santos', comentario: '' },
  ],
}
const todasSolicitudes = () => leer(CLAVE_SOLICITUDES, null) ?? SOLICITUDES_EJEMPLO
export const cargarSolicitudes = (asociacion) => todasSolicitudes()[asociacion] ?? []
export function guardarSolicitudes(asociacion, lista) {
  localStorage.setItem(CLAVE_SOLICITUDES, JSON.stringify({ ...todasSolicitudes(), [asociacion]: lista }))
}

// Miembros: { [asociación]: [{ id, nombre, rol: idDelRol }] }; id = correo, o el proveedor si la cuenta no tiene correo.
const CLAVE_MIEMBROS = 'sea-miembros'
// shortcut: el ejemplo mete la cuenta actual (yo) en dos asociaciones para que "Mis asociaciones" tenga algo; con backend, la pertenencia sale del servidor.
const miembrosEjemplo = (yo) => ({
  'Garaje UPM': [
    { id: 'lucia.ferrer@alumnos.upm.es', nombre: 'Lucía Ferrer', rol: 'Presidencia' },
    { id: 'dani.ortega@alumnos.upm.es', nombre: 'Dani Ortega', rol: 'Junta directiva' },
    { id: yo.id, nombre: yo.nombre, rol: 'Miembro' },
    { id: 'marta.gil@alumnos.upm.es', nombre: 'Marta Gil', rol: 'Miembro' },
  ],
  'Semilla UAM': [
    { id: 'pablo.rey@estudiante.uam.es', nombre: 'Pablo Rey', rol: 'Presidencia' },
    { id: 'ines.mora@estudiante.uam.es', nombre: 'Inés Mora', rol: 'Miembro' },
  ],
  'Impulsa UC3M': [
    { id: 'sara.leon@alumnos.uc3m.es', nombre: 'Sara León', rol: 'Presidencia' },
    { id: 'hugo.vidal@alumnos.uc3m.es', nombre: 'Hugo Vidal', rol: 'Junta directiva' },
    { id: 'nora.campos@alumnos.uc3m.es', nombre: 'Nora Campos', rol: 'Miembro' },
  ],
  'Raíz US': [
    { id: 'alvaro.ruiz@alum.us.es', nombre: 'Álvaro Ruiz', rol: 'Presidencia' },
    { id: yo.id, nombre: yo.nombre, rol: 'Junta directiva' },
    { id: 'carmen.vega@alum.us.es', nombre: 'Carmen Vega', rol: 'Miembro' },
  ],
})
export const cargarMiembros = (yo) => leer(CLAVE_MIEMBROS, null) ?? miembrosEjemplo(yo)
export const guardarMiembros = (m) => localStorage.setItem(CLAVE_MIEMBROS, JSON.stringify(m))

// Color de la etiqueta de cada asociación (la caja con su nombre en los eventos): { [asociación]: '#rrggbb' }
const CLAVE_COLORES = 'sea-colores'
export const COLOR_ETIQUETA = '#eb5a3f'
export const cargarColor = (asociacion) => leer(CLAVE_COLORES, {})[asociacion] ?? COLOR_ETIQUETA
export function guardarColor(asociacion, color) {
  localStorage.setItem(CLAVE_COLORES, JSON.stringify({ ...leer(CLAVE_COLORES, {}), [asociacion]: color }))
}

// Pinta los naranjas de la web (botones, detalles y dibujos del fondo) con el color de una asociación.
export function ponerAcento(color = COLOR_ETIQUETA) {
  const raiz = document.documentElement
  raiz.style.setProperty('--rojo', color)
  raiz.style.setProperty('--sobre-rojo', textoSobre(color))
  for (const v of ['--onda-roja', '--velas-rojas']) {
    raiz.style.setProperty(v, getComputedStyle(raiz).getPropertyValue(v).replace(/%23[0-9a-f]{6}/i, `%23${color.slice(1)}`))
  }
}

// Tema del fondo de este dispositivo: 'papel' | 'ondas' | 'stocks' | 'oscuro'. Se aplica como data-tema en <html>.
const CLAVE_TEMA = 'sea-tema'
export const cargarTema = () => leer(CLAVE_TEMA, 'papel')
export function guardarTema(tema) {
  localStorage.setItem(CLAVE_TEMA, JSON.stringify(tema))
  document.documentElement.dataset.tema = tema
}

// Idioma de este dispositivo: se aplica como lang en <html>.
// shortcut: solo guarda la preferencia; los textos siguen en español hasta que haya traducciones.
const CLAVE_IDIOMA = 'sea-idioma'
export const IDIOMAS = [['es', 'Español'], ['ca', 'Català'], ['en', 'English']]
export const cargarIdioma = () => leer(CLAVE_IDIOMA, 'es')
export function guardarIdioma(idioma) {
  localStorage.setItem(CLAVE_IDIOMA, JSON.stringify(idioma))
  document.documentElement.lang = idioma
}

// Perfil de cada cuenta: { [idCuenta]: { bio, etiquetas: [texto libre] } }
const CLAVE_PERFILES = 'sea-perfiles'
export const cargarPerfil = (id) => ({ bio: '', etiquetas: [], ...leer(CLAVE_PERFILES, {})[id] })
export function guardarPerfil(id, perfil) {
  localStorage.setItem(CLAVE_PERFILES, JSON.stringify({ ...leer(CLAVE_PERFILES, {}), [id]: perfil }))
}
