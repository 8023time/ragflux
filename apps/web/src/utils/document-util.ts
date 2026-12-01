import { FileTypeSuffixMap } from '@/constants/file';

export const getExtension = (name: string) => {
  return name?.slice(name.lastIndexOf('.') + 1).toLowerCase() ?? '';
};

export const isPdf = (name: string) => {
  return getExtension(name) === FileTypeSuffixMap.pdf[0];
};
