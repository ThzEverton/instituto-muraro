import { expect, test } from '@playwright/test'

const adminEmail = process.env.PLAYWRIGHT_ADMIN_EMAIL
const adminSenha = process.env.PLAYWRIGHT_ADMIN_SENHA
const fisioEmail = process.env.PLAYWRIGHT_FISIO_EMAIL
const fisioSenha = process.env.PLAYWRIGHT_FISIO_SENHA
const linkPaciente = process.env.PLAYWRIGHT_LINK_PACIENTE
const paciente = process.env.PLAYWRIGHT_PACIENTE ?? 'Ana Teste de Pré-Consulta'
const modeloRespondido = process.env.PLAYWRIGHT_MODELO_RESPONDIDO ?? 'Pré-consulta de teste'
const respostaRespondida = process.env.PLAYWRIGHT_RESPOSTA_RESPONDIDA ?? 'Desconforto fictício após caminhada de teste.'
const nomeProfissional = process.env.PLAYWRIGHT_PROFISSIONAL ?? 'Dra. Helena Exemplo'

async function entrar(page: import('@playwright/test').Page, email: string, senha: string) {
  await page.goto('/sistema')
  await page.getByRole('textbox', { name: 'E-mail' }).fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(senha)
  await page.getByRole('button', { name: 'Entrar no sistema' }).click()
  await expect(page.getByText('Sessão ativa')).toBeVisible()
}

test('administrador acessa painel, financeiro e relatório em PDF', async ({ page }) => {
  test.skip(!adminEmail || !adminSenha, 'Informe credenciais de teste por variáveis de ambiente')
  await entrar(page, adminEmail!, adminSenha!)
  await expect(page.getByRole('heading', { name: 'Um bom dia para cuidar de pessoas.' })).toBeVisible()
  await page.getByRole('link', { name: 'Financeiro', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Resumo financeiro' }).or(page.getByText('Saldo do período').first())).toBeVisible()
  await expect(page.getByRole('link', { name: 'Baixar relatório em PDF' })).toHaveAttribute('href', /financeiro\/relatorio\/pdf\?inicio=/)
  await page.screenshot({ path: 'test-results/admin-financeiro.png', fullPage: true })
  await page.getByRole('link', { name: 'Prontuários e acessos' }).click()
  await expect(page.getByRole('heading', { name: 'Prontuários e acessos clínicos' })).toBeVisible()
  await page.getByRole('button', { name: paciente, exact: true }).click()
  await page.getByRole('button', { name: /Pré-consulta/ }).click()
  await expect(page.getByRole('heading', { name: 'Formulários de pré-consulta' })).toBeVisible()
  await expect(page.locator('details').filter({ hasText: modeloRespondido }).first()).toBeVisible()
  await page.getByRole('tab', { name: 'Gerenciar acessos' }).click()
  await expect(page.getByRole('combobox', { name: 'Profissional' })).toContainText(nomeProfissional)
})

test('fisioterapeuta consulta resposta apenas no prontuário vinculado', async ({ page }) => {
  test.skip(!fisioEmail || !fisioSenha, 'Informe credenciais de teste por variáveis de ambiente')
  await entrar(page, fisioEmail!, fisioSenha!)
  await expect(page).toHaveURL(/\/sistema\/minha-agenda/)
  await page.getByRole('link', { name: 'Prontuário e avaliações' }).click()
  await page.getByRole('button', { name: paciente, exact: true }).click()
  await page.getByRole('button', { name: /Pré-consulta/ }).click()
  await expect(page.getByRole('heading', { name: 'Formulários de pré-consulta' })).toBeVisible()
  await page.locator('details').filter({ hasText: modeloRespondido }).first().locator('summary').click()
  await expect(page.getByText(respostaRespondida)).toBeVisible()
  await page.screenshot({ path: 'test-results/fisio-prontuario.png', fullPage: true })
  await page.goto('/sistema/financeiro')
  await expect(page).toHaveURL(/\/sistema\/minha-agenda/)
})

test('paciente vê questionário individual pendente', async ({ page }) => {
  test.skip(!linkPaciente, 'Informe um link fictício pendente')
  await page.goto(linkPaciente!)
  await expect(page.getByRole('heading', { name: 'Pré-consulta de teste — avaliação funcional' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enviar respostas' })).toBeVisible()
  await page.screenshot({ path: 'test-results/paciente-formulario.png', fullPage: true })
})
