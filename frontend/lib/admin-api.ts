export async function adminGet<T>(path: string): Promise<T> {
  const response = await fetch(`/api/admin/${path}`);
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.message ?? "Request failed.");
  }
  return payload.data as T;
}

export async function adminSend(path: string, method: string, body?: unknown): Promise<Response> {
  return fetch(`/api/admin/${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
