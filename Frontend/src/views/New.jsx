import React from 'react';
import ListingFields from './components/ListingFields.jsx';

export default function New({ onSubmit, pending }) {
    return <>
        <br />
        <h3 className="mb-3 offset-2">New Listing</h3>
        <form action="/listings" method="post" className="needs-validation" encType="multipart/form-data" noValidate onSubmit={onSubmit}>
            <div className="row">
                <div className="col-8 offset-2">
                    <ListingFields />
                    <input type="submit" className="btn btn-dark" value="Create" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
