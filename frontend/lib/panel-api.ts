export async function panelGet<T>(path: string): Promise<T> {
  const response = await fetch(`/api/panel/${path}`);
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.message ?? "Request failed.");
  }
  return (payload.data ?? payload) as T;
}

export async function panelSend(path: string, method: string, body?: unknown): Promise<Response> {
  return fetch(`/api/panel/${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function panelUpload(path: string, body: FormData): Promise<Response> {
  return fetch(`/api/panel/${path}`, {
    method: "POST",
    body,
  });
}

export async function metaGet<T>(path: string): Promise<T> {
  const response = await fetch(`/api/meta/${path}`);
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.message ?? "Request failed.");
  }
  return (Array.isArray(payload.data) ? payload.data : []) as T;
}
