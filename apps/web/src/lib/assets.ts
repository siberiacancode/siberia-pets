import { createCatalog, createScenes } from '@siberia-pets/core';

const resolve = (path: string) => `/pets/assets/${path}`;
export const { catalog, byId } = createCatalog(resolve);
export const scenes = createScenes(resolve);
