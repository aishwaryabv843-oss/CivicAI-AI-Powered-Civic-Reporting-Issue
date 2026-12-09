import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';
import * as analyticsApi from '../../api/analytics';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import { ISSUE_CATEGORIES, PRIORITY_LEVELS } from '../../utils/constants';

function HeatLayer({ points }) {
  const map = useMap();
  const layerRef = useRef(null);

  useEffect(() => {
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
    }
    if (points.length) {
      layerRef.current = L.heatLayer(
        points.map((p) => [p.lat, p.lng, 0.6]),
        { radius: 28, blur: 22, maxZoom: 17, gradient: { 0.2: '#4d7a5a', 0.5: '#c99a2e', 0.8: '#d9772c', 1.0: '#b23a2e' } }
      ).addTo(map);
    }
    return () => { if (layerRef.current) map.removeLayer(layerRef.current); };
  }, [points, map]);

  return null;
}

export default function AdminHeatmapPage() {
  const [points, setPoints] = useState(null);
  const [filters, setFilters] = useState({ category: '', priority: '', status: '' });

  useEffect(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    analyticsApi.getHeatmap(params).then(setPoints);
  }, [filters]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl text-ink-950 mb-1">Complaint Heatmap</h1>
      <p className="text-ink-500 mb-6">Concentration of reported civic issues across the city.</p>

      <div className="flex flex-wrap gap-2 mb-4">
        <Select value={filters.category} onChange={(v) => setFilters({ ...filters, category: v })} placeholder="All categories" options={ISSUE_CATEGORIES.map((c) => [c, c])} />
        <Select value={filters.priority} onChange={(v) => setFilters({ ...filters, priority: v })} placeholder="All priorities" options={PRIORITY_LEVELS.map((p) => [p, p])} />
      </div>

      <Card className="overflow-hidden">
        {points === null ? (
          <div className="flex justify-center py-16"><Spinner size={28} className="text-ink-500" /></div>
        ) : (
          <div style={{ height: 520 }}>
            <MapContainer center={[12.9716, 77.5946]} zoom={13} style={{ height: '100%', width: '100%' }}>
              <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <HeatLayer points={points} />
            </MapContainer>
          </div>
        )}
      </Card>
    </div>
  );
}

function Select({ value, onChange, options, placeholder }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="border border-paper-300 rounded-md px-3 py-2 text-sm bg-white">
      <option value="">{placeholder}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}
