//Polyfill Node.js core modules in Webpack. This module is only needed for webpack 5+.
const NodePolyfillPlugin = require("node-polyfill-webpack-plugin");

/**
 * Custom angular webpack configuration
 */
module.exports = (config) => {
    // The renderer runs with contextIsolation, so it has no Node.js `require`.
    // Build it for the browser and use window.electronAPI to reach the main process.
    config.target = 'web';

    config.plugins = [
        ...config.plugins,
        new NodePolyfillPlugin({
			  excludeAliases: ["console"]
		})
    ];

    return config;
}
