import React from 'react';

export default function Signup({ onSubmit, pending }) {
    return <>
        <br />
        <h3 className="mb-3 col-6 offset-3">SignUp</h3>
        <form action="/signup" method="post" className="needs-validation" noValidate onSubmit={onSubmit}>
            <div className="row">
                <div className="col-6 offset-3">
                    <div className="mb-3">
                        <label htmlFor="username" className="form-label">username: </label>
                        <input type="text" name="username" className="form-control" id="username" required />
                        <div className="valid-feedback">Looks good!</div>
                    </div>
                    <div className="mb-3">
                        <label htmlFor="email" className="form-label">email: </label>
                        <input type="email" name="email" className="form-control" id="email" required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="password" className="form-label">password: </label>
                        <input type="password" name="password" className="form-control" id="password" required />
                    </div>
                    <input type="submit" className="btn btn-success" value="SignUp" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
