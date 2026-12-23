// Vite proxies /api in development; Express serves it in production.
export async function requestPage(path, options = {}) {
    const response = await fetch('/api' + path, { credentials: 'same-origin', ...options });
    const data = await response.json().catch(() => null);

    // Validation/authorization errors also return a normal page or redirect.
    if (!data?.view && !data?.redirectTo) throw new Error('something went wrong');
    return data;
}

// Let fetch set the correct Content-Type, including the multipart boundary.
export function formBody(form) {
    const fields = new FormData(form);
    return form.enctype === 'multipart/form-data' ? fields : new URLSearchParams(fields);
}
