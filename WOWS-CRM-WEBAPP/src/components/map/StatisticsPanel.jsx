import React from 'react';
import { BarChart2, Users, TrendingUp, UserCheck, DollarSign, Star } from 'lucide-react';
import { formatCurrency } from '../../utils/mapUtils';

const StatisticsPanel = ({ statistics }) => {
    const { total, tn, kh, highPotential, totalRevenue, bySource, bySales, byRating } = statistics;

    return (
        <div className="p-4 h-full overflow-y-auto">
            {/* Header */}
            <div className="flex items-center gap-2 mb-4 pb-4 border-b">
                <BarChart2 className="h-5 w-5 text-amber-500" />
                <h2 className="text-lg font-bold text-gray-800">Thống kê khu vực</h2>
            </div>

            {/* Overview Cards */}
            <div className="grid grid-cols-2 gap-3 mb-6">
                <StatCard
                    icon={Users}
                    label="Tổng số"
                    value={total}
                    color="blue"
                />
                <StatCard
                    icon={TrendingUp}
                    label="Tiềm năng"
                    value={tn}
                    color="amber"
                />
                <StatCard
                    icon={UserCheck}
                    label="Khách hàng"
                    value={kh}
                    color="green"
                />
                <StatCard
                    icon={Star}
                    label="Tiềm năng cao"
                    value={highPotential}
                    color="purple"
                />
            </div>

            {/* Revenue Card */}
            {totalRevenue > 0 && (
                <div className="mb-6 p-4 bg-gradient-to-br from-emerald-50 to-green-50 border border-green-200 rounded-xl">
                    <div className="flex items-center gap-2 mb-2">
                        <DollarSign className="h-5 w-5 text-green-600" />
                        <h3 className="text-sm font-semibold text-green-800">Tổng doanh thu</h3>
                    </div>
                    <p className="text-2xl font-bold text-green-700">
                        {formatCurrency(totalRevenue)}
                    </p>
                    <p className="text-xs text-green-600 mt-1">
                        Từ {kh} khách hàng
                    </p>
                </div>
            )}

            {/* By Source */}
            {Object.keys(bySource).length > 0 && (
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Theo nguồn</h3>
                    <div className="space-y-2">
                        {Object.entries(bySource)
                            .sort(([, a], [, b]) => b - a)
                            .slice(0, 8)
                            .map(([source, count]) => (
                                <div key={source} className="flex items-center justify-between text-sm">
                                    <span className="text-gray-700 truncate flex-1 mr-2">{source}</span>
                                    <div className="flex items-center gap-2">
                                        <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-amber-500 rounded-full"
                                                style={{
                                                    width: `${(count / total) * 100}%`,
                                                }}
                                            />
                                        </div>
                                        <span className="font-semibold text-amber-600 w-8 text-right">
                                            {count}
                                        </span>
                                    </div>
                                </div>
                            ))}
                    </div>
                </div>
            )}

            {/* By Rating */}
            {byRating.some((count) => count > 0) && (
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Phân bố đánh giá</h3>
                    <div className="space-y-2">
                        {[5, 4, 3, 2, 1].map((star) => {
                            const count = byRating[star - 1] || 0;
                            const percentage = total > 0 ? (count / total) * 100 : 0;

                            return (
                                <div key={star} className="flex items-center gap-2">
                                    <span className="text-xs w-14 flex-shrink-0">
                                        {'⭐'.repeat(star)}
                                    </span>
                                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-amber-500 rounded-full transition-all"
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                    <span className="text-xs text-gray-600 w-12 text-right">
                                        {count} ({percentage.toFixed(0)}%)
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* By Sales */}
            {Object.keys(bySales).length > 0 && (
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Theo sales</h3>
                    <div className="space-y-2">
                        {Object.entries(bySales)
                            .sort(([, a], [, b]) => b - a)
                            .slice(0, 8)
                            .map(([sales, count]) => (
                                <div key={sales} className="flex items-center justify-between text-sm">
                                    <span className="text-gray-700 truncate flex-1 mr-2">{sales}</span>
                                    <div className="flex items-center gap-2">
                                        <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-blue-500 rounded-full"
                                                style={{
                                                    width: `${(count / total) * 100}%`,
                                                }}
                                            />
                                        </div>
                                        <span className="font-semibold text-blue-600 w-8 text-right">
                                            {count}
                                        </span>
                                    </div>
                                </div>
                            ))}
                    </div>
                </div>
            )}

            {/* Info Note */}
            <div className="mt-6 pt-4 border-t">
                <p className="text-xs text-gray-500 text-center">
                    Thống kê dựa trên khách hàng hiển thị trong vùng bản đồ hiện tại
                </p>
            </div>
        </div>
    );
};

const StatCard = ({ icon: Icon, label, value, color }) => {
    const colorClasses = {
        blue: 'from-blue-50 to-blue-100 border-blue-200 text-blue-700',
        amber: 'from-amber-50 to-amber-100 border-amber-200 text-amber-700',
        green: 'from-green-50 to-green-100 border-green-200 text-green-700',
        purple: 'from-purple-50 to-purple-100 border-purple-200 text-purple-700',
    };

    const iconColorClasses = {
        blue: 'text-blue-600',
        amber: 'text-amber-600',
        green: 'text-green-600',
        purple: 'text-purple-600',
    };

    return (
        <div
            className={`p-3 bg-gradient-to-br ${colorClasses[color]} border rounded-xl`}
        >
            <div className="flex items-center gap-2 mb-2">
                <Icon className={`h-4 w-4 ${iconColorClasses[color]}`} />
                <span className="text-xs font-medium">{label}</span>
            </div>
            <p className={`text-2xl font-bold ${iconColorClasses[color]}`}>{value}</p>
        </div>
    );
};

export default StatisticsPanel;
