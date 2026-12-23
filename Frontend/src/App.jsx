import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Nav from './components/Nav.jsx';
import Notice from './components/Notice.jsx';
import Footer from './components/Footer.jsx';
import ListingsPage from './pages/ListingsPage.jsx';
import ListingDetailsPage from './pages/ListingDetailsPage.jsx';
import CreateListingPage from './pages/CreateListingPage.jsx';
import EditListingPage from './pages/EditListingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ErrorPage from './pages/ErrorPage.jsx';
import { api, formBody } from './utils/api.js';

function RequireAuth({ user, children }) {
    const location = useLocation();
    return user ? children : <Navigate to="/login" state={{ returnTo: location.pathname + location.search }} replace />;
}

export default function App() {
    const navigate = useNavigate();
    const location = useLocation();
    const [user, setUser] = useState(undefined);
    const [sessionError, setSessionError] = useState(null);
    const [notice, setNotice] = useState(null);
    const [pending, setPending] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        api('/auth/session', { signal: controller.signal })
            .then(data => {
                if (!controller.signal.aborted) setUser(data.user);
            })
            .catch(error => {
                if (!controller.signal.aborted) setSessionError(error);
            });
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (!notice) return;
        const timeout = setTimeout(() => setNotice(null), 7000);
        return () => clearTimeout(timeout);
    }, [notice]);

    // Shared form validation and request handling; pages decide what happens on success.
    function submitForm(path, method = 'POST', onSuccess) {
        return async event => {
            event.preventDefault();
            if (pending) return;
            const form = event.currentTarget;
            if (form.classList.contains('needs-validation')) form.classList.add('was-validated');
            if (!form.checkValidity()) return;

            setPending(true);
            setNotice(null);
            try {
                const data = await api(path, { method, body: method === 'DELETE' ? undefined : formBody(form) });
                if (data.message) setNotice({ message: data.message });
                onSuccess?.(data);
            } catch (error) {
                setNotice({ message: error.message, error: true });
                if (error.status === 401 && user && path !== '/auth/login') {
                    setUser(null);
                    navigate('/login', { state: { returnTo: location.pathname + location.search }, replace: true });
                }
            } finally {
                setPending(false);
            }
        };
    }

    function onLogin(data) {
        setUser(data.user);
        const returnTo = location.state?.returnTo;
        const destination = typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')
            ? returnTo : '/listings';
        navigate(destination, { replace: true });
    }

    const formProps = { submitForm, pending };

    return <>
        <Nav user={user} pending={pending}
            onLogout={submitForm('/auth/logout', 'POST', () => {
                setUser(null);
                navigate('/listings', { replace: true });
            })} />
        <Notice notice={notice} onDismiss={() => setNotice(null)} />
        <div className="container-fluid">
            {sessionError ? <ErrorPage message={sessionError.message} />
                : user === undefined ? <p role="status" className="text-center mt-4">Loading...</p>
                : <Routes>
                    <Route path="/" element={<Navigate to="/listings" replace />} />
                    <Route path="/listings" element={<ListingsPage />} />
                    <Route path="/listings/search" element={<ListingsPage />} />
                    <Route path="/listings/category/:categoryName" element={<ListingsPage />} />
                    <Route path="/listings/:id" element={<ListingDetailsPage user={user} {...formProps} />} />
                    <Route path="/listings/new" element={<RequireAuth user={user}><CreateListingPage {...formProps} /></RequireAuth>} />
                    <Route path="/listings/:id/edit" element={<RequireAuth user={user}><EditListingPage user={user} {...formProps} /></RequireAuth>} />
                    <Route path="/dashboard" element={<RequireAuth user={user}><DashboardPage user={user} /></RequireAuth>} />
                    <Route path="/login" element={<LoginPage onLogin={onLogin} {...formProps} />} />
                    <Route path="/signup" element={<SignupPage onLogin={onLogin} {...formProps} />} />
                    <Route path="*" element={<ErrorPage message="Page not found" />} />
                </Routes>}
        </div>
        <Footer />
    </>;
}
