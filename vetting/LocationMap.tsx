"use client";

import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Custom marker icon setup
const myIcon = L.icon({
  iconUrl: "/images/marker-icon.png",
  iconAnchor: [15, 46],
  popupAnchor: [-3, -74],
  shadowUrl: "/images/marker-shadow.png",
  shadowAnchor: [17, 54],
});

interface LocationData {
  id: number;
  speciesName: string;
  btoCode: string;
  locationName: string;
  latitude: number;
  longitude: number;
  recordDate: string;
  remarks?: string;
}

interface LocationMapProps {
  locationData: LocationData[];
  height?: string;
  width?: string;
}

// Component to fit map bounds to markers with wider view
function FitBounds({ locationData }: { locationData: LocationData[] }) {
  const map = useMap();

  useEffect(() => {
    if (locationData.length > 0) {
      const bounds = L.latLngBounds(
        locationData.map((location) => [location.latitude, location.longitude])
      );
      // Expand bounds to show wider area around the marker
      const expandedBounds = bounds.pad(0.9);
      map.fitBounds(expandedBounds, { padding: [50, 50] });
    }
  }, [locationData, map]);

  return null;
}

export default function LocationMap({
  locationData,
  height = "500px",
  width = "100%",
}: LocationMapProps) {
  const [mapKey, setMapKey] = useState(0);

  // Calculate center from location data or use default
  const getMapCenter = (): [number, number] => {
    if (locationData.length > 0) {
      return [locationData[0].latitude, locationData[0].longitude];
    }
    // Default center (Australia)
    return [-25.2744, 133.7751];
  };

  const mapCenter = getMapCenter();

  console.log("LocationMap rendering with data:", locationData);

  // Re-render map when data changes
  useEffect(() => {
    console.log("LocationMap data changed, updating map key");
    setMapKey((prev) => prev + 1);
  }, [locationData]);

  return (
    <div className="w-full">
      <MapContainer
        key={mapKey}
        center={mapCenter}
        zoom={8}
        scrollWheelZoom={true}
        style={{
          height: height,
          width: width,
          border: "3px solid #2ca3d5",
          borderRadius: "8px",
        }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          tileSize={512}
          maxZoom={18}
          zoomOffset={-1}
        />

        {/* Fit bounds to markers */}
        <FitBounds locationData={locationData} />

        {/* Render markers for each location */}
        {locationData.map((location) => (
          <Marker
            key={location.id}
            position={[location.latitude, location.longitude]}
            icon={myIcon}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-bold text-lg text-bm_blue mb-2">
                  {location.speciesName}
                </h3>
                <div className="space-y-1 text-sm">
                  <p>
                    <strong>BTO Code:</strong> {location.btoCode}
                  </p>
                  <p>
                    <strong>Location:</strong> {location.locationName}
                  </p>
                  <p>
                    <strong>Date:</strong>{" "}
                    {new Date(location.recordDate).toLocaleDateString()}
                  </p>

                  {location.remarks && (
                    <p>
                      <strong>Remarks:</strong> {location.remarks}
                    </p>
                  )}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
