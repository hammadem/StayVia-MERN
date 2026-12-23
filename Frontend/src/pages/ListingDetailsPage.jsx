import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useApi from '../hooks/useApi.js';
import ErrorPage from './ErrorPage.jsx';
import Map from '../components/Map.jsx';

export default function ListingDetailsPage({ user, submitForm, pending }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data, error, loading, reload } = useApi('/listings/' + encodeURIComponent(id));
    if (loading) return <p role="status" className="text-center mt-4">Loading...</p>;
    if (error) return <ErrorPage message={error.message} />;
    const { listing, mapToken } = data;
    const listingPath = '/listings/' + listing._id;
    const ownerName = listing.owner?.username;
    const isOwner = Boolean(user && listing.owner?._id === user._id);
    const reviews = listing.reviews || [];
    return <>
        <div className="row mt-4">
            <div className="col-8 offset-2">
                <h2 className="title-heading">{listing.title}</h2>
            </div>
            <div className="card offset-2 col-lg-7 col-md-8 col-sm-9 col-10 listing-detail-card">
                <img src={listing.image?.url} className="card-img-top show-img" alt={listing.title} />
                <div className="card-body show-card-body">
                    <div className="row">
                        <div className="col-12">
                            <p className="card-text">
                                <b>Owned by {ownerName || 'Unknown'}</b><br />
                                {listing.description}<br />
                                <b><u>Rs. {Number(listing.price).toLocaleString('en-PK')}</u></b> / night <br />
                                {listing.location}<br />
                                {listing.country}
                            </p>
                        </div>
                    </div>
                </div>
                <br />
                {isOwner && <div className="row row-cols-2">
                    <div className="col-3">
                        <Link to={listingPath + '/edit'} className="btn btn-dark show-btns">Edit</Link>
                    </div>
                    <div className="col-2">
                        <form onSubmit={submitForm(listingPath, 'DELETE', () => navigate('/listings'))}>
                            <input type="submit" className="btn btn-dark del-btn show-btns" value="DELETE" disabled={pending} />
                        </form>
                    </div>
                </div>}
                <div className="mb-3">
                    <hr />
                    {user && !isOwner && <>
                        <h4 className="mt-4 mb-3">Leave a Review</h4>
                        <form className="needs-validation" noValidate onSubmit={submitForm(listingPath + '/reviews', 'POST', reload)}>
                            <label className="form-label">Rating:</label>
                            <fieldset className="starability-basic">
                                <input type="radio" id="no-rate" className="input-no-rate" name="rating" value="1" defaultChecked aria-label="No rating." />
                                {['Terrible', 'Not good', 'Average', 'Very good', 'Amazing'].map((title, i) => {
                                    const value = i + 1;
                                    return <React.Fragment key={value}>
                                        <input type="radio" id={'second-rate' + value} name="rating" value={value} />
                                        <label htmlFor={'second-rate' + value} title={title}>{value} {value === 1 ? 'star' : 'stars'}</label>
                                    </React.Fragment>;
                                })}
                            </fieldset>
                            <div className="mb-3">
                                <label htmlFor="comment" className="form-label">comment:</label>
                                <textarea name="comment" id="comment" cols={30} rows={5} className="form-control" required />
                                <div className="invalid-feedback">comment should be entered</div>
                            </div>
                            <input type="submit" value="submit" className="mb-3 btn btn-outline-dark" disabled={pending} />
                        </form>
                        <hr />
                    </>}
                </div>
                {!!reviews.length && <>
                    <h4 className="mb-3">Reviews</h4>
                    <div className="row">
                        {reviews.map(review => <div className="card mb-2 ms-1 col-6" style={{ width: '18rem' }} key={review._id}>
                            <div className="card-body">
                                <h5 className="card-title">{review.author?.username || 'Unknown'}</h5>
                                <p className="card-text">{review.comment}</p>
                                <span>{Array.from({ length: 5 }, (_, i) => i < review.rating ? '★' : '☆').join(' ')}</span>
                                {user && review.author?._id === user._id && <div className="mt-2">
                                    <form onSubmit={submitForm(listingPath + '/reviews/' + review._id, 'DELETE', reload)}>
                                        <input type="submit" value="remove" className="btn dark-btn" disabled={pending} />
                                    </form>
                                </div>}
                            </div>
                        </div>)}
                    </div>
                    <hr />
                </>}
            </div>
        </div>
        <h3 className="col-8 offset-2 mb-4 mt-2">Where you’ll be</h3>
        <div><Map mapToken={mapToken} coordinates={listing.geometry?.coordinates} location={listing.location} /></div>
    </>;
}
