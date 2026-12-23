export default function Notice({ notice, onDismiss }) {
    if (!notice) return null;
    return <div className="row mt-3">
        <div className={'col-6 offset-3 alert alert-dismissible alert-' + (notice.error ? 'danger' : 'success')} role="alert">
            {notice.message}
            <button type="button" className="btn-close" aria-label="Dismiss message" onClick={onDismiss} />
        </div>
    </div>;
}
