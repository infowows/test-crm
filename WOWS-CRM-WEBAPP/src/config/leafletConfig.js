import L from 'leaflet';

export const LEAFLET_CONFIG = {
  // OpenStreetMap tile layers (100% FREE)
  tileLayer: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },

  // Alternative tile layers (all free)
  alternateTileLayers: {
    openStreetMap: {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap contributors',
    },
    cartoDB: {
      url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    },
    cartoDBDark: {
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    },
  },

  mapOptions: {
    center: [10.8231, 106.6297], // Ho Chi Minh City [lat, lng]
    zoom: 12,
    minZoom: 3,
    maxZoom: 18,
    zoomControl: true,
    scrollWheelZoom: true,
  },

  clusterOptions: {
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    spiderfyOnMaxZoom: true,
    removeOutsideVisibleBounds: true,
    animate: true,
    maxClusterRadius: 60,
  },
};

// Marker colors based on customer status
export const MARKER_COLORS = {
  KH: '#10b981',        // Green for customers
  TN_HIGH: '#f59e0b',   // Amber for high-potential (4-5 stars)
  TN_MED: '#fbbf24',    // Light amber for medium (2-3 stars)
  TN_LOW: '#94a3b8',    // Gray for low potential (0-1 stars)
};

// Cluster colors based on count
export const CLUSTER_COLORS = {
  LARGE: '#92400e',     // amber-800 for >100
  MEDIUM: '#b45309',    // amber-700 for 50-100
  SMALL: '#d97706',     // amber-600 for 10-50
  TINY: '#f59e0b',      // amber-500 for <10
};

export const getClusterColor = (count) => {
  if (count > 100) return CLUSTER_COLORS.LARGE;
  if (count > 50) return CLUSTER_COLORS.MEDIUM;
  if (count > 10) return CLUSTER_COLORS.SMALL;
  return CLUSTER_COLORS.TINY;
};

export const getMarkerColor = (customer) => {
  const isKH = customer['CHỐT THÀNH KH'] === 'KH';
  if (isKH) return MARKER_COLORS.KH;

  const rating = customer['ĐÁNH GIÁ TIỂM NĂNG']?.length || 0;
  if (rating >= 4) return MARKER_COLORS.TN_HIGH;
  if (rating >= 2) return MARKER_COLORS.TN_MED;
  return MARKER_COLORS.TN_LOW;
};

// Create custom marker icon
export const createCustomIcon = (color) => {
  return L.divIcon({
    className: 'custom-marker-icon',
    html: `
      <div style="
        background-color: ${color};
        width: 30px;
        height: 30px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid white;
        box-shadow: 0 2px 5px rgba(0,0,0,0.3);
      ">
        <div style="
          width: 10px;
          height: 10px;
          background-color: white;
          border-radius: 50%;
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
        "></div>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30],
  });
};

// Create custom cluster icon
export const createClusterIcon = (cluster) => {
  const count = cluster.getChildCount();
  const color = getClusterColor(count);

  return L.divIcon({
    html: `
      <div style="
        background: ${color};
        width: 50px;
        height: 50px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 16px;
        border: 4px solid rgba(255, 255, 255, 0.8);
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      ">
        ${count}
      </div>
    `,
    className: 'custom-cluster-icon',
    iconSize: [50, 50],
  });
};
