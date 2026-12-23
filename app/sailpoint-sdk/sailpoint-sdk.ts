import * as sdk from 'sailpoint-api-client';
import axios, { AxiosResponse, RawAxiosRequestConfig } from 'axios';

/**
 * Runtime registry for the SailPoint SDK (sailpoint-api-client).
 *
 * The renderer calls SDK methods by name through one IPC channel. This module
 * finds every API class that the installed SDK exports, maps each method name to
 * its class, and runs the call with the current apiConfig. Nothing is generated:
 * when you update sailpoint-api-client, new methods are available at once.
 *
 * Method names are the SDK method names, for example `listSourcesV1`. Methods of
 * the NERM API classes get a `Nerm` or `NermV2025` suffix, because some NERM
 * method names exist in more than one NERM class.
 */

export type ApiResponse<T> = {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
};

type ApiMethod = (requestParameters?: unknown, axiosOptions?: RawAxiosRequestConfig) => Promise<AxiosResponse<unknown>>;
type ApiInstance = Record<string, ApiMethod>;
type ApiClass = new (configuration?: sdk.Configuration) => object;

type Operation = {
  apiClass: ApiClass;
  sdkMethod: string;
};

type Override = (requestParameters: any, apiConfig: sdk.Configuration) => Promise<ApiResponse<any>>;

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

function addApiClass(registry: Map<string, Operation>, apiClass: ApiClass, suffix: string): void {
  for (const sdkMethod of Object.getOwnPropertyNames(apiClass.prototype)) {
    if (sdkMethod === 'constructor') continue;
    if (typeof (apiClass.prototype as Record<string, unknown>)[sdkMethod] !== 'function') continue;
    const name = sdkMethod + suffix;
    if (registry.has(name)) {
      console.warn(`[sailpoint-sdk] Duplicate SDK method name skipped: ${name} (${apiClass.name})`);
      continue;
    }
    registry.set(name, { apiClass, sdkMethod });
  }
}

function buildRegistry(): Map<string, Operation> {
  const registry = new Map<string, Operation>();
  const exported = sdk as unknown as Record<string, unknown>;

  // Identity Security APIs (v1, v2, ... per operation). The SDK lists them in the SailPoint namespace.
  for (const apiClass of Object.values(sdk.SailPoint)) {
    addApiClass(registry, apiClass as ApiClass, '');
  }

  // NERM APIs
  for (const [name, value] of Object.entries(exported)) {
    if (typeof value !== 'function') continue;
    if (name.endsWith('NERMV2025Api')) addApiClass(registry, value as ApiClass, 'NermV2025');
    else if (name.endsWith('NERMApi')) addApiClass(registry, value as ApiClass, 'Nerm');
  }

  // Generic requests to any path: genericGet, genericPost, genericPut, genericPatch, genericDelete
  addApiClass(registry, sdk.DefaultApi as ApiClass, '');

  return registry;
}

const registry = buildRegistry();

/** All SDK method names that the renderer can call. */
export const sdkMethodNames: string[] = [...registry.keys()].sort();

// ---------------------------------------------------------------------------
// Calls
// ---------------------------------------------------------------------------

export async function handleApiCall<T>(apiCall: () => Promise<AxiosResponse<T>>): Promise<ApiResponse<T>> {
  try {
    const response = await apiCall();
    return {
      data: response.data,
      status: response.status,
      statusText: response.statusText,
      headers: response.headers as Record<string, string>,
    };
  } catch (error) {
    console.error('API call error:', error);
    return generateErrorResponse(error);
  }
}

export function generateErrorResponse(error: unknown): ApiResponse<any> {
  // Axios error with a response: return the response from the API
  if (axios.isAxiosError(error) && error.response) {
    return {
      data: error.response.data,
      status: error.response.status,
      statusText: error.response.statusText,
      headers: error.response.headers as Record<string, string>,
    };
  }

  if (error instanceof Error) {
    return {
      data: { error: error.message },
      status: 500,
      statusText: error.message,
      headers: {},
    };
  }

  return {
    data: { error: 'Unknown error occurred' },
    status: 500,
    statusText: 'Unknown error occurred',
    headers: {},
  };
}

/**
 * Run one SDK method by name.
 *
 * @param method The SDK method name, for example `listSourcesV1`.
 * @param requestParameters The request parameters object of the SDK method, or undefined.
 * @param apiConfig The SDK configuration of the current session.
 */
export async function invokeSdkMethod(
  method: string,
  requestParameters: unknown,
  apiConfig: sdk.Configuration
): Promise<ApiResponse<unknown>> {
  const operation = registry.get(method);
  if (!operation) {
    const message = `Unknown SailPoint SDK method: ${method}`;
    return { data: { error: message }, status: 400, statusText: message, headers: {} };
  }
  if (!apiConfig) {
    const message = 'Not connected to a SailPoint tenant';
    return { data: { error: message }, status: 401, statusText: message, headers: {} };
  }

  const override = overrides[method];
  if (override) {
    return override(requestParameters, apiConfig);
  }

  const api = new operation.apiClass(apiConfig) as ApiInstance;
  return handleApiCall(() => api[operation.sdkMethod](requestParameters));
}

// ---------------------------------------------------------------------------
// Generic helpers for main-process code (for example app/connector)
// ---------------------------------------------------------------------------

export const genericGet = (requestParameters: sdk.DefaultApiGenericGetRequest, apiConfig: sdk.Configuration): Promise<ApiResponse<any>> =>
  handleApiCall(() => new sdk.DefaultApi(apiConfig).genericGet(requestParameters));

export const genericPost = (requestParameters: sdk.DefaultApiGenericPostRequest, apiConfig: sdk.Configuration): Promise<ApiResponse<any>> =>
  handleApiCall(() => new sdk.DefaultApi(apiConfig).genericPost(requestParameters));

export const genericPut = (requestParameters: sdk.DefaultApiGenericPutRequest, apiConfig: sdk.Configuration): Promise<ApiResponse<any>> =>
  handleApiCall(() => new sdk.DefaultApi(apiConfig).genericPut(requestParameters));

export const genericPatch = (requestParameters: sdk.DefaultApiGenericPatchRequest, apiConfig: sdk.Configuration): Promise<ApiResponse<any>> =>
  handleApiCall(() => new sdk.DefaultApi(apiConfig).genericPatch(requestParameters));

export const genericDelete = (requestParameters: sdk.DefaultApiGenericDeleteRequest, apiConfig: sdk.Configuration): Promise<ApiResponse<any>> =>
  handleApiCall(() => new sdk.DefaultApi(apiConfig).genericDelete(requestParameters));

// ---------------------------------------------------------------------------
// Overrides for SDK methods that do not work as generated
// ---------------------------------------------------------------------------

/**
 * importSpConfigV1: the SDK sets `Content-Type: multipart/form-data` without the
 * boundary, and the API returns 400. A null Content-Type lets Axios set the
 * header with the correct boundary.
 */
const importSpConfigV1: Override = (requestParameters, apiConfig) =>
  handleApiCall(() =>
    new sdk.SPConfigApi(apiConfig).importSpConfigV1(requestParameters, {
      headers: { 'Content-Type': null },
    } as unknown as RawAxiosRequestConfig)
  );

/**
 * createUploadedConfigurationV1: Axios in the main process does not send
 * Node.js FormData correctly, and a File loses its Blob methods when it goes
 * through IPC. This version uses fetch(). It accepts a real File or Blob, or a
 * plain `{ content, name, type }` object from the renderer.
 */
const createUploadedConfigurationV1: Override = async (requestParameters, apiConfig) => {
  try {
    const config = apiConfig as any;
    const basePath: string = config.baseurl || config.basePath || '';

    let accessToken: string;
    if (config.accessToken) {
      const raw = config.accessToken;
      accessToken = typeof raw === 'function' ? await raw() : await Promise.resolve(raw);
    } else if (config.clientId && config.clientSecret && config.tokenUrl) {
      const tokenRes = await fetch(config.tokenUrl as string, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: config.clientId,
          client_secret: config.clientSecret,
        }).toString(),
      });
      if (!tokenRes.ok) {
        const errBody = await tokenRes.text().catch(() => '');
        throw new Error(`Token request failed: HTTP ${tokenRes.status} ${errBody}`);
      }
      const tokenData = (await tokenRes.json()) as { access_token: string };
      accessToken = tokenData.access_token;
    } else {
      throw new Error('No authentication credentials found in apiConfig');
    }

    const data = requestParameters.data as any;
    const fileName: string = data.name ?? 'upload.json';
    const fileType: string = data.type ?? 'application/json';
    let blob: Blob;
    if (typeof data.content === 'string') {
      blob = new Blob([data.content], { type: fileType });
    } else if (typeof data.arrayBuffer === 'function') {
      blob = new Blob([await data.arrayBuffer()], { type: fileType });
    } else {
      throw new Error('Cannot read file content: no .content string or .arrayBuffer() method');
    }

    const form = new FormData();
    form.append('data', blob, fileName);
    form.append('name', requestParameters.name);

    const response = await fetch(`${basePath}/configuration-hub/v1/backups/uploads`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
        // No Content-Type: fetch sets it with the multipart boundary
      },
      body: form,
    });

    const responseText = await response.text();
    let responseData: unknown;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = {};
    }

    return {
      data: responseData,
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries((response.headers as any).entries()),
    };
  } catch (error) {
    console.error('[createUploadedConfigurationV1] Error:', error);
    return generateErrorResponse(error);
  }
};

const overrides: Record<string, Override> = {
  importSpConfigV1,
  createUploadedConfigurationV1,
};
