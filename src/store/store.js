import { configureStore } from '@reduxjs/toolkit';
import studentsReducer from './studentsSlice';
import attendanceReducer from './attendanceSlice';
import filtersReducer from './filtersSlice';
import { loggerMiddleware, persistenceMiddleware } from './middleware';

export const store = configureStore({
  reducer: {
    students: studentsReducer,
    attendance: attendanceReducer,
    filters: filtersReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(loggerMiddleware, persistenceMiddleware),
});
