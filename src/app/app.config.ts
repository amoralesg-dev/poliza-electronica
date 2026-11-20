import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { ConfirmationService, MessageService } from 'primeng/api';
import { provideRassiniCorporate, provideRassiniTheme } from '@rassini/rassini-ui';
import { routes } from './app.routes';
import { POLIZA_OIDC_CONFIG } from './config/oidc.config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(),
    provideTranslateService({
      lang: 'es',
      fallbackLang: 'es'
    }),
    provideTranslateHttpLoader({
      prefix: './assets/i18n/',
      suffix: '.json'
    }),
    provideRassiniTheme(),
    provideRassiniCorporate({
      oidc: POLIZA_OIDC_CONFIG
    }),
    MessageService,
    ConfirmationService
  ]
};
