import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PRIORITY_COLORS } from '../../utils/constants';

// Leaflet's default marker icons reference image files that don't resolve
// correctly under Vite's bundler; build colored divIcons instead so no
// external marker image URLs are needed.
function priorityIcon(priority) {
  const color = PRIORITY_COLORS[priority] || '#3d4f70';
  return L.divIcon({
    className: '',
    html: `<div style="
      width:16px;height:16px;border-radius:50%;
      background:${color};border:2px solid white;
      box-shadow:0 0 0 1px rgba(0,0,0,0.15);
    "></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) {
      map.fitBounds(points.map((p) => [p.lat, p.lng]), { padding: [40, 40] });
    } else if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 15);
    }
  }, [points.length]);
  return null;
}

export default function ComplaintMap({ complaints = [], height = '420px', center = [12.9716, 77.5946], zoom = 13 }) {
  const points = complaints
    .filter((c) => c.location?.coordinates)
    .map((c) => ({
      id: c._id,
      complaintId: c.complaintId,
      lat: c.location.coordinates[1],
      lng: c.location.coordinates[0],
      priority: c.priority,
      category: c.category,
      status: c.status,
      ward: c.ward,
    }));

  return (
    <div style={{ height }} className="rounded-lg overflow-hidden border border-paper-300">
      <MapContainer center={center} zoom={zoom} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={points} />
        {points.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={priorityIcon(p.priority)}>
            <Popup>
              <div className="text-sm space-y-1">
                <p className="font-semibold">{p.category}</p>
                <p>Priority: <strong>{p.priority}</strong></p>
                <p>Ward: {p.ward}</p>
                <p>Status: {p.status?.replace('_', ' ')}</p>
                <Link to={`/complaints/${p.id}`} className="text-marigold-600 underline">
                  {p.complaintId}
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
