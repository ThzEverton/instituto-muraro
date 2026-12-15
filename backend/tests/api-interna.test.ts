import { describe, expect, it, vi } from 'vitest'
import { consultarApiInterna } from '../../lib/api-interna.js'

describe('proxy da API interna', () => {
  it('repete uma consulta GET após falha transitória', async () => {
    const requisitar = vi.fn().mockRejectedValueOnce(new Error('conexão encerrada')).mockResolvedValueOnce(new Response('{}', { status: 200 }))
    const aguardar = vi.fn().mockResolvedValue(undefined)
    const resposta = await consultarApiInterna('http://127.0.0.1/teste', { cache: 'no-store' }, 'GET', requisitar, aguardar)
    expect(resposta.status).toBe(200)
    expect(requisitar).toHaveBeenCalledTimes(2)
    expect(aguardar).toHaveBeenCalledWith(250)
  })

  it('não repete uma escrita POST', async () => {
    const requisitar = vi.fn().mockRejectedValue(new Error('conexão encerrada'))
    await expect(consultarApiInterna('http://127.0.0.1/teste', { method: 'POST' }, 'POST', requisitar)).rejects.toThrow('conexão encerrada')
    expect(requisitar).toHaveBeenCalledTimes(1)
  })

  it('preserva erro de autorização sem repetição', async () => {
    const requisitar = vi.fn().mockResolvedValue(new Response('{}', { status: 403 }))
    const resposta = await consultarApiInterna('http://127.0.0.1/teste', {}, 'GET', requisitar)
    expect(resposta.status).toBe(403)
    expect(requisitar).toHaveBeenCalledTimes(1)
  })
})
