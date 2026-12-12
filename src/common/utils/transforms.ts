export const lower = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;


/** PH mobile numbers: +63 / 63 / 0 prefix, saved as 09XXXXXXXXX. Anything else is left for validation to reject. */
export const phMobile = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const compact = value.replace(/[\s\-()]/g, '');
  const m = /^(?:\+63|63|0)(9\d{9})$/.exec(compact);
  return m ? `0${m[1]}` : value;
};