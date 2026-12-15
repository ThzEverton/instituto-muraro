import { describe,it,expect,vi } from 'vitest'
import { janelaAutomatica,enviarAoProvedor } from '../src/servicos/comunicacao.servico.js'
describe('Automação de WhatsApp',()=>{
 it('lembrete de um dia só entra na janela das 24 horas',()=>{
  const agora=new Date('2037-02-11T13:00:00Z')
  expect(janelaAutomatica('LEMBRETE_AGENDA','2037-02-12T13:00:00Z',1,agora)).toBe(true)
  expect(janelaAutomatica('LEMBRETE_AGENDA','2037-02-12T13:01:00Z',1,agora)).toBe(false)
  expect(janelaAutomatica('LEMBRETE_AGENDA','2037-02-11T12:59:00Z',1,agora)).toBe(false)
 })
 it('exige aceite explícito e identificador do provedor, sem HTTP real',async()=>{
  const config={url:'https://example.test/envio',token:'teste'}
  const dados={id:'teste-id',telefone:'5511900000000',mensagem:'Mensagem sintética'}
  const mock=vi.fn().mockResolvedValue(new Response(JSON.stringify({accepted:true,messageId:'ref-teste'}),{status:200}))
  expect(await enviarAoProvedor(config,dados,mock as typeof fetch)).toBe('ref-teste')
  expect(mock.mock.calls[0][1].headers['Idempotency-Key']).toBe('teste-id')
  await expect(enviarAoProvedor(config,dados,vi.fn().mockResolvedValue(new Response('{}',{status:200})) as typeof fetch)).rejects.toThrow()
 })
})
