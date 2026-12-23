import { useEffect, useState } from 'react';
import { api } from '../utils/api.js';

// Load a resource when its URL changes; reload after a successful mutation.
export default function useApi(path) {
    const [result, setResult] = useState(null);
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        api(path, { signal: controller.signal })
            .then(data => {
                if (!controller.signal.aborted) setResult({ path, revision, data });
            })
            .catch(error => {
                if (!controller.signal.aborted) setResult({ path, revision, error });
            });
        return () => controller.abort();
    }, [path, revision]);

    const loading = result?.path !== path || result?.revision !== revision;
    return {
        data: loading ? null : result.data,
        error: loading ? null : result.error,
        loading,
        reload: () => setRevision(value => value + 1),
    };
}
