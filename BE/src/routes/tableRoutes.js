// src/routes/tableRoutes.js
import express from "express";
import {
  tableAction,
  getRecords,
  getRecord,
  createRecord,
  updateRecord,
  deleteRecord,
} from "../controllers/tableController.js";

const router = express.Router();

// AppSheet-compatible API endpoint: POST /{tableName}/Action
router.post("/:tableName/Action", tableAction);

// RESTful API endpoints
router.get("/:tableName", getRecords);
router.get("/:tableName/:id", getRecord);
router.post("/:tableName", createRecord);
router.put("/:tableName/:id", updateRecord);
router.delete("/:tableName/:id", deleteRecord);

export default router;
