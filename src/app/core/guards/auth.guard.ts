import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { map, of, catchError } from 'rxjs';
import { AuthTokenService } from '../services/auth-token.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthTokenService);
  const router = inject(Router);

  authService.initializeFromRuntime();
  if (authService.hasValidToken()) {
    return true;
  }

  // En modo local/dev inicializa sesión predeterminada de Solicitante si aún no tiene token
  return authService.switchCorporateProfile({
    username: 'salvador.cisneros',
    fullName: 'Salvador Cisneros (Solicitante)',
    role: 'ROLE_SOLICITANTE',
    costCenterCode: '9079',
    lane: 'Carril Solicitante'
  }).pipe(
    map(() => true),
    catchError(() => {
      router.navigateByUrl('/logout');
      return of(false);
    })
  );
};
