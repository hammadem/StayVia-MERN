import { useState } from 'react';
import api from '../utils/api.js';

export default function LoginPage({ onLogin }) {
    const [error, setError] = useState('');

    async function handleSubmit(event) {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        setError('');
        try {
            const { data } = await api.post('/auth/login', fields);
            onLogin(data);
        } catch (error) {
            setError(error.response?.data?.message || 'Unable to log in');
        }
    }

    return <>
        <br />
        <h3 className="mb-3 col-6 offset-3">SignIn</h3>
        <form onSubmit={handleSubmit}>
            <div className="row">
                <div className="col-6 offset-3">
                    {error && <p className="alert alert-danger" role="alert">{error}</p>}
                    <div className="mb-3">
                        <label htmlFor="username" className="form-label">username: </label>
                        <input type="text" name="username" className="form-control" id="username" required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="password" className="form-label">password: </label>
                        <input type="password" name="password" className="form-control" id="password" required />
                    </div>
                    <input type="submit" className="btn btn-success" value="SignIn" /><br /><br />
                </div>
            </div>
        </form>
    </>;
}
