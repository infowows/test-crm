import React, { useState, useRef } from 'react';
import { X, Image as ImageIcon } from 'lucide-react';
import { toast } from 'react-toastify';
import authUtils from '../utils/authUtils';
import { clearIconsCache } from '../config/menuConfig';

const IconUploadModal = ({ isOpen, onClose, menuItem, onUploadSuccess }) => {
    const [selectedImage, setSelectedImage] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef(null);

    const handleImageChange = (file) => {
        if (!file) return;

        // Validate
        const validation = authUtils.validateIconImage(file);
        if (!validation.isValid) {
            toast.error(validation.errors.join('\n'));
            return;
        }

        // Preview
        const reader = new FileReader();
        reader.onloadend = () => {
            setSelectedImage(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const handleFileInputChange = (event) => {
        if (event.target.files && event.target.files[0]) {
            handleImageChange(event.target.files[0]);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleImageChange(e.dataTransfer.files[0]);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleUpload = async () => {
        if (!selectedImage || !fileInputRef.current?.files[0]) {
            toast.error('Vui lòng chọn ảnh');
            return;
        }

        setIsUploading(true);
        const toastId = toast.loading('Đang tải icon lên...');

        try {
            const file = fileInputRef.current.files[0];
            const result = await authUtils.uploadMenuIcon(file, menuItem.id);

            if (result && result.success && result.url) {
                toast.update(toastId, {
                    render: 'Tải icon thành công!',
                    type: 'success',
                    isLoading: false,
                    autoClose: 2000
                });

                // Clear cache để force refresh lần sau
                clearIconsCache();

                onUploadSuccess(menuItem.id, result.url);
                setSelectedImage(null);
                onClose();
            }
        } catch (error) {
            console.error('Error uploading icon:', error);
            toast.update(toastId, {
                render: `Lỗi: ${error.message}`,
                type: 'error',
                isLoading: false,
                autoClose: 3000
            });
        } finally {
            setIsUploading(false);
        }
    };

    const handleRemoveIcon = async () => {
        if (!window.confirm('Bạn có chắc muốn xóa icon tùy chỉnh?')) return;

        const toastId = toast.loading('Đang xóa icon...');
        try {
            await authUtils.deleteMenuIcon(menuItem.id);
            toast.update(toastId, {
                render: 'Đã xóa icon',
                type: 'success',
                isLoading: false,
                autoClose: 2000
            });

            // Clear cache để force refresh lần sau
            clearIconsCache();

            onUploadSuccess(menuItem.id, null);
            setSelectedImage(null);
            onClose();
        } catch (error) {
            toast.update(toastId, {
                render: `Lỗi: ${error.message}`,
                type: 'error',
                isLoading: false,
                autoClose: 3000
            });
        }
    };

    if (!isOpen || !menuItem) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 mx-4">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold">Upload Icon - {menuItem.text}</h3>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                        isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
                    }`}
                >
                    {selectedImage ? (
                        <div className="relative inline-block">
                            <img
                                src={selectedImage}
                                alt="Preview"
                                className="w-32 h-32 mx-auto object-contain"
                            />
                            <button
                                onClick={() => setSelectedImage(null)}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    ) : (
                        <div>
                            <ImageIcon className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                            <p className="text-gray-600 mb-2">Kéo thả ảnh vào đây</p>
                            <p className="text-sm text-gray-500 mb-4">hoặc</p>
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors"
                            >
                                Chọn file
                            </button>
                            <p className="text-xs text-gray-500 mt-2">PNG, JPG, SVG - Tối đa 1MB</p>
                        </div>
                    )}

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/svg+xml"
                        onChange={handleFileInputChange}
                        className="hidden"
                    />
                </div>

                <div className="mt-6 flex gap-2">
                    <button
                        onClick={handleUpload}
                        disabled={!selectedImage || isUploading}
                        className="flex-1 bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                    >
                        {isUploading ? 'Đang tải...' : 'Upload'}
                    </button>

                    {menuItem.customIconUrl && (
                        <button
                            onClick={handleRemoveIcon}
                            disabled={isUploading}
                            className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                        >
                            Xóa Icon
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default IconUploadModal;
