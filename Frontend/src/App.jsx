import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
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
import api from './utils/api.js';

function RequireAuth({ user, children }) {
    const location = useLocation();
    return user ? children : <Navigate to="/login" state={{ returnTo: location.pathname + location.search }} replace />;
}

// Keep old search and category bookmarks working, without separate listing pages.
function LegacyListingsRedirect() {
    const { categoryName } = useParams();
    const { search } = useLocation();
    const params = new URLSearchParams(search);
    if (categoryName) params.set('category', categoryName);
    return <Navigate to={'/listings' + (params.size ? '?' + params : '')} replace />;
}

export default function App() {
    const navigate = useNavigate();
    const location = useLocation();
    const [user, setUser] = useState(undefined);
    const [sessionError, setSessionError] = useState('');
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        api.get('/auth/session', { signal: controller.signal })
            .then(({ data }) => { if (!controller.signal.aborted) setUser(data.user); })
            .catch(error => {
                if (!controller.signal.aborted) setSessionError(error.response?.data?.message || 'Unable to load your session');
            });
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (!notice) return;
        const timeout = setTimeout(() => setNotice(null), 7000);
        return () => clearTimeout(timeout);
    }, [notice]);

    function notify(message, error = false) {
        setNotice({ message, error });
    }

    function onLogin(data) {
        setUser(data.user);
        notify(data.message);
        const returnTo = location.state?.returnTo;
        const destination = typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')
            ? returnTo : '/listings';
        navigate(destination, { replace: true });
    }

    function onLogout(data) {
        setUser(null);
        notify(data.message);
        navigate('/listings', { replace: true });
    }

    function onSessionExpired() {
        setUser(null);
        notify('Please log in again', true);
        navigate('/login', { state: { returnTo: location.pathname + location.search }, replace: true });
    }

    return <>
        <Nav user={user} onLogout={onLogout} notify={notify} />
        <Notice notice={notice} onDismiss={() => setNotice(null)} />
        <div className="container-fluid">
            {sessionError ? <ErrorPage message={sessionError} />
                : user === undefined ? <p role="status" className="text-center mt-4">Loading...</p>
                : <Routes>
                    <Route path="/" element={<Navigate to="/listings" replace />} />
                    <Route path="/listings" element={<ListingsPage />} />
                    <Route path="/listings/search" element={<LegacyListingsRedirect />} />
                    <Route path="/listings/category/:categoryName" element={<LegacyListingsRedirect />} />
                    <Route path="/listings/:id" element={<ListingDetailsPage user={user} notify={notify} onSessionExpired={onSessionExpired} />} />
                    <Route path="/listings/new" element={<RequireAuth user={user}><CreateListingPage notify={notify} onSessionExpired={onSessionExpired} /></RequireAuth>} />
                    <Route path="/listings/:id/edit" element={<RequireAuth user={user}><EditListingPage user={user} notify={notify} onSessionExpired={onSessionExpired} /></RequireAuth>} />
                    <Route path="/dashboard" element={<RequireAuth user={user}><DashboardPage user={user} /></RequireAuth>} />
                    <Route path="/login" element={<LoginPage onLogin={onLogin} />} />
                    <Route path="/signup" element={<SignupPage onLogin={onLogin} />} />
                    <Route path="*" element={<ErrorPage message="Page not found" />} />
                </Routes>}
        </div>
        <Footer />
    </>;
}
