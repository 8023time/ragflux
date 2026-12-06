export const ModelKind = {
  Chat: 'chat',
  Embed: 'embed',
  Vision: 'vision',
} as const;

export type ModelKind = (typeof ModelKind)[keyof typeof ModelKind];
