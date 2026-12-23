import React from 'react';

export default function LoginPage({ submitForm, pending, onLogin }) {
    return <>
        <br />
        <h3 className="mb-3 col-6 offset-3">SignIn</h3>
        <form className="needs-validation" noValidate onSubmit={submitForm('/auth/login', 'POST', onLogin)}>
            <div className="row">
                <div className="col-6 offset-3">
                    <div className="mb-3">
                        <label htmlFor="username" className="form-label">username: </label>
                        <input type="text" name="username" className="form-control" id="username" required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="password" className="form-label">password: </label>
                        <input type="password" name="password" className="form-control" id="password" required />
                    </div>
                    <input type="submit" className="btn btn-success" value="SignIn" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
