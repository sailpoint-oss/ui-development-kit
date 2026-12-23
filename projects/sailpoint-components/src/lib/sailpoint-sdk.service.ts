import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ElectronApiFactoryService } from './services/electron-api-factory.service';
import type { ElectronAPIInterface } from './services/electron-api.types';
import type { SailPointSdkMethods } from './sailpoint-sdk.types';

export type {
  SailPointSdkMethods,
  SailPointSdkMethodName,
  SdkMethod,
  SdkApiMethods,
  SdkApiMethodsWithSuffix,
  SdkRequest,
  SdkResponseData,
} from './sailpoint-sdk.types';

/**
 * Typed access to every method of the SailPoint SDK (sailpoint-api-client).
 *
 * Example:
 * ```ts
 * const response = await this.sdk.listSourcesV1({ limit: 10 });
 * const sources = response.data;
 * ```
 *
 * The method types come from the installed SDK (see sailpoint-sdk.types.ts).
 * At runtime, each method sends the call to the Electron main process through
 * one IPC channel. The main process runs the SDK method with the current
 * session, so tokens never come to the renderer.
 */
// Declaration merging adds the SDK method types to the class. The constructor adds the methods.
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging, @typescript-eslint/no-empty-object-type, @typescript-eslint/no-empty-interface
export interface SailPointSDKService extends SailPointSdkMethods {}

@Injectable({
  providedIn: 'root'
})
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class SailPointSDKService {
  private electronAPI: ElectronAPIInterface | undefined;

  constructor(private apiFactory: ElectronApiFactoryService, private router: Router) {
    this.electronAPI = this.apiFactory.getApi();

    for (const method of this.electronAPI?.sdkMethods ?? []) {
      if (method in this) continue;
      Object.defineProperty(this, method, {
        value: (requestParameters?: unknown) => this.invoke(method, requestParameters),
        writable: true,
        configurable: true,
      });
    }
  }

  private async invoke(method: string, requestParameters: unknown): Promise<any> {
    await this.checkSessionBeforeCall();
    return this.electronAPI!.sdkInvoke(method, requestParameters);
  }

  private async checkSessionBeforeCall(): Promise<void> {
    try {
      const sessionStatus = await this.electronAPI!.checkAccessTokenStatus();
      if (sessionStatus && sessionStatus.expiry) {
        const now = new Date();
        const expiryDate = new Date(sessionStatus.expiry);

        if (now >= expiryDate) {
          console.log('Session expired during SDK call - notifying electron');
          const refreshState = await this.electronAPI!.refreshTokens();
          if (!refreshState.success) {
            console.error('Token refresh failed:', refreshState.error);
            this.router.navigate(['/home']).catch((error) => {
              console.error('Navigation error:', error);
            });
          }
        }
      } else {
        console.log('No valid session - navigating to home');
        this.router.navigate(['/home']).catch((error) => {
          console.error('Navigation error:', error);
        });
      }
    } catch (error) {
      console.error('Error checking session status:', error);
      throw error;
    }
  }
}
