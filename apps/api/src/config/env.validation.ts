import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').required(),

  DATABASE_URL: Joi.string().uri().required(),

  JWT_SECRET: Joi.string().min(16).required(),

  CORS_ORIGINS: Joi.string().required(),

  LOG_LEVEL: Joi.string().valid('debug', 'info', 'warn', 'error').required(),

  TZ: Joi.string().required(),
});
