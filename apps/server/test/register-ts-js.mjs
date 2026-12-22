import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

register('./ts-js-hooks.mjs', pathToFileURL('./apps/server/test/'));
