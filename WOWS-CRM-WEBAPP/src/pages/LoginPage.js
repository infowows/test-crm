import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import authUtils from '../utils/authUtils';
import config from '../config/config';
import { toast } from 'react-toastify';
import { Card, CardContent } from '../components/ui/card';
import { 
    Eye, 
    EyeOff, 
    User, 
    Lock, 
    BarChart3, 
    CheckCircle, 
    Settings,
    FileText,
    ShoppingCart,
    TrendingUp,
    Package
} from 'lucide-react';

const LoginPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({
        username: '',
        password: ''
    });

    const [rememberMe, setRememberMe] = useState(false);

    useEffect(() => {
        if (authUtils.isAuthenticated()) {
            const returnUrl = localStorage.getItem('returnUrl');
            if (returnUrl) {
                localStorage.removeItem('returnUrl');
                navigate(returnUrl);
            } else {
                navigate(config.ROUTES.DASHBOARD);
            }
        }

        // Tự động điền lại nếu đã lưu
        const remembered = localStorage.getItem('rememberedUser');
        if (remembered) {
            const { username, password } = JSON.parse(remembered);
            setFormData({ username, password });
            setRememberMe(true);
        }
    }, [navigate]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.username || !formData.password) {
            toast.error('Vui lòng nhập đầy đủ thông tin đăng nhập!');
            return;
        }

        setLoading(true);
        try {
            const user = await authUtils.login(formData.username, formData.password);
            toast.success(`Xin chào ${user.ten_nguoi_dung || user.username}!`);

            // Lưu thông tin nếu chọn "Ghi nhớ đăng nhập"
            if (rememberMe) {
                localStorage.setItem('rememberedUser', JSON.stringify({
                    username: formData.username,
                    password: formData.password
                }));
            } else {
                localStorage.removeItem('rememberedUser');
            }

            setTimeout(() => {
                const returnUrl = localStorage.getItem('returnUrl');
                if (returnUrl) {
                    localStorage.removeItem('returnUrl');
                    navigate(returnUrl);
                } else {
                    navigate(config.ROUTES.DASHBOARD);
                }
            }, 300);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-gradient-to-br from-slate-50 to-orange-50">
            {/* Left panel - Environmental Project Management branding */}
            <div className="hidden xl:flex xl:w-1/2 2xl:w-3/5 bg-gradient-to-br from-amber-900 via-amber-800 to-orange-900 relative overflow-hidden">
                {/* Background pattern - business grid */}
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute inset-0" style={{
                        backgroundImage: `
                            linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)
                        `,
                        backgroundSize: '50px 50px'
                    }}></div>
                </div>

                {/* Floating business elements */}
                <div className="absolute top-16 left-8 opacity-15">
                    <ShoppingCart className="w-24 h-24 text-white transform rotate-12" />
                </div>
                <div className="absolute bottom-24 right-12 opacity-15">
                    <FileText className="w-20 h-20 text-white transform -rotate-12" />
                </div>
                <div className="absolute top-1/3 right-16 opacity-15">
                    <TrendingUp className="w-16 h-16 text-white transform rotate-45" />
                </div>
                <div className="absolute bottom-1/3 left-16 opacity-10">
                    <Package className="w-18 h-18 text-white transform -rotate-45" />
                </div>

                <div className="flex flex-col justify-center items-center z-20 p-8 w-full">
                    {/* Logo environmental management */}
                    <div className="flex items-center justify-center mb-6">
                        <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-2xl p-2">
                            <img 
                                src="/logo1.png" 
                                alt="WOWS GROUP" 
                                className="w-full h-full object-contain"
                            />
                        </div>
                    </div>

                    <div className="text-center space-y-4 max-w-lg">
                        <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight">
                            Hệ thống
                            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-orange-200 to-amber-100">
                                WOWS CRM
                            </span>
                        </h1>
                        <p className="text-lg text-orange-50 leading-relaxed">
                            Quản lý toàn diện Khách hàng, Danh mục hàng hóa, Báo giá và Hợp đồng - Giải pháp CRM hiện đại cho doanh nghiệp
                        </p>

                        {/* Key Features */}
                        <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto mt-8">
                            <div className="flex flex-col items-center space-y-2 text-orange-50">
                                <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/30">
                                    <User className="w-6 h-6 text-orange-100" />
                                </div>
                                <span className="text-xs font-medium">Quản lý Khách hàng</span>
                            </div>
                            <div className="flex flex-col items-center space-y-2 text-orange-50">
                                <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/30">
                                    <Settings className="w-6 h-6 text-orange-100" />
                                </div>
                                <span className="text-xs font-medium">Danh mục Hàng hóa</span>
                            </div>
                            <div className="flex flex-col items-center space-y-2 text-orange-50">
                                <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/30">
                                    <BarChart3 className="w-6 h-6 text-orange-100" />
                                </div>
                                <span className="text-xs font-medium">Báo giá nhanh</span>
                            </div>
                            <div className="flex flex-col items-center space-y-2 text-orange-50">
                                <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/30">
                                    <CheckCircle className="w-6 h-6 text-orange-100" />
                                </div>
                                <span className="text-xs font-medium">Quản lý Hợp đồng</span>
                            </div>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-3 gap-3 mt-8 max-w-md mx-auto">
                            <div className="text-center p-3 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20">
                                <div className="text-xl font-bold text-white">1000+</div>
                                <div className="text-xs text-orange-100">Khách hàng</div>
                            </div>
                            <div className="text-center p-3 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20">
                                <div className="text-xl font-bold text-white">5000+</div>
                                <div className="text-xs text-orange-100">Báo giá</div>
                            </div>
                            <div className="text-center p-3 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20">
                                <div className="text-xl font-bold text-white">3000+</div>
                                <div className="text-xs text-orange-100">Hợp đồng</div>
                            </div>
                        </div>

                        <div className="mt-6 p-4 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
                            <p className="text-orange-50 text-base font-medium">
                                "Quản lý hiệu quả - Tăng trưởng bền vững - Thành công vượt trội"
                            </p>
                        </div>

                        {/* WOWS GROUP Logo text */}
                        <div className="mt-8">
                            <p className="text-3xl font-bold text-white tracking-wider">WOWS</p>
                            <p className="text-sm text-orange-100 font-medium mt-1">GROUP</p>
                            <p className="text-xs text-orange-200 mt-1">BUSINESS MANAGEMENT SOLUTIONS</p>
                        </div>
                    </div>
                </div>

                {/* Animated background elements */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-10 -right-10 w-80 h-80 bg-gradient-to-r from-orange-400/20 to-amber-400/20 rounded-full blur-3xl animate-pulse"></div>
                    <div className="absolute -bottom-10 -left-10 w-80 h-80 bg-gradient-to-r from-amber-400/20 to-yellow-400/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
                </div>
            </div>

            {/* Right panel - Login form */}
            <div className="w-full xl:w-1/2 2xl:w-2/5 flex items-center justify-center p-6">
                <div className="w-full max-w-md">
                    {/* Mobile header - only show when left panel is hidden */}
                    <div className="xl:hidden text-center mb-8">
                        <div className="w-16 h-16 bg-white rounded-2xl mx-auto flex items-center justify-center shadow-xl mb-4 p-2">
                            <img 
                                src="/logo1.png" 
                                alt="WOWS CRM" 
                                className="w-full h-full object-contain"
                            />
                        </div>
                        <h1 className="text-3xl font-bold text-gray-800 mb-2 leading-tight">
                            Hệ thống
                            <br />
                            WOWS CRM
                        </h1>
                        <p className="text-gray-600 text-sm">
                            WOWS GROUP - Business Management Solutions
                        </p>
                    </div>

                    <Card className="border-0 shadow-2xl bg-white/95 backdrop-blur-sm rounded-3xl overflow-hidden">
                        <CardContent className="p-8">
                            <div className="text-center mb-6">
                                {/* Login icon */}
                                <div className="w-16 h-16 bg-gradient-to-br from-amber-800 to-orange-700 rounded-2xl mx-auto flex items-center justify-center shadow-xl mb-4">
                                    <Lock className="w-8 h-8 text-white" />
                                </div>
                                <h1 className="text-2xl font-bold text-gray-800 mb-1">
                                    Đăng nhập
                                </h1>
                                <p className="text-gray-600 text-sm">
                                    Truy cập hệ thống WOWS CRM
                                </p>
                            </div>

                            {location.state?.from && (
                                <div className="mb-6 p-3 bg-gradient-to-r from-orange-50 to-amber-50 border-l-4 border-amber-700 rounded-lg">
                                    <p className="text-amber-800 text-sm">
                                        Bạn cần đăng nhập để truy cập <strong>{location.state.from}</strong>
                                    </p>
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div className="space-y-1">
                                    <label
                                        htmlFor="username"
                                        className="block text-sm font-semibold text-gray-700"
                                    >
                                        Tên đăng nhập
                                    </label>
                                    <div className="relative group">
                                        <input
                                            id="username"
                                            name="username"
                                            type="text"
                                            required
                                            placeholder="Nhập tên đăng nhập của bạn"
                                            className="w-full h-12 pl-4 pr-12 rounded-xl border-2 border-gray-200 focus:border-amber-700 
                                                      focus:ring-4 focus:ring-amber-700/20 transition-all duration-300 outline-none 
                                                      bg-gray-50 focus:bg-white text-gray-800 placeholder-gray-400"
                                            value={formData.username}
                                            onChange={handleChange}
                                        />
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-amber-700 transition-colors">
                                            <User className="h-5 w-5" />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <div className="flex justify-between items-center">
                                        <label
                                            htmlFor="password"
                                            className="block text-sm font-semibold text-gray-700"
                                        >
                                            Mật khẩu
                                        </label>
                                        <button 
                                            type="button"
                                            className="text-sm text-amber-700 hover:text-amber-800 font-medium hover:underline transition-colors"
                                        >
                                            Quên mật khẩu?
                                        </button>
                                    </div>
                                    <div className="relative group">
                                        <input
                                            id="password"
                                            name="password"
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            placeholder="Nhập mật khẩu của bạn"
                                            className="w-full h-12 pl-4 pr-12 rounded-xl border-2 border-gray-200 focus:border-amber-700
                                                      focus:ring-4 focus:ring-amber-700/20 transition-all duration-300 outline-none 
                                                      bg-gray-50 focus:bg-white text-gray-800 placeholder-gray-400"
                                            value={formData.password}
                                            onChange={handleChange}
                                        />
                                        <button
                                            type="button"
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-amber-700 
                                                      hover:text-amber-800 transition-colors"
                                            onClick={() => setShowPassword(!showPassword)}
                                        >
                                            {showPassword ? (
                                                <EyeOff className="h-5 w-5" />
                                            ) : (
                                                <Eye className="h-5 w-5" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex items-center">
                                    <input
                                        id="rememberMe"
                                        type="checkbox"
                                        checked={rememberMe}
                                        onChange={e => setRememberMe(e.target.checked)}
                                        className="h-4 w-4 text-amber-700 border-2 border-gray-300 rounded focus:ring-amber-700 focus:ring-2"
                                    />
                                    <label htmlFor="rememberMe" className="ml-3 text-sm font-medium text-gray-700">
                                        Ghi nhớ đăng nhập
                                    </label>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full h-12 bg-gradient-to-r from-amber-800 to-orange-700 hover:from-amber-900 hover:to-orange-800
                                              text-white font-bold text-base rounded-xl shadow-xl hover:shadow-2xl
                                              transform hover:-translate-y-0.5 transition-all duration-300
                                              disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none
                                              flex items-center justify-center space-x-2"
                                >
                                    {loading ? (
                                        <div className="flex items-center">
                                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            <span>Đang xử lý...</span>
                                        </div>
                                    ) : (
                                        <>
                                            <User className="w-5 h-5" />
                                            <span>ĐĂNG NHẬP HỆ THỐNG</span>
                                        </>
                                    )}
                                </button>
                            </form>

                            <div className="mt-6 text-center">
                                <p className="text-sm text-gray-600">
                                    Cần hỗ trợ?
                                    <button className="text-amber-700 font-semibold ml-2 hover:text-amber-800 hover:underline transition-colors">
                                        Liên hệ quản trị viên
                                    </button>
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="text-center mt-6 space-y-1">
                        <p className="text-xs text-gray-400">
                            Phiên bản 1.0.0 - WOWS GROUP © 2025
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;