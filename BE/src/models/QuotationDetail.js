import mongoose from 'mongoose';

const chitietBaoGiaSchema = new mongoose.Schema({}, { collection: 'CHITIET_BAOGIA', strict: false });

const QuotationDetail = mongoose.model('QuotationDetail', chitietBaoGiaSchema);

export default QuotationDetail;
