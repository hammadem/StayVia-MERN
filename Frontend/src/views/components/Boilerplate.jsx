import React from 'react';
import Nav from './Nav.jsx';
import Flash from './Flash.jsx';
import Footer from './Footer.jsx';

export default function Boilerplate({ currUser, success, error, reqPath, onSubmit, children }) {
    return <>
        <Nav currUser={currUser} reqPath={reqPath} onSubmit={onSubmit} />
        <Flash success={success} error={error} />
        <div className="container-fluid">{children}</div>
        <Footer />
    </>;
}
