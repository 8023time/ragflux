import { globalConfig } from '@ragflux/config';

const isProduction = import.meta.env.PROD;
const apiOrigin = isProduction ? globalConfig.production.hosts.api : globalConfig.development.urls.api;

const appConfig = {
  port: globalConfig.development.ports.web,
  environment: isProduction ? 'production' : 'development',
  isProduction,
  appName: globalConfig.name,
  apiBase: `${apiOrigin}/api/v1`,
  githubUrl: 'https://github.com/8023time/ragflux',
};

export { appConfig };
export type AppConfig = typeof appConfig;
