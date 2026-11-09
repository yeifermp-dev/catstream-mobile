/** Encode bytes as standard base64. Used for snapshot data URIs on web and native. */
export function encodeBase64(bytes: Uint8Array): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let output = '';
  const length = bytes.length;
  let index = 0;

  while (index + 2 < length) {
    const chunk = (bytes[index] << 16) | (bytes[index + 1] << 8) | bytes[index + 2];
    output += alphabet[(chunk >> 18) & 63];
    output += alphabet[(chunk >> 12) & 63];
    output += alphabet[(chunk >> 6) & 63];
    output += alphabet[chunk & 63];
    index += 3;
  }

  const remaining = length - index;
  if (remaining === 1) {
    const chunk = bytes[index] << 16;
    output += alphabet[(chunk >> 18) & 63];
    output += alphabet[(chunk >> 12) & 63];
    output += '==';
  } else if (remaining === 2) {
    const chunk = (bytes[index] << 16) | (bytes[index + 1] << 8);
    output += alphabet[(chunk >> 18) & 63];
    output += alphabet[(chunk >> 12) & 63];
    output += alphabet[(chunk >> 6) & 63];
    output += '=';
  }

  return output;
}
