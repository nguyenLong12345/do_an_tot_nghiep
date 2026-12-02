import { Transform } from 'class-transformer';

export function ToBoolean() {
  return Transform(({ obj, key, value }) => {
    const raw = obj && key ? obj[key] : value;
    if (raw === 'true' || raw === true || raw === 1 || raw === '1') return true;
    if (raw === 'false' || raw === false || raw === 0 || raw === '0') return false;
    return undefined;
  });
}
