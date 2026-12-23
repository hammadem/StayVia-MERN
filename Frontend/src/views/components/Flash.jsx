import React from 'react';

export default function Flash({ success, error }) {
    return <>
        {!!success?.length && <>
            <br />
            <div className="row">
                <div className=" col-6 offset-3 alert alert-success" role="alert">{success.join(',')}</div>
            </div>
        </>}
        {!!error?.length && <>
            <br />
            <div className="row">
                <div className=" col-6 offset-3 alert alert-danger" role="alert">{error.join(',')}</div>
            </div>
        </>}
    </>;
}
