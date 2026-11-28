import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { Modal, Field } from './ui'

const empty = { title: '', author: '', isbn: '', category: '', description: '', cover_url: '', total_copies: 1 }

export default function Books({ isAdmin }) {
  const [books, setBooks] = useState([])
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null) // null | objeto (novo ou existente)
  const [viewing, setViewing] = useState(null) // livro aberto nos detalhes
  const [reqMsg, setReqMsg] = useState(null)
  const [reqBusy, setReqBusy] = useState(false)
  const [error, setError] = useState(null)

  async function load() {
    const { data, error } = await supabase.from('books').select('*').order('title')
    if (error) setError(error.message)
    else setBooks(data)
  }
  useEffect(() => { load() }, [])

  async function save(e) {
    e.preventDefault()
    setError(null)
    const f = editing
    const total = Number(f.total_copies)
    const payload = {
      title: f.title, author: f.author,
      isbn: f.isbn || null, category: f.category || null,
      description: f.description || null, cover_url: f.cover_url || null,
      total_copies: total,
    }
    let res
    if (f.id) {
      // mantém available_copies coerente quando o total muda
      const old = books.find((b) => b.id === f.id)
      payload.available_copies = Math.max(0, old.available_copies + (total - old.total_copies))
      res = await supabase.from('books').update(payload).eq('id', f.id)
    } else {
      payload.available_copies = total
      res = await supabase.from('books').insert(payload)
    }
    if (res.error) return setError(res.error.message)
    setEditing(null)
    load()
  }

  async function remove(b) {
    if (!confirm(`Excluir "${b.title}"?`)) return
    const { error } = await supabase.from('books').delete().eq('id', b.id)
    if (error) setError('Não foi possível excluir: o livro tem empréstimos registrados.')
    else load()
  }

  async function requestLoan(b) {
    setReqBusy(true)
    setReqMsg(null)
    // A função request_loan (SQL no banco) valida, cria o empréstimo e baixa o estoque de uma vez
    const { error } = await supabase.rpc('request_loan', { p_book_id: b.id })
    setReqBusy(false)
    if (error) return setReqMsg({ type: 'error', text: error.message })
    setViewing({ ...b, available_copies: b.available_copies - 1 })
    setReqMsg({ type: 'ok', text: 'Empréstimo solicitado! Prazo de 14 dias. Veja em "Empréstimos".' })
    load()
  }

  const shown = books.filter((b) =>
    `${b.title} ${b.author} ${b.isbn ?? ''} ${b.category ?? ''}`.toLowerCase().includes(q.toLowerCase())
  )
  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.value })

  return (
    <section>
      <div className="bar">
        <h1>Acervo</h1>
        <input className="search" placeholder="Buscar por título, autor, ISBN…" value={q} onChange={(e) => setQ(e.target.value)} />
        {isAdmin && <button className="btn primary" onClick={() => setEditing({ ...empty })}>Cadastrar livro</button>}
      </div>
      {error && <p className="msg error">{error}</p>}
      {shown.length === 0 && <p className="muted empty">Nenhum livro encontrado.{isAdmin && ' Cadastre o primeiro livro do acervo.'}</p>}
      <div className="grid">
        {shown.map((b) => (
          <article className="book" key={b.id} style={{ cursor: 'pointer' }} onClick={() => { setReqMsg(null); setViewing(b) }}>
            <div className="cover">
              {b.cover_url ? <img src={b.cover_url} alt="" /> : <span>{b.title.slice(0, 1)}</span>}
            </div>
            <div className="book-body">
              <h3>{b.title}</h3>
              <p className="muted">{b.author}{b.category ? ` · ${b.category}` : ''}</p>
              <p className={b.available_copies > 0 ? 'avail ok' : 'avail none'}>
                {b.available_copies} de {b.total_copies} disponíveis
              </p>
              {isAdmin && (
                <div className="row">
                  <button className="btn small" onClick={(e) => { e.stopPropagation(); setEditing({ ...b }) }}>Editar</button>
                  <button className="btn small danger" onClick={(e) => { e.stopPropagation(); remove(b) }}>Excluir</button>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {viewing && (
        <Modal title={viewing.title} onClose={() => setViewing(null)}>
          <div className="book" style={{ border: 0, padding: 0 }}>
            <div className="cover">
              {viewing.cover_url ? <img src={viewing.cover_url} alt="" /> : <span>{viewing.title.slice(0, 1)}</span>}
            </div>
            <div className="book-body">
              <p><strong>{viewing.author}</strong></p>
              {viewing.category && <p className="muted">Categoria: {viewing.category}</p>}
              {viewing.isbn && <p className="muted">ISBN: {viewing.isbn}</p>}
              <p className={viewing.available_copies > 0 ? 'avail ok' : 'avail none'}>
                {viewing.available_copies} de {viewing.total_copies} disponíveis
              </p>
            </div>
          </div>
          <p style={{ marginTop: '1rem' }}>{viewing.description || 'Este livro ainda não tem descrição.'}</p>
          {reqMsg && <p className={`msg ${reqMsg.type}`}>{reqMsg.text}</p>}
          {viewing.available_copies > 0 ? (
            <button className="btn primary wide" disabled={reqBusy} onClick={() => requestLoan(viewing)}>
              Solicitar empréstimo
            </button>
          ) : (
            <p className="msg error">Sem exemplares disponíveis no momento.</p>
          )}
          {isAdmin && (
            <button className="btn wide" onClick={() => { setEditing({ ...viewing }); setViewing(null) }}>
              Editar livro
            </button>
          )}
        </Modal>
      )}

      {editing && (
        <Modal title={editing.id ? 'Editar livro' : 'Cadastrar livro'} onClose={() => setEditing(null)}>
          <form onSubmit={save}>
            <Field label="Título"><input required value={editing.title} onChange={set('title')} /></Field>
            <Field label="Autor"><input required value={editing.author} onChange={set('author')} /></Field>
            <div className="two">
              <Field label="ISBN"><input value={editing.isbn ?? ''} onChange={set('isbn')} /></Field>
              <Field label="Categoria"><input value={editing.category ?? ''} onChange={set('category')} /></Field>
            </div>
            <Field label="URL da capa"><input value={editing.cover_url ?? ''} onChange={set('cover_url')} /></Field>
            <Field label="Descrição"><textarea rows={3} value={editing.description ?? ''} onChange={set('description')} /></Field>
            <Field label="Total de exemplares"><input type="number" min="1" required value={editing.total_copies} onChange={set('total_copies')} /></Field>
            {error && <p className="msg error">{error}</p>}
            <button className="btn primary wide">Salvar livro</button>
          </form>
        </Modal>
      )}
    </section>
  )
}