import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import useApi from '../hooks/useApi.js';
import ErrorPage from './ErrorPage.jsx';

const filters = [
    ['Homestays', 'fa-solid fa-house'],
    ['Beachfront', 'fa-solid fa-umbrella-beach'],
    ['Resorts', 'fa-solid fa-hotel'],
    ['Mountains', 'fa-solid fa-mountain-sun'],
    ['City Apartments', 'fa-solid fa-building'],
    ['Amazing Pools', 'fa-solid fa-water-ladder'],
    ['Farms', 'fa-solid fa-cow'],
    ['Arctic', 'fa-regular fa-snowflake'],
    ['Camping', 'fa-solid fa-campground'],
];

export default function ListingsPage() {
    const { categoryName } = useParams();
    const [searchParams] = useSearchParams();
    const query = new URLSearchParams();
    if (searchParams.has('destination')) query.set('destination', searchParams.get('destination'));
    if (categoryName) query.set('category', categoryName);
    const { data, loading, error } = useApi('/listings' + (query.size ? '?' + query : ''));
    const listings = data?.listings || [];
    const [showTax, setShowTax] = useState(false);
    const [overflow, setOverflow] = useState(false);
    const filterRef = useRef(null);
    useEffect(() => {
        const filters = filterRef.current;
        const detectOverflow = () => setOverflow(filters.scrollWidth > filters.clientWidth);
        detectOverflow();
        const observer = new ResizeObserver(detectOverflow);
        observer.observe(filters);
        return () => observer.disconnect();
    }, []);
    function scroll(direction) {
        const filters = filterRef.current;
        filters.scrollBy({ left: direction * Math.max(70, filters.clientWidth / 2), behavior: 'smooth' });
    }
    return (
        <div className="indexpg mt-2 d-flex flex-column ">
            <div className="catBarContainer">
                <button type="button" className="scroll-btn left" style={{ display: overflow ? 'unset' : 'none' }} onClick={() => scroll(-1)} aria-label="Previous categories">
                    <i className="fa-regular fa-circle-left" style={{ color: '#000000cc' }}></i>
                </button>
                <div ref={filterRef} className="filters mt-4 mb-1">
                    {filters.map(([name, icon]) => <div className="filter" key={name}>
                        <Link className="filterFunc" to={'/listings/category/' + encodeURIComponent(name)}>
                            <i className={icon}></i><p>{name}</p>
                        </Link>
                    </div>)}
                </div>
                <button type="button" className="scroll-btn right" style={{ display: overflow ? 'unset' : 'none' }} onClick={() => scroll(1)} aria-label="Next categories">
                    <i className="fa-regular fa-circle-right" style={{ color: '#000000cc' }}></i>
                </button>
                <div id="taxPriceToggle">
                    <div className="form-check form-switch form-check-reverse mt-2">
                        <input className="form-check-input" type="checkbox" id="switchCheckReverse" checked={showTax} onChange={e => setShowTax(e.target.checked)} />
                        <label className="form-check-label" htmlFor="switchCheckReverse">Total with Taxes</label>
                    </div>
                </div>
            </div>
            {loading ? <p role="status" className="text-center mt-4">Loading...</p>
                : error ? <ErrorPage message={error.message} />
                : !listings.length && <p className="text-center mt-4">No matching listings found. Try another name, destination or category.</p>}
            <div className="row row-cols-lg-6 row-cols-1 flex-wrap justify-content-center">
                {listings.map(listing => <div className="card col mt-3" style={{ width: '15rem' }} key={listing._id}>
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
