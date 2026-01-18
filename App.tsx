
import React, { useState, useCallback } from 'react';
import MapView from './components/MapView';
import ControlPanel from './components/ControlPanel';
import { Route, MapStyle } from './types';
import { INITIAL_ROUTES } from './constants';
import { Plane, List, Map as MapIcon, ChevronRight, ChevronLeft } from 'lucide-react';

const App: React.FC = () => {
  const [routes, setRoutes] = useState<Route[]>(INITIAL_ROUTES);
  const [mapStyle, setMapStyle] = useState<MapStyle>('dark');
  const [activeTab, setActiveTab] = useState<'routes' | 'settings'>('routes');
  const [panelOpen, setPanelOpen] = useState(true);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  const addRoute = useCallback((newRoute: Route) => {
    setRoutes(prev => [...prev, newRoute]);
  }, []);

  const deleteRoute = useCallback((id: string) => {
    setRoutes(prev => prev.filter(r => r.id !== id));
    if (selectedRouteId === id) setSelectedRouteId(null);
  }, [selectedRouteId]);

  const updateRouteStyle = useCallback((id: string, styleUpdate: Partial<Route['style']>) => {
    setRoutes(prev => prev.map(r => r.id === id ? { ...r, style: { ...r.style, ...styleUpdate } } : r));
  }, []);

  return (
    <div className="flex h-screen w-full bg-gray-950 text-gray-100 overflow-hidden relative">
      {/* Sidebar / Control Panel */}
      <div 
        className={`absolute lg:relative z-[2000] h-full transition-all duration-300 ease-in-out bg-gray-900 border-r border-gray-800 flex flex-col shadow-2xl ${
          panelOpen ? 'w-80 translate-x-0' : 'w-0 -translate-x-full lg:translate-x-0 lg:w-0'
        }`}
      >
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-500/20">
              <Plane className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-bold text-lg tracking-tight bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">SkyPath Pro</h1>
          </div>
          <button 
            onClick={() => setPanelOpen(false)}
            className="lg:hidden p-1 hover:bg-gray-800 rounded transition-colors"
          >
            <ChevronLeft />
          </button>
        </div>

        <div className="flex border-b border-gray-800">
          <button 
            onClick={() => setActiveTab('routes')}
            className={`flex-1 py-3 text-xs uppercase tracking-widest font-bold border-b-2 transition-all ${activeTab === 'routes' ? 'border-blue-500 text-blue-500 bg-blue-500/5' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
          >
            Routes
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-3 text-xs uppercase tracking-widest font-bold border-b-2 transition-all ${activeTab === 'settings' ? 'border-blue-500 text-blue-500 bg-blue-500/5' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
          >
            Styles
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4">
          <ControlPanel 
            activeTab={activeTab}
            routes={routes}
            onAddRoute={addRoute}
            onDeleteRoute={deleteRoute}
            onUpdateStyle={updateRouteStyle}
            mapStyle={mapStyle}
            setMapStyle={setMapStyle}
            selectedRouteId={selectedRouteId}
            onSelectRoute={setSelectedRouteId}
          />
        </div>

        <div className="p-4 border-t border-gray-800 bg-gray-900/50">
          <p className="text-[10px] text-gray-600 text-center uppercase tracking-[0.2em] font-black">
            v2.0 Precision Network
          </p>
        </div>
      </div>

      {/* Panel Toggle Button (When Closed) */}
      {!panelOpen && (
        <button 
          onClick={() => setPanelOpen(true)}
          className="absolute top-4 left-4 z-[3000] p-3 bg-gray-900 border border-gray-800 rounded-xl shadow-xl hover:bg-gray-800 transition-all group"
        >
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-500" />
        </button>
      )}

      {/* Map View */}
      <div className="flex-1 relative">
        <MapView 
          routes={routes}
          mapStyle={mapStyle}
          selectedRouteId={selectedRouteId}
          onSelectRoute={setSelectedRouteId}
        />

        {/* Floating Quick Controls */}
        <div className="absolute bottom-6 right-6 z-[1000] flex flex-col gap-2">
          <div className="bg-gray-900/80 backdrop-blur-md border border-gray-800 rounded-xl p-2 shadow-2xl flex flex-col gap-1">
             <button 
              onClick={() => {
                const search = prompt('Enter city (e.g., London, Tokyo)');
                if (search) alert(`Search integrated with AI Geocoding. Use the "Routes" tab to add networks.`);
              }}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors text-gray-300" title="Quick Info">
               <MapIcon size={20} />
             </button>
             <button 
              onClick={() => {
                const json = JSON.stringify({ routes }, null, 2);
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'routes_export.json';
                a.click();
              }}
              className="p-2 hover:bg-gray-800 rounded-lg transition-colors text-gray-300" title="Export Data">
               <List size={20} />
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
