'use client'
import { useEffect, useState, type FormEvent } from 'react'
import '@/app/physio.css'

export default function RecuperarSenha() {
  const [token, definirToken] = useState<string>()
  const [aviso, informar] = useState('')
  const [ocupado, aguardar] = useState(false)
  const [concluido, concluir] = useState(false)
  useEffect(() => {
    function lerLink() {
      const valor = location.hash.slice(1)
      if (valor) {
        history.replaceState(history.state, '', location.pathname)
        informar('')
        concluir(false)
      }
      definirToken(anterior => valor || anterior || '')
    }
    lerLink()
    window.addEventListener('hashchange', lerLink)
    return () => window.removeEventListener('hashchange', lerLink)
  }, [])

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    const novaSenha = dados.get('novaSenha')
    if (token && novaSenha !== dados.get('confirmacao')) return informar('As senhas precisam ser iguais.')
    aguardar(true)
    informar('')
    try {
      const resposta = await fetch('/api/sistema/autenticacao/' + (token ? 'redefinir-senha' : 'solicitar-senha'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(token ? { token, novaSenha } : { email: dados.get('email') })
      })
      if (resposta.status === 429) return informar('Aguarde um minuto antes de tentar novamente.')
      if (!resposta.ok) {
        if (resposta.status === 400) return informar((await resposta.json()).erro || 'Confira os dados.')
        return informar('Recuperação indisponível. Entre em contato com a administração da clínica.')
      }
      concluir(true)
      informar(token ? 'Senha atualizada. Entre novamente com sua nova senha.' : 'Se houver uma conta ativa, você receberá um link válido por 15 minutos. Confira também o spam.')
    } catch {
      informar('Falha de conexão. Tente novamente.')
    } finally {
      aguardar(false)
    }
  }

  return <main className="m-app m-login-area" style={{ minHeight: '100dvh' }}>
    <form className="m-card m-login-form" onSubmit={enviar}>
      <span className="m-eyebrow">INSTITUTO MURARO</span>
      <h1>{token ? 'Escolha uma nova senha' : 'Recuperar acesso'}</h1>
      {!concluido && token !== undefined && <>
        {token ? <>
          <label className="m-field">Nova senha (mínimo de 12 caracteres)
            <input name="novaSenha" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
          </label>
          <label className="m-field">Confirme a senha
            <input name="confirmacao" type="password" autoComplete="new-password" required />
          </label>
        </> : <label className="m-field">E-mail cadastrado
          <input name="email" type="email" autoComplete="email" required />
        </label>}
        <button className="m-btn primary" disabled={ocupado}>{ocupado ? 'Aguarde…' : token ? 'Salvar senha' : 'Enviar link'}</button>
      </>}
      <p role="status">{aviso}</p>
      {token && !concluido && <a href="/recuperar-senha">Solicitar outro link</a>}
      <a href="/sistema">Voltar ao login</a>
    </form>
  </main>
}
