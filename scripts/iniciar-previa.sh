set -eu
export NODE_ENV=production
node_modules/.bin/prisma migrate deploy --schema backend/prisma/schema.prisma
node --input-type=module <<'JS'
import { prisma } from './backend/dist/src/configuracoes/banco-de-dados.js'
import { criarHashSenha } from './backend/dist/src/utilitarios/senhas.js'
const senha = process.env.SENHA_INICIAL_PREVIA
if (!senha || senha.length < 16) throw Error('Senha inicial ausente ou curta')
const email = 'avaliacao@muraro.example'
if (!await prisma.usuario.findUnique({where:{email}})) {
  await prisma.usuario.create({data:{email,nome:'Avaliação Muraro',perfil:'ADMINISTRADOR',senhaHash:await criarHashSenha(senha)}})
}
if (process.env.HASHES_AVALIACAO) {
  const hashes = JSON.parse(process.env.HASHES_AVALIACAO)
  await prisma.$transaction(async t => {
    for (const perfil of ['ADMINISTRADOR','RECEPCAO','FISIOTERAPEUTA']) {
      const email = perfil.toLowerCase() + '@muraro.example'
      if (await t.usuario.findUnique({where:{email}})) continue
      const senhaHash = hashes[perfil]
      if (!/^scrypt:[a-f0-9]{64}:[a-f0-9]{128}$/.test(senhaHash)) throw Error('Hash inválido')
      const nome = 'Teste ' + perfil
      const profissional = perfil === 'FISIOTERAPEUTA'
        ? {create:{nome,email,especialidade:'Fisioterapia'}} : undefined
      const conta = await t.usuario.create({data:{email,nome,perfil,senhaHash,profissional}})
      await t.registroAuditoria.create({data:{usuarioId:conta.id,acao:'PROVISIONAR_PREVIA',entidade:'usuario',entidadeId:conta.id}})
    }
  })
}
await prisma.$disconnect()
JS
unset SENHA_INICIAL_PREVIA HASHES_AVALIACAO
HOST=127.0.0.1 PORT=3333 node backend/dist/src/servidor.js &
unset DATABASE_URL
node_modules/.bin/next start -H 0.0.0.0 -p "$PORT" &
wait -n
exit 1
