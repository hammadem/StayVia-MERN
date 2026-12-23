import { useNavigate, useParams } from 'react-router-dom';
import useApi from '../hooks/useApi.js';
import ErrorPage from './ErrorPage.jsx';
import ListingFields from '../components/ListingFields.jsx';

export default function EditListingPage({ user, submitForm, pending }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data, error, loading } = useApi('/listings/' + encodeURIComponent(id));
    if (loading) return <p role="status" className="text-center mt-4">Loading...</p>;
    if (error) return <ErrorPage message={error.message} />;
    const { listing } = data;
    if (listing.owner?._id !== user._id) return <ErrorPage message="You're not the owner of this listing" />;
    return <>
        <br />
        <h3 className="mb-3 offset-2">Edit your Listing</h3>
        <form className="needs-validation" encType="multipart/form-data" noValidate onSubmit={submitForm('/listings/' + listing._id, 'PUT', () => navigate('/listings/' + listing._id))}>
            <div className="row">
                <div className="col-8 offset-2">
                    <ListingFields listing={listing} />
                    <input type="submit" className="btn btn-dark" value="save changes" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
