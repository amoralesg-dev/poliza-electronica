import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { MessageService, ConfirmationService } from 'primeng/api';
import { describe, it, expect, beforeEach } from 'vitest';
import { AppComponent } from './app';
import { AuthTokenService } from './core/services/auth-token.service';

describe('Poliza Electronica App & AuthTokenService', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), provideHttpClient(), MessageService, ConfirmationService]
    }).compileComponents();
  });

  it('should create the root AppComponent', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should decode JWT payload and verify expiration in AuthTokenService', () => {
    const authService = TestBed.inject(AuthTokenService);
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const payload = btoa(JSON.stringify({ sub: 'marco.lopez', roles: ['ROLE_JEFE_CC'], costCenterCode: '9079', exp: futureExp }));
    const fakeJwt = `eyJhbGciOiJIUzI1NiJ9.${payload}.sig`;

    authService.setSession(fakeJwt, 'Marco López');
    expect(authService.username()).toBe('marco.lopez');
    expect(authService.roles()).toContain('ROLE_JEFE_CC');
    expect(authService.costCenterCode()).toBe('9079');
    expect(authService.hasValidToken()).toBe(true);
  });
});
