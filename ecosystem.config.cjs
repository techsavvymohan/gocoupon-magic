/**
 * @file ecosystem.config.cjs
 * @description PM2 Process Manager Configuration for GoCoupon VPS Deployment.
 *
 * Usage:
 *   pm2 start ecosystem.config.cjs
 *   pm2 save
 *   pm2 startup
 */

module.exports = {
  apps: [
    {
      name: "gocoupon-web",
      script: "./server/server.ts",
      interpreter: "./node_modules/.bin/tsx",
      interpreter_args: "--env-file=.env",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        HOST: "127.0.0.1",
        ENABLE_BACKGROUND_WORKERS: "false",
      },
      exp_backoff_restart_delay: 100,
    },
    {
      name: "gocoupon-worker",
      script: "./server/worker-runner.ts",
      interpreter: "./node_modules/.bin/tsx",
      interpreter_args: "--env-file=.env",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        ENABLE_BACKGROUND_WORKERS: "true",
      },
      exp_backoff_restart_delay: 100,
    },
  ],
};
