import { useEffect, useState } from 'react'
import { ASOCIACIONES, ETIQUETAS, cargarEventos, guardarEvento, cargarAvisos, guardarAvisos, cargarSesion, guardarSesion, cargarColor, ponerAcento } from './datos.js'
import { diasDelMes, iso, deIso, filtrarPorEtiquetas, avisosPendientes, MINUTOS_AVISO, textoSobre } from './calendario.js'
import FormEvento from './FormEvento.jsx'
import Acceso from './Acceso.jsx'
import { MenuUsuario, PantallaCuenta } from './Cuenta.jsx'
import { BotonAtras, useAtras } from './Atras.jsx'

const ahora = new Date()
const HOY = iso(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
const SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
// Etiqueta con el nombre de la asociación, en el color que ella haya elegido.
function Etiqueta({ asociacion }) {
  const color = cargarColor(asociacion)
  return <span className="etiqueta" style={{ background: color, color: textoSobre(color) }}>{asociacion}</span>
}
const mayuscula = (t) => t[0].toUpperCase() + t.slice(1)
const fechaLarga = (f) =>
  mayuscula(deIso(f).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))

// PROVISIONAL: sin login, el rol se elige a mano. Visible en `npm run dev` o con ?dev en la URL.
const MODO_DEV = import.meta.env.DEV || new URLSearchParams(location.search).has('dev')
// Notification no existe en contextos no seguros (http desde el móvil) ni en Safari iOS fuera de una PWA.
const hayNotificaciones = 'Notification' in window

export default function App() {
  const [sesion, setSesion] = useState(cargarSesion)
  function cambiarSesion(s) {
    guardarSesion(s)
    setSesion(s)
  }
  if (!sesion) return <Acceso onEntrar={cambiarSesion} />
  return <Calendario sesion={sesion} onSalir={() => cambiarSesion(null)} />
}

function Calendario({ sesion, onSalir }) {
  const [pantalla, setPantalla] = useState('calendario')
  const [rol, setRol] = useState('') // '' = usuario; si no, nombre de la asociación
  const [primerDia, setPrimerDia] = useState(() => new Date(ahora.getFullYear(), ahora.getMonth(), 1))
  const [seleccionado, setSeleccionado] = useState(HOY)
  const [eventos, setEventos] = useState(cargarEventos)
  const [formAbierto, setFormAbierto] = useState(false)
  const [filtro, setFiltro] = useState([])
  const [avisos, setAvisos] = useState(cargarAvisos)
  const [nota, setNota] = useState('')
  const [detalle, setDetalle] = useState(null) // id del evento abierto

  useAtras(pantalla !== 'calendario', () => setPantalla('calendario'))
  useAtras(!!detalle, () => setDetalle(null))

  const anio = primerDia.getFullYear()
  const mes = primerDia.getMonth()
  const asociacion = ASOCIACIONES.find((a) => a.nombre === rol)
  // Con la cuenta de una asociación, la web toma su color.
  useEffect(() => {
    ponerAcento(asociacion && cargarColor(asociacion.nombre))
    return () => ponerAcento()
  }, [asociacion])
  const visibles = filtrarPorEtiquetas(eventos, filtro)

  // Por día, el color de la etiqueta de cada evento: así cada cuadradito es de su asociación.
  const porDia = {}
  for (const e of visibles) (porDia[e.fecha] ??= []).push(cargarColor(e.asociacion))
  const abierto = eventos.find((e) => e.id === detalle)
  const delDia = visibles.filter((e) => e.fecha === seleccionado).sort((a, b) => a.hora.localeCompare(b.hora))

  function actualizarAvisos(nuevos) {
    guardarAvisos(nuevos)
    setAvisos(nuevos)
  }

  // Solo avisa con la app abierta; para avisar con ella cerrada hará falta backend + push.
  useEffect(() => {
    if (!hayNotificaciones) return
    function revisar() {
      if (Notification.permission !== 'granted') return
      const pendientes = avisosPendientes(eventos, avisos, new Date())
      if (!pendientes.length) return
      for (const e of pendientes) new Notification(e.titulo, { body: `Hoy a las ${e.hora} · ${e.lugar}`, tag: e.id })
      actualizarAvisos({ ...avisos, ...Object.fromEntries(pendientes.map((e) => [e.id, true])) })
    }
    revisar()
    const t = setInterval(revisar, 30_000)
    return () => clearInterval(t)
  }, [eventos, avisos])

  async function alternarAviso(id) {
    setNota('')
    if (id in avisos) {
      const { [id]: _, ...resto } = avisos
      actualizarAvisos(resto)
      return
    }
    if (!hayNotificaciones) return setNota('Este navegador no permite avisos.')
    if ((await Notification.requestPermission()) !== 'granted') {
      return setNota('Has bloqueado los avisos. Actívalos en los ajustes del navegador.')
    }
    actualizarAvisos({ ...avisos, [id]: false })
  }

  const alternarEtiqueta = (t) => setFiltro((f) => (f.includes(t) ? f.filter((x) => x !== t) : [...f, t]))

  function irAMes(fecha) {
    const nuevo = new Date(fecha.getFullYear(), fecha.getMonth(), 1)
    setPrimerDia(nuevo)
    const esEsteMes = nuevo.getFullYear() === ahora.getFullYear() && nuevo.getMonth() === ahora.getMonth()
    setSeleccionado(esEsteMes ? HOY : iso(nuevo.getFullYear(), nuevo.getMonth(), 1))
  }

  function guardar(evento) {
    guardarEvento(evento)
    setEventos(cargarEventos())
  }

  function publicar(evento) {
    guardar(evento)
    irAMes(deIso(evento.fecha))
    setSeleccionado(evento.fecha)
    setFormAbierto(false)
  }

  return (
    <div className="app">
      <header className="barra">
        <span className="barra-izq">
          <BotonAtras />
          <span className="marca">Calendario SEA</span>
        </span>
        <div className="barra-der">
          {MODO_DEV && (
            <label className="dev" title="Provisional hasta que haya login">
              <abbr title="Opción de desarrollador">DEV</abbr>
              <select aria-label="Ver la app como" value={rol} onChange={(e) => {
                setRol(e.target.value)
                setFormAbierto(false)
                if (pantalla === 'gestion') setPantalla('calendario')
              }}>
                <option value="">Usuario</option>
                <optgroup label="Asociación">
                  {ASOCIACIONES.map((a) => <option key={a.nombre} value={a.nombre}>{a.nombre}</option>)}
                </optgroup>
              </select>
            </label>
          )}
          <MenuUsuario sesion={sesion} asociacion={asociacion} pantalla={pantalla} onIr={(p) => { setPantalla(p); setFormAbierto(false); setDetalle(null) }} onSalir={onSalir} />
        </div>
      </header>

      {pantalla !== 'calendario' ? (
        <PantallaCuenta pantalla={pantalla} sesion={sesion} asociacion={asociacion} eventos={eventos} onIr={setPantalla} onPublicar={guardar} />
      ) : abierto ? (
        <DetalleEvento e={abierto} avisado={abierto.id in avisos} nota={nota} onAvisar={() => alternarAviso(abierto.id)} />
      ) : (
        <main>
          <nav className="filtros" aria-label="Filtrar por categoría">
            <button type="button" aria-pressed={!filtro.length} onClick={() => setFiltro([])}>Todas</button>
            {ETIQUETAS.map((t) => (
              <button key={t} type="button" aria-pressed={filtro.includes(t)} onClick={() => alternarEtiqueta(t)}>
                {t}
              </button>
            ))}
          </nav>

          <section className="mes" aria-label="Calendario mensual">
            <div className="mes-cabecera">
              <h1 aria-live="polite">
                {mayuscula(primerDia.toLocaleDateString('es-ES', { month: 'long' }))}
                <span>{anio}</span>
              </h1>
              <button type="button" aria-label="Mes anterior" onClick={() => irAMes(new Date(anio, mes - 1, 1))}>‹</button>
              <button type="button" aria-label="Mes siguiente" onClick={() => irAMes(new Date(anio, mes + 1, 1))}>›</button>
            </div>
            <div className="semana" aria-hidden="true">
              {SEMANA.map((d) => <span key={d}>{d}</span>)}
            </div>
            <div className="dias">
              {diasDelMes(anio, mes).map((f, i) =>
                f ? (
                  <button
                    key={f}
                    type="button"
                    className="dia"
                    aria-pressed={f === seleccionado}
                    aria-label={`${fechaLarga(f)}${porDia[f] ? `, ${porDia[f].length} ${porDia[f].length === 1 ? 'evento' : 'eventos'}` : ''}`}
                    data-hoy={f === HOY || undefined}
                    onClick={() => setSeleccionado(f)}
                  >
                    <span className="num">{Number(f.slice(8))}</span>
                    <span className="marcas">
                      {porDia[f]?.slice(0, 3).map((c, j) => <i key={j} style={{ background: c }} />)}
                    </span>
                  </button>
                ) : (
                  <span key={`hueco-${i}`} />
                ),
              )}
            </div>
          </section>

          <section className="agenda">
            <h2>{fechaLarga(seleccionado)}</h2>
            {nota && <p className="nota" role="status">{nota}</p>}
            {delDia.length ? (
              <ul className="eventos">
                {delDia.map((e) => (
                  <li key={e.id}>
                    <button type="button" className="evento evento-fila" onClick={() => { setDetalle(e.id); scrollTo(0, 0) }}>
                      <time className="hora" dateTime={`${e.fecha}T${e.hora}`}>{e.hora}</time>
                      <span className="cuerpo">
                        <Etiqueta asociacion={e.asociacion} />
                        <span className="titulo">{e.titulo}</span>
                        <span className="lugar">{e.lugar}</span>
                      </span>
                      <span aria-hidden="true">›</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="vacio">
                {filtro.length
                  ? `No hay eventos de ${filtro.join(', ')} este día.`
                  : `No hay eventos este día. Los días con cuadraditos de color tienen eventos${asociacion ? ', o publica uno tú.' : '.'}`}
              </p>
            )}
          </section>
        </main>
      )}

      {asociacion && pantalla === 'calendario' && !abierto && (
        <button type="button" className="publicar" onClick={() => setFormAbierto(true)}>
          Publicar evento
        </button>
      )}
      {asociacion && formAbierto && (
        <FormEvento
          asociacion={asociacion}
          fecha={seleccionado}
          onCancelar={() => setFormAbierto(false)}
          onPublicar={publicar}
        />
      )}
    </div>
  )
}

// Página de un evento con toda su información.
function DetalleEvento({ e, avisado, nota, onAvisar }) {
  const futuro = new Date(`${e.fecha}T${e.hora}`) > new Date()
  return (
    <main>
      <div className="mes-cabecera">
        <h1>{e.titulo}<span>{fechaLarga(e.fecha)} · {e.hora}</span></h1>
      </div>
      <section className="agenda">
        {nota && <p className="nota" role="status">{nota}</p>}
        <article className="cuerpo ficha-evento">
          <Etiqueta asociacion={e.asociacion} />
          <p className="lugar">{e.lugar}</p>
          <p className="uni">{e.universidad}</p>
          {e.adjuntos.filter((a) => a.tipo.startsWith('image/')).map((a, j) => (
            <img key={j} className="foto" src={a.url} alt={a.nombre} loading="lazy" />
          ))}
          {(e.enlaces.length > 0 || e.adjuntos.some((a) => !a.tipo.startsWith('image/'))) && (
            <ul className="enlaces">
              {e.enlaces.map((u) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{u}</a></li>)}
              {e.adjuntos.filter((a) => !a.tipo.startsWith('image/')).map((a, j) => (
                <li key={j}><a href={a.url} download={a.nombre}>📎 {a.nombre}</a></li>
              ))}
            </ul>
          )}
          {e.descripcion && <p className="desc">{e.descripcion}</p>}
          {e.etiquetas.length > 0 && (
            <ul className="tags" aria-label="Categorías">
              {e.etiquetas.map((t) => <li key={t}>{t}</li>)}
            </ul>
          )}
          {futuro && (
            <button type="button" className="avisar" aria-pressed={avisado} onClick={onAvisar}>
              {avisado ? `Te avisaremos ${MINUTOS_AVISO} min antes ✓` : 'Avisarme'}
            </button>
          )}
        </article>
      </section>
    </main>
  )
}
