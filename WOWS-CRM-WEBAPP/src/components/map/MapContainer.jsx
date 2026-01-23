import React, { useEffect, useRef, useState, useCallback } from 'react';
import { MapContainer as LeafletMap, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import 'leaflet.markercluster';
import { LEAFLET_CONFIG, getMarkerColor } from '../../config/leafletConfig';
import { MapPin, RefreshCw } from 'lucide-react';

// Import Leaflet marker icons
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix Leaflet's default icon
let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

const containerStyle = {
    width: '100%',
    height: '100%',
};

// Component to handle map events and expose map instance
const MapEventHandler = ({ onBoundsChanged, setMapRef }) => {
    const map = useMap();

    useEffect(() => {
        if (setMapRef) {
            setMapRef(map);
        }
    }, [map, setMapRef]);

    useMapEvents({
        moveend: () => {
            if (onBoundsChanged) {
                const bounds = map.getBounds();
                onBoundsChanged(bounds);
            }
        },
        zoomend: () => {
            if (onBoundsChanged) {
                const bounds = map.getBounds();
                onBoundsChanged(bounds);
            }
        },
    });

    return null;
};

// Component to update map view when center changes
const MapViewController = ({ center }) => {
    const map = useMap();

    useEffect(() => {
        if (center) {
            map.setView([center.lat, center.lng], map.getZoom());
        }
    }, [center, map]);

    return null;
};

// Custom Markers with Clustering
const CustomMarkers = ({ customers, viewMode, onMarkerClick, onViewDetail, handleGetDirections }) => {
    const map = useMap();
    const clusterGroupRef = useRef(null);

    useEffect(() => {
        if (!map || viewMode !== 'cluster') return;

        // Clear existing markers
        if (clusterGroupRef.current) {
            map.removeLayer(clusterGroupRef.current);
        }

        // Create marker cluster group
        clusterGroupRef.current = L.markerClusterGroup({
            showCoverageOnHover: false,
            zoomToBoundsOnClick: true,
            spiderfyOnMaxZoom: true,
            removeOutsideVisibleBounds: true,
            animate: true,
            maxClusterRadius: 60,
            iconCreateFunction: function (cluster) {
                const count = cluster.getChildCount();
                let color = '#f59e0b'; // amber-500
                if (count > 100) color = '#92400e'; // amber-800
                else if (count > 50) color = '#b45309'; // amber-700
                else if (count > 10) color = '#d97706'; // amber-600

                return L.divIcon({
                    html: `
                        <div style="
                            background: ${color};
                            width: 40px;
                            height: 40px;
                            border-radius: 50%;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            color: white;
                            font-weight: bold;
                            font-size: 14px;
                            border: 3px solid rgba(255, 255, 255, 0.8);
                            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                        ">${count}</div>
                    `,
                    className: 'custom-cluster-icon',
                    iconSize: L.point(40, 40, true),
                });
            },
        });

        // Add markers to cluster group
        customers.forEach((customer) => {
            const lat = parseFloat(customer.LAT);
            const lng = parseFloat(customer.LONG);
            const color = getMarkerColor(customer);

            // Create custom icon
            const customIcon = L.divIcon({
                className: 'custom-marker-icon',
                html: `
                    <div style="
                        background-color: ${color};
                        width: 24px;
                        height: 24px;
                        border-radius: 50% 50% 50% 0;
                        transform: rotate(-45deg);
                        border: 2px solid white;
                        box-shadow: 0 2px 5px rgba(0,0,0,0.3);
                    ">
                        <div style="
                            width: 8px;
                            height: 8px;
                            background-color: white;
                            border-radius: 50%;
                            position: absolute;
                            top: 50%;
                            left: 50%;
                            transform: translate(-50%, -50%);
                        "></div>
                    </div>
                `,
                iconSize: [24, 24],
                iconAnchor: [12, 24],
                popupAnchor: [0, -24],
            });

            const marker = L.marker([lat, lng], { icon: customIcon });

            // Create popup DOM element
            const popupDiv = document.createElement('div');
            popupDiv.className = 'p-2';
            popupDiv.style.minWidth = '280px';
            popupDiv.style.maxWidth = '320px';
            popupDiv.innerHTML = `
                <div class="flex items-start gap-3 mb-3">
                    ${customer['HÌNH ẢNH'] ? `
                        <img src="${customer['HÌNH ẢNH']}" alt="${customer['TÊN CÔNG TY']}"
                            style="width: 56px; height: 56px; border-radius: 8px; object-fit: cover; border: 1px solid #e5e7eb;">
                    ` : ''}
                    <div style="flex: 1; min-width: 0;">
                        <h3 style="font-weight: bold; font-size: 16px; color: #111827; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                            ${customer['TÊN CÔNG TY']}
                        </h3>
                        ${customer['TÊN VIẾT TẮT'] ? `
                            <p style="font-size: 12px; color: #6b7280;">${customer['TÊN VIẾT TẮT']}</p>
                        ` : ''}
                    </div>
                </div>
                <div style="margin-bottom: 12px; font-size: 12px;">
                    ${customer['ĐỊA CHỈ CTY'] ? `
                        <div style="display: flex; gap: 8px; margin-bottom: 8px;">
                            <span style="color: #f59e0b;">📍</span>
                            <span style="color: #374151; line-height: 1.4;">${customer['ĐỊA CHỈ CTY']}</span>
                        </div>
                    ` : ''}
                    <div style="display: flex; align-items: center; gap: 16px;">
                        ${customer['ĐÁNH GIÁ TIỂM NĂNG'] ? `
                            <div style="display: flex; align-items: center; gap: 4px;">
                                <span style="color: #f59e0b;">⭐</span>
                                <span style="color: #374151;">${customer['ĐÁNH GIÁ TIỂM NĂNG']}</span>
                            </div>
                        ` : ''}
                        <span style="
                            padding: 2px 8px;
                            border-radius: 4px;
                            font-size: 12px;
                            font-weight: 500;
                            ${customer['CHỐT THÀNH KH'] === 'KH'
                                ? 'background-color: #d1fae5; color: #065f46;'
                                : 'background-color: #fef3c7; color: #92400e;'}
                        ">
                            ${customer['CHỐT THÀNH KH'] === 'KH' ? 'Khách hàng' : 'Tiềm năng'}
                        </span>
                    </div>
                </div>
                <div style="display: flex; gap: 8px;">
                    <button class="detail-btn"
                        style="
                            flex: 1;
                            background: linear-gradient(to right, #f59e0b, #d97706);
                            color: white;
                            padding: 8px 12px;
                            border-radius: 8px;
                            font-size: 12px;
                            font-weight: 500;
                            border: none;
                            cursor: pointer;
                            box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                        ">
                        👁️ Chi tiết
                    </button>
                    <button class="direction-btn"
                        style="
                            flex: 1;
                            background: linear-gradient(to right, #3b82f6, #2563eb);
                            color: white;
                            padding: 8px 12px;
                            border-radius: 8px;
                            font-size: 12px;
                            font-weight: 500;
                            border: none;
                            cursor: pointer;
                            box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                        ">
                        🧭 Chỉ đường
                    </button>
                </div>
            `;

            // Add event listeners to buttons
            const detailBtn = popupDiv.querySelector('.detail-btn');
            const directionBtn = popupDiv.querySelector('.direction-btn');

            if (detailBtn) {
                detailBtn.addEventListener('click', () => {
                    // Close popup first
                    marker.closePopup();
                    // Then open detail modal
                    onViewDetail(customer);
                });
            }

            if (directionBtn) {
                directionBtn.addEventListener('click', () => {
                    handleGetDirections(customer);
                });
            }

            marker.bindPopup(popupDiv);
            marker.on('click', () => {
                onMarkerClick(customer);
            });

            clusterGroupRef.current.addLayer(marker);
        });

        // Add cluster group to map
        map.addLayer(clusterGroupRef.current);

        return () => {
            if (clusterGroupRef.current) {
                map.removeLayer(clusterGroupRef.current);
            }
        };
    }, [map, customers, viewMode, onMarkerClick, onViewDetail, handleGetDirections]);

    return null;
};

// Heatmap component
const HeatmapLayer = ({ customers }) => {
    const map = useMap();
    const heatLayerRef = useRef(null);

    useEffect(() => {
        // Dynamically import leaflet.heat
        import('leaflet.heat')
            .then(() => {
                if (heatLayerRef.current) {
                    map.removeLayer(heatLayerRef.current);
                }

                const heatData = customers.map((customer) => {
                    const lat = parseFloat(customer.LAT);
                    const lng = parseFloat(customer.LONG);
                    let weight = 1;
                    if (customer['CHỐT THÀNH KH'] === 'KH') {
                        weight = 3;
                    } else {
                        const rating = customer['ĐÁNH GIÁ TIỂM NĂNG']?.length || 0;
                        weight = rating >= 4 ? 2.5 : rating >= 2 ? 1.5 : 1;
                    }
                    return [lat, lng, weight];
                });

                if (L.heatLayer && heatData.length > 0) {
                    heatLayerRef.current = L.heatLayer(heatData, {
                        radius: 25,
                        blur: 15,
                        maxZoom: 17,
                        max: 3.0,
                        gradient: {
                            0.0: '#fbbf24',
                            0.5: '#f59e0b',
                            0.7: '#d97706',
                            1.0: '#92400e',
                        },
                    }).addTo(map);
                }
            })
            .catch((error) => {
                console.warn('Leaflet.heat not available:', error);
            });

        return () => {
            if (heatLayerRef.current) {
                map.removeLayer(heatLayerRef.current);
            }
        };
    }, [customers, map]);

    return null;
};

const MapContent = ({
    customers,
    viewMode,
    onMarkerClick,
    onViewDetail,
    onBoundsChanged,
    setMapRef,
    center,
    loading,
}) => {
    const handleGetDirections = useCallback((customer) => {
        if (!navigator.geolocation) {
            alert('Trình duyệt không hỗ trợ định vị');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const origin = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                };
                const url = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${customer.LAT},${customer.LONG}&travelmode=driving`;
                window.open(url, '_blank');
            },
            () => {
                alert('Không thể lấy vị trí hiện tại');
            }
        );
    }, []);

    if (customers.length === 0 && !loading) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <MapPin className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2 text-gray-700">
                        Không có khách hàng trên bản đồ
                    </h3>
                    <p className="text-gray-600">Thử điều chỉnh bộ lọc hoặc thêm tọa độ cho khách hàng</p>
                </div>
            </div>
        );
    }

    return (
        <LeafletMap
            center={[center.lat, center.lng]}
            zoom={LEAFLET_CONFIG.mapOptions.zoom}
            style={containerStyle}
            zoomControl={true}
            scrollWheelZoom={true}
        >
            <TileLayer attribution={LEAFLET_CONFIG.tileLayer.attribution} url={LEAFLET_CONFIG.tileLayer.url} />

            <MapEventHandler onBoundsChanged={onBoundsChanged} setMapRef={setMapRef} />
            <MapViewController center={center} />

            {viewMode === 'cluster' && (
                <CustomMarkers
                    customers={customers}
                    viewMode={viewMode}
                    onMarkerClick={onMarkerClick}
                    onViewDetail={onViewDetail}
                    handleGetDirections={handleGetDirections}
                />
            )}

            {viewMode === 'heatmap' && <HeatmapLayer customers={customers} />}
        </LeafletMap>
    );
};

const MapContainerWrapper = (props) => {
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setIsReady(true);
        }, 100);

        return () => clearTimeout(timer);
    }, []);

    if (!isReady || props.loading) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <RefreshCw className="w-8 h-8 animate-spin text-amber-500 mx-auto mb-4" />
                    <p className="text-gray-600">Đang tải bản đồ...</p>
                </div>
            </div>
        );
    }

    return <MapContent {...props} />;
};

export default MapContainerWrapper;
