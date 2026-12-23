import React from 'react';
import ListingFields from './components/ListingFields.jsx';

export default function CreateListingPage({ submitForm, pending }) {
    return <>
        <br />
        <h3 className="mb-3 offset-2">New Listing</h3>
        <form className="needs-validation" encType="multipart/form-data" noValidate onSubmit={submitForm('/listings')}>
            <div className="row">
                <div className="col-8 offset-2">
                    <ListingFields />
                    <input type="submit" className="btn btn-dark" value="Create" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
