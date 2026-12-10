import { createSlice } from '@reduxjs/toolkit';

const filtersSlice = createSlice({
  name: 'filters',
  initialState: {
    searchQuery: '',
    department: 'All',
    semester: 'All',
    section: 'All',
    classDate: '2026-12-10',
    classSubject: 'React & Redux',
    classSemester: '6th',
    classSection: 'A',
    reportMode: 'daily',
    reportStudent: 'All',
    reportSubject: 'All',
    reportSemester: 'All',
    reportFrom: '2026-12-01',
    reportTo: '2026-12-31',
  },
  reducers: {
    setFilter(state, action) {
      const { key, value } = action.payload;
      state[key] = value;
    },
    resetStudentFilters(state) {
      state.searchQuery = '';
      state.department = 'All';
      state.semester = 'All';
      state.section = 'All';
    },
  },
});

export const { setFilter, resetStudentFilters } = filtersSlice.actions;
export default filtersSlice.reducer;
