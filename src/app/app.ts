import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppToast, AppConfirmDialog, AppLoader } from '@rassini/rassini-ui';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AppToast, AppConfirmDialog, AppLoader],
  template: `
    <router-outlet></router-outlet>
    <app-app-loader></app-app-loader>
    <app-app-toast></app-app-toast>
    <app-app-confirm-dialog></app-app-confirm-dialog>
  `
})
export class AppComponent {}
