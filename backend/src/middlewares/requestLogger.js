const { randomUUID } = require('node:crypto');
const logger = require('../config/logger');

/**
 * Define o nível do log conforme o status HTTP da resposta.
 * @param {number} status - Código HTTP.
 * @returns {'error'|'warn'|'info'} Nível do log.
 */
function levelFromStatus(status) {
  if (status >= 500) return 'error';
  if (status >= 400) return 'warn';
  return 'info';
}

/**
 * Registra a entrada e a saída de cada requisição HTTP.
 * Gera um requestId para correlacionar os logs de uma mesma requisição.
 * Nunca registra corpo, senha ou token.
 * @param {import('express').Request} req - Requisição.
 * @param {import('express').Response} res - Resposta.
 * @param {import('express').NextFunction} next - Próximo middleware.
 */
function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  const requestId = randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const baseInfo = {
    requestId,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
  };

  logger.info('request:start', baseInfo);

  // Quando a resposta termina, calcula o tempo e registra a saída
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    const status = res.statusCode;

    logger.log({
      level: levelFromStatus(status),
      message: 'request:finish',
      ...baseInfo,
      status,
      durationMs: Number(durationMs.toFixed(2)),
      user: req.user?.email, // preenchido se a rota passou pelo authenticateToken
    });
  });

  next();
}

module.exports = requestLogger;
