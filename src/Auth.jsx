import { useState } from 'react'
import { supabase } from './supabase'
import { Field } from './ui'

export default function Auth() {
  const [mode, setMode] = useState('login') // login | signup | forgot
  const [form, setForm] = useState({ full_name: '', email: '', password: '' })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const go = (m) => { setMode(m); setMsg(null) }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      })
      if (error) setMsg({ type: 'error', text: 'E-mail ou senha incorretos.' })
    } else if (mode === 'signup') {
      // full_name vai nos metadados; o trigger do banco cria a linha em profiles
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { full_name: form.full_name } },
      })
      if (error) setMsg({ type: 'error', text: error.message })
      else if (!data.session)
        setMsg({ type: 'ok', text: 'Conta criada. Confirme o e-mail para entrar.' })
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(form.email, {
        redirectTo: window.location.origin,
      })
      if (error) setMsg({ type: 'error', text: error.message })
      else setMsg({ type: 'ok', text: 'Enviamos um link para o seu e-mail. Abra e escolha uma nova senha.' })
    }
    setBusy(false)
  }

  return (
    <main className="auth">
      <div className="auth-card">
        <h1>BookLoan</h1>
        <p className="muted">
          {mode === 'forgot' ? 'Recuperar senha' : 'Onde cada livro encontra seu leitor'}
        </p>
        <form onSubmit={submit}>
          {mode === 'signup' && (
            <Field label="Nome completo">
              <input required value={form.full_name} onChange={set('full_name')} />
            </Field>
          )}
          <Field label="E-mail">
            <input type="email" required value={form.email} onChange={set('email')} />
          </Field>
          {mode !== 'forgot' && (
            <Field label="Senha">
              <input type="password" required minLength={6} value={form.password} onChange={set('password')} />
            </Field>
          )}
          {msg && <p className={`msg ${msg.type}`}>{msg.text}</p>}
          <button className="btn primary wide" disabled={busy}>
            {mode === 'login' ? 'Entrar' : mode === 'signup' ? 'Criar conta' : 'Enviar link'}
          </button>
        </form>
        {mode === 'login' && (
          <div>
            <button className="link" onClick={() => go('forgot')}>Esqueci minha senha</button>
            <br />
            <button className="link" onClick={() => go('signup')}>Ainda não tenho conta</button>
          </div>
        )}
        {mode !== 'login' && (
          <button className="link" onClick={() => go('login')}>Voltar para o login</button>
        )}
      </div>
    </main>
  )
}

// Tela mostrada quando a pessoa chega pelo link do e-mail de recuperação
export function ResetPassword({ onDone }) {
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) return setMsg({ type: 'error', text: error.message })
    onDone()
  }

  return (
    <main className="auth">
      <div className="auth-card">
        <h1>Nova senha</h1>
        <p className="muted">Escolha a nova senha da sua conta</p>
        <form onSubmit={submit}>
          <Field label="Nova senha">
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {msg && <p className={`msg ${msg.type}`}>{msg.text}</p>}
          <button className="btn primary wide" disabled={busy}>Salvar nova senha</button>
        </form>
      </div>
    </main>
  )
}
