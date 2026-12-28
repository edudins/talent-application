// A made-up reference number, without letters and digits that look alike.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function newReference() {
  const text = [...crypto.getRandomValues(new Uint8Array(8))].map((byte) => ALPHABET[byte % ALPHABET.length]).join('');
  return `BW-${text.slice(0, 4)}-${text.slice(4)}`;
}
