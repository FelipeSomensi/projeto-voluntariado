const logger = require('../config/logger');

/**
 * Middleware global de erros.
 * Registra o erro no log, converte AppError em resposta HTTP
 * e trata erros inesperados como 500, sem expor detalhes ao cliente.
 * @param {Error} error - Erro lançado.
 * @param {import('express').Request} req - Requisição.
 * @param {import('express').Response} res - Resposta.
 * @param {import('express').NextFunction} next - Próximo middleware.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  const statusCode = error.statusCode || 500;
  const message = error.statusCode ? error.message : 'Erro interno do servidor';

  logger.log({
    level: statusCode >= 500 ? 'error' : 'warn',
    message: 'request:error',
    requestId: req.requestId,
    method: req.method,
    url: req.originalUrl,
    status: statusCode,
    name: error.name,
    errorMessage: error.message,
    stack: statusCode >= 500 ? error.stack : undefined,
  });

  res.status(statusCode).json({ message, requestId: req.requestId });
}

module.exports = errorHandler;
