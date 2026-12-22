// Base API utility that automatically includes credentials for cookies

let refreshPromise = null;

const refreshAccessToken = async () => {
  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    }).finally(() => {
      refreshPromise = null;
    });
  }
  const res = await refreshPromise;
  return res.ok;
};

export const fetchApi = async (endpoint, options = {}) => {
  const url = `/api${endpoint}`;
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
    // This is critical for sending/receiving cookies (JWT)
    credentials: 'include',
  };

  const { _retry, ...fetchOpts } = options;
  const finalOptions = {
    ...defaultOptions,
    ...fetchOpts,
    headers: {
      ...defaultOptions.headers,
      ...fetchOpts.headers,
    },
  };

  const response = await fetch(url, finalOptions);
  const data = await response.json();

  if (
    response.status === 401 &&
    data.code === 'TOKEN_EXPIRED' &&
    !_retry &&
    endpoint !== '/auth/refresh'
  ) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return fetchApi(endpoint, { ...options, _retry: true });
    }
  }

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
};
