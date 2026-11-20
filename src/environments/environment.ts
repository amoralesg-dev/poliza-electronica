export const environment = {
  production: false,
  environmentName: 'local',
  polizaApiBaseUrl: 'http://localhost:8084/api/v1',
  workflowApiBaseUrl: 'http://localhost:8085/api/v1/workflows',
  oidcIssuer: 'http://localhost:8083/employee-portal',
  employeePortalUrl: 'http://localhost:4205/employee-portal',
  portalUrl: 'http://localhost:4205/employee-portal',
  applicationCode: 'POLIZA_ELECTRONICA',
  allowedApiOrigins: [
    'http://localhost:8083',
    'http://localhost:8084',
    'http://localhost:8085'
  ]
};
