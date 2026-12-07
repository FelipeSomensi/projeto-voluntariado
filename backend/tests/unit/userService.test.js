jest.mock('../../src/models/userModel');

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../../src/models/userModel');
const userService = require('../../src/services/userService');

process.env.JWT_SECRET = 'segredo_de_teste';
process.env.JWT_EXPIRES_IN = '1h';

describe('userService', () => {
  describe('loginUser', () => {
    let storedUser;

    beforeAll(async () => {
      storedUser = {
        id: 1,
        email: 'admin@ifrs.edu.br',
        role: 'admin',
        password: await bcrypt.hash('123456', 4),
      };
    });

    it('devolve um token JWT com payload { email, role }', async () => {
      userModel.findByEmail.mockResolvedValue(storedUser);

      const { token } = await userService.loginUser(
        'admin@ifrs.edu.br',
        '123456',
      );
      const payload = jwt.verify(token, process.env.JWT_SECRET);

      expect(payload).toMatchObject({
        email: 'admin@ifrs.edu.br',
        role: 'admin',
      });
    });

    it('lança 401 com senha incorreta', async () => {
      userModel.findByEmail.mockResolvedValue(storedUser);

      await expect(
        userService.loginUser('admin@ifrs.edu.br', 'errada'),
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('lança 401 quando o usuário não existe', async () => {
      userModel.findByEmail.mockResolvedValue(undefined);

      await expect(
        userService.loginUser('ninguem@ifrs.edu.br', '123456'),
      ).rejects.toMatchObject({
        statusCode: 401,
        message: 'Credenciais inválidas',
      });
    });

    it.each([
      ['sem e-mail', undefined, '123456'],
      ['sem senha', 'admin@ifrs.edu.br', ''],
    ])('lança 400 %s', async (_nome, email, password) => {
      await expect(
        userService.loginUser(email, password),
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(userModel.findByEmail).not.toHaveBeenCalled();
    });
  });

  describe('registerUser', () => {
    it('cadastra com perfil user e guarda a senha como hash', async () => {
      userModel.findByEmail.mockResolvedValue(undefined);
      userModel.create.mockResolvedValue(10);

      const result = await userService.registerUser({
        email: 'novo@ifrs.edu.br',
        password: 'abc123',
      });

      const saved = userModel.create.mock.calls[0][0];
      expect(result).toEqual({
        id: 10,
        email: 'novo@ifrs.edu.br',
        role: 'user',
      });
      expect(saved.password).not.toBe('abc123');
      expect(await bcrypt.compare('abc123', saved.password)).toBe(true);
    });

    it('lança 409 quando o e-mail já existe', async () => {
      userModel.findByEmail.mockResolvedValue({ id: 1 });

      await expect(
        userService.registerUser({ email: 'a@a.com', password: '1' }),
      ).rejects.toMatchObject({ statusCode: 409 });
      expect(userModel.create).not.toHaveBeenCalled();
    });

    it('lança 400 sem e-mail ou senha', async () => {
      await expect(
        userService.registerUser({ email: 'a@a.com' }),
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });
});
