import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 };

export default function LocationPickerMap({ value, onChange }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  const [coords, setCoords] = useState({
    lat: value?.lat ?? DEFAULT_CENTER.lat,
    lng: value?.lng ?? DEFAULT_CENTER.lng,
  });
  const [address, setAddress] = useState(value?.address || "");
  const [fallbackAddress, setFallbackAddress] = useState(value?.fallbackAddress || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmed, setConfirmed] = useState(Boolean(value?.confirmed));
  const [mapError, setMapError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [geocoding, setGeocoding] = useState(false);

  const reverseGeocode = async (lat, lng) => {
    setGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        { headers: { Accept: "application/json" } }
      );
      if (!res.ok) throw new Error("Reverse geocode failed");
      const data = await res.json();
      return data.display_name || "";
    } catch {
      return "";
    } finally {
      setGeocoding(false);
    }
  };

  const syncPoint = async (lat, lng, presetAddress = null) => {
    const rounded = {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    };
    setCoords(rounded);
    setConfirmed(false);

    const resolvedAddress =
      presetAddress !== null ? presetAddress : await reverseGeocode(rounded.lat, rounded.lng);
    setAddress(resolvedAddress);

    onChange({
      lat: rounded.lat,
      lng: rounded.lng,
      address: resolvedAddress,
      fallbackAddress,
      confirmed: false,
    });
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;
    try {
      const map = L.map(mapContainerRef.current).setView([coords.lat, coords.lng], 13);
      const tileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      });

      tileLayer.on("tileerror", () => {
        setMapError(
          "Map tiles could not load. You can still enter your locality or address in the fallback field below."
        );
      });

      tileLayer.addTo(map);

      const marker = L.marker([coords.lat, coords.lng], { draggable: true }).addTo(map);
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        syncPoint(pos.lat, pos.lng);
      });

      map.on("click", (e) => {
        marker.setLatLng(e.latlng);
        syncPoint(e.latlng.lat, e.latlng.lng);
      });

      mapInstanceRef.current = map;
      markerRef.current = marker;
    } catch {
      setMapError(
        "Interactive map could not be initialized. Enter your address in the fallback field below."
      );
    }

    return () => {
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  const handleSearchArea = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setStatusMessage("Searching location...");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
          searchQuery.trim()
        )}&limit=1`,
        { headers: { Accept: "application/json" } }
      );
      if (!res.ok) throw new Error("Search request failed");
      const results = await res.json();
      if (!results.length) {
        setStatusMessage("No matching place found. Click the map or use the fallback address.");
        return;
      }
      const place = results[0];
      const lat = parseFloat(place.lat);
      const lng = parseFloat(place.lon);
      mapInstanceRef.current?.setView([lat, lng], 15);
      markerRef.current?.setLatLng([lat, lng]);
      await syncPoint(lat, lng, place.display_name || "");
      setStatusMessage("Marker moved to search result. Confirm location before submitting.");
    } catch {
      setStatusMessage(
        "Location search is unavailable right now. Click the map or enter a fallback address."
      );
    }
  };

  const handleFallbackChange = (val) => {
    setFallbackAddress(val);
    onChange({
      lat: coords.lat,
      lng: coords.lng,
      address,
      fallbackAddress: val,
      confirmed,
    });
  };

 const handleConfirmLocation = () => {
  if (!address.trim() && !fallbackAddress.trim()) {
    setStatusMessage("Please select a location or enter a manual address.");
    return;
  }

  setConfirmed(true);
  setStatusMessage("");

  onChange({
    lat: coords.lat,
    lng: coords.lng,
    address,
    fallbackAddress,
    confirmed: true,
  });
};

  return (
    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3.5">
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search area, locality, street, or landmark..."
          aria-label="Search area or address"
          className="flex-1 bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm"
        />
        <button
          type="button"
          onClick={handleSearchArea}
          className="px-4 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          Search Area
        </button>
      </div>

      {statusMessage && <p className="text-xs text-slate-600">{statusMessage}</p>}

      <div className="relative">
  <div
    ref={mapContainerRef}
    className="h-64 w-full rounded-xl border border-slate-300 bg-slate-100"
  />
  {mapError && (
    <div className="mt-2 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
      {mapError}
    </div>
  )}
</div>

      <p className="text-xs text-slate-600">
        Click on the map or drag the pin to adjust the location. Automatic GPS is not required.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-white p-3.5 rounded-xl border border-slate-200">
        <div>
          <span className="text-slate-500">Latitude: </span>
          <span className="font-mono font-semibold text-slate-900">{coords.lat}</span>
        </div>
        <div>
          <span className="text-slate-500">Longitude: </span>
          <span className="font-mono font-semibold text-slate-900">{coords.lng}</span>
        </div>
        <div className="sm:col-span-2">
          <span className="text-slate-500">Reverse-Geocoded Address: </span>
          <span className="font-medium text-slate-900">
            {geocoding
              ? "Looking up address..."
              : address || "Unavailable — enter a manual fallback address below."}
          </span>
        </div>
      </div>

      <div>
        <label
          htmlFor="fallback-address"
          className="block text-xs font-semibold text-slate-800 mb-1"
        >
          Manual Address / Locality (Fallback)
        </label>
        <input
          id="fallback-address"
          type="text"
          value={fallbackAddress}
          onChange={(e) => handleFallbackChange(e.target.value)}
          placeholder="Street name, ward, landmark, or locality"
          className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-xs font-medium text-slate-600">
          {confirmed
            ? "Location confirmed for submission."
            : "Confirm the pinned location before submitting."}
        </span>
        <button
          type="button"
          onClick={handleConfirmLocation}
          className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
            confirmed
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-[#0F4C81] text-white border-[#0F4C81] hover:bg-[#0B3A63]"
          }`}
        >
          {confirmed ? "Location Confirmed" : "Confirm Location"}
        </button>
      </div>
    </div>
  );
}