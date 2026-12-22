import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pino } from 'pino'
import type { WASocket } from 'baileys'
import { repositorioRegistroAuditoria } from '../repositorios/registro-auditoria.repositorio.js'
import { resultado, type EntradaOperacao } from '../tipos/operacao.js'

type Sessao = { dono:string; socket?:WASocket; qr?:string; conectado:boolean; pasta?:string; prazo?:NodeJS.Timeout }
let atual:Sessao|undefined

async function encerrar(s:Sessao){
  if(atual===s) atual=undefined
  clearTimeout(s.prazo)
  s.qr=undefined
  s.socket?.end(undefined)
  if(s.pasta) await rm(s.pasta,{recursive:true,force:true}).catch(()=>{})
}

async function iniciar(s:Sessao){
  const {makeWASocket,useMultiFileAuthState,DisconnectReason}=await import('baileys')
  s.pasta=await mkdtemp(join(tmpdir(),'muraro-'))
  const {state,saveCreds}=await useMultiFileAuthState(s.pasta)
  function abrir(reinicio=false){
    if(atual!==s) return void encerrar(s)
    const socket=makeWASocket({auth:state,logger:pino({level:'silent'}),markOnlineOnConnect:false,
      syncFullHistory:false,shouldSyncHistoryMessage:()=>false,shouldIgnoreJid:()=>true})
    s.socket=socket
    socket.ev.on('creds.update',()=>{if(atual===s)void saveCreds().catch(()=>encerrar(s))})
    socket.ev.on('connection.update',({qr,connection,lastDisconnect})=>{
      if(atual!==s||s.socket!==socket)return
      if(qr)s.qr=qr
      if(connection==='open'){s.qr=undefined;s.conectado=true;clearTimeout(s.prazo)}
      if(connection==='close'){
        s.qr=undefined
        const erro=lastDisconnect?.error as {output?:{statusCode?:number}}
        if(!reinicio&&erro?.output?.statusCode===DisconnectReason.restartRequired){
          try{abrir(true)}catch{void encerrar(s)}
        }else void encerrar(s)
      }
    })
  }
  abrir()
}

export async function pareamento(req:EntradaOperacao){
  const acao=(req.corpo as {acao?:string}|undefined)?.acao
  if(!acao||!['iniciar','consultar','desconectar'].includes(acao))return resultado(400,{erro:'Ação inválida'})
  if(process.env.MURARO_PAREAMENTO!=='temporario')return resultado(503,{erro:'Pareamento temporário indisponível.'})
  if(acao!=='consultar')await repositorioRegistroAuditoria().criar({data:{usuarioId:req.identidade!.id,acao:acao==='iniciar'?'INICIAR_WHATSAPP':'DESCONECTAR_WHATSAPP',entidade:'whatsapp',entidadeId:req.identidade!.id}})
  if(atual&&!atual.conectado&&atual.dono!==req.tokenHash)return resultado(409,{erro:'Outra sessão está fazendo a conexão.'})
  if(acao==='iniciar'&&!atual){
    const s:Sessao={dono:req.tokenHash!,conectado:false}
    atual=s
    s.prazo=setTimeout(()=>void encerrar(s),90000)
    void iniciar(s).catch(()=>encerrar(s))
  }
  if(acao==='desconectar'&&atual){
    const s=atual
    if(s.conectado)await s.socket?.logout().catch(()=>{})
    await encerrar(s)
  }
  return {dados:{estado:atual?.conectado?'conectado':atual?'aguardando':'desconectado',qr:atual?.qr}}
}
