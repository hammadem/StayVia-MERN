import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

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

export default function Index({ listPresent = [] }) {
    const [showTax, setShowTax] = useState(false);
    const [overflow, setOverflow] = useState(false);
    const filterRef = useRef(null);
    useEffect(() => {
        const detectOverflow = () => {
            const el = filterRef.current;
            if (el) setOverflow(el.scrollWidth > el.clientWidth);
        };
        detectOverflow();
        window.addEventListener('resize', detectOverflow);
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(detectOverflow) : null;
        if (observer && filterRef.current) observer.observe(filterRef.current);
        return () => { window.removeEventListener('resize', detectOverflow); observer?.disconnect(); };
    }, []);
    function scroll(direction) {
        const width = window.screen.width;
        const distance = width >= 550 ? 200 : width >= 545 ? 150 : width < 380 ? 70 : 100;
        filterRef.current?.scrollBy({ left: direction * distance, behavior: 'smooth' });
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
            <div className="row row-cols-lg-6 row-cols-1 flex-wrap justify-content-center">
                {listPresent.map(listing => <div className="card col mt-3" style={{ width: '15rem' }} key={listing._id}>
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
