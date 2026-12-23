import { categories } from '../constants/categories.js';

export default function ListingFields({ listing }) {
    const isEdit = Boolean(listing);
    const originalImageUrl = listing?.image?.url?.replace('/upload/', '/upload/h_200,w_250/e_blur:10/');
    return <>
        <div className="mb-3">
            <label htmlFor="new-title" className="form-label">Title: </label>
            <input type="text" name="title" className="form-control" id="new-title"
                defaultValue={listing?.title || ''} placeholder={isEdit ? undefined : 'Catchy Title'} required />
        </div>
        <div className="mb-3">
            <label htmlFor="new-description" className="form-label">Description: </label>
            <textarea name="description" id="new-description" className="form-control"
                defaultValue={listing?.description || ''} placeholder={isEdit ? undefined : 'Brief Description'} required />
        </div>
        {isEdit && <div className="mb-4" style={{ height: '200px', width: '300px' }}>
            <span>Original Image:</span><br />
            <img src={originalImageUrl} style={{ height: '100%', width: '100%', objectFit: 'cover' }} alt="Original listing" />
        </div>}
        <div className="mb-3">
            <label htmlFor="new-img" className="form-label">Image: </label>
            <input type="file" id="new-img" name="image" className="form-control" />
        </div>
        <div className="mb-3">
            <label htmlFor="new-price" className="form-label">Price: </label>
            <input type="number" min="0" step="any" id="new-price" name="price" className="form-control"
                defaultValue={listing?.price ?? ''} placeholder={isEdit ? undefined : 'PKR'} required />
        </div>
        <div className="row row-cols-md-2">
            <div className="mb-4 col-md-4">
                <label htmlFor="new-location" className="form-label">Location: </label>
                <input type="text" id="new-location" className="form-control" name="location"
                    defaultValue={listing?.location || ''} placeholder={isEdit ? undefined : 'City, State'} required />
            </div>
            <div className="mb-4 col-md-8">
                <label htmlFor="new-country" className="form-label">Country: </label>
                <input type="text" id="new-country" className="form-control" name="country"
                    defaultValue={listing?.country || ''} placeholder={isEdit ? undefined : 'Country'} required />
            </div>
        </div>
        <div className="mb-4">
            <label htmlFor="new-category" className="form-label">Category: </label>
            <select id="new-category" name="category" className="form-select" defaultValue={listing?.category || ''} required>
                <option value="" disabled>Choose a Category</option>
                {categories.map(({ name }) => <option key={name} value={name}>{name}</option>)}
            </select>
        </div>
    </>;
}
