// src/seeds/seedData.js
import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "../models/User.js";
import Customer from "../models/Customer.js";
import MenuItem from "../models/MenuItem.js";
import Department from "../models/Department.js";
import Position from "../models/Position.js";
import KHTN from "../models/KHTN.js";
import NguonKH from "../models/NguonKH.js";
import GiaoViec from "../models/GiaoViec.js";
import PhanLoaiKH from "../models/PhanLoaiKH.js";
import PhanLoaiHH from "../models/PhanLoaiHH.js";
import CarePlan from "../models/CarePlan.js";

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.DB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("✅ Connected to MongoDB");

    // Clear existing data
    await User.deleteMany({});
    await Customer.deleteMany({});
    await MenuItem.deleteMany({});
    await Department.deleteMany({});
    await Position.deleteMany({});
    await KHTN.deleteMany({});
    await NguonKH.deleteMany({});
    await GiaoViec.deleteMany({});
    await PhanLoaiKH.deleteMany({});
    await PhanLoaiHH.deleteMany({});
    await CarePlan.deleteMany({});

    console.log("🗑️ Cleared existing collections");

    // Seed Departments
    const departments = await Department.insertMany([
      { departmentName: "Sales", description: "Sales Department" },
      { departmentName: "Marketing", description: "Marketing Department" },
      { departmentName: "IT", description: "IT Department" },
      { departmentName: "HR", description: "Human Resources" },
    ]);
    console.log("✅ Seeded 4 departments");

    // Seed Positions
    const positions = await Position.insertMany([
      { positionName: "Manager", description: "Department Manager" },
      { positionName: "Staff", description: "Staff Member" },
      { positionName: "Director", description: "Director" },
      { positionName: "Executive", description: "Executive" },
    ]);
    console.log("✅ Seeded 4 positions");

    // Seed Users
    const users = await User.insertMany([
      {
        username: "admin",
        password: "admin123",
        fullname: "Admin User",
        email: "admin@wows-crm.com",
        chucVu: "Manager",
        phongBan: "IT",
        isActive: true,
      },
      {
        username: "sales1",
        password: "sales123",
        fullname: "Sales Person 1",
        email: "sales1@wows-crm.com",
        chucVu: "Staff",
        phongBan: "Sales",
        isActive: true,
      },
      {
        username: "marketing1",
        password: "marketing123",
        fullname: "Marketing Manager",
        email: "marketing1@wows-crm.com",
        chucVu: "Manager",
        phongBan: "Marketing",
        isActive: true,
      },
    ]);
    console.log("✅ Seeded 3 users");

    // Seed Customers
    const customers = await Customer.insertMany([
      {
        name: "Company A",
        type: "Corporation",
        address: "123 Business St",
        phone: "0123456789",
        email: "contact@companya.com",
        status: "active",
      },
      {
        name: "Company B",
        type: "SME",
        address: "456 Commerce Ave",
        phone: "0987654321",
        email: "contact@companyb.com",
        status: "active",
      },
      {
        name: "Company C",
        type: "Startup",
        address: "789 Innovation Way",
        phone: "0555666777",
        email: "contact@companyc.com",
        status: "active",
      },
    ]);
    console.log("✅ Seeded 3 customers");

    // Seed Menu Items
    const menuItems = await MenuItem.insertMany([
      {
        label: "Dashboard",
        icon: "dashboard",
        iconUrl: "https://example.com/dashboard.png",
        order: 1,
        visible: true,
      },
      {
        label: "Customers",
        icon: "people",
        iconUrl: "https://example.com/people.png",
        order: 2,
        visible: true,
      },
      {
        label: "Quotations",
        icon: "quote",
        iconUrl: "https://example.com/quote.png",
        order: 3,
        visible: true,
      },
      {
        label: "Contracts",
        icon: "contract",
        iconUrl: "https://example.com/contract.png",
        order: 4,
        visible: true,
      },
      {
        label: "Invoices",
        icon: "invoice",
        iconUrl: "https://example.com/invoice.png",
        order: 5,
        visible: true,
      },
      {
        label: "Reports",
        icon: "report",
        iconUrl: "https://example.com/report.png",
        order: 6,
        visible: true,
      },
    ]);
    console.log("✅ Seeded 6 menu items");

    // Seed KHTN (Knowledge/Field)
    const khtnList = await KHTN.insertMany([
      { name: "Technology", code: "TECH", description: "Technology field" },
      { name: "Finance", code: "FIN", description: "Finance field" },
      { name: "Healthcare", code: "HC", description: "Healthcare field" },
    ]);
    console.log("✅ Seeded 3 KHTN");

    // Seed NGUON_KH (Customer Source)
    const nguonKHList = await NguonKH.insertMany([
      { name: "Website", code: "WEB", description: "From website" },
      { name: "Referral", code: "REF", description: "Customer referral" },
      { name: "Direct", code: "DIR", description: "Direct contact" },
      { name: "Social Media", code: "SM", description: "Social media" },
    ]);
    console.log("✅ Seeded 4 NGUON_KH");

    // Seed PHANLOAI_KH (Customer Classification)
    const phanLoaiKHList = await PhanLoaiKH.insertMany([
      { name: "Premium", code: "PREM", description: "Premium customer" },
      { name: "Standard", code: "STD", description: "Standard customer" },
      { name: "Potential", code: "POT", description: "Potential customer" },
    ]);
    console.log("✅ Seeded 3 PHANLOAI_KH");

    // Seed PHANLOAI_HH (Product Classification)
    const phanLoaiHHList = await PhanLoaiHH.insertMany([
      { name: "Software", code: "SW", description: "Software products" },
      { name: "Hardware", code: "HW", description: "Hardware products" },
      { name: "Service", code: "SVC", description: "Services" },
    ]);
    console.log("✅ Seeded 3 PHANLOAI_HH");

    // Seed GiaoViec (Tasks)
    const tasks = await GiaoViec.insertMany([
      {
        title: "Follow up with Company A",
        description: "Schedule meeting",
        assignedTo: "sales1",
        assignedBy: "admin",
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        priority: "high",
        status: "pending",
      },
      {
        title: "Prepare quotation",
        description: "Create quotation for Company B",
        assignedTo: "sales1",
        assignedBy: "admin",
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        priority: "medium",
        status: "in-progress",
      },
      {
        title: "Send contract",
        description: "Send signed contract to Company C",
        assignedTo: "admin",
        assignedBy: "admin",
        dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        priority: "high",
        status: "pending",
      },
    ]);
    console.log("✅ Seeded 3 tasks (GIAOVIEC)");

    // Seed CarePlan
    const carePlans = await CarePlan.insertMany([
      {
        customer: "Company A",
        planName: "Quarterly Support",
        startDate: new Date(),
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        type: "Support",
        status: "active",
        createdBy: "admin",
      },
    ]);
    console.log("✅ Seeded 1 care plan");

    console.log("\n✨ ✨ ✨ Database seeded successfully! ✨ ✨ ✨\n");
    console.log("📊 Summary:");
    console.log("   - Users: 3");
    console.log("   - Customers: 3");
    console.log("   - Departments: 4");
    console.log("   - Positions: 4");
    console.log("   - Menu Items: 6");
    console.log("   - KHTN: 3");
    console.log("   - NGUON_KH: 4");
    console.log("   - PHANLOAI_KH: 3");
    console.log("   - PHANLOAI_HH: 3");
    console.log("   - GIAOVIEC: 3");
    console.log("   - KEHOACH_CSKH: 1");

    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding error:", error);
    process.exit(1);
  }
};

seedData();
