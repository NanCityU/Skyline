
import React, { useState, useEffect } from 'react';
import { Route, MapStyle } from '../types';
import { Plus, Trash2, Layers, Activity, MapPin, Send, Loader2, Edit3, ArrowRightLeft, Target, Navigation, MoveRight, Palette, Check, ArrowLeftRight, Wind, Pipette, Maximize2 } from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";

interface ControlPanelProps {
  activeTab: 'routes' | 'settings';
  routes: Route[];
  onAddRoute: (route: Route) => void;
  onDeleteRoute: (id: string) => void;
  onUpdateStyle: (id: string, style: Partial<Route['style']>) => void;
  mapStyle: MapStyle;
  setMapStyle: (style: MapStyle) => void;
  selectedRouteId: string | null;
  onSelectRoute: (id: string | null) => void;
}

const COLOR_PRESETS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#ffffff'
];

const THICKNESS_LEVELS = [
  { label: '1px', value: 1 },
  { label: '2px', value: 2 },
  { label: '3px', value: 3 },
  { label: '4px', value: 4 }
];

const ControlPanel: React.FC<ControlPanelProps> = ({
  activeTab,
  routes,
  onAddRoute,
  onDeleteRoute,
  onUpdateStyle,
  mapStyle,
  setMapStyle,
  selectedRouteId,
  onSelectRoute
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  
  const [form, setForm] = useState({
    hubCity: '',
    radialCities: ''
  });

  useEffect(() => {
    if (editingId) {
      const routeToEdit = routes.find(r => r.id === editingId);
      if (routeToEdit) {
        setForm({
          hubCity: routeToEdit.origin.name || '',
          radialCities: routeToEdit.destinations.map(d => d.name).join(', ')
        });
        setIsAdding(true);
      }
    }
  }, [editingId, routes]);

  const resolveCoordinates = async () => {
    setIsResolving(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Resolve coordinates for these locations:
      Hub (Origin): "${form.hubCity}"
      Radial Locations (Destinations): "${form.radialCities}"
      Return a JSON object with 'hub' (name, lat, lng) and 'radials' (array of {name, lat, lng}).`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hub: {
                type: Type.OBJECT,
                properties: { name: { type: Type.STRING }, lat: { type: Type.NUMBER }, lng: { type: Type.NUMBER } },
                required: ['name', 'lat', 'lng']
              },
              radials: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { name: { type: Type.STRING }, lat: { type: Type.NUMBER }, lng: { type: Type.NUMBER } },
                  required: ['name', 'lat', 'lng']
                }
              }
            },
            required: ['hub', 'radials']
          }
        }
      });

      const result = JSON.parse(response.text.trim());
      
      const newRoute: Route = {
        id: editingId || `r-${Date.now()}`,
        groupId: 'default',
        origin: result.hub,
        destinations: result.radials,
        style: editingId ? routes.find(r => r.id === editingId)!.style : {
          color: '#3b82f6',
          width: 2,
          opacity: 0.8,
          curved: true,
          animated: true,
          arrowMode: true,
          arrowDirection: 'forward',
          animationDirection: 'forward'
        },
        metadata: {
          description: `Radiation from ${result.hub.name}`
        }
      };

      if (editingId) onDeleteRoute(editingId);
      onAddRoute(newRoute);
      cancelEdit();
    } catch (error) {
      console.error("Geocoding failed:", error);
      alert("Failed to resolve city names. Try again.");
    } finally {
      setIsResolving(false);
    }
  };

  const cancelEdit = () => {
    setIsAdding(false);
    setEditingId(null);
    setForm({ hubCity: '', radialCities: '' });
  };

  const startEdit = (e: React.MouseEvent, route: Route) => {
    e.stopPropagation();
    setEditingId(route.id);
  };

  const handleArrowDirectionChange = (id: string, dir: 'forward' | 'reverse' | 'both') => {
    const update: Partial<Route['style']> = { arrowDirection: dir };
    if (dir === 'forward') update.animationDirection = 'forward';
    if (dir === 'reverse') update.animationDirection = 'reverse';
    onUpdateStyle(id, update);
  };

  if (activeTab === 'routes') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">Active Networks</h2>
          <button 
            onClick={() => isAdding ? cancelEdit() : setIsAdding(true)}
            className={`p-2 rounded-lg transition-all shadow-lg ${isAdding ? 'bg-red-500/20 text-red-400' : 'bg-blue-600 hover:bg-blue-500 shadow-blue-500/20'}`}
          >
            {isAdding ? <Plus size={16} className="rotate-45" /> : <Plus size={16} />}
          </button>
        </div>

        {isAdding && (
          <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 space-y-4 shadow-inner animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-blue-500" />
                <h3 className="text-[11px] font-black text-gray-400 uppercase tracking-tighter">
                  {editingId ? 'Update Connection' : 'AI Geocoder'}
                </h3>
              </div>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-[9px] uppercase font-black text-gray-600 tracking-widest flex items-center gap-1">
                <Target size={10} /> Origin Hub
              </label>
              <input 
                placeholder="City Name" 
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-sm focus:ring-1 ring-blue-500/50 outline-none placeholder:text-gray-700 text-white"
                value={form.hubCity}
                onChange={e => setForm({...form, hubCity: e.target.value})}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[9px] uppercase font-black text-gray-600 tracking-widest flex items-center gap-1">
                <ArrowRightLeft size={10} /> Destinations
              </label>
              <textarea 
                placeholder="List cities separated by commas" 
                rows={3}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-sm focus:ring-1 ring-blue-500/50 outline-none resize-none placeholder:text-gray-700 text-white"
                value={form.radialCities}
                onChange={e => setForm({...form, radialCities: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
               <button onClick={cancelEdit} className="py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-gray-500 hover:bg-gray-700 transition-colors">Cancel</button>
               <button onClick={resolveCoordinates} disabled={isResolving} className="py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-blue-600 text-white shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 hover:bg-blue-500 transition-all active:scale-[0.98]">
                {isResolving ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Map it
               </button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {routes.length === 0 && !isAdding && (
            <div className="py-12 text-center border border-dashed border-gray-800 rounded-2xl opacity-40">
               <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">No routes active</p>
            </div>
          )}
          {routes.map(route => {
            const isSelected = selectedRouteId === route.id;
            return (
              <div 
                key={route.id}
                onClick={() => onSelectRoute(route.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer group relative overflow-hidden ${
                  isSelected ? 'bg-blue-600/10 border-blue-500/50 ring-1 ring-blue-500/20' : 'bg-gray-800/40 border-gray-800 hover:border-gray-700'
                }`}
              >
                <div className="flex items-start justify-between relative z-10">
                  <div className="space-y-1.5 overflow-hidden">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.3)]" style={{ backgroundColor: route.style.color }}></div>
                      <span className="text-xs font-black text-gray-200 uppercase truncate tracking-tight">
                        {route.origin.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                       <div className="text-[8px] px-1.5 py-0.5 rounded font-black uppercase tracking-tighter bg-blue-500/20 text-blue-400">
                          {route.style.arrowDirection}
                       </div>
                       <div className="text-[10px] text-gray-600 font-bold">
                          {route.destinations.length} spokes
                       </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => startEdit(e, route)} className="p-1.5 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"><Edit3 size={14} /></button>
                    <button onClick={(e) => { e.stopPropagation(); onDeleteRoute(route.id); }} className="p-1.5 text-gray-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>

                {isSelected && (
                  <div className="mt-4 pt-4 border-t border-gray-700/50 space-y-6 animate-in fade-in slide-in-from-top-1 duration-300">
                     {/* Appearance Settings */}
                     <div className="space-y-4">
                        <div className="space-y-3">
                           <label className="text-[9px] uppercase text-gray-600 font-black tracking-widest flex items-center justify-between">
                              <div className="flex items-center gap-1"><Palette size={10} /> Network Color</div>
                              <span className="text-gray-400">{route.style.color}</span>
                           </label>
                           <div className="flex flex-wrap gap-2 items-center">
                              {COLOR_PRESETS.map(c => (
                                <button
                                   key={c}
                                   onClick={(e) => { e.stopPropagation(); onUpdateStyle(route.id, { color: c }); }}
                                   className={`w-6 h-6 rounded-full border border-white/10 transition-transform flex items-center justify-center ${route.style.color === c ? 'scale-110 ring-2 ring-blue-500 ring-offset-2 ring-offset-gray-900' : 'hover:scale-105'}`}
                                   style={{ backgroundColor: c }}
                                >
                                  {route.style.color === c && <Check size={12} className={c === '#ffffff' ? 'text-black' : 'text-white'} />}
                                </button>
                              ))}
                              {/* Custom Color Wheel Trigger */}
                              <div className="relative flex items-center ml-1 group/custom">
                                 <div 
                                   className={`w-8 h-8 rounded-lg border-2 border-dashed flex items-center justify-center transition-all ${!COLOR_PRESETS.includes(route.style.color) ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 hover:border-gray-600 bg-gray-900'}`}
                                   style={{ color: !COLOR_PRESETS.includes(route.style.color) ? route.style.color : 'inherit' }}
                                 >
                                    <Pipette size={14} className={!COLOR_PRESETS.includes(route.style.color) ? '' : 'text-gray-600'} />
                                 </div>
                                 <input 
                                   type="color" 
                                   value={route.style.color}
                                   onChange={(e) => onUpdateStyle(route.id, { color: e.target.value })}
                                   className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                 />
                                 <div className="absolute left-10 hidden group-hover/custom:block whitespace-nowrap bg-gray-800 text-[8px] font-black uppercase py-1 px-2 rounded border border-gray-700 z-50">Custom Palette</div>
                              </div>
                           </div>
                        </div>

                        {/* Thickness Control - 4 Levels Fixed to 1px, 2px, 3px, 4px */}
                        <div className="space-y-3">
                           <label className="text-[9px] uppercase text-gray-600 font-black tracking-widest flex items-center justify-between">
                              <div className="flex items-center gap-1"><Maximize2 size={10} /> Line Thickness</div>
                              <span className="text-gray-400 font-mono">{route.style.width}px</span>
                           </label>
                           <div className="flex bg-gray-950 rounded-lg p-1 w-full gap-1">
                              {THICKNESS_LEVELS.map(level => {
                                 const active = route.style.width === level.value;
                                 return (
                                   <button
                                     key={level.value}
                                     onClick={(e) => { e.stopPropagation(); onUpdateStyle(route.id, { width: level.value }); }}
                                     className={`flex-1 py-1.5 rounded-md text-[9px] font-black uppercase transition-all ${active ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-800'}`}
                                   >
                                     {level.label}
                                   </button>
                                 );
                              })}
                           </div>
                        </div>

                        <div className="flex gap-2">
                          <button 
                             onClick={(e) => { e.stopPropagation(); onUpdateStyle(route.id, { curved: !route.style.curved }); }}
                             className={`flex-1 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border transition-all flex items-center justify-center gap-2 ${route.style.curved ? 'bg-gray-700 border-blue-500/50 text-blue-400' : 'bg-gray-800 border-gray-700 text-gray-500'}`}
                           >
                              <Navigation size={12} /> {route.style.curved ? 'Curved' : 'Straight'}
                          </button>
                        </div>
                     </div>

                     {/* Flow & Direction Module */}
                     <div className="bg-gray-900/40 p-3 rounded-xl border border-gray-700/50 space-y-4">
                        <div className="flex items-center justify-between">
                           <label className="text-[9px] uppercase text-gray-400 font-black tracking-widest flex items-center gap-1">
                              <Wind size={10} /> Dynamic Flow
                           </label>
                           <div className="flex gap-2">
                              <button 
                                onClick={(e) => { e.stopPropagation(); onUpdateStyle(route.id, { arrowMode: !route.style.arrowMode }); }}
                                className={`p-1.5 rounded-md border transition-all ${route.style.arrowMode ? 'bg-blue-600 border-blue-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-500'}`}
                                title="Toggle Arrows"
                              >
                                 <MoveRight size={12} />
                              </button>
                              <button 
                                onClick={(e) => { e.stopPropagation(); onUpdateStyle(route.id, { animated: !route.style.animated }); }}
                                className={`p-1.5 rounded-md border transition-all ${route.style.animated ? 'bg-blue-600 border-blue-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-500'}`}
                                title="Toggle Animation"
                              >
                                 <Activity size={12} />
                              </button>
                           </div>
                        </div>

                        <div className="flex bg-gray-950 rounded-lg p-1 w-full gap-1">
                           {(['forward', 'reverse', 'both'] as const).map(dir => {
                              const active = route.style.arrowDirection === dir;
                              return (
                                <button
                                  key={dir}
                                  onClick={(e) => { e.stopPropagation(); handleArrowDirectionChange(route.id, dir); }}
                                  className={`flex-1 py-2 rounded-md text-[9px] font-black uppercase transition-all flex flex-col items-center gap-1 ${active ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-600 hover:text-gray-400 hover:bg-gray-800'}`}
                                >
                                  <span className="opacity-70">
                                    {dir === 'forward' && <ArrowRightLeft size={10} className="rotate-45" />}
                                    {dir === 'reverse' && <ArrowRightLeft size={10} className="-rotate-[135deg]" />}
                                    {dir === 'both' && <ArrowLeftRight size={10} />}
                                  </span>
                                  {dir}
                                </button>
                              );
                           })}
                        </div>
                     </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] flex items-center gap-2"><Layers size={14} /> Global View</h2>
        <div className="grid grid-cols-2 gap-2">
          {(['dark', 'light', 'satellite', 'terrain'] as MapStyle[]).map(style => (
            <button
              key={style}
              onClick={() => setMapStyle(style)}
              className={`p-4 rounded-xl border text-[11px] font-black uppercase tracking-widest transition-all ${
                mapStyle === style ? 'bg-blue-600 border-blue-500 shadow-lg shadow-blue-500/20 text-white' : 'bg-gray-800 border-gray-800 text-gray-500 hover:border-gray-700'
              }`}
            >
              {style}
            </button>
          ))}
        </div>
      </div>
      <div className="p-5 bg-blue-600/10 border border-blue-500/20 rounded-2xl space-y-3 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-3 opacity-10">
           <Palette size={40} className="text-blue-500" />
        </div>
        <div className="flex items-center gap-2 text-blue-500">
           <Pipette size={16} /> 
           <span className="text-[11px] font-black uppercase tracking-widest">Network Tips</span>
        </div>
        <ul className="text-[10px] text-blue-300/80 leading-relaxed relative z-10 font-bold space-y-2">
          <li>• Labels are now shown globally for all active routes.</li>
          <li>• Use the custom color picker for precise hex code matching.</li>
          <li>• Choose from 4 fixed thickness levels (1px - 4px).</li>
          <li>• Particle flow automatically tracks arrow direction.</li>
        </ul>
      </div>
    </div>
  );
};

export default ControlPanel;
