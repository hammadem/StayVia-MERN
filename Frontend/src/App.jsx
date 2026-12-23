import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Boilerplate from './views/components/Boilerplate.jsx';
import Index from './views/Index.jsx';
import Show from './views/Show.jsx';
import New from './views/New.jsx';
import Edit from './views/Edit.jsx';
import Signin from './views/Signin.jsx';
import Signup from './views/Signup.jsx';
import ErrorView from './views/Error.jsx';
import Dashboard from './views/Dashboard.jsx';
import { requestPage, formOptions } from './utils/api.js';

const views = {
    index: Index, show: Show, new: New, edit: Edit, signin: Signin,
    signup: Signup, error: ErrorView, dashboard: Dashboard,
};
const errorPage = (err) => ({
    view: 'error', err: { message: err.message || 'something went wrong' }
});

export default function App() {
    const location = useLocation();
    const navigate = useNavigate();
    const [page, setPage] = useState(null);
    const [loading, setLoading] = useState(true);
    const [pending, setPending] = useState(false);
    const submittedSearch = useRef(null);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;
        setLoading(true);
        async function loadPage() {
            try {
                // The original search is POST /listings/search and renders index.
                // Keep its destination in the current history entry for refresh/back.
                let data;
                if (location.pathname === '/listings/search') {
                    const search = location.state?.destination;
                    if (search && submittedSearch.current?.destination === search) {
                        data = submittedSearch.current.page;
                        submittedSearch.current = null;
                    } else if (search) data = await requestPage('/listings/search', {
                        method: 'POST', body: new URLSearchParams({ destination: search }), signal: controller.signal
                    });
                    else {
                        navigate('/listings', { replace: true });
                        return;
                    }
                } else {
                    data = await requestPage(location.pathname + location.search, { signal: controller.signal });
                }
                if (!active) return;
                if (data.redirectTo) {
                    navigate(data.redirectTo, { replace: true });
                    return;
                }
                setPage(data);
                setLoading(false);
            } catch (err) {
                if (err.name === 'AbortError' || !active) return;
                setPage(errorPage(err));
                setLoading(false);
            }
        }
        loadPage();
        return () => { active = false; controller.abort(); };
    }, [location.key, location.pathname, location.search, location.state, navigate]);

    async function handleSubmit(event) {
        event.preventDefault();
        const form = event.currentTarget;
        if (pending) return;
        if (form.classList.contains('needs-validation')) {
            form.classList.add('was-validated');
            if (!form.checkValidity()) {
                event.stopPropagation();
                return;
            }
        }
        const url = new URL(form.action);
        const path = url.pathname + url.search;
        const options = formOptions(form);
        if (options.method === 'GET') {
            navigate(path);
            return;
        }
        const isSearch = url.pathname === '/listings/search';
        const destination = isSearch ? new FormData(form).get('destination') : null;
        setPending(true);
        try {
            const data = await requestPage(path, options);
            if (data.redirectTo) {
                navigate(data.redirectTo);
            } else if (isSearch) {
                submittedSearch.current = { destination, page: data };
                navigate(path, { state: { destination } });
            } else {
                setPage(data);
                setLoading(false);
            }
        } catch (err) {
            setPage(errorPage(err));
            setLoading(false);
        } finally {
            setPending(false);
        }
    }

    const Page = page ? (views[page.view] || ErrorView) : null;
    return (
        <Boilerplate key={location.key} currUser={page?.currUser} success={page?.success} error={page?.error}
            reqPath={page?.reqPath} onSubmit={handleSubmit}>
            {loading ? <div role="status" className="text-center mt-4">Loading...</div>
                : Page && <Page key={location.key + page.view} {...page} onSubmit={handleSubmit} pending={pending} />}
        </Boilerplate>
    );
}
