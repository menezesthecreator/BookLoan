import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { Modal, Field, fmtDate } from './ui'

const DENIED = 'O banco recusou a alteração (sem permissão / RLS). Rode o SQL de políticas no Supabase.'

export default function Readers({ selfId }) {
  const [rows, setRows] = useState([])
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState(null)

  async function load() {
    const { data, error } = await supabase.from('profiles').select('*').order('full_name')
    if (error) setError(error.message)
    else setRows(data)
  }
  useEffect(() => { load() }, [])

  async function save(e) {
    e.preventDefault()
    setError(null)
    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name: editing.full_name, role: editing.role })
      .eq('id', editing.id)
      .select('id')
    setEditing(null)
    if (error) return setError('Edição: ' + error.message)
    if (!data.length) return setError(DENIED)
    load()
  }

  async function remove(p) {
    if (!confirm(`Excluir o perfil de ${p.full_name}?`)) return
    setError(null)
    const { data, error } = await supabase.from('profiles').delete().eq('id', p.id).select('id')
    if (error) {
      return setError(
        error.code === '23503'
          ? 'Não foi possível excluir: o leitor tem empréstimos registrados.'
          : 'Exclusão: ' + error.message
      )
    }
    if (!data.length) return setError(DENIED)
    load()
  }

  return (
    <section>
      <div className="bar">
        <h1>Leitores</h1>
        <p className="muted">Novos leitores se cadastram pela tela de login.</p>
      </div>
      {error && <p className="msg error">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Nome</th><th>Perfil</th><th>Desde</th><th></th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>{p.full_name}</td>
                <td>{p.role === 'admin' ? 'Bibliotecário' : 'Leitor'}</td>
                <td>{fmtDate(p.created_at)}</td>
                <td className="actions">
                  <button className="btn small" onClick={() => setEditing({ ...p })}>Editar</button>
                  {p.id !== selfId && <button className="btn small danger" onClick={() => remove(p)}>Excluir</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && (
        <Modal title="Editar leitor" onClose={() => setEditing(null)}>
          <form onSubmit={save}>
            <Field label="Nome completo">
              <input required value={editing.full_name ?? ''} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} />
            </Field>
            <Field label="Perfil">
              <select value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })}>
                <option value="reader">Leitor</option>
                <option value="admin">Bibliotecário</option>
              </select>
            </Field>
            <button className="btn primary wide">Salvar leitor</button>
          </form>
        </Modal>
      )}
    </section>
  )
}