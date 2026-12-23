import React, { useEffect, useRef } from 'react';

export default function Map({ mapToken, coordinates, location }) {
    const container = useRef(null);
    useEffect(() => {
        const mapboxgl = window.mapboxgl;
        if (!mapboxgl || !mapToken || !coordinates?.length || !container.current) return;
        mapboxgl.accessToken = mapToken;
        const map = new mapboxgl.Map({ container: container.current, center: coordinates, zoom: 12 });
        map.addControl(new mapboxgl.NavigationControl());
        map.scrollZoom.disable();
        const resize = () => map.resize();
        window.addEventListener('resize', resize);

        const el = document.createElement('div');
        el.className = 'marker';
        const popupBody = document.createElement('div');
        const heading = document.createElement('h5');
        heading.textContent = location;
        const subtitle = document.createElement('h6');
        subtitle.textContent = 'Exact location provided after booking';
        popupBody.append(heading, subtitle);
        const popup = new mapboxgl.Popup({ offset: 25 }).setDOMContent(popupBody);
        const marker = new mapboxgl.Marker(el).setLngLat(coordinates).addTo(map).setPopup(popup);

        return () => {
            window.removeEventListener('resize', resize);
            marker.remove();
            map.remove();
        };
    }, [mapToken, coordinates, location]);
    return <div className="col-8 offset-2 mb-4" id="map" ref={container} />;
}
