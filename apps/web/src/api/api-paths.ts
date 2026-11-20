import { appConfig } from '@/configs/global-info';

export const apiPaths = {
  auth: {
    sendCode: `${appConfig.apiBase}/auth/send-code`,
    login: `${appConfig.apiBase}/auth/login`,
    logout: `${appConfig.apiBase}/auth/logout`,
    me: `${appConfig.apiBase}/auth/me`,
    refresh: `${appConfig.apiBase}/auth/refresh`,
  },
  sessions: {
    list: `${appConfig.apiBase}/sessions`,
    detail: (sessionId: string) => `${appConfig.apiBase}/sessions/${sessionId}`,
    messages: (sessionId: string) => `${appConfig.apiBase}/sessions/${sessionId}/messages`,
  },
  chat: {
    completions: `${appConfig.apiBase}/chat/completions`,
  },
  datasets: {
    list: `${appConfig.apiBase}/datasets`,
    detail: (datasetId: string) => `${appConfig.apiBase}/datasets/${datasetId}`,
    documents: (datasetId: string) => `${appConfig.apiBase}/datasets/${datasetId}/documents`,
  },
  documents: {
    uploadUrl: `${appConfig.apiBase}/documents/upload-url`,
    batchStatus: `${appConfig.apiBase}/documents/batch-status`,
    detail: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}`,
    preview: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/preview`,
    download: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/download`,
    parse: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/parse`,
    stop: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/stop`,
    chunks: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/chunks`,
  },
  chunks: {
    detail: (chunkId: string) => `${appConfig.apiBase}/chunks/${encodeURIComponent(chunkId)}`,
  },
  models: {
    defaults: `${appConfig.apiBase}/models/defaults`,
    testEmbed: `${appConfig.apiBase}/models/test-embed`,
    testVision: `${appConfig.apiBase}/models/test-vision`,
  },
  embedModels: {
    list: `${appConfig.apiBase}/embed-models`,
    detail: (id: string) => `${appConfig.apiBase}/embed-models/${id}`,
  },
  visionModels: {
    list: `${appConfig.apiBase}/vision-models`,
    detail: (id: string) => `${appConfig.apiBase}/vision-models/${id}`,
  },
  retrieval: {
    test: `${appConfig.apiBase}/retrieval/test`,
  },
};
