import { useEffect, useRef, useSyncExternalStore } from 'react'

// Pila de niveles abiertos: cada pantalla más profunda registra cómo cerrarse y el botón ‹ de la barra cierra el último.
const pila = []
const oyentes = new Set()
const avisar = () => oyentes.forEach((f) => f())
const suscribir = (f) => (oyentes.add(f), () => oyentes.delete(f))

export function useAtras(activo, volver) {
  const ref = useRef(volver)
  useEffect(() => { ref.current = volver })
  useEffect(() => {
    if (!activo) return
    const nivel = () => ref.current()
    pila.push(nivel)
    avisar()
    return () => {
      pila.splice(pila.indexOf(nivel), 1)
      avisar()
    }
  }, [activo])
}

export function BotonAtras() {
  const hay = useSyncExternalStore(suscribir, () => pila.length > 0)
  if (!hay) return null
  return (
    <button type="button" className="atras" aria-label="Atrás" onClick={() => { pila.at(-1)(); scrollTo(0, 0) }}>‹</button>
  )
}
