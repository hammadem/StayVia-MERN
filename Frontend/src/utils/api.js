// Relative requests work with the Vite dev proxy and Express in production.
export async function requestPage(path, options = {}) {
    const res = await fetch('/api' + path, { credentials: 'same-origin', ...options });
    const data = await res.json().catch(() => null);
    if (!data || typeof data !== 'object') throw new Error('something went wrong');
    // API errors and redirectTo are legitimate page responses, not network errors.
    return data;
}

export function formOptions(form) {
    const method = (form.getAttribute('method') || 'GET').toUpperCase();
    const formData = new FormData(form);
    if (method === 'GET') return { method };
    const body = form.enctype === 'multipart/form-data'
        ? formData
        : new URLSearchParams(formData);
    return { method, body };
}
