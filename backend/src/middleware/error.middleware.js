import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      error: 'CONFLICT',
      message: `An account with that ${field} already exists`,
    });
  }

  if (err?.name === 'ZodError') {
    const detail = err.errors?.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: detail || 'Validation failed',
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
    });
  }

  logger.error('Unhandled API error', {
    path: req.originalUrl,
    method: req.method,
    error: err?.message,
  });

  return res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: 'An unexpected server error occurred',
  });
}
