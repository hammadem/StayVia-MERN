// Optional for deployments that need periodic keep-alive requests.
module.exports = function startKeepAlive(url) {
    return setInterval(async () => {
        try {
            const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
            if (!response.ok) console.warn("Keep-alive returned HTTP", response.status);
            await response.body?.cancel();
        } catch (error) {
            console.warn("Keep-alive request failed:", error.message);
        }
    }, 14 * 60 * 1000).unref();
};
