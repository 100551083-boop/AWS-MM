import { useState } from 'react'
import { ETIQUETAS } from './datos.js'
import { leerEnlaces } from './calendario.js'

// shortcut: tope pensado para que quepa en localStorage; con backend (S3) se puede subir mucho.
const MAX_DOCUMENTO = 1024 * 1024
const LADO_FOTO = 1280

const leerArchivo = (f) =>
  new Promise((ok, mal) => {
    const r = new FileReader()
    r.onload = () => ok(r.result)
    r.onerror = () => mal(r.error)
    r.readAsDataURL(f)
  })

// Las fotos del móvil pesan varios MB: se reducen a JPEG de LADO_FOTO px para que quepan.
async function reducirFoto(f) {
  const img = await createImageBitmap(f)
  const k = Math.min(1, LADO_FOTO / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k)
  c.height = Math.round(img.height * k)
  const g = c.getContext('2d')
  g.fillStyle = '#fff' // las transparencias de un PNG saldrían negras en JPEG
  g.fillRect(0, 0, c.width, c.height)
  g.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.8)
}

// Hoja a pantalla completa para que una asociación publique un evento.
export default function FormEvento({ asociacion, fecha, onCancelar, onPublicar }) {
  const [enviando, setEnviando] = useState(false)

  async function enviar(ev) {
    ev.preventDefault()
    const form = ev.currentTarget // tras un await, ev.currentTarget ya es null
    const datos = new FormData(form)
    const etiquetas = datos.getAll('etiquetas')
    const marcar = (campo, mensaje) => {
      campo.setCustomValidity(mensaje)
      campo.reportValidity()
    }
    // HTML no sabe exigir "al menos una casilla": lo marcamos a mano en la primera.
    if (!etiquetas.length) return marcar(form.elements.etiquetas[0], 'Elige al menos una categoría.')
    const { enlaces, invalido } = leerEnlaces(datos.get('enlaces'))
    if (invalido) return marcar(form.elements.enlaces, `"${invalido}" no es un enlace web válido.`)
    const archivos = datos.getAll('adjuntos').filter((f) => f.size)
    const grande = archivos.find((f) => !f.type.startsWith('image/') && f.size > MAX_DOCUMENTO)
    if (grande) return marcar(form.elements.adjuntos, `"${grande.name}" pasa de 1 MB.`)

    setEnviando(true)
    try {
      const adjuntos = await Promise.all(
        archivos.map(async (f) => {
          const foto = f.type.startsWith('image/')
          return { nombre: f.name, tipo: foto ? 'image/jpeg' : f.type, url: await (foto ? reducirFoto(f) : leerArchivo(f)) }
        }),
      )
      publicar(datos, etiquetas, adjuntos, enlaces)
    } catch (error) {
      setEnviando(false)
      marcar(form.elements.adjuntos, error.name === 'QuotaExceededError'
        ? 'Los archivos no caben en este dispositivo. Quita alguno o usa fotos más ligeras.'
        : `No se pudo leer un archivo (${error.message}).`)
    }
  }

  function publicar(datos, etiquetas, adjuntos, enlaces) {
    const d = Object.fromEntries(datos)
    onPublicar({
      etiquetas,
      adjuntos,
      enlaces,
      // sin crypto.randomUUID: no existe al abrir la app por http desde el móvil (contexto no seguro)
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      asociacion: asociacion.nombre,
      universidad: asociacion.universidad,
      titulo: d.titulo.trim(),
      fecha: d.fecha,
      hora: d.hora,
      lugar: d.lugar.trim(),
      descripcion: d.descripcion.trim(),
    })
  }

  return (
    <div
      className="hoja"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-hoja"
      onKeyDown={(e) => e.key === 'Escape' && onCancelar()}
    >
      <div className="hoja-in">
        <div className="hoja-cabecera">
          <h2 id="titulo-hoja">Nuevo evento</h2>
          <button type="button" onClick={onCancelar}>Cancelar</button>
        </div>
        <form onSubmit={enviar}>
          <p className="autor">
            Publicas como <strong>{asociacion.nombre}</strong>, de {asociacion.universidad}.
            Lo verán todos los usuarios de SEA.
          </p>
          {/* pattern exige algo más que espacios */}
          <label>
            Título
            <input name="titulo" required pattern=".*\S.*" maxLength={80} autoFocus />
          </label>
          <div className="fila">
            <label>
              Fecha
              <input name="fecha" type="date" required defaultValue={fecha} />
            </label>
            <label>
              Hora
              <input name="hora" type="time" required />
            </label>
          </div>
          <label>
            Lugar
            <input name="lugar" required pattern=".*\S.*" maxLength={120} />
          </label>
          <fieldset className="categorias" onChange={(e) => e.currentTarget.elements.etiquetas[0].setCustomValidity('')}>
            <legend>Categorías</legend>
            {ETIQUETAS.map((t) => (
              <label key={t}>
                <input type="checkbox" name="etiquetas" value={t} />
                {t}
              </label>
            ))}
          </fieldset>
          <label>
            Descripción (opcional)
            <textarea name="descripcion" rows={4} maxLength={500} />
          </label>
          <label>
            Fotos y documentos (opcional)
            <input name="adjuntos" type="file" multiple onChange={(e) => e.target.setCustomValidity('')} />
          </label>
          <label>
            Enlaces (opcional, uno por línea)
            <textarea name="enlaces" rows={2} placeholder="https://…" onChange={(e) => e.target.setCustomValidity('')} />
          </label>
          <button type="submit" className="enviar" disabled={enviando}>{enviando ? 'Publicando…' : 'Publicar evento'}</button>
        </form>
      </div>
    </div>
  )
}
