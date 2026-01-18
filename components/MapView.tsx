
import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import * as d3 from 'd3';
import { Route, MapStyle } from '../types';
import { TILE_PROVIDERS, NINE_DASH_LINE } from '../constants';

interface MapViewProps {
  routes: Route[];
  mapStyle: MapStyle;
  selectedRouteId: string | null;
  onSelectRoute: (id: string | null) => void;
}

const MapView: React.FC<MapViewProps> = ({ 
  routes, 
  mapStyle, 
  selectedRouteId, 
  onSelectRoute 
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [25, 115], // Focused on East Asia/South China Sea
      zoom: 4,
      zoomControl: false,
      attributionControl: false
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    tileLayerRef.current = L.tileLayer(TILE_PROVIDERS[mapStyle].url, {
      attribution: TILE_PROVIDERS[mapStyle].attribution
    }).addTo(map);

    L.svg().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
    };
  }, []);

  useEffect(() => {
    if (mapRef.current && tileLayerRef.current) {
      tileLayerRef.current.setUrl(TILE_PROVIDERS[mapStyle].url);
    }
  }, [mapStyle]);

  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;
    const svg = d3.select(map.getPanes().overlayPane).select('svg');
    const g = svg.select('g');
    g.selectAll('*').remove();

    const update = () => {
      g.selectAll('*').remove();

      // --- Draw Static Map Overlays (Nine-Dash Line) ---
      const dashG = g.append('g').attr('class', 'dash-line-overlay');
      const dashColor = mapStyle === 'dark' ? '#94a3b8' : '#475569';
      
      NINE_DASH_LINE.forEach(segment => {
        const p1 = map.latLngToLayerPoint([segment[0][0], segment[0][1]]);
        const p2 = map.latLngToLayerPoint([segment[1][0], segment[1][1]]);
        
        dashG.append('line')
          .attr('x1', p1.x)
          .attr('y1', p1.y)
          .attr('x2', p2.x)
          .attr('y2', p2.y)
          .attr('stroke', dashColor)
          .attr('stroke-width', 2)
          .attr('stroke-dasharray', '5,3')
          .attr('stroke-opacity', 0.8)
          .style('pointer-events', 'none');
      });

      // --- Draw Dynamic Routes ---
      routes.forEach(route => {
        const originPoint = map.latLngToLayerPoint([route.origin.lat, route.origin.lng]);
        const isSelected = selectedRouteId === route.id;

        route.destinations.forEach((dest) => {
          const destPoint = map.latLngToLayerPoint([dest.lat, dest.lng]);
          
          let pathData = '';
          if (!route.style.curved) {
            pathData = `M${originPoint.x},${originPoint.y} L${destPoint.x},${destPoint.y}`;
          } else {
            const midX = (originPoint.x + destPoint.x) / 2;
            const midY = (originPoint.y + destPoint.y) / 2;
            const dx = destPoint.x - originPoint.x;
            const dy = destPoint.y - originPoint.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const offset = dist * 0.15;
            const cpX = midX - dy * (offset / dist);
            const cpY = midY + dx * (offset / dist);
            pathData = `M${originPoint.x},${originPoint.y} Q${cpX},${cpY} ${destPoint.x},${destPoint.y}`;
          }

          const path = g.append('path')
            .attr('d', pathData)
            .attr('fill', 'none')
            .attr('stroke', isSelected ? '#fff' : route.style.color)
            .attr('stroke-width', isSelected ? route.style.width + 2 : route.style.width)
            .attr('stroke-opacity', isSelected ? 1 : route.style.opacity)
            .attr('class', 'route-path transition-all duration-300')
            .style('cursor', 'pointer')
            .on('click', (e) => {
              e.stopPropagation();
              onSelectRoute(route.id);
            });

          if (route.style.arrowMode) {
             const pathNode = path.node() as SVGPathElement;
             const totalLength = pathNode.getTotalLength();
             [0.3, 0.6, 0.9].forEach(percent => {
                const point = pathNode.getPointAtLength(totalLength * percent);
                const prevPoint = pathNode.getPointAtLength(Math.max(0, totalLength * percent - 1));
                const angle = Math.atan2(point.y - prevPoint.y, point.x - prevPoint.x) * 180 / Math.PI;
                
                const drawArrow = (direction: 'forward' | 'reverse') => {
                  const arrowPath = direction === 'forward' ? 'M-4,-4 L4,0 L-4,4' : 'M4,-4 L-4,0 L4,4';
                  g.append('path')
                    .attr('d', arrowPath)
                    .attr('fill', isSelected ? '#fff' : route.style.color)
                    .attr('transform', `translate(${point.x},${point.y}) rotate(${angle})`)
                    .style('pointer-events', 'none');
                };

                if (route.style.arrowDirection === 'forward' || route.style.arrowDirection === 'both') {
                  drawArrow('forward');
                }
                if (route.style.arrowDirection === 'reverse' || route.style.arrowDirection === 'both') {
                  drawArrow('reverse');
                }
             });
          }

          if (route.style.animated) {
            const particle = g.append('circle')
              .attr('r', isSelected ? route.style.width * 2.5 : route.style.width * 1.8)
              .attr('fill', '#fff')
              .style('filter', 'drop-shadow(0 0 6px rgba(255,255,255,0.9))');

            const animate = () => {
              const pathNode = path.node() as SVGPathElement;
              if (!pathNode) return;
              const totalLength = pathNode.getTotalLength();
              const isForward = route.style.animationDirection === 'forward';
              
              particle
                .transition()
                .duration(4000 + Math.random() * 2000)
                .ease(d3.easeLinear)
                .attrTween('transform', () => {
                  return (t) => {
                    const pos = isForward ? t : (1 - t);
                    const p = pathNode.getPointAtLength(pos * totalLength);
                    return `translate(${p.x},${p.y})`;
                  };
                })
                .on('end', animate);
            };
            animate();
          }

          // Destination city dot
          g.append('circle')
            .attr('cx', destPoint.x)
            .attr('cy', destPoint.y)
            .attr('r', isSelected ? 4 : 3)
            .attr('fill', isSelected ? '#fff' : route.style.color)
            .attr('stroke', '#fff')
            .attr('stroke-width', 1);

          if (dest.name) {
             const labelGroup = g.append('g')
               .attr('transform', `translate(${destPoint.x}, ${destPoint.y - 10})`)
               .style('pointer-events', 'none');

             labelGroup.append('text')
               .text(dest.name)
               .attr('text-anchor', 'middle')
               .attr('class', 'text-[9px] font-black uppercase tracking-tighter')
               .attr('fill', 'none')
               .attr('stroke', '#000')
               .attr('stroke-width', 3)
               .attr('stroke-opacity', 0.6)
               .style('font-family', 'sans-serif');

             labelGroup.append('text')
               .text(dest.name)
               .attr('text-anchor', 'middle')
               .attr('class', 'text-[9px] font-black uppercase tracking-tighter')
               .attr('fill', isSelected ? '#fff' : '#cbd5e1')
               .style('font-family', 'sans-serif');
          }
        });

        // Origin city dot
        g.append('circle')
          .attr('cx', originPoint.x)
          .attr('cy', originPoint.y)
          .attr('r', isSelected ? 6 : 5)
          .attr('fill', isSelected ? '#fff' : route.style.color)
          .attr('stroke', '#fff')
          .attr('stroke-width', 2)
          .style('cursor', 'pointer')
          .on('click', (e) => {
            e.stopPropagation();
            onSelectRoute(route.id);
          });

        if (route.origin.name) {
           const hubLabelGroup = g.append('g')
             .attr('transform', `translate(${originPoint.x}, ${originPoint.y - 14})`)
             .style('pointer-events', 'none');

           hubLabelGroup.append('text')
             .text(route.origin.name)
             .attr('text-anchor', 'middle')
             .attr('class', 'text-[10px] font-black uppercase tracking-widest')
             .attr('fill', 'none')
             .attr('stroke', '#000')
             .attr('stroke-width', 4)
             .attr('stroke-opacity', 0.6)
             .style('font-family', 'sans-serif');

           hubLabelGroup.append('text')
             .text(route.origin.name)
             .attr('text-anchor', 'middle')
             .attr('class', 'text-[10px] font-black uppercase tracking-widest')
             .attr('fill', isSelected ? '#fff' : route.style.color)
             .style('font-family', 'sans-serif');
        }
      });
    };

    map.on('zoom move', update);
    update();

    return () => {
      map.off('zoom move', update);
    };
  }, [routes, selectedRouteId, mapStyle]);

  return (
    <div 
      ref={mapContainerRef} 
      className="w-full h-full z-0 outline-none" 
      onClick={() => onSelectRoute(null)} 
    />
  );
};

export default MapView;
