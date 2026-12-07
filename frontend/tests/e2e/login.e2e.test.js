/**
 * Teste de ponta a ponta (E2E) do login, com Selenium WebDriver.
 *
 * Pré-requisitos (precisam estar rodando antes do teste):
 *   1. MySQL com o banco populado (npm run db:seed, no backend);
 *   2. Back-end  (npm run dev, em backend/);
 *   3. Front-end  (npm run dev, em frontend/);
 *
 * Execução (em frontend/):
 *   npm run test:e2e                  -> abre o Chrome, bom para demonstrar
 *   HEADLESS=true npm run test:e2e    -> sem janela (no PowerShell: $env:HEADLESS="true")
 */
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const FRONT_URL = process.env.FRONT_URL ?? 'http://localhost:5173';
const API_URL = process.env.API_URL ?? 'http://localhost:3000';
const ADMIN_EMAIL = process.env.E2E_EMAIL ?? 'admin@ifrs.edu.br';
const ADMIN_PASSWORD = process.env.E2E_PASSWORD ?? '123456';
const WAIT_MS = 5000;

const byTestId = (id) => By.css(`[data-testid="${id}"]`);

/**
 * Falha cedo, com uma mensagem clara, se o ambiente não estiver no ar.
 * @param {string} url - Endereço que deve responder.
 * @param {string} instrucao - O que o usuário deve fazer para subir o serviço.
 */
async function assertServiceIsUp(url, instrucao) {
  try {
    await fetch(url);
  } catch {
    throw new Error(`Serviço fora do ar em ${url}. ${instrucao}`);
  }
}

/** Cria o navegador Chrome (com ou sem janela, conforme HEADLESS). */
async function buildDriver() {
  const options = new chrome.Options();
  if (process.env.HEADLESS === 'true') {
    options.addArguments('--headless=new', '--window-size=1280,900');
  }
  return new Builder().forBrowser('chrome').setChromeOptions(options).build();
}

describe('E2E - Login', { timeout: 60000 }, () => {
  let driver;

  /** Preenche o formulário e clica em "Entrar". */
  async function submitLogin(email, password) {
    await driver.findElement(By.id('email')).sendKeys(email);
    await driver.findElement(By.id('password')).sendKeys(password);
    await driver.findElement(byTestId('login-submit')).click();
  }

  before(async () => {
    await assertServiceIsUp(
      `${API_URL}/events`,
      'Suba o back-end: cd backend && npm run dev',
    );
    await assertServiceIsUp(
      FRONT_URL,
      'Suba o front-end: cd frontend && npm run dev',
    );
    driver = await buildDriver();
  });

  beforeEach(async () => {
    await driver.get(`${FRONT_URL}/login`);
    await driver.executeScript('window.localStorage.clear()');
    await driver.navigate().refresh();
    await driver.wait(until.elementLocated(By.id('email')), WAIT_MS);
  });

  after(async () => {
    await driver?.quit();
  });

  it('exibe o formulário de login', async () => {
    assert.equal(await driver.getCurrentUrl(), `${FRONT_URL}/login`);
    assert.ok(await driver.findElement(By.id('email')).isDisplayed());
    assert.ok(await driver.findElement(By.id('password')).isDisplayed());
    assert.equal(
      await driver.findElement(byTestId('login-submit')).getText(),
      'Entrar',
    );
  });

  it('sucesso: credenciais válidas levam à página inicial autenticada', async () => {
    await submitLogin(ADMIN_EMAIL, ADMIN_PASSWORD);

    await driver.wait(until.urlIs(`${FRONT_URL}/`), WAIT_MS);
    const navbarUser = await driver.wait(
      until.elementLocated(byTestId('navbar-user')),
      WAIT_MS,
    );
    assert.equal(await navbarUser.getText(), `${ADMIN_EMAIL} (admin)`);

    const token = await driver.executeScript(
      'return window.localStorage.getItem("token")',
    );
    assert.ok(token, 'o token JWT deveria ter sido salvo no localStorage');
  });

  it('erro: senha incorreta exibe mensagem e não autentica', async () => {
    await submitLogin(ADMIN_EMAIL, 'senha-errada');

    const alerta = await driver.wait(
      until.elementLocated(byTestId('login-error')),
      WAIT_MS,
    );
    assert.equal(await alerta.getText(), 'Credenciais inválidas');
    assert.equal(await driver.getCurrentUrl(), `${FRONT_URL}/login`);

    const token = await driver.executeScript(
      'return window.localStorage.getItem("token")',
    );
    assert.equal(token, null);
  });

  it('erro: usuário inexistente exibe mensagem', async () => {
    await submitLogin('ninguem@ifrs.edu.br', ADMIN_PASSWORD);

    const alerta = await driver.wait(
      until.elementLocated(byTestId('login-error')),
      WAIT_MS,
    );
    assert.equal(await alerta.getText(), 'Credenciais inválidas');
  });

  it('proteção: acessar a página inicial sem login redireciona para /login', async () => {
    await driver.get(`${FRONT_URL}/`);

    await driver.wait(until.urlIs(`${FRONT_URL}/login`), WAIT_MS);
    assert.ok(await driver.findElement(By.id('email')).isDisplayed());
  });

  it('logout: o botão Sair encerra a sessão', async () => {
    await submitLogin(ADMIN_EMAIL, ADMIN_PASSWORD);
    await driver.wait(until.urlIs(`${FRONT_URL}/`), WAIT_MS);

    const sair = await driver.wait(
      until.elementLocated(byTestId('logout-button')),
      WAIT_MS,
    );
    await sair.click();

    await driver.wait(until.urlIs(`${FRONT_URL}/login`), WAIT_MS);
    const token = await driver.executeScript(
      'return window.localStorage.getItem("token")',
    );
    assert.equal(token, null);
  });
});
