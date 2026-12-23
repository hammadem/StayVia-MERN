import React from 'react';

export default function SignupPage({ submitForm, pending, onLogin }) {
    return <>
        <br />
        <h3 className="mb-3 col-6 offset-3">SignUp</h3>
        <form className="needs-validation" noValidate onSubmit={submitForm('/auth/signup', 'POST', onLogin)}>
            <div className="row">
                <div className="col-6 offset-3">
                    <div className="mb-3">
                        <label htmlFor="username" className="form-label">username: </label>
                        <input type="text" name="username" className="form-control" id="username" required />
                        <div className="valid-feedback">Looks good!</div>
                    </div>
                    <div className="mb-3">
                        <label htmlFor="email" className="form-label">email: </label>
                        <input type="email" name="email" className="form-control" id="email" required
                            autoComplete="email" maxLength={254} pattern={String.raw`[^@\s]+@[^@\s]+\.[^@\s]+`} />
                        <div className="invalid-feedback">Enter a valid email address, such as name@example.com.</div>
                    </div>
                    <div className="mb-3">
                        <label htmlFor="password" className="form-label">password: </label>
                        <input type="password" name="password" className="form-control" id="password" required
                            autoComplete="new-password" minLength={8}
                            pattern={String.raw`(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[\p{P}\p{S}]).{8,}`}
                            aria-describedby="password-requirements" />
                        <div className="form-text" id="password-requirements">At least 8 characters, including a lowercase letter, an uppercase letter, a number, and a special character.</div>
                        <div className="invalid-feedback">Please choose a password that meets all the requirements.</div>
                    </div>
                    <input type="submit" className="btn btn-success" value="SignUp" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
