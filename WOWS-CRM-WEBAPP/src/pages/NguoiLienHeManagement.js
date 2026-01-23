import React, { useState, useEffect } from 'react';
import {
    Plus, Edit, Trash, Search, X, Phone, Mail, User, Briefcase,
    CheckCircle, XCircle, AlertCircle, FileText, Users, UserPlus, Save
} from 'lucide-react';
import { toast } from 'react-toastify';
import authUtils from '../utils/authUtils';

const NguoiLienHeManagement = ({ customerId, customerName }) => {
    const [contactList, setContactList] = useState([]);
    const [filteredList, setFilteredList] = useState([]);
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [currentContact, setCurrentContact] = useState(null);
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [contactToDelete, setContactToDelete] = useState(null);
    const [loading, setLoading] = useState(false);

    // State cho form modal
    const [formData, setFormData] = useState({
        IDLH: '',
        ID_KH_REF: customerId || '',
        TENNGUOI_LIENHE: '',
        CHUCVU: '',
        SDT: '',
        EMAIL: '',
        GHICHU: '',
        HIEU_LUC: 'Đang hiệu lực'
    });
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch danh sách người liên hệ
    useEffect(() => {
        if (customerId) {
            fetchContacts();
        }
    }, [customerId]);

    // Filter danh sách khi search thay đổi
    useEffect(() => {
        if (search.trim() === '') {
            setFilteredList(contactList);
        } else {
            const searchLower = search.toLowerCase();
            const filtered = contactList.filter(contact =>
                contact.TENNGUOI_LIENHE?.toLowerCase().includes(searchLower) ||
                contact.CHUCVU?.toLowerCase().includes(searchLower) ||
                contact.SDT?.toLowerCase().includes(searchLower) ||
                contact.EMAIL?.toLowerCase().includes(searchLower)
            );
            setFilteredList(filtered);
        }
    }, [search, contactList]);

    // Update form khi currentContact thay đổi
    useEffect(() => {
        if (currentContact) {
            setFormData({
                IDLH: currentContact.IDLH || '',
                ID_KH_REF: currentContact.ID_KH_REF || customerId || '',
                TENNGUOI_LIENHE: currentContact.TENNGUOI_LIENHE || '',
                CHUCVU: currentContact.CHUCVU || '',
                SDT: currentContact.SDT || '',
                EMAIL: currentContact.EMAIL || '',
                GHICHU: currentContact.GHICHU || '',
                HIEU_LUC: currentContact.HIEU_LUC || 'Đang hiệu lực'
            });
        } else {
            setFormData({
                IDLH: '',
                ID_KH_REF: customerId || '',
                TENNGUOI_LIENHE: '',
                CHUCVU: '',
                SDT: '',
                EMAIL: '',
                GHICHU: '',
                HIEU_LUC: 'Đang hiệu lực'
            });
        }
        setErrors({});
    }, [currentContact, customerId]);

    const fetchContacts = async () => {
        setLoading(true);
        try {
            const result = await authUtils.apiRequest('NGUOI_LIENHE', 'Find', {
                Properties: {
                    Selector: `Filter(NGUOI_LIENHE, [ID_KH_REF] = "${customerId}")`
                }
            });

            if (result && Array.isArray(result)) {
                setContactList(result);
                setFilteredList(result);
            } else {
                setContactList([]);
                setFilteredList([]);
            }
        } catch (error) {
            console.error('Error fetching contacts:', error);
            toast.error('Lỗi khi tải danh sách người liên hệ');
            setContactList([]);
            setFilteredList([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAddNew = () => {
        setCurrentContact(null);
        setShowModal(true);
    };

    const handleEdit = (contact) => {
        setCurrentContact(contact);
        setShowModal(true);
    };

    const handleChange = (field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
        if (errors[field]) {
            setErrors(prev => ({
                ...prev,
                [field]: ''
            }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.TENNGUOI_LIENHE?.trim()) {
            newErrors.TENNGUOI_LIENHE = 'Vui lòng nhập tên người liên hệ';
        }

        if (!formData.SDT?.trim()) {
            newErrors.SDT = 'Vui lòng nhập số điện thoại';
        } else if (!/^[0-9]{10,11}$/.test(formData.SDT.trim())) {
            newErrors.SDT = 'Số điện thoại không hợp lệ (10-11 chữ số)';
        }

        if (formData.EMAIL?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.EMAIL.trim())) {
            newErrors.EMAIL = 'Email không hợp lệ';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSave = async () => {
        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);
        try {
            const contactData = {
                ...formData,
                ID_KH_REF: customerId
            };

            if (currentContact) {
                await authUtils.apiRequest('NGUOI_LIENHE', 'Edit', {
                    Properties: {
                        Locale: "vi-VN",
                        Timezone: "Asia/Ho_Chi_Minh"
                    },
                    Rows: [contactData]
                });
                toast.success('Cập nhật người liên hệ thành công!');
            } else {
                await authUtils.apiRequest('NGUOI_LIENHE', 'Add', {
                    Properties: {
                        Locale: "vi-VN",
                        Timezone: "Asia/Ho_Chi_Minh"
                    },
                    Rows: [contactData]
                });
                toast.success('Thêm người liên hệ thành công!');
            }

            fetchContacts();
            setShowModal(false);
        } catch (error) {
            console.error('Error saving contact:', error);
            toast.error('Lỗi khi lưu người liên hệ');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteClick = (contact) => {
        setContactToDelete(contact);
        setShowDeleteConfirmation(true);
    };

    const handleDeleteConfirm = async () => {
        if (!contactToDelete) return;

        try {
            await authUtils.apiRequest('NGUOI_LIENHE', 'Delete', {
                Properties: {
                    Locale: "vi-VN",
                    Timezone: "Asia/Ho_Chi_Minh"
                },
                Rows: [{ IDLH: contactToDelete.IDLH }]
            });

            toast.success('Xóa người liên hệ thành công!');
            fetchContacts();
        } catch (error) {
            console.error('Error deleting contact:', error);
            toast.error('Lỗi khi xóa người liên hệ');
        } finally {
            setShowDeleteConfirmation(false);
            setContactToDelete(null);
        }
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setFormData({
            IDLH: '',
            ID_KH_REF: customerId || '',
            TENNGUOI_LIENHE: '',
            CHUCVU: '',
            SDT: '',
            EMAIL: '',
            GHICHU: '',
            HIEU_LUC: 'Đang hiệu lực'
        });
        setErrors({});
    };

    const getStatusBadge = (hieuLuc) => {
        if (hieuLuc === 'Đang hiệu lực') {
            return (
                <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Đang hiệu lực
                </span>
            );
        } else {
            return (
                <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300">
                    <XCircle className="h-3 w-3 mr-1" />
                    Hết hiệu lực
                </span>
            );
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-2">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                    {customerName && (
                        <p className="text-sm dark:text-gray-400">
                            Khách hàng: <span className="font-semibold">{customerName}</span>
                        </p>
                    )}
                <button
                    onClick={handleAddNew}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition shadow-md flex items-center text-sm font-medium"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Thêm người liên hệ
                </button>
            </div>

            {/* Search */}
            <div className="mb-4">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên, chức vụ, SĐT, email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    />
                    {search && (
                        <button
                            onClick={() => setSearch('')}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    )}
                </div>
            </div>

            {/* Table */}
            {loading ? (
                <div className="flex justify-center items-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
            ) : filteredList.length === 0 ? (
                <div className="text-center py-8">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500 dark:text-gray-400">
                        {search ? 'Không tìm thấy người liên hệ nào' : 'Chưa có người liên hệ nào'}
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                    <User className="h-4 w-4 inline mr-1" />
                                    Tên
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                    <Briefcase className="h-4 w-4 inline mr-1" />
                                    Chức vụ
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                    <Phone className="h-4 w-4 inline mr-1" />
                                    SĐT
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                    <Mail className="h-4 w-4 inline mr-1" />
                                    Email
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                    Trạng thái
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                    <FileText className="h-4 w-4 inline mr-1" />
                                    Ghi chú
                                </th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                    Thao tác
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredList.map((contact) => (
                                <tr
                                    key={contact.IDLH}
                                    className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                >
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                                            {contact.TENNGUOI_LIENHE}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="text-sm text-gray-600 dark:text-gray-300">
                                            {contact.CHUCVU || '-'}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="text-sm text-gray-600 dark:text-gray-300">
                                            {contact.SDT}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="text-sm text-gray-600 dark:text-gray-300">
                                            {contact.EMAIL || '-'}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        {getStatusBadge(contact.HIEU_LUC)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="text-sm text-gray-600 dark:text-gray-300 max-w-xs truncate">
                                            {contact.GHICHU || '-'}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-center">
                                        <div className="flex justify-center gap-2">
                                            <button
                                                onClick={() => handleEdit(contact)}
                                                className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                                title="Chỉnh sửa"
                                            >
                                                <Edit className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteClick(contact)}
                                                className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                                                title="Xóa"
                                            >
                                                <Trash className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Modal Form */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-3 sm:p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                        {/* Header */}
                        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 p-4">
                            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center">
                                <UserPlus className="h-5 w-5 mr-2 text-blue-600" />
                                {currentContact ? 'Chỉnh sửa người liên hệ' : 'Thêm người liên hệ'}
                            </h2>
                            <button
                                onClick={handleCloseModal}
                                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {/* Thông tin cơ bản */}
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-700 dark:to-gray-600 p-4 rounded-xl">
                                <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                    <User className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" />
                                    Thông tin cơ bản
                                </h3>

                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Tên người liên hệ <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.TENNGUOI_LIENHE}
                                            onChange={(e) => handleChange('TENNGUOI_LIENHE', e.target.value)}
                                            className={`w-full px-3 py-2 border ${errors.TENNGUOI_LIENHE ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'} rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white`}
                                            placeholder="Nhập tên người liên hệ"
                                        />
                                        {errors.TENNGUOI_LIENHE && (
                                            <p className="text-red-500 text-xs mt-1">{errors.TENNGUOI_LIENHE}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            <Briefcase className="h-4 w-4 inline mr-1" />
                                            Chức vụ
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.CHUCVU}
                                            onChange={(e) => handleChange('CHUCVU', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                            placeholder="Nhập chức vụ"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Thông tin liên hệ */}
                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-gray-700 dark:to-gray-600 p-4 rounded-xl">
                                <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                    <Phone className="h-4 w-4 mr-2 text-green-600 dark:text-green-400" />
                                    Thông tin liên hệ
                                </h3>

                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Số điện thoại <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="tel"
                                            value={formData.SDT}
                                            onChange={(e) => handleChange('SDT', e.target.value)}
                                            className={`w-full px-3 py-2 border ${errors.SDT ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'} rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white`}
                                            placeholder="Nhập số điện thoại"
                                        />
                                        {errors.SDT && (
                                            <p className="text-red-500 text-xs mt-1">{errors.SDT}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            <Mail className="h-4 w-4 inline mr-1" />
                                            Email
                                        </label>
                                        <input
                                            type="email"
                                            value={formData.EMAIL}
                                            onChange={(e) => handleChange('EMAIL', e.target.value)}
                                            className={`w-full px-3 py-2 border ${errors.EMAIL ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'} rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white`}
                                            placeholder="Nhập email"
                                        />
                                        {errors.EMAIL && (
                                            <p className="text-red-500 text-xs mt-1">{errors.EMAIL}</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Trạng thái và ghi chú */}
                            <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-gray-700 dark:to-gray-600 p-4 rounded-xl">
                                <h3 className="text-base font-semibold text-gray-800 dark:text-white mb-3 flex items-center">
                                    <FileText className="h-4 w-4 mr-2 text-purple-600 dark:text-purple-400" />
                                    Trạng thái và ghi chú
                                </h3>

                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            <CheckCircle className="h-4 w-4 inline mr-1" />
                                            Hiệu lực <span className="text-red-500">*</span>
                                        </label>
                                        <select
                                            value={formData.HIEU_LUC}
                                            onChange={(e) => handleChange('HIEU_LUC', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                                        >
                                            <option value="Đang hiệu lực">Đang hiệu lực</option>
                                            <option value="Hết hiệu lực">Hết hiệu lực</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Ghi chú
                                        </label>
                                        <textarea
                                            value={formData.GHICHU}
                                            onChange={(e) => handleChange('GHICHU', e.target.value)}
                                            rows="3"
                                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white resize-none"
                                            placeholder="Nhập ghi chú (nếu có)"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
                            <div className="flex justify-end gap-2">
                                <button
                                    onClick={handleCloseModal}
                                    disabled={isSubmitting}
                                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition text-sm font-medium disabled:opacity-50"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={isSubmitting}
                                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition text-sm font-medium shadow-md flex items-center disabled:opacity-50"
                                >
                                    <Save className="h-4 w-4 mr-2" />
                                    {isSubmitting ? 'Đang lưu...' : (currentContact ? 'Cập nhật' : 'Thêm mới')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteConfirmation && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6">
                        <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 dark:bg-red-900/30 rounded-full mb-4">
                            <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white text-center mb-2">
                            Xác nhận xóa
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 text-center mb-6">
                            Bạn có chắc chắn muốn xóa người liên hệ{' '}
                            <span className="font-semibold">{contactToDelete?.TENNGUOI_LIENHE}</span>?
                            <br />
                            Hành động này không thể hoàn tác.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowDeleteConfirmation(false)}
                                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition text-sm font-medium"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={handleDeleteConfirm}
                                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm font-medium"
                            >
                                Xóa
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NguoiLienHeManagement;
