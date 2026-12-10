import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit';

const INITIAL_STUDENTS = [
  { id: 'STU-101', name: 'Suraj Panja', department: 'CSE', semester: '6th', section: 'A', email: 'suraj.panja@college.edu' },
  { id: 'STU-102', name: 'Ananya Roy', department: 'CSE', semester: '6th', section: 'A', email: 'ananya.roy@college.edu' },
  { id: 'STU-103', name: 'Rohan Das', department: 'CSE', semester: '6th', section: 'A', email: 'rohan.das@college.edu' },
  { id: 'STU-104', name: 'Priya Sen', department: 'CSE', semester: '6th', section: 'A', email: 'priya.sen@college.edu' },
  { id: 'STU-105', name: 'Arjun Bose', department: 'IT', semester: '6th', section: 'B', email: 'arjun.bose@college.edu' },
  { id: 'STU-106', name: 'Sneha Gupta', department: 'IT', semester: '6th', section: 'B', email: 'sneha.gupta@college.edu' },
  { id: 'STU-107', name: 'Kabir Verma', department: 'ECE', semester: '4th', section: 'A', email: 'kabir.verma@college.edu' },
  { id: 'STU-108', name: 'Meera Nair', department: 'CSE', semester: '4th', section: 'A', email: 'meera.nair@college.edu' },
];

const loadStudents = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('attendpulse_students'));
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_STUDENTS;
  } catch {
    return INITIAL_STUDENTS;
  }
};

export const syncStudentsAsync = createAsyncThunk('students/sync', async (_, { getState }) => {
  await new Promise((r) => setTimeout(r, 450));
  return getState().students.list;
});

const studentsSlice = createSlice({
  name: 'students',
  initialState: {
    list: loadStudents(),
    status: 'succeeded',
    error: null,
  },
  reducers: {
    addStudent(state, action) {
      const exists = state.list.some((s) => s.id.toLowerCase() === action.payload.id.toLowerCase());
      if (!exists) {
        state.list.unshift(action.payload);
      }
    },
    updateStudent(state, action) {
      const idx = state.list.findIndex((s) => s.id === action.payload.id);
      if (idx !== -1) {
        state.list[idx] = action.payload;
      }
    },
    deleteStudent(state, action) {
      state.list = state.list.filter((s) => s.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(syncStudentsAsync.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(syncStudentsAsync.fulfilled, (state) => {
        state.status = 'succeeded';
      })
      .addCase(syncStudentsAsync.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;
      });
  },
});

export const { addStudent, updateStudent, deleteStudent } = studentsSlice.actions;
export const selectAllStudents = (state) => state.students.list;

export const selectFilteredStudents = createSelector(
  [
    selectAllStudents,
    (state) => state.filters.searchQuery,
    (state) => state.filters.department,
    (state) => state.filters.semester,
    (state) => state.filters.section,
  ],
  (students, query, dept, sem, sec) => {
    return students.filter((s) => {
      if (dept !== 'All' && s.department !== dept) return false;
      if (sem !== 'All' && s.semester !== sem) return false;
      if (sec !== 'All' && s.section !== sec) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        if (!s.id.toLowerCase().includes(q) && !s.name.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }
);

export default studentsSlice.reducer;
