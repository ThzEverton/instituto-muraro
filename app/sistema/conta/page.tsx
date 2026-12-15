'use client'

import { useState, type FormEvent } from 'react'
import { ErrorNote, SectionHeader } from '@/components/physio/ui'

export default function MinhaConta() {
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function alterar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro('')
    if (novaSenha !== confirmacao) { setErro('A confirmação da nova senha não confere.'); return }
    setEnviando(true)
    try {
      const resposta = await fetch('/api/sistema/autenticacao/alterar-senha', {
        method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senhaAtual, novaSenha }),
      })
      const corpo = await resposta.json()
      if (!resposta.ok) throw new Error(corpo.erro || 'Não foi possível alterar a senha.')
      setSenhaAtual(''); setNovaSenha(''); setConfirmacao('')
      window.location.assign('/sistema')
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível alterar a senha.')
    } finally { setEnviando(false) }
  }

  return <>
    <SectionHeader eyebrow="SEGURANÇA" title="Minha conta" description="Altere sua senha de acesso. Todas as sessões serão encerradas após a troca." />
    <form className="m-card m-login-form" onSubmit={alterar}>
      <label className="m-field"><span className="m-field-label">Senha atual</span><input type="password" autoComplete="current-password" required value={senhaAtual} onChange={e => setSenhaAtual(e.target.value)} /></label>
      <label className="m-field"><span className="m-field-label">Nova senha</span><input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={novaSenha} onChange={e => setNovaSenha(e.target.value)} /></label>
      <label className="m-field"><span className="m-field-label">Confirmar nova senha</span><input type="password" autoComplete="new-password" required value={confirmacao} onChange={e => setConfirmacao(e.target.value)} /></label>
      {erro && <ErrorNote message={erro} />}
      <button className="m-btn primary" type="submit" disabled={enviando}>{enviando ? 'Alterando...' : 'Alterar senha'}</button>
    </form>
  </>
}
