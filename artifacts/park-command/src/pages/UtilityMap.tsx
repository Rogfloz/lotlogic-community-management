import { useState } from "react";
import { useListUtilityPins, useListParks, useCreateUtilityPin, useDeleteUtilityPin } from "@workspace/api-client-react";
import { PageHeader } from "../components/Layout";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { SlidersHorizontal, Plus, Trash2, MapPin, ChevronLeft, ChevronRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const PIN_TYPES = [
  { value: "water_shutoff",    label: "Water Shutoff",    color: "#2563eb", emoji: "💧" },
  { value: "main_shutoff",     label: "Main Shutoff",     color: "#1d4ed8", emoji: "🚰" },
  { value: "electric_pedestal",label: "Electric Pedestal",color: "#d97706", emoji: "⚡" },
  { value: "gas_riser",        label: "Gas Riser",        color: "#f59e0b", emoji: "🔥" },
  { value: "fire_hydrant",     label: "Fire Hydrant",     color: "#dc2626", emoji: "🚒" },
  { value: "clean_out",        label: "Sewer Cleanout",   color: "#7c3aed", emoji: "🔧" },
  { value: "sewer_line",       label: "Sewer Line",       color: "#6d28d9", emoji: "🔩" },
  { value: "trail",            label: "Utility Trail",    color: "#059669", emoji: "🌲" },
  { value: "other",            label: "Other",            color: "#6b7280", emoji: "📍" },
];

function makeIcon(color: string, emoji: string) {
  return L.divIcon({
    className: "",
    html: `<div style="
      background:${color};width:32px;height:32px;border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);border:2px solid white;
      box-shadow:0 2px 6px rgba(0,0,0,.4);
      display:flex;align-items:center;justify-content:center;">
      <span style="transform:rotate(45deg);font-size:13px;line-height:1;">${emoji}</span>
    </div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -34],
  });
}

function AddPinListener({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({ click(e) { onMapClick(e.latlng.lat, e.latlng.lng); } });
  return null;
}

export default function UtilityMap() {
  const queryClient = useQueryClient();
  const { data: pins = [] } = useListUtilityPins();
  const { data: parks = [] } = useListParks();
  const createPin = useCreateUtilityPin();
  const deletePin = useDeleteUtilityPin();

  const [activeTypes, setActiveTypes] = useState<Set<string>>(new Set(PIN_TYPES.map(t => t.value)));
  const [panelOpen, setPanelOpen] = useState(false);
  const [addMode, setAddMode] = useState(false);
  const [newPin, setNewPin] = useState<{ lat: number; lng: number } | null>(null);
  const [form, setForm] = useState({ parkId: "", type: "water_shutoff", label: "", description: "" });

  const toggleType = (type: string) => {
    setActiveTypes(prev => {
      const next = new Set(prev);
      next.has(type) ? next.delete(type) : next.add(type);
      return next;
    });
  };

  const visiblePins = pins.filter(p => activeTypes.has(p.type));

  const handleAddPin = async () => {
    if (!newPin || !form.label || !form.parkId) return;
    await createPin.mutateAsync({
      data: {
        parkId: Number(form.parkId),
        type: form.type as any,
        label: form.label,
        description: form.description || undefined,
        latitude: newPin.lat,
        longitude: newPin.lng,
      }
    });
    queryClient.invalidateQueries({ queryKey: ["listUtilityPins"] });
    setNewPin(null);
    setForm({ parkId: "", type: "water_shutoff", label: "", description: "" });
    setAddMode(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this pin?")) return;
    await deletePin.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: ["listUtilityPins"] });
  };

  // Correct coordinates: 1800 S Graham Rd, Saginaw County, MI
  const MAP_CENTER: [number, number] = [43.3990, -84.1310];
  const MAP_ZOOM = 16;

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)]">
      <div className="flex items-center justify-between mb-4">
        <PageHeader
          title="Infrastructure Map"
          description="GPS-pinned utility locations for Kris Kay Park & Edgewood Village."
        />
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPanelOpen(o => !o)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
              panelOpen
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-foreground border-border hover:border-primary/50"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {panelOpen ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => { setAddMode(!addMode); setNewPin(null); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              addMode
                ? "bg-destructive text-destructive-foreground"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            }`}
          >
            <Plus className="w-4 h-4" />
            {addMode ? "Cancel" : "Add Pin"}
          </button>
        </div>
      </div>

      {addMode && (
        <div className="mb-3 p-3 bg-primary/10 border border-primary/30 rounded-lg text-sm text-primary font-medium">
          {newPin
            ? `📍 Pinned at ${newPin.lat.toFixed(5)}, ${newPin.lng.toFixed(5)} — fill in details in the panel and save`
            : "Click anywhere on the map to drop a pin"}
        </div>
      )}

      <div className="relative flex-1 min-h-0">
        {/* Full-width map */}
        <div className="absolute inset-0 rounded-xl overflow-hidden border border-border shadow-sm" style={{ zIndex: 0 }}>
          <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} className="w-full h-full" style={{ minHeight: 400 }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <AddPinListener onMapClick={(lat, lng) => { if (addMode) setNewPin({ lat, lng }); }} />

            {visiblePins.map(pin => {
              const meta = PIN_TYPES.find(t => t.value === pin.type) ?? PIN_TYPES[PIN_TYPES.length - 1];
              const park = parks.find(p => p.id === pin.parkId);
              return (
                <Marker key={pin.id} position={[pin.latitude, pin.longitude]} icon={makeIcon(meta.color, meta.emoji)}>
                  <Popup>
                    <div className="font-sans min-w-[200px]">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span>{meta.emoji}</span>
                        <span className="font-bold text-sm">{pin.label}</span>
                      </div>
                      <div className="text-xs text-gray-500 capitalize mb-1">{meta.label}</div>
                      {park && <div className="text-xs text-gray-500 mb-2">{park.name}</div>}
                      {pin.description && <p className="text-xs text-gray-700 mb-2">{pin.description}</p>}
                      <div className="text-[10px] text-gray-400 mb-2">{pin.latitude.toFixed(5)}, {pin.longitude.toFixed(5)}</div>
                      <button onClick={() => handleDelete(pin.id)} className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700">
                        <Trash2 className="w-3 h-3" /> Remove pin
                      </button>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {newPin && (
              <Marker position={[newPin.lat, newPin.lng]} icon={makeIcon("#6b7280", "📍")}>
                <Popup><div className="text-xs font-medium text-gray-700">New pin location</div></Popup>
              </Marker>
            )}
          </MapContainer>
        </div>

        {/* Slide-out filter panel — overlays the map */}
        <div
          className={`absolute top-0 right-0 h-full w-72 transition-transform duration-300 ease-in-out ${
            panelOpen ? "translate-x-0" : "translate-x-full"
          }`}
          style={{ zIndex: 10 }}
        >
          <div className="h-full bg-card/95 backdrop-blur-sm border-l border-border shadow-2xl flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-primary" /> Filter by Type
              </h3>
              <button onClick={() => setPanelOpen(false)} className="text-muted-foreground hover:text-foreground">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 flex-1">
              <div className="space-y-0.5">
                {PIN_TYPES.map(t => {
                  const count = pins.filter(p => p.type === t.value).length;
                  return (
                    <label key={t.value} className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-muted cursor-pointer">
                      <input type="checkbox" checked={activeTypes.has(t.value)} onChange={() => toggleType(t.value)} className="rounded" />
                      <span className="text-base leading-none">{t.emoji}</span>
                      <span className="text-sm flex-1">{t.label}</span>
                      {count > 0 && (
                        <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full text-white" style={{ background: t.color }}>
                          {count}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
              <div className="mt-3 pt-3 border-t border-border flex gap-3">
                <button onClick={() => setActiveTypes(new Set(PIN_TYPES.map(t => t.value)))} className="text-xs text-primary hover:underline">Show all</button>
                <span className="text-muted-foreground text-xs">·</span>
                <button onClick={() => setActiveTypes(new Set())} className="text-xs text-muted-foreground hover:underline">Hide all</button>
              </div>
            </div>

            {/* Add pin form (shown when add mode + pin placed) */}
            {addMode && newPin && (
              <div className="p-4 border-t border-border shrink-0">
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" /> New Pin Details
                </h3>
                <div className="space-y-2">
                  <select value={form.parkId} onChange={e => setForm(f => ({ ...f, parkId: e.target.value }))} className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-background">
                    <option value="">Select park…</option>
                    {parks.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-background">
                    {PIN_TYPES.map(t => <option key={t.value} value={t.value}>{t.emoji} {t.label}</option>)}
                  </select>
                  <input placeholder="Label (required)" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-background" />
                  <textarea placeholder="Description (optional)" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-background resize-none" rows={2} />
                  <button onClick={handleAddPin} disabled={!form.label || !form.parkId || createPin.isPending} className="w-full bg-primary text-primary-foreground text-sm font-medium py-2 rounded-lg disabled:opacity-50">
                    {createPin.isPending ? "Saving…" : "Save Pin"}
                  </button>
                </div>
              </div>
            )}

            <div className="p-4 border-t border-border shrink-0">
              <div className="text-xs text-muted-foreground font-medium mb-1">{visiblePins.length} of {pins.length} pins visible</div>
              {parks.map(park => (
                <div key={park.id} className="flex justify-between text-xs mt-1">
                  <span className="text-muted-foreground truncate">{park.name}</span>
                  <span className="font-medium">{pins.filter(p => p.parkId === park.id).length} pins</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
