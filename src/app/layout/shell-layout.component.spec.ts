import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { AuthenticationService, CorporateNavigationMenu, NavigationService } from '@rassini/rassini-ui';
import { ShellLayoutComponent } from './shell-layout.component';

interface ExtendedMenu extends Omit<CorporateNavigationMenu, 'children'> {
  applicationCode?: string | null;
  children?: ExtendedMenu[];
}

describe('ShellLayoutComponent - mapCorporateMenusToRassiniItems', () => {
  let component: ShellLayoutComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShellLayoutComponent],
      providers: [
        {
          provide: AuthenticationService,
          useValue: { isAuthenticated: signal(true), logout: () => {} }
        },
        {
          provide: NavigationService,
          useValue: { menus: signal([]), loadNavigation: () => of([]), clear: () => {} }
        }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(ShellLayoutComponent);
    component = fixture.componentInstance;
  });

  it('1-3. POLIZA_ELECTRONICA menus (root, dashboard, centros-costo) stay internal with routerLink', () => {
    const menus: ExtendedMenu[] = [
      {
        id: 28,
        code: 'POLIZA_ROOT',
        label: 'Póliza Electrónica',
        icon: 'pi pi-file',
        route: null as unknown as string,
        targetType: 'INTERNO',
        applicationCode: 'POLIZA_ELECTRONICA',
        openInNewTab: false,
        children: [
          {
            id: 29,
            code: 'POLIZA_DASHBOARD',
            label: 'Tablero',
            icon: 'pi pi-home',
            route: '/dashboard',
            targetType: 'INTERNO',
            applicationCode: 'POLIZA_ELECTRONICA',
            openInNewTab: false
          },
          {
            id: 36,
            code: 'POLIZA_CAT_CENTROS_COSTO',
            label: 'Centros de costos',
            icon: 'pi pi-building',
            route: '/catalogos/centros-costo',
            targetType: 'INTERNO',
            applicationCode: 'POLIZA_ELECTRONICA',
            openInNewTab: false
          }
        ]
      }
    ];

    const result = component.mapCorporateMenusToRassiniItems(menus as CorporateNavigationMenu[]);
    expect(result.length).toBe(1);
    expect(result[0].routerLink).toBeUndefined();
    expect(result[0].items?.length).toBe(2);
    expect(result[0].items?.[0].routerLink).toBe('/dashboard');
    expect(result[0].items?.[0].targetType).toBe('INTERNO');
    expect(result[0].items?.[1].routerLink).toBe('/catalogos/centros-costo');
    expect(result[0].items?.[1].targetType).toBe('INTERNO');
  });

  it('4-6. COMUNICACION & EMPLOYEE_PORTAL menus with resolvedUrl navigate cross-app and preserve parent hierarchy & openInNewTab', () => {
    const menus: ExtendedMenu[] = [
      {
        id: 38,
        code: 'COMUNICACION',
        label: 'Comunicación',
        icon: 'pi pi-megaphone',
        route: null as unknown as string,
        targetType: 'INTERNO',
        applicationCode: 'COMUNICACION',
        openInNewTab: false,
        children: [
          {
            id: 39,
            code: 'PORTAL_CONTENT',
            label: 'Contenido del Portal',
            icon: 'pi pi-file-edit',
            route: '/contenido-portal',
            resolvedUrl: 'http://localhost:4200/employee-portal/contenido-portal',
            targetType: 'INTERNO',
            applicationCode: 'COMUNICACION',
            openInNewTab: false
          }
        ]
      },
      {
        id: 37,
        code: 'IAM_OAUTH2_CLIENTS',
        label: 'Clientes OAuth2',
        icon: 'pi pi-key',
        route: '/oauth-clients',
        resolvedUrl: 'http://localhost:4200/employee-portal/oauth-clients',
        targetType: 'INTERNO',
        applicationCode: 'EMPLOYEE_PORTAL',
        openInNewTab: true
      }
    ];

    const result = component.mapCorporateMenusToRassiniItems(menus as CorporateNavigationMenu[]);
    expect(result[0].routerLink).toBeUndefined();
    expect(result[0].externalUrl).toBeUndefined();
    expect(result[0].items?.length).toBe(1);

    const portalContent = result[0].items![0];
    expect(portalContent.routerLink).toBeUndefined();
    expect(portalContent.targetType).toBe('EXTERNO');
    expect(portalContent.externalUrl).toBe('http://localhost:4200/employee-portal/contenido-portal');
    expect(portalContent.openInNewTab).toBe(false);

    const oauthClients = result[1];
    expect(oauthClients.routerLink).toBeUndefined();
    expect(oauthClients.targetType).toBe('EXTERNO');
    expect(oauthClients.externalUrl).toBe('http://localhost:4200/employee-portal/oauth-clients');
    expect(oauthClients.openInNewTab).toBe(true);
  });

  it('7. Foreign app menu without resolvedUrl/externalUrl stays non-navigable and never falls back to local routerLink', () => {
    const menus: ExtendedMenu[] = [
      {
        id: 99,
        code: 'FOREIGN_NO_URL',
        label: 'Módulo Externo',
        icon: 'pi pi-box',
        route: '/contenido-portal',
        resolvedUrl: undefined,
        externalUrl: undefined,
        targetType: 'INTERNO',
        applicationCode: 'COMUNICACION',
        openInNewTab: false
      }
    ];

    const result = component.mapCorporateMenusToRassiniItems(menus as CorporateNavigationMenu[]);
    expect(result[0].routerLink).toBeUndefined();
    expect(result[0].externalUrl).toBeUndefined();
    expect(result[0].resolvedUrl).toBeUndefined();
  });
});
