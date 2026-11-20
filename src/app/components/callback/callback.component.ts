import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthenticationService } from '@rassini/rassini-ui';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: sans-serif;">
      <h2>Procesando autenticación corporativa SSO IAM (OIDC / PKCE)...</h2>
      @if (error) {
        <p style="color: red; font-weight: bold;">Error: {{ error }}</p>
      } @else {
        <p>Validando credenciales y extrayendo contexto corporativo...</p>
      }
    </div>
  `
})
export class CallbackComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly corporateAuth = inject(AuthenticationService);

  error: string | null = null;

  private isTrustedRedirectOrigin(origin: string): boolean {
    const currentOrigin = typeof window !== 'undefined' && window.location ? window.location.origin : '';
    if (currentOrigin && origin === currentOrigin) {
      return true;
    }
    try {
      const targetOrigin = new URL(origin).origin;
      const allowedOrigins: string[] = environment.allowedApiOrigins || [];
      return allowedOrigins.some(allowed => {
        try {
          return new URL(allowed).origin === targetOrigin;
        } catch {
          return false;
        }
      });
    } catch {
      return false;
    }
  }

  getAndClearTargetRoute(): string {
    const storageAdapter = this.corporateAuth.getStorageAdapter?.();
    const rawFromSession = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('rassini_redirect_url') : null;
    const rawFromAdapter = storageAdapter ? storageAdapter.getItem('rassini_redirect_url') : null;

    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('rassini_redirect_url');
      sessionStorage.removeItem('rassini_POLIZA_ELECTRONICA_rassini_redirect_url');
    }
    if (storageAdapter) {
      storageAdapter.removeItem('rassini_redirect_url');
    }

    const rawRedirect = rawFromSession || rawFromAdapter;
    if (!rawRedirect || rawRedirect.trim() === '') {
      return '/dashboard';
    }

    try {
      let targetPath = rawRedirect.trim();
      const lower = targetPath.toLowerCase();
      if (targetPath.startsWith('//') || lower.startsWith('javascript:') || lower.startsWith('data:')) {
        return '/dashboard';
      }
      if (lower.startsWith('http://') || lower.startsWith('https://')) {
        const parsed = new URL(targetPath);
        if (!this.isTrustedRedirectOrigin(parsed.origin)) {
          return '/dashboard';
        }
        targetPath = parsed.pathname + (parsed.search || '');
      }
      if (targetPath.startsWith('/poliza-electronica/')) {
        targetPath = targetPath.replace('/poliza-electronica/', '/');
      }
      if (targetPath === '/callback' || targetPath === '/logout' || targetPath === '/access-denied' || targetPath === '/') {
        return '/dashboard';
      }
      return targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
    } catch {
      return '/dashboard';
    }
  }

  ngOnInit(): void {
    if (this.corporateAuth.isAuthenticated() || this.corporateAuth.hasValidTokenInStorage()) {
      if (!this.corporateAuth.isAuthenticated()) {
        this.corporateAuth.restoreSession();
      }
      this.router.navigateByUrl(this.getAndClearTargetRoute(), { replaceUrl: true });
      return;
    }

    this.route.queryParams.subscribe(params => {
      const code = params['code'];
      const state = params['state'];
      const error = params['error'];

      if (error) {
        this.error = params['error_description'] || error;
        return;
      }

      if (!code || !state) {
        this.router.navigateByUrl('/logout', { replaceUrl: true });
        return;
      }

      this.corporateAuth.handleCallback(code, state).subscribe({
        next: () => {
          this.router.navigateByUrl(this.getAndClearTargetRoute(), { replaceUrl: true });
        },
        error: (err) => {
          this.error = err.message || 'Error al intercambiar el código por tokens en SSO IAM.';
        }
      });
    });
  }
}
