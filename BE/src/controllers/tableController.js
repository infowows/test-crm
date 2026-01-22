// src/controllers/tableController.js
import User from "../models/User.js";
import Customer from "../models/Customer.js";
import Quotation from "../models/Quotation.js";
import Contract from "../models/Contract.js";
import Invoice from "../models/Invoice.js";
import PaymentHistory from "../models/PaymentHistory.js";
import Image from "../models/Image.js";
import CarePlan from "../models/CarePlan.js";
import Department from "../models/Department.js";
import Position from "../models/Position.js";
import MenuItem from "../models/MenuItem.js";
import KHTN from "../models/KHTN.js";
import NguonKH from "../models/NguonKH.js";
import GiaoViec from "../models/GiaoViec.js";
import PhanLoaiKH from "../models/PhanLoaiKH.js";
import PhanLoaiHH from "../models/PhanLoaiHH.js";
import QuotationDetail from "../models/QuotationDetail.js";
import QuotationOtherCost from "../models/QuotationOtherCost.js";
import ContractOtherCost from "../models/ContractOtherCost.js";
import PaymentRequest from "../models/PaymentRequest.js";
import QuotationPaymentTerms from "../models/QuotationPaymentTerms.js";
import ContractPaymentTerms from "../models/ContractPaymentTerms.js";
import Product from "../models/Product.js";
import Reminder from "../models/Reminder.js";
import ContractLineItem from "../models/ContractLineItem.js";
import Home from "../models/Home.js";
import CareType from "../models/CareType.js";
import Contact from "../models/Contact.js";
import ContractAttachment from "../models/ContractAttachment.js";
import PaymentAccount from "../models/PaymentAccount.js";
import MaintenanceFee from "../models/MaintenanceFee.js";
import { successResponse, errorResponse } from "../utils/apiResponse.js";

// Map table names to models
const modelMap = {
  DSNV: User,
  DSKH: Customer,
  BAOGIA: Quotation,
  HOPDONG: Contract,
  HOADON_VAT: Invoice,
  LICHSU_THANHTOAN: PaymentHistory,
  IMAGE: Image,
  KEHOACH_CSKH: CarePlan,
  CD_PHONGBAN: Department,
  CD_CHUCVU: Position,
  MENU_ICONS: MenuItem,
  KHTN: KHTN,
  NGUON_KH: NguonKH,
  GIAOVIEC: GiaoViec,
  PHANLOAI_KH: PhanLoaiKH,
  PHANLOAI_HH: PhanLoaiHH,
  CHITIET_BAOGIA: QuotationDetail,
  CHIPHIKHAC_BG: QuotationOtherCost,
  CHIPHIKHAC_PLHD: ContractOtherCost,
  DENGHI_THANHTOAN: PaymentRequest,
  DKTT_BG: QuotationPaymentTerms,
  DKTT_PLHD: ContractPaymentTerms,
  DMHH: Product,
  GHINHAN: Reminder,
  HANGMUC_PLHD: ContractLineItem,
  HOME: Home,
  LOAI_CHAM_SOC: CareType,
  NGUOI_LIENHE: Contact,
  PHULUC_HOPDONG: ContractAttachment,
  TAIKHOAN_THANHTOAN: PaymentAccount,
  "Phí Duy Trì": MaintenanceFee,
};

/**
 * Generic API handler for AppSheet compatibility
 * Matches AppSheet API structure: POST /{tableName}/Action
 * Body: { Action: 'Find'|'Add'|'Edit'|'Delete', Properties: {...}, ... }
 */
export const tableAction = async (req, res) => {
  try {
    const { tableName } = req.params;
    const { Action, Properties = {}, ...data } = req.body;

    console.log(`   📊 Table: ${tableName}, Action: ${Action}`);

    const Model = modelMap[tableName];
    if (!Model) {
      console.error(`   ❌ Table not found: ${tableName}`);
      return errorResponse(res, `Table '${tableName}' not found`, 404);
    }

    let result;

    switch (Action?.toUpperCase()) {
      case "FIND":
        console.log(`   🔍 Finding records...`);
        result = await handleFind(Model, Properties);
        console.log(`   ✨ Found ${result.length} records`);
        break;
      case "ADD":
        console.log(`   ➕ Adding new record...`);
        result = await handleAdd(Model, data);
        console.log(`   ✨ Record created successfully`);
        break;
      case "EDIT":
        console.log(`   ✏️ Editing record...`);
        result = await handleEdit(Model, Properties, data);
        console.log(`   ✨ Record updated successfully`);
        break;
      case "DELETE":
        console.log(`   🗑️ Deleting record...`);
        result = await handleDelete(Model, Properties);
        console.log(`   ✨ Record deleted successfully`);
        break;
      default:
        return errorResponse(res, `Action '${Action}' not supported`, 400);
    }

    successResponse(res, result, "Success");
  } catch (error) {
    console.error(`   ❌ Error: ${error.message}`);
    errorResponse(res, error.message, 500, error);
  }
};

// ==================== HANDLERS ====================

async function handleFind(Model, Properties) {
  const { Selector = "", select = {} } = Properties;

  // Parse filter selector (e.g., "Filter(Table, [field] = 'value')" or "Filter(Table, and([field1]='val1', [field2]='val2'))")
  let query = {};

  if (Selector && Selector.includes("Filter")) {
    // Extract content between Filter(...)
    const filterContent = Selector.match(/Filter\s*\(\s*\w+\s*,\s*(.+)\)/)?.[1];

    if (filterContent) {
      // Match all [field] = "value" or [field] = 'value' patterns
      const fieldMatches = filterContent.matchAll(
        /\[(\w+)\]\s*=\s*["']([^"']+)["']/g,
      );

      for (const match of fieldMatches) {
        const field = match[1];
        const value = match[2];

        // Don't convert password to number, keep as string
        // For other numeric fields, try to parse as number
        if (field.toLowerCase().includes("password")) {
          query[field] = value;
        } else {
          query[field] = isNaN(value) ? value : Number(value);
        }
      }
    }
  }

  console.log(`      📋 Query:`, JSON.stringify(query));
  const documents = await Model.find(query).select(select).lean();
  console.log(`      📊 Result count: ${documents.length}`);
  if (documents.length === 0) {
    const totalCount = await Model.countDocuments();
    console.log(
      `      ⚠️ No documents found. Total in collection:`,
      totalCount,
    );

    // Debug: Show first document to check field names and types
    if (totalCount > 0) {
      const sampleDoc = await Model.findOne().lean();
      console.log(`      🔍 Sample document (first record):`);
      console.log(
        `         `,
        JSON.stringify(sampleDoc, null, 2).substring(0, 500),
      );
    }
  }
  return documents;
}

async function handleAdd(Model, data) {
  const doc = new Model(data);
  await doc.save();
  return doc.toObject();
}

async function handleEdit(Model, Properties, data) {
  const { Key = [] } = Properties;

  // Find by first key field
  let query = {};
  if (Key.length > 0) {
    const keyField = Key[0];
    if (data[keyField]) {
      query[keyField] = data[keyField];
    } else if (data._id) {
      query._id = data._id;
    }
  } else if (data._id) {
    query._id = data._id;
  }

  const doc = await Model.findOneAndUpdate(query, data, { new: true });
  if (!doc) {
    throw new Error("Document not found");
  }
  return doc.toObject();
}

async function handleDelete(Model, Properties) {
  const { Key = [] } = Properties;

  let query = {};
  if (Key.length > 0) {
    const keyField = Key[0];
    // The actual value should come from request body
    query[keyField] = Properties[keyField];
  }

  const result = await Model.deleteOne(query);
  return result;
}

// ==================== DIRECT CRUD HANDLERS ====================

/**
 * GET /{tableName} - List all records
 */
export const getRecords = async (req, res) => {
  try {
    const { tableName } = req.params;
    const Model = modelMap[tableName];

    if (!Model) {
      return errorResponse(res, `Table '${tableName}' not found`, 404);
    }

    const records = await Model.find().lean();
    successResponse(res, records);
  } catch (error) {
    errorResponse(res, error.message, 500);
  }
};

/**
 * GET /{tableName}/:id - Get single record
 */
export const getRecord = async (req, res) => {
  try {
    const { tableName, id } = req.params;
    const Model = modelMap[tableName];

    if (!Model) {
      return errorResponse(res, `Table '${tableName}' not found`, 404);
    }

    const record = await Model.findById(id).lean();
    if (!record) {
      return errorResponse(res, "Record not found", 404);
    }

    successResponse(res, record);
  } catch (error) {
    errorResponse(res, error.message, 500);
  }
};

/**
 * POST /{tableName} - Create record
 */
export const createRecord = async (req, res) => {
  try {
    const { tableName } = req.params;
    const Model = modelMap[tableName];

    if (!Model) {
      return errorResponse(res, `Table '${tableName}' not found`, 404);
    }

    const doc = new Model(req.body);
    await doc.save();
    successResponse(res, doc.toObject(), "Record created", 201);
  } catch (error) {
    errorResponse(res, error.message, 400);
  }
};

/**
 * PUT /{tableName}/:id - Update record
 */
export const updateRecord = async (req, res) => {
  try {
    const { tableName, id } = req.params;
    const Model = modelMap[tableName];

    if (!Model) {
      return errorResponse(res, `Table '${tableName}' not found`, 404);
    }

    const doc = await Model.findByIdAndUpdate(id, req.body, { new: true });
    if (!doc) {
      return errorResponse(res, "Record not found", 404);
    }

    successResponse(res, doc.toObject(), "Record updated");
  } catch (error) {
    errorResponse(res, error.message, 400);
  }
};

/**
 * DELETE /{tableName}/:id - Delete record
 */
export const deleteRecord = async (req, res) => {
  try {
    const { tableName, id } = req.params;
    const Model = modelMap[tableName];

    if (!Model) {
      return errorResponse(res, `Table '${tableName}' not found`, 404);
    }

    const doc = await Model.findByIdAndDelete(id);
    if (!doc) {
      return errorResponse(res, "Record not found", 404);
    }

    successResponse(res, {}, "Record deleted");
  } catch (error) {
    errorResponse(res, error.message, 400);
  }
};
