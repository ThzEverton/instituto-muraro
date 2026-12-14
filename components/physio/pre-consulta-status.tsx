import { Badge } from './ui'
export type PreConsultaStatus={situacao:'SEM_LINK'|'PENDENTE'|'RESPONDIDA'|'PARCIAL'|'INDISPONIVEL';respondidos:number;pendentes:number;indisponiveis:number;ultimaRespostaEm:string|null}
export function rotuloPreConsulta(p?:PreConsultaStatus){
  return p?({SEM_LINK:'Pré-avaliação sem link',PENDENTE:'Aguardando resposta',RESPONDIDA:'Pré-avaliação respondida',PARCIAL:'Pré-avaliação parcial',INDISPONIVEL:'Link indisponível'}[p.situacao]):'Pré-avaliação não consultada'
}
export function StatusPreConsulta({status,detalhes=false}:{status?:PreConsultaStatus;detalhes?:boolean}){
 const tone=status?.situacao==='RESPONDIDA'?'green':status?.situacao==='PENDENTE'||status?.situacao==='PARCIAL'?'amber':status?.situacao==='INDISPONIVEL'?'red':'neutral'
 return <div className="m-pre-consulta-status"><Badge tone={tone}>{rotuloPreConsulta(status)}</Badge>{detalhes&&status&&<>{status.respondidos+status.pendentes+status.indisponiveis>1&&<small>{status.respondidos} respondido(s) · {status.pendentes} pendente(s) · {status.indisponiveis} indisponível(is)</small>}{status.ultimaRespostaEm&&<small>Última resposta: {new Date(status.ultimaRespostaEm).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}</small>}</>}</div>
}
export function marcaPreConsulta(p?:PreConsultaStatus){
 return p?.situacao==='RESPONDIDA'?'✓':p?.situacao==='PENDENTE'||p?.situacao==='PARCIAL'?'◷':p?.situacao==='INDISPONIVEL'?'!':''
}
