import React from 'react';

const defaultCategories = ['Homestays', 'Beachfront', 'Resorts', 'Mountains', 'City Apartments', 'Amazing Pools', 'Farms', 'Arctic', 'Camping'];

// Shared markup from new.ejs and edit.ejs; the edit-specific initial values are props.
export default function ListingFields({ listing, originalURl, categories = defaultCategories }) {
    const isEdit = Boolean(listing);
    return <>
        <div className="mb-3">
            <label htmlFor="new-title" className="form-label">Title: </label>
            <input type="text" name="listing[title]" className="form-control" id="new-title"
                defaultValue={listing?.title || ''} placeholder={isEdit ? undefined : 'Catchy Title'} required />
            {!isEdit && <>
                <div className="invalid-feedback">enter a catchy title</div>
                <div className="valid-feedback">Title Looks good!</div>
            </>}
        </div>
        <div className="mb-3">
            <label htmlFor="new-description" className="form-label">Description: </label>
            <textarea name="listing[description]" id="new-description" className="form-control"
                defaultValue={listing?.description || ''} placeholder={isEdit ? undefined : 'Brief Description'} required />
            {!isEdit && <div className="invalid-feedback">Please enter brief description</div>}
        </div>
        {isEdit && <div className="mb-4" style={{ height: '200px', width: '300px' }}>
            <span>Original Image:</span><br />
            <img src={originalURl} style={{ height: '100%', width: '100%', objectFit: 'cover' }} alt="Original listing" />
        </div>}
        <div className="mb-3">
            <label htmlFor="new-img" className="form-label">Image: </label>
            <input type="file" id="new-img" name="listing[image]" className="form-control" />
        </div>
        <div className="mb-3">
            <label htmlFor="new-price" className="form-label">Price: </label>
            <input type={isEdit ? 'number' : 'text'} id="new-price" name="listing[price]" className="form-control"
                defaultValue={listing?.price ?? ''} placeholder={isEdit ? undefined : 'PKR'} required />
            <div className="invalid-feedback">Valid Price required</div>
        </div>
        <div className="row row-cols-md-2">
            <div className="mb-4 col-md-4">
                <label htmlFor="new-location" className="form-label">Location: </label>
                <input type="text" id="new-location" className="form-control" name="listing[location]"
                    defaultValue={listing?.location || ''} placeholder={isEdit ? undefined : 'City, State'} required />
                <div className="invalid-feedback">Location required</div>
            </div>
            <div className="mb-4 col-md-8">
                <label htmlFor="new-country" className="form-label">Country: </label>
                <input type="text" id="new-country" className="form-control" name="listing[country]"
                    defaultValue={listing?.country || ''} placeholder={isEdit ? undefined : 'Country'} required />
                <div className="invalid-feedback">Country required</div>
            </div>
        </div>
        <div className="mb-4">
            <label htmlFor="new-category" className="form-label">Category: </label>
            <select id="new-category" name="listing[category]" className="form-select" defaultValue={listing?.category || ''} required>
                <option value="" disabled>Choose a Category</option>
                {categories.map(category => <option key={category} value={category}>{category}</option>)}
            </select>
            <div className="invalid-feedback">Category required</div>
        </div>
    </>;
}
