// The dev proxy and production Express server both expose the API under /api.
export async function api(path, { body, ...options } = {}) {
    const headers = new Headers(options.headers);
    if (body !== undefined && !(body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
        body = JSON.stringify(body);
    }

    const response = await fetch('/api' + path, {
        ...options, headers, body, credentials: 'same-origin',
    });
    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
        const error = new Error(data?.message || 'Something went wrong');
        error.status = response.status;
        throw error;
    }
    return data;
}

export function formBody(form) {
    const fields = new FormData(form);
    return form.enctype === 'multipart/form-data' ? fields : Object.fromEntries(fields);
}
