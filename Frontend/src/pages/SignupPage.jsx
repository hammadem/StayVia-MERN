import { useState } from 'react';
import api from '../utils/api.js';

export default function SignupPage({ onLogin }) {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(event) {
        event.preventDefault();
        if (pending) return;
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        setPending(true);
        setError('');
        try {
            const { data } = await api.post('/auth/signup', fields);
            onLogin(data);
        } catch (error) {
            setError(error.response?.data?.message || 'Unable to sign up');
        } finally {
            setPending(false);
        }
    }

    return <>
        <br />
        <h3 className="mb-3 col-6 offset-3">SignUp</h3>
        <form onSubmit={handleSubmit}>
            <div className="row">
                <div className="col-6 offset-3">
                    {error && <p className="alert alert-danger" role="alert">{error}</p>}
                    <div className="mb-3">
                        <label htmlFor="username" className="form-label">username: </label>
                        <input type="text" name="username" className="form-control" id="username" required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="email" className="form-label">email: </label>
                        <input type="email" name="email" className="form-control" id="email" required
                            autoComplete="email" maxLength={254} pattern={String.raw`[^@\s]+@[^@\s]+\.[^@\s]+`} />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="password" className="form-label">password: </label>
                        <input type="password" name="password" className="form-control" id="password" required
                            autoComplete="new-password" minLength={8}
                            pattern={String.raw`(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[\p{P}\p{S}]).{8,}`}
                            aria-describedby="password-requirements" />
                        <div className="form-text" id="password-requirements">At least 8 characters, including a lowercase letter, an uppercase letter, a number, and a special character.</div>
                    </div>
                    <input type="submit" className="btn btn-success" value="SignUp" disabled={pending} /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
