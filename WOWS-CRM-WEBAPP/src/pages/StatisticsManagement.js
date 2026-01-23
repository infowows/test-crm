import React, { useState, useEffect, useMemo } from 'react';
import {
    BarChart3, TrendingUp, Users, CheckCircle2, Clock,
    AlertTriangle, Target, Calendar, Filter, Download,
    RefreshCw, PieChart, Activity, Award, XCircle,
    TrendingDown, Percent, FileText, Eye, CalendarRange
} from 'lucide-react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import authUtils from '../utils/authUtils';

const StatisticsManagement = () => {
    // States
    const [tasks, setTasks] = useState([]);
    const [users, setUsers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [isManager, setIsManager] = useState(false);
    const [isChartReady, setIsChartReady] = useState(false);

    // Filter States
    const [showFilters, setShowFilters] = useState(false);
    const [filterEmployee, setFilterEmployee] = useState('');
    const [filterDepartment, setFilterDepartment] = useState('');
    const [filterDateFrom, setFilterDateFrom] = useState('');
    const [filterDateTo, setFilterDateTo] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterApproval, setFilterApproval] = useState('');

    // Pagination States
    const [completionPage, setCompletionPage] = useState(1);
    const [departmentPage, setDepartmentPage] = useState(1);
    const rowsPerPage = 10;

    // Fetch Data
    useEffect(() => {
        const initializeData = async () => {
            setIsLoading(true);
            try {
                const userData = authUtils.getUserData();
                setCurrentUser(userData);
                setIsAdmin(userData?.phan_quyen === 'Admin');
                setIsManager(userData?.phan_quyen === 'Quản lý');

                const [tasksData, usersData, deptsData] = await Promise.all([
                    authUtils.apiRequest('GIAOVIEC', 'Find', {}),
                    authUtils.apiRequest('DSNV', 'Find', {}),
                    authUtils.apiRequest('CD_PHONGBAN', 'Find', {})
                ]);

                setTasks(Array.isArray(tasksData) ? tasksData : []);
                setUsers(Array.isArray(usersData) ? usersData : []);
                setDepartments(Array.isArray(deptsData) ? deptsData : []);

                toast.success('Tải dữ liệu thành công!');
            } catch (error) {
                console.error('Error loading data:', error);
                toast.error('Lỗi khi tải dữ liệu');
            } finally {
                setIsLoading(false);
            }
        };

        initializeData();
    }, []);

    useEffect(() => {
        if (tasks.length > 0 && users.length > 0 && departments.length > 0) {
            setTimeout(() => setIsChartReady(true), 100);
        }
    }, [tasks, users, departments]);

    // Helper Functions
    const getUserName = (username) => {
        if (!username || !users) return '—';
        const user = users.find(u => u.username === username);
        return user ? user.ten_nguoi_dung : username;
    };

    const getDepartmentName = (maphongban) => {
        if (!maphongban || !departments) return '—';
        const dept = departments.find(d => d.MAPHONGBAN === maphongban);
        return dept ? dept.PHONGBAN : maphongban;
    };

    // Filtered Data
    const filteredTasks = useMemo(() => {
        if (!tasks || tasks.length === 0) return [];

        let filtered = tasks;

        if (!isAdmin) {
            if (isManager) {
                filtered = filtered.filter(task => {
                    if (task.NGUOIGIAOVIEC === currentUser?.username) return true;
                    const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
                    return taskUsers.some(username => {
                        const user = users.find(u => u.username === username);
                        return user && user.phong === currentUser?.phong;
                    });
                });
            } else {
                filtered = filtered.filter(task => {
                    const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
                    return taskUsers.includes(currentUser?.username);
                });
            }
        }

        if (filterEmployee) {
            filtered = filtered.filter(task => {
                const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
                return taskUsers.includes(filterEmployee);
            });
        }

        if (filterDepartment) {
            filtered = filtered.filter(task => {
                const taskDepts = task.PHONGBANPHUTRACH?.split(',').map(d => d.trim()) || [];
                return taskDepts.some(dept => getDepartmentName(dept) === filterDepartment);
            });
        }

        if (filterStatus) {
            filtered = filtered.filter(task => task.TINHTRANG === filterStatus);
        }

        if (filterApproval) {
            filtered = filtered.filter(task => task.TRANGTHAIDUYET === filterApproval);
        }

        if (filterDateFrom || filterDateTo) {
            filtered = filtered.filter(task => {
                if (!task.THOIGIANGIAOVIEC) return false;
                const taskDate = new Date(task.THOIGIANGIAOVIEC);

                if (filterDateFrom) {
                    const fromDate = new Date(filterDateFrom);
                    fromDate.setHours(0, 0, 0, 0);
                    if (taskDate < fromDate) return false;
                }

                if (filterDateTo) {
                    const toDate = new Date(filterDateTo);
                    toDate.setHours(23, 59, 59, 999);
                    if (taskDate > toDate) return false;
                }

                return true;
            });
        }

        return filtered;
    }, [tasks, filterEmployee, filterDepartment, filterStatus, filterApproval, filterDateFrom, filterDateTo, isAdmin, isManager, currentUser, users]);

    // Statistics Calculations
    const statistics = useMemo(() => {
        if (!filteredTasks || filteredTasks.length === 0) {
            return {
                total: 0, completed: 0, inProgress: 0, notStarted: 0,
                cancelled: 0, overdue: 0, approved: 0, pending: 0,
                rejected: 0, completionRate: 0, overdueRate: 0, approvalRate: 0
            };
        }

        const total = filteredTasks.length;
        const completed = filteredTasks.filter(t => t.TINHTRANG === 'Đã hoàn thành').length;
        const inProgress = filteredTasks.filter(t => t.TINHTRANG === 'Đang thực hiện').length;
        const notStarted = filteredTasks.filter(t => t.TINHTRANG === 'Chưa thực hiện').length;
        const cancelled = filteredTasks.filter(t => t.TINHTRANG === 'Huỷ').length;

        const overdue = filteredTasks.filter(task => {
            if (!task.NGAYMONGMUON_HOANTHANH) return false;
            if (task.TINHTRANG === 'Đã hoàn thành' || task.TINHTRANG === 'Huỷ') return false;
            return new Date() > new Date(task.NGAYMONGMUON_HOANTHANH);
        }).length;

        const approved = filteredTasks.filter(t => t.TRANGTHAIDUYET === 'Đã duyệt').length;
        const pending = filteredTasks.filter(t => t.TRANGTHAIDUYET === 'Chờ duyệt').length;
        const rejected = filteredTasks.filter(t => t.TRANGTHAIDUYET === 'Từ chối').length;

        const completionRate = total > 0 ? ((completed / total) * 100).toFixed(1) : 0;
        const overdueRate = total > 0 ? ((overdue / total) * 100).toFixed(1) : 0;
        const approvalRate = total > 0 ? ((approved / total) * 100).toFixed(1) : 0;

        return {
            total, completed, inProgress, notStarted, cancelled, overdue,
            approved, pending, rejected, completionRate, overdueRate, approvalRate
        };
    }, [filteredTasks]);

    // Status Pie Chart
    const statusPieData = useMemo(() => {
        if (!filteredTasks || filteredTasks.length === 0) return null;

        const data = [
            { name: 'Đã hoàn thành', y: statistics.completed, color: '#10B981' },
            { name: 'Đang thực hiện', y: statistics.inProgress, color: '#8B5CF6' },
            { name: 'Chưa thực hiện', y: statistics.notStarted, color: '#6B7280' },
            { name: 'Huỷ', y: statistics.cancelled, color: '#EF4444' }
        ].filter(item => item.y > 0);

        if (data.length === 0) return null;

        return {
            chart: { type: 'pie', backgroundColor: 'transparent', height: 280 },
            title: { text: 'Phân bố tình trạng', style: { fontSize: '14px', fontWeight: 'bold' } },
            tooltip: {
                pointFormat: '<b>{point.y}</b> ({point.percentage:.1f}%)',
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                style: { fontSize: '12px' }
            },
            plotOptions: {
                pie: {
                    allowPointSelect: false,
                    cursor: 'pointer',
                    dataLabels: {
                        enabled: true,
                        format: '<b>{point.name}</b><br>{point.y} ({point.percentage:.1f}%)',
                        distance: 15,
                        style: { fontSize: '11px', fontWeight: '600' }
                    },
                    showInLegend: true
                }
            },
            legend: {
                align: 'right',
                verticalAlign: 'middle',
                layout: 'vertical',
                itemStyle: { fontSize: '12px', fontWeight: '500' }
            },
            series: [{
                name: 'Công việc',
                data,
                states: { hover: { enabled: true }, select: { enabled: false } }
            }]
        };
    }, [filteredTasks, statistics]);

    // Timeline Chart
    const timelineData = useMemo(() => {
        if (!filteredTasks || filteredTasks.length === 0) return null;

        const dateMap = {};

        filteredTasks.forEach(task => {
            if (!task.THOIGIANGIAOVIEC) return;
            const date = new Date(task.THOIGIANGIAOVIEC);
            const dateKey = date.toISOString().split('T')[0];

            if (!dateMap[dateKey]) {
                dateMap[dateKey] = { total: 0, completed: 0 };
            }
            dateMap[dateKey].total++;
            if (task.TINHTRANG === 'Đã hoàn thành') {
                dateMap[dateKey].completed++;
            }
        });

        const sortedDates = Object.keys(dateMap).sort();
        const categories = sortedDates.map(d => {
            const date = new Date(d);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        });
        const totalData = sortedDates.map(date => dateMap[date].total);
        const completedData = sortedDates.map(date => dateMap[date].completed);

        return {
            chart: { type: 'line', backgroundColor: 'transparent', height: 280, zoomType: 'x' },
            title: { text: 'Xu hướng theo thời gian', style: { fontSize: '14px', fontWeight: 'bold' } },
            xAxis: {
                categories,
                title: { text: 'Ngày', style: { fontWeight: '600', fontSize: '11px' } },
                labels: { style: { fontSize: '10px' } }
            },
            yAxis: [
                {
                    title: { text: 'Số CV', style: { color: '#3B82F6', fontWeight: '600', fontSize: '11px' } },
                    labels: { style: { color: '#3B82F6', fontSize: '10px' } }
                },
                {
                    title: { text: 'HT', style: { color: '#10B981', fontWeight: '600', fontSize: '11px' } },
                    labels: { style: { color: '#10B981', fontSize: '10px' } },
                    opposite: true
                }
            ],
            tooltip: { shared: true, backgroundColor: 'rgba(255, 255, 255, 0.95)', style: { fontSize: '12px' } },
            legend: { itemStyle: { fontSize: '12px', fontWeight: '500' } },
            plotOptions: {
                series: { states: { hover: { enabled: true }, select: { enabled: false } } }
            },
            series: [
                { name: 'Tổng CV', type: 'column', data: totalData, color: '#3B82F6', yAxis: 0, borderRadius: 4 },
                { name: 'Hoàn thành', type: 'spline', data: completedData, color: '#10B981', yAxis: 1, lineWidth: 2, marker: { radius: 3 } }
            ]
        };
    }, [filteredTasks]);

    // Completion by Employee
    const completionByEmployee = useMemo(() => {
        if (!filteredTasks || filteredTasks.length === 0 || !users || users.length === 0) {
            return { data: [], options: null };
        }

        const employeeMap = {};

        filteredTasks.forEach(task => {
            const employees = task.NHANVIENPHUTRACH?.split(',').map(e => e.trim()) || [];
            employees.forEach(emp => {
                if (!employeeMap[emp]) {
                    employeeMap[emp] = { onTime: 0, late: 0 };
                }

                if (task.TINHTRANG === 'Đã hoàn thành' && task.THOIGIANHOANTHANH && task.NGAYMONGMUON_HOANTHANH) {
                    const completed = new Date(task.THOIGIANHOANTHANH);
                    const deadline = new Date(task.NGAYMONGMUON_HOANTHANH);

                    if (completed <= deadline) {
                        employeeMap[emp].onTime++;
                    } else {
                        employeeMap[emp].late++;
                    }
                }
            });
        });

        const entries = Object.entries(employeeMap)
            .filter(([, data]) => data.onTime + data.late > 0)
            .sort((a, b) => (b[1].onTime + b[1].late) - (a[1].onTime + a[1].late))
            .slice(0, 15);

        if (entries.length === 0) {
            return { data: [], options: null };
        }

        const categories = entries.map(([emp]) => getUserName(emp));
        const onTimeData = entries.map(([, data]) => data.onTime);
        const lateData = entries.map(([, data]) => data.late);

        return {
            data: entries,
            options: {
                chart: { type: 'bar', backgroundColor: 'transparent', height: Math.max(320, entries.length * 30) },
                title: { text: 'Top 15 - Hoàn thành đúng/trễ', style: { fontSize: '14px', fontWeight: 'bold' } },
                xAxis: { categories, title: { text: '' }, labels: { style: { fontSize: '11px', fontWeight: '500' } } },
                yAxis: {
                    title: { text: 'Số CV', style: { fontWeight: '600', fontSize: '11px' } },
                    stackLabels: { enabled: true, style: { fontWeight: 'bold', fontSize: '10px' } }
                },
                legend: { reversed: true, itemStyle: { fontSize: '12px', fontWeight: '500' } },
                tooltip: { shared: true, backgroundColor: 'rgba(255, 255, 255, 0.95)' },
                plotOptions: {
                    series: {
                        stacking: 'normal',
                        borderRadius: 3,
                        dataLabels: { enabled: true, style: { fontSize: '10px', fontWeight: '600' } },
                        states: { hover: { enabled: true }, select: { enabled: false } }
                    }
                },
                series: [
                    { name: 'Trễ', data: lateData, color: '#EF4444' },
                    { name: 'Đúng', data: onTimeData, color: '#10B981' }
                ]
            }
        };
    }, [filteredTasks, users]);

    // Completion by Department
    const completionByDepartment = useMemo(() => {
        if (!filteredTasks || filteredTasks.length === 0 || !departments || departments.length === 0) {
            return { data: [], options: null };
        }

        const departmentMap = {};

        filteredTasks.forEach(task => {
            const depts = task.PHONGBANPHUTRACH?.split(',').map(d => d.trim()) || [];
            depts.forEach(deptCode => {
                const deptName = getDepartmentName(deptCode);

                if (!departmentMap[deptName]) {
                    departmentMap[deptName] = { onTime: 0, late: 0 };
                }

                if (task.TINHTRANG === 'Đã hoàn thành' && task.THOIGIANHOANTHANH && task.NGAYMONGMUON_HOANTHANH) {
                    const completed = new Date(task.THOIGIANHOANTHANH);
                    const deadline = new Date(task.NGAYMONGMUON_HOANTHANH);

                    if (completed <= deadline) {
                        departmentMap[deptName].onTime++;
                    } else {
                        departmentMap[deptName].late++;
                    }
                }
            });
        });

        const entries = Object.entries(departmentMap)
            .filter(([, data]) => data.onTime + data.late > 0)
            .sort((a, b) => (b[1].onTime + b[1].late) - (a[1].onTime + a[1].late))
            .slice(0, 15);

        if (entries.length === 0) {
            return { data: [], options: null };
        }

        const categories = entries.map(([dept]) => dept);
        const onTimeData = entries.map(([, data]) => data.onTime);
        const lateData = entries.map(([, data]) => data.late);

        return {
            data: entries,
            options: {
                chart: { type: 'bar', backgroundColor: 'transparent', height: Math.max(320, entries.length * 30) },
                title: { text: 'HT đúng/trễ theo phòng ban', style: { fontSize: '14px', fontWeight: 'bold' } },
                xAxis: { categories, title: { text: '' }, labels: { style: { fontSize: '11px', fontWeight: '500' } } },
                yAxis: {
                    title: { text: 'Số CV', style: { fontWeight: '600', fontSize: '11px' } },
                    stackLabels: { enabled: true, style: { fontWeight: 'bold', fontSize: '10px' } }
                },
                legend: { reversed: true, itemStyle: { fontSize: '12px', fontWeight: '500' } },
                tooltip: { shared: true, backgroundColor: 'rgba(255, 255, 255, 0.95)' },
                plotOptions: {
                    series: {
                        stacking: 'normal',
                        borderRadius: 3,
                        dataLabels: { enabled: true, style: { fontSize: '10px', fontWeight: '600' } },
                        states: { hover: { enabled: true }, select: { enabled: false } }
                    }
                },
                series: [
                    { name: 'Trễ', data: lateData, color: '#EF4444' },
                    { name: 'Đúng', data: onTimeData, color: '#10B981' }
                ]
            }
        };
    }, [filteredTasks, departments]);

    // Reset Filters
    const handleResetFilters = () => {
        setFilterEmployee('');
        setFilterDepartment('');
        setFilterDateFrom('');
        setFilterDateTo('');
        setFilterStatus('');
        setFilterApproval('');
        toast.success('Đã reset bộ lọc');
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="relative">
                        <div className="animate-spin rounded-full h-16 w-16 border-3 border-gray-200 border-t-indigo-600 mx-auto mb-3"></div>
                        <BarChart3 className="w-6 h-6 text-indigo-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                    </div>
                    <p className="text-gray-700 font-bold text-base">Đang tải dữ liệu...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
            <div className="mx-auto p-2 lg:p-4 max-w-[1920px]">
                {/* Header Card - COMPACT */}
                <div className="bg-white rounded-xl shadow-lg p-3 lg:p-4 mb-3 border border-indigo-100">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
                        <div className="flex items-center gap-3">
                            <div className="relative">
                                <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl blur-lg opacity-50"></div>
                                <div className="relative bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl shadow-lg">
                                    <BarChart3 className="w-6 h-6 text-white" />
                                </div>
                            </div>
                            <div>
                                <h1 className="text-xl lg:text-2xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                                    Báo Cáo Thống Kê
                                </h1>
                                <p className="text-gray-600 text-xs flex items-center gap-1.5 mt-1">
                                    <Activity className="w-3.5 h-3.5" />
                                    Phân tích hiệu suất công việc
                                    <span className="bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full text-xs font-bold">
                                        {statistics.total} CV
                                    </span>
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`px-3 py-2 rounded-lg border transition-all flex items-center gap-1.5 text-xs font-bold ${showFilters
                                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-transparent'
                                    : 'bg-white text-gray-700 border-gray-300'
                                    }`}
                            >
                                <Filter className="w-4 h-4" />
                                {showFilters ? 'Ẩn lọc' : 'Bộ lọc'}
                            </button>

                            <button
                                onClick={() => window.location.reload()}
                                className="px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center gap-1.5 text-xs font-bold"
                            >
                                <RefreshCw className="w-4 h-4" />
                                Làm mới
                            </button>

                            <button
                                onClick={() => toast.info('Tính năng đang phát triển')}
                                className="px-3 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 flex items-center gap-1.5 text-xs font-bold"
                            >
                                <Download className="w-4 h-4" />
                                Xuất
                            </button>
                        </div>
                    </div>

                    {/* Advanced Filters - COMPACT */}
                    {showFilters && (
                        <div className="mt-3 bg-gradient-to-br from-indigo-50 to-purple-50 p-3 rounded-xl border border-indigo-200">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
                                    <Filter className="w-4 h-4 text-indigo-600" />
                                    Bộ Lọc
                                </h3>
                                <button
                                    onClick={handleResetFilters}
                                    className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-xs font-semibold flex items-center gap-1"
                                >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    Reset
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {/* Date Range */}
                                <div className="lg:col-span-3">
                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1">
                                        <CalendarRange className="w-3.5 h-3.5 text-indigo-600" />
                                        Khoảng thời gian
                                    </label>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                        <div>
                                            <label className="block text-xs text-gray-600 mb-1">Từ ngày</label>
                                            <input
                                                type="date"
                                                value={filterDateFrom}
                                                onChange={(e) => setFilterDateFrom(e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white text-xs"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-600 mb-1">Đến ngày</label>
                                            <input
                                                type="date"
                                                value={filterDateTo}
                                                onChange={(e) => setFilterDateTo(e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white text-xs"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Employee */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1">
                                        <Users className="w-3.5 h-3.5 text-blue-600" />
                                        Nhân viên
                                    </label>
                                    <select
                                        value={filterEmployee}
                                        onChange={(e) => setFilterEmployee(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white text-xs"
                                    >
                                        <option value="">Tất cả</option>
                                        {users.map(user => (
                                            <option key={user.username} value={user.username}>
                                                {user.ten_nguoi_dung}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Department */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1">
                                        <Target className="w-3.5 h-3.5 text-green-600" />
                                        Phòng ban
                                    </label>
                                    <select
                                        value={filterDepartment}
                                        onChange={(e) => setFilterDepartment(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white text-xs"
                                    >
                                        <option value="">Tất cả</option>
                                        {departments.map(dept => (
                                            <option key={dept.MAPHONGBAN} value={dept.PHONGBAN}>
                                                {dept.PHONGBAN}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Status */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1">
                                        <Activity className="w-3.5 h-3.5 text-purple-600" />
                                        Tình trạng
                                    </label>
                                    <select
                                        value={filterStatus}
                                        onChange={(e) => setFilterStatus(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white text-xs"
                                    >
                                        <option value="">Tất cả</option>
                                        <option value="Chưa thực hiện">Chưa thực hiện</option>
                                        <option value="Đang thực hiện">Đang thực hiện</option>
                                        <option value="Đã hoàn thành">Đã hoàn thành</option>
                                        <option value="Huỷ">Huỷ</option>
                                    </select>
                                </div>

                                {/* Approval */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        Trạng thái duyệt
                                    </label>
                                    <select
                                        value={filterApproval}
                                        onChange={(e) => setFilterApproval(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white text-xs"
                                    >
                                        <option value="">Tất cả</option>
                                        <option value="Chờ duyệt">Chờ duyệt</option>
                                        <option value="Đã duyệt">Đã duyệt</option>
                                        <option value="Từ chối">Từ chối</option>
                                        <option value="Cần bổ sung">Cần bổ sung</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Statistics Cards - COMPACT */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 mb-3">
                    {/* Total */}
                    <div className="relative group">
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-600 rounded-xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity"></div>
                        <div className="relative bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-3 text-white shadow-lg transform transition-all hover:scale-105">
                            <div className="flex items-center justify-between mb-1">
                                <Target className="w-7 h-7 opacity-80" />
                                <div className="bg-white bg-opacity-20 rounded-lg px-2 py-0.5">
                                    <Percent className="w-4 h-4" />
                                </div>
                            </div>
                            <p className="text-3xl font-black mb-0.5">{statistics.total}</p>
                            <p className="text-xs font-medium opacity-90">Tổng</p>
                        </div>
                    </div>

                    {/* Completed */}
                    <div className="relative group">
                        <div className="absolute inset-0 bg-gradient-to-r from-green-400 to-emerald-600 rounded-xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity"></div>
                        <div className="relative bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl p-3 text-white shadow-lg transform transition-all hover:scale-105">
                            <div className="flex items-center justify-between mb-1">
                                <CheckCircle2 className="w-7 h-7 opacity-80" />
                                <div className="bg-white bg-opacity-20 rounded-lg px-2 py-0.5 text-xs font-bold">
                                    {statistics.completionRate}%
                                </div>
                            </div>
                            <p className="text-3xl font-black mb-0.5">{statistics.completed}</p>
                            <p className="text-xs font-medium opacity-90">HT</p>
                        </div>
                    </div>

                    {/* In Progress */}
                    <div className="relative group">
                        <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-purple-600 rounded-xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity"></div>
                        <div className="relative bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-3 text-white shadow-lg transform transition-all hover:scale-105">
                            <div className="flex items-center justify-between mb-1">
                                <Activity className="w-7 h-7 opacity-80" />
                                <TrendingUp className="w-5 h-5 opacity-80" />
                            </div>
                            <p className="text-3xl font-black mb-0.5">{statistics.inProgress}</p>
                            <p className="text-xs font-medium opacity-90">Đang làm</p>
                        </div>
                    </div>

                    {/* Not Started */}
                    <div className="relative group">
                        <div className="absolute inset-0 bg-gradient-to-r from-gray-400 to-gray-600 rounded-xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity"></div>
                        <div className="relative bg-gradient-to-br from-gray-500 to-gray-600 rounded-xl p-3 text-white shadow-lg transform transition-all hover:scale-105">
                            <div className="flex items-center justify-between mb-1">
                                <Clock className="w-7 h-7 opacity-80" />
                                <PieChart className="w-5 h-5 opacity-80" />
                            </div>
                            <p className="text-3xl font-black mb-0.5">{statistics.notStarted}</p>
                            <p className="text-xs font-medium opacity-90">Chưa</p>
                        </div>
                    </div>

                    {/* Overdue */}
                    <div className="relative group">
                        <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-red-600 rounded-xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity"></div>
                        <div className="relative bg-gradient-to-br from-orange-500 to-red-600 rounded-xl p-3 text-white shadow-lg transform transition-all hover:scale-105 animate-pulse">
                            <div className="flex items-center justify-between mb-1">
                                <AlertTriangle className="w-7 h-7 opacity-80" />
                                <div className="bg-white bg-opacity-20 rounded-lg px-2 py-0.5 text-xs font-bold">
                                    {statistics.overdueRate}%
                                </div>
                            </div>
                            <p className="text-3xl font-black mb-0.5">{statistics.overdue}</p>
                            <p className="text-xs font-medium opacity-90">Trễ</p>
                        </div>
                    </div>

                    {/* Approved */}
                    <div className="relative group">
                        <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-blue-600 rounded-xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity"></div>
                        <div className="relative bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl p-3 text-white shadow-lg transform transition-all hover:scale-105">
                            <div className="flex items-center justify-between mb-1">
                                <Award className="w-7 h-7 opacity-80" />
                                <div className="bg-white bg-opacity-20 rounded-lg px-2 py-0.5 text-xs font-bold">
                                    {statistics.approvalRate}%
                                </div>
                            </div>
                            <p className="text-3xl font-black mb-0.5">{statistics.approved}</p>
                            <p className="text-xs font-medium opacity-90">Duyệt</p>
                        </div>
                    </div>
                </div>

                {/* Charts Row 1 - COMPACT */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-3">
                    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-3">
                        {isChartReady && statusPieData ? (
                            <HighchartsReact highcharts={Highcharts} options={statusPieData} />
                        ) : (
                            <div className="h-[280px] flex items-center justify-center text-gray-400">
                                <RefreshCw className="w-6 h-6 animate-spin" />
                            </div>
                        )}
                    </div>
                    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-3">
                        {isChartReady && timelineData ? (
                            <HighchartsReact highcharts={Highcharts} options={timelineData} />
                        ) : (
                            <div className="h-[280px] flex items-center justify-center text-gray-400">
                                <RefreshCw className="w-6 h-6 animate-spin" />
                            </div>
                        )}
                    </div>
                </div>

                {/* Charts Row 2 - COMPACT */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {/* Completion Chart */}
                    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-3">
                        {isChartReady && completionByEmployee.options ? (
                            <>
                                <HighchartsReact highcharts={Highcharts} options={completionByEmployee.options} />

                                {completionByEmployee.data.length > 0 && (
                                    <div className="mt-3">
                                        <div className="flex items-center justify-between mb-2">
                                            <h3 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
                                                <FileText className="w-4 h-4 text-green-600" />
                                                Chi tiết
                                            </h3>
                                        </div>

                                        <div className="overflow-x-auto rounded-lg border border-gray-200">
                                            <table className="w-full text-xs">
                                                <thead className="bg-gradient-to-r from-green-50 to-emerald-50">
                                                    <tr>
                                                        <th className="px-3 py-2 text-left font-bold text-gray-700">Nhân viên</th>
                                                        <th className="px-3 py-2 text-center font-bold text-green-700">Đúng</th>
                                                        <th className="px-3 py-2 text-center font-bold text-red-700">Trễ</th>
                                                        <th className="px-3 py-2 text-center font-bold text-gray-700">Tổng</th>
                                                        <th className="px-3 py-2 text-center font-bold text-gray-700">% Trễ</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-200">
                                                    {completionByEmployee.data
                                                        .slice((completionPage - 1) * rowsPerPage, completionPage * rowsPerPage)
                                                        .map(([emp, data], idx) => {
                                                            const total = data.onTime + data.late;
                                                            const lateRatio = total > 0 ? ((data.late / total) * 100).toFixed(1) : '0.0';
                                                            return (
                                                                <tr key={idx} className="hover:bg-gray-50">
                                                                    <td className="px-3 py-2 font-medium text-gray-900">{getUserName(emp)}</td>
                                                                    <td className="px-3 py-2 text-center">
                                                                        <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">
                                                                            {data.onTime}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-3 py-2 text-center">
                                                                        <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">
                                                                            {data.late}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-3 py-2 text-center">
                                                                        <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full font-bold">
                                                                            {total}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-3 py-2 text-center">
                                                                        <span className={`px-2 py-0.5 rounded-full font-bold ${parseFloat(lateRatio) > 20 ? 'bg-red-100 text-red-700' :
                                                                                parseFloat(lateRatio) > 10 ? 'bg-yellow-100 text-yellow-700' :
                                                                                    'bg-green-100 text-green-700'
                                                                            }`}>
                                                                            {lateRatio}%
                                                                        </span>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                </tbody>
                                            </table>
                                        </div>

                                        {completionByEmployee.data.length > rowsPerPage && (
                                            <div className="flex justify-between items-center mt-3">
                                                <button
                                                    onClick={() => setCompletionPage(p => Math.max(1, p - 1))}
                                                    disabled={completionPage === 1}
                                                    className="px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg disabled:from-gray-300 disabled:to-gray-400 text-xs font-bold"
                                                >
                                                    ← Trước
                                                </button>
                                                <span className="text-xs font-medium text-gray-600">
                                                    Trang <span className="font-bold text-indigo-600">{completionPage}</span> / {Math.ceil(completionByEmployee.data.length / rowsPerPage)}
                                                </span>
                                                <button
                                                    onClick={() => setCompletionPage(p => p + 1)}
                                                    disabled={completionPage * rowsPerPage >= completionByEmployee.data.length}
                                                    className="px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg disabled:from-gray-300 disabled:to-gray-400 text-xs font-bold"
                                                >
                                                    Sau →
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="h-[320px] flex items-center justify-center text-gray-400">
                                <div className="text-center">
                                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                                    <p className="text-xs">Đang tải...</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Department Completion Chart */}
                    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-3">
                        {isChartReady && completionByDepartment.options ? (
                            <>
                                <HighchartsReact highcharts={Highcharts} options={completionByDepartment.options} />

                                {completionByDepartment.data.length > 0 && (
                                    <div className="mt-3">
                                        <div className="flex items-center justify-between mb-2">
                                            <h3 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
                                                <FileText className="w-4 h-4 text-green-600" />
                                                Chi tiết phòng ban
                                            </h3>
                                        </div>

                                        <div className="overflow-x-auto rounded-lg border border-gray-200">
                                            <table className="w-full text-xs">
                                                <thead className="bg-gradient-to-r from-green-50 to-emerald-50">
                                                    <tr>
                                                        <th className="px-3 py-2 text-left font-bold text-gray-700">Phòng ban</th>
                                                        <th className="px-3 py-2 text-center font-bold text-green-700">Đúng</th>
                                                        <th className="px-3 py-2 text-center font-bold text-red-700">Trễ</th>
                                                        <th className="px-3 py-2 text-center font-bold text-gray-700">Tổng</th>
                                                        <th className="px-3 py-2 text-center font-bold text-gray-700">% Trễ</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-200">
                                                    {completionByDepartment.data
                                                        .slice((departmentPage - 1) * rowsPerPage, departmentPage * rowsPerPage)
                                                        .map(([dept, data], idx) => {
                                                            const total = data.onTime + data.late;
                                                            const lateRatio = total > 0 ? ((data.late / total) * 100).toFixed(1) : '0.0';
                                                            return (
                                                                <tr key={idx} className="hover:bg-gray-50">
                                                                    <td className="px-3 py-2 font-medium text-gray-900">{dept}</td>
                                                                    <td className="px-3 py-2 text-center">
                                                                        <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">
                                                                            {data.onTime}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-3 py-2 text-center">
                                                                        <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">
                                                                            {data.late}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-3 py-2 text-center">
                                                                        <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full font-bold">
                                                                            {total}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-3 py-2 text-center">
                                                                        <span className={`px-2 py-0.5 rounded-full font-bold ${parseFloat(lateRatio) > 20 ? 'bg-red-100 text-red-700' :
                                                                                parseFloat(lateRatio) > 10 ? 'bg-yellow-100 text-yellow-700' :
                                                                                    'bg-green-100 text-green-700'
                                                                            }`}>
                                                                            {lateRatio}%
                                                                        </span>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                </tbody>
                                            </table>
                                        </div>

                                        {completionByDepartment.data.length > rowsPerPage && (
                                            <div className="flex justify-between items-center mt-3">
                                                <button
                                                    onClick={() => setDepartmentPage(p => Math.max(1, p - 1))}
                                                    disabled={departmentPage === 1}
                                                    className="px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg disabled:from-gray-300 disabled:to-gray-400 text-xs font-bold"
                                                >
                                                    ← Trước
                                                </button>
                                                <span className="text-xs font-medium text-gray-600">
                                                    Trang <span className="font-bold text-indigo-600">{departmentPage}</span> / {Math.ceil(completionByDepartment.data.length / rowsPerPage)}
                                                </span>
                                                <button
                                                    onClick={() => setDepartmentPage(p => p + 1)}
                                                    disabled={departmentPage * rowsPerPage >= completionByDepartment.data.length}
                                                    className="px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg disabled:from-gray-300 disabled:to-gray-400 text-xs font-bold"
                                                >
                                                    Sau →
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="h-[320px] flex items-center justify-center text-gray-400">
                                <div className="text-center">
                                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                                    <p className="text-xs">Đang tải...</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <ToastContainer
                position="top-right"
                autoClose={2500}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                pauseOnHover
                theme="light"
                className="mt-12"
            />
        </div>
    );
};

export default StatisticsManagement;