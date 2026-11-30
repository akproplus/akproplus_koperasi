import { ErpDatabaseState, ModuleId } from '../types/erp';

/**
 * Konfigurasi koneksi backend database (REST API / PostgreSQL / MySQL).
 * Saat mode 'local', state disinkronkan dengan localStorage sebagai simulasi database.
 * Saat mode 'rest', seluruh operasi CRUD memanggil endpoint REST /api/v1/<module>.
 */
export interface BackendAdapterConfig {
  mode: 'local' | 'rest';
  baseUrl: string;
  tenantHeaderKey: string;
}

export const defaultBackendConfig: BackendAdapterConfig = {
  mode: (import.meta.env.VITE_ERP_BACKEND_MODE as 'local' | 'rest') || 'local',
  baseUrl: (import.meta.env.VITE_API_BASE_URL as string) || '/api/v1',
  tenantHeaderKey: 'X-Tenant-Code',
};

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  status: number;
}

export class ErpApiClient {
  private config: BackendAdapterConfig;
  private tenantCode: string;

  constructor(tenantCode = 'KMS-001', config: BackendAdapterConfig = defaultBackendConfig) {
    this.tenantCode = tenantCode;
    this.config = config;
  }

  public setTenantCode(code: string) {
    this.tenantCode = code;
  }

  public getConfig(): BackendAdapterConfig {
    return this.config;
  }

  public async request<T>(
    module: ModuleId,
    path: string,
    options: RequestInit = {}
  ): Promise<ApiResult<T>> {
    if (this.config.mode === 'local') {
      return { ok: true, status: 200 };
    }

    const url = `${this.config.baseUrl}/${module}${path}`;
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          [this.config.tenantHeaderKey]: this.tenantCode,
          ...(options.headers || {}),
        },
      });
      const json = await response.json().catch(() => undefined);
      if (!response.ok) {
        return {
          ok: false,
          status: response.status,
          error: json?.message || `HTTP ${response.status}`,
        };
      }
      return { ok: true, status: response.status, data: json as T };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        error: err instanceof Error ? err.message : 'Koneksi ke server backend gagal',
      };
    }
  }

  public async syncFullState(state: ErpDatabaseState): Promise<ApiResult<void>> {
    if (this.config.mode === 'local') {
      try {
        localStorage.setItem(`akpro_erp_db_${state.tenant.code}`, JSON.stringify(state));
        return { ok: true, status: 200 };
      } catch {
        return { ok: false, status: 500, error: 'Gagal menyimpan state lokal' };
      }
    }
    return this.request<void>('platform', '/sync', {
      method: 'POST',
      body: JSON.stringify(state),
    });
  }
}

export const erpApiClient = new ErpApiClient();
