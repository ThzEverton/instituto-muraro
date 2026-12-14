import { PDFDocument, StandardFonts, type PDFPage, type PDFFont, type RGB } from 'pdf-lib'
import { cor, cabecalhoRelatorio } from './relatorio-pdf.js'

type Entrada = { dadosClinicos?:unknown; registroOriginalId?:string|null; id: string; autorNome: string | null; autorRegistro: string | null; tipo: string; texto: string; situacao: string; criadaEm: Date | string; finalizadaEm: Date | string | null }
type Formulario = { enviadaEm: Date | string; respostas: unknown; link: { modelo: { titulo: string; versao: number; perguntas: unknown } } }
export type DadosProntuarioPdf = { paciente: { nomeCompleto: string; ativo: boolean }; entradas: Entrada[]; formularios: Formulario[] }

const c = { navy:cor.marinho, blue:cor.azul, teal:cor.verde, ink:cor.texto, muted:cor.secundario, line:cor.linha, pale:cor.fundo, white:cor.branco }
const tipos: Record<string,string> = { ANAMNESE:'Anamnese', AVALIACAO:'Avaliação clínica', EVOLUCAO:'Evolução', ADENDO:'Adendo / correção', PLANO_TERAPEUTICO:'Plano terapêutico' }
const fuso='America/Sao_Paulo'
const dia = (d: Date|string) => new Intl.DateTimeFormat('en-CA',{timeZone:fuso,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d))
const data = (d: Date|string) => new Intl.DateTimeFormat('pt-BR',{timeZone:fuso,dateStyle:'short',timeStyle:'short'}).format(new Date(d))
const diaBr = (d: string) => d.split('-').reverse().join('/')
const instante = (e: Entrada) => e.finalizadaEm??e.criadaEm
const objeto = (v: unknown): Record<string,unknown> => v && typeof v==='object' && !Array.isArray(v)?v as Record<string,unknown>:{}
function resposta(v: unknown): string { return v===true?'Sim':v===false?'Não':v===null||v===undefined?'Não respondida':typeof v==='object'?JSON.stringify(v):String(v) }

export function dadosGraficoEvolucoes(entradas: Entrada[]) {
  const evolucoes = entradas.filter(e=>e.situacao==='FINALIZADO'&&e.tipo==='EVOLUCAO')
  const dias = new Map<string,number>()
  for(const e of evolucoes){const d=dia(instante(e));dias.set(d,(dias.get(d)??0)+1)}
  if(evolucoes.length<3||dias.size<2)return []
  const grupos=new Map<string,number>()
  for(const [d,n] of dias){const chave=dias.size<=10?d:d.slice(0,7);grupos.set(chave,(grupos.get(chave)??0)+n)}
  return [...grupos].sort(([a],[b])=>a.localeCompare(b)).map(([periodo,total])=>({periodo,total}))
}

export async function gerarProntuarioPdf(dados: DadosProntuarioPdf, emissao = new Date()): Promise<Uint8Array> {
  const pdf=await PDFDocument.create()
  pdf.setTitle('Relatório de evolução clínica')
  pdf.setAuthor('Instituto Muraro')
  pdf.setSubject('Prontuário clínico confidencial')
  const normal=await pdf.embedFont(StandardFonts.Helvetica)
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold)
  const W=595,H=842,M=48,R=W-M,CW=R-M
  // Preserve unsupported Unicode visibly as code points instead of failing or silently deleting text.
  function seguro(s: string) {return Array.from(s.normalize('NFC').replace(/\r\n?/g,'\n').replace(/\t/g,'    ')).map(ch=>{if(ch==='\n')return ch;try{normal.encodeText(ch);return ch}catch{return '[U+'+ch.codePointAt(0)!.toString(16).toUpperCase()+']'}}).join('')}
  function quebrar(s: string, fonte: PDFFont, size: number, largura: number) {
    const linhas:string[]=[]
    for(const par of seguro(s).split('\n')){
      if(!par){linhas.push('');continue}
      let linha=''
      for(const palavra of par.split(/ +/)){
        const candidato=linha?linha+' '+palavra:palavra
        if(fonte.widthOfTextAtSize(candidato,size)<=largura){linha=candidato;continue}
        if(linha){linhas.push(linha);linha=''}
        for(const char of palavra){if(linha&&fonte.widthOfTextAtSize(linha+char,size)>largura){linhas.push(linha);linha=''}linha+=char}
      }
      linhas.push(linha)
    }
    return linhas
  }
  let p!:PDFPage,y=0
  function texto(s:string,x:number,yy:number,size=11,font=normal,color:RGB=c.ink){p.drawText(seguro(s).replace(/\n/g,' '),{x,y:yy,size,font,color})}
  function linha(yy:number){p.drawLine({start:{x:M,y:yy},end:{x:R,y:yy},thickness:.7,color:c.line})}
  function nova(primeira=false){
    p=pdf.addPage([W,H])
    if(primeira){
      cabecalhoRelatorio(p,normal,bold,'RELATÓRIO DE EVOLUÇÃO CLÍNICA','Histórico de acompanhamento fisioterapêutico','CONFIDENCIAL')
      y=646
    }else{
      p.drawRectangle({x:0,y:H-52,width:W,height:52,color:c.navy})
      texto('INSTITUTO MURARO',M,H-23,11,bold,c.white)
      texto('RELATÓRIO DE EVOLUÇÃO CLÍNICA',M,H-38,8,normal,c.white)
      texto('CONFIDENCIAL',R-75,H-29,8,bold,c.white)
      y=H-75
      for(const l of quebrar(dados.paciente.nomeCompleto,bold,10,CW)){texto(l,M,y,10,bold,c.navy);y-=13}
      linha(y);y-=18
    }
  }
  function garantir(h:number){if(y-h<58)nova()}
  function paragrafo(s:string,opt:{size?:number,font?:PDFFont,color?:RGB,indent?:number,espaco?:number}={}){
    const size=opt.size??11,font=opt.font??normal,ind=opt.indent??0,altura=size*1.4
    for(const l of quebrar(s,font,size,CW-ind)){garantir(altura);texto(l,M+ind,y,size,font,opt.color??c.ink);y-=altura}
    y-=opt.espaco??6
  }
  function secao(t:string,sub?:string){
    garantir(65);y-=8;texto(t,M,y,16,bold,c.navy);y-=23
    if(sub)paragrafo(sub,{size:10,color:c.muted,espaco:12})
  }
  const entradas=dados.entradas.filter(e=>e.situacao==='FINALIZADO').sort((a,b)=>+new Date(instante(a))-+new Date(instante(b))||a.id.localeCompare(b.id))
  const forms=[...dados.formularios].sort((a,b)=>+new Date(a.enviadaEm)-+new Date(b.enviadaEm))
  const evolucoes=entradas.filter(e=>e.tipo==='EVOLUCAO')
  nova(true)
  texto('IDENTIFICAÇÃO DO PACIENTE',M,y,9,bold,c.muted);y-=23
  paragrafo(dados.paciente.nomeCompleto,{font:bold,size:19,color:c.navy,espaco:3})
  const datas=[...entradas.map(e=>dia(instante(e))),...forms.map(f=>dia(f.enviadaEm))].sort()
  paragrafo('Período documentado: '+(datas.length?diaBr(datas[0])+' a '+diaBr(datas[datas.length-1]):'sem registros disponíveis'),{font:bold,size:11,espaco:4})
  paragrafo('Emitido em '+data(emissao)+'  |  Paciente '+(dados.paciente.ativo?'ativo':'inativo'),{size:10,color:c.muted,espaco:12})
  garantir(103)
  texto('VISÃO DO ACOMPANHAMENTO',M,y,9,bold,c.muted);y-=15
  const bw=(CW-24)/3
  for(const [i,[rotulo,n]] of ([['EVOLUÇÕES',evolucoes.length],['REGISTROS FINALIZADOS',entradas.length],['PRÉ-CONSULTAS',forms.length]] as [string,number][]).entries()){
    const x=M+i*(bw+12)
    p.drawRectangle({x,y:y-68,width:bw,height:68,color:i===0?cor.verdeClaro:c.pale})
    if(i===0)p.drawRectangle({x,y:y-68,width:5,height:68,color:c.teal})
    texto(rotulo,x+12,y-19,8,bold,i===0?c.teal:c.muted)
    texto(String(n),x+12,y-49,25,bold,c.navy)
  }
  y-=88
  const grafico=dadosGraficoEvolucoes(entradas)
  if(grafico.length){
    secao('Frequência de evoluções','Quantidade de evoluções finalizadas por data ou mês.')
    const max=Math.max(...grafico.map(g=>g.total))
    for(const g of grafico){garantir(29);const rotulo=g.periodo.length===10?diaBr(g.periodo):g.periodo.split('-').reverse().join('/');texto(rotulo,M,y-10,10,normal,c.muted);p.drawRectangle({x:M+87,y:y-12,width:CW-125,height:10,color:c.pale});p.drawRectangle({x:M+87,y:y-12,width:(CW-125)*g.total/max,height:10,color:c.blue});texto(String(g.total),R-24,y-10,10,bold,c.navy);y-=22}
  }else paragrafo('Gráfico não exibido: são necessárias pelo menos três evoluções finalizadas em duas datas diferentes.',{size:10,color:c.muted})
  y-=8
  paragrafo('A frequência não mede melhora clínica. Rascunhos não integram o relatório.',{size:9,color:c.muted,espaco:10})
  const dor=entradas.flatMap(e=>{const valor=objeto(e.dadosClinicos).dor;return typeof valor==='number'&&Number.isInteger(valor)&&valor>=0&&valor<=10?[{data:dia(instante(e)),valor}]:[]})
  if(dor.length>=2&&new Set(dor.map(d=>d.data)).size>=2){
    secao('Escala de dor registrada','Valores de 0 a 10, conforme registros clínicos. Não representa percentual de recuperação.')
    for(const d of dor){garantir(27);texto(diaBr(d.data),M,y-10,10,normal,c.muted);p.drawRectangle({x:M+87,y:y-12,width:CW-125,height:10,color:c.pale});if(d.valor>0)p.drawRectangle({x:M+87,y:y-12,width:(CW-125)*d.valor/10,height:10,color:c.teal});texto(String(d.valor)+'/10',R-30,y-10,10,bold,c.navy);y-=22}
  }
  secao('Histórico clínico completo','Ordem cronológica, do registro mais antigo ao mais recente. Textos reproduzidos conforme registrados.')
  if(!entradas.length)paragrafo('Nenhum registro clínico finalizado.')
  for(const [i,e] of entradas.entries()){
    garantir(Math.min(180, 66 + quebrar(e.texto,normal,11,CW).length*15.4));linha(y);y-=12
    paragrafo(String(i+1).padStart(2,'0')+'  '+(tipos[e.tipo]??e.tipo)+'  |  '+data(instante(e)),{size:12,font:bold,color:c.navy,espaco:3})
    paragrafo('Autor: '+(e.autorNome??'Autor cadastrado')+(e.autorRegistro?'  |  Registro profissional: '+e.autorRegistro:'')+'  |  Finalizado',{size:10,color:c.muted,espaco:2})
    paragrafo('ID: '+e.id,{size:8,color:c.muted,espaco:4})
    if(e.registroOriginalId)paragrafo('Registro original: '+e.registroOriginalId,{size:9,color:c.muted})
    const rotulos:Record<string,string>={dor:'Dor (0–10)',queixa:'Queixa principal',historico:'Histórico',limitacoes:'Limitações',objetivos:'Objetivos',frequencia:'Frequência',sessoesPrevistas:'Sessões previstas',sessaoNumero:'Número da sessão',conduta:'Conduta',resposta:'Resposta',orientacoes:'Orientações'}
    for(const [k,v] of Object.entries(objeto(e.dadosClinicos))){if(v!==null&&v!=='')paragrafo((rotulos[k]??k)+': '+resposta(v),{size:10,espaco:4})}
    paragrafo(e.texto,{espaco:9})
  }
  secao('Questionários de pré-consulta','Respostas autodeclaradas pelo portador do link. Não constituem avaliação clínica do profissional.')
  if(!forms.length)paragrafo('Nenhum questionário respondido.')
  for(const f of forms){
    garantir(65);linha(y);y-=12
    paragrafo(f.link.modelo.titulo+' (v'+f.link.modelo.versao+')',{font:bold,size:12,color:c.navy,espaco:4})
    paragrafo('Respondido em '+data(f.enviadaEm),{size:10,color:c.muted})
    const respostas=objeto(f.respostas)
    const perguntas=Array.isArray(f.link.modelo.perguntas)?f.link.modelo.perguntas:[]
    const vistos=new Set<string>()
    for(const pergunta of perguntas){const q=objeto(pergunta);if(typeof q.id!=='string')continue;vistos.add(q.id);garantir(42);paragrafo(String(q.rotulo??q.id),{font:bold,size:11,espaco:3});paragrafo(resposta(respostas[q.id]),{indent:12,espaco:10})}
    for(const [id,v] of Object.entries(respostas)){if(vistos.has(id))continue;garantir(42);paragrafo(id,{font:bold,espaco:3});paragrafo(resposta(v),{indent:12})}
  }
  garantir(44);linha(y);y-=14;paragrafo('Documento confidencial de uso autorizado. Não substitui avaliação clínica ou assinatura profissional.',{size:9,color:c.muted,espaco:0})
  const paginas=pdf.getPages()
  for(const [i,pg] of paginas.entries()){
    pg.drawLine({start:{x:M,y:42},end:{x:R,y:42},color:c.line,thickness:.7})
    pg.drawText('INSTITUTO MURARO  |  USO CONFIDENCIAL',{x:M,y:26,size:8,font:bold,color:c.muted})
    const n=String(i+1)+' / '+paginas.length
    pg.drawText(n,{x:R-normal.widthOfTextAtSize(n,9),y:26,size:9,font:normal,color:c.muted})
  }
  return pdf.save()
}
