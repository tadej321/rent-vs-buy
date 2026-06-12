// Generic JSON-over-HTTP client used by ingestion adapters and any other
// caller that needs to talk to an external API. Returns parsed JSON as
// `unknown` — callers validate the shape with zod themselves.
//
// Failures surface as a single `HttpRequestError` carrying a discriminated
// `kind` so callers (or upstream error reporters) can distinguish a 4xx/5xx
// response from a network drop or a malformed JSON body. The original cause
// is preserved on `cause` for the non-status kinds.

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestJsonOptions {
  method?: HttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export type HttpErrorKind = 'status' | 'network' | 'parse';

export class HttpRequestError extends Error {
  readonly kind: HttpErrorKind;
  readonly url: string;
  readonly method: HttpMethod;
  readonly status?: number;
  readonly statusText?: string;
  readonly bodySnippet?: string;

  constructor(init: {
    kind: HttpErrorKind;
    url: string;
    method: HttpMethod;
    message: string;
    status?: number;
    statusText?: string;
    bodySnippet?: string;
    cause?: unknown;
  }) {
    super(init.message, init.cause !== undefined ? { cause: init.cause } : undefined);
    this.name = 'HttpRequestError';
    this.kind = init.kind;
    this.url = init.url;
    this.method = init.method;
    this.status = init.status;
    this.statusText = init.statusText;
    this.bodySnippet = init.bodySnippet;
  }
}

const BODY_SNIPPET_MAX = 512;

function snippet(text: string): string {
  return text.length > BODY_SNIPPET_MAX ? `${text.slice(0, BODY_SNIPPET_MAX)}…` : text;
}

export async function requestJson(
  url: string,
  options: RequestJsonOptions = {},
): Promise<unknown> {
  const method: HttpMethod = options.method ?? (options.body !== undefined ? 'POST' : 'GET');
  const hasBody = options.body !== undefined;
  const headers: Record<string, string> = {
    accept: 'application/json',
    ...(hasBody ? { 'content-type': 'application/json' } : {}),
    ...options.headers,
  };

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (cause) {
    throw new HttpRequestError({
      kind: 'network',
      url,
      method,
      message: `${method} ${url} failed: network error`,
      cause,
    });
  }

  if (!response.ok) {
    let bodyText = '';
    try {
      bodyText = await response.text();
    } catch {
      // Ignore — we still want to throw the status error below.
    }
    throw new HttpRequestError({
      kind: 'status',
      url,
      method,
      status: response.status,
      statusText: response.statusText,
      bodySnippet: bodyText ? snippet(bodyText) : undefined,
      message: `${method} ${url} failed: ${response.status} ${response.statusText}`,
    });
  }

  try {
    return await response.json();
  } catch (cause) {
    throw new HttpRequestError({
      kind: 'parse',
      url,
      method,
      message: `${method} ${url} failed: response was not valid JSON`,
      cause,
    });
  }
}

// Companion to requestJson for callers that need binary payloads (ZIPs,
// images, etc.). Same error envelope; the `parse` kind here covers
// "the server returned but the body couldn't be read" rather than JSON parse.
export async function requestBytes(
  url: string,
  options: Omit<RequestJsonOptions, 'body'> = {},
): Promise<ArrayBuffer> {
  const method: HttpMethod = options.method ?? 'GET';
  const headers: Record<string, string> = {
    accept: 'application/octet-stream, application/zip, */*',
    ...options.headers,
  };

  let response: Response;
  try {
    response = await fetch(url, { method, headers, signal: options.signal });
  } catch (cause) {
    throw new HttpRequestError({
      kind: 'network',
      url,
      method,
      message: `${method} ${url} failed: network error`,
      cause,
    });
  }

  if (!response.ok) {
    let bodyText = '';
    try {
      bodyText = await response.text();
    } catch {
      // Ignore — we still want to throw the status error below.
    }
    throw new HttpRequestError({
      kind: 'status',
      url,
      method,
      status: response.status,
      statusText: response.statusText,
      bodySnippet: bodyText ? snippet(bodyText) : undefined,
      message: `${method} ${url} failed: ${response.status} ${response.statusText}`,
    });
  }

  try {
    return await response.arrayBuffer();
  } catch (cause) {
    throw new HttpRequestError({
      kind: 'parse',
      url,
      method,
      message: `${method} ${url} failed: response body could not be read as bytes`,
      cause,
    });
  }
}
