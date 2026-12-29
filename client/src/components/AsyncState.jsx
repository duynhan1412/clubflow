import { useCallback, useEffect, useRef, useState } from 'react';
import { useApi } from '../auth/AuthContext.jsx';

function statusFor(data, isEmpty) {
  return isEmpty?.(data) ? 'empty' : 'success';
}

/**
 * Loads a JSON resource through the authenticated client.
 * path null keeps the hook idle in the loading state.
 */
export function useApiResource(path, { isEmpty } = {}) {
  const api = useApi();
  const isEmptyRef = useRef(isEmpty);
  isEmptyRef.current = isEmpty;
  const requestRef = useRef(0);
  const [state, setState] = useState({
    status: 'loading',
    data: null,
    error: null,
  });

  const load = useCallback(
    (showLoading) => {
      if (path == null) return undefined;
      const requestId = requestRef.current + 1;
      requestRef.current = requestId;
      if (showLoading)
        setState((current) => ({ ...current, status: 'loading', error: null }));
      return api.get(path).then(
        (data) => {
          if (requestRef.current !== requestId) return;
          setState({
            status: statusFor(data, isEmptyRef.current),
            data,
            error: null,
          });
        },
        (error) => {
          if (requestRef.current !== requestId) return;
          setState((current) => ({
            status: 'error',
            data: current.data,
            error,
          }));
        },
      );
    },
    [api, path],
  );

  useEffect(() => {
    if (path == null) {
      requestRef.current += 1;
      setState({ status: 'loading', data: null, error: null });
      return undefined;
    }
    setState({ status: 'loading', data: null, error: null });
    load(false);
    return () => {
      requestRef.current += 1;
    };
  }, [path, load]);

  const retry = useCallback(() => load(true), [load]);
  const reload = useCallback(() => load(false), [load]);
  const setData = useCallback((updater) => {
    setState((current) => {
      const data =
        typeof updater === 'function' ? updater(current.data) : updater;
      return { status: statusFor(data, isEmptyRef.current), data, error: null };
    });
  }, []);

  return { ...state, retry, reload, setData };
}

export function AsyncState({
  status,
  error,
  onRetry,
  loadingLabel = 'Đang tải dữ liệu…',
  emptyTitle = 'Chưa có dữ liệu',
  emptyMessage,
  emptyAction,
  children,
}) {
  if (status === 'loading') {
    return (
      <div
        className="app-state app-state--loading"
        role="status"
        aria-live="polite"
      >
        <span className="app-state__spinner" aria-hidden="true" />
        <p>{loadingLabel}</p>
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="app-state app-state--error" role="alert">
        <p className="app-state__title">Không tải được dữ liệu</p>
        <p>{error?.message ?? 'Đã xảy ra lỗi. Vui lòng thử lại.'}</p>
        {onRetry ? (
          <button
            type="button"
            className="app-button app-button--secondary"
            onClick={onRetry}
          >
            Thử lại
          </button>
        ) : null}
      </div>
    );
  }
  if (status === 'empty') {
    return (
      <div className="app-state">
        <p className="app-state__title">{emptyTitle}</p>
        {emptyMessage ? <p>{emptyMessage}</p> : null}
        {emptyAction ?? null}
      </div>
    );
  }
  return children ?? null;
}

export function fieldId(name) {
  return `field-${name}`;
}

export function fieldErrorId(name) {
  return `field-${name}-error`;
}

/** Inline message rendered next to a control; pair with aria-describedby={fieldErrorId(name)}. */
export function FieldError({ name, message }) {
  if (!message) return null;
  return (
    <p className="app-field__error" id={fieldErrorId(name)}>
      {message}
    </p>
  );
}

export function ErrorSummary({ error, fieldLabels = {}, title, ref }) {
  if (!error) return null;
  const entries = Object.entries(error.fieldErrors ?? {});

  function focusField(event, name) {
    const target = document.getElementById(fieldId(name));
    if (!target) return;
    event.preventDefault();
    target.focus();
    target.scrollIntoView?.({ block: 'center' });
  }

  return (
    <div className="app-error-summary" role="alert" tabIndex={-1} ref={ref}>
      <p className="app-error-summary__title">
        {title ?? error.message ?? 'Vui lòng kiểm tra lại thông tin.'}
      </p>
      {entries.length ? (
        <ul>
          {entries.map(([name, message]) => (
            <li key={name}>
              <a
                href={`#${fieldId(name)}`}
                onClick={(event) => focusField(event, name)}
              >
                {fieldLabels[name] ? `${fieldLabels[name]}: ` : ''}
                {message}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
