import { v4 as uuid } from 'uuid';

export const generatesessionId = () => {
  return uuid().replace(/-/g, '');
};
