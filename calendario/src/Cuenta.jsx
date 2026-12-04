import { useEffect, useRef, useState } from 'react'
import { PantallaAsociaciones, PantallaGestion } from './Asociaciones.jsx'
import { IDIOMAS, cargarIdioma, cargarPerfil, cargarTema, guardarIdioma, guardarPerfil, guardarTema } from './datos.js'
import { anadirEtiqueta } from './calendario.js'

const PANTALLAS = [
  ['perfil', 'Perfil'],
  ['ajustes', 'Ajustes'],
  ['calendario', 'Calendario'],
  ['asociaciones', 'Asociaciones'],
]
const TEMAS = [
  ['papel', 'Papel'],
  ['ondas', 'Ondas'],
  ['stocks', 'Stocks'],
  ['oscuro', 'Oscuro'],
]
const PROVEEDOR = { correo: 'tu correo', google: 'Google', aws: 'AWS' }
const nombreCuenta = (s) => s.correo || `Cuenta de ${PROVEEDOR[s.proveedor]}`

function IconoUsuario() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8.5" r="4" fill="currentColor" />
      <path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5z" fill="currentColor" />
    </svg>
  )
}

// Icono de usuario de la barra y su panel desplegable.
export function MenuUsuario({ sesion, asociacion, pantalla, onIr, onSalir }) {
  const [abierto, setAbierto] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!abierto) return
    const fuera = (e) => !ref.current.contains(e.target) && setAbierto(false)
    const escape = (e) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', escape)
    }
  }, [abierto])

  function ir(p) {
    setAbierto(false)
    onIr(p)
  }

  return (
    <div className="cuenta" ref={ref}>
      <button
        type="button"
        className="avatar"
        aria-label="Menú de la cuenta"
        aria-expanded={abierto}
        aria-controls="panel-cuenta"
        onClick={() => setAbierto(!abierto)}
      >
        <IconoUsuario />
      </button>
      {abierto && (
        <nav id="panel-cuenta" className="panel" aria-label="Cuenta">
          <p className="panel-quien">{nombreCuenta(sesion)}</p>
          {asociacion && (
            <button type="button" className="panel-asoc" aria-current={pantalla === 'gestion' ? 'page' : undefined} onClick={() => ir('gestion')}>
              {asociacion.nombre}
              <small>Miembros y eventos</small>
            </button>
          )}
          <ul>
            {PANTALLAS.map(([id, texto]) => (
              <li key={id}>
                <button type="button" aria-current={pantalla === id ? 'page' : undefined} onClick={() => ir(id)}>
                  {texto}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="salir" onClick={onSalir}>Cerrar sesión</button>
        </nav>
      )}
    </div>
  )
}

// Pantallas del menú distintas del calendario.
export function PantallaCuenta({ pantalla, sesion, asociacion, eventos, onIr, onPublicar }) {
  const yo = { id: sesion.correo || sesion.proveedor, nombre: nombreCuenta(sesion) }
  if (pantalla === 'asociaciones') return <PantallaAsociaciones yo={yo} eventos={eventos} onIr={onIr} propia={asociacion} onPublicar={onPublicar} />
  if (pantalla === 'gestion') return <PantallaGestion asociacion={asociacion} yo={yo} eventos={eventos} onIr={onIr} onPublicar={onPublicar} />
  const titulo = PANTALLAS.find(([id]) => id === pantalla)[1]
  return (
    <main>
      <div className="mes-cabecera">
        <h1>{titulo}</h1>
      </div>
      <section className="agenda">
        {pantalla === 'perfil' && (
          <>
            <div className="ficha">
              <span className="avatar grande"><IconoUsuario /></span>
              <div>
                <h2>{nombreCuenta(sesion)}</h2>
                <p className="uni">Has entrado con {PROVEEDOR[sesion.proveedor]}.</p>
              </div>
            </div>
            <Perfil id={yo.id} />
          </>
        )}
        {pantalla === 'ajustes' && <Ajustes />}
        <button type="button" className="avisar" onClick={() => onIr('calendario')}>‹ Volver al calendario</button>
      </section>
    </main>
  )
}

// Cada opción enseña su propio fondo: la muestra lleva data-tema y hereda las variables de ese tema.
function Ajustes() {
  const [tema, setTema] = useState(cargarTema)
  const [idioma, setIdioma] = useState(cargarIdioma)
  function cambiarIdioma(i) {
    guardarIdioma(i)
    setIdioma(i)
  }
  function cambiar(t) {
    guardarTema(t)
    setTema(t)
  }
  return (
    <>
      <fieldset className="temas">
        <legend>Fondo</legend>
        {TEMAS.map(([id, nombre]) => (
          <label key={id}>
            <input type="radio" name="tema" value={id} checked={tema === id} onChange={() => cambiar(id)} />
            <span className="muestra-tema" data-tema={id} aria-hidden="true" />
            <span>{nombre}</span>
          </label>
        ))}
      </fieldset>
      <label className="idioma">
        Idioma
        <select className="selector" value={idioma} onChange={(e) => cambiarIdioma(e.target.value)}>
          {IDIOMAS.map(([id, nombre]) => <option key={id} value={id} lang={id}>{nombre}</option>)}
        </select>
      </label>
      {idioma !== 'es' && <p className="uni">La traducción de la interfaz llegará pronto.</p>}
      <p className="vacio">Próximamente: avisos y privacidad.</p>
    </>
  )
}

// Biografía y etiquetas libres de la cuenta. Se guardan al momento, sin botón de guardar.
function Perfil({ id }) {
  const [perfil, setPerfil] = useState(() => cargarPerfil(id))
  function cambiar(p) {
    guardarPerfil(id, p)
    setPerfil(p)
  }
  function anadir(e) {
    e.preventDefault()
    const campo = e.currentTarget.elements.etiqueta
    cambiar({ ...perfil, etiquetas: anadirEtiqueta(perfil.etiquetas, campo.value) })
    campo.value = ''
  }
  return (
    <div className="tarjeta perfil">
      <label>
        Biografía
        <textarea rows={4} maxLength={300} value={perfil.bio} placeholder="Qué estudias, qué te interesa, qué buscas…"
          onChange={(e) => cambiar({ ...perfil, bio: e.target.value })} />
      </label>
      <form onSubmit={anadir}>
        <label>
          Etiquetas
          <span className="fila-etiqueta">
            <input name="etiqueta" maxLength={24} placeholder="p. ej. Python, Diseño, Busco cofundador" />
            <button type="submit" className="avisar">Añadir</button>
          </span>
        </label>
      </form>
      {perfil.etiquetas.length > 0 && (
        <ul className="tags">
          {perfil.etiquetas.map((t) => (
            <li key={t}>
              {t}
              <button type="button" aria-label={`Quitar ${t}`} onClick={() => cambiar({ ...perfil, etiquetas: perfil.etiquetas.filter((x) => x !== t) })}>×</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
