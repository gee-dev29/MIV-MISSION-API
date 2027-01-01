import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),

  DATABASE_URL: Joi.string().required(),

  JWT_SECRET: Joi.string().min(16).required(),
  JWT_EXPIRES_IN: Joi.string().default('1d'),

  STRIPE_SECRET_KEY: Joi.string().allow('').optional(),
  STRIPE_WEBHOOK_SECRET: Joi.string().allow('').optional(),

  PAYSTACK_SECRET_KEY: Joi.string().allow('').optional(),

  FRONTEND_URL: Joi.string().uri().allow('').optional(),

  MAIL_FROM: Joi.string().allow('').optional(),
  MAIL_FROM_NAME: Joi.string().allow('').optional(),
  ADMIN_EMAIL: Joi.string().allow('').optional(),
  SMTP_HOST: Joi.string().allow('').optional(),
  SMTP_PORT: Joi.number().integer().min(1).max(65535).default(587),
  SMTP_SECURE: Joi.boolean().default(false),
  SMTP_USER: Joi.string().allow('').optional(),
  SMTP_PASSWORD: Joi.string().allow('').optional(),
  PASSWORD_RESET_URL: Joi.string().uri().allow('').optional(),
  ACCOUNT_ACTIVATION_URL: Joi.string().uri().allow('').optional(),

  ADMIN_ALERT_DONATION_THRESHOLD: Joi.number().default(100000),

  SEED_SUPER_ADMIN_EMAIL: Joi.string().allow('').optional(),
  SEED_SUPER_ADMIN_PASSWORD: Joi.string().allow('').optional(),

  UPLOADS_DIR: Joi.string().default('uploads'),

  MINIO_ENDPOINT: Joi.string().allow('').default('localhost'),
  MINIO_PORT: Joi.number().integer().min(1).max(65535).default(9000),
  MINIO_USE_SSL: Joi.boolean().default(false),
  MINIO_ACCESS_KEY: Joi.string().allow('').optional(),
  MINIO_SECRET_KEY: Joi.string().allow('').optional(),
  MINIO_BUCKET: Joi.string().default('miv-mission-uploads'),
  MINIO_PUBLIC_URL: Joi.string().uri().allow('').optional(),
});
