import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { Modal, Field, fmtDate } from './ui'

const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)

export default function Loans({ isAdmin, userId }) {
  const [loans, setLoans] = useState([])
  const [books, setBooks] = useState([])
  const [readers, setReaders] = useState([])
  const [modal, setModal] = useState(null) // { type: 'new' | 'edit', ... }
  const [error, setError] = useState(null)

  async function load() {
    let query = supabase
      .from('loans')
      .select('*, books(title), profiles(full_name)')
      .order('loaned_at', { ascending: false })
    if (!isAdmin) query = query.eq('user_id', userId)
    const { data, error } = await query
    if (error) setError(error.message)
    else setLoans(data)
  }

  useEffect(() => {
    load()
    if (isAdmin) {
      supabase.from('books').select('id,title,available_copies').order('title').then(({ data }) => setBooks(data ?? []))
      supabase.from('profiles').select('id,full_name').order('full_name').then(({ data }) => setReaders(data ?? []))
    }
  }, [isAdmin])

  const DENIED = 'O banco recusou a alteração (sem permissão / RLS). Rode o SQL de políticas no Supabase.'

  // Devolve um erro (ou null). Confere se a linha realmente foi alterada.
  async function adjustCopies(bookId, delta) {
    const { data, error } = await supabase.from('books').select('available_copies').eq('id', bookId).single()
    if (error) return error.message
    const { data: up, error: e2 } = await supabase
      .from('books')
      .update({ available_copies: data.available_copies + delta })
      .eq('id', bookId)
      .select('id')
    if (e2) return e2.message
    return up.length ? null : DENIED
  }

  async function create(e) {
    e.preventDefault()
    setError(null)
    const f = modal
    const { data, error } = await supabase
      .from('loans')
      .insert({
        user_id: f.user_id,
        book_id: Number(f.book_id),
        due_at: new Date(f.due_at + 'T23:59:00').toISOString(),
        status: 'active',
      })
      .select('id')
    if (error) return setError(error.message)
    if (!data.length) return setError(DENIED)
    const err = await adjustCopies(Number(f.book_id), -1)
    if (err) setError('Empréstimo criado, mas o estoque não foi atualizado: ' + err)
    setModal(null)
    refreshAll()
  }

  async function giveBack(l) {
    setError(null)
    const { data, error } = await supabase
      .from('loans')
      .update({ returned_at: new Date().toISOString(), status: 'returned' })
      .eq('id', l.id)
      .select('id')
    if (error) return setError('Devolução: ' + error.message)
    if (!data.length) return setError(DENIED)
    const err = await adjustCopies(l.book_id, +1)
    if (err) setError('Devolvido, mas o estoque não foi atualizado: ' + err)
    refreshAll()
  }

  async function saveDue(e) {
    e.preventDefault()
    setError(null)
    const { data, error } = await supabase
      .from('loans')
      .update({ due_at: new Date(modal.due_at + 'T23:59:00').toISOString() })
      .eq('id', modal.id)
      .select('id')
    setModal(null)
    if (error) return setError('Prazo: ' + error.message)
    if (!data.length) return setError(DENIED)
    load()
  }

  async function remove(l) {
    if (!confirm('Excluir este empréstimo?')) return
    setError(null)
    const { data, error } = await supabase.from('loans').delete().eq('id', l.id).select('id')
    if (error) return setError('Exclusão: ' + error.message)
    if (!data.length) return setError(DENIED)
    if (l.status !== 'returned') await adjustCopies(l.book_id, +1)
    refreshAll()
  }

  function refreshAll() {
    load()
    if (isAdmin) supabase.from('books').select('id,title,available_copies').order('title').then(({ data }) => setBooks(data ?? []))
  }

  const state = (l) =>
    l.status === 'returned' ? ['Devolvido', 'done'] : new Date(l.due_at) < new Date() ? ['Atrasado', 'late'] : ['Em andamento', 'active']

  return (
    <section>
      <div className="bar">
        <h1>{isAdmin ? 'Empréstimos' : 'Meus empréstimos'}</h1>
        {isAdmin && (
          <button className="btn primary" onClick={() => setModal({ type: 'new', user_id: '', book_id: '', due_at: inDays(14) })}>
            Registrar empréstimo
          </button>
        )}
      </div>
      {error && <p className="msg error">{error}</p>}
      {loans.length === 0 && <p className="muted empty">Nenhum empréstimo registrado.</p>}
      <div className="table-wrap">
        {loans.length > 0 && (
          <table>
            <thead>
              <tr><th>Livro</th>{isAdmin && <th>Leitor</th>}<th>Retirada</th><th>Devolver até</th><th>Situação</th>{isAdmin && <th></th>}</tr>
            </thead>
            <tbody>
              {loans.map((l) => {
                const [label, cls] = state(l)
                return (
                  <tr key={l.id}>
                    <td>{l.books?.title}</td>
                    {isAdmin && <td>{l.profiles?.full_name}</td>}
                    <td>{fmtDate(l.loaned_at)}</td>
                    <td>{fmtDate(l.due_at)}</td>
                    <td><span className={`pill ${cls}`}>{label}</span></td>
                    {isAdmin && (
                      <td className="actions">
                        {l.status !== 'returned' && <button className="btn small" onClick={() => giveBack(l)}>Registrar devolução</button>}
                        {l.status !== 'returned' && <button className="btn small" onClick={() => setModal({ type: 'edit', id: l.id, due_at: l.due_at.slice(0, 10) })}>Alterar prazo</button>}
                        <button className="btn small danger" onClick={() => remove(l)}>Excluir</button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {modal?.type === 'new' && (
        <Modal title="Registrar empréstimo" onClose={() => setModal(null)}>
          <form onSubmit={create}>
            <Field label="Leitor">
              <select required value={modal.user_id} onChange={(e) => setModal({ ...modal, user_id: e.target.value })}>
                <option value="">Selecione…</option>
                {readers.map((r) => <option key={r.id} value={r.id}>{r.full_name}</option>)}
              </select>
            </Field>
            <Field label="Livro">
              <select required value={modal.book_id} onChange={(e) => setModal({ ...modal, book_id: e.target.value })}>
                <option value="">Selecione…</option>
                {books.filter((b) => b.available_copies > 0).map((b) => (
                  <option key={b.id} value={b.id}>{b.title} ({b.available_copies} disp.)</option>
                ))}
              </select>
            </Field>
            <Field label="Devolver até">
              <input type="date" required value={modal.due_at} onChange={(e) => setModal({ ...modal, due_at: e.target.value })} />
            </Field>
            {error && <p className="msg error">{error}</p>}
            <button className="btn primary wide">Registrar empréstimo</button>
          </form>
        </Modal>
      )}
      {modal?.type === 'edit' && (
        <Modal title="Alterar prazo" onClose={() => setModal(null)}>
          <form onSubmit={saveDue}>
            <Field label="Devolver até">
              <input type="date" required value={modal.due_at} onChange={(e) => setModal({ ...modal, due_at: e.target.value })} />
            </Field>
            <button className="btn primary wide">Salvar prazo</button>
          </form>
        </Modal>
      )}
    </section>
  )
}