import React, { useState, useEffect } from 'react';
import {
    ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus,
    Eye, User, Clock, AlertTriangle, CheckCircle2, Target,
    Filter, Building, X, PlayCircle, FileText, PauseCircle,
    Ban, TrendingUp, Edit, Trash2, XCircle, RefreshCw,
    CircleDot, AlertCircle, CheckCheck, Play, Users,
    Upload, Image as ImageIcon, BarChart3, Globe, UserCircle
} from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import authUtils from '../utils/authUtils';

const CalendarView = () => {
    // State Management
    const [tasks, setTasks] = useState([]);
    const [users, setUsers] = useState([]);
    const [departments, setDepartments] = useState([]);

    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(null);
    const [showDayModal, setShowDayModal] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);

    const [selectedTask, setSelectedTask] = useState(null);
    const [taskToDelete, setTaskToDelete] = useState(null);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditMode, setIsEditMode] = useState(false);

    const [filterStatus, setFilterStatus] = useState('TẤT CẢ');
    const [filterPriority, setFilterPriority] = useState('TẤT CẢ');
    const [showFilters, setShowFilters] = useState(false);

    const [isAdmin, setIsAdmin] = useState(false);
    const [isManager, setIsManager] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);

    const [reportImages, setReportImages] = useState([]);
    const [uploadedImageIds, setUploadedImageIds] = useState([]);

    const [activeTab, setActiveTab] = useState('company');

    const [deadlineDate, setDeadlineDate] = useState('');
    const [deadlineTime, setDeadlineTime] = useState('12:00');

    // Generate time options
    const generateTimeOptions = () => {
        const options = [];
        for (let hour = 0; hour < 24; hour++) {
            for (let minute = 0; minute < 60; minute += 15) {
                const h = String(hour).padStart(2, '0');
                const m = String(minute).padStart(2, '0');
                options.push(`${h}:${m}`);
            }
        }
        return options;
    };

    const timeOptions = generateTimeOptions();

    const getCurrentDateTime = () => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    const taskTypes = ['Giao việc', 'Lên lịch làm việc'];
    const priorities = ['Cao', 'Trung bình', 'Thấp'];
    const statuses = [
        'Chưa thực hiện',
        'Đang thực hiện',
        'Đã hoàn thành',
        'Trễ',
        'Hoàn thành trễ',
        'Huỷ'
    ];
    const approvalStatuses = ['Chờ duyệt', 'Đã duyệt', 'Từ chối', 'Cần bổ sung'];

    const [currentTask, setCurrentTask] = useState({
        IDCV: '',
        LOAICONGVIEC: 'Giao việc',
        THOIGIANGIAOVIEC: getCurrentDateTime(),
        NGUOIGIAOVIEC: '',
        CONGVIEC: '',
        GHICHU: '',
        PHONGBANPHUTRACH: [],
        NHANVIENPHUTRACH: [],
        NGAYMONGMUON_HOANTHANH: '',
        DO_PHUC_TAP: 'Trung bình',
        TIENDO_HOANTHANH: 0,
        TINHTRANG: 'Chưa thực hiện',
        TRANGTHAIDUYET: 'Chờ duyệt',
        GHICHUDUYET: '',
        THOIGIANDUYET: '',
        LICHSUCAPNHAT: '',
        DABATDAU: false,
        THOIGIANBATDAU: '',
        THOIGIANHOANTHANH: ''
    });

    const [currentReport, setCurrentReport] = useState({
        IDBC: '',
        IDCV: '',
        NGAYBAOCAO: getCurrentDateTime(),
        NHANVIEN_BAOCAO: '',
        TRANGTHAI: '',
        NOIDUNG_BAOCAO: '',
        HINHANH_BC: [],
        GHICHU: '',
        TILE_HOANTHANH: 0,
        NGUOIKIEM: '',
        DANHGIA_HOANTHANH: '',
        NOIDUNG_DANHGIA: '',
        TRANGTHAIDUYET: 'Chờ duyệt'
    });

    // Convert Boolean Helper
    const convertToBoolean = (value) => {
        if (value === null || value === undefined) return false;
        if (typeof value === 'boolean') return value;
        if (typeof value === 'string') {
            const lower = value.toLowerCase().trim();
            return lower === 'true' || lower === '1';
        }
        if (typeof value === 'number') return value === 1 || value === true;
        return false;
    };

    // Calculate Task Status
    const calculateTaskStatus = (task) => {
        if (task.TINHTRANG === 'Huỷ') return 'Huỷ';

        const progress = parseInt(task.TIENDO_HOANTHANH) || 0;
        const started = convertToBoolean(task.DABATDAU);

        if (progress === 100) {
            const deadline = new Date(task.NGAYMONGMUON_HOANTHANH);
            const completionDate = task.THOIGIANHOANTHANH ? new Date(task.THOIGIANHOANTHANH) : new Date();
            return completionDate > deadline ? 'Hoàn thành trễ' : 'Đã hoàn thành';
        }

        if (!started) return 'Chưa thực hiện';

        const deadline = new Date(task.NGAYMONGMUON_HOANTHANH);
        const now = new Date();

        if (now > deadline && progress < 100) return 'Trễ';
        return 'Đang thực hiện';
    };

    // Fetch Functions
    const fetchTasks = async () => {
        try {
            const response = await authUtils.apiRequest('GIAOVIEC', 'Find', {});
            setTasks(Array.isArray(response) ? response : []);
        } catch (error) {
            console.error('Error fetching tasks:', error);
            toast.error('Lỗi khi tải danh sách công việc');
            setTasks([]);
        }
    };

    const fetchUsers = async () => {
        try {
            const response = await authUtils.apiRequest('DSNV', 'Find', {});
            setUsers(Array.isArray(response) ? response : []);
        } catch (error) {
            console.error('Error fetching users:', error);
            toast.error('Lỗi khi tải danh sách nhân viên');
            setUsers([]);
        }
    };

    const fetchDepartments = async () => {
        try {
            const response = await authUtils.apiRequest('CD_PHONGBAN', 'Find', {});
            setDepartments(Array.isArray(response) ? response : []);
        } catch (error) {
            console.error('Error fetching departments:', error);
            toast.error('Lỗi khi tải danh sách phòng ban');
            setDepartments([]);
        }
    };

    useEffect(() => {
        const initializeData = async () => {
            setIsLoading(true);
            try {
                const userData = authUtils.getUserData();
                setIsAdmin(userData && userData.phan_quyen === 'Admin');
                setIsManager(userData && userData.phan_quyen === 'Quản lý');
                setCurrentUser(userData);

                await Promise.all([fetchTasks(), fetchUsers(), fetchDepartments()]);
            } catch (error) {
                console.error('Error initializing data:', error);
                toast.error('Lỗi khi khởi tạo dữ liệu');
            } finally {
                setIsLoading(false);
            }
        };
        initializeData();
    }, []);

    // ===== HELPER FUNCTIONS - ĐÃ ĐƠN GIẢN HÓA =====

    const getUserName = (username) => {
        if (!username || !users || users.length === 0) return '—';
        const user = users.find(u => u.username === username);
        return user ? user.ten_nguoi_dung : username;
    };

    // ✅ ĐƠN GIẢN: Trả về trực tiếp tên phòng ban
    const getDepartmentName = (phongban) => {
        return phongban || '—';
    };

    const getUserShortName = (username) => {
        if (!username || !users || users.length === 0) return '—';
        const user = users.find(u => u.username === username);
        return user?.ten_rut_gon || user?.ten_nguoi_dung || username;
    };

    const getTaskDisplayName = (task) => {
        if (!task.NHANVIENPHUTRACH) return task.CONGVIEC;
        const firstUser = task.NHANVIENPHUTRACH.split(',')[0]?.trim();
        if (!firstUser) return task.CONGVIEC;
        const shortName = getUserShortName(firstUser);
        return `${shortName} - ${task.CONGVIEC}`;
    };

    const getTaskDisplayNameWithAllUsers = (task) => {
        if (!task.NHANVIENPHUTRACH) return task.CONGVIEC;
        const users = task.NHANVIENPHUTRACH.split(',').map(u => u.trim());
        if (users.length === 0) return task.CONGVIEC;
        if (users.length === 1) {
            const shortName = getUserShortName(users[0]);
            return `${shortName} - ${task.CONGVIEC}`;
        }
        const firstShortName = getUserShortName(users[0]);
        return `${firstShortName} (+${users.length - 1}) - ${task.CONGVIEC}`;
    };

    const getPriorityConfig = (priority) => {
        switch (priority) {
            case 'Cao':
                return { color: 'bg-red-50 text-red-700 border-red-200', icon: <AlertTriangle className="w-3.5 h-3.5" />, gradient: 'from-red-500 to-pink-600' };
            case 'Trung bình':
                return { color: 'bg-yellow-50 text-yellow-700 border-yellow-200', icon: <AlertCircle className="w-3.5 h-3.5" />, gradient: 'from-yellow-500 to-orange-500' };
            case 'Thấp':
                return { color: 'bg-green-50 text-green-700 border-green-200', icon: <CheckCircle2 className="w-3.5 h-3.5" />, gradient: 'from-green-500 to-emerald-600' };
            default:
                return { color: 'bg-gray-50 text-gray-600 border-gray-200', icon: <CircleDot className="w-3.5 h-3.5" />, gradient: 'from-gray-400 to-gray-500' };
        }
    };

    const getStatusConfig = (status) => {
        switch (status) {
            case 'Chưa thực hiện':
                return { color: 'bg-gray-50 text-gray-700 border-gray-200', icon: <PauseCircle className="w-3.5 h-3.5" />, bgColor: 'bg-gray-100', borderColor: 'border-gray-300' };
            case 'Đang thực hiện':
                return { color: 'bg-blue-50 text-blue-700 border-blue-200', icon: <PlayCircle className="w-3.5 h-3.5" />, bgColor: 'bg-blue-100', borderColor: 'border-blue-300' };
            case 'Đã hoàn thành':
                return { color: 'bg-green-50 text-green-700 border-green-200', icon: <CheckCircle2 className="w-3.5 h-3.5" />, bgColor: 'bg-green-100', borderColor: 'border-green-300' };
            case 'Trễ':
                return { color: 'bg-red-50 text-red-700 border-red-200', icon: <AlertTriangle className="w-3.5 h-3.5" />, bgColor: 'bg-red-100', borderColor: 'border-red-300' };
            case 'Hoàn thành trễ':
                return { color: 'bg-yellow-50 text-yellow-700 border-yellow-200', icon: <CheckCheck className="w-3.5 h-3.5" />, bgColor: 'bg-yellow-100', borderColor: 'border-yellow-300' };
            case 'Huỷ':
                return { color: 'bg-red-50 text-red-700 border-red-200', icon: <Ban className="w-3.5 h-3.5" />, bgColor: 'bg-red-100', borderColor: 'border-red-300' };
            default:
                return { color: 'bg-gray-50 text-gray-600 border-gray-200', icon: <CircleDot className="w-3.5 h-3.5" />, bgColor: 'bg-gray-100', borderColor: 'border-gray-300' };
        }
    };

    const getApprovalStatusConfig = (status) => {
        switch (status) {
            case 'Đã duyệt':
                return { color: 'bg-green-50 text-green-700 border-green-200', icon: <CheckCircle2 className="w-3.5 h-3.5" /> };
            case 'Chờ duyệt':
                return { color: 'bg-yellow-50 text-yellow-700 border-yellow-200', icon: <Clock className="w-3.5 h-3.5" /> };
            case 'Từ chối':
                return { color: 'bg-red-50 text-red-700 border-red-200', icon: <XCircle className="w-3.5 h-3.5" /> };
            case 'Cần bổ sung':
                return { color: 'bg-orange-50 text-orange-700 border-orange-200', icon: <AlertCircle className="w-3.5 h-3.5" /> };
            default:
                return { color: 'bg-gray-50 text-gray-600 border-gray-200', icon: <Clock className="w-3.5 h-3.5" /> };
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '—';
        try {
            const date = new Date(dateString);
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            return `${day}/${month}/${year} ${hours}:${minutes}`;
        } catch (error) {
            return '—';
        }
    };

    // ===== VISIBLE TASKS LOGIC =====
    const getVisibleTasks = () => {
        if (!currentUser) return [];

        // Tab "Cá nhân": Chỉ hiển thị tasks được giao cho user hiện tại
        if (activeTab === 'personal') {
            return tasks.filter(task => {
                const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
                return taskUsers.includes(currentUser.username);
            });
        }

        // Tab "Toàn công ty": Logic theo quyền
        if (isAdmin) {
            return tasks;
        }

        if (isManager) {
            return tasks.filter(task => {
                if (task.NGUOIGIAOVIEC === currentUser.username) return true;
                const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
                return taskUsers.some(username => {
                    const user = users.find(u => u.username === username);
                    return user && user.phong === currentUser.phong;
                });
            });
        }

        return tasks.filter(task => {
            const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
            return taskUsers.includes(currentUser.username) || task.NGUOIGIAOVIEC === currentUser.username;
        });
    };

    // Calendar Functions
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthName = currentDate.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const daysInMonth = lastDayOfMonth.getDate();
    const startingDayOfWeek = firstDayOfMonth.getDay();

    const calendarDays = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
        calendarDays.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
        calendarDays.push(day);
    }

    const getTasksForDate = (day) => {
        if (!day) return [];

        const dateToCheck = new Date(year, month, day);
        const startOfDay = new Date(dateToCheck.setHours(0, 0, 0, 0));
        const endOfDay = new Date(dateToCheck.setHours(23, 59, 59, 999));

        const visibleTasks = getVisibleTasks();

        return visibleTasks.filter(task => {
            const deadline = new Date(task.NGAYMONGMUON_HOANTHANH);
            const isInDate = deadline >= startOfDay && deadline <= endOfDay;

            if (!isInDate) return false;

            const actualStatus = calculateTaskStatus(task);
            const matchesStatus = filterStatus === 'TẤT CẢ' || actualStatus === filterStatus;
            const matchesPriority = filterPriority === 'TẤT CẢ' || task.DO_PHUC_TAP === filterPriority;

            return matchesStatus && matchesPriority;
        });
    };

    const isToday = (day) => {
        const today = new Date();
        return day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
    };

    const goToPreviousMonth = () => {
        setCurrentDate(new Date(year, month - 1, 1));
    };

    const goToNextMonth = () => {
        setCurrentDate(new Date(year, month + 1, 1));
    };

    const goToToday = () => {
        setCurrentDate(new Date());
    };

    const handleDayClick = (day) => {
        if (!day) return;
        setSelectedDate(day);
        setShowDayModal(true);
    };

    const getDayBorderColor = (day) => {
        if (!day) return '';
        const tasksForDay = getTasksForDate(day);
        if (tasksForDay.length === 0) return '';

        const hasOverdue = tasksForDay.some(task => calculateTaskStatus(task) === 'Trễ');
        const hasInProgress = tasksForDay.some(task => calculateTaskStatus(task) === 'Đang thực hiện');
        const hasCompleted = tasksForDay.some(task => {
            const status = calculateTaskStatus(task);
            return status === 'Đã hoàn thành' || status === 'Hoàn thành trễ';
        });

        if (hasOverdue) return 'border-red-500';
        if (hasInProgress) return 'border-blue-500';
        if (hasCompleted) return 'border-green-500';
        return 'border-gray-400';
    };

    const getTabTaskCount = (tabType) => {
        if (!currentUser) return 0;

        if (tabType === 'personal') {
            return tasks.filter(task => {
                const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
                return taskUsers.includes(currentUser.username);
            }).length;
        }

        // Company tab
        if (isAdmin) {
            return tasks.length;
        }

        if (isManager) {
            return tasks.filter(task => {
                if (task.NGUOIGIAOVIEC === currentUser.username) return true;
                const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
                return taskUsers.some(username => {
                    const user = users.find(u => u.username === username);
                    return user && user.phong === currentUser.phong;
                });
            }).length;
        }

        return tasks.filter(task => {
            const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
            return taskUsers.includes(currentUser.username) || task.NGUOIGIAOVIEC === currentUser.username;
        }).length;
    };

    // ===== TASK ACTIONS =====

    const handleOpenModal = (task = null) => {
        try {
            if (task) {
                if (!isAdmin) {
                    toast.error('Bạn không có quyền sửa công việc!');
                    return;
                }
                setIsEditMode(true);

                // Tách datetime thành date và time
                if (task.NGAYMONGMUON_HOANTHANH) {
                    const dt = new Date(task.NGAYMONGMUON_HOANTHANH);
                    const dateStr = dt.toISOString().split('T')[0];
                    const timeStr = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
                    setDeadlineDate(dateStr);
                    setDeadlineTime(timeStr);
                }

                setCurrentTask({
                    ...task,
                    PHONGBANPHUTRACH: Array.isArray(task.PHONGBANPHUTRACH)
                        ? task.PHONGBANPHUTRACH
                        : (task.PHONGBANPHUTRACH ? task.PHONGBANPHUTRACH.split(',').map(s => s.trim()) : []),
                    NHANVIENPHUTRACH: Array.isArray(task.NHANVIENPHUTRACH)
                        ? task.NHANVIENPHUTRACH
                        : (task.NHANVIENPHUTRACH ? task.NHANVIENPHUTRACH.split(',').map(s => s.trim()) : [])
                });
            } else {
                setIsEditMode(false);
                const userDept = currentUser?.phong || '';

                let defaultTaskType = 'Giao việc';
                let defaultDepts = [];
                let defaultUsers = [];

                if (isAdmin) {
                    defaultTaskType = 'Giao việc';
                    defaultDepts = [];
                    defaultUsers = [];
                } else if (isManager) {
                    defaultTaskType = 'Giao việc';
                    defaultDepts = [];
                    defaultUsers = [];
                } else {
                    defaultTaskType = 'Lên lịch làm việc';
                    defaultDepts = userDept ? [userDept] : [];
                    defaultUsers = [currentUser?.username || ''];
                }

                setDeadlineDate('');
                setDeadlineTime('12:00');

                setCurrentTask({
                    IDCV: '',
                    LOAICONGVIEC: defaultTaskType,
                    THOIGIANGIAOVIEC: getCurrentDateTime(),
                    NGUOIGIAOVIEC: currentUser?.username || '',
                    CONGVIEC: '',
                    GHICHU: '',
                    PHONGBANPHUTRACH: defaultDepts,
                    NHANVIENPHUTRACH: defaultUsers,
                    NGAYMONGMUON_HOANTHANH: '',
                    DO_PHUC_TAP: 'Trung bình',
                    TIENDO_HOANTHANH: 0,
                    TINHTRANG: 'Chưa thực hiện',
                    TRANGTHAIDUYET: 'Chờ duyệt',
                    GHICHUDUYET: '',
                    THOIGIANDUYET: '',
                    LICHSUCAPNHAT: '',
                    DABATDAU: false,
                    THOIGIANBATDAU: '',
                    THOIGIANHOANTHANH: ''
                });
            }
            setShowModal(true);
        } catch (error) {
            console.error('Error opening modal:', error);
            toast.error('Lỗi khi mở form');
        }
    };

    const handleTaskTypeChange = (newType) => {
        const userDept = currentUser?.phong || '';

        if (newType === 'Lên lịch làm việc') {
            setCurrentTask(prev => ({
                ...prev,
                LOAICONGVIEC: newType,
                PHONGBANPHUTRACH: userDept ? [userDept] : [],
                NHANVIENPHUTRACH: [currentUser?.username || '']
            }));
        } else {
            if (isAdmin || isManager) {
                setCurrentTask(prev => ({
                    ...prev,
                    LOAICONGVIEC: newType,
                    PHONGBANPHUTRACH: [],
                    NHANVIENPHUTRACH: []
                }));
            }
        }
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setIsEditMode(false);
    };

    const handleOpenDetailModal = (task) => {
        setSelectedTask(task);
        setShowDetailModal(true);
    };

    const handleCloseDetailModal = () => {
        setShowDetailModal(false);
        setSelectedTask(null);
    };

    const validateTask = (task) => {
        const errors = [];
        if (!task.CONGVIEC) errors.push('Tên công việc không được để trống');
        if (!task.LOAICONGVIEC) errors.push('Loại công việc không được để trống');
        if (isAdmin || isManager || task.LOAICONGVIEC === 'Giao việc') {
            if (!task.NHANVIENPHUTRACH || task.NHANVIENPHUTRACH.length === 0) {
                errors.push('Nhân viên phụ trách không được để trống');
            }
        }
        if (!task.NGAYMONGMUON_HOANTHANH) errors.push('Ngày mong muốn hoàn thành không được để trống');
        return errors;
    };

    const handleSaveTask = async () => {
        if (isSubmitting) return;

        if (isEditMode && !isAdmin) {
            toast.error('Bạn không có quyền sửa công việc!');
            return;
        }

        try {
            setIsSubmitting(true);

            if (!deadlineDate) {
                toast.error('Vui lòng chọn ngày hoàn thành');
                setIsSubmitting(false);
                return;
            }

            if (!deadlineTime) {
                toast.error('Vui lòng chọn giờ hoàn thành');
                setIsSubmitting(false);
                return;
            }

            const [year, month, day] = deadlineDate.split('-');
            const [hour, minute] = deadlineTime.split(':');
            const deadlineDateTimeFormatted = `${month}/${day}/${year} ${hour}:${minute}:00`;

            const taskWithDeadline = {
                ...currentTask,
                NGAYMONGMUON_HOANTHANH: deadlineDateTimeFormatted
            };

            const errors = validateTask(taskWithDeadline);
            if (errors.length > 0) {
                toast.error(errors.join('\n'));
                setIsSubmitting(false);
                return;
            }

            let taskToSave = {
                ...taskWithDeadline,
                PHONGBANPHUTRACH: Array.isArray(taskWithDeadline.PHONGBANPHUTRACH)
                    ? taskWithDeadline.PHONGBANPHUTRACH.join(',')
                    : taskWithDeadline.PHONGBANPHUTRACH,
                NHANVIENPHUTRACH: Array.isArray(taskWithDeadline.NHANVIENPHUTRACH)
                    ? taskWithDeadline.NHANVIENPHUTRACH.join(',')
                    : taskWithDeadline.NHANVIENPHUTRACH,
            };

            if (!isEditMode) {
                taskToSave.TINHTRANG = 'Chưa thực hiện';
                taskToSave.DABATDAU = false;
                taskToSave.THOIGIANBATDAU = '';
                taskToSave.THOIGIANHOANTHANH = '';
                taskToSave.TIENDO_HOANTHANH = 0;
            }

            const historyEntry = `${getCurrentDateTime()}: ${isEditMode ? 'Cập nhật' : 'Tạo mới'} bởi ${currentUser?.username}`;

            if (taskToSave.LICHSUCAPNHAT) {
                taskToSave.LICHSUCAPNHAT += `; ${historyEntry}`;
            } else {
                taskToSave.LICHSUCAPNHAT = historyEntry;
            }

            if (isEditMode) {
                await authUtils.apiRequest('GIAOVIEC', 'Edit', {
                    "Rows": [taskToSave]
                });
                toast.success('Cập nhật công việc thành công!');
            } else {
                taskToSave.IDCV = `CV${Date.now()}`;
                await authUtils.apiRequest('GIAOVIEC', 'Add', {
                    "Rows": [taskToSave]
                });
                toast.success('Thêm công việc mới thành công!');
            }

            await fetchTasks();
            handleCloseModal();
        } catch (error) {
            console.error('Error saving task:', error);
            toast.error('Có lỗi xảy ra: ' + (error.message || 'Không thể lưu thông tin công việc'));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleStartTask = async (task) => {
        const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
        if (!currentUser || !taskUsers.includes(currentUser.username)) {
            toast.error('Bạn không phải người được giao việc này!');
            return;
        }

        const started = convertToBoolean(task.DABATDAU);
        if (started) {
            toast.info('Công việc đã được bắt đầu!');
            return;
        }

        if (task.TINHTRANG === 'Huỷ') {
            toast.error('Không thể bắt đầu công việc đã hủy!');
            return;
        }

        try {
            const currentDateTime = getCurrentDateTime();
            const updatedTask = {
                ...task,
                DABATDAU: true,
                THOIGIANBATDAU: currentDateTime,
                TINHTRANG: 'Đang thực hiện',
                TIENDO_HOANTHANH: Math.max(parseInt(task.TIENDO_HOANTHANH) || 0, 1),
                LICHSUCAPNHAT: `${task.LICHSUCAPNHAT || ''}; ${currentDateTime}: Bắt đầu làm việc bởi ${currentUser.username}`
            };

            await authUtils.apiRequest('GIAOVIEC', 'Edit', { "Rows": [updatedTask] });
            toast.success('Đã bắt đầu công việc!');
            await fetchTasks();
        } catch (error) {
            console.error('Error starting task:', error);
            toast.error('Lỗi khi bắt đầu công việc: ' + error.message);
        }
    };

    const handleOpenReportModal = (task) => {
        const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
        if (!currentUser || !taskUsers.includes(currentUser.username)) {
            toast.error('Bạn không phải người được giao việc này!');
            return;
        }

        const started = convertToBoolean(task.DABATDAU);
        if (!started) {
            toast.error('Vui lòng bấm "Bắt đầu" trước khi báo cáo!');
            return;
        }

        const actualStatus = calculateTaskStatus(task);
        if (actualStatus === 'Đã hoàn thành' || actualStatus === 'Hoàn thành trễ') {
            toast.error('Công việc đã hoàn thành!');
            return;
        }

        if (actualStatus === 'Huỷ') {
            toast.error('Công việc đã bị hủy!');
            return;
        }

        setCurrentReport({
            IDBC: `BC${Date.now()}`,
            IDCV: task.IDCV,
            NGAYBAOCAO: getCurrentDateTime(),
            NHANVIEN_BAOCAO: currentUser.username,
            TRANGTHAI: actualStatus,
            NOIDUNG_BAOCAO: '',
            HINHANH_BC: [],
            GHICHU: '',
            TILE_HOANTHANH: task.TIENDO_HOANTHANH || 0,
            NGUOIKIEM: task.NGUOIGIAOVIEC,
            DANHGIA_HOANTHANH: '',
            NOIDUNG_DANHGIA: '',
            TRANGTHAIDUYET: 'Chờ duyệt'
        });
        setSelectedTask(task);
        setReportImages([]);
        setUploadedImageIds([]);
        setShowReportModal(true);
    };

    const handleReportImageUpload = async (files) => {
        if (!files || files.length === 0) return;

        try {
            const toastId = toast.loading(`Đang tải ${files.length} ảnh lên...`);
            const uploadPromises = Array.from(files).map(async (file) => {
                if (authUtils.validateImage && typeof authUtils.validateImage === 'function') {
                    const validation = authUtils.validateImage(file);
                    if (!validation.isValid) throw new Error(validation.errors.join(', '));
                }
                return authUtils.uploadImage(file);
            });

            const results = await Promise.all(uploadPromises);
            const imageRows = results.map((result, index) => ({
                IDHINHANH: `IMG${Date.now()}_${index}`,
                HINHANH: result.url
            }));

            await authUtils.apiRequest('IMAGE', 'Add', { "Rows": imageRows });

            const imageIds = imageRows.map(img => img.IDHINHANH);
            setUploadedImageIds(prev => [...prev, ...imageIds]);
            setReportImages(prev => [...prev, ...results.map(r => r.url)]);

            toast.update(toastId, {
                render: `Tải ${files.length} ảnh thành công`,
                type: "success",
                isLoading: false,
                autoClose: 2000
            });
        } catch (error) {
            console.error('Error uploading images:', error);
            toast.error('Lỗi khi tải ảnh: ' + error.message);
        }
    };

    const handleRemoveReportImage = (index) => {
        setReportImages(prev => prev.filter((_, i) => i !== index));
        setUploadedImageIds(prev => prev.filter((_, i) => i !== index));
    };

    const handleSaveReport = async () => {
        if (isSubmitting) return;

        try {
            setIsSubmitting(true);

            if (!currentReport.NOIDUNG_BAOCAO || currentReport.NOIDUNG_BAOCAO.trim() === '') {
                toast.error('Nội dung báo cáo không được để trống');
                setIsSubmitting(false);
                return;
            }

            const progress = parseInt(currentReport.TILE_HOANTHANH);
            if (isNaN(progress) || progress < 0 || progress > 100) {
                toast.error('Tỷ lệ hoàn thành phải từ 0-100%');
                setIsSubmitting(false);
                return;
            }

            const reportToSave = {
                ...currentReport,
                TILE_HOANTHANH: progress,
                HINHANH_BC: uploadedImageIds.join(',')
            };

            await authUtils.apiRequest('BaoCaoCV', 'Add', { "Rows": [reportToSave] });

            const deadline = new Date(selectedTask.NGAYMONGMUON_HOANTHANH);
            const now = new Date();

            let newStatus;
            let completionTime = selectedTask.THOIGIANHOANTHANH || '';

            if (progress === 100) {
                completionTime = getCurrentDateTime();
                newStatus = now > deadline ? 'Hoàn thành trễ' : 'Đã hoàn thành';
            } else if (progress > 0) {
                newStatus = now > deadline ? 'Trễ' : 'Đang thực hiện';
            } else {
                newStatus = convertToBoolean(selectedTask.DABATDAU) ? 'Đang thực hiện' : 'Chưa thực hiện';
            }

            const updatedTask = {
                ...selectedTask,
                TIENDO_HOANTHANH: progress,
                TINHTRANG: newStatus,
                THOIGIANHOANTHANH: completionTime,
                LICHSUCAPNHAT: `${selectedTask.LICHSUCAPNHAT || ''}; ${getCurrentDateTime()}: Báo cáo ${progress}% bởi ${currentUser.username}`
            };

            await authUtils.apiRequest('GIAOVIEC', 'Edit', { "Rows": [updatedTask] });
            toast.success(`Báo cáo công việc thành công! Trạng thái: ${newStatus}`);
            await fetchTasks();
            setShowReportModal(false);
            setReportImages([]);
            setUploadedImageIds([]);
        } catch (error) {
            console.error('Error saving report:', error);
            toast.error('Lỗi khi lưu báo cáo: ' + (error.message || 'Vui lòng thử lại'));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCancelTask = async (task) => {
        const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
        if (!currentUser || !taskUsers.includes(currentUser.username)) {
            toast.error('Bạn không phải người được giao việc này!');
            return;
        }

        try {
            const updatedTask = {
                ...task,
                TINHTRANG: 'Huỷ',
                LICHSUCAPNHAT: `${task.LICHSUCAPNHAT || ''}; ${getCurrentDateTime()}: Hủy việc bởi ${currentUser.username}`
            };

            await authUtils.apiRequest('GIAOVIEC', 'Edit', { "Rows": [updatedTask] });
            toast.success('Đã hủy công việc!');
            await fetchTasks();
        } catch (error) {
            console.error('Error canceling task:', error);
            toast.error('Lỗi khi hủy công việc');
        }
    };

    const handleOpenDeleteConfirmation = (task) => {
        if (!isAdmin) {
            toast.error('Bạn không có quyền xóa công việc!');
            return;
        }
        setTaskToDelete(task);
        setShowDeleteConfirmation(true);
    };

    const handleCloseDeleteConfirmation = () => {
        setShowDeleteConfirmation(false);
        setTaskToDelete(null);
    };

    const handleDeleteTask = async () => {
        if (!taskToDelete) return;

        try {
            setIsDeleting(true);
            await authUtils.apiRequest('GIAOVIEC', 'Delete', { "Rows": [{ "IDCV": taskToDelete.IDCV }] });
            toast.success('Xóa công việc thành công!');
            await fetchTasks();
            handleCloseDeleteConfirmation();
        } catch (error) {
            console.error('Error deleting task:', error);
            toast.error('Có lỗi xảy ra khi xóa công việc');
        } finally {
            setIsDeleting(false);
        }
    };

    // ✅ ĐƠN GIẢN HÓA: Lọc user theo tên phòng ban trực tiếp
    const getFilteredUsers = () => {
        if (!currentTask.PHONGBANPHUTRACH || currentTask.PHONGBANPHUTRACH.length === 0) {
            if (isAdmin) {
                return users;
            } else if (isManager) {
                return users.filter(user => user.phong === currentUser?.phong);
            } else {
                return users.filter(user => user.username === currentUser?.username);
            }
        }

        let filteredUsers = users.filter(user =>
            currentTask.PHONGBANPHUTRACH.includes(user.phong)
        );

        if (isManager && !isAdmin) {
            filteredUsers = filteredUsers.filter(user => user.phong === currentUser?.phong);
        } else if (!isAdmin && !isManager) {
            filteredUsers = filteredUsers.filter(user => user.username === currentUser?.username);
        }

        return filteredUsers;
    };

    // ✅ ĐƠN GIẢN HÓA: Chọn phòng ban bằng tên trực tiếp
    const handleDepartmentSelect = (phongban) => {
        const newDepartments = currentTask.PHONGBANPHUTRACH.includes(phongban)
            ? currentTask.PHONGBANPHUTRACH.filter(name => name !== phongban)
            : [...currentTask.PHONGBANPHUTRACH, phongban];

        setCurrentTask(prev => ({
            ...prev,
            PHONGBANPHUTRACH: newDepartments,
            NHANVIENPHUTRACH: prev.NHANVIENPHUTRACH.filter(username => {
                const user = users.find(u => u.username === username);
                return user && newDepartments.includes(user.phong);
            })
        }));
    };

    const handleUserSelect = (username) => {
        const newUsers = currentTask.NHANVIENPHUTRACH.includes(username)
            ? currentTask.NHANVIENPHUTRACH.filter(id => id !== username)
            : [...currentTask.NHANVIENPHUTRACH, username];

        setCurrentTask(prev => ({
            ...prev,
            NHANVIENPHUTRACH: newUsers
        }));
    };

    const handleInputChange = (field, value) => {
        try {
            setCurrentTask(prev => ({
                ...prev,
                [field]: value
            }));
        } catch (error) {
            console.error('Error in handleInputChange:', error);
            toast.error('Lỗi khi cập nhật thông tin');
        }
    };

    const selectedDateTasks = selectedDate ? getTasksForDate(selectedDate) : [];
    const statusFilterOptions = ['TẤT CẢ', ...statuses];
    const priorityFilterOptions = ['TẤT CẢ', ...priorities];

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="relative">
                        <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 border-t-indigo-600 mx-auto mb-4"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Target className="w-6 h-6 text-indigo-600 animate-pulse" />
                        </div>
                    </div>
                    <p className="text-gray-600 font-medium">Đang tải dữ liệu...</p>
                    <p className="text-gray-400 text-sm mt-1">Vui lòng đợi trong giây lát</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-3 lg:p-6">
            <div className="max-w-[1920px] mx-auto">
                {/* Header */}
                <div className="bg-white rounded-2xl shadow-xl p-4 lg:p-6 mb-4 border border-gray-100">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
                        <div className="flex items-center gap-3">
                            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-3 rounded-xl shadow-lg">
                                <CalendarIcon className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                                    Lịch Công Việc
                                </h1>
                                <p className="text-gray-600 text-sm flex items-center gap-1 mt-1">
                                    <BarChart3 className="w-4 h-4" />
                                    Xem công việc theo lịch tháng
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2 w-full lg:w-auto">
                            <button
                                onClick={() => setActiveTab('company')}
                                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-bold text-sm transition-all duration-300 transform hover:scale-[1.02] ${activeTab === 'company'
                                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg'
                                    : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                                    }`}
                            >
                                <Globe className="w-5 h-5" />
                                <span>Toàn công ty</span>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${activeTab === 'company'
                                    ? 'bg-white bg-opacity-20 text-white'
                                    : 'bg-gray-200 text-gray-700'
                                    }`}>
                                    {getTabTaskCount('company')}
                                </span>
                            </button>

                            <button
                                onClick={() => setActiveTab('personal')}
                                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-bold text-sm transition-all duration-300 transform hover:scale-[1.02] ${activeTab === 'personal'
                                    ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg'
                                    : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                                    }`}
                            >
                                <UserCircle className="w-5 h-5" />
                                <span>Cá nhân</span>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${activeTab === 'personal'
                                    ? 'bg-white bg-opacity-20 text-white'
                                    : 'bg-gray-200 text-gray-700'
                                    }`}>
                                    {getTabTaskCount('personal')}
                                </span>
                            </button>

                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`flex-1 lg:flex-none px-4 py-2.5 rounded-xl border-2 transition-all duration-300 flex items-center justify-center gap-2 text-xs font-bold shadow-sm hover:shadow-md ${showFilters
                                    ? 'bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 border-indigo-300'
                                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                    }`}
                            >
                                <Filter className="w-4 h-4" />
                                {showFilters ? "Ẩn lọc" : "Bộ lọc"}
                            </button>

                            <button
                                onClick={() => handleOpenModal()}
                                className="flex-1 lg:flex-none bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 text-xs font-bold"
                            >
                                <Plus className="w-4 h-4" />
                                <span className="hidden sm:inline">
                                    {isAdmin || isManager ? 'Giao việc mới' : 'Lên lịch mới'}
                                </span>
                                <span className="sm:hidden">Thêm</span>
                            </button>
                        </div>
                    </div>

                    {/* Filters */}
                    {showFilters && (
                        <div className="bg-gradient-to-r from-gray-50 via-blue-50 to-indigo-50 p-5 rounded-xl border-2 border-gray-200 shadow-inner mb-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <h3 className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-2 uppercase tracking-wide">
                                        <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                                        Tình trạng
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {statusFilterOptions.map((status, index) => (
                                            <button
                                                key={`filter-status-${index}`}
                                                onClick={() => setFilterStatus(status)}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all transform hover:scale-105 ${filterStatus === status
                                                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
                                                    : 'bg-white text-gray-700 border-2 border-gray-300 hover:border-indigo-300'
                                                    }`}
                                            >
                                                {status}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-2 uppercase tracking-wide">
                                        <AlertTriangle className="w-4 h-4 text-orange-600" />
                                        Mức độ phức tạp
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {priorityFilterOptions.map((priority, index) => (
                                            <button
                                                key={`filter-priority-${index}`}
                                                onClick={() => setFilterPriority(priority)}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all transform hover:scale-105 ${filterPriority === priority
                                                    ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-md'
                                                    : 'bg-white text-gray-700 border-2 border-gray-300 hover:border-orange-300'
                                                    }`}
                                            >
                                                {priority}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Calendar Navigation */}
                    <div className="flex items-center justify-between mb-6 bg-gradient-to-r from-indigo-50 to-purple-50 p-4 rounded-xl border-2 border-indigo-200">
                        <button
                            onClick={goToPreviousMonth}
                            className="p-2 hover:bg-white rounded-lg transition-all transform hover:scale-110"
                        >
                            <ChevronLeft className="w-6 h-6 text-indigo-600" />
                        </button>

                        <div className="flex items-center gap-4">
                            <h2 className="text-xl lg:text-2xl font-bold text-gray-800 capitalize">
                                {monthName}
                            </h2>
                            <button
                                onClick={goToToday}
                                className="px-4 py-2 bg-white border-2 border-indigo-300 text-indigo-700 rounded-lg text-sm font-bold hover:bg-indigo-50 transition-all transform hover:scale-105"
                            >
                                Hôm nay
                            </button>
                        </div>

                        <button
                            onClick={goToNextMonth}
                            className="p-2 hover:bg-white rounded-lg transition-all transform hover:scale-110"
                        >
                            <ChevronRight className="w-6 h-6 text-indigo-600" />
                        </button>
                    </div>

                    {/* Calendar Grid */}
                    <div className="bg-white rounded-xl border-2 border-gray-200 overflow-hidden shadow-lg">
                        {/* Day Headers */}
                        <div className="grid grid-cols-7 bg-gradient-to-r from-indigo-500 to-purple-600">
                            {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((day, index) => (
                                <div
                                    key={`day-header-${index}`}
                                    className="py-3 text-center text-white font-bold text-sm border-r border-indigo-400 last:border-r-0"
                                >
                                    {day}
                                </div>
                            ))}
                        </div>

                        {/* Calendar Days */}
                        <div className="grid grid-cols-7 auto-rows-fr">
                            {calendarDays.map((day, index) => {
                                const tasksForDay = day ? getTasksForDate(day) : [];
                                const borderColor = getDayBorderColor(day);
                                const today = isToday(day);

                                return (
                                    <div
                                        key={`calendar-day-${index}`}
                                        onClick={() => handleDayClick(day)}
                                        className={`min-h-[100px] lg:min-h-[130px] border-r border-b border-gray-200 p-2 transition-all hover:bg-gray-50 ${day ? 'cursor-pointer hover:shadow-lg' : 'bg-gray-50'
                                            } ${today ? 'bg-indigo-50' : ''} ${borderColor ? `border-l-4 ${borderColor}` : ''
                                            }`}
                                    >
                                        {day && (
                                            <>
                                                <div className="flex items-center justify-between mb-2">
                                                    <span
                                                        className={`text-sm font-bold ${today
                                                            ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-2 py-1 rounded-full'
                                                            : 'text-gray-700'
                                                            }`}
                                                    >
                                                        {day}
                                                    </span>
                                                    {tasksForDay.length > 0 && (
                                                        <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-0.5 rounded-full">
                                                            {tasksForDay.length}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="space-y-1">
                                                    {tasksForDay.slice(0, 3).map((task, idx) => {
                                                        const status = calculateTaskStatus(task);
                                                        const statusConfig = getStatusConfig(status);
                                                        const priorityConfig = getPriorityConfig(task.DO_PHUC_TAP);
                                                        const displayName = getTaskDisplayNameWithAllUsers(task);

                                                        return (
                                                            <div
                                                                key={`task-preview-${idx}`}
                                                                className={`text-xs p-1.5 rounded border-l-2 ${statusConfig.color} truncate font-medium hover:shadow-md transition-all`}
                                                                title={`${getTaskDisplayNameWithAllUsers(task)}\n\nNhân viên: ${task.NHANVIENPHUTRACH?.split(',').map(u => getUserName(u.trim())).join(', ')}\nHạn: ${formatDate(task.NGAYMONGMUON_HOANTHANH)}`}
                                                            >
                                                                <div className="flex items-center gap-1">
                                                                    {priorityConfig.icon}
                                                                    <span className="truncate">{displayName}</span>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                    {tasksForDay.length > 3 && (
                                                        <div className="text-xs text-indigo-600 font-bold text-center py-1">
                                                            +{tasksForDay.length - 3} công việc
                                                        </div>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Legend */}
                    <div className="mt-4 flex flex-wrap gap-4 justify-center">
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-l-4 border-red-500 bg-white"></div>
                            <span className="text-xs font-medium text-gray-700">Trễ hạn</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-l-4 border-blue-500 bg-white"></div>
                            <span className="text-xs font-medium text-gray-700">Đang thực hiện</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-l-4 border-green-500 bg-white"></div>
                            <span className="text-xs font-medium text-gray-700">Hoàn thành</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Day Detail Modal */}
            {showDayModal && selectedDate && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm overflow-y-auto">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[95vw] lg:max-w-7xl my-8 max-h-[95vh] overflow-hidden flex flex-col">
                        <div className="flex justify-between items-center border-b border-gray-200 p-5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white flex-shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="bg-white bg-opacity-20 p-2 rounded-xl">
                                    <CalendarIcon className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold">
                                        Công việc ngày {selectedDate}/{month + 1}/{year}
                                    </h2>
                                    <p className="text-indigo-100 text-sm mt-1">
                                        {selectedDateTasks.length} công việc
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowDayModal(false)}
                                className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-xl transition-all transform hover:scale-110"
                            >
                                <X className="h-6 w-6" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5">
                            {selectedDateTasks.length === 0 ? (
                                <div className="text-center py-12">
                                    <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                                        <FileText className="w-8 h-8 text-gray-400" />
                                    </div>
                                    <p className="text-gray-500 font-medium text-lg">Không có công việc</p>
                                    <p className="text-gray-400 text-sm mt-2">
                                        Ngày này chưa có công việc nào được giao
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {selectedDateTasks.map((task) => {
                                        const actualStatus = calculateTaskStatus(task);
                                        const statusConfig = getStatusConfig(actualStatus);
                                        const priorityConfig = getPriorityConfig(task.DO_PHUC_TAP);
                                        const taskUsers = task.NHANVIENPHUTRACH?.split(',').map(u => u.trim()) || [];
                                        const isAssignedToCurrentUser = currentUser && taskUsers.includes(currentUser.username);
                                        const started = convertToBoolean(task.DABATDAU);

                                        return (
                                            <div
                                                key={task.IDCV}
                                                className="bg-white rounded-xl border-2 border-gray-200 p-4 hover:shadow-xl transition-all hover:border-indigo-300"
                                            >
                                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                                                    {/* LEFT COLUMN */}
                                                    <div className="lg:col-span-5 space-y-3">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold border-2 ${priorityConfig.color}`}>
                                                                {priorityConfig.icon}
                                                                {task.DO_PHUC_TAP}
                                                            </span>
                                                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold border-2 ${statusConfig.color}`}>
                                                                {statusConfig.icon}
                                                                {actualStatus}
                                                            </span>
                                                            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full font-medium">
                                                                {task.LOAICONGVIEC === 'Giao việc' ? 'Giao việc' : 'Lịch LV'}
                                                            </span>
                                                        </div>

                                                        <h4
                                                            className="font-bold text-base text-gray-900 line-clamp-2 cursor-pointer hover:text-indigo-600 transition-colors"
                                                            onClick={() => {
                                                                setShowDayModal(false);
                                                                handleOpenDetailModal(task);
                                                            }}
                                                            title={task.CONGVIEC}
                                                        >
                                                            {task.CONGVIEC}
                                                        </h4>

                                                        <div>
                                                            <div className="flex items-center justify-between text-xs mb-1">
                                                                <span className="text-gray-600 font-medium">Tiến độ</span>
                                                                <span className="font-bold text-indigo-600">{task.TIENDO_HOANTHANH || 0}%</span>
                                                            </div>
                                                            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                                                <div
                                                                    className={`h-2 rounded-full transition-all duration-500 bg-gradient-to-r ${priorityConfig.gradient}`}
                                                                    style={{ width: `${task.TIENDO_HOANTHANH || 0}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* MIDDLE COLUMN */}
                                                    <div className="lg:col-span-4 space-y-2 text-sm">
                                                        <div className="flex items-center gap-2">
                                                            <User className="w-4 h-4 text-blue-600 flex-shrink-0" />
                                                            <span className="text-gray-600 w-20">Người giao:</span>
                                                            <span className="font-bold text-gray-900 truncate flex-1">
                                                                {getUserName(task.NGUOIGIAOVIEC)}
                                                            </span>
                                                        </div>

                                                        <div className="flex items-start gap-2">
                                                            <Users className="w-4 h-4 text-green-600 flex-shrink-0 mt-1" />
                                                            <span className="text-gray-600 w-20">Phụ trách:</span>
                                                            <div className="flex flex-wrap gap-1 flex-1">
                                                                {taskUsers.map((username, idx) => (
                                                                    <span
                                                                        key={idx}
                                                                        className="bg-green-50 border border-green-200 px-2 py-0.5 rounded text-xs font-medium text-green-700"
                                                                    >
                                                                        {getUserShortName(username)}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-2">
                                                            <Clock className="w-4 h-4 text-orange-600 flex-shrink-0" />
                                                            <span className="text-gray-600 w-20">Hạn:</span>
                                                            <span className="font-bold text-gray-900 text-sm flex-1">
                                                                {formatDate(task.NGAYMONGMUON_HOANTHANH)}
                                                            </span>
                                                        </div>

                                                        {task.PHONGBANPHUTRACH && (
                                                            <div className="flex items-start gap-2">
                                                                <Building className="w-4 h-4 text-purple-600 flex-shrink-0 mt-1" />
                                                                <span className="text-gray-600 w-20">Phòng ban:</span>
                                                                <div className="flex flex-wrap gap-1 flex-1">
                                                                    {task.PHONGBANPHUTRACH.split(',').slice(0, 2).map((dept, idx) => (
                                                                        <span
                                                                            key={idx}
                                                                            className="bg-purple-50 border border-purple-200 px-2 py-0.5 rounded text-xs font-medium text-purple-700"
                                                                        >
                                                                            {getDepartmentName(dept.trim())}
                                                                        </span>
                                                                    ))}
                                                                    {task.PHONGBANPHUTRACH.split(',').length > 2 && (
                                                                        <span className="bg-gray-100 px-2 py-0.5 rounded text-xs font-medium text-gray-600">
                                                                            +{task.PHONGBANPHUTRACH.split(',').length - 2}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* RIGHT COLUMN */}
                                                    <div className="lg:col-span-3 flex flex-col justify-center gap-2">
                                                        <button
                                                            onClick={() => {
                                                                setShowDayModal(false);
                                                                handleOpenDetailModal(task);
                                                            }}
                                                            className="w-full px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-bold"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                            Chi tiết
                                                        </button>

                                                        {isAssignedToCurrentUser && !started && actualStatus !== 'Huỷ' && (
                                                            <button
                                                                onClick={() => {
                                                                    setShowDayModal(false);
                                                                    handleStartTask(task);
                                                                }}
                                                                className="w-full px-3 py-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-bold shadow-sm"
                                                            >
                                                                <Play className="w-4 h-4" />
                                                                Bắt đầu
                                                            </button>
                                                        )}

                                                        {isAssignedToCurrentUser && started && actualStatus !== 'Đã hoàn thành' && actualStatus !== 'Hoàn thành trễ' && actualStatus !== 'Huỷ' && (
                                                            <button
                                                                onClick={() => {
                                                                    setShowDayModal(false);
                                                                    handleOpenReportModal(task);
                                                                }}
                                                                className="w-full px-3 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-bold"
                                                            >
                                                                <FileText className="w-4 h-4" />
                                                                Báo cáo
                                                            </button>
                                                        )}

                                                        <div className="flex gap-2">
                                                            {isAssignedToCurrentUser && actualStatus !== 'Đã hoàn thành' && actualStatus !== 'Hoàn thành trễ' && actualStatus !== 'Huỷ' && (
                                                                <button
                                                                    onClick={() => {
                                                                        setShowDayModal(false);
                                                                        handleCancelTask(task);
                                                                    }}
                                                                    className="flex-1 px-3 py-2 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-lg transition-all flex items-center justify-center gap-1 text-sm font-bold"
                                                                >
                                                                    <Ban className="w-4 h-4" />
                                                                    Hủy
                                                                </button>
                                                            )}

                                                            {isAdmin && (
                                                                <>
                                                                    <button
                                                                        onClick={() => {
                                                                            setShowDayModal(false);
                                                                            handleOpenModal(task);
                                                                        }}
                                                                        className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition-all flex items-center justify-center text-sm font-bold"
                                                                        title="Sửa"
                                                                    >
                                                                        <Edit className="w-4 h-4" />
                                                                    </button>
                                                                    <button
                                                                        onClick={() => {
                                                                            setShowDayModal(false);
                                                                            handleOpenDeleteConfirmation(task);
                                                                        }}
                                                                        className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-all flex items-center justify-center text-sm font-bold"
                                                                        title="Xóa"
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 p-5 border-t border-gray-200 bg-gray-50 flex-shrink-0">
                            <button
                                onClick={() => setShowDayModal(false)}
                                className="px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-xl font-bold transition-all text-sm transform hover:scale-105 shadow-lg"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add/Edit Task Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl my-8 max-h-[95vh] overflow-hidden flex flex-col animate-fade-in">
                        <div className="flex justify-between items-center border-b border-gray-200 p-5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white flex-shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="bg-white bg-opacity-20 p-2 rounded-xl">
                                    <FileText className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold">
                                        {isEditMode ? 'Cập nhật công việc' : (isAdmin ? 'Giao việc mới' : 'Lên lịch làm việc')}
                                    </h2>
                                    <p className="text-indigo-100 text-sm mt-1">
                                        {isEditMode ? 'Chỉnh sửa thông tin công việc' : 'Tạo công việc mới cho nhóm'}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={handleCloseModal}
                                className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-xl transition-all transform hover:scale-110"
                            >
                                <XCircle className="h-6 w-6" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5">
                            <div className="grid gap-5 grid-cols-1 lg:grid-cols-2">
                                {/* LEFT COLUMN */}
                                <div className="space-y-4">
                                    <div className="border-l-4 border-indigo-500 pl-4 mb-4">
                                        <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
                                            <FileText className="w-5 h-5 text-indigo-600" />
                                            Thông tin cơ bản
                                        </h3>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                            <Target className="w-4 h-4 text-indigo-600" />
                                            Tên công việc <span className="text-red-500">*</span>
                                        </label>
                                        <textarea
                                            value={currentTask.CONGVIEC}
                                            onChange={(e) => handleInputChange('CONGVIEC', e.target.value)}
                                            className="w-full p-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none text-sm"
                                            placeholder="Nhập tên công việc chi tiết..."
                                            rows="2"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-2">
                                                Loại công việc <span className="text-red-500">*</span>
                                            </label>
                                            <select
                                                value={currentTask.LOAICONGVIEC}
                                                onChange={(e) => handleTaskTypeChange(e.target.value)}
                                                disabled={!isAdmin && !isManager}
                                                className="w-full p-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white text-sm font-medium"
                                            >
                                                {(isAdmin || isManager) ? (
                                                    taskTypes.map((type, index) => (
                                                        <option key={`task-type-${index}`} value={type}>
                                                            {type}
                                                        </option>
                                                    ))
                                                ) : (
                                                    <option value="Lên lịch làm việc">Lên lịch làm việc</option>
                                                )}
                                            </select>
                                            {!isAdmin && !isManager && (
                                                <p className="text-xs text-gray-500 mt-1">
                                                    Bạn chỉ có thể lên lịch làm việc cho chính mình
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                                <AlertTriangle className="w-4 h-4 text-orange-600" />
                                                Mức độ phức tạp
                                            </label>
                                            <select
                                                value={currentTask.DO_PHUC_TAP}
                                                onChange={(e) => handleInputChange('DO_PHUC_TAP', e.target.value)}
                                                className="w-full p-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white text-sm font-medium"
                                            >
                                                {priorities.map((priority, index) => (
                                                    <option key={`priority-${index}`} value={priority}>
                                                        {priority}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                            <Clock className="w-4 h-4 text-blue-600" />
                                            Thời gian giao việc
                                        </label>
                                        <input
                                            type="datetime-local"
                                            value={currentTask.THOIGIANGIAOVIEC}
                                            className="w-full p-3 border-2 border-gray-300 rounded-xl bg-gray-100 text-gray-600 text-sm font-medium cursor-not-allowed"
                                            disabled
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                            <CalendarIcon className="w-4 h-4 text-red-600" />
                                            Hạn hoàn thành <span className="text-red-500">*</span>
                                        </label>

                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-xs text-gray-600 mb-1 font-medium">Ngày</label>
                                                <input
                                                    type="date"
                                                    value={deadlineDate}
                                                    onChange={(e) => setDeadlineDate(e.target.value)}
                                                    className="w-full p-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm font-medium"
                                                    min={new Date().toISOString().split('T')[0]}
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-xs text-gray-600 mb-1 font-medium">Giờ</label>
                                                <select
                                                    value={deadlineTime}
                                                    onChange={(e) => setDeadlineTime(e.target.value)}
                                                    className="w-full p-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white text-sm font-medium"
                                                >
                                                    {timeOptions.map((time, idx) => (
                                                        <option key={`time-${idx}`} value={time}>
                                                            {time}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">
                                            Ghi chú
                                        </label>
                                        <textarea
                                            value={currentTask.GHICHU}
                                            onChange={(e) => handleInputChange('GHICHU', e.target.value)}
                                            className="w-full p-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none text-sm"
                                            placeholder="Nhập ghi chú thêm về công việc..."
                                            rows="3"
                                        />
                                    </div>
                                </div>

                                {/* RIGHT COLUMN */}
                                <div className="space-y-4">
                                    <div className="border-l-4 border-green-500 pl-4 mb-4">
                                        <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
                                            <Users className="w-5 h-5 text-green-600" />
                                            Phân công & Trạng thái
                                        </h3>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                            <Building className="w-4 h-4 text-green-600" />
                                            Phòng ban phụ trách
                                            {currentTask.LOAICONGVIEC === 'Lên lịch làm việc' && !isAdmin && !isManager && (
                                                <span className="text-xs text-gray-500 font-normal">(Tự động chọn)</span>
                                            )}
                                        </label>
                                        <div className="border-2 border-gray-300 rounded-xl p-3 max-h-40 overflow-y-auto bg-gradient-to-br from-gray-50 to-white">
                                            {departments && departments.length > 0 ? (
                                                departments
                                                    .filter(dept => {
                                                        if (isAdmin) return true;
                                                        if (isManager) return dept.PHONGBAN === currentUser?.phong;
                                                        return dept.PHONGBAN === currentUser?.phong;
                                                    })
                                                    .map((dept, index) => (
                                                        <label
                                                            key={`dept-checkbox-${index}`}
                                                            className={`flex items-center p-2 hover:bg-white rounded-lg cursor-pointer transition-all group ${currentTask.LOAICONGVIEC === 'Lên lịch làm việc' && !isAdmin && !isManager
                                                                ? 'opacity-60 cursor-not-allowed'
                                                                : ''
                                                                }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={currentTask.PHONGBANPHUTRACH.includes(dept.PHONGBAN)}
                                                                onChange={() => handleDepartmentSelect(dept.PHONGBAN)}
                                                                disabled={currentTask.LOAICONGVIEC === 'Lên lịch làm việc' && !isAdmin && !isManager}
                                                                className="mr-3 h-4 w-4 text-indigo-600 focus:ring-indigo-500 rounded border-gray-300"
                                                            />
                                                            <span className="text-sm text-gray-700 font-medium group-hover:text-indigo-600">
                                                                {dept.PHONGBAN}
                                                            </span>
                                                        </label>
                                                    ))
                                            ) : (
                                                <p className="text-sm text-gray-500 text-center py-3">Không có phòng ban</p>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-600 mt-2 flex items-center gap-1">
                                            <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                                            Đã chọn: <span className="font-bold text-indigo-600">{currentTask.PHONGBANPHUTRACH.length}</span> phòng ban
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                            <User className="w-4 h-4 text-blue-600" />
                                            Nhân viên phụ trách <span className="text-red-500">*</span>
                                            {currentTask.LOAICONGVIEC === 'Lên lịch làm việc' && !isAdmin && !isManager && (
                                                <span className="text-xs text-gray-500 font-normal">(Tự động chọn)</span>
                                            )}
                                        </label>
                                        <div className="border-2 border-gray-300 rounded-xl p-3 max-h-54 overflow-y-auto bg-gradient-to-br from-gray-50 to-white">
                                            {getFilteredUsers().length > 0 ? (
                                                getFilteredUsers().map((user, index) => (
                                                    <label
                                                        key={`user-checkbox-${index}`}
                                                        className={`flex items-center p-2 hover:bg-white rounded-lg cursor-pointer transition-all group ${currentTask.LOAICONGVIEC === 'Lên lịch làm việc' && !isAdmin && !isManager
                                                            ? 'opacity-60 cursor-not-allowed'
                                                            : ''
                                                            }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={currentTask.NHANVIENPHUTRACH.includes(user.username)}
                                                            onChange={() => handleUserSelect(user.username)}
                                                            disabled={currentTask.LOAICONGVIEC === 'Lên lịch làm việc' && !isAdmin && !isManager}
                                                            className="mr-3 h-4 w-4 text-indigo-600 focus:ring-indigo-500 rounded border-gray-300"
                                                        />
                                                        <div className="flex-1">
                                                            <span className="text-sm text-gray-700 font-bold group-hover:text-indigo-600">
                                                                {user.ten_nguoi_dung}
                                                            </span>
                                                            <span className="text-xs text-gray-500 ml-2">
                                                                ({getDepartmentName(user.phong)})
                                                            </span>
                                                        </div>
                                                    </label>
                                                ))
                                            ) : (
                                                <p className="text-sm text-gray-500 text-center py-3">
                                                    {currentTask.PHONGBANPHUTRACH.length === 0
                                                        ? 'Vui lòng chọn phòng ban trước'
                                                        : 'Không có nhân viên trong phòng ban này'}
                                                </p>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-600 mt-2 flex items-center gap-1">
                                            <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                                            Đã chọn: <span className="font-bold text-indigo-600">{currentTask.NHANVIENPHUTRACH.length}</span> nhân viên
                                        </p>
                                    </div>

                                    {isEditMode && (
                                        <>
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                                    <PlayCircle className="w-4 h-4 text-purple-600" />
                                                    Tình trạng
                                                </label>
                                                <select
                                                    value={currentTask.TINHTRANG}
                                                    onChange={(e) => handleInputChange('TINHTRANG', e.target.value)}
                                                    className="w-full p-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white text-sm font-medium"
                                                >
                                                    {statuses.map((status, index) => (
                                                        <option key={`status-${index}`} value={status}>
                                                            {status}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                                                    Tiến độ ({currentTask.TIENDO_HOANTHANH || 0}%)
                                                </label>
                                                <div className="flex items-center gap-4">
                                                    <input
                                                        type="range"
                                                        min="0"
                                                        max="100"
                                                        step="5"
                                                        value={currentTask.TIENDO_HOANTHANH || 0}
                                                        onChange={(e) => handleInputChange('TIENDO_HOANTHANH', parseInt(e.target.value))}
                                                        className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                                    />
                                                    <div className="w-16 px-3 py-2 border-2 border-indigo-300 rounded-xl text-center text-sm font-bold bg-indigo-50 text-indigo-700">
                                                        {currentTask.TIENDO_HOANTHANH || 0}%
                                                    </div>
                                                </div>
                                                <div className="w-full bg-gray-200 rounded-full h-3 mt-3 overflow-hidden">
                                                    <div
                                                        className="bg-gradient-to-r from-indigo-500 to-purple-600 h-3 rounded-full transition-all duration-500"
                                                        style={{ width: `${currentTask.TIENDO_HOANTHANH || 0}%` }}
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                                                    Trạng thái duyệt
                                                </label>
                                                <select
                                                    value={currentTask.TRANGTHAIDUYET}
                                                    onChange={(e) => handleInputChange('TRANGTHAIDUYET', e.target.value)}
                                                    className="w-full p-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white text-sm font-medium"
                                                >
                                                    {approvalStatuses.map((status, index) => (
                                                        <option key={`approval-${index}`} value={status}>
                                                            {status}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row justify-end gap-3 p-5 border-t border-gray-200 bg-gray-50 flex-shrink-0">
                            <button
                                onClick={handleCloseModal}
                                className="w-full sm:w-auto px-6 py-3 border-2 border-gray-300 rounded-xl text-gray-700 hover:bg-gray-100 transition-all text-sm font-bold transform hover:scale-105"
                                disabled={isSubmitting}
                            >
                                Hủy
                            </button>
                            <button
                                onClick={handleSaveTask}
                                disabled={isSubmitting}
                                className={`w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all text-sm shadow-lg ${isSubmitting
                                    ? 'opacity-50 cursor-not-allowed'
                                    : 'hover:from-indigo-700 hover:to-purple-700 hover:shadow-xl transform hover:scale-105'
                                    }`}
                            >
                                {isSubmitting ? (
                                    <>
                                        <RefreshCw className="h-5 w-5 animate-spin" />
                                        Đang lưu...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="h-5 w-5" />
                                        {isEditMode ? 'Cập nhật' : 'Tạo công việc'}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Detail Modal */}
            {showDetailModal && selectedTask && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl my-8 max-h-[95vh] overflow-hidden flex flex-col animate-fade-in">
                        <div className="flex justify-between items-center border-b border-gray-200 p-5 bg-gradient-to-r from-blue-500 to-cyan-600 text-white flex-shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="bg-white bg-opacity-20 p-2 rounded-xl">
                                    <Eye className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold">Chi tiết công việc</h2>
                                    <p className="text-blue-100 text-sm mt-1">Thông tin chi tiết và lịch sử cập nhật</p>
                                </div>
                            </div>
                            <button
                                onClick={handleCloseDetailModal}
                                className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-xl transition-all transform hover:scale-110"
                            >
                                <XCircle className="h-6 w-6" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5">
                            <div className="space-y-5">
                                {/* Task Info */}
                                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border-2 border-blue-200 shadow-sm">
                                    <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center gap-2">
                                        <FileText className="w-5 h-5 text-blue-600" />
                                        Thông tin công việc
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1 font-medium">Tên công việc</p>
                                            <p className="font-bold text-sm text-gray-900 bg-white p-2 rounded-lg border border-blue-200">
                                                {selectedTask.CONGVIEC}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1 font-medium">Loại công việc</p>
                                            <span className="inline-flex px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-bold border border-blue-200">
                                                {selectedTask.LOAICONGVIEC}
                                            </span>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1 font-medium">Mức độ phức tạp</p>
                                            {(() => {
                                                const config = getPriorityConfig(selectedTask.DO_PHUC_TAP);
                                                return (
                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border-2 ${config.color}`}>
                                                        {config.icon}
                                                        {selectedTask.DO_PHUC_TAP}
                                                    </span>
                                                );
                                            })()}
                                        </div>
                                    </div>
                                </div>

                                {/* Assignment Info */}
                                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5 border-2 border-green-200 shadow-sm">
                                    <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center gap-2">
                                        <Users className="w-5 h-5 text-green-600" />
                                        Phân công
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1 font-medium">Người giao việc</p>
                                            <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-green-200">
                                                <User className="w-4 h-4 text-green-600" />
                                                <p className="font-bold text-sm text-gray-900">{getUserName(selectedTask.NGUOIGIAOVIEC)}</p>
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1 font-medium">Nhân viên phụ trách</p>
                                            <div className="flex flex-wrap gap-2">
                                                {selectedTask.NHANVIENPHUTRACH?.split(',').map((username, idx) => (
                                                    <span key={`user-detail-${idx}`} className="inline-flex items-center gap-1 bg-green-100 border border-green-300 px-2 py-1 rounded-lg text-xs font-bold">
                                                        <User className="w-3 h-3 text-green-600" />
                                                        {getUserName(username.trim())}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1 font-medium">Phòng ban</p>
                                            <div className="flex flex-wrap gap-2">
                                                {selectedTask.PHONGBANPHUTRACH?.split(',').map((dept, idx) => (
                                                    <span key={`dept-detail-${idx}`} className="inline-flex items-center gap-1 bg-green-100 border border-green-300 px-2 py-1 rounded-lg text-xs font-bold">
                                                        <Building className="w-3 h-3 text-green-600" />
                                                        {getDepartmentName(dept.trim())}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1 font-medium">Thời gian giao</p>
                                            <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-green-200">
                                                <CalendarIcon className="w-4 h-4 text-green-600" />
                                                <p className="font-bold text-sm text-gray-900">{formatDate(selectedTask.THOIGIANGIAOVIEC)}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Status & Progress */}
                                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-5 border-2 border-purple-200 shadow-sm">
                                    <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center gap-2">
                                        <TrendingUp className="w-5 h-5 text-purple-600" />
                                        Trạng thái & Tiến độ
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-xs text-gray-600 mb-2 font-medium">Tình trạng hiện tại</p>
                                            {(() => {
                                                const actualStatus = calculateTaskStatus(selectedTask);
                                                const config = getStatusConfig(actualStatus);
                                                return (
                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold border-2 ${config.color}`}>
                                                        {config.icon}
                                                        {actualStatus}
                                                    </span>
                                                );
                                            })()}
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-600 mb-2 font-medium">Trạng thái duyệt</p>
                                            {(() => {
                                                const config = getApprovalStatusConfig(selectedTask.TRANGTHAIDUYET);
                                                return (
                                                    <span className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold border-2 ${config.color}`}>
                                                        {config.icon}
                                                        {selectedTask.TRANGTHAIDUYET}
                                                    </span>
                                                );
                                            })()}
                                        </div>
                                        <div className="md:col-span-2">
                                            <p className="text-xs text-gray-600 mb-2 font-medium">Tiến độ hoàn thành</p>
                                            <div className="flex items-center gap-3">
                                                <div className="flex-1 bg-gray-200 rounded-full h-4 overflow-hidden">
                                                    <div
                                                        className="bg-gradient-to-r from-purple-500 to-pink-600 h-4 rounded-full transition-all duration-500 flex items-center justify-center"
                                                        style={{ width: `${selectedTask.TIENDO_HOANTHANH || 0}%` }}
                                                    >
                                                        {selectedTask.TIENDO_HOANTHANH > 10 && (
                                                            <span className="text-white text-xs font-bold">
                                                                {selectedTask.TIENDO_HOANTHANH}%
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <span className="text-sm font-bold text-purple-700 min-w-max bg-purple-100 px-3 py-1 rounded-full">
                                                    {selectedTask.TIENDO_HOANTHANH || 0}%
                                                </span>
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-600 mb-1 font-medium">Hạn hoàn thành</p>
                                            <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-purple-200">
                                                <CalendarIcon className="w-4 h-4 text-purple-600" />
                                                <p className="font-bold text-sm text-gray-900">{formatDate(selectedTask.NGAYMONGMUON_HOANTHANH)}</p>
                                            </div>
                                        </div>
                                        {selectedTask.DABATDAU && (
                                            <div>
                                                <p className="text-xs text-gray-600 mb-1 font-medium">Thời gian bắt đầu</p>
                                                <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-purple-200">
                                                    <Play className="w-4 h-4 text-purple-600" />
                                                    <p className="font-bold text-sm text-gray-900">{formatDate(selectedTask.THOIGIANBATDAU)}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Notes */}
                                {selectedTask.GHICHU && (
                                    <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-xl p-5 border-2 border-yellow-200 shadow-sm">
                                        <h3 className="text-base font-bold text-gray-800 mb-3 flex items-center gap-2">
                                            <FileText className="w-5 h-5 text-yellow-600" />
                                            Ghi chú
                                        </h3>
                                        <p className="text-sm text-gray-900 bg-white p-3 rounded-lg border border-yellow-200 leading-relaxed">
                                            {selectedTask.GHICHU}
                                        </p>
                                    </div>
                                )}

                                {/* History */}
                                {selectedTask.LICHSUCAPNHAT && (
                                    <div className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-xl p-5 border-2 border-gray-200 shadow-sm">
                                        <h3 className="text-base font-bold text-gray-800 mb-3 flex items-center gap-2">
                                            <Clock className="w-5 h-5 text-gray-600" />
                                            Lịch sử cập nhật
                                        </h3>
                                        <div className="space-y-2">
                                            {selectedTask.LICHSUCAPNHAT.split(';').map((entry, index) => (
                                                <div key={`history-${index}`} className="flex items-start gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:shadow-md transition-all">
                                                    <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full mt-1.5 flex-shrink-0"></div>
                                                    <p className="text-sm text-gray-700 flex-1">{entry.trim()}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 p-5 border-t border-gray-200 bg-gray-50 flex-shrink-0">
                            <button
                                onClick={handleCloseDetailModal}
                                className="px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-xl font-bold transition-all text-sm transform hover:scale-105 shadow-lg"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Report Modal */}
            {showReportModal && selectedTask && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-fade-in">
                        <div className="flex justify-between items-center border-b border-gray-200 p-5 bg-gradient-to-r from-green-500 to-emerald-600 text-white">
                            <div className="flex items-center gap-3">
                                <div className="bg-white bg-opacity-20 p-2 rounded-xl">
                                    <FileText className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold">Báo cáo công việc</h2>
                                    <p className="text-green-100 text-sm truncate max-w-md mt-1">{selectedTask.CONGVIEC}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowReportModal(false)}
                                className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-xl transition-all transform hover:scale-110"
                            >
                                <X className="h-6 w-6" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-green-600" />
                                    Nội dung báo cáo <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={currentReport.NOIDUNG_BAOCAO}
                                    onChange={(e) => setCurrentReport(prev => ({ ...prev, NOIDUNG_BAOCAO: e.target.value }))}
                                    className="w-full p-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all resize-none text-sm"
                                    placeholder="Nhập nội dung báo cáo chi tiết..."
                                    rows="4"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                    <TrendingUp className="w-4 h-4 text-green-600" />
                                    Tỷ lệ hoàn thành (%)
                                </label>
                                <div className="flex items-center gap-4">
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="5"
                                        value={currentReport.TILE_HOANTHANH}
                                        onChange={(e) => setCurrentReport(prev => ({ ...prev, TILE_HOANTHANH: parseInt(e.target.value) }))}
                                        className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
                                    />
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={currentReport.TILE_HOANTHANH}
                                        onChange={(e) => {
                                            const value = Math.max(0, Math.min(100, parseInt(e.target.value) || 0));
                                            setCurrentReport(prev => ({ ...prev, TILE_HOANTHANH: value }));
                                        }}
                                        className="w-20 px-3 py-2 border-2 border-green-300 rounded-xl text-center text-sm font-bold bg-green-50 text-green-700 focus:ring-2 focus:ring-green-500"
                                    />
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-3 mt-3 overflow-hidden">
                                    <div
                                        className="bg-gradient-to-r from-green-500 to-emerald-600 h-3 rounded-full transition-all duration-500"
                                        style={{ width: `${currentReport.TILE_HOANTHANH}%` }}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    Ghi chú
                                </label>
                                <textarea
                                    value={currentReport.GHICHU}
                                    onChange={(e) => setCurrentReport(prev => ({ ...prev, GHICHU: e.target.value }))}
                                    className="w-full p-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all resize-none text-sm"
                                    placeholder="Ghi chú thêm..."
                                    rows="2"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                                    <ImageIcon className="w-4 h-4 text-green-600" />
                                    Hình ảnh minh chứng
                                </label>

                                <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-green-500 hover:bg-green-50 transition-all">
                                    <div className="flex flex-col items-center">
                                        <Upload className="h-10 w-10 text-gray-400 mb-3" />
                                        <p className="text-sm text-gray-600 mb-3 font-medium">
                                            Kéo thả hoặc chọn nhiều ảnh
                                        </p>
                                        <label className="cursor-pointer inline-flex items-center px-4 py-2 bg-white border-2 border-gray-300 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-50 transition-all transform hover:scale-105 shadow-sm">
                                            <ImageIcon className="h-4 w-4 mr-2" />
                                            Chọn ảnh
                                            <input
                                                type="file"
                                                className="hidden"
                                                accept="image/*"
                                                multiple
                                                onChange={(e) => handleReportImageUpload(e.target.files)}
                                            />
                                        </label>
                                    </div>
                                </div>

                                {reportImages.length > 0 && (
                                    <div className="mt-4 grid grid-cols-4 gap-3">
                                        {reportImages.map((imageUrl, index) => (
                                            <div key={`report-img-${index}`} className="relative group">
                                                <img
                                                    src={imageUrl}
                                                    alt={`Report ${index + 1}`}
                                                    className="w-full h-24 object-cover rounded-lg border-2 border-gray-200 group-hover:border-green-500 transition-all"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveReportImage(index)}
                                                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 shadow-lg transform hover:scale-110"
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row justify-end gap-3 p-5 border-t border-gray-200 bg-gray-50">
                            <button
                                onClick={() => setShowReportModal(false)}
                                className="w-full sm:w-auto px-6 py-3 border-2 border-gray-300 rounded-xl text-gray-700 hover:bg-gray-100 transition-all text-sm font-bold transform hover:scale-105"
                                disabled={isSubmitting}
                            >
                                Hủy
                            </button>
                            <button
                                onClick={handleSaveReport}
                                disabled={isSubmitting}
                                className={`w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all text-sm shadow-lg ${isSubmitting
                                    ? 'opacity-50 cursor-not-allowed'
                                    : 'hover:from-green-700 hover:to-emerald-700 hover:shadow-xl transform hover:scale-105'
                                    }`}
                            >
                                {isSubmitting ? (
                                    <>
                                        <RefreshCw className="h-5 w-5 animate-spin" />
                                        Đang lưu...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="h-5 w-5" />
                                        Gửi báo cáo
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteConfirmation && taskToDelete && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-fade-in">
                        <div className="bg-gradient-to-r from-red-500 to-pink-600 text-white p-5">
                            <div className="flex items-center gap-3">
                                <div className="bg-white bg-opacity-20 p-2 rounded-xl">
                                    <Trash2 className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold">Xác nhận xóa</h2>
                                    <p className="text-red-100 text-sm mt-1">Hành động không thể hoàn tác</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-5 space-y-4">
                            <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4">
                                <p className="text-red-800 text-sm font-medium">
                                    Bạn có chắc muốn xóa công việc:
                                </p>
                                <p className="text-red-900 font-bold mt-2 text-base">
                                    "{taskToDelete.CONGVIEC}"
                                </p>
                                <p className="text-red-600 text-xs mt-2 flex items-center gap-1">
                                    <AlertTriangle className="w-4 h-4" />
                                    Tất cả thông tin sẽ bị xóa vĩnh viễn và không thể khôi phục.
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
                                <button
                                    onClick={handleCloseDeleteConfirmation}
                                    className="w-full sm:w-auto px-6 py-3 border-2 border-gray-300 rounded-xl text-gray-700 hover:bg-gray-100 transition-all font-bold text-sm transform hover:scale-105"
                                    disabled={isDeleting}
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleDeleteTask}
                                    disabled={isDeleting}
                                    className={`w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all text-sm shadow-lg ${isDeleting ? 'opacity-50 cursor-not-allowed' : 'hover:from-red-700 hover:to-pink-700 hover:shadow-xl transform hover:scale-105'
                                        }`}
                                >
                                    {isDeleting ? (
                                        <>
                                            <RefreshCw className="h-5 w-5 animate-spin" />
                                            Đang xóa...
                                        </>
                                    ) : (
                                        <>
                                            <Trash2 className="h-5 w-5" />
                                            Xóa ngay
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ToastContainer
                position="top-right"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme="light"
                className="mt-16 lg:mt-0"
                toastClassName="rounded-xl shadow-2xl"
            />
        </div>
    );
};

export default CalendarView;