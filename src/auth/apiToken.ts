export type AccessTokenProvider = (forceRefresh: boolean) => Promise<string | null>;

const NO_TOKEN: AccessTokenProvider = async () => null;

let provider: AccessTokenProvider = NO_TOKEN;

/** The API client calls this before each request. Unconfigured apps resolve null. */
export function getAccessToken(forceRefresh = false): Promise<string | null> {
  return provider(forceRefresh);
}

export function setAccessTokenProvider(next: AccessTokenProvider | null): void {
  provider = next ?? NO_TOKEN;
}
