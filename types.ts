
export interface Coordinate {
  lat: number;
  lng: number;
  name?: string;
}

export interface RouteStyle {
  color: string;
  width: number;
  opacity: number;
  curved: boolean;
  animated: boolean;
  arrowMode: boolean;
  arrowDirection: 'forward' | 'reverse' | 'both';
  animationDirection: 'forward' | 'reverse';
}

export interface Route {
  id: string;
  origin: Coordinate;
  destinations: Coordinate[];
  style: RouteStyle;
  metadata: {
    distance?: number;
    time?: string;
    description?: string;
  };
  groupId: string;
}

export interface RouteGroup {
  id: string;
  name: string;
  visible: boolean;
  color: string;
}

export type MapStyle = 'dark' | 'light' | 'satellite' | 'terrain';

export interface TileProvider {
  name: string;
  url: string;
  attribution: string;
}