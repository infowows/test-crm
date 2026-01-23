import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
    Map, Filter, BarChart2, X, RefreshCw, Maximize2,
    Menu, MapPin, Flame, Navigation, Eye, ChevronLeft, ChevronRight
} from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import authUtils from '../utils/authUtils';
import { isValidCoordinate, getMapCenter, debounce } from '../utils/mapUtils';
import MapContainer from '../components/map/MapContainer';
import FilterPanel from '../components/map/FilterPanel';
import StatisticsPanel from '../components/map/StatisticsPanel';
import KHTNDetailModal from './KHTNDetailModal';

const CustomerMap = () => {
    // Ref to track if initial load has been done (for StrictMode)
    const hasLoadedRef = useRef(false);

    // Helper functions
    const formatDate = (date) => {
        if (!date) return '';
        if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;

        try {
            const d = new Date(date);
            if (isNaN(d.getTime())) return '';

            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        } catch (e) {
            return '';
        }
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0 đ';
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    // Data states
    const [customers, setCustomers] = useState([]);
    const [filteredCustomers, setFilteredCustomers] = useState([]);
    const [nguonList, setNguonList] = useState([]);

    // View states
    const [viewMode, setViewMode] = useState('cluster'); // 'cluster' | 'heatmap'
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [detailCustomer, setDetailCustomer] = useState(null);

    // Filter states
    const [filters, setFilters] = useState({
        nguon: [],
        trangThai: [],
        danhGia: [],
        sales: [],
    });

    // Panel visibility
    const [showFilters, setShowFilters] = useState(true);
    const [showStatistics, setShowStatistics] = useState(true);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    // Map states
    const [mapCenter, setMapCenter] = useState({ lat: 10.8231, lng: 106.6297 });
    const [mapRef, setMapRef] = useState(null);
    const [mapBounds, setMapBounds] = useState(null);

    // Loading states
    const [loading, setLoading] = useState(false);
    const [statistics, setStatistics] = useState({
        total: 0,
        tn: 0,
        kh: 0,
        highPotential: 0,
        totalRevenue: 0,
        bySource: {},
        bySales: {},
        byRating: [0, 0, 0, 0, 0],
    });

    // Handle window resize for mobile detection
    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);
            // Auto-hide panels on mobile
            if (mobile) {
                setShowFilters(false);
                setShowStatistics(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Load customer data
    const loadCustomers = useCallback(async () => {
        setLoading(true);
        try {
            const response = await authUtils.apiRequest('KHTN', 'Find', {
                Properties: {
                    Locale: 'vi-VN',
                    Timezone: 'Asia/Ho_Chi_Minh',
                    Selector: 'Filter(KHTN, true)',
                },
            });

            if (response && Array.isArray(response)) {
                // Filter customers with valid coordinates
                const withCoords = response.filter((c) =>
                    isValidCoordinate(c.LAT, c.LONG)
                );

                setCustomers(response);
                setFilteredCustomers(withCoords);

                // Calculate map center
                const center = getMapCenter(withCoords);
                setMapCenter(center);

                // Show warning for customers without coordinates
                const withoutCoords = response.filter(
                    (c) => !isValidCoordinate(c.LAT, c.LONG)
                );
                if (withoutCoords.length > 0) {
                    toast.warning(
                        `${withoutCoords.length} khách hàng chưa có tọa độ và không hiển thị trên bản đồ`,
                        { autoClose: 5000 }
                    );
                }

                toast.success(`Đã tải ${withCoords.length} khách hàng lên bản đồ`);
            }
        } catch (error) {
            console.error('Error loading customers:', error);
            toast.error('Không thể tải dữ liệu khách hàng');
        } finally {
            setLoading(false);
        }
    }, []);

    // Load nguon list
    const loadNguonList = useCallback(async () => {
        try {
            const response = await authUtils.apiRequest('NGUON_KH', 'Find', {
                Properties: {
                    Locale: 'vi-VN',
                    Timezone: 'Asia/Ho_Chi_Minh',
                },
            });

            if (response && Array.isArray(response)) {
                setNguonList(response);
            }
        } catch (error) {
            console.error('Error loading nguon list:', error);
        }
    }, []);

    // Initial load - only run once on mount (even in StrictMode)
    useEffect(() => {
        if (!hasLoadedRef.current) {
            hasLoadedRef.current = true;
            loadCustomers();
            loadNguonList();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Apply filters
    const applyFilters = useCallback(() => {
        let result = customers.filter((c) => isValidCoordinate(c.LAT, c.LONG));

        // Filter by source
        if (filters.nguon.length > 0) {
            result = result.filter((c) => filters.nguon.includes(c['NGUỒN']));
        }

        // Filter by status
        if (filters.trangThai.length > 0) {
            result = result.filter((c) =>
                filters.trangThai.includes(c['CHỐT THÀNH KH'])
            );
        }

        // Filter by rating
        if (filters.danhGia.length > 0) {
            result = result.filter((c) =>
                filters.danhGia.includes(c['ĐÁNH GIÁ TIỂM NĂNG'])
            );
        }

        // Filter by sales
        if (filters.sales.length > 0) {
            result = result.filter((c) =>
                filters.sales.includes(c['SALES PHỤ TRÁCH'])
            );
        }

        setFilteredCustomers(result);
    }, [customers, filters]);

    useEffect(() => {
        applyFilters();
    }, [applyFilters]);

    // Calculate statistics
    const calculateStatistics = useCallback((customers, bounds) => {
        let inView = customers;

        // Filter by map bounds if available (Leaflet bounds)
        if (bounds && bounds.contains) {
            inView = customers.filter((c) => {
                if (!isValidCoordinate(c.LAT, c.LONG)) return false;
                const lat = parseFloat(c.LAT);
                const lng = parseFloat(c.LONG);
                return bounds.contains([lat, lng]);
            });
        }

        const stats = {
            total: inView.length,
            tn: inView.filter((c) => c['CHỐT THÀNH KH'] === 'TN').length,
            kh: inView.filter((c) => c['CHỐT THÀNH KH'] === 'KH').length,
            highPotential: inView.filter(
                (c) => (c['ĐÁNH GIÁ TIỂM NĂNG'] || '').length >= 4
            ).length,
            totalRevenue: inView
                .filter((c) => c['CHỐT THÀNH KH'] === 'KH')
                .reduce((sum, c) => sum + (parseFloat(c['SỐ TIỀN']) || 0), 0),
            bySource: {},
            bySales: {},
            byRating: [0, 0, 0, 0, 0],
        };

        // Count by source
        inView.forEach((c) => {
            const source = c['NGUỒN'] || 'Khác';
            stats.bySource[source] = (stats.bySource[source] || 0) + 1;
        });

        // Count by sales
        inView.forEach((c) => {
            const sales = c['SALES PHỤ TRÁCH'] || 'Chưa phân công';
            stats.bySales[sales] = (stats.bySales[sales] || 0) + 1;
        });

        // Count by rating
        inView.forEach((c) => {
            const rating = (c['ĐÁNH GIÁ TIỂM NĂNG'] || '').length;
            if (rating > 0 && rating <= 5) {
                stats.byRating[rating - 1]++;
            }
        });

        setStatistics(stats);
    }, []);

    // Debounced bounds change
    const debouncedBoundsChange = useMemo(
        () =>
            debounce((bounds) => {
                setMapBounds(bounds);
                calculateStatistics(filteredCustomers, bounds);
            }, 500),
        [filteredCustomers, calculateStatistics]
    );

    // Handle map bounds change
    const handleBoundsChanged = useCallback(
        (bounds) => {
            debouncedBoundsChange(bounds);
        },
        [debouncedBoundsChange]
    );

    // Handle marker click
    const handleMarkerClick = useCallback((customer) => {
        setSelectedCustomer(customer);
    }, []);

    // Handle view detail
    const handleViewDetail = useCallback((customer) => {
        setDetailCustomer(customer);
        setShowDetailModal(true);
        setSelectedCustomer(null);
    }, []);

    // Handle filter change
    const handleFilterChange = useCallback((newFilters) => {
        setFilters(newFilters);
    }, []);

    // Clear all filters
    const handleClearFilters = useCallback(() => {
        setFilters({
            nguon: [],
            trangThai: [],
            danhGia: [],
            sales: [],
        });
    }, []);

    // Fit map to all markers
    const handleFitBounds = useCallback(() => {
        if (mapRef && window.google && filteredCustomers.length > 0) {
            const bounds = new window.google.maps.LatLngBounds();
            filteredCustomers.forEach((c) => {
                if (isValidCoordinate(c.LAT, c.LONG)) {
                    bounds.extend({
                        lat: parseFloat(c.LAT),
                        lng: parseFloat(c.LONG),
                    });
                }
            });
            mapRef.fitBounds(bounds);
        }
    }, [mapRef, filteredCustomers]);

    // Get unique sales list
    const salesList = useMemo(() => {
        return [...new Set(customers.map((c) => c['SALES PHỤ TRÁCH']).filter(Boolean))];
    }, [customers]);

    return (
        <div className="h-screen flex flex-col bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50/30">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 shadow-sm px-4 py-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Map className="h-6 w-6 text-amber-600" />
                        <h1 className="text-xl font-bold text-gray-800">
                            Bản Đồ Khách Hàng
                        </h1>
                        <span className="px-3 py-1 bg-amber-100 text-amber-700 text-sm rounded-full">
                            {filteredCustomers.length} khách hàng
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* View Mode Toggle */}
                        <div className="hidden md:flex gap-1 p-1 bg-gray-100 rounded-lg">
                            <button
                                onClick={() => setViewMode('cluster')}
                                className={`px-3 py-2 rounded-md text-sm font-medium transition-all ${
                                    viewMode === 'cluster'
                                        ? 'bg-amber-500 text-white shadow'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                <MapPin className="h-4 w-4 inline mr-1" />
                                Cluster
                            </button>
                            <button
                                onClick={() => setViewMode('heatmap')}
                                className={`px-3 py-2 rounded-md text-sm font-medium transition-all ${
                                    viewMode === 'heatmap'
                                        ? 'bg-amber-500 text-white shadow'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                <Flame className="h-4 w-4 inline mr-1" />
                                Heatmap
                            </button>
                        </div>

                        {/* Control Buttons */}
                        <button
                            onClick={handleFitBounds}
                            className="p-2 text-gray-600 hover:text-amber-600 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Zoom to fit all"
                        >
                            <Maximize2 className="h-5 w-5" />
                        </button>

                        <button
                            onClick={loadCustomers}
                            className="p-2 text-gray-600 hover:text-amber-600 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Refresh"
                        >
                            <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
                        </button>

                        {/* Mobile toggle buttons */}
                        {isMobile && (
                            <>
                                <button
                                    onClick={() => setShowFilters(!showFilters)}
                                    className="p-2 text-gray-600 hover:text-amber-600 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    <Filter className="h-5 w-5" />
                                </button>
                                <button
                                    onClick={() => setShowStatistics(!showStatistics)}
                                    className="p-2 text-gray-600 hover:text-amber-600 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    <BarChart2 className="h-5 w-5" />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex overflow-hidden">
                {/* Filter Panel - Desktop sidebar, Mobile drawer */}
                {!isMobile && showFilters && (
                    <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
                        <FilterPanel
                            filters={filters}
                            onFilterChange={handleFilterChange}
                            onClearFilters={handleClearFilters}
                            nguonList={nguonList}
                            salesList={salesList}
                            customerCount={filteredCustomers.length}
                        />
                    </div>
                )}

                {/* Mobile Filter Drawer */}
                {isMobile && (
                    <div
                        className={`fixed inset-y-0 left-0 z-50 w-80 bg-white shadow-2xl transform transition-transform duration-300 ${
                            showFilters ? 'translate-x-0' : '-translate-x-full'
                        }`}
                    >
                        <div className="h-full flex flex-col">
                            <div className="flex items-center justify-between p-4 border-b">
                                <h2 className="text-lg font-bold">Bộ lọc</h2>
                                <button
                                    onClick={() => setShowFilters(false)}
                                    className="p-2 hover:bg-gray-100 rounded-lg"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto">
                                <FilterPanel
                                    filters={filters}
                                    onFilterChange={handleFilterChange}
                                    onClearFilters={handleClearFilters}
                                    nguonList={nguonList}
                                    salesList={salesList}
                                    customerCount={filteredCustomers.length}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Map Container */}
                <div className="flex-1 relative">
                    <MapContainer
                        customers={filteredCustomers}
                        viewMode={viewMode}
                        selectedCustomer={selectedCustomer}
                        onMarkerClick={handleMarkerClick}
                        onViewDetail={handleViewDetail}
                        onBoundsChanged={handleBoundsChanged}
                        setMapRef={setMapRef}
                        center={mapCenter}
                        loading={loading}
                    />
                </div>

                {/* Statistics Panel - Desktop sidebar, Mobile bottom sheet */}
                {!isMobile && showStatistics && (
                    <div className="w-80 bg-white border-l border-gray-200 overflow-y-auto">
                        <StatisticsPanel statistics={statistics} />
                    </div>
                )}

                {/* Mobile Statistics Bottom Sheet */}
                {isMobile && (
                    <div
                        className={`fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl shadow-2xl transform transition-transform duration-300 ${
                            showStatistics ? 'translate-y-0' : 'translate-y-full'
                        }`}
                        style={{ maxHeight: '60vh' }}
                    >
                        <div className="h-full flex flex-col">
                            <div className="flex items-center justify-between p-4 border-b">
                                <h2 className="text-lg font-bold">Thống kê</h2>
                                <button
                                    onClick={() => setShowStatistics(false)}
                                    className="p-2 hover:bg-gray-100 rounded-lg"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto">
                                <StatisticsPanel statistics={statistics} />
                            </div>
                        </div>
                    </div>
                )}

                {/* Mobile overlay */}
                {isMobile && (showFilters || showStatistics) && (
                    <div
                        className="fixed inset-0 bg-black/50 z-40"
                        onClick={() => {
                            setShowFilters(false);
                            setShowStatistics(false);
                        }}
                    />
                )}
            </div>

            {/* Detail Modal with Backdrop */}
            {showDetailModal && detailCustomer && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/60 z-[9998]"
                        onClick={() => {
                            setShowDetailModal(false);
                            setDetailCustomer(null);
                        }}
                    />
                    {/* Modal Container */}
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pointer-events-none">
                        <div className="w-full max-w-4xl max-h-[90vh] overflow-auto pointer-events-auto">
                            <KHTNDetailModal
                                item={detailCustomer}
                                formatDate={formatDate}
                                formatCurrency={formatCurrency}
                                onClose={() => {
                                    setShowDetailModal(false);
                                    setDetailCustomer(null);
                                }}
                                onEdit={(customer) => {
                                    setShowDetailModal(false);
                                    // Could add edit functionality here
                                }}
                            />
                        </div>
                    </div>
                </>
            )}

            <ToastContainer position="top-right" autoClose={3000} />
        </div>
    );
};

export default CustomerMap;
