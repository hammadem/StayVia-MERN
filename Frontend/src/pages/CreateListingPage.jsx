import { useState } from 'react';
import api from '../utils/api.js';
import { useNavigate } from 'react-router-dom';
import ListingFields from '../components/ListingFields.jsx';

export default function CreateListingPage({ notify, onSessionExpired }) {
    const navigate = useNavigate();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(event) {
        event.preventDefault();
        if (pending) return;
        const formData = new FormData(event.currentTarget);
        setPending(true);
        setError('');
        try {
            const { data } = await api.post('/listings', formData);
            notify(data.message);
            navigate('/listings');
        } catch (error) {
            if (error.response?.status === 401) onSessionExpired();
            else setError(error.response?.data?.message || 'Unable to create listing');
        } finally {
            setPending(false);
        }
    }
    return <>
        <br />
        <h3 className="mb-3 offset-2">New Listing</h3>
        <form encType="multipart/form-data" onSubmit={handleSubmit}>
            <div className="row">
                <div className="col-8 offset-2">
                    {error && <p className="alert alert-danger" role="alert">{error}</p>}
                    <ListingFields />
                    <input type="submit" className="btn btn-dark" value="Create" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
