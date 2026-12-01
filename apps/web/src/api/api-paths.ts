import { appConfig } from '@/configs/global-info';

export const apiPaths = {
  auth: {
    sendCode: `${appConfig.apiBase}/auth/send-code`,
    login: `${appConfig.apiBase}/auth/login`,
    refresh: `${appConfig.apiBase}/auth/refresh`,
    me: `${appConfig.apiBase}/auth/me`,
    logout: `${appConfig.apiBase}/auth/logout`,
  },
  sessions: {
    list: `${appConfig.apiBase}/sessions`,
    create: `${appConfig.apiBase}/sessions`,
    rename: (sessionId: string) => `${appConfig.apiBase}/sessions/${sessionId}`,
    delete: (sessionId: string) => `${appConfig.apiBase}/sessions/${sessionId}`,
    messages: (sessionId: string) => `${appConfig.apiBase}/sessions/${sessionId}/messages`,
  },
  chat: {
    completions: `${appConfig.apiBase}/chat/completions`,
  },
  datasets: {
    list: `${appConfig.apiBase}/datasets`,
    create: `${appConfig.apiBase}/datasets`,
    listDocuments: (datasetId: string) => `${appConfig.apiBase}/datasets/${datasetId}/documents`,
    registerDocument: (datasetId: string) => `${appConfig.apiBase}/datasets/${datasetId}/documents`,
  },
  dataset: {
    detail: (datasetId: string) => `${appConfig.apiBase}/dataset/${datasetId}`,
    update: (datasetId: string) => `${appConfig.apiBase}/dataset/${datasetId}`,
    delete: (datasetId: string) => `${appConfig.apiBase}/dataset/${datasetId}`,
  },
  documents: {
    createUploadUrl: `${appConfig.apiBase}/documents/upload-url`,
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
  chunks: {
    list: (documentId: string) => `${appConfig.apiBase}/documents/${documentId}/chunks`,
    update: (chunkId: string) => `${appConfig.apiBase}/chunks/${encodeURIComponent(chunkId)}`,
    batchUpdate: `${appConfig.apiBase}/chunks/batch`,
  },
  models: {
    testChat: `${appConfig.apiBase}/models/test-chat`,
    testEmbed: `${appConfig.apiBase}/models/test-embed`,
    testVision: `${appConfig.apiBase}/models/test-vision`,
  },
  chatModels: {
    list: `${appConfig.apiBase}/chat-models`,
    create: `${appConfig.apiBase}/chat-models`,
    update: (id: string) => `${appConfig.apiBase}/chat-modaels/${id}`,
    delete: (id: string) => `${appConfig.apiBase}/chat-models/${id}`,
  },
  embedModels: {
    list: `${appConfig.apiBase}/embed-models`,
    create: `${appConfig.apiBase}/embed-models`,
    update: (id: string) => `${appConfig.apiBase}/embed-models/${id}`,
    delete: (id: string) => `${appConfig.apiBase}/embed-models/${id}`,
  },
  visionModels: {
    list: `${appConfig.apiBase}/vision-models`,
    create: `${appConfig.apiBase}/vision-models`,
    update: (id: string) => `${appConfig.apiBase}/vision-models/${id}`,
    delete: (id: string) => `${appConfig.apiBase}/vision-models/${id}`,
  },
  retrieval: {
    test: `${appConfig.apiBase}/retrieval/test`,
  },
};
