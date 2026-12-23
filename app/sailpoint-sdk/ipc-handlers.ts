import { ipcMain } from 'electron';
import { apiConfig } from '../authentication/auth';
import { invokeSdkMethod, sdkMethodNames } from './sailpoint-sdk';

/**
 * IPC handlers for the SailPoint SDK.
 *
 * - `sdk:methods` (synchronous): returns the names of all SDK methods. The
 *   preload script reads this list once, when the window loads.
 * - `sdk:invoke`: runs one SDK method in the main process with the current
 *   apiConfig. Tokens and TLS settings stay in the main process.
 */
export function setupSailPointSDKHandlers(): void {
  ipcMain.on('sdk:methods', (event) => {
    event.returnValue = sdkMethodNames;
  });

  ipcMain.handle('sdk:invoke', async (_event, method: string, requestParameters: unknown) => {
    return invokeSdkMethod(method, requestParameters, apiConfig);
  });
}
