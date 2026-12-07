const { bearer } = require('../helpers/auth');

jest.mock('../../src/models/userModel');

const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../../src/models/userModel');
const app = require('../../src/app');

describe('POST /auth/login', () => {
  let admin;

  beforeAll(async () => {
    admin = {
      id: 1,
      email: 'admin@ifrs.edu.br',
      role: 'admin',
      password: await bcrypt.hash('123456', 4),
    };
  });

  it('200: devolve um token JWT com { email, role }', async () => {
    userModel.findByEmail.mockResolvedValue(admin);

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@ifrs.edu.br', password: '123456' });

    expect(res.statusCode).toBe(200);
    const payload = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(payload).toMatchObject({
      email: 'admin@ifrs.edu.br',
      role: 'admin',
    });
  });

  it('401: senha incorreta', async () => {
    userModel.findByEmail.mockResolvedValue(admin);

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@ifrs.edu.br', password: 'errada' });

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe('Credenciais inválidas');
  });

  it('401: usuário inexistente', async () => {
    userModel.findByEmail.mockResolvedValue(undefined);

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'x@ifrs.edu.br', password: '123456' });

    expect(res.statusCode).toBe(401);
  });

  it('400: corpo sem senha', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@ifrs.edu.br' });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('E-mail e senha são obrigatórios');
  });

  it('não vaza o hash da senha na resposta', async () => {
    userModel.findByEmail.mockResolvedValue(admin);

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@ifrs.edu.br', password: '123456' });

    expect(JSON.stringify(res.body)).not.toContain(admin.password);
  });
});

describe('POST /auth/register', () => {
  it('201: cadastra com perfil user', async () => {
    userModel.findByEmail.mockResolvedValue(undefined);
    userModel.create.mockResolvedValue(5);

    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'novo@ifrs.edu.br', password: 'abc123' });

    expect(res.statusCode).toBe(201);
    expect(res.body).toEqual({
      id: 5,
      email: 'novo@ifrs.edu.br',
      role: 'user',
    });
  });

  it('409: e-mail já cadastrado', async () => {
    userModel.findByEmail.mockResolvedValue({ id: 1 });

    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'admin@ifrs.edu.br', password: '123456' });

    expect(res.statusCode).toBe(409);
  });

  it('não permite escolher o perfil: ignora role=admin do corpo', async () => {
    userModel.findByEmail.mockResolvedValue(undefined);
    userModel.create.mockResolvedValue(6);

    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'hack@ifrs.edu.br', password: '1', role: 'admin' });

    expect(res.body.role).toBe('user');
    expect(userModel.create.mock.calls[0][0].role).toBe('user');
  });
});

describe('GET /dashboard', () => {
  it('401: sem token', async () => {
    const res = await request(app).get('/dashboard');

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe('Token não informado');
  });

  it('401: token inválido', async () => {
    const res = await request(app)
      .get('/dashboard')
      .set('Authorization', 'Bearer token.falso.aqui');

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe('Token inválido ou expirado');
  });

  it('200: com token válido identifica o usuário', async () => {
    const res = await request(app)
      .get('/dashboard')
      .set('Authorization', bearer('user'));

    expect(res.statusCode).toBe(200);
    expect(res.body.user).toBe('user@ifrs.edu.br');
  });
});
