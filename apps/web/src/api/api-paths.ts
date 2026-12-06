import { appConfig } from '@/configs/global-info';

export const apiPaths = {
  user: {
    sendCode: `${appConfig.apiBase}/auth/send-code`,
    login: `${appConfig.apiBase}/auth/login`,
    refresh: `${appConfig.apiBase}/auth/refresh`,
    me: `${appConfig.apiBase}/auth/me`,
    logout: `${appConfig.apiBase}/auth/logout`,
  },
  chat: {
    list: `${appConfig.apiBase}/sessions`,
    create: `${appConfig.apiBase}/sessions`,
    rename: (sessionId: string) => `${appConfig.apiBase}/sessions/${sessionId}`,
    delete: (sessionId: string) => `${appConfig.apiBase}/sessions/${sessionId}`,
    messages: (sessionId: string) => `${appConfig.apiBase}/sessions/${sessionId}/messages`,
    completions: `${appConfig.apiBase}/chat/completions`,
  },
  dataset: {
    list: `${appConfig.apiBase}/dataset`,
    create: `${appConfig.apiBase}/dataset`,
    detail: (datasetId: string) => `${appConfig.apiBase}/dataset/${datasetId}`,
    update: (datasetId: string) => `${appConfig.apiBase}/dataset/${datasetId}`,
    delete: (datasetId: string) => `${appConfig.apiBase}/dataset/${datasetId}`,
  },
  document: {
    createUploadUrl: `${appConfig.apiBase}/documents/upload-url`,
    list: (datasetId: string) => `${appConfig.apiBase}/dataset/${datasetId}/documents`,
    register: (datasetId: string) => `${appConfig.apiBase}/dataset/${datasetId}/documents`,
    batchStatus: `${appConfig.apiBase}/documents/batch-status`,
    detail: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}`,
    update: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}`,
    delete: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}`,
    preview: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/preview`,
    download: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/download`,
    progress: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/progress`,
    parse: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/parse`,
    stop: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/stop`,
  },
  chunk: {
    list: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/chunks`,
    update: (chunkId: string) => `${appConfig.apiBase}/chunks/${encodeURIComponent(chunkId)}`,
    batchUpdate: `${appConfig.apiBase}/chunks/batch`,
  },
  model: {
    chat: {
      list: `${appConfig.apiBase}/chat-models`,
      create: `${appConfig.apiBase}/chat-models`,
      test: `${appConfig.apiBase}/chat-models/test`,
      update: (id: string) => `${appConfig.apiBase}/chat-models/${id}`,
      delete: (id: string) => `${appConfig.apiBase}/chat-models/${id}`,
    },
    embed: {
      list: `${appConfig.apiBase}/embed-models`,
      create: `${appConfig.apiBase}/embed-models`,
      test: `${appConfig.apiBase}/embed-models/test`,
      update: (id: string) => `${appConfig.apiBase}/embed-models/${id}`,
      delete: (id: string) => `${appConfig.apiBase}/embed-models/${id}`,
    },
    vision: {
      list: `${appConfig.apiBase}/vision-models`,
      create: `${appConfig.apiBase}/vision-models`,
      test: `${appConfig.apiBase}/vision-models/test`,
      update: (id: string) => `${appConfig.apiBase}/vision-models/${id}`,
      delete: (id: string) => `${appConfig.apiBase}/vision-models/${id}`,
    },
  },
  retrieval: {
    test: `${appConfig.apiBase}/retrieval/test`,
  },
};
