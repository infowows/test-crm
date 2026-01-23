import React from 'react';
import { Filter, X } from 'lucide-react';

const FilterPanel = ({
    filters,
    onFilterChange,
    onClearFilters,
    nguonList,
    salesList,
    customerCount,
}) => {
    const handleCheckboxChange = (category, value) => {
        const currentValues = filters[category] || [];
        const newValues = currentValues.includes(value)
            ? currentValues.filter((v) => v !== value)
            : [...currentValues, value];

        onFilterChange({ ...filters, [category]: newValues });
    };

    const getActiveFiltersCount = () => {
        return (
            filters.nguon.length +
            filters.trangThai.length +
            filters.danhGia.length +
            filters.sales.length
        );
    };

    const activeCount = getActiveFiltersCount();

    return (
        <div className="p-4 h-full overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 pb-4 border-b">
                <div className="flex items-center gap-2">
                    <Filter className="h-5 w-5 text-amber-500" />
                    <h2 className="text-lg font-bold text-gray-800">Bộ lọc</h2>
                </div>
                {activeCount > 0 && (
                    <button
                        onClick={onClearFilters}
                        className="text-xs text-amber-600 hover:text-amber-700 font-medium"
                    >
                        Xóa tất cả
                    </button>
                )}
            </div>

            {/* Active Filters Count */}
            {activeCount > 0 && (
                <div className="mb-4 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-sm text-amber-800">
                        <span className="font-semibold">{activeCount}</span> bộ lọc đang áp dụng
                    </p>
                    <p className="text-xs text-amber-600 mt-1">
                        Hiển thị {customerCount} khách hàng
                    </p>
                </div>
            )}

            {/* Filter Sections */}
            <div className="space-y-6">
                {/* Status Filter */}
                <FilterSection title="Trạng thái">
                    <div className="space-y-2">
                        <FilterCheckbox
                            label="Tiềm năng (TN)"
                            checked={filters.trangThai.includes('TN')}
                            onChange={() => handleCheckboxChange('trangThai', 'TN')}
                            color="amber"
                        />
                        <FilterCheckbox
                            label="Khách hàng (KH)"
                            checked={filters.trangThai.includes('KH')}
                            onChange={() => handleCheckboxChange('trangThai', 'KH')}
                            color="green"
                        />
                    </div>
                </FilterSection>

                {/* Rating Filter */}
                <FilterSection title="Đánh giá tiềm năng">
                    <div className="space-y-2">
                        {['⭐⭐⭐⭐⭐', '⭐⭐⭐⭐', '⭐⭐⭐', '⭐⭐', '⭐'].map((rating) => (
                            <FilterCheckbox
                                key={rating}
                                label={rating}
                                checked={filters.danhGia.includes(rating)}
                                onChange={() => handleCheckboxChange('danhGia', rating)}
                            />
                        ))}
                    </div>
                </FilterSection>

                {/* Source Filter */}
                {nguonList.length > 0 && (
                    <FilterSection title="Nguồn khách hàng">
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                            {nguonList.map((nguon) => (
                                <FilterCheckbox
                                    key={nguon['ID_NGUON']}
                                    label={nguon['NGUỒN'] || nguon['ID_NGUON']}
                                    checked={filters.nguon.includes(nguon['NGUỒN'] || nguon['ID_NGUON'])}
                                    onChange={() =>
                                        handleCheckboxChange('nguon', nguon['NGUỒN'] || nguon['ID_NGUON'])
                                    }
                                />
                            ))}
                        </div>
                    </FilterSection>
                )}

                {/* Sales Filter */}
                {salesList.length > 0 && (
                    <FilterSection title="Sales phụ trách">
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                            {salesList.map((sales) => (
                                <FilterCheckbox
                                    key={sales}
                                    label={sales}
                                    checked={filters.sales.includes(sales)}
                                    onChange={() => handleCheckboxChange('sales', sales)}
                                />
                            ))}
                        </div>
                    </FilterSection>
                )}
            </div>

            {/* Results Summary */}
            <div className="mt-6 pt-4 border-t">
                <div className="text-center">
                    <p className="text-2xl font-bold text-amber-600">{customerCount}</p>
                    <p className="text-sm text-gray-600">khách hàng phù hợp</p>
                </div>
            </div>
        </div>
    );
};

const FilterSection = ({ title, children }) => (
    <div className="pb-4 border-b border-gray-200 last:border-b-0">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">{title}</h3>
        {children}
    </div>
);

const FilterCheckbox = ({ label, checked, onChange, color = 'amber' }) => {
    const colorClasses = {
        amber: 'accent-amber-500',
        green: 'accent-green-500',
    };

    return (
        <label className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors group">
            <input
                type="checkbox"
                checked={checked}
                onChange={onChange}
                className={`w-4 h-4 ${colorClasses[color] || colorClasses.amber} cursor-pointer`}
            />
            <span className="text-sm text-gray-700 group-hover:text-gray-900 select-none">
                {label}
            </span>
        </label>
    );
};

export default FilterPanel;
