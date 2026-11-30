export async function sha256Hex(
  input: string | Uint8Array<ArrayBuffer>
): Promise<string> {
  const data: Uint8Array<ArrayBuffer> =
    typeof input === "string"
      ? new TextEncoder().encode(input)
      : new Uint8Array(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function decodeBase64(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function computeChainHash(
  prevHash: string,
  plaintextSha256: string,
  serverTsIso: string,
  evidenceId: string
): Promise<string> {
  return await sha256Hex(
    `${prevHash}|${plaintextSha256}|${serverTsIso}|${evidenceId}`
  );
}