import { processarRenovacoes } from './servicos/financeiro.servico.js'
import { criarAplicacao } from './app.js'
import { modoComunicacao, configurarProvedor, gerarFilaComunicacao, processarEnviosAutomaticos, enviarAoProvedor } from './servicos/comunicacao.servico.js'
export { criarAplicacao } from './app.js'

if (process.env.NODE_ENV !== 'test') {
  const aplicacao = await criarAplicacao()
  let timerRenovacao:ReturnType<typeof setInterval>|undefined
  let renovando=false
  const cicloRenovacao=async()=>{if(renovando)return;renovando=true;try{await processarRenovacoes()}catch{aplicacao.log.error('Ciclo de renovação não concluído')}finally{renovando=false}}
  aplicacao.addHook('onReady',async()=>{if(process.env.MURARO_RENOVACAO_AUTOMATICA==='true'){timerRenovacao=setInterval(()=>void cicloRenovacao(),60000);void cicloRenovacao()}})
  aplicacao.addHook('onClose',async()=>{if(timerRenovacao)clearInterval(timerRenovacao)})
  if(modoComunicacao()!=='manual'){
    let executando=false
    const ciclo=async()=>{
      if(executando)return
      executando=true
      try{
        await gerarFilaComunicacao()
        const config=configurarProvedor()
        if(modoComunicacao()==='envio'&&config)await processarEnviosAutomaticos(d=>enviarAoProvedor(config,d))
      }catch{aplicacao.log.error('Ciclo de comunicação não concluído; consulte a fila.')}
      finally{executando=false}
    }
    let timer:ReturnType<typeof setInterval>|undefined
    aplicacao.addHook('onClose',async()=>{if(timer)clearInterval(timer)})
    await aplicacao.listen({port:Number(process.env.PORT??3333),host:process.env.HOST??'127.0.0.1'})
    timer=setInterval(()=>void ciclo(),60000)
    void ciclo()
  }else await aplicacao.listen({port:Number(process.env.PORT??3333),host:process.env.HOST??'127.0.0.1'})
}
