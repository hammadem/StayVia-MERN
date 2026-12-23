import { useNavigate } from 'react-router-dom';
import ListingFields from '../components/ListingFields.jsx';

export default function CreateListingPage({ submitForm, pending }) {
    const navigate = useNavigate();
    return <>
        <br />
        <h3 className="mb-3 offset-2">New Listing</h3>
        <form className="needs-validation" encType="multipart/form-data" noValidate onSubmit={submitForm('/listings', 'POST', () => navigate('/listings'))}>
            <div className="row">
                <div className="col-8 offset-2">
                    <ListingFields />
                    <input type="submit" className="btn btn-dark" value="Create" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
