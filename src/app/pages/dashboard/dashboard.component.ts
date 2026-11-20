import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { PageHeaderComponent, PageContentComponent, Toast } from '@rassini/rassini-ui';
import { EvaluacionApiService } from '../../core/services/evaluacion-api.service';
import { PartidaPresupuestalModel, RequisicionEvaluacionModel } from '../../core/models/evaluacion.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonModule, TableModule, PageHeaderComponent, PageContentComponent],
  template: `
    <app-page-header
      title="Póliza Electrónica — Evaluación de Proveedores"
      subtitle="Seguimiento de requisiciones, evaluación comparativa IA, control presupuestal y workflow BPMN 2.0"
      icon="pi pi-sitemap">
      <div headerActions style="display:flex; gap:0.5rem;">
        <p-button label="Sincronizar Outbox Workflow" icon="pi pi-sync" severity="secondary" (onClick)="sincronizarOutbox()"></p-button>
        <p-button label="Nueva Evaluación de Proveedores" icon="pi pi-plus" (onClick)="irNueva()"></p-button>
      </div>
    </app-page-header>

    <app-page-content>
      <div class="pe-grid-4" style="margin-bottom: 1.5rem;">
        <div class="pe-kpi">
          <div class="kpi-value">{{ requisiciones().length }}</div>
          <div class="kpi-label">Requisiciones Registradas</div>
        </div>
        <div class="pe-kpi">
          <div class="kpi-value">{{ enProcesoCount() }}</div>
          <div class="kpi-label">En Proceso / Autorización</div>
        </div>
        <div class="pe-kpi">
          <div class="kpi-value">{{ aprobadasCount() }}</div>
          <div class="kpi-label">Evaluaciones Aprobadas (PDF)</div>
        </div>
        <div class="pe-kpi">
          <div class="kpi-value">{{ partidas().length }}</div>
          <div class="kpi-label">Partidas Presupuestales Activas</div>
        </div>
      </div>

      <div class="pe-card">
        <h3 style="margin-top:0; color:#0f2c59;"><i class="pi pi-list"></i> Requisiciones y Procesos de Evaluación de Proveedores</h3>
        <p-table [value]="requisiciones()" [paginator]="true" [rows]="10" dataKey="id">
          <ng-template #header>
            <tr>
              <th>Folio</th>
              <th>Título Necesidad</th>
              <th>CC</th>
              <th>Modalidad</th>
              <th>Proveedor Seleccionado</th>
              <th>Monto Evaluado</th>
              <th>Excede PPTO</th>
              <th>Etapa Actual BPMN</th>
              <th>Estatus</th>
              <th>Sync Workflow</th>
              <th>Acciones</th>
            </tr>
          </ng-template>
          <ng-template #body let-r>
            <tr>
              <td><strong>{{ r.folio }}</strong></td>
              <td>{{ r.tituloNecesidad }}</td>
              <td><code>{{ r.centroCostoClave }}</code></td>
              <td>
                <span class="pe-badge" [ngClass]="r.existeContrato ? 'badge-info' : 'badge-warning'">
                  {{ r.existeContrato ? 'CON CONTRATO' : 'COTIZACIONES' }}
                </span>
              </td>
              <td>{{ r.proveedorSeleccionadoNombre || '—' }}</td>
              <td>{{ r.montoEvaluado ? ('$' + (r.montoEvaluado | number:'1.2-2') + ' ' + r.moneda) : '—' }}</td>
              <td>
                <span class="pe-badge" [ngClass]="r.excedeONoExistePpto ? 'badge-danger' : 'badge-success'">
                  {{ r.excedeONoExistePpto ? 'SÍ (Especial)' : 'NO' }}
                </span>
              </td>
              <td><code>{{ r.etapaActual }}</code></td>
              <td>
                <span class="pe-badge" [ngClass]="r.estatusGlobal === 'APROBADA' ? 'badge-success' : 'badge-info'">
                  {{ r.estatusGlobal }}
                </span>
              </td>
              <td>
                <span class="pe-badge" [ngClass]="r.workflowSyncStatus === 'SYNCED' ? 'badge-success' : 'badge-warning'">
                  {{ r.workflowSyncStatus }}
                </span>
              </td>
              <td style="display:flex; gap:0.35rem;">
                <p-button size="small" icon="pi pi-eye" label="Abrir" (onClick)="abrirRequisicion(r.id)"></p-button>
                @if (r.formatoJustificacionGenerado || r.estatusGlobal === 'APROBADA') {
                  <p-button size="small" severity="help" icon="pi pi-file-pdf" label="PDF" (onClick)="descargarPdf(r.id, r.folio)"></p-button>
                }
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr>
              <td colspan="11" style="text-align:center; padding:1.5rem;">
                No hay evaluaciones registradas aún. Haz clic en <strong>"Nueva Evaluación de Proveedores"</strong> para iniciar el proceso.
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </app-page-content>
  `
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(EvaluacionApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);

  readonly requisiciones = signal<RequisicionEvaluacionModel[]>([]);
  readonly partidas = signal<PartidaPresupuestalModel[]>([]);

  readonly enProcesoCount = computed(() => this.requisiciones().filter(r => r.estatusGlobal !== 'APROBADA').length);
  readonly aprobadasCount = computed(() => this.requisiciones().filter(r => r.estatusGlobal === 'APROBADA').length);

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.api.listarRequisiciones().subscribe({
      next: list => this.requisiciones.set(list ?? []),
      error: () => {}
    });
    this.api.getPartidasPresupuestales().subscribe({
      next: list => this.partidas.set(list ?? []),
      error: () => {}
    });
  }

  irNueva(): void {
    this.router.navigateByUrl('/evaluacion/nueva');
  }

  abrirRequisicion(id: number): void {
    this.router.navigate(['/evaluacion', id]);
  }

  sincronizarOutbox(): void {
    this.api.sincronizarOutbox().subscribe({
      next: res => {
        this.toast.success('Outbox Sincronizado', `Eventos procesados: ${res?.procesadosEnEjecucion ?? 0}`);
        this.cargarDatos();
      },
      error: () => this.toast.error('Error', 'No se pudo sincronizar el Outbox')
    });
  }

  descargarPdf(id: number, folio: string): void {
    this.api.descargarJustificacionPdf(id).subscribe({
      next: blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Justificacion_Proveedor_${folio}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => this.toast.error('Error', 'No se pudo descargar el PDF de justificación')
    });
  }
}
