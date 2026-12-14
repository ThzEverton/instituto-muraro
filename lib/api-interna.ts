/** Repete apenas leituras quando a API falha de forma transitória. */
export async function consultarApiInterna(
  endereco: string,
  opcoes: RequestInit,
  metodo: string,
  requisitar: typeof fetch = fetch,
  aguardar: (ms: number) => Promise<void> = ms => new Promise(resolve => setTimeout(resolve, ms)),
): Promise<Response> {
  const tentativas = metodo === 'GET' ? 2 : 1
  for (let tentativa = 1; tentativa <= tentativas; tentativa++) {
    try {
      const resposta = await requisitar(endereco, { ...opcoes, signal: AbortSignal.timeout(5000) })
      if (tentativa < tentativas && [502, 503, 504].includes(resposta.status)) {
        await resposta.body?.cancel()
        await aguardar(250)
        continue
      }
      return resposta
    } catch (erro) {
      if (tentativa === tentativas) throw erro
      await aguardar(250)
    }
  }
  throw new Error('API interna indisponível')
}
