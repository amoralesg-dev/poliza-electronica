import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { environment } from '../../../environments/environment';

export interface CentroCostoItem {
  id: number;
  ejercicioFiscal: number;
  clave: string;
  nombre: string;
  responsableOriginal: string | null;
  responsablePe2026Id: number | null;
  activo: boolean;
  asignadoPor?: string | null;
  fechaAsignacion?: string | null;
}

export interface UsuarioActivoIam {
  id: number;
  username: string;
  nombre: string;
  email: string;
}

export interface HistorialCentroCosto {
  id: number;
  clave_cc: string;
  responsable_anterior_id: number | null;
  responsable_nuevo_id: number | null;
  asignado_por: string;
  fecha_asignacion: string;
}

@Component({
  selector: 'app-centros-costo',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, DialogModule, ButtonModule, SelectModule, InputTextModule, TagModule],
  template: `
    <div class="p-4">
      <div class="flex flex-wrap justify-between items-center gap-3 mb-4">
        <h2 class="text-xl font-semibold m-0">Catálogos &gt; Centros de costos</h2>
        <p-button label="Nuevo centro de costos" icon="pi pi-plus" (onClick)="abrirCrear()" />
      </div>

      <div *ngIf="errorMsg()" class="p-3 mb-3 rounded bg-red-100 text-red-800 border border-red-300">{{ errorMsg() }}</div>
      <div *ngIf="successMsg()" class="p-3 mb-3 rounded bg-green-100 text-green-800 border border-green-300">{{ successMsg() }}</div>

      <div class="flex flex-wrap gap-3 mb-4 items-end">
        <div>
          <label class="block text-sm font-medium mb-1">Buscar</label>
          <input pInputText type="text" [(ngModel)]="filtroSearch" (ngModelChange)="cargarCentros()" placeholder="Clave o descripción..." />
        </div>
        <div>
          <label class="block text-sm font-medium mb-1">Ejercicio fiscal</label>
          <p-select [options]="ejercicioOptions" [(ngModel)]="filtroEjercicio" optionLabel="label" optionValue="value" (onChange)="cargarCentros()" />
        </div>
        <div>
          <label class="block text-sm font-medium mb-1">Estado</label>
          <p-select [options]="estadoOptions" [(ngModel)]="filtroEstado" optionLabel="label" optionValue="value" (onChange)="cargarCentros()" />
        </div>
      </div>

      <p-table [value]="centros()" [loading]="loading()" [paginator]="true" [rows]="10" styleClass="p-datatable-sm p-datatable-striped">
        <ng-template #header>
          <tr>
            <th>Ejercicio</th>
            <th>Clave</th>
            <th>Descripción</th>
            <th>Responsable original</th>
            <th>Responsable PE2026</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </ng-template>
        <ng-template #body let-cc>
          <tr>
            <td>{{ cc.ejercicioFiscal || 2026 }}</td>
            <td class="font-semibold">{{ cc.clave }}</td>
            <td>{{ cc.nombre }}</td>
            <td>{{ cc.responsableOriginal || '-' }}</td>
            <td>
              <p-tag *ngIf="!cc.responsablePe2026Id" severity="warn" value="Sin asignar"></p-tag>
              <span *ngIf="cc.responsablePe2026Id">{{ resolveNombreUsuario(cc.responsablePe2026Id) }}</span>
            </td>
            <td>
              <p-tag [severity]="cc.activo ? 'success' : 'danger'" [value]="cc.activo ? 'Activo' : 'Inactivo'"></p-tag>
            </td>
            <td class="flex flex-wrap gap-1">
              <p-button icon="pi pi-pencil" size="small" severity="secondary" title="Editar" (onClick)="abrirEditar(cc)" />
              <p-button icon="pi pi-user-edit" size="small" title="Asignar / Cambiar responsable" (onClick)="abrirResponsable(cc)" />
              <p-button [icon]="cc.activo ? 'pi pi-ban' : 'pi pi-check-circle'" size="small" [severity]="cc.activo ? 'warn' : 'success'" [title]="cc.activo ? 'Desactivar' : 'Activar'" (onClick)="toggleEstado(cc)" />
              <p-button icon="pi pi-history" size="small" severity="info" title="Historial" (onClick)="abrirHistorial(cc)" />
            </td>
          </tr>
        </ng-template>
      </p-table>

      <p-dialog [(visible)]="formDialogVisible" [modal]="true" [header]="editingId ? 'Editar centro de costos' : 'Nuevo centro de costos'" [style]="{ width: '32rem' }">
        <div class="flex flex-col gap-3">
          <div>
            <label class="block text-sm font-medium mb-1">Ejercicio fiscal</label>
            <input pInputText type="number" [(ngModel)]="formEjercicio" [disabled]="!!editingId" class="w-full" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Clave *</label>
            <input pInputText type="text" [(ngModel)]="formClave" [disabled]="!!editingId" class="w-full" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Descripción *</label>
            <input pInputText type="text" [(ngModel)]="formNombre" class="w-full" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Responsable original</label>
            <input pInputText type="text" [(ngModel)]="formRespOriginal" class="w-full" />
          </div>
        </div>
        <ng-template #footer>
          <p-button label="Cancelar" severity="secondary" (onClick)="formDialogVisible = false" />
          <p-button label="Guardar" icon="pi pi-check" [disabled]="!formClave.trim() || !formNombre.trim()" (onClick)="guardarCentro()" />
        </ng-template>
      </p-dialog>

      <p-dialog [(visible)]="respDialogVisible" [modal]="true" header="Responsable PE2026" [style]="{ width: '32rem' }">
        <div class="flex flex-col gap-3" *ngIf="selectedCc">
          <div><strong>Centro de costos:</strong> {{ selectedCc.clave }} - {{ selectedCc.nombre }}</div>
          <div>
            <label class="block text-sm font-medium mb-1">Buscar usuario activo en IAM</label>
            <input pInputText type="text" [(ngModel)]="searchTerm" (ngModelChange)="buscarUsuarios()" placeholder="Username o correo..." class="w-full mb-2" />
            <p-select [options]="usuariosActivos()" [(ngModel)]="selectedUserId" optionLabel="username" optionValue="id" placeholder="Seleccione un usuario activo" [filter]="true" filterBy="username,email" class="w-full" />
          </div>
        </div>
        <ng-template #footer>
          <p-button label="Retirar responsable" severity="danger" *ngIf="selectedCc?.responsablePe2026Id" (onClick)="guardarResponsable(null)" />
          <p-button label="Cancelar" severity="secondary" (onClick)="respDialogVisible = false" />
          <p-button label="Guardar" icon="pi pi-check" [disabled]="!selectedUserId" (onClick)="guardarResponsable(selectedUserId)" />
        </ng-template>
      </p-dialog>

      <p-dialog [(visible)]="histDialogVisible" [modal]="true" header="Historial de modificaciones" [style]="{ width: '42rem' }">
        <div *ngIf="historial().length === 0" class="p-3 text-center text-gray-600">
          No existen modificaciones registradas.
        </div>
        <p-table *ngIf="historial().length > 0" [value]="historial()" styleClass="p-datatable-sm">
          <ng-template #header>
            <tr>
              <th>Fecha</th>
              <th>Usuario</th>
              <th>Resp. anterior</th>
              <th>Resp. nuevo</th>
            </tr>
          </ng-template>
          <ng-template #body let-h>
            <tr>
              <td>{{ h.fecha_asignacion }}</td>
              <td>{{ h.asignado_por }}</td>
              <td>{{ h.responsable_anterior_id ?? 'Sin asignar' }}</td>
              <td>{{ h.responsable_nuevo_id ?? 'Sin asignar' }}</td>
            </tr>
          </ng-template>
        </p-table>
      </p-dialog>
    </div>
  `
})
export class CentrosCostoComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.polizaApiBaseUrl}/catalogos/centros-costo`;

  centros = signal<CentroCostoItem[]>([]);
  usuariosActivos = signal<UsuarioActivoIam[]>([]);
  historial = signal<HistorialCentroCosto[]>([]);
  loading = signal(false);
  errorMsg = signal<string | null>(null);
  successMsg = signal<string | null>(null);

  filtroSearch = '';
  filtroEjercicio: number | null = 2026;
  filtroEstado: boolean | null = true;
  ejercicioOptions = [{ label: '2026', value: 2026 }, { label: 'Todos', value: null }];
  estadoOptions = [{ label: 'Activos', value: true }, { label: 'Inactivos', value: false }, { label: 'Todos', value: null }];

  formDialogVisible = false;
  editingId: number | null = null;
  formEjercicio = 2026;
  formClave = '';
  formNombre = '';
  formRespOriginal = '';

  respDialogVisible = false;
  selectedCc: CentroCostoItem | null = null;
  selectedUserId: number | null = null;
  searchTerm = '';

  histDialogVisible = false;

  ngOnInit(): void {
    this.cargarCentros();
    this.buscarUsuarios();
  }

  cargarCentros(): void {
    this.loading.set(true);
    this.errorMsg.set(null);
    let params = new HttpParams();
    if (this.filtroEjercicio !== null) params = params.set('ejercicioFiscal', this.filtroEjercicio);
    if (this.filtroEstado !== null) params = params.set('activo', this.filtroEstado);
    if (this.filtroSearch.trim()) params = params.set('search', this.filtroSearch.trim());

    this.http.get<CentroCostoItem[]>(this.baseUrl, { params }).subscribe({
      next: (data) => {
        this.centros.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(`Error al consultar centros de costos (HTTP ${err?.status || 'desconocido'}).`);
        this.loading.set(false);
      }
    });
  }

  buscarUsuarios(): void {
    const q = this.searchTerm.trim();
    const url = q ? `${this.baseUrl}/usuarios-activos?search=${encodeURIComponent(q)}` : `${this.baseUrl}/usuarios-activos`;
    this.http.get<UsuarioActivoIam[]>(url).subscribe({
      next: (data) => this.usuariosActivos.set(data),
      error: () => this.usuariosActivos.set([])
    });
  }

  resolveNombreUsuario(id: number): string {
    const found = this.usuariosActivos().find(u => u.id === id);
    return found ? `${found.username} (${found.email})` : `Usuario #${id}`;
  }

  abrirCrear(): void {
    this.editingId = null;
    this.formEjercicio = 2026;
    this.formClave = '';
    this.formNombre = '';
    this.formRespOriginal = '';
    this.formDialogVisible = true;
  }

  abrirEditar(cc: CentroCostoItem): void {
    this.editingId = cc.id;
    this.formEjercicio = cc.ejercicioFiscal || 2026;
    this.formClave = cc.clave;
    this.formNombre = cc.nombre;
    this.formRespOriginal = cc.responsableOriginal || '';
    this.formDialogVisible = true;
  }

  guardarCentro(): void {
    this.errorMsg.set(null);
    this.successMsg.set(null);
    const payload = {
      ejercicioFiscal: this.formEjercicio,
      clave: this.formClave,
      nombre: this.formNombre,
      responsableOriginal: this.formRespOriginal || null
    };
    const req$ = this.editingId
      ? this.http.put<CentroCostoItem>(`${this.baseUrl}/${this.editingId}`, payload)
      : this.http.post<CentroCostoItem>(this.baseUrl, payload);

    req$.subscribe({
      next: () => {
        this.formDialogVisible = false;
        this.successMsg.set(this.editingId ? 'Centro de costos actualizado.' : 'Centro de costos creado.');
        this.cargarCentros();
      },
      error: (err) => this.errorMsg.set(err?.error?.message || `Error al guardar (HTTP ${err?.status || 'desconocido'}).`)
    });
  }

  toggleEstado(cc: CentroCostoItem): void {
    this.http.patch<CentroCostoItem>(`${this.baseUrl}/${cc.id}/estado`, { activo: !cc.activo }).subscribe({
      next: () => {
        this.successMsg.set(`Centro de costos ${!cc.activo ? 'activado' : 'desactivado'}.`);
        this.cargarCentros();
      },
      error: (err) => this.errorMsg.set(err?.error?.message || 'Error al cambiar estado.')
    });
  }

  abrirResponsable(cc: CentroCostoItem): void {
    this.selectedCc = cc;
    this.selectedUserId = cc.responsablePe2026Id;
    this.respDialogVisible = true;
  }

  guardarResponsable(userId: number | null): void {
    if (!this.selectedCc) return;
    this.http.put<CentroCostoItem>(`${this.baseUrl}/${this.selectedCc.id}/responsable`, {
      responsablePe2026Id: userId
    }).subscribe({
      next: () => {
        this.respDialogVisible = false;
        this.successMsg.set(userId ? 'Responsable PE2026 asignado.' : 'Responsable PE2026 retirado.');
        this.cargarCentros();
      },
      error: (err) => this.errorMsg.set(err?.error?.message || 'Error al actualizar responsable.')
    });
  }

  abrirHistorial(cc: CentroCostoItem): void {
    this.http.get<HistorialCentroCosto[]>(`${this.baseUrl}/${cc.id}/historial`).subscribe({
      next: (data) => {
        this.historial.set(data);
        this.histDialogVisible = true;
      },
      error: () => this.errorMsg.set('Error al consultar historial.')
    });
  }
}
