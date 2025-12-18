'use client';

import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { locationService } from '@/lib/services/locationService';
import { useAppDispatch } from '@/lib/hooks';
import { setTempLocation } from '@/lib/features/locationSlice';

// Fix for default markers in Next.js
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: '/leaflet/marker-icon-2x.png',
  iconUrl: '/leaflet/marker-icon.png',
  shadowUrl: '/leaflet/marker-shadow.png',
});

interface MapPickerProps {
  initialLat?: number;
  initialLng?: number;
  mapId?: string;
}

interface LocationMarkerProps {
  position: [number, number] | null;
  setPosition: (position: [number, number]) => void;
}

function LocationMarker({ position, setPosition }: LocationMarkerProps) {
  useMapEvents({
    click(e) {
      const newPos = [e.latlng.lat, e.latlng.lng] as [number, number];
      setPosition(newPos);
    },
  });

  return position ? <Marker position={position} /> : null;
}

function SearchControl({ onSearch }: { onSearch: (query: string) => void }) {
  const [query, setQuery] = useState('');

  const handleSearch = () => {
    if (query.trim()) {
      onSearch(query);
    }
  };

  return (
    <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[1000] flex gap-2 bg-white rounded-lg shadow-lg p-2">
      <Input
        type="text"
        placeholder="Search location..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
        className="w-64"
      />
      <Button onClick={handleSearch} size="icon">
        <Search className="h-4 w-4" />
      </Button>
    </div>
  );
}

export default function MapPicker({ 
  initialLat = 6.93194, 
  initialLng = 79.84778,
  mapId = "map-" + Math.random().toString(36).substring(2, 9)
}: MapPickerProps) {
  const dispatch = useAppDispatch();
  const [position, setPosition] = useState<[number, number] | null>(
    initialLat && initialLng ? [initialLat, initialLng] : null
  );
  const [address, setAddress] = useState<string>('');
  const mapRef = useRef<L.Map | null>(null);

  // Update map position when initialLat/initialLng props change
  useEffect(() => {
    if (initialLat && initialLng && mapRef.current) {
      mapRef.current.setView([initialLat, initialLng], 13);
    }
  }, [initialLat, initialLng]);

  // Handle when user clicks on map - Update location in Redux
  useEffect(() => {
    if (position) {
      locationService.reverseGeocode(position[0], position[1])
        .then((displayName) => {
          setAddress(displayName);
          dispatch(setTempLocation({
            address: displayName,
            lat: position[0],
            lng: position[1],
          }));
        })
        .catch((error) => console.error('Error getting address:', error));
    }
  }, [position, dispatch]);

  const searchLocation = async (query: string) => {
    try {
      const result = await locationService.searchLocation(query);
      
      if (result) {
        const newPosition: [number, number] = [result.lat, result.lon];
        setPosition(newPosition);
        
        if (mapRef.current) {
          mapRef.current.setView(newPosition, 13);
        }
      }
    } catch (error) {
      console.error('Error searching location:', error);
    }
  };

  return (
    <div className="relative h-[400px] w-full rounded-lg overflow-hidden border" id={mapId}>
      <MapContainer
        center={[initialLat, initialLng]}
        zoom={13}
        className="h-full w-full"
        ref={mapRef}
        key={mapId}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker position={position} setPosition={setPosition} />
      </MapContainer>
      <SearchControl onSearch={searchLocation} />
      {address && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-[1000] bg-white p-2 rounded-lg shadow-lg max-w-[90%] text-sm">
          <strong>Selected:</strong> {address}
        </div>
      )}
    </div>
  );
}