import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CentroCostoModel,
  PartidaPresupuestalModel,
  ProveedorPotencialModel,
  RequisicionDetalleModel,
  RequisicionEvaluacionModel
} from '../models/evaluacion.models';

@Injectable({ providedIn: 'root' })
export class EvaluacionApiService {
  private readonly baseUrl = `${environment.polizaApiBaseUrl}/evaluacion-proveedores`;
  private readonly wfBaseUrl = environment.workflowApiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  getCentrosCosto(): Observable<CentroCostoModel[]> {
    return this.http.get<CentroCostoModel[]>(`${this.baseUrl}/catalogos/centros-costo`);
  }

  getPartidasPresupuestales(centroCostoClave?: string): Observable<PartidaPresupuestalModel[]> {
    let params = new HttpParams();
    if (centroCostoClave) {
      params = params.set('centroCostoClave', centroCostoClave);
    }
    return this.http.get<PartidaPresupuestalModel[]>(`${this.baseUrl}/catalogos/partidas-presupuestales`, { params });
  }

  getProveedoresPotenciales(): Observable<ProveedorPotencialModel[]> {
    return this.http.get<ProveedorPotencialModel[]>(`${this.baseUrl}/catalogos/proveedores-potenciales`);
  }

  getEjemplosPdf(): Observable<string[]> {
    return this.http.get<string[]>(`${this.baseUrl}/catalogos/ejemplos-pdf`);
  }

  listarRequisiciones(): Observable<RequisicionEvaluacionModel[]> {
    return this.http.get<RequisicionEvaluacionModel[]>(`${this.baseUrl}/requisiciones`);
  }

  obtenerDetalleRequisicion(id: number): Observable<RequisicionDetalleModel> {
    return this.http.get<RequisicionDetalleModel>(`${this.baseUrl}/requisiciones/${id}`);
  }

  crearRequisicion(payload: any): Observable<RequisicionDetalleModel> {
    return this.http.post<RequisicionDetalleModel>(`${this.baseUrl}/requisiciones`, payload);
  }

  extraerDesdeArchivoPdf(file: File, tipoDocumento = 'COTIZACION'): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('tipoDocumento', tipoDocumento);
    return this.http.post<any>(`${this.baseUrl}/extraccion-ia/pdf`, formData);
  }

  extraerDesdeEjemploReal(fileName: string, tipoDocumento = 'COTIZACION'): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/extraccion-ia/ejemplo`, { fileName, tipoDocumento });
  }

  agregarCotizacion(requisicionId: number, payload: any): Observable<RequisicionDetalleModel> {
    return this.http.post<RequisicionDetalleModel>(`${this.baseUrl}/requisiciones/${requisicionId}/cotizaciones`, payload);
  }

  registrarJustificacionExcepcion(requisicionId: number, justificacionExcepcion: string): Observable<RequisicionDetalleModel> {
    return this.http.post<RequisicionDetalleModel>(`${this.baseUrl}/requisiciones/${requisicionId}/justificacion-excepcion`, {
      justificacionExcepcion
    });
  }

  completarDatosYGenerarMatriz(requisicionId: number, evaluaciones: any[]): Observable<RequisicionDetalleModel> {
    return this.http.post<RequisicionDetalleModel>(`${this.baseUrl}/requisiciones/${requisicionId}/matriz-comparativa`, evaluaciones);
  }

  seleccionarPartidaPresupuestal(requisicionId: number, payload: any): Observable<RequisicionDetalleModel> {
    return this.http.post<RequisicionDetalleModel>(`${this.baseUrl}/requisiciones/${requisicionId}/presupuesto`, payload);
  }

  ejecutarAutorizacion(requisicionId: number, action: string, comment: string): Observable<RequisicionDetalleModel> {
    return this.http.post<RequisicionDetalleModel>(`${this.baseUrl}/requisiciones/${requisicionId}/autorizaciones`, {
      action,
      comment
    });
  }

  descargarJustificacionPdf(requisicionId: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/requisiciones/${requisicionId}/justificacion-pdf`, {
      responseType: 'blob'
    });
  }

  getBandejaTareas(costCenterCode?: string): Observable<any[]> {
    let params = new HttpParams();
    if (costCenterCode) {
      params = params.set('costCenterCode', costCenterCode);
    }
    return this.http.get<any[]>(`${this.baseUrl}/bandeja-tareas`, { params });
  }

  sincronizarOutbox(): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/outbox/sincronizar`, {});
  }

  getWorkflowHistory(processInstanceId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.wfBaseUrl}/instances/${processInstanceId}/history`);
  }
}
