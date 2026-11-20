import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PerfilCorporativoModel } from '../models/evaluacion.models';

@Injectable({ providedIn: 'root' })
export class AuthTokenService {
  private readonly accessTokenKey = 'rassini_poliza_accessToken';

  readonly token = signal<string | null>(null);
  readonly username = signal<string>('salvador.cisneros');
  readonly fullName = signal<string>('Salvador Cisneros (Solicitante)');
  readonly roles = signal<string[]>(['ROLE_SOLICITANTE']);
  readonly costCenterCode = signal<string>('9079');

  constructor(private readonly http: HttpClient) {}

  initializeFromRuntime(): void {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const queryToken = url.searchParams.get('token');
    if (queryToken) {
      sessionStorage.setItem(this.accessTokenKey, queryToken);
      url.searchParams.delete('token');
      window.history.replaceState({}, document.title, `${url.pathname}${url.search}${url.hash}`);
    }

    const stored = sessionStorage.getItem(this.accessTokenKey) || localStorage.getItem('accessToken');
    if (stored) {
      this.setSession(stored);
    }
  }

  switchCorporateProfile(profile: PerfilCorporativoModel): Observable<any> {
    return this.http.post<any>(`${environment.polizaApiBaseUrl}/auth/session-token`, profile).pipe(
      tap(res => {
        if (res && res.accessToken) {
          sessionStorage.setItem(this.accessTokenKey, res.accessToken);
          this.setSession(res.accessToken, profile.fullName);
        }
      })
    );
  }

  getProfiles(): Observable<PerfilCorporativoModel[]> {
    return this.http.get<PerfilCorporativoModel[]>(`${environment.polizaApiBaseUrl}/auth/profiles`);
  }

  getAccessToken(): string | null {
    return this.token();
  }

  hasValidToken(toleranceSeconds = 15): boolean {
    const t = this.token();
    if (!t) return false;
    const payload = this.decodePayload(t);
    if (!payload || !payload['exp']) return false;
    const now = Math.floor(Date.now() / 1000);
    return Number(payload['exp']) > now + toleranceSeconds;
  }

  setSession(accessToken: string, customFullName?: string): void {
    this.token.set(accessToken);
    const payload = this.decodePayload(accessToken) || {};
    this.username.set(payload['sub'] || 'salvador.cisneros');
    this.fullName.set(customFullName || payload['name'] || payload['sub'] || 'Usuario Corporativo');
    this.costCenterCode.set(payload['costCenterCode'] || payload['bu'] || '9079');

    const rawRoles = payload['roles'] ?? payload['authorities'] ?? ['ROLE_SOLICITANTE'];
    if (Array.isArray(rawRoles)) {
      this.roles.set(rawRoles.map(r => String(r)));
    } else if (typeof rawRoles === 'string') {
      this.roles.set(rawRoles.split(',').map(r => r.trim()));
    }
  }

  clearSession(): void {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(this.accessTokenKey);
    }
    this.token.set(null);
  }

  private decodePayload(token: string): Record<string, any> | null {
    try {
      const parts = token.split('.');
      if (parts.length < 2) return null;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      return JSON.parse(atob(padded));
    } catch {
      return null;
    }
  }
}
