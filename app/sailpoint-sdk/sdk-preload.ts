const { ipcRenderer } = require('electron');

/**
 * Preload bridge for the SailPoint SDK.
 *
 * The Angular SailPointSDKService uses `sdkMethods` to create one typed method
 * per SDK operation, and sends each call through `sdkInvoke`.
 */
const sdkPreload = {
  sdkMethods: ipcRenderer.sendSync('sdk:methods') as string[],
  sdkInvoke: (method: string, requestParameters?: unknown) =>
    ipcRenderer.invoke('sdk:invoke', method, requestParameters),
};

module.exports = sdkPreload;
