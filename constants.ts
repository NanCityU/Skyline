
import { TileProvider, MapStyle } from './types';

export const TILE_PROVIDERS: Record<MapStyle, TileProvider> = {
  dark: {
    name: 'Dark Matter',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  },
  light: {
    name: 'Positron',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  },
  satellite: {
    name: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
  },
  terrain: {
    name: 'Terrain',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
  }
};

/**
 * Geographic coordinates for the Ten-Dash Line segments.
 * Removed the segment east of Hainan. Terminates near Sanya.
 */
export const NINE_DASH_LINE: [number, number][][] = [
  [[25.5, 123.8], [23.5, 123.2]], // Segment 1: East of Taiwan
  [[21.2, 122.8], [19.8, 121.8]], // Segment 2: Bashi Channel area
  [[17.8, 120.2], [16.5, 119.8]], // Segment 3: Near Luzon
  [[13.0, 118.2], [11.8, 117.8]], // Segment 4: Near Palawan
  [[8.5, 116.8], [7.2, 115.8]],   // Segment 5: Spratly Islands South
  [[4.0, 112.5], [4.0, 109.5]],   // Segment 6: Southernmost (James Shoal)
  [[6.8, 108.5], [7.8, 107.5]],   // Segment 7: Near Natuna / Vietnam South
  [[12.5, 109.5], [14.0, 110.0]], // Segment 8: Central Vietnam Coast
  [[17.5, 108.8], [18.2, 109.5]]  // Segment 9: Terminating near Sanya (Southern tip of Hainan)
];

export const INITIAL_ROUTES = [
  {
    id: 'r1',
    groupId: 'default',
    origin: { lat: 39.9042, lng: 116.4074, name: 'Beijing' },
    destinations: [
      { lat: 34.0522, lng: -118.2437, name: 'Los Angeles' },
      { lat: 48.8566, lng: 2.3522, name: 'Paris' },
      { lat: -33.8688, lng: 151.2093, name: 'Sydney' }
    ],
    style: {
      color: '#3b82f6',
      width: 2,
      opacity: 0.8,
      curved: true,
      animated: true,
      arrowMode: true,
      arrowDirection: 'forward' as const,
      animationDirection: 'forward' as const
    },
    metadata: { description: 'Global Strategic Hub' }
  }
];
