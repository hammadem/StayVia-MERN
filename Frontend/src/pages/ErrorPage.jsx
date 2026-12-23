import React from 'react';

export default function ErrorPage({ message = 'Something went wrong' }) {
    return <div className="row">
        <div className="alert alert-danger column col-6 offset-3 mt-3" role="alert">
            <h6 className="errorMessage">{message}</h6>
        </div>
    </div>;
}
