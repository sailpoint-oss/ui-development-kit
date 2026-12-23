import { Router } from '@angular/router';
import { ElectronApiFactoryService, SailPointSDKService } from 'sailpoint-components';

/**
 * Tests for SailPointSDKService (projects/sailpoint-components/src/lib/sailpoint-sdk.service.ts).
 * The service is in the component library. This spec is here because Jest runs the specs in src/.
 */
describe('SailPointSDKService', () => {
  const future = () => new Date(Date.now() + 60_000).toISOString();
  const past = () => new Date(Date.now() - 60_000).toISOString();

  function setup(api: Record<string, unknown> | undefined) {
    const factory = { getApi: () => api } as unknown as ElectronApiFactoryService;
    const navigate = jest.fn().mockResolvedValue(true);
    const router = { navigate } as unknown as Router;
    return { service: new SailPointSDKService(factory, router), navigate };
  }

  function fakeApi(overrides: Record<string, unknown> = {}) {
    return {
      sdkMethods: ['listSourcesV1', 'getTenantV1', 'delegationsGetNerm'],
      sdkInvoke: jest.fn().mockResolvedValue({ data: [{ id: '1' }], status: 200, statusText: 'OK', headers: {} }),
      checkAccessTokenStatus: jest.fn().mockResolvedValue({ expiry: future() }),
      refreshTokens: jest.fn().mockResolvedValue({ success: true }),
      ...overrides,
    };
  }

  it('creates one method for each SDK method name', () => {
    const { service } = setup(fakeApi());
    expect(typeof service.listSourcesV1).toBe('function');
    expect(typeof service.getTenantV1).toBe('function');
    expect(typeof service.delegationsGetNerm).toBe('function');
  });

  it('sends the method name and the request parameters to the main process', async () => {
    const api = fakeApi();
    const { service } = setup(api);

    const response = await service.listSourcesV1({ limit: 10 });

    expect(api.checkAccessTokenStatus).toHaveBeenCalled();
    expect(api.sdkInvoke).toHaveBeenCalledWith('listSourcesV1', { limit: 10 });
    expect(response.status).toBe(200);
    expect(response.data[0].id).toBe('1');
  });

  it('sends undefined for a method without request parameters', async () => {
    const api = fakeApi();
    const { service } = setup(api);

    await service.getTenantV1();

    expect(api.sdkInvoke).toHaveBeenCalledWith('getTenantV1', undefined);
  });

  it('refreshes the tokens when the session expired', async () => {
    const api = fakeApi({ checkAccessTokenStatus: jest.fn().mockResolvedValue({ expiry: past() }) });
    const { service, navigate } = setup(api);

    await service.listSourcesV1();

    expect(api.refreshTokens).toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(api.sdkInvoke).toHaveBeenCalled();
  });

  it('goes to the home page when the token refresh fails', async () => {
    const api = fakeApi({
      checkAccessTokenStatus: jest.fn().mockResolvedValue({ expiry: past() }),
      refreshTokens: jest.fn().mockResolvedValue({ success: false, error: 'expired' }),
    });
    const { service, navigate } = setup(api);

    await service.listSourcesV1();

    expect(navigate).toHaveBeenCalledWith(['/home']);
  });

  it('creates no methods when the Electron API is not available', () => {
    const { service } = setup(undefined);
    expect((service as unknown as Record<string, unknown>)['listSourcesV1']).toBeUndefined();
  });
});
