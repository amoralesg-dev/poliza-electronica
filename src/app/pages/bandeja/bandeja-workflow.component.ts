import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { AuthenticationService, PageHeaderComponent, PageContentComponent, Toast } from '@rassini/rassini-ui';
import { EvaluacionApiService } from '../../core/services/evaluacion-api.service';

@Component({
  selector: 'app-bandeja-workflow',
  standalone: true,
  imports: [CommonModule, ButtonModule, TableModule, PageHeaderComponent, PageContentComponent],
  template: `
    <app-page-header
      title="Bandeja de Tareas y Aprobaciones de Workflow (ms-workflow)"
      subtitle="Tareas humanas asignadas al usuario, rol o centro de costos activo en Flowable BPMN 2.0"
      icon="pi pi-inbox">
      <div headerActions>
        <p-button label="Actualizar Bandeja" icon="pi pi-refresh" (onClick)="cargarTareas()"></p-button>
      </div>
    </app-page-header>

    <app-page-content>
      <div class="pe-card">
        <p style="margin-top:0;">
          Consultando tareas pendientes para: <strong>{{ authService.currentUser()?.username }}</strong>
          | Roles: <code>{{ authService.roles().join(', ') }}</code>
          | Unidad de Negocio: <code>{{ authService.activeBusinessUnit()?.code || 'Todas' }}</code>
        </p>

        <p-table [value]="tareas()" [paginator]="true" [rows]="10" dataKey="taskId">
          <ng-template #header>
            <tr>
              <th>Task ID</th>
              <th>Folio / Business Key</th>
              <th>Actividad BPMN</th>
              <th>Grupos Candidatos</th>
              <th>CC</th>
              <th>Acciones Permitidas</th>
              <th>Fecha Creación</th>
              <th>Operación</th>
            </tr>
          </ng-template>
          <ng-template #body let-t>
            <tr>
              <td><code>{{ t.taskId }}</code></td>
              <td><strong>{{ t.businessKey }}</strong></td>
              <td>{{ t.name }} (<code>{{ t.taskDefinitionKey }}</code>)</td>
              <td>{{ (t.candidateGroups || []).join(', ') }}</td>
              <td><code>{{ t.costCenterCode }}</code></td>
              <td>
                @for (act of (t.allowedActions || []); track act) {
                  <span class="pe-badge badge-info" style="margin-right:0.25rem;">{{ act }}</span>
                }
              </td>
              <td>{{ t.createdAt | date:'yyyy-MM-dd HH:mm' }}</td>
              <td>
                <p-button size="small" icon="pi pi-external-link" label="Atender Evaluación" (onClick)="irRequisicion(t.businessEntityId)"></p-button>
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr>
              <td colspan="8" style="text-align:center; padding:1.5rem;">
                No hay tareas humanas pendientes para los permisos del usuario autenticado en <code>ms-workflow</code>.
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </app-page-content>
  `
})
export class BandejaWorkflowComponent implements OnInit {
  private readonly api = inject(EvaluacionApiService);
  readonly authService = inject(AuthenticationService);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);

  readonly tareas = signal<any[]>([]);

  ngOnInit(): void {
    this.cargarTareas();
  }

  cargarTareas(): void {
    this.api.getBandejaTareas().subscribe({
      next: list => this.tareas.set(list ?? []),
      error: () => this.toast.info('Aviso', 'Inicie ms-workflow en el puerto 8085 para consultar tareas en vivo o utilice el seguimiento en el panel')
    });
  }

  irRequisicion(entityId: string): void {
    this.router.navigate(['/evaluacion', Number(entityId)]);
  }
}
