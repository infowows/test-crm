import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowRight,
    ExternalLink,
    Search,
    X,
    SlidersHorizontal,
    Filter,
    Grid3X3,
    Layers,
    Package,
    TrendingUp,
    ChevronDown,
    ChevronUp,
    FileText // Icon cho nút xem lưu đồ
} from 'lucide-react';
import authUtils from '../utils/authUtils';
import { getDashboardMenuItems, checkPermission, loadCustomIcons } from '../config/menuConfig';
import IconUploadModal from '../components/IconUploadModal';

const Dashboard = () => {
    const navigate = useNavigate();
    const userData = authUtils.getUserData();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedGroup, setSelectedGroup] = useState('all');
    const [filteredItems, setFilteredItems] = useState([]);
    const [displayMode, setDisplayMode] = useState(() => localStorage.getItem('menuDisplayMode') || 'grouped');
    const [showFilters, setShowFilters] = useState(false);
    const [isNavigating, setIsNavigating] = useState(false);

    // State cho modal xem lưu đồ
    const [showFlowchartModal, setShowFlowchartModal] = useState(false);
    const [currentFlowchart, setCurrentFlowchart] = useState(null);

    const [menuItems, setMenuItems] = useState([]);
    const [collapsedGroups, setCollapsedGroups] = useState(new Set());

    // Custom icons state
    const [customIcons, setCustomIcons] = useState({});
    const [iconUploadModal, setIconUploadModal] = useState({ isOpen: false, menuItem: null });
    const isAdmin = userData?.phan_quyen === 'Admin';

    useEffect(() => {
        const items = getDashboardMenuItems();
        setMenuItems(items);
    }, []);

    // Load custom icons
    useEffect(() => {
        const fetchCustomIcons = async () => {
            const icons = await loadCustomIcons();
            setCustomIcons(icons);
        };
        fetchCustomIcons();
    }, []);

    useEffect(() => {
        if (menuItems.length > 0) {
            const saved = localStorage.getItem('collapsedGroups');
            if (saved) {
                try {
                    setCollapsedGroups(new Set(JSON.parse(saved)));
                } catch (error) {
                    console.error('Error parsing saved collapsed groups:', error);
                    const allGroupIds = menuItems
                        .filter(group => group.items?.some(item => checkPermission(item, userData)))
                        .map(group => group.groupId);
                    setCollapsedGroups(new Set(allGroupIds));
                }
            } else {
                const allGroupIds = menuItems
                    .filter(group => group.items?.some(item => checkPermission(item, userData)))
                    .map(group => group.groupId);
                setCollapsedGroups(new Set(allGroupIds));
            }
        }
    }, [menuItems, userData?.phan_quyen]);

    const colorSchemes = [
        'bg-gradient-to-br from-amber-500 to-amber-600',
        'bg-gradient-to-br from-orange-500 to-orange-600',
        'bg-gradient-to-br from-yellow-500 to-yellow-600',
        'bg-gradient-to-br from-red-500 to-red-600',
        'bg-gradient-to-br from-rose-500 to-rose-600',
        'bg-gradient-to-br from-teal-500 to-teal-600',
        'bg-gradient-to-br from-emerald-500 to-emerald-600',
        'bg-gradient-to-br from-cyan-500 to-cyan-600'
    ];

    // Hàm xử lý mở modal xem lưu đồ
    const handleOpenFlowchart = useCallback((groupId, groupName) => {
        // Mapping groupId với tên file trong public
        const flowchartFiles = {
            4: '/luudogiaoviec.png',        // Công việc
            5: '/du_an.png',                 // Dự án
            6: '/quan_ly_moi_truong.png',    // Quản lý môi trường
            7: '/dichvuvanhanh.png'
        };

        const flowchartPath = flowchartFiles[groupId];
        if (flowchartPath) {
            setCurrentFlowchart({
                path: flowchartPath,
                name: groupName
            });
            setShowFlowchartModal(true);
        }
    }, []);

    // Hàm đóng modal
    const handleCloseFlowchart = useCallback(() => {
        setShowFlowchartModal(false);
        setCurrentFlowchart(null);
    }, []);

    const handleDisplayModeChange = useCallback((mode) => {
        setDisplayMode(mode);
        localStorage.setItem('menuDisplayMode', mode);
    }, []);

    useEffect(() => {
        if (menuItems.length === 0) {
            setFilteredItems([]);
            return;
        }

        try {
            const filtered = menuItems
                .filter(group => {
                    if (!group.items || !Array.isArray(group.items)) return false;
                    return group.items.some(item => checkPermission(item, userData));
                })
                .map(group => {
                    const accessibleItems = group.items.filter(item => {
                        if (!checkPermission(item, userData)) return false;

                        if (searchQuery === '') return true;

                        const searchLower = searchQuery.toLowerCase();
                        return (
                            (item.text && item.text.toLowerCase().includes(searchLower)) ||
                            (item.description && item.description.toLowerCase().includes(searchLower))
                        );
                    });

                    return {
                        ...group,
                        filteredItems: accessibleItems
                    };
                })
                .filter(group => {
                    if (selectedGroup === 'all') return true;
                    return group.groupId.toString() === selectedGroup;
                });

            setFilteredItems(filtered);
        } catch (error) {
            console.error('Error filtering items:', error);
            setFilteredItems([]);
        }
    }, [searchQuery, selectedGroup, menuItems, userData?.phan_quyen]);

    const handleItemClick = useCallback((item) => {
        if (isNavigating || !item) return;

        setIsNavigating(true);

        try {
            if (item.isLogout) {
                localStorage.removeItem('auth_token');
                navigate('/');
            } else if (item.isExternal) {
                window.open(item.path, '_blank');
                setIsNavigating(false);
            } else {
                navigate(item.path);
            }
        } catch (error) {
            console.error('Navigation error:', error);
            setIsNavigating(false);
        } finally {
            if (!item.isExternal) {
                setTimeout(() => setIsNavigating(false), 500);
            }
        }
    }, [isNavigating, navigate]);

    const toggleGroup = useCallback((groupId) => {
        setCollapsedGroups(prev => {
            const newCollapsed = new Set(prev);
            if (newCollapsed.has(groupId)) {
                newCollapsed.delete(groupId);
            } else {
                newCollapsed.add(groupId);
            }

            try {
                localStorage.setItem('collapsedGroups', JSON.stringify([...newCollapsed]));
            } catch (error) {
                console.error('Error saving collapsed groups:', error);
            }

            return newCollapsed;
        });
    }, []);

    const allGroups = useMemo(() => {
        if (menuItems.length === 0) return [];

        return menuItems
            .filter(group => {
                if (!group.items || !Array.isArray(group.items)) return false;
                return group.items.some(item => checkPermission(item, userData));
            })
            .map(group => ({
                id: group.groupId,
                name: group.groupName
            }));
    }, [menuItems, userData?.phan_quyen]);

    const clearSearch = useCallback(() => {
        setSearchQuery('');
    }, []);

    const totalItemsShown = useMemo(() => {
        return filteredItems.reduce((total, group) => {
            return total + (group.filteredItems ? group.filteredItems.length : 0);
        }, 0);
    }, [filteredItems]);

    const renderAppCard = useCallback((item, index, groupName = '', colorIndex = 0) => {
        if (!item) return null;

        const colorScheme = colorSchemes[colorIndex % colorSchemes.length];
        const IconComponent = item.icon;

        return (
            <div
                key={`${item.path}-${item.text}-${index}`}
                className="group select-none"
            >
                <div
                    className="relative p-3 rounded-2xl bg-white/80 backdrop-blur-sm border border-gray-200/50 hover:border-amber-300/50 hover:shadow-xl hover:shadow-amber-500/10 transition-all duration-300 flex flex-col items-center cursor-pointer hover:bg-white hover:-translate-y-1"
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleItemClick(item);
                    }}
                >
                    <div className={`relative w-12 h-12 rounded-xl ${colorScheme} flex items-center justify-center mb-3 transform transition-all duration-300 group-hover:scale-110 shadow-lg group-hover:shadow-xl`}>
                        {customIcons[item.id] ? (
                            <img
                                src={customIcons[item.id]}
                                alt={item.text}
                                className="h-6 w-6 object-contain drop-shadow-sm"
                            />
                        ) : IconComponent ? (
                            <IconComponent className="h-6 w-6 text-white drop-shadow-sm" />
                        ) : (
                            <Package className="h-6 w-6 text-white drop-shadow-sm" />
                        )}

                        {isAdmin && (
                            <button
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setIconUploadModal({ isOpen: true, menuItem: { ...item, customIconUrl: customIcons[item.id] } });
                                }}
                                className="absolute -top-2 -right-2 bg-blue-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[10px] z-10 shadow-md"
                                title={customIcons[item.id] ? "Thay đổi icon" : "Upload icon"}
                            >
                                {customIcons[item.id] ? '✎' : '+'}
                            </button>
                        )}

                        {item.count && item.count > 0 && (
                            <div className="absolute -top-1 -right-1 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-lg border-2 border-white">
                                {item.count > 99 ? '99+' : item.count}
                            </div>
                        )}

                        <div className="absolute inset-0 rounded-xl bg-gradient-to-tr from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </div>

                    <div className="w-full text-center">
                        <h4 className="text-xs font-semibold text-gray-800 leading-tight line-clamp-2 mb-1 group-hover:text-amber-700 transition-colors">
                            {item.text || 'Không có tên'}
                        </h4>
                        {item.description && (
                            <p className="text-xs text-gray-500 line-clamp-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                {item.description}
                            </p>
                        )}
                    </div>

                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-amber-500/5 to-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                </div>
            </div>
        );
    }, [handleItemClick, colorSchemes]);

    const getAllItems = useMemo(() => {
        const allItems = [];
        filteredItems.forEach(group => {
            if (group.filteredItems && group.filteredItems.length > 0) {
                group.filteredItems.forEach(item => {
                    allItems.push({
                        ...item,
                        groupName: group.groupName,
                        groupId: group.groupId
                    });
                });
            }
        });
        return allItems;
    }, [filteredItems]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50/30">
            {/* Modern Header with Glass Effect */}
            <div className="sticky top-0 z-10 backdrop-blur-xl bg-white/80 border-b border-gray-200/50 shadow-lg shadow-gray-500/5">
                <div className="max-w-7xl mx-auto px-6 py-4">
                    <div className="flex items-center space-x-4">
                        <div className="flex-1 relative">
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Tìm kiếm chức năng..."
                                    className="w-full pl-12 pr-12 py-3 bg-gray-50/50 backdrop-blur-sm border border-gray-200/50 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400/50 focus:bg-white/90 transition-all duration-300 text-gray-700 placeholder-gray-500 shadow-inner"
                                />
                                {searchQuery && (
                                    <button
                                        onClick={clearSearch}
                                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-lg"
                                        type="button"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center space-x-2">
                            <div className="flex items-center bg-gray-100/80 backdrop-blur-sm rounded-xl border border-gray-200/50 p-1 shadow-inner">
                                <button
                                    onClick={() => handleDisplayModeChange('grouped')}
                                    className={`p-2 rounded-lg transition-all duration-300 ${displayMode === 'grouped'
                                        ? 'bg-white text-amber-700 shadow-md shadow-amber-500/20'
                                        : 'text-gray-600 hover:bg-white/50 hover:text-gray-800'
                                        }`}
                                    type="button"
                                    title="Theo nhóm"
                                >
                                    <Layers className="h-4 w-4" />
                                </button>
                                <button
                                    onClick={() => handleDisplayModeChange('all')}
                                    className={`p-2 rounded-lg transition-all duration-300 ${displayMode === 'all'
                                        ? 'bg-white text-amber-700 shadow-md shadow-amber-500/20'
                                        : 'text-gray-600 hover:bg-white/50 hover:text-gray-800'
                                        }`}
                                    type="button"
                                    title="Hiển thị tất cả"
                                >
                                    <Grid3X3 className="h-4 w-4" />
                                </button>
                            </div>

                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`p-2 rounded-xl transition-all duration-300 border ${showFilters
                                    ? 'bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-500/25'
                                    : 'bg-white/80 text-gray-600 hover:bg-white hover:text-gray-800 border-gray-200/50 hover:shadow-md'
                                    }`}
                                type="button"
                            >
                                <Filter className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {showFilters && (
                        <div className="mt-4 p-4 bg-white/60 backdrop-blur-sm rounded-xl border border-gray-200/50 shadow-lg">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4">
                                    <select
                                        value={selectedGroup}
                                        onChange={(e) => setSelectedGroup(e.target.value)}
                                        className="px-3 py-2 bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-lg focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400/50 transition-all shadow-sm text-sm"
                                    >
                                        <option value="all">Tất cả nhóm</option>
                                        {allGroups.map(group => (
                                            <option key={group.id} value={group.id.toString()}>
                                                {group.name}
                                            </option>
                                        ))}
                                    </select>

                                    <div className="flex items-center space-x-3 text-sm">
                                        <div className="flex items-center space-x-2">
                                            <div className="w-2 h-2 rounded-full bg-amber-600"></div>
                                            <span className="text-gray-600">
                                                <span className="font-semibold text-amber-700">
                                                    {displayMode === 'grouped' ? 'Theo nhóm' : 'Tất cả'}
                                                </span>
                                            </span>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                            <span className="text-gray-600">
                                                <span className="font-semibold text-emerald-600">{totalItemsShown}</span> chức năng
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={() => setShowFilters(false)}
                                    className="p-1 text-gray-400 hover:text-gray-600 hover:bg-white/50 rounded-lg transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Main Content with Enhanced Styling */}
            <div className="max-w-7xl mx-auto px-6 py-6">
                {searchQuery ? (
                    <div>
                        <div className="flex items-center space-x-3 mb-6">
                            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-600 to-orange-600 flex items-center justify-center shadow-md">
                                <Search className="h-4 w-4 text-white" />
                            </div>
                            <h2 className="text-lg font-bold text-gray-800">
                                Kết quả "{searchQuery}"
                            </h2>
                            <div className="h-px flex-1 bg-gradient-to-r from-amber-200 to-transparent"></div>
                        </div>
                        {totalItemsShown === 0 ? (
                            <div className="text-center py-16">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mx-auto mb-4 shadow-inner">
                                    <Search className="h-8 w-8 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-800 mb-2">Không tìm thấy chức năng nào</h3>
                                <p className="text-gray-600 mb-4 text-sm">Thử từ khóa khác hoặc kiểm tra chính tả</p>
                                <button
                                    onClick={clearSearch}
                                    className="px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg hover:shadow-lg hover:shadow-amber-500/25 transition-all duration-300 text-sm"
                                >
                                    Xóa tìm kiếm
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                                {filteredItems.map(group =>
                                    group.filteredItems?.map((item, index) =>
                                        renderAppCard(item, `search-${group.groupId}-${index}`, group.groupName, group.groupId)
                                    )
                                )}
                            </div>
                        )}
                    </div>
                ) : displayMode === 'all' ? (
                    <div>
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-md">
                                    <Grid3X3 className="h-4 w-4 text-white" />
                                </div>
                                <h2 className="text-lg font-bold text-gray-800">
                                    Tất cả chức năng
                                </h2>
                            </div>
                            <div className="flex items-center space-x-2 bg-white/80 backdrop-blur-sm px-3 py-1 rounded-xl border border-gray-200/50 shadow-md">
                                <TrendingUp className="h-3 w-3 text-emerald-500" />
                                <span className="text-xs text-gray-600">
                                    <span className="font-semibold text-emerald-600">{totalItemsShown}</span> chức năng
                                </span>
                            </div>
                        </div>

                        {totalItemsShown === 0 ? (
                            <div className="text-center py-16">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mx-auto mb-4 shadow-inner">
                                    <Grid3X3 className="h-8 w-8 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-800 mb-2">Không có chức năng nào</h3>
                                <p className="text-gray-600 text-sm">Thử thay đổi bộ lọc hoặc liên hệ quản trị viên</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                                {getAllItems.map((item, index) =>
                                    renderAppCard(item, `all-${index}`, item.groupName, item.groupId)
                                )}
                            </div>
                        )}
                    </div>
                ) : (
                    <div>
                        {filteredItems.map((group) => {
                            if (!group.filteredItems || group.filteredItems.length === 0) return null;

                            const isCollapsed = collapsedGroups.has(group.groupId);
                            const colorScheme = colorSchemes[group.groupId % colorSchemes.length];
                            const GroupIcon = group.icon;

                            // Kiểm tra xem nhóm này có lưu đồ không
                            const hasFlowchart = [4, 5, 6, 7].includes(group.groupId);


                            return (
                                <div key={group.groupId} className="mb-8">
                                    {/* Enhanced Group Header with Flowchart Button */}
                                    <div className="flex items-center justify-between mb-4 p-4 rounded-xl bg-gradient-to-r from-amber-100 to-orange-100 hover:from-amber-200 hover:to-orange-200 transition-all duration-300 shadow-md hover:shadow-lg border border-amber-200">
                                        <div
                                            className="flex items-center flex-1 cursor-pointer group"
                                            onClick={() => toggleGroup(group.groupId)}
                                        >
                                            <div className={`w-12 h-12 rounded-xl ${colorScheme} flex items-center justify-center mr-4 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                                                {GroupIcon ? (
                                                    <GroupIcon className="h-6 w-6 text-white" />
                                                ) : (
                                                    <Package className="h-6 w-6 text-white" />
                                                )}
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-bold text-gray-900 group-hover:text-amber-700 transition-colors uppercase tracking-wide">
                                                    {group.groupName}
                                                </h3>
                                                <p className="text-xs text-gray-700 mt-1 font-semibold">{group.filteredItems.length} chức năng</p>
                                            </div>
                                            <div className="ml-4 px-3 py-1.5 bg-amber-600 text-white text-xs rounded-full font-bold shadow-sm">
                                                {group.filteredItems.length}
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-2">
                                            {/* Nút xem lưu đồ - chỉ hiển thị cho nhóm có lưu đồ */}
                                            {hasFlowchart && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleOpenFlowchart(group.groupId, group.groupName);
                                                    }}
                                                    className="flex items-center px-3 py-2 sm:px-4 sm:space-x-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-lg hover:from-emerald-600 hover:to-emerald-700 transition-all duration-300 shadow-md hover:shadow-lg hover:scale-105 text-sm font-semibold"
                                                    type="button"
                                                    title="Xem lưu đồ"
                                                >
                                                    <FileText className="h-4 w-4" />
                                                    <span className="hidden sm:inline ml-2">Xem lưu đồ</span>
                                                </button>
                                            )}


                                            {/* Nút toggle collapse */}
                                            <button
                                                onClick={() => toggleGroup(group.groupId)}
                                                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-amber-200 rounded-lg transition-all duration-200"
                                                type="button"
                                            >
                                                {isCollapsed ? <ChevronDown className="h-5 w-5" /> : <ChevronUp className="h-5 w-5" />}
                                            </button>
                                        </div>
                                    </div>

                                    {!isCollapsed && (
                                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 pl-4">
                                            {group.filteredItems.map((item, index) =>
                                                renderAppCard(item, `${group.groupId}-${index}`, group.groupName, group.groupId)
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {filteredItems.length === 0 && (
                            <div className="text-center py-16">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mx-auto mb-4 shadow-inner">
                                    <Layers className="h-8 w-8 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-800 mb-2">Không có nhóm chức năng nào</h3>
                                <p className="text-gray-600 text-sm">Thử thay đổi bộ lọc hoặc liên hệ quản trị viên</p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Modal xem lưu đồ */}
            {showFlowchartModal && currentFlowchart && (
                <div
                    className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={handleCloseFlowchart}
                >
                    <div
                        className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-amber-50 to-orange-50">
                            <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-md">
                                    <FileText className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900">Lưu đồ {currentFlowchart.name}</h3>
                                    <p className="text-xs text-gray-600">Nhấn ESC hoặc click bên ngoài để đóng</p>
                                </div>
                            </div>
                            <button
                                onClick={handleCloseFlowchart}
                                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-lg transition-all duration-200"
                                type="button"
                            >
                                <X className="h-6 w-6" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-4 overflow-auto max-h-[calc(90vh-80px)] bg-gray-50">
                            <img
                                src={currentFlowchart.path}
                                alt={`Lưu đồ ${currentFlowchart.name}`}
                                className="w-full h-auto rounded-lg shadow-lg"
                                onError={(e) => {
                                    e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="800" height="600"%3E%3Crect width="800" height="600" fill="%23f3f4f6"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="24" fill="%239ca3af"%3EKhông tìm thấy hình ảnh%3C/text%3E%3C/svg%3E';
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Enhanced Loading overlay */}
            {isNavigating && (
                <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="bg-white/95 backdrop-blur-xl rounded-2xl p-6 shadow-2xl border border-gray-200/50 max-w-xs mx-auto">
                        <div className="text-center">
                            <div className="w-12 h-12 border-3 border-gray-200 border-t-amber-600 rounded-full animate-spin mx-auto mb-4"></div>
                            <div className="text-gray-800 font-semibold mb-1">Đang chuyển trang...</div>
                            <div className="text-xs text-gray-600">Vui lòng đợi</div>
                        </div>
                    </div>
                </div>
            )}

            {/* Floating Action Button */}
            <button
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="fixed bottom-6 right-6 w-12 h-12 bg-gradient-to-br from-amber-600 to-orange-600 text-white rounded-xl shadow-lg hover:shadow-xl hover:shadow-amber-500/25 transition-all duration-300 flex items-center justify-center group hover:scale-105 z-40"
                title="Về đầu trang"
            >
                <ArrowRight className="h-5 w-5 rotate-[-90deg] group-hover:translate-y-[-1px] transition-transform" />
            </button>

            {/* Icon Upload Modal */}
            <IconUploadModal
                isOpen={iconUploadModal.isOpen}
                onClose={() => setIconUploadModal({ isOpen: false, menuItem: null })}
                menuItem={iconUploadModal.menuItem}
                onUploadSuccess={(menuId, iconUrl) => {
                    setCustomIcons(prev => ({
                        ...prev,
                        [menuId]: iconUrl
                    }));
                }}
            />

            {/* Background Pattern */}
            <div className="fixed inset-0 pointer-events-none z-[-1]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.3)_1px,transparent_0)] bg-[length:32px_32px] opacity-30"></div>
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-amber-50/20 via-transparent to-orange-50/20"></div>
            </div>
        </div>
    );
};

export default Dashboard;