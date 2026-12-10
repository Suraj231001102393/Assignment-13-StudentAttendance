import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit';

const INITIAL_RECORDS = [
  { key: '2026-12-10_React & Redux_STU-101', date: '2026-12-10', subject: 'React & Redux', studentId: 'STU-101', status: 'P' },
  { key: '2026-12-10_React & Redux_STU-102', date: '2026-12-10', subject: 'React & Redux', studentId: 'STU-102', status: 'P' },
  { key: '2026-12-10_React & Redux_STU-103', date: '2026-12-10', subject: 'React & Redux', studentId: 'STU-103', status: 'A' },
  { key: '2026-12-10_React & Redux_STU-104', date: '2026-12-10', subject: 'React & Redux', studentId: 'STU-104', status: 'PL' },
  { key: '2026-12-09_React & Redux_STU-101', date: '2026-12-09', subject: 'React & Redux', studentId: 'STU-101', status: 'P' },
  { key: '2026-12-09_React & Redux_STU-102', date: '2026-12-09', subject: 'React & Redux', studentId: 'STU-102', status: 'L' },
  { key: '2026-12-09_React & Redux_STU-103', date: '2026-12-09', subject: 'React & Redux', studentId: 'STU-103', status: 'A' },
  { key: '2026-12-09_React & Redux_STU-104', date: '2026-12-09', subject: 'React & Redux', studentId: 'STU-104', status: 'E' },
  { key: '2026-12-08_Database Systems_STU-101', date: '2026-12-08', subject: 'Database Systems', studentId: 'STU-101', status: 'P' },
  { key: '2026-12-08_Database Systems_STU-102', date: '2026-12-08', subject: 'Database Systems', studentId: 'STU-102', status: 'P' },
  { key: '2026-12-08_Database Systems_STU-103', date: '2026-12-08', subject: 'Database Systems', studentId: 'STU-103', status: 'A' },
  { key: '2026-12-08_Database Systems_STU-104', date: '2026-12-08', subject: 'Database Systems', studentId: 'STU-104', status: 'P' },
  { key: '2026-12-08_Cloud Computing_STU-105', date: '2026-12-08', subject: 'Cloud Computing', studentId: 'STU-105', status: 'P' },
  { key: '2026-12-08_Cloud Computing_STU-106', date: '2026-12-08', subject: 'Cloud Computing', studentId: 'STU-106', status: 'L' },
];

const loadAttendance = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('attendpulse_records'));
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_RECORDS;
  } catch {
    return INITIAL_RECORDS;
  }
};

export const saveAttendanceAsync = createAsyncThunk(
  'attendance/saveBatch',
  async (entries) => {
    await new Promise((r) => setTimeout(r, 400));
    return entries;
  }
);

const isAttended = (status) => status === 'P' || status === 'PL' || status === 'E' || status === 'L';

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState: {
    records: loadAttendance(),
    threshold: 45,
    saveStatus: 'idle',
  },
  reducers: {
    markAttendance(state, action) {
      const { date, subject, studentId, status } = action.payload;
      const key = `${date}_${subject}_${studentId}`;
      const existing = state.records.find((r) => r.key === key);
      if (existing) {
        existing.status = status;
      } else {
        state.records.unshift({ key, date, subject, studentId, status });
      }
    },
    setThreshold(state, action) {
      state.threshold = Number(action.payload) || 45;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(saveAttendanceAsync.pending, (state) => {
        state.saveStatus = 'loading';
      })
      .addCase(saveAttendanceAsync.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded';
        action.payload.forEach(({ date, subject, studentId, status }) => {
          const key = `${date}_${subject}_${studentId}`;
          const existing = state.records.find((r) => r.key === key);
          if (existing) {
            existing.status = status;
          } else {
            state.records.unshift({ key, date, subject, studentId, status });
          }
        });
      })
      .addCase(saveAttendanceAsync.rejected, (state) => {
        state.saveStatus = 'failed';
      });
  },
});

export const { markAttendance, setThreshold } = attendanceSlice.actions;

export const selectAllRecords = (state) => state.attendance.records;
export const selectThreshold = (state) => state.attendance.threshold;
export const selectSaveStatus = (state) => state.attendance.saveStatus;

export const selectStudentStats = createSelector(
  [(state) => state.students.list, selectAllRecords, selectThreshold],
  (students, records, threshold) => {
    return students.map((stu) => {
      const myRecs = records.filter((r) => r.studentId === stu.id);
      const total = myRecs.length;
      const attended = myRecs.filter((r) => isAttended(r.status)).length;
      const pct = total > 0 ? Math.round((attended / total) * 100) : 100;
      return {
        ...stu,
        totalClasses: total,
        attendedClasses: attended,
        percentage: pct,
        isLow: total > 0 && pct < threshold,
      };
    });
  }
);

export const selectDashboardKPIs = createSelector(
  [(state) => state.students.list, selectAllRecords],
  (students, records) => {
    const present = records.filter((r) => r.status === 'P' || r.status === 'PL' || r.status === 'E').length;
    const absent = records.filter((r) => r.status === 'A').length;
    const late = records.filter((r) => r.status === 'L').length;
    return {
      totalStudents: students.length,
      present,
      absent,
      late,
    };
  }
);

export const selectSubjectChartData = createSelector([selectAllRecords], (records) => {
  const map = {};
  records.forEach((r) => {
    if (!map[r.subject]) map[r.subject] = { subject: r.subject, total: 0, attended: 0 };
    map[r.subject].total += 1;
    if (isAttended(r.status)) map[r.subject].attended += 1;
  });
  return Object.values(map).map((item) => ({
    subject: item.subject,
    percentage: Math.round((item.attended / item.total) * 100),
    classes: item.total,
  }));
});

export default attendanceSlice.reducer;
