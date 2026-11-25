import { globalConfig } from '@ragflux/config';

const isProduction = import.meta.env.PROD;

const appConfig = {
  port: globalConfig.development.ports.web,
  environment: isProduction ? 'production' : 'development',
  isProduction,
  appName: globalConfig.name,
  apiBase: isProduction ? `${globalConfig.production.urls.api}/api/v1` : '/api/v1',
  githubUrl: 'https://github.com/8023time/ragflux',
};

export { appConfig };
export type AppConfig = typeof appConfig;
