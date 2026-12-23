import { useEffect, useState } from 'react';
import api from '../utils/api.js';
import ErrorPage from './ErrorPage.jsx';
import { Link } from 'react-router-dom';

export default function DashboardPage({ user }) {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    useEffect(() => {
        const controller = new AbortController();
        api.get('/dashboard', { signal: controller.signal })
            .then(response => { if (!controller.signal.aborted) setData(response.data); })
            .catch(error => {
                if (!controller.signal.aborted) setError(error.response?.data?.message || 'Unable to load dashboard');
            });
        return () => controller.abort();
    }, []);

    if (error) return <ErrorPage message={error} />;
    if (!data) return <p role="status" className="text-center mt-4">Loading...</p>;
    const { stats, listings: myListings } = data;
    const { listingCount = 0, averageRating = null, ratedListings = 0 } = stats || {};
    return (
        <main className="dashboard-page mx-auto mt-4 mb-5 px-2 px-sm-3">
            <h2 className="mb-1 title-heading">Dashboard</h2>
            <p className="text-muted mb-4">Welcome, {user?.username}!</p>

            <div className="row g-3 mb-4">
                <div className="col-6">
                    <div className="dashboard-stat rounded-3 border p-3 p-sm-4 h-100">
                        <div className="d-flex align-items-center gap-2 mb-2 text-muted">
                            <i className="fa-solid fa-house dashboard-star" aria-hidden="true"></i>
                            <span>Total listings</span>
                        </div>
                        <h3 className="dashboard-value mb-0" data-testid="listing-count">{listingCount}</h3>
                    </div>
                </div>
                <div className="col-6">
                    <div className="dashboard-stat rounded-3 border p-3 p-sm-4 h-100">
                        <div className="d-flex align-items-center gap-2 mb-2 text-muted">
                            <i className="fa-solid fa-star dashboard-star" aria-hidden="true"></i>
                            <span>Average rating</span>
                        </div>
                        <h3 className="dashboard-value mb-1" data-testid="average-rating">
                            {averageRating === null ? '—' : <>{averageRating.toFixed(1)}<span className="dashboard-scale text-muted"> / 5</span></>}
                        </h3>
                        <small className="text-muted">{ratedListings ? `${ratedListings} of ${listingCount} listings rated` : 'No reviews yet'}</small>
                    </div>
                </div>
            </div>

            <nav className="nav nav-tabs dashboard-tabs mb-3" aria-label="Dashboard sections">
                <a href="#my-listings" className="nav-link active" aria-current="page" id="my-listings-tab">My Listings</a>
            </nav>
            <section id="my-listings" aria-labelledby="my-listings-tab">
                <div className="d-flex justify-content-end mb-3">
                    <Link to="/listings/new" className="btn btn-dark">List your space</Link>
                </div>
                {myListings.length === 0 ? (
                    <div className="text-center border rounded-3 px-3 py-5">
                        <i className="fa-solid fa-house dashboard-empty-icon mb-3" aria-hidden="true"></i>
                        <h5>You haven’t created a listing yet</h5>
                        <p className="text-muted mb-0">List your space to see it here.</p>
                    </div>
                ) : (
                    <div className="row row-cols-lg-6 row-cols-1 flex-wrap justify-content-start">
                        {myListings.map(listing => (
                            <article className="card col mt-3 dashboard-listing" key={listing._id}>
                                <Link className="link-card dashboard-card-link" to={'/listings/' + listing._id}>
                                    <img src={listing.image?.url} className="card-img-top main-img" alt={listing.title} />
                                    <div className="card-img-overlay"></div>
                                    <div className="card-body index-card-body">
                                        <p className="card-text mb-1">
                                            <span className="title"><b>{listing.title}</b></span><br />
                                            <span className="price">Rs. {Number(listing.price).toLocaleString('en-PK')} / night</span><br />
                                            <span className="dashboard-listing-location text-muted">{listing.location}, {listing.country}</span><br />
                                            <span className="dashboard-listing-rating">{listing.averageRating == null
                                                ? <span className="text-muted">No reviews yet</span>
                                                : <><i className="fa-solid fa-star dashboard-star" aria-hidden="true"></i> {listing.averageRating.toFixed(1)} <span className="text-muted">({listing.reviewCount} {listing.reviewCount === 1 ? 'review' : 'reviews'})</span></>}</span>
                                        </p>
                                    </div>
                                </Link>
                                <div className="d-flex gap-2 dashboard-card-actions">
                                    <Link className="btn btn-sm btn-outline-dark" to={'/listings/' + listing._id}>View</Link>
                                    <Link className="btn btn-sm btn-dark" to={'/listings/' + listing._id + '/edit'}>Edit</Link>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}
