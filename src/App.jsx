import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Auth, { ResetPassword } from './Auth.jsx'
import Books from './Books.jsx'
import Loans from './Loans.jsx'
import Readers from './Readers.jsx'

export default function App() {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [tab, setTab] = useState('books')
  const [recovering, setRecovering] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return setProfile(null)
    supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => setProfile(data))
  }, [session])

  if (session === undefined) return <p className="center muted">Carregando…</p>
  if (!session) return <Auth />
  if (recovering) return <ResetPassword onDone={() => setRecovering(false)} />

  const isAdmin = profile?.role === 'admin'
  const tabs = [
    ['books', 'Livros'],
    ['loans', 'Empréstimos'],
    ...(isAdmin ? [['readers', 'Leitores']] : []),
  ]

  return (
    <>
      <header className="topbar">
        <strong className="brand">BookLoan</strong>
        <nav>
          {tabs.map(([id, label]) => (
            <button key={id} className={tab === id ? 'tab on' : 'tab'} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="who">
          <span>{profile?.full_name || session.user.email}</span>
          <span className="badge">{isAdmin ? 'Bibliotecário' : 'Leitor'}</span>
          <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Sair</button>
        </div>
      </header>
      <main className="page">
        {tab === 'books' && <Books isAdmin={isAdmin} />}
        {tab === 'loans' && <Loans isAdmin={isAdmin} userId={session.user.id} />}
        {tab === 'readers' && isAdmin && <Readers selfId={session.user.id} />}
      </main>
    </>
  )
}
