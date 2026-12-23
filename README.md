# UI Development Kit

<a id="readme-top"></a>

<!-- PROJECT SHIELDS -->

![Issues][issues-shield]
![Contributor Shield][contributor-shield]

[issues-shield]:https://img.shields.io/github/issues/sailpoint-oss/ui-development-kit?label=Issues
[contributor-shield]:https://img.shields.io/github/contributors/sailpoint-oss/ui-development-kit?label=Contributors

<!-- PROJECT LOGO -->
<br />
<div align="center">
  <a href="https://github.com/sailpoint-oss/ui-development-kit">
    <img src="https://avatars.githubusercontent.com/u/63106368?s=200&v=4" alt="Logo" width="80" height="80">
  </a>

  <h3 align="center">SailPoint UI Development Kit</h3>

  <p align="center">
    A desktop application development kit for building SailPoint Identity Security integrations
    <br />
    <a href="https://github.com/sailpoint-oss/ui-development-kit/issues/new?assignees=&labels=bug&projects=&template=bug-report.md&title=%5BBUG%5D+Your+Bug+Report+Here">Report Bug</a>
    ·
    <a href="https://github.com/sailpoint-oss/ui-development-kit/issues/new?assignees=&labels=enhancement&projects=&template=feature-request.md&title=%5BFEATURE%5D+Your+Feature+Request+Here+">Request Feature</a>
  </p>
</div>

## Table of Contents

- [About the Project](#about-the-project)
  - [Angular](#angular)
  - [Electron](#electron)
  - [Key Features](#key-features)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Local Development](#local-development)
- [Using and updating the SailPoint SDK](#using-and-updating-the-sailpoint-sdk)
- [Building the Application](#building-the-application)
- [Usage](#usage)
  - [Environment Configuration](#environment-configuration)
  - [Authentication Methods](#authentication-methods)
- [Contributing](#contributing)
- [License](#license)
- [Support](#support)

<!-- ABOUT THE PROJECT -->
## About the Project

The UI Development Kit is a comprehensive template for building desktop applications that integrate with SailPoint Identity Security. Built on Angular and Electron, it provides a solid foundation for creating cross-platform desktop applications with modern web technologies.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Angular

This project is built with **Angular 19**, leveraging the latest features and improvements of the Angular framework. Angular provides:

- Component-based architecture for maintainable code
- TypeScript support for enhanced development experience
- Angular Material for modern UI components
- Reactive programming with RxJS
- Comprehensive testing framework with Jest
- Built-in internationalization support

[Learn more about Angular](https://angular.io)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Electron

**Electron** enables the creation of cross-platform desktop applications using web technologies. The integration provides:

- Native desktop application experience
- Cross-platform compatibility (Windows, macOS, Linux)
- System-level integrations and secure credential storage
- Offline capabilities when needed
- Native file system access

[Learn more about Electron](https://electronjs.org)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Key Features

When you use this starter, you get several features implemented out of the box:

- **Multi-Environment Management**: Configure and switch between multiple SailPoint tenants
- **Dual Authentication Support**: 
  - OAuth 2.0 browser-based authentication
  - Personal Access Token (PAT) authentication
- **SailPoint SDK Integration**: Pre-configured with the latest SailPoint API client
- **Cross-Platform Desktop Build**: Ready-to-build for Windows, macOS, and Linux
- **Modern UI Framework**: Angular Material components for consistent UX
- **TypeScript Support**: Full TypeScript integration for enhanced development
- **Secure Credential Storage**: Uses system keychain for secure credential management
- **Environment Validation**: Built-in OAuth endpoint validation
- **Developer Tools**: ESLint, Jest testing, and Playwright e2e testing

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Getting Started

### Prerequisites

To use this development kit, you must have Node.js and npm installed. 

- **Node.js**: Version 16.14.0 or higher, or 18.10.0 or higher
- **npm**: Comes bundled with Node.js

You can download Node.js from [nodejs.org](https://nodejs.org/).

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/sailpoint-oss/ui-development-kit.git
   cd ui-development-kit
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the component library:
   ```bash
   npm run build:components
   ```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Local Development (Electron)

To start the application in development mode:

```bash
npm run start
```

This command will:
1. Start the Angular development server
2. Launch the Electron application
3. Enable hot reload for rapid development

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Using and updating the SailPoint SDK

The kit uses the SailPoint TypeScript SDK ([sailpoint-api-client](https://www.npmjs.com/package/sailpoint-api-client)). The SDK runs in the Electron main process, so tokens and TLS settings never come to the renderer. No code is generated.

### Call the SDK from a component

Inject `SailPointSDKService` and call any SDK method by its SDK name:

```typescript
import { SailPointSDKService } from 'sailpoint-components';

constructor(private sdk: SailPointSDKService) {}

async loadSources() {
  const response = await this.sdk.listSourcesV1({ limit: 50 });
  this.sources = response.data;
}
```

- The method names, request types, and response types come from the installed SDK. Your editor shows completions and the SDK documentation for each method.
- Each method returns `Promise<AxiosResponse<T>>`. If the API returns an error, the promise resolves with the error status and body.
- NERM methods have a `Nerm` suffix (for example `delegationsGetNerm`) or a `NermV2025` suffix.
- To call a path that the SDK does not cover, use `genericGet`, `genericPost`, `genericPut`, `genericPatch`, or `genericDelete`.

### How a call works

1. `SailPointSDKService` sends the method name and the request parameters through the `sdk:invoke` IPC channel.
2. The main process ([app/sailpoint-sdk/sailpoint-sdk.ts](app/sailpoint-sdk/sailpoint-sdk.ts)) finds the SDK API class for the method name.
3. The main process runs the method with the configuration of the current session and returns the response.

### Update the SDK

1. Change the `sailpoint-api-client` version in `package.json` and in `app/package.json`.
2. Run `npm install`.
3. Run `npm run build:components` and `npm run electron:tsc`. If the SDK changed a method that the kit uses, the build shows the error.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Creating a new component

To create a new component in the SailPoint components library, use the generate:component script:

```bash
npm run generate:component <component-name>
```

For example, to create a user-management component:

```bash
npm run generate:component user-management
```

This will:
1. Create component files in `projects/sailpoint-components/src/lib/<component-name>/`
2. Add the component to the component selector service
3. Update app routes to include the new component
4. Add a navigation link in the app component
5. Export the component in the public API

After generating the component, you need to:
1. Build the project: `npm run start`
2. Enable the component in the component selector
3. Implement your component logic

## Building the Application

To build the application for distribution:

### Development Build
```bash
npm run build:dev
```

### Production Build
```bash
npm run build:prod
```

### Platform-Specific Builds

| Command | Description | Platform |
| --- | --- | --- |
| `npm run electron:build` | Builds for current platform | Auto-detected |

The built application will be available in the `dist/` directory.

## Usage

### Environment Configuration

1. **Launch the Application**: Start the development kit using `npm start`

2. **Configure Environments**: 
   - Click the settings icon to open environment configuration
   - Add multiple SailPoint tenant configurations
   - Each environment includes:
     - Tenant name and URLs
     - Authentication method preference
     - Secure credential storage

3. **Switch Environments**: Use the dropdown to switch between configured environments

### Authentication Methods

#### Personal Access Token (PAT)
- Requires Client ID and Client Secret
- Stored securely in system keychain
- Suitable for automation and headless scenarios

#### OAuth 2.0
- Browser-based authentication flow
- More secure for interactive use
- Automatic token refresh
- Built-in endpoint validation

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

If you have a suggestion to improve this project, please fork the repo and create a pull request. You can also make a suggestion by opening an issue with the tag `enhancement`.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Development Guidelines

- Follow the existing code style and patterns
- Add tests for new functionality
- Update documentation as needed
- Run linting before submitting: `npm run lint`
- Run tests: `npm test`

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## License

Distributed under the MIT License. See `LICENSE.txt` for more information.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Support

You can discuss this tool and get support from the community:

- [SailPoint Developer Community Forum](https://developer.sailpoint.com/discuss/)
- [GitHub Issues](https://github.com/sailpoint-oss/ui-development-kit/issues) for bug reports and feature requests
- [SailPoint Developer Documentation](https://developer.sailpoint.com/docs/)

<p align="right">(<a href="#readme-top">back to top</a>)</p>