/**
 * Types for the API that the Electron preload script exposes as window.electronAPI.
 */

/**
 * Interface that defines all the methods used from window.electronAPI.
 */
export interface ElectronAPIInterface {
  // Unified authentication and connection
  unifiedLogin: (environment: string) => Promise<{ success: boolean, error?: string, uuid?: string, authUrl?: string, ttl?: number, confirmationCode?: string }>;
  disconnectFromISC: () => Promise<void>;
  checkAccessTokenStatus: () => Promise<AccessTokenStatus>;
  getCurrentTokenDetails: (environment: string) => Promise<{ tokenDetails: TokenDetails | undefined, error?: string }>;
  // Token management
  refreshTokens: () => Promise<{ success: boolean, error?: string }>;
  validateTokens: (environment: string) => Promise<{ isValid: boolean, needsRefresh: boolean, error?: string }>;
  submitOauthCode: (uuid: string, environment: string, pastedCode: string) => Promise<{ success: boolean, error?: string }>;
  cancelOAuthCodeFlow: (uuid?: string) => Promise<{ success: boolean }>;

  // Environment management
  getTenants: () => Promise<Tenant[]>;
  updateEnvironment: (config: UpdateEnvironmentRequest) => Promise<{ success: boolean, error?: string }>;
  deleteEnvironment: (environment: string) => Promise<{ success: boolean, error?: string }>;
  setActiveEnvironment: (environment: string) => Promise<{ success: boolean, error?: string }>;
  
  // Config file management
  readConfig: () => Promise<any>;
  writeConfig: (config: any) => Promise<any>;

  // Discourse/CoLab marketplace
  getColabPosts: (filter: FilterConfig, limit?: number) => Promise<ColabPostsResponse>;
  getColabPostsByCategory: (category: ColabCategory, limit?: number) => Promise<ColabPostsResponse>;
  getColabTopicRaw: (topicId: number) => Promise<ColabTopicRawResponse>;
  getColabTopic: (topicId: number) => Promise<ColabTopicResponse>;
  getDiscourseUserTitle: (primaryGroupName: string) => Promise<DiscourseUserTitleResponse>;

  // GitHub operations
  getGitHubReleaseArtifact: (githubRepoUrl: string) => Promise<GitHubReleaseArtifactResponse>;
  listGitHubJsonFiles: (githubRepoUrl: string) => Promise<GitHubFilesResponse>;
  getGitHubFileContent: (downloadUrl: string, filename: string) => Promise<GitHubFileContentResponse>;

  // Config Hub git operations
  getGitRepoSettings: () => Promise<GitRepoSettings | null>;
  saveGitRepoSettings: (settings: GitRepoSettings) => Promise<{ success: boolean; error?: string }>;
  getFileCommitHistory: (owner: string, repo: string, path: string, branch?: string, limit?: number) => Promise<GitCommit[]>;
  getFileAtRef: (owner: string, repo: string, path: string, ref: string) => Promise<string>;

  // Config Hub GitHub credential handling (Electron only - OS safeStorage)
  setConfigHubGitToken: (token: string) => Promise<{ success: boolean; error?: string }>;
  deleteConfigHubGitToken: () => Promise<{ success: boolean; error?: string }>;
  hasConfigHubGitToken: () => Promise<boolean>;
  configHubGitHubRequest: (apiPath: string) => Promise<{ ok: boolean; status: number; body: unknown; error?: string }>;

  // Connector deployment
  uploadConnector: (githubRepoUrl: string, connectorAlias?: string) => Promise<ConnectorDeploymentResponse>;
  
  // Connector Customizer Deployment
  uploadCustomizer: (githubRepoUrl: string, customizerName?: string) => Promise<CustomizerDeploymentResponse>;
  
  // SailPoint SDK (use SailPointSDKService instead of calling these directly)
  sdkMethods: string[];
  sdkInvoke: (method: string, requestParameters?: unknown) => Promise<unknown>;

  // Methods added by other preload modules
  [key: string]: any;
}

// Supporting Types
export type UpdateEnvironmentRequest = {
  environmentName: string;
  tenantUrl: string;
  baseUrl: string;
  nermBaseUrl?: string;
  authtype: AuthMethods;
  clientId?: string;
  clientSecret?: string;
  bypassTLS?: boolean;
  caCertPath?: string;
}

export type Tenant = {
  active: boolean;
  name: string;
  apiUrl: string;
  tenantUrl: string;
  nermBaseUrl?: string;
  clientId?: string;
  clientSecret?: string;
  authtype: AuthMethods;
  tenantName: string;
}

export type TokenSet = {
  accessToken: string;
  accessExpiry: Date;
  refreshToken: string;
  refreshExpiry: Date;
}

export type AccessTokenStatus = {
  authtype: AuthMethods;
  accessTokenIsValid: boolean;
  expiry?: Date;
  needsRefresh: boolean;
}

export type RefreshTokenStatus = {
  authtype: "oauth";
  refreshTokenIsValid: boolean;
  expiry?: Date;
  needsRefresh: boolean;
}

export type AuthPayload = {
  tenant_id: string;
  pod: string;
  org: string;
  identity_id: string;
  user_name: string;
  strong_auth: boolean;
  authorities: string[];
  client_id: string;
  strong_auth_supported: boolean;
  scope: string[];
  exp: number;
  jti: string;
};

export type TokenDetails = {
  expiry: Date;
} & AuthPayload;

// Auth Methods
export type AuthMethods = "oauth" | "pat";

// Discourse/CoLab Types
export interface FilterConfig {
  category: string;
  tags: string[];
}

export interface ColabPost {
  id: number;
  creatorName: string;
  excerpt: string;
  creatorImage: string;
  creatorTitle: string;
  tags: string[];
  image: string;
  link: string;
  title: string;
  views: number;
  liked: number;
  replies: number;
  solution: boolean;
  readTime: number;
  slug: string;
}

export type ColabCategory = 
  | 'workflows'
  | 'saas-connectors'
  | 'saas-connector-customizers'
  | 'community-tools'
  | 'rules'
  | 'transforms'
  | 'iiq-plugins';

export type ColabPostsResponse = {
  success: boolean;
  data?: ColabPost[];
  error?: string;
};

export type ColabTopicRawResponse = {
  success: boolean;
  data?: string;
  error?: string;
};

export type ColabTopicResponse = {
  success: boolean;
  data?: any;
  error?: string;
};

export type DiscourseUserTitleResponse = {
  success: boolean;
  data?: string;
  error?: string;
};

export type GitHubReleaseArtifactResponse = {
  success: boolean;
  downloadUrl?: string;
  filename?: string;
  tagName?: string;
  error?: string;
};

export type GitHubRepoFile = {
  name: string;
  path: string;
  type: 'file' | 'dir';
  download_url: string | null;
  size: number;
};

export type GitHubFilesResponse = {
  success: boolean;
  files?: GitHubRepoFile[];
  error?: string;
};

export type GitHubFileContentResponse = {
  success: boolean;
  content?: string;
  filename?: string;
  error?: string;
};

export type ConnectorDeploymentResponse = {
  success: boolean;
  connectorId?: string;
  version?: number;
  error?: string;
};

export type CustomizerDeploymentResponse = {
  success: boolean;
  customizerId?: string;
  version?: number;
  error?: string;
};

// Config Hub types
export type AuthMethod = 'pat' | 'ssh';

// Credentials are never included here - the GitHub token lives in the main
// process behind Electron safeStorage.
export type GitRepoSettings = {
  repoUrl: string;
  authMethod: AuthMethod;
  sshKeyPath?: string;
  defaultBranch: string;
  backupsPath: string;
};

export type GitCommit = {
  sha: string;
  message: string;
  author: string;
  timestamp: string;
};
