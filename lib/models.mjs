// Licence note for a model file name (models.json). Unknown = "read the model card".
import fs from 'node:fs';
import path from 'node:path';
import {KIT} from './name.mjs';

const TABLE = JSON.parse(fs.readFileSync(path.join(KIT, 'models.json'), 'utf8'));

export function licenseFor(engine, file) {
  if (engine === 'agent') return {...TABLE.agent, file: null};
  if (!file) return {name: 'unknown', license: 'unknown', commercial: 'read the model card', file: null};
  const hit = TABLE.models.find((m) => new RegExp(m.match, 'i').test(file));
  return hit ? {name: hit.name, license: hit.license, commercial: hit.commercial, card: hit.card, file} : {name: file, license: 'unknown', commercial: 'read the model card before you sell pictures', file};
}
