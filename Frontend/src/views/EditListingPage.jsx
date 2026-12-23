import React from 'react';
import ListingFields from './components/ListingFields.jsx';

export default function EditListingPage({ listing, originalURl: originalImageUrl, categories, submitForm, pending }) {
    return <>
        <br />
        <h3 className="mb-3 offset-2">Edit your Listing</h3>
        <form className="needs-validation" encType="multipart/form-data" noValidate onSubmit={submitForm('/listings/' + listing._id, 'PUT')}>
            <div className="row">
                <div className="col-8 offset-2">
                    <ListingFields listing={listing} originalImageUrl={originalImageUrl} categories={categories} />
                    <input type="submit" className="btn btn-dark" value="save changes" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
