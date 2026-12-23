import React from 'react';

export default function Footer() {
    return (
        <footer>
            <div className="container-fluid">
                <div className="f-info border-top">
                    <div className="f-info-links-brand">
                        <div className="f-link">&copy; 2025 Stayvia, Inc.</div>
                        <a className="f-link" href="#">Terms</a>
                        <a className="f-link" href="#">Sitemap</a>
                        <a className="f-link" href="#">Privacy</a>
                    </div>
                    <div className="f-info-socials">
                        <span><i className="fa-brands fa-facebook"></i></span>
                        <span><i className="fa-brands fa-x-twitter"></i></span>
                        <span><i className="fa-brands fa-instagram"></i></span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
