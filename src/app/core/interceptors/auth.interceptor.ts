import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthTokenService } from '../services/auth-token.service';

export const authTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthTokenService);
  const router = inject(Router);
  const token = authService.getAccessToken();

  const headers: Record<string, string> = {
    'X-Application-Code': environment.applicationCode,
    'X-Correlation-Id': crypto?.randomUUID ? crypto.randomUUID() : String(Date.now())
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const cloned = req.clone({ setHeaders: headers });

  return next(cloned).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !req.url.includes('/auth/session-token')) {
        authService.clearSession();
        router.navigateByUrl('/logout');
      }
      return throwError(() => err);
    })
  );
};
