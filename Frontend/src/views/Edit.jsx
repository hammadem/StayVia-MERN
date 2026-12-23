import React from 'react';
import ListingFields from './components/ListingFields.jsx';

export default function Edit({ listing, originalURl, categories, onSubmit, pending }) {
    return <>
        <br />
        <h3 className="mb-3 offset-2">Edit your Listing</h3>
        <form action={'/listings/' + listing._id + '?_method=PUT'} method="post" className="needs-validation" encType="multipart/form-data" noValidate onSubmit={onSubmit}>
            <div className="row">
                <div className="col-8 offset-2">
                    <ListingFields listing={listing} originalURl={originalURl} categories={categories} />
                    <input type="submit" className="btn btn-dark" value="save changes" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
