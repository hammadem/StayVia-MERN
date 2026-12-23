import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../utils/api.js';
import { categories } from '../constants/categories.js';
import ErrorPage from './ErrorPage.jsx';

export default function ListingsPage() {
    const [searchParams] = useSearchParams();
    const destination = searchParams.get('destination') || undefined;
    const category = searchParams.get('category') || undefined;
    const [listings, setListings] = useState(null);
    const [error, setError] = useState('');
    const [showTax, setShowTax] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        setListings(null);
        setError('');
        api.get('/listings', { params: { destination, category }, signal: controller.signal })
            .then(({ data }) => { if (!controller.signal.aborted) setListings(data.listings); })
            .catch(error => {
                if (!controller.signal.aborted) setError(error.response?.data?.message || 'Unable to load listings');
            });
        return () => controller.abort();
    }, [destination, category]);

    return (
        <div className="indexpg mt-2 d-flex flex-column ">
            <div className="catBarContainer">
                <div className="filters mt-4 mb-1">
                    {categories.map(({ name, icon }) => {
                        const query = new URLSearchParams({ category: name });
                        if (destination) query.set('destination', destination);
                        return <div className="filter" key={name}>
                            <Link className="filterFunc" to={'/listings?' + query} aria-current={category === name ? 'page' : undefined}>
                                <i className={icon}></i><p>{name}</p>
                            </Link>
                        </div>;
                    })}
                </div>
                <div id="taxPriceToggle">
                    <div className="form-check form-switch form-check-reverse mt-2">
                        <input className="form-check-input" type="checkbox" id="switchCheckReverse" checked={showTax} onChange={e => setShowTax(e.target.checked)} />
                        <label className="form-check-label" htmlFor="switchCheckReverse">Total with Taxes</label>
                    </div>
                </div>
            </div>
            {error ? <ErrorPage message={error} />
                : listings === null ? <p role="status" className="text-center mt-4">Loading...</p>
                : !listings.length && <p className="text-center mt-4">No matching listings found. Try another name, destination or category.</p>}
            <div className="row row-cols-lg-6 row-cols-1 flex-wrap justify-content-center">
                {(listings || []).map(listing => <div className="card col mt-3" style={{ width: '15rem' }} key={listing._id}>
                    <Link className="link-card" to={'/listings/' + listing._id}>
                        <img src={listing.image?.url} className="card-img-top main-img" alt={listing.title} />
                        <div className="card-img-overlay"></div>
                        <div className="card-body index-card-body">
                            <p className="card-text">
                                <span className="title"><b>{listing.title}</b></span><br />
                                <span className="price">Rs. {Number(listing.price).toLocaleString('en-PK')} / night</span>
                                <span className="tax price" style={{ display: showTax ? 'unset' : 'none' }}><b><i> + 18% GST</i></b></span>
                            </p>
                        </div>
                    </Link>
                </div>)}
            </div><br />
        </div>
    );
}
