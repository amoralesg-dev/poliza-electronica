import { CorporateOidcConfig } from '@rassini/rassini-ui';
import { environment } from '../../environments/environment';

export function getOidcRedirectUri(): string {
  if (typeof window === 'undefined') {
    return '/poliza-electronica/callback';
  }
  const origin = window.location.origin;
  const pathname = window.location.pathname || '/';
  if (pathname === '/poliza-electronica' || pathname.startsWith('/poliza-electronica/')) {
    return `${origin}/poliza-electronica/callback`;
  }
  return `${origin}/callback`;
}

export function getOidcPostLogoutRedirectUri(): string {
  if (typeof window === 'undefined') {
    return `${environment.employeePortalUrl}/auth/login`;
  }
  const origin = window.location.origin;
  const pathname = window.location.pathname || '/';
  if (pathname === '/poliza-electronica' || pathname.startsWith('/poliza-electronica/')) {
    return `${origin}/poliza-electronica/logout`;
  }
  return `${origin}/logout`;
}

export const POLIZA_OIDC_CONFIG: CorporateOidcConfig = {
  applicationCode: 'POLIZA_ELECTRONICA',
  clientId: 'poliza-electronica-client',
  issuer: environment.oidcIssuer,
  redirectUri: getOidcRedirectUri(),
  postLogoutRedirectUri: getOidcPostLogoutRedirectUri(),
  scope: 'openid profile email roles permissions business_units',
  allowedApiOrigins: environment.allowedApiOrigins || []
};
