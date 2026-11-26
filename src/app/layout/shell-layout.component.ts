import { Component, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import {
  AuthenticationService,
  NavigationService,
  RassiniShell,
  RassiniMenuItem,
  CorporateNavigationMenu
} from '@rassini/rassini-ui';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-shell-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RassiniShell],
  template: `
    @if (authService.isAuthenticated()) {
      <rui-shell
        [menu]="menuTree()"
        (logout)="onLogout()">
        <router-outlet></router-outlet>
      </rui-shell>
    }
  `,
  host: {
    '(click)': 'onHostClick($event)'
  }
})
export class ShellLayoutComponent implements OnInit {
  readonly authService = inject(AuthenticationService);
  readonly navService = inject(NavigationService);

  onHostClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && (target.classList?.contains('rui-logo') || target.closest('.rui-logo') || target.closest('.rui-topbar-left img'))) {
      event.preventDefault();
      event.stopPropagation();
      window.location.href = environment.employeePortalUrl || '/employee-portal';
    }
  }

  readonly menuTree = computed<RassiniMenuItem[]>(() => {
    if (!this.authService.isAuthenticated()) {
      return [];
    }
    const rawMenus = this.navService.menus();
    if (!rawMenus || rawMenus.length === 0) {
      return [
        {
          code: 'POLIZA_ROOT',
          label: 'Póliza Electrónica',
          items: [
            { code: 'POLIZA_DASHBOARD', label: 'Tablero', icon: 'pi pi-home', routerLink: '/dashboard' },
            { code: 'POLIZA_EVALUACION', label: 'Evaluación de Proveedores', icon: 'pi pi-users', routerLink: '/evaluacion' },
            { code: 'POLIZA_BANDEJA', label: 'Bandeja de Tareas', icon: 'pi pi-inbox', routerLink: '/bandeja' },
            { code: 'POLIZA_PRESUPUESTO', label: 'Presupuesto y Catálogos', icon: 'pi pi-wallet', routerLink: '/presupuesto' }
          ]
        }
      ];
    }
    return this.mapCorporateMenusToRassiniItems(rawMenus);
  });

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.navService.loadNavigation('POLIZA_ELECTRONICA').subscribe({
        error: (err) => console.warn('[SHELL LAYOUT] Error al cargar menús remotos, usando fallback local:', err)
      });
    }
  }

  onLogout(): void {
    this.navService.clear();
    this.authService.logout(true);
  }

  mapCorporateMenusToRassiniItems(menus: CorporateNavigationMenu[]): RassiniMenuItem[] {
    const currentApp = environment.applicationCode || 'POLIZA_ELECTRONICA';
    return menus.map(m => {
      const appCode = (m as CorporateNavigationMenu & { applicationCode?: string | null }).applicationCode;
      const isForeignApp = !!(appCode && appCode !== currentApp);
      const foreignTargetUrl = m.resolvedUrl || m.externalUrl || undefined;
      const isCrossAppNavigable = isForeignApp && !!foreignTargetUrl;
      return {
        code: m.code,
        label: m.label,
        icon: m.icon || 'pi pi-circle',
        routerLink: isForeignApp ? undefined : (m.route || undefined),
        targetType: isCrossAppNavigable ? 'EXTERNO' : m.targetType,
        externalUrl: isCrossAppNavigable ? foreignTargetUrl : (isForeignApp ? undefined : (m.externalUrl || undefined)),
        resolvedUrl: m.resolvedUrl || undefined,
        openInNewTab: m.openInNewTab,
        items: m.children && m.children.length > 0 ? this.mapCorporateMenusToRassiniItems(m.children) : undefined
      };
    });
  }
}
