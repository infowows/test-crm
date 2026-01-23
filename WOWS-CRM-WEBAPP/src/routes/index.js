import React from 'react';
import { Navigate } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import Dashboard from '../pages/Dashboard';
import Profile from '../pages/Profile';
import NguoiDung from '../pages/NguoiDung';
// import DSKHManagement from '../pages/DSKHManagement';

import PhongBan from '../pages/PhongBan';
import ChucVu from '../pages/ChucVu';

import KHTN from '../pages/KHTN';
import CustomerMap from '../pages/CustomerMap';
import PHANLOAIHHManagement from '../pages/PHANLOAIHHManagement';
import DMHHManagement from '../pages/DMHHManagement';
import KeHoachCSKHManagement from '../pages/KeHoachCSKHManagement';

import BaoGiaManagement from '../pages/BaoGiaManagement';
import HopDongManagement from '../pages/HopDongManagement';
import PhuLucHopDongManagement from "../pages/PhuLucHopDongManagement";
import DeNghiThanhToanManagement from "../pages/DeNghiThanhToanManagement";
import LichSuThanhToanManagement from "../pages/LichSuThanhToanManagement";
import HoaDonVATManagement from "../pages/HoaDonVATManagement";



import HuongDanSuDung from '../pages/HuongDanSuDung';



export const publicRoutes = [
  { path: '/', element: <LoginPage /> },
];

export const protectedRoutes = [
  { path: '/dashboard', element: <Dashboard /> },
  { path: '/profile', element: <Profile /> },
  { path: '/nguoidung', element: <NguoiDung /> },
  // { path: '/khachhang', element: <DSKHManagement /> },
  { path: '/phongban', element: <PhongBan /> },
  { path: '/chucvu', element: <ChucVu /> },

  { path: '/khtn', element: <KHTN /> },
  { path: '/customer-map', element: <CustomerMap /> },
  { path: '/phanloaihanghoa', element: <PHANLOAIHHManagement /> },
  { path: '/dmhh', element: <DMHHManagement /> },
  { path: '/kehoachcskh', element: <KeHoachCSKHManagement /> },

  { path: '/baogia', element: <BaoGiaManagement /> },
  { path: '/hopdong', element: <HopDongManagement /> },
  { path: '/phuluchopdong', element: <PhuLucHopDongManagement /> },
  { path: '/denghithanhtoan', element: <DeNghiThanhToanManagement /> },
  { path: '/lichsuthanhtoan', element: <LichSuThanhToanManagement /> },
  { path: '/hoadonvat', element: <HoaDonVATManagement /> },



  { path: '/huongdan', element: <HuongDanSuDung /> },



  { path: '/', element: <Navigate to="/dashboard" replace /> },
]; 