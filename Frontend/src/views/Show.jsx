import React from 'react';
import Map from './components/Map.jsx';

export default function Show({ listingDet, currUser, mapToken, onSubmit, pending }) {
    const listingId = listingDet._id;
    const ownerName = listingDet.owner?.username;
    const isOwner = !!currUser && ownerName === currUser.username;
    const reviews = listingDet.reviews || [];
    return <>
        <div className="row mt-4">
            <div className="col-8 offset-2">
                <h2 className="title-heading">{listingDet.title}</h2>
            </div>
            <div className="card offset-2 col-lg-7 col-md-8 col-sm-9 col-10 listing-detail-card">
                <img src={listingDet.image?.url} className="card-img-top show-img" alt={listingDet.title} />
                <div className="card-body show-card-body">
                    <div className="row">
                        <div className="col-12">
                            <p className="card-text">
                                <b>Owned by {ownerName || 'Unknown'}</b><br />
                                {listingDet.description}<br />
                                <b><u>Rs. {Number(listingDet.price).toLocaleString('en-PK')}</u></b> / night <br />
                                {listingDet.location}<br />
                                {listingDet.country}
                            </p>
                        </div>
                    </div>
                </div>
                <br />
                {isOwner && <div className="row row-cols-2">
                    <div className="col-3">
                        <form action={'/listings/' + listingId + '/edit'} method="get" onSubmit={onSubmit}>
                            <input type="submit" className="btn btn-dark show-btns" value="Edit" />
                        </form>
                    </div>
                    <div className="col-2">
                        <form action={'/listings/' + listingId + '?_method=DELETE'} method="post" onSubmit={onSubmit}>
                            <input type="hidden" name="imageFilename" id="imageFilename" value={listingDet.image?.filename || ''} />
                            <input type="submit" className="btn btn-dark del-btn show-btns" value="DELETE" disabled={pending} />
                        </form>
                    </div>
                </div>}
                <div className="mb-3">
                    <hr />
                    {currUser && !isOwner && <>
                        <h4 className="mt-4 mb-3">Leave a Review</h4>
                        <form action={'/listings/' + listingId + '/review'} method="POST" className="needs-validation" noValidate onSubmit={onSubmit}>
                            <label className="form-label">Rating:</label>
                            <fieldset className="starability-basic">
                                <input type="radio" id="no-rate" className="input-no-rate" name="review[rating]" value="1" defaultChecked aria-label="No rating." />
                                {['Terrible', 'Not good', 'Average', 'Very good', 'Amazing'].map((title, i) => {
                                    const value = i + 1;
                                    return <React.Fragment key={value}>
                                        <input type="radio" id={'second-rate' + value} name="review[rating]" value={value} />
                                        <label htmlFor={'second-rate' + value} title={title}>{value} {value === 1 ? 'star' : 'stars'}</label>
                                    </React.Fragment>;
                                })}
                            </fieldset>
                            <div className="mb-3">
                                <label htmlFor="comment" className="form-label">comment:</label>
                                <textarea name="review[comment]" id="comment" cols={30} rows={5} className="form-control" required />
                                <div className="invalid-feedback">comment should be entered</div>
                            </div>
                            <input type="submit" value="submit" className="mb-3 btn btn-outline-dark" disabled={pending} />
                        </form>
                        <hr />
                    </>}
                </div>
                {!!reviews.length && <>
                    <h4 className="mb-3">Reviews</h4>
                    <div className="row">
                        {reviews.map(review => <div className="card mb-2 ms-1 col-6" style={{ width: '18rem' }} key={review._id}>
                            <div className="card-body">
                                <h5 className="card-title">{review.author?.username || 'Unknown'}</h5>
                                <p className="card-text">{review.comment}</p>
                                <span>{Array.from({ length: 5 }, (_, i) => i < review.rating ? '★' : '☆').join(' ')}</span>
                                {currUser && <div className="mt-2">
                                    <form action={'/listings/' + listingId + '/reviews/' + review._id + '?_method=DELETE'} method="post" onSubmit={onSubmit}>
                                        <input type="submit" value="remove" className="btn dark-btn" disabled={pending} />
                                    </form>
                                </div>}
                            </div>
                        </div>)}
                    </div>
                    <hr />
                </>}
            </div>
        </div>
        <h3 className="col-8 offset-2 mb-4 mt-2">Where you’ll be</h3>
        <div><Map mapToken={mapToken} coordinates={listingDet.geometry?.coordinates} location={listingDet.location} /></div>
    </>;
}
