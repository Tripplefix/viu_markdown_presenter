/**
 * MSAL (Microsoft Authentication Library) Configuration
 * 
 * This configures Azure AD authentication for accessing SharePoint
 */

import { Configuration, PopupRequest } from '@azure/msal-browser'

// Azure AD configuration - these values come from your Azure AD app registration
export const msalConfig: Configuration = {
  auth: {
    clientId: process.env.NEXT_PUBLIC_AZURE_CLIENT_ID || '', // Your Application (client) ID
    authority: `https://login.microsoftonline.com/${process.env.NEXT_PUBLIC_AZURE_TENANT_ID || 'common'}`, // Your Directory (tenant) ID
    redirectUri: process.env.NEXT_PUBLIC_AZURE_REDIRECT_URI || 'http://localhost:3000', // Must match Azure AD app registration
  },
  cache: {
    cacheLocation: 'sessionStorage', // Store tokens in session storage (cleared on browser close)
    storeAuthStateInCookie: false, // Set to true for IE11 or Edge
  },
}

// Scopes required for SharePoint access
export const loginRequest: PopupRequest = {
  scopes: [
    'User.Read', // Basic user profile
    'Files.ReadWrite.All', // Read/write files in SharePoint
    'Sites.ReadWrite.All', // Access SharePoint sites
  ],
}

// SharePoint configuration
export const sharePointConfig = {
  siteUrl: process.env.NEXT_PUBLIC_SHAREPOINT_SITE_URL || '', // e.g., https://viu.sharepoint.com/sites/your-site
  libraryName: process.env.NEXT_PUBLIC_SHAREPOINT_LIBRARY || 'Documents', // Document library name
  folderPath: 'PresentationAssets', // Folder within library for images
}

// Graph API endpoints
export const graphConfig = {
  graphMeEndpoint: 'https://graph.microsoft.com/v1.0/me',
  graphSitesEndpoint: 'https://graph.microsoft.com/v1.0/sites',
}
