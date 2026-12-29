// Shared API client: relative /api requests, Bearer token, shared error envelope.

/** Fired on window after a successful write, so shared views (campaign steps) can refresh. */
export const API_CHANGED_EVENT = 'clubflow:api-changed';

export class ApiError extends Error {
  constructor({
    status = 0,
    code = 'NETWORK_ERROR',
    message = 'Không thể kết nối máy chủ. Vui lòng thử lại.',
    fieldErrors = {},
    applicationIds = [],
    body = null,
  } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors =
      fieldErrors && typeof fieldErrors === 'object' ? fieldErrors : {};
    this.applicationIds = Array.isArray(applicationIds) ? applicationIds : [];
    this.body = body;
  }
}

const STATUS_MESSAGES = {
  400: 'Yêu cầu không hợp lệ. Vui lòng kiểm tra lại thông tin.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu yêu cầu.',
  409: 'Thao tác không thể thực hiện ở trạng thái hiện tại.',
  500: 'Máy chủ đang gặp sự cố. Vui lòng thử lại.',
};

async function readErrorBody(response) {
  const text = await response.text().catch(() => '');
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isFormData(value) {
  return typeof FormData !== 'undefined' && value instanceof FormData;
}

async function readSuccessBody(response, responseType) {
  if (responseType === 'blob') return response.blob();
  if (responseType === 'text') return response.text();
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError({
      status: response.status,
      code: 'INVALID_RESPONSE',
      message: 'Máy chủ trả về dữ liệu không hợp lệ.',
    });
  }
}

export function createApiClient({ getToken, onUnauthorized } = {}) {
  async function api(
    path,
    { method = 'GET', body, responseType, headers } = {},
  ) {
    const token = getToken?.() ?? null;
    const requestHeaders = new Headers(headers ?? {});
    if (!requestHeaders.has('Accept')) {
      requestHeaders.set(
        'Accept',
        responseType === 'blob' ? '*/*' : 'application/json',
      );
    }
    if (token) requestHeaders.set('Authorization', `Bearer ${token}`);

    let requestBody;
    if (body !== undefined && body !== null) {
      if (
        isFormData(body) ||
        body instanceof Blob ||
        typeof body === 'string'
      ) {
        requestBody = body;
      } else {
        requestHeaders.set('Content-Type', 'application/json');
        requestBody = JSON.stringify(body);
      }
    }

    let response;
    try {
      response = await fetch(path, {
        method,
        headers: requestHeaders,
        body: requestBody,
      });
    } catch (cause) {
      const error = new ApiError({ status: 0, code: 'NETWORK_ERROR' });
      error.cause = cause;
      throw error;
    }

    if (!response.ok) {
      const errorBody = await readErrorBody(response);
      const detail = errorBody?.error ?? {};
      const error = new ApiError({
        status: response.status,
        code:
          typeof detail.code === 'string' && detail.code
            ? detail.code
            : `HTTP_${response.status}`,
        message:
          typeof detail.message === 'string' && detail.message
            ? detail.message
            : (STATUS_MESSAGES[response.status] ??
              `Yêu cầu thất bại (HTTP ${response.status}).`),
        fieldErrors: detail.fieldErrors,
        applicationIds: detail.applicationIds,
        body: errorBody,
      });
      if (response.status === 401 && token) onUnauthorized?.(error);
      throw error;
    }

    const result = await readSuccessBody(response, responseType);
    if (method !== 'GET') window.dispatchEvent(new Event(API_CHANGED_EVENT));
    return result;
  }

  api.request = api;
  api.get = (path, options = {}) => api(path, { ...options, method: 'GET' });
  api.delete = (path, options = {}) =>
    api(path, { ...options, method: 'DELETE' });
  api.post = (path, body, options = {}) =>
    api(path, { ...options, method: 'POST', body });
  api.put = (path, body, options = {}) =>
    api(path, { ...options, method: 'PUT', body });
  api.patch = (path, body, options = {}) =>
    api(path, { ...options, method: 'PATCH', body });
  return api;
}
