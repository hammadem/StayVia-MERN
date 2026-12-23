import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../utils/api.js';

export default function Nav({ user, onLogout, notify }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [pending, setPending] = useState(false);

    async function logout() {
        setPending(true);
        try {
            const { data } = await api.post('/auth/logout');
            onLogout(data);
        } catch (error) {
            notify(error.response?.data?.message || 'Unable to log out', true);
        } finally {
            setPending(false);
        }
    }

    function searchListings(event) {
        event.preventDefault();
        const destination = new FormData(event.currentTarget).get('destination').trim();
        if (!destination) return;
        const params = new URLSearchParams({ destination });
        const category = new URLSearchParams(location.search).get('category');
        if (location.pathname === '/listings' && category) params.set('category', category);
        navigate('/listings?' + params);
    }

    return (
        <nav className="navbar navbar-expand-md bg-white border-bottom sticky-top">
            <div className="row mt-2 logo-web">
                <div className="col-2">
                    <Link className="icon-logo" to="/listings" style={{ marginRight: "1rem" }}><i className="fa-regular fa-compass">&nbsp;</i></Link>
                </div>
                <div className="col icontxt-web">
                    <Link className="navbar-brand" to="/listings"><span className="icon-text">stayvia</span></Link>
                </div>
            </div>
            <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNavAltMarkup" aria-label="Toggle navigation">
                <span className="navbar-toggler-icon"></span>
            </button>
            <div className="collapse navbar-collapse navelements" id="navbarNavAltMarkup">
                <div className="navbar-nav mt-1">
                    <Link className="nav-link explore-btn" to="/listings">Explore</Link>
                </div>
                <div className="navbar-nav ms-auto">
                    <form className="d-flex" role="search" onSubmit={searchListings}>
                        <input className="form-control me-2 search-bar" type="search" name="destination" required minLength={1} maxLength={200} placeholder="Name or destination" aria-label="Search by accommodation name or destination" />
                        <button className="btn search-btn" type="submit">Search<i className="fa-solid fa-magnifying-glass-location search-icon" style={{ color: '#ffffff' }}></i></button>
                    </form>
                </div>
                <div className="navbar-nav mt-1 ms-auto">
                    <Link className="nav-link" to="/listings/new">List your space</Link>
                    {!user && <>
                        <Link className="nav-link" to="/login"><b>login</b></Link>
                        <Link className="nav-link" to="/signup"><b>sign up</b></Link>
                    </>}
                    {user && <>
                        <Link className="nav-link" to="/dashboard"><b>Dashboard</b></Link>
                        <button className="nav-link btn btn-link" type="button" onClick={logout} disabled={pending}><b>logout</b></button>
                    </>}
                </div>
            </div>
        </nav>
    );
}
