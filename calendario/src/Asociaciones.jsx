import { useEffect, useState } from 'react'
import {
  ASOCIACIONES, PERMISOS, cargarFavoritas, guardarFavoritas, cargarMiembros, guardarMiembros,
  cargarRoles, guardarRoles, cargarSolicitudes, guardarSolicitudes, cargarColor, guardarColor, ponerAcento,
} from './datos.js'
import { iso, deIso, buscarAsociaciones, sugerencias, miembrosVisibles, moverA, textoSobre } from './calendario.js'
import FormEvento from './FormEvento.jsx'
import { useAtras } from './Atras.jsx'

const fechaCorta = (f) => deIso(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`
const enLista = (t) => new Intl.ListFormat('es', { type: 'conjunction' }).format(t)
const proximos = (eventos, nombre) =>
  eventos
    .filter((e) => e.asociacion === nombre && new Date(`${e.fecha}T${e.hora}`) > new Date())
    .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`))

function Cabecera({ titulo, sub }) {
  return (
    <div className="mes-cabecera">
      <h1>{titulo}{sub && <span>{sub}</span>}</h1>
    </div>
  )
}

function Proximos({ eventos, vacio }) {
  if (!eventos.length) return <p className="vacio">{vacio}</p>
  return (
    <ul className="eventos">
      {eventos.map((e) => (
        <li key={e.id} className="evento">
          <time className="hora" dateTime={`${e.fecha}T${e.hora}`}>{fechaCorta(e.fecha)}</time>
          <div className="cuerpo">
            <h3>{e.titulo}</h3>
            <p className="uni">{e.hora}, {e.lugar}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

// "Próximos eventos" con botón de añadir; el botón solo sale si `asociacion` es la de la cuenta (propietaria).
function ListaProximos({ titulo, eventos, vacio, asociacion, onPublicar }) {
  const [fecha, setFecha] = useState(null) // null = formulario cerrado; si no, fecha con la que se abre
  return (
    <div className="grupo">
      <div className="grupo-cabecera">
        <h2>{titulo}</h2>
        {asociacion && (
          <button type="button" className="avisar" onClick={() => {
            const hoy = new Date()
            setFecha(iso(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()))
          }}>+ Añadir evento</button>
        )}
      </div>
      <Proximos eventos={eventos} vacio={vacio} />
      {asociacion && fecha && (
        <FormEvento
          asociacion={asociacion}
          fecha={fecha}
          onCancelar={() => setFecha(null)}
          onPublicar={(e) => {
            onPublicar(e)
            setFecha(null)
          }}
        />
      )}
    </div>
  )
}

function IconoLupa() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M15 15l6 6" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  )
}

// Mis asociaciones, favoritas, sugerencias con buscador, y la página de cada asociación.
export function PantallaAsociaciones({ yo, eventos, onIr, propia, onPublicar }) {
  const [miembros] = useState(() => cargarMiembros(yo))
  const [favoritas, setFavoritas] = useState(cargarFavoritas)
  const [abierta, setAbierta] = useState(null)
  const [buscando, setBuscando] = useState(false)
  const [texto, setTexto] = useState('')
  useAtras(!!abierta, () => setAbierta(null))
  // En la página de una asociación, la web toma su color; al salir, vuelve el que había.
  useEffect(() => {
    if (!abierta) return
    const antes = getComputedStyle(document.documentElement).getPropertyValue('--rojo').trim()
    ponerAcento(cargarColor(abierta))
    return () => ponerAcento(antes)
  }, [abierta])

  const rolDe = (nombre) => {
    const id = miembros[nombre]?.find((m) => m.id === yo.id)?.rol
    return id && (cargarRoles(nombre).find((r) => r.id === id)?.nombre ?? id)
  }
  const mias = ASOCIACIONES.filter((a) => rolDe(a.nombre))
  const favs = ASOCIACIONES.filter((a) => favoritas.includes(a.nombre))
  const sugeridas = sugerencias(ASOCIACIONES, eventos, [...mias, ...favs].map((a) => a.nombre))
  const resultados = texto.trim() ? buscarAsociaciones(ASOCIACIONES, texto) : null
  const nProximos = (a) => plural(proximos(eventos, a.nombre).length, 'evento próximo', 'eventos próximos')

  function abrir(nombre) {
    setAbierta(nombre)
    scrollTo(0, 0)
  }

  function alternarFavorita(nombre) {
    const nuevas = favoritas.includes(nombre) ? favoritas.filter((n) => n !== nombre) : [...favoritas, nombre]
    guardarFavoritas(nuevas)
    setFavoritas(nuevas)
  }

  const lista = (asociaciones, detalle) => (
    <ul className="eventos">
      {asociaciones.map((a) => (
        <li key={a.nombre}>
          <button type="button" className="fila-asoc" data-mia={rolDe(a.nombre) ? '' : undefined} onClick={() => abrir(a.nombre)}>
            <span>
              <strong>{favoritas.includes(a.nombre) && <span aria-label="Favorita">★ </span>}{a.nombre}</strong>
              <span className="uni">{a.universidad}</span>
              <span className="detalle">{detalle(a)}</span>
            </span>
            <span aria-hidden="true">›</span>
          </button>
        </li>
      ))}
    </ul>
  )

  if (abierta) {
    const a = ASOCIACIONES.find((x) => x.nombre === abierta)
    const rol = rolDe(a.nombre)
    const fav = favoritas.includes(a.nombre)
    return (
      <main>
        <Cabecera titulo={a.nombre} sub={a.universidad} />
        <section className="agenda">
          <div className="grupo">
            <button type="button" className="fav" aria-pressed={fav} onClick={() => alternarFavorita(a.nombre)}>
              {fav ? '★ En tus favoritas' : '☆ Añadir a favoritas'}
            </button>
            <p className="uni">{plural(miembros[a.nombre]?.length ?? 0, 'miembro', 'miembros')}</p>
            {rol && <p className="lugar">Tu rol aquí: {rol}</p>}
          </div>
          <ListaProximos
            titulo="Próximos eventos"
            eventos={proximos(eventos, a.nombre)}
            vacio="Esta asociación no tiene eventos próximos."
            asociacion={propia?.nombre === a.nombre ? propia : null}
            onPublicar={onPublicar}
          />
          <button type="button" className="avisar" onClick={() => setAbierta(null)}>‹ Volver a asociaciones</button>
        </section>
      </main>
    )
  }

  return (
    <main>
      <Cabecera titulo="Asociaciones" />
      <section className="agenda">
        <div className="grupo">
          <h2>Mis asociaciones</h2>
          {mias.length
            ? lista(mias, (a) => `Tu rol: ${rolDe(a.nombre)}`)
            : <p className="vacio">Aún no formas parte de ninguna asociación.</p>}
        </div>

        <div className="grupo">
          <h2>Asociaciones favoritas</h2>
          {favs.length
            ? lista(favs, nProximos)
            : <p className="vacio">Abre una asociación y pulsa «Añadir a favoritas» para tenerla a mano aquí.</p>}
        </div>

        <div className="grupo">
          <div className="grupo-cabecera">
            <h2>{resultados ? 'Resultados' : 'Sugerencias'}</h2>
            <button
              type="button"
              className="lupa"
              aria-label="Buscar asociaciones"
              aria-expanded={buscando}
              aria-controls="buscar-asociaciones"
              onClick={() => { setBuscando(!buscando); setTexto('') }}
            >
              <IconoLupa />
            </button>
          </div>
          {buscando && (
            <input
              id="buscar-asociaciones"
              className="buscador"
              type="search"
              aria-label="Nombre o universidad"
              placeholder="Nombre o universidad"
              autoFocus
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
          )}
          {resultados
            ? resultados.length
              ? lista(resultados, (a) => (rolDe(a.nombre) ? `Tu rol: ${rolDe(a.nombre)}` : nProximos(a)))
              : <p className="vacio">Ninguna asociación coincide con «{texto.trim()}».</p>
            : sugeridas.length
              ? lista(sugeridas, (a) => (a.comunes.length ? `También organiza ${enLista(a.comunes)}` : nProximos(a)))
              : <p className="vacio">Ya sigues todas las asociaciones de SEA.</p>}
        </div>

        <button type="button" className="avisar" onClick={() => onIr('calendario')}>‹ Volver al calendario</button>
      </section>
    </main>
  )
}

function IconoCuadros() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <rect x="3" y="3" width="8" height="8" />
      <rect x="13" y="3" width="8" height="8" />
      <rect x="3" y="13" width="8" height="8" />
      <rect x="13" y="13" width="8" height="8" />
    </svg>
  )
}

function IconoEngranaje() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

function IconoLista() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <rect x="3" y="4.5" width="18" height="2.5" />
      <rect x="3" y="10.75" width="18" height="2.5" />
      <rect x="3" y="17" width="18" height="2.5" />
    </svg>
  )
}

const iniciales = (nombre) => nombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

// Hoja a pantalla completa, como la de publicar evento.
function Hoja({ id, titulo, onCerrar, children }) {
  return (
    <div className="hoja" role="dialog" aria-modal="true" aria-labelledby={id} onKeyDown={(e) => e.key === 'Escape' && onCerrar()}>
      <div className="hoja-in">
        <div className="hoja-cabecera">
          <h2 id={id}>{titulo}</h2>
          <button type="button" onClick={onCerrar} autoFocus>Cerrar</button>
        </div>
        <div className="hoja-cuerpo">{children}</div>
      </div>
    </div>
  )
}

function HojaRoles({ roles, cuantos, onCambiar, onBorrar, onCerrar }) {
  const editar = (i, cambios) => onCambiar(roles.map((r, j) => (j === i ? { ...r, ...cambios } : r)))
  function aPrioridad(i, e) {
    const p = parseInt(e.target.value, 10)
    if (p && p - 1 !== i) onCambiar(moverA(roles, i, p - 1))
    else e.target.value = i + 1
  }
  const alternar = (i, p) =>
    editar(i, { permisos: roles[i].permisos.includes(p) ? roles[i].permisos.filter((x) => x !== p) : [...roles[i].permisos, p] })
  const nuevo = () =>
    onCambiar([...roles, { id: `rol-${Date.now().toString(36)}`, nombre: 'Nuevo rol', color: '#3a8f5c', permisos: [] }])

  return (
    <Hoja id="titulo-roles" titulo="Roles" onCerrar={onCerrar}>
      <p className="autor">El orden marca la importancia: arriba, el rol más importante. Arrastra un rol por ⠿ o escribe su prioridad para moverlo. Quien entra por una solicitud recibe el último.</p>
      <ol className="roles">
        {roles.map((r, i) => (
          <li
            key={r.id}
            className="rol"
            style={{ '--rol': r.color }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              onCambiar(moverA(roles, Number(e.dataTransfer.getData('text/plain')), i))
            }}
          >
            <div className="rol-fila">
              <span
                className="asa"
                draggable
                title="Arrastra para cambiar la prioridad"
                aria-hidden="true"
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', String(i))
                  e.dataTransfer.setDragImage(e.currentTarget.closest('li'), 20, 20)
                }}
              >⠿</span>
              <label>
                Nombre
                <input
                  value={r.nombre}
                  maxLength={30}
                  onChange={(e) => editar(i, { nombre: e.target.value })}
                  onBlur={(e) => !e.target.value.trim() && editar(i, { nombre: 'Rol sin nombre' })}
                />
              </label>
              <label>
                Color
                <input className="color" type="color" value={r.color} onChange={(e) => editar(i, { color: e.target.value })} />
              </label>
            </div>
            <fieldset className="categorias">
              <legend>Permisos</legend>
              {PERMISOS.map(([p, texto]) => (
                <label key={p}>
                  <input type="checkbox" checked={r.permisos.includes(p)} onChange={() => alternar(i, p)} />
                  {texto}
                </label>
              ))}
            </fieldset>
            <div className="rol-acciones">
              <label className="prioridad">
                Prioridad
                <input
                  key={`${r.id}-${i}`}
                  type="number"
                  inputMode="numeric"
                  min="1"
                  defaultValue={i + 1}
                  onBlur={(e) => aPrioridad(i, e)}
                  onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                />
              </label>
              <button type="button" className="expulsar" disabled={roles.length === 1} onClick={() => onBorrar(r)}>
                Eliminar{cuantos(r) ? ` (${cuantos(r)})` : ''}
              </button>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="enviar" onClick={nuevo}>Añadir rol</button>
    </Hoja>
  )
}

function HojaSolicitudes({ solicitudes, onAceptar, onRechazar, onCerrar }) {
  return (
    <Hoja id="titulo-solicitudes" titulo="Solicitudes" onCerrar={onCerrar}>
      {solicitudes.length ? (
        <ul className="eventos">
          {solicitudes.map((s) => (
            <li key={s.id} className="miembro">
              <div>
                <h3>{s.nombre}</h3>
                <p className="uni"><a href={`mailto:${s.id}`}>{s.id}</a></p>
              </div>
              {s.comentario ? <p className="comentario">{s.comentario}</p> : <p className="uni">Sin comentario.</p>}
              <div className="miembro-acciones">
                <button type="button" className="aceptar" onClick={() => onAceptar(s)}>Aceptar</button>
                <button type="button" className="expulsar" onClick={() => onRechazar(s)}>Rechazar</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="vacio">No hay solicitudes pendientes. Cuando alguien pida entrar, aparecerá aquí.</p>
      )}
    </Hoja>
  )
}

// Solo para la cuenta de una asociación: sus miembros (vistas, filtros, roles, solicitudes) y sus eventos programados.
export function PantallaGestion({ asociacion, yo, eventos, onIr, onPublicar }) {
  const [miembros, setMiembros] = useState(() => cargarMiembros(yo))
  const [roles, setRoles] = useState(() => cargarRoles(asociacion.nombre))
  const [solicitudes, setSolicitudes] = useState(() => cargarSolicitudes(asociacion.nombre))
  const [vista, setVista] = useState('cuadros')
  const [texto, setTexto] = useState('')
  const [filtroRol, setFiltroRol] = useState('')
  const [elegido, setElegido] = useState(null)
  const [hoja, setHoja] = useState(null) // 'roles' | 'solicitudes'
  const [nota, setNota] = useState('')
  const [color, setColor] = useState(() => cargarColor(asociacion.nombre))
  const lista = miembros[asociacion.nombre] ?? []
  const visibles = miembrosVisibles(lista, roles, texto, filtroRol)
  const rolDe = (m) => roles.find((r) => r.id === m.rol) ?? roles.at(-1)

  function cambiar(nueva) {
    const todos = { ...miembros, [asociacion.nombre]: nueva }
    guardarMiembros(todos)
    setMiembros(todos)
  }

  function cambiarColor(nuevo) {
    guardarColor(asociacion.nombre, nuevo)
    setColor(nuevo)
    ponerAcento(nuevo)
  }

  function cambiarRoles(nuevos) {
    guardarRoles(asociacion.nombre, nuevos)
    setRoles(nuevos)
  }

  function borrarRol(r) {
    const resto = roles.filter((x) => x.id !== r.id)
    const destino = resto.at(-1)
    const afectados = lista.filter((m) => m.rol === r.id).length
    if (!confirm(`¿Eliminar el rol ${r.nombre}?${afectados ? ` Sus ${afectados} miembros pasarán a ${destino.nombre}.` : ''}`)) return
    cambiar(lista.map((m) => (m.rol === r.id ? { ...m, rol: destino.id } : m)))
    cambiarRoles(resto)
    if (filtroRol === r.id) setFiltroRol('')
  }

  function cambiarSolicitudes(nuevas) {
    guardarSolicitudes(asociacion.nombre, nuevas)
    setSolicitudes(nuevas)
  }

  function aceptar(s) {
    if (!lista.some((m) => m.id === s.id)) cambiar([...lista, { id: s.id, nombre: s.nombre, rol: roles.at(-1).id }])
    cambiarSolicitudes(solicitudes.filter((x) => x.id !== s.id))
    setNota(`${s.nombre} ya es miembro de ${asociacion.nombre}.`)
  }

  function rechazar(s) {
    cambiarSolicitudes(solicitudes.filter((x) => x.id !== s.id))
    setNota(`Has rechazado la solicitud de ${s.nombre}.`)
  }

  function expulsar(m) {
    if (!confirm(`¿Expulsar a ${m.nombre} de ${asociacion.nombre}?`)) return
    cambiar(lista.filter((x) => x.id !== m.id))
    setNota(`${m.nombre} ya no es miembro de ${asociacion.nombre}.`)
  }

  function renombrar(m) {
    const nombre = prompt(`Nuevo nombre para ${m.nombre}:`, m.nombre)?.trim()
    if (nombre) cambiar(lista.map((x) => (x.id === m.id ? { ...x, nombre } : x)))
  }

  // Cierra el menú del engranaje antes de la acción.
  const opcion = (accion, m) => (e) => {
    e.currentTarget.closest('details').open = false
    accion(m)
  }

  const ficha = (m) => (
    <>
      <div>
        <h3>{m.nombre}</h3>
        <p className="uni">{m.id === yo.id ? 'Tú' : m.id}</p>
      </div>
      <details className="engranaje">
        <summary aria-label={`Opciones de ${m.nombre}`}><IconoEngranaje /></summary>
        <div className="engranaje-menu">
          <button type="button" onClick={opcion(renombrar, m)}>Editar nombre</button>
          <button type="button" onClick={opcion(expulsar, m)}>Expulsar</button>
        </div>
      </details>
      <div className="miembro-acciones">
        <select
          aria-label={`Rol de ${m.nombre}`}
          value={rolDe(m).id}
          onChange={(e) => cambiar(lista.map((x) => (x.id === m.id ? { ...x, rol: e.target.value } : x)))}
        >
          {roles.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
        </select>
      </div>
    </>
  )

  const cuadros = roles.map((r) => {
    const suyos = visibles.filter((m) => rolDe(m).id === r.id)
    if (!suyos.length) return null
    const abierto = suyos.find((m) => m.id === elegido)
    return (
      <section key={r.id} className="rol-grupo" style={{ '--rol': r.color }} aria-label={r.nombre}>
        <h3><i className="muestra" aria-hidden="true" />{r.nombre}<span>{suyos.length}</span></h3>
        <ul className="cuadros">
          {suyos.map((m) => (
            <li key={m.id}>
              <button type="button" className="cuadro" aria-pressed={m.id === elegido} onClick={() => setElegido(m.id === elegido ? null : m.id)}>
                <span className="iniciales" aria-hidden="true">{iniciales(m.nombre)}</span>
                <span className="cuadro-nombre">{m.id === yo.id ? `${m.nombre} (tú)` : m.nombre}</span>
              </button>
            </li>
          ))}
        </ul>
        {abierto && <div className="miembro">{ficha(abierto)}</div>}
      </section>
    )
  })

  return (
    <main>
      <Cabecera titulo={asociacion.nombre} sub={asociacion.universidad} />
      <section className="agenda">
        {nota && <p className="nota" role="status">{nota}</p>}
        <div className="grupo">
          <h2>Color de etiqueta</h2>
          <label className="color-etiqueta">
            <span className="etiqueta" style={{ background: color, color: textoSobre(color) }}>{asociacion.nombre}</span>
            <input className="color" type="color" aria-label="Color de la etiqueta en los eventos" value={color} onChange={(e) => cambiarColor(e.target.value)} />
          </label>
        </div>
        <div className="grupo">
          <div className="grupo-cabecera">
            <h2>Miembros ({lista.length})</h2>
            <div className="vistas" role="group" aria-label="Vista de miembros">
              <button type="button" aria-label="Agrupar por rol" aria-pressed={vista === 'cuadros'} onClick={() => setVista('cuadros')}>
                <IconoCuadros />
              </button>
              <button type="button" aria-label="Ver en lista" aria-pressed={vista === 'lista'} onClick={() => setVista('lista')}>
                <IconoLista />
              </button>
            </div>
          </div>

          <div className="gestion-botones">
            <button type="button" className="avisar" onClick={() => setHoja('roles')}>Administrar roles</button>
            <button type="button" className="avisar" data-pendientes={solicitudes.length || undefined} onClick={() => setHoja('solicitudes')}>
              Solicitudes ({solicitudes.length})
            </button>
          </div>

          {lista.length > 0 && (
            <div className="herramientas">
              <input
                className="buscador"
                type="search"
                aria-label="Buscar miembros por nombre"
                placeholder="Buscar por nombre"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
              />
              <select className="selector" aria-label="Filtrar por rol" value={filtroRol} onChange={(e) => setFiltroRol(e.target.value)}>
                <option value="">Todos los roles</option>
                {roles.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
            </div>
          )}

          {!lista.length ? (
            <p className="vacio">La asociación no tiene miembros. Revisa las solicitudes para aceptar a los primeros.</p>
          ) : !visibles.length ? (
            <p className="vacio">Ningún miembro coincide con la búsqueda o el filtro de rol.</p>
          ) : vista === 'cuadros' ? (
            <div className="por-rol">{cuadros}</div>
          ) : (
            <ul className="eventos">
              {visibles.map((m) => (
                <li key={m.id} className="miembro" style={{ '--rol': rolDe(m).color }}>{ficha(m)}</li>
              ))}
            </ul>
          )}
        </div>
        <ListaProximos
          titulo="Eventos programados"
          eventos={proximos(eventos, asociacion.nombre)}
          vacio="No tienes eventos programados. Añade uno con el botón de arriba."
          asociacion={asociacion}
          onPublicar={onPublicar}
        />
        <button type="button" className="avisar" onClick={() => onIr('calendario')}>‹ Volver al calendario</button>
      </section>

      {hoja === 'roles' && (
        <HojaRoles
          roles={roles}
          cuantos={(r) => lista.filter((m) => rolDe(m).id === r.id).length}
          onCambiar={cambiarRoles}
          onBorrar={borrarRol}
          onCerrar={() => setHoja(null)}
        />
      )}
      {hoja === 'solicitudes' && (
        <HojaSolicitudes solicitudes={solicitudes} onAceptar={aceptar} onRechazar={rechazar} onCerrar={() => setHoja(null)} />
      )}
    </main>
  )
}
