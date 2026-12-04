'use client';

import { createContext, useContext } from 'react';

export const AdminContext = createContext({ admin: null, refresh: () => {} });
export const useAdmin = () => useContext(AdminContext);
export const isChairman = (a) => a?.role === 'chairman';
