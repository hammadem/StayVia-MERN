import { useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../utils/api.js';
import ErrorPage from './ErrorPage.jsx';
import ListingFields from '../components/ListingFields.jsx';

export default function EditListingPage({ user, notify, onSessionExpired }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const [listing, setListing] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        setListing(null);
        setError('');
        api.get('/listings/' + encodeURIComponent(id))
            .then(({ data }) => { if (active) setListing(data.listing); })
            .catch(error => {
                if (active) setError(error.response?.data?.message || 'Unable to load listing');
            });
        return () => { active = false; };
    }, [id]);

    async function handleSubmit(event) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        setError('');
        try {
            const { data } = await api.put('/listings/' + listing._id, formData);
            notify(data.message);
            navigate('/listings/' + listing._id);
        } catch (error) {
            if (error.response?.status === 401) onSessionExpired();
            else setError(error.response?.data?.message || 'Unable to update listing');
        }
    }

    if (!listing && error) return <ErrorPage message={error} />;
    if (!listing) return <p role="status" className="text-center mt-4">Loading...</p>;
    if (listing.owner?._id !== user._id) return <ErrorPage message="You're not the owner of this listing" />;
    return <>
        <br />
        <h3 className="mb-3 offset-2">Edit your Listing</h3>
        <form encType="multipart/form-data" onSubmit={handleSubmit}>
            <div className="row">
                <div className="col-8 offset-2">
                    {error && <p className="alert alert-danger" role="alert">{error}</p>}
                    <ListingFields key={listing._id} listing={listing} />
                    <input type="submit" className="btn btn-dark" value="save changes" /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
