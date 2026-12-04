import { useEffect, useState } from 'react'
import { existeCuenta, comprobarCuenta, crearCuenta } from './datos.js'
import { BotonAtras, useAtras } from './Atras.jsx'
import { CODIGO_PRUEBA, LONGITUD_MINIMA, errorRegistro, normalizarCorreo } from './acceso.js'

// Pantalla previa al calendario: iniciar sesión o crear cuenta.
export default function Acceso({ onEntrar }) {
  const [vista, setVista] = useState('entrar')
  return (
    <div className="app">
      <header className="barra">
        <span className="barra-izq">
          <BotonAtras />
          <span className="marca">Calendario SEA</span>
        </span>
      </header>
      {vista === 'entrar'
        ? <Entrar onEntrar={onEntrar} onCrear={() => setVista('registro')} />
        : <Registro onEntrar={onEntrar} onVolver={() => setVista('entrar')} />}
    </div>
  )
}

function Entrar({ onEntrar, onCrear }) {
  const [error, setError] = useState('')
  const [conectando, setConectando] = useState('')

  function enviar(ev) {
    ev.preventDefault()
    const datos = Object.fromEntries(new FormData(ev.currentTarget))
    const correo = normalizarCorreo(datos.correo)
    if (!existeCuenta(correo)) return setError('No hay ninguna cuenta con este correo. Puedes crear una abajo.')
    if (!comprobarCuenta(correo, datos.contrasena)) return setError('La contraseña no es correcta.')
    onEntrar({ correo, proveedor: 'correo' })
  }

  // PROVISIONAL: simula la ida y vuelta de OAuth; con backend, aquí se redirige al proveedor real.
  function conectar(proveedor) {
    setError('')
    setConectando(proveedor)
    setTimeout(() => onEntrar({ correo: '', proveedor }), 900)
  }

  return (
    <main className="acceso">
      <div className="acceso-cabecera">
        <p>Plataforma SEA</p>
        <h1>Inicia sesión</h1>
      </div>
      <div className="tarjeta aparece">
        <form className="campos" onSubmit={enviar} onInput={() => setError('')}>
          <label>
            Correo
            <input name="correo" type="email" required autoComplete="email" />
          </label>
          <label>
            Contraseña
            <input name="contrasena" type="password" required autoComplete="current-password" />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="enviar" disabled={!!conectando}>Entrar</button>
        </form>
        <p className="separador">o</p>
        {[['google', 'Google', 'G'], ['aws', 'AWS', 'aws']].map(([id, nombre, sigla]) => (
          <button key={id} type="button" className="alt" disabled={!!conectando} onClick={() => conectar(id)}>
            <span className="sigla" aria-hidden="true">{sigla}</span>
            {conectando === id ? `Conectando con ${nombre}…` : `Continuar con ${nombre}`}
          </button>
        ))}
      </div>
      <p className="pie aparece" style={{ animationDelay: '120ms' }}>
        ¿No tienes cuenta?{' '}
        <button type="button" className="enlace" onClick={onCrear}>Crea una nueva</button>
      </p>
    </main>
  )
}

// Pasos: 0 correo · 1 contraseña · 2 repetirla · 3 enviando el correo · 4 código.
function Registro({ onEntrar, onVolver }) {
  const [paso, setPaso] = useState(0)
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [repetida, setRepetida] = useState('')
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const normalizado = normalizarCorreo(correo)
  const verificando = paso >= 3

  // PROVISIONAL: no se envía ningún correo; solo se finge la espera.
  useEffect(() => {
    if (paso !== 3) return
    const t = setTimeout(() => setPaso(4), 1600)
    return () => clearTimeout(t)
  }, [paso])

  function siguiente(ev) {
    ev.preventDefault()
    const fallo =
      errorRegistro({ correo, contrasena, repetida }, paso) ||
      (existeCuenta(normalizado) ? 'Ya hay una cuenta con este correo. Vuelve atrás e inicia sesión.' : '')
    setError(fallo)
    if (!fallo) setPaso(paso + 1)
  }

  function verificar(ev) {
    ev.preventDefault()
    if (codigo !== CODIGO_PRUEBA) return setError('El código no es correcto. Revisa el correo e inténtalo otra vez.')
    crearCuenta(normalizado, contrasena)
    onEntrar({ correo: normalizado, proveedor: 'correo' })
  }

  function irAPaso(p) {
    setError('')
    setCodigo('')
    setPaso(p)
  }
  const volver = () => (verificando ? irAPaso(2) : onVolver())
  const reenviar = () => irAPaso(3)
  useAtras(true, volver)

  return (
    <main className="acceso">
      <div className="acceso-cabecera">
        <button type="button" className="volver" onClick={volver}>‹ Volver</button>
        <p>{verificando ? 'Último paso' : `Paso ${paso + 1} de 3`}</p>
        <h1>{verificando ? 'Verifica tu correo' : 'Crea tu cuenta'}</h1>
      </div>

      {!verificando && (
        // noValidate: validamos a mano para avanzar campo a campo con mensajes propios.
        <form className="tarjeta campos" onSubmit={siguiente} noValidate>
          <label className="aparece">
            Correo
            <input type="email" autoComplete="email" autoFocus value={correo} onChange={(e) => setCorreo(e.target.value)} />
          </label>
          {paso >= 1 && (
            <label className="aparece">
              Contraseña
              <input type="password" autoComplete="new-password" autoFocus value={contrasena} onChange={(e) => setContrasena(e.target.value)} />
              <small>Mínimo {LONGITUD_MINIMA} caracteres.</small>
            </label>
          )}
          {paso >= 2 && (
            <label className="aparece">
              Repite la contraseña
              <input type="password" autoComplete="new-password" autoFocus value={repetida} onChange={(e) => setRepetida(e.target.value)} />
            </label>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="enviar">{paso < 2 ? 'Siguiente' : 'Crear cuenta'}</button>
        </form>
      )}

      {paso === 3 && (
        <div className="tarjeta aparece" role="status">
          <p>Enviando un código de verificación a <strong>{normalizado}</strong>…</p>
          <div className="progreso"><i /></div>
        </div>
      )}

      {paso === 4 && (
        <form className="tarjeta campos aparece" onSubmit={verificar}>
          <p>Te hemos enviado un código de 6 cifras a <strong>{normalizado}</strong>.</p>
          <label>
            Código de verificación
            <input
              className="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="\d{6}"
              required
              autoFocus
              value={codigo}
              onChange={(e) => { setError(''); setCodigo(e.target.value.replace(/\D/g, '')) }}
            />
          </label>
          <p className="pista">Versión de prueba: el código es <strong>{CODIGO_PRUEBA}</strong>.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="enviar">Verificar y entrar</button>
          <button type="button" className="enlace" onClick={reenviar}>Reenviar código</button>
        </form>
      )}
    </main>
  )
}
