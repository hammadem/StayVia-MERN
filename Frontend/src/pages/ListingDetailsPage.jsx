import { Fragment, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../utils/api.js';
import ErrorPage from './ErrorPage.jsx';
import Map from '../components/Map.jsx';

export default function ListingDetailsPage({ user, notify, onSessionExpired }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const listingPath = '/listings/' + encodeURIComponent(id);
    const [data, setData] = useState(null);
    const [loadError, setLoadError] = useState('');
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        setData(null);
        setLoadError('');
        api.get(listingPath, { signal: controller.signal })
            .then(response => { if (!controller.signal.aborted) setData(response.data); })
            .catch(error => {
                if (!controller.signal.aborted) setLoadError(error.response?.data?.message || 'Unable to load listing');
            });
        return () => controller.abort();
    }, [listingPath]);

    async function deleteListing() {
        if (pending) return;
        setPending(true);
        setError('');
        try {
            const { data } = await api.delete(listingPath);
            notify(data.message);
            navigate('/listings');
        } catch (error) {
            if (error.response?.status === 401) onSessionExpired();
            else setError(error.response?.data?.message || 'Unable to delete listing');
        } finally {
            setPending(false);
        }
    }

    async function addReview(event) {
        event.preventDefault();
        if (pending) return;
        const form = event.currentTarget;
        const fields = Object.fromEntries(new FormData(form));
        setPending(true);
        setError('');
        try {
            const { data } = await api.post(listingPath + '/reviews', fields);
            form.reset();
            notify(data.message);
            const response = await api.get(listingPath);
            setData(response.data);
        } catch (error) {
            if (error.response?.status === 401) onSessionExpired();
            else setError(error.response?.data?.message || 'Unable to post or refresh review');
        } finally {
            setPending(false);
        }
    }

    async function deleteReview(reviewId) {
        if (pending) return;
        setPending(true);
        setError('');
        try {
            const { data } = await api.delete(listingPath + '/reviews/' + reviewId);
            notify(data.message);
            const response = await api.get(listingPath);
            setData(response.data);
        } catch (error) {
            if (error.response?.status === 401) onSessionExpired();
            else setError(error.response?.data?.message || 'Unable to remove or refresh review');
        } finally {
            setPending(false);
        }
    }

    if (loadError) return <ErrorPage message={loadError} />;
    if (!data) return <p role="status" className="text-center mt-4">Loading...</p>;
    const { listing, mapToken } = data;
    const ownerName = listing.owner?.username;
    const isOwner = Boolean(user && listing.owner?._id === user._id);
    const reviews = listing.reviews || [];
    return <>
        <div className="row mt-4">
            <div className="col-8 offset-2">
                <h2 className="title-heading">{listing.title}</h2>
                {error && <p className="alert alert-danger" role="alert">{error}</p>}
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
                        <button type="button" className="btn btn-dark del-btn show-btns" onClick={deleteListing} disabled={pending}>DELETE</button>
                    </div>
                </div>}
                <div className="mb-3">
                    <hr />
                    {user && !isOwner && <>
                        <h4 className="mt-4 mb-3">Leave a Review</h4>
                        <form onSubmit={addReview}>
                            <label className="form-label">Rating:</label>
                            <fieldset className="starability-basic">
                                <input type="radio" id="no-rate" className="input-no-rate" name="rating" value="1" defaultChecked aria-label="No rating." />
                                {['Terrible', 'Not good', 'Average', 'Very good', 'Amazing'].map((title, i) => {
                                    const value = i + 1;
                                    return <Fragment key={value}>
                                        <input type="radio" id={'second-rate' + value} name="rating" value={value} />
                                        <label htmlFor={'second-rate' + value} title={title}>{value} {value === 1 ? 'star' : 'stars'}</label>
                                    </Fragment>;
                                })}
                            </fieldset>
                            <div className="mb-3">
                                <label htmlFor="comment" className="form-label">comment:</label>
                                <textarea name="comment" id="comment" cols={30} rows={5} className="form-control" required />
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
                                    <button type="button" className="btn dark-btn" onClick={() => deleteReview(review._id)} disabled={pending}>remove</button>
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
