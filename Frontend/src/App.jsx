import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Nav from './views/components/Nav.jsx';
import Flash from './views/components/Flash.jsx';
import Footer from './views/components/Footer.jsx';
import ListingsPage from './views/ListingsPage.jsx';
import ListingDetailsPage from './views/ListingDetailsPage.jsx';
import CreateListingPage from './views/CreateListingPage.jsx';
import EditListingPage from './views/EditListingPage.jsx';
import LoginPage from './views/LoginPage.jsx';
import SignupPage from './views/SignupPage.jsx';
import DashboardPage from './views/DashboardPage.jsx';
import ErrorPage from './views/ErrorPage.jsx';
import { requestPage, formBody } from './utils/api.js';

const views = {
    index: ListingsPage,
    show: ListingDetailsPage,
    new: CreateListingPage,
    edit: EditListingPage,
    signin: LoginPage,
    signup: SignupPage,
    dashboard: DashboardPage,
    error: ErrorPage,
};

function errorPage(error, currUser) {
    return { view: 'error', err: { message: error.message }, currUser };
}

export default function App() {
    const { pathname, search, key } = useLocation();
    const navigate = useNavigate();
    const [result, setResult] = useState({ key: null, page: null });
    const [pending, setPending] = useState(false);
    const { page } = result;
    const loading = result.key !== key;

    // Every browser URL (including search) maps directly to an API GET.
    useEffect(() => {
        const controller = new AbortController();

        async function loadPage() {
            try {
                const data = await requestPage(pathname + search, { signal: controller.signal });
                if (controller.signal.aborted) return;

                if (data.redirectTo) navigate(data.redirectTo, { replace: true });
                else setResult({ key, page: data });
            } catch (error) {
                if (!controller.signal.aborted) setResult({ key, page: errorPage(error) });
            }
        }

        loadPage();
        return () => controller.abort();
    }, [pathname, search, key, navigate]);

    // Pages declare their endpoint and actual HTTP method on each form.
    function submitForm(path, method = 'POST') {
        return async event => {
            event.preventDefault();
            if (pending) return;

            const form = event.currentTarget;
            if (form.classList.contains('needs-validation')) form.classList.add('was-validated');
            if (!form.checkValidity()) return;

            setPending(true);
            try {
                const data = await requestPage(path, { method, body: formBody(form) });
                if (data.redirectTo) navigate(data.redirectTo);
                else setResult(current => current.key === key ? { key, page: data } : current);
            } catch (error) {
                setResult(current => current.key === key ? { key, page: errorPage(error, page?.currUser) } : current);
            } finally {
                setPending(false);
            }
        };
    }

    const Page = views[page?.view] || ErrorPage;

    return <>
        <Nav key={key} currUser={page?.currUser} />
        {!loading && <Flash success={page?.success} error={page?.error} />}
        <div className="container-fluid">
            {loading
                ? <div role="status" className="text-center mt-4">Loading...</div>
                : <Page key={key + page?.view} {...page} submitForm={submitForm} pending={pending} />}
        </div>
        <Footer />
    </>;
}
