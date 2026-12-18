import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import './styles.css';
import { attendanceApi, authApi, studentsApi } from './services/api';

const courseOptions = [
  'Computer Science',
  'Information Technology',
  'Electronics and Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'B.Tech',
  'BCA',
  'BBA',
  'MCA',
  'MBA',
  'Other',
];

const apiUnavailable = (error) => !error.response;
const responseData = (response) => response.data || {};
const normalizeStudent = (student) => ({ ...student, id: student.id || student._id });
const dateInputValue = (date = new Date()) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const getSignedInUser = () => {
  try {
    return JSON.parse(sessionStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};
const getGreeting = () => {
  const hour = Number(new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  }).format(new Date()));
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const greeting = getGreeting();
  const user = getSignedInUser();
  const name = user?.name || 'User';
  const roleLabel = user?.role === 'admin' ? 'Principal' : 'Teacher';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U';
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('attendance-theme') === 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    localStorage.setItem('attendance-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);
  return <div className="app-shell">
    <aside className={`sidebar ${location.pathname === '/attendance' || location.pathname === '/reports' ? 'sidebar-campus' : ''}`}>
      <Link className="brand" to="/" aria-label="Go to dashboard"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 42 10v12c0 11.3-7.4 19.3-18 23C13.4 41.3 6 33.3 6 22V10L24 3Z" fill="rgba(255,255,255,.12)" stroke="currentColor" strokeWidth="1.7" /><text x="24" y="28" textAnchor="middle" fill="currentColor" fontFamily="inherit" fontSize="15" fontWeight="800" letterSpacing="-1">SA</text><path d="M17 33h14" stroke="#f0c895" strokeLinecap="round" strokeWidth="1.8" /></svg></span><span>Student<br /><b>Attendance</b><small>MANAGEMENT SYSTEM</small></span></Link>
      <div className="user-card"><div className="avatar">{initials}</div><div><b>{name}</b><small>{roleLabel}</small></div></div>
      <nav className="side-nav">
        <p className="nav-label">MENU</p>
        <NavLink to="/" end><span className="nav-icon">⌂</span><span>Dashboard</span></NavLink>
        <NavLink to="/students"><span className="nav-icon">♙</span><span>Students</span></NavLink>
        <NavLink to="/attendance"><span className="nav-icon">✓</span><span>Attendance</span></NavLink>
        <NavLink to="/reports"><span className="nav-icon">▤</span><span>Reports</span></NavLink>
      </nav>
      {(location.pathname === '/attendance' || location.pathname === '/reports') && <div className="sidebar-campus-scene" aria-hidden="true"><img src="/campus-building.jpg" alt="" /><span>Learn · Grow · Excel</span></div>}
      <button className="logout" onClick={() => { sessionStorage.removeItem('token'); sessionStorage.removeItem('user'); navigate('/login'); }}>↪ <span>Logout</span></button>
    </aside>
    <section className="content">{location.pathname !== '/students' && <header className={location.pathname === '/attendance' || location.pathname === '/reports' ? 'top-campus-header' : ''}><div><h2>{greeting}, {name.split(/\s+/)[0]}! <span className="wave">👋</span></h2><p>Here’s what’s happening with your students today.</p></div><div className="header-actions"><span className="bell" aria-hidden="true">🔔</span><button className="theme-toggle" type="button" aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`} aria-pressed={darkMode} onClick={() => setDarkMode((current) => !current)}>{darkMode ? <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.9 13A8.5 8.5 0 0 1 11 3.1 8.5 8.5 0 1 0 20.9 13Z" /></svg>}</button><div className="mini-avatar">{initials}</div></div></header>}{children}</section>
  </div>;
};

const Dashboard = () => {
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const today = dateInputValue();
  useEffect(() => {
    let active = true;
    Promise.all([studentsApi.listAll(), attendanceApi.list(today)])
      .then(([studentsResponse, attendanceResponse]) => {
        if (!active) return;
        setStudents(studentsResponse.map(normalizeStudent));
        setRecords(responseData(attendanceResponse).records || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load dashboard data. Check the API connection.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [today]);
  const counts = records.reduce((result, record) => {
    result[record.status.toLowerCase()] += 1;
    return result;
  }, { present: 0, absent: 0, late: 0 });
  const attendanceRate = records.length ? Math.round(((counts.present + counts.late) / records.length) * 100) : 0;
  const activeStudents = students.filter((student) => (student.status || 'Active') === 'Active').length;
  const departmentCount = new Set(students.map((student) => student.course).filter(Boolean)).size;
  const incompleteProfiles = students.filter((student) => !student.phone || !student.rollNo || !student.parentName || !student.address).length;
  const todayLabel = new Date(`${today}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  return <main className="dashboard-page">
    {loading && <div className="save-message">Loading dashboard…</div>}{error && <div className="login-error">{error}</div>}
    <section className="dashboard-hero">
      <div className="dashboard-hero-copy">
        <span className="hero-kicker">{todayLabel} <span aria-hidden="true">·</span> {attendanceRate}% attendance today</span>
        <h1>Student Attendance <strong>Management System</strong></h1>
        <p>Everything you need to keep your students and daily attendance on track.</p>
        <div className="hero-actions">
          <Link to="/students" className="hero-action hero-action-primary">Manage students <span aria-hidden="true">→</span></Link>
          <Link to="/attendance" className="hero-action">Take attendance</Link>
        </div>
      </div>
      <img className="campus-art" src="/campus-building.jpg" alt="College campus building" />
    </section>
    <div className="stats">
      <Stat icon="✓" color="blue" label="Total Enrolled" value={students.length} note="Student profiles" />
      <Stat icon="●" color="green" label="Active Students" value={activeStudents} note="Currently enrolled" />
      <Stat icon="▦" color="orange" label="Departments" value={departmentCount} note="Courses represented" />
      <Stat icon="!" color="purple" label="Profiles to Complete" value={incompleteProfiles} note="Missing key details" />
    </div>
    <div className="grid-two"><div className="panel chart-panel"><div className="panel-title"><div><h3>Attendance Overview</h3><p>Today's recorded attendance</p></div><Link to="/attendance" className="view-link">Mark attendance</Link></div><div className="chart"><div className="bars">{[
      { label: 'Present', value: counts.present, color: 'green' },
      { label: 'Absent', value: counts.absent, color: 'red' },
      { label: 'Late', value: counts.late, color: 'orange' },
      { label: 'Unmarked', value: Math.max(students.length - records.length, 0), color: 'blue' },
    ].map((item) => <div className="bar-group" key={item.label}><div className={`bar ${item.color}`} style={{ height: `${Math.max(item.value ? item.value / Math.max(students.length, 1) * 100 : 0, 4)}%` }}></div><small>{item.label} · {item.value}</small></div>)}</div></div></div>
      <div className="panel"><div className="panel-title"><div><h3>Recent Activity</h3><p>Today's attendance records</p></div><Link to="/attendance" className="view-link">View all</Link></div>{records.slice(0, 4).map((record) => <Activity key={record._id} name={record.student?.name || 'Student'} text={`marked ${record.status.toLowerCase()}`} time="Today" absent={record.status === 'Absent'} late={record.status === 'Late'} />)}{records.length === 0 && <p>No attendance recorded today.</p>}</div></div>
    <div className="panel quick-panel"><div><h3>Quick Actions</h3><p>Manage your attendance easily</p></div><div className="quick-actions"><Link to="/students" className="action blue-action">+ <span>Add New Student</span></Link><Link to="/attendance" className="action green-action">✓ <span>Mark Attendance</span></Link><Link to="/reports" className="action purple-action">▤ <span>View Reports</span></Link></div></div>
  </main>;
};

const Stat = ({ icon, color, label, value, note }) => <div className="stat"><span className={`stat-icon ${color}`}>{icon}</span><div><p>{label}</p><strong>{value}</strong><small className={color === 'orange' ? 'negative' : ''}>{note}</small></div></div>;
const Activity = ({ name, text, time, absent, late }) => <div className="activity"><span className={`activity-dot ${absent ? 'absent' : late ? 'late' : ''}`}>{absent ? '!' : late ? '◷' : '✓'}</span><div><b>{name}</b><span> {text}</span><small>{time}</small></div></div>;

const Students = () => {
  const navigate = useNavigate();
  const emptyForm = { name: '', email: '', phone: '', aadhaarNumber: '', rollNo: '', course: 'Computer Science', year: '1st Year', gender: 'Male', dob: '', status: 'Active', parentName: '', parentPhone: '', parentEmail: '', address: '', photo: '', signature: '' };
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All Department');
  const [genderFilter, setGenderFilter] = useState('All Gender');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [page, setPage] = useState(1);
  const formRef = useRef(null);
  const pageSize = 5;
  const user = getSignedInUser();
  const name = user?.name || 'Gollori';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'G';
  useEffect(() => {
    studentsApi.listAll().then((students) => setStudents(students.map(normalizeStudent))).catch((requestError) => {
      if (requestError.response?.status === 401) {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        navigate('/login', { replace: true });
        return;
      }
      setError(requestError.response?.data?.message || 'Unable to load students. Check the API connection.');
    }).finally(() => setLoading(false));
  }, [navigate]);
  useEffect(() => {
    if (showForm) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [showForm]);
  const openStudentForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
    setSuccess('');
    setShowForm(true);
  };
  const filtered = useMemo(() => students.filter((s) => {
    const matchesSearch = `${s.name} ${s.email} ${s.course} ${s.rollNo || ''} ${s.phone || ''}`.toLowerCase().includes(query.toLowerCase());
    const matchesDepartment = departmentFilter === 'All Department' || s.course === departmentFilter;
    const matchesGender = genderFilter === 'All Gender' || (s.gender || 'Not added') === genderFilter;
    return matchesSearch && matchesDepartment && matchesGender && (statusFilter === 'All' || (s.status || 'Active') === statusFilter);
  }), [students, query, statusFilter, departmentFilter, genderFilter]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleStudents = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const saveStudent = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const response = editingId ? await studentsApi.update(editingId, form) : await studentsApi.create(form);
      const savedStudent = responseData(response).student;
      const normalized = normalizeStudent(savedStudent);
      setStudents(editingId ? students.map((student) => student.id === editingId ? normalized : student) : [normalized, ...students]);
      setSuccess(editingId ? 'Student details updated successfully.' : 'Student saved successfully.');
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        navigate('/login', { replace: true });
        return;
      }
      setError(requestError.response?.data?.message || 'Unable to save student. Check the API connection.');
      return;
    } finally {
      setSaving(false);
    }
    setForm(emptyForm); setEditingId(null); setShowForm(false);
  };
  const edit = (student) => {
    const fields = Object.fromEntries(Object.keys(emptyForm).map((key) => [
      key,
      key === 'dob' && student[key] ? String(student[key]).slice(0, 10) : student[key] ?? emptyForm[key],
    ]));
    setForm(fields);
    setEditingId(student.id);
    setShowForm(true);
  };
  const selectPhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, photo: reader.result }));
    reader.readAsDataURL(file);
  };
  const selectSignature = (event) => {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, signature: reader.result }));
    reader.readAsDataURL(file);
  };
  const remove = async (id) => {
    setError('');
    try { await studentsApi.remove(id); setStudents(students.filter((s) => s.id !== id)); }
    catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to delete student. Check the API connection.');
    }
  };
  return <main className="students-page">
    <section className="students-hero">
      <img src="/campus-building.jpg" alt="" />
      <div className="students-hero-copy">
        <h2>{getGreeting()}, {name.split(/\s+/)[0]}! <span aria-hidden="true">👋</span></h2>
        <p>Here's what's happening with your students today.</p>
      </div>
      <div className="students-hero-actions">
        <button type="button" className="students-notification" aria-label="Notifications">♢<span>3</span></button>
        <button type="button" className="theme-toggle" aria-label="Toggle theme" onClick={() => document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'}>☾</button>
        <button type="button" className="students-profile" aria-label="Open profile">{initials}</button>
      </div>
    </section>
    <section className="students-campus-banner">
      <img src="/campus-building.jpg" alt="Campus building" />
      <div className="campus-banner-copy">
        <p className="campus-date">▦ {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })} <span>•</span> {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</p>
        <h1>Student Attendance<br /><strong>Management System</strong></h1>
        <p className="campus-subtitle">Manage students, track attendance and build a better learning environment.</p>
        <button type="button" onClick={openStudentForm}>Manage Students <span>→</span></button>
      </div>
    </section>
    {loading && <div className="save-message">Loading students…</div>}{success && <div className="save-message" role="status">✓ {success}</div>}{error && <div className="login-error">{error}</div>}
    <div className="student-summary">
      <div><span className="summary-symbol blue">♟</span><b>{students.length}</b><span>Total Enrolled</span><i>↑</i></div>
      <div><span className="summary-symbol green">✓</span><b>{students.filter((s) => (s.status || 'Active') === 'Active').length}</b><span>Active Students</span><i>↑</i></div>
      <div><span className="summary-symbol orange">◉</span><b>{new Set(students.map((s) => s.course).filter(Boolean)).size}</b><span>Departments</span><i className="down">↓</i></div>
      <div><span className="summary-symbol purple">✓</span><b>{students.filter((s) => !s.phone || !s.rollNo || !s.parentName || !s.address).length}</b><span>Pending to Complete</span><i>↑</i></div>
    </div>
    {showForm && <form ref={formRef} className="panel student-form" onSubmit={saveStudent}><h3>{editingId ? 'Edit Student Profile' : 'Add New Student'}</h3><div className="form-section-title">Student photo, signature and details</div><label className="photo-upload"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={selectPhoto} />{form.photo ? <img src={form.photo} alt="Student preview" /> : <span className="photo-placeholder">+<small>Upload photo</small></span>}<span className="photo-help">Photo · max 2 MB</span></label><label className="signature-upload"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={selectSignature} />{form.signature ? <img src={form.signature} alt="Student signature preview" /> : <span className="signature-placeholder">✎<small>Upload signature</small></span>}<span className="photo-help">Signature · max 2 MB</span></label><input required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><input required placeholder="Roll number" value={form.rollNo} onChange={(e) => setForm({ ...form, rollNo: e.target.value })} /><input required type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /><input required placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /><input type="text" inputMode="numeric" autoComplete="off" maxLength={12} pattern="[0-9]{12}" title="Enter exactly 12 digits without spaces." aria-label="Aadhaar number (optional)" placeholder="Aadhaar number (optional)" value={form.aadhaarNumber || ''} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })} /><input required type="date" aria-label="Date of birth" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /><select aria-label="Course" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })}>{courseOptions.map((course) => <option key={course}>{course}</option>)}</select><select aria-label="Year" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option></select><select aria-label="Gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option>Male</option><option>Female</option></select><select aria-label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Active</option><option>Inactive</option></select><div className="form-section-title">Parent / guardian details</div><input placeholder="Parent / guardian full name" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} /><input placeholder="Parent phone number" value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} /><input type="email" placeholder="Parent email address" value={form.parentEmail} onChange={(e) => setForm({ ...form, parentEmail: e.target.value })} /><div className="form-section-title">Full residential address</div><textarea className="address-field" rows="3" placeholder="House / flat no., street, village / city, district, state, PIN code" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /><div className="student-form-actions"><button type="submit" className="primary" disabled={saving}>{saving ? 'Saving Student…' : editingId ? 'Update Student' : 'Save Student'}</button><button type="button" className="secondary-action" disabled={saving} onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(false); setError(''); }}>Cancel</button></div></form>}
    <div className="panel table-panel">
      <div className="table-tools">
        <h3>All Students <span className="count">{filtered.length}</span></h3>
        <div className="table-filters">
          <select aria-label="Filter by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}><option value="All">All Students</option><option>Active</option><option>Inactive</option></select>
          <select aria-label="Filter by department" value={departmentFilter} onChange={(e) => { setDepartmentFilter(e.target.value); setPage(1); }}><option>All Department</option>{courseOptions.map((course) => <option key={course}>{course}</option>)}</select>
          <select aria-label="Filter by gender" value={genderFilter} onChange={(e) => { setGenderFilter(e.target.value); setPage(1); }}><option>All Gender</option><option>Male</option><option>Female</option></select>
          <input placeholder="⌕  Search name, roll no..." value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
          <button type="button" className="filter-button" onClick={() => setStatusFilter((current) => current === 'All' ? 'Active' : 'All')}>▽ <span>Filter</span></button>
          <button type="button" className="add-student-filter-button" onClick={() => showForm ? setShowForm(false) : openStudentForm()}>＋ <span>Add Student</span></button>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>#</th><th>♙ Student</th><th>Roll No.</th><th>♧ Contact</th><th>▣ Course / Year</th><th>♟ Gender</th><th>▦ DOB</th><th>Department</th><th>♟ Status</th><th>Action</th></tr></thead>
          <tbody>{visibleStudents.map((s, index) => <tr key={s.id}>
            <td className="row-number">{(currentPage - 1) * pageSize + index + 1}</td>
            <td><span className="table-avatar">{s.photo ? <img src={s.photo} alt="" /> : s.name.split(' ').map((x) => x[0]).join('')}</span><b>{s.name}</b></td>
            <td>{s.rollNo || 'Not added'}</td>
            <td><span>{s.email}</span><small className="phone-cell">{s.phone || 'Phone not added'}</small></td>
            <td>{s.course}<small className="phone-cell">{s.year}</small></td>
            <td>{s.gender || 'Not added'}</td>
            <td>{s.dob ? <>{new Date(`${String(s.dob).slice(0, 10)}T00:00:00`).toLocaleDateString('en-CA')}<small className="phone-cell">({Math.max(0, new Date().getFullYear() - new Date(`${String(s.dob).slice(0, 10)}T00:00:00`).getFullYear())} Yrs)</small></> : 'Not added'}</td>
            <td>{s.course}</td>
            <td><span className={`status-pill ${(s.status || 'Active').toLowerCase()}`}>{s.status || 'Active'}</span></td>
            <td><button type="button" className="edit" aria-label={`Edit ${s.name}`} onClick={() => edit(s)}>✎</button><button type="button" className="delete" aria-label={`Delete ${s.name}`} onClick={() => remove(s.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" /></svg></button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {filtered.length === 0 && <div className="table-empty">No students found.</div>}
      <div className="table-pagination"><span>Showing {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} students</span><div><button type="button" disabled={currentPage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><button type="button" className="page-number">{currentPage}</button><button type="button" disabled={currentPage === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Next</button></div></div>
    </div>
  </main>;
};

const Attendance = () => {
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState({});
  const [date, setDate] = useState(dateInputValue);
  const [query, setQuery] = useState('');
  const [course, setCourse] = useState('All departments');
  const [year, setYear] = useState('All years');
  const [page, setPage] = useState(1);
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setRecords({});
    setNotes('');
    setSaved(false);
    Promise.all([studentsApi.listAll(), attendanceApi.list(date)])
      .then(([studentsResponse, attendanceResponse]) => {
        if (!active) return;
        const attendanceRecords = responseData(attendanceResponse).records || [];
        setStudents(studentsResponse.map(normalizeStudent));
        setRecords(Object.fromEntries(attendanceRecords.map((record) => [record.student?._id || record.student, record.status])));
        setNotes(attendanceRecords[0]?.notes || '');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load attendance. Check the API connection.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [date]);
  const update = (id, status) => { setRecords({ ...records, [id]: status }); setSaved(false); };
  const markAllPresent = () => { setRecords(Object.fromEntries(students.map((student) => [student.id, 'Present']))); setSaved(false); };
  const saveAttendance = async () => {
    setError('');
    setSaved(false);
    if (Object.keys(records).length === 0) {
      setError('Mark attendance for at least one student before saving.');
      return;
    }
    try {
      await Promise.all(Object.entries(records).map(([student, status]) => attendanceApi.save({ student, date, status, notes })));
      setSaved(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save attendance. Check the API connection.');
    }
  };
  const clearMarks = () => { setRecords({}); setSaved(false); };
  const departments = ['All departments', ...new Set(students.map((student) => student.course))];
  const years = ['All years', ...new Set(students.map((student) => student.year).filter(Boolean))];
  const filtered = students.filter((student) => (
    `${student.name} ${student.rollNo || ''}`.toLowerCase().includes(query.toLowerCase())
    && (course === 'All departments' || student.course === course)
    && (year === 'All years' || student.year === year)
  ));
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleStudents = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const statusCounts = students.reduce((counts, student) => {
    const status = records[student.id];
    if (status === 'Present') counts.present += 1;
    else if (status === 'Absent') counts.absent += 1;
    else if (status === 'Late') counts.late += 1;
    return counts;
  }, { present: 0, absent: 0, late: 0 });
  const markedCount = statusCounts.present + statusCounts.absent + statusCounts.late;
  const unmarkedCount = Math.max(students.length - markedCount, 0);
  return <main className="attendance-page">
    <div className="page-heading">
      <div><h1>Mark Attendance</h1><p>Choose a status for every student and save the daily record</p></div>
      <label className="date-picker">Attendance Date<input type="date" value={date} onChange={(event) => { setDate(event.target.value); setSaved(false); setPage(1); }} /></label>
    </div>
    {loading && <div className="save-message">Loading attendance…</div>}
    {error && <div className="login-error" role="alert">{error}</div>}
    <div className="attendance-summary-cards">
      <div className="summary-present"><span className="attendance-summary-icon" aria-hidden="true">✓</span><div className="attendance-summary-copy"><b>{statusCounts.present}</b><span>Present</span></div></div>
      <div className="summary-absent"><span className="attendance-summary-icon" aria-hidden="true">!</span><div className="attendance-summary-copy"><b>{statusCounts.absent}</b><span>Absent</span></div></div>
      <div className="summary-late"><span className="attendance-summary-icon" aria-hidden="true">◷</span><div className="attendance-summary-copy"><b>{statusCounts.late}</b><span>Late</span></div></div>
      <div className="summary-unmarked"><span className="attendance-summary-icon" aria-hidden="true">↔</span><div className="attendance-summary-copy"><b>{unmarkedCount}</b><span>Unmarked</span></div></div>
    </div>
    <section className="panel attendance-table-panel">
      <div className="attendance-toolbar">
        <div className="attendance-table-title"><span aria-hidden="true">♟</span><div><h3>Student Attendance</h3><p>{markedCount} of {students.length} students marked</p></div></div>
        <div className="attendance-actions">
          <button type="button" className="secondary-action" onClick={markAllPresent}>◉ <span>Mark all present</span></button>
          <button type="button" className="clear-action" onClick={clearMarks}>▤ <span>Clear marks</span></button>
          <button type="button" className="primary save-attendance" onClick={saveAttendance}>▣ <span>Save Attendance</span></button>
        </div>
      </div>
      <div className="attendance-filters">
        <input aria-label="Search students" placeholder="⌕  Search student name or roll no..." value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
        <select aria-label="Filter by department" value={course} onChange={(event) => { setCourse(event.target.value); setPage(1); }}>{departments.map((department) => <option key={department}>{department}</option>)}</select>
        <select aria-label="Filter by year" value={year} onChange={(event) => { setYear(event.target.value); setPage(1); }}>{years.map((studentYear) => <option key={studentYear}>{studentYear}</option>)}</select>
      </div>
      <div className="table-wrap attendance-table-wrap">
        <table className="attendance-table">
          <thead><tr><th>#</th><th>Student Name</th><th>Roll No.</th><th>Department</th><th>Course / Year</th><th>Status</th></tr></thead>
          <tbody>
            {visibleStudents.map((student, index) => <tr key={student.id}>
              <td className="attendance-row-number">{(currentPage - 1) * pageSize + index + 1}</td>
              <td className="attendance-student-cell"><span className="table-avatar">{student.photo ? <img src={student.photo} alt="" /> : student.name.split(' ').map((part) => part[0]).join('')}</span><b>{student.name}</b></td>
              <td>{student.rollNo || '—'}</td>
              <td><span className="department-badge"><span aria-hidden="true">▣</span>{student.course}</span></td>
              <td>{student.year || '—'}</td>
              <td><div className="status-buttons" role="group" aria-label={`Attendance status for ${student.name}`}>
                <button type="button" aria-pressed={records[student.id] === 'Present'} className={`status-choice present ${records[student.id] === 'Present' ? 'selected' : ''}`} onClick={() => update(student.id, 'Present')}><span aria-hidden="true">●</span> Present</button>
                <button type="button" aria-pressed={records[student.id] === 'Absent'} className={`status-choice absent ${records[student.id] === 'Absent' ? 'selected' : ''}`} onClick={() => update(student.id, 'Absent')}><span aria-hidden="true">●</span> Absent</button>
                <button type="button" aria-pressed={records[student.id] === 'Late'} className={`status-choice late ${records[student.id] === 'Late' ? 'selected' : ''}`} onClick={() => update(student.id, 'Late')}><span aria-hidden="true">●</span> Late</button>
              </div></td>
            </tr>)}
            {!loading && visibleStudents.length === 0 && <tr><td className="attendance-empty" colSpan="6">No students match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="attendance-pagination">
        <span>Showing {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} students</span>
        <div><button type="button" disabled={currentPage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><button type="button" className="page-number">{currentPage}</button><button type="button" disabled={currentPage === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Next</button></div>
      </div>
      <details className="attendance-notes-disclosure"><summary>Optional notes for this date</summary><label className="attendance-notes">Notes<textarea rows="2" placeholder="Exam day, holiday, or class remarks..." value={notes} onChange={(event) => { setNotes(event.target.value); setSaved(false); }} /></label></details>
      {saved && <div className="save-message" role="status">✓ Attendance saved successfully for {new Date(`${date}T00:00:00`).toLocaleDateString()}.</div>}
    </section>
  </main>;
};

const Reports = () => {
  const [period, setPeriod] = useState('daily');
  const [date, setDate] = useState(dateInputValue());
  const [month, setMonth] = useState(dateInputValue().slice(0, 7));
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [report, setReport] = useState({ totals: { present: 0, absent: 0, late: 0, total: 0 }, breakdown: [], records: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const params = useMemo(() => {
    if (period === 'daily') return { period, date };
    if (period === 'monthly') return { period, month };
    return { period, year };
  }, [period, date, month, year]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    attendanceApi.report(params)
      .then((response) => {
        if (active) setReport(responseData(response));
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load attendance report. Check the API connection.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [params]);

  const totals = report.totals || { present: 0, absent: 0, late: 0, total: 0 };
  const attendanceRate = totals.total ? Math.round(((totals.present + totals.late) / totals.total) * 100) : 0;
  const reportTitle = period === 'daily'
    ? `Daily attendance · ${new Date(`${date}T00:00:00`).toLocaleDateString()}`
    : period === 'monthly'
      ? `Monthly attendance · ${month}`
      : `Yearly attendance · ${year}`;

  return <main className="reports-page">
    <div className="page-heading reports-heading"><div><h1>Attendance Reports</h1><p>Review saved attendance by day, month, or year</p></div></div>
    <section className="panel reports-controls">
      <div className="report-period-tabs" role="tablist" aria-label="Report period">
        {['daily', 'monthly', 'yearly'].map((value) => <button key={value} type="button" role="tab" aria-selected={period === value} className={period === value ? 'active' : ''} onClick={() => setPeriod(value)}>{value[0].toUpperCase() + value.slice(1)}</button>)}
      </div>
      <div className="report-date-control">
        {period === 'daily' && <label>Choose date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>}
        {period === 'monthly' && <label>Choose month<input type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></label>}
        {period === 'yearly' && <label>Choose year<input type="number" min="2000" max="2099" value={year} onChange={(event) => setYear(event.target.value)} /></label>}
      </div>
    </section>
    {error && <div className="login-error" role="alert">{error}</div>}
    {loading && <div className="save-message">Loading report…</div>}
    <section className="report-summary">
      <div className="report-metric present"><span>✓</span><div><b>{totals.present}</b><small>Present</small></div></div>
      <div className="report-metric absent"><span>!</span><div><b>{totals.absent}</b><small>Absent</small></div></div>
      <div className="report-metric late"><span>◷</span><div><b>{totals.late}</b><small>Late</small></div></div>
      <div className="report-metric rate"><span>%</span><div><b>{attendanceRate}%</b><small>Attendance rate</small></div></div>
    </section>
    <section className="panel report-results">
      <div className="report-results-heading"><div><h2>{reportTitle}</h2><p>{totals.total} attendance records</p></div></div>
      {period === 'daily' ? <div className="table-wrap report-table-wrap">
        <table className="report-table"><thead><tr><th>#</th><th>Student</th><th>Roll No.</th><th>Department</th><th>Year</th><th>Status</th></tr></thead>
          <tbody>{(report.records || []).map((record, index) => <tr key={record._id || `${record.student?._id}-${index}`}>
            <td>{index + 1}</td><td>{record.student?.name || 'Student unavailable'}</td><td>{record.student?.rollNo || '—'}</td><td>{record.student?.course || '—'}</td><td>{record.student?.year || '—'}</td>
            <td><span className={`report-status ${record.status.toLowerCase()}`}>{record.status}</span></td>
          </tr>)}
          {!report.records?.length && <tr><td className="report-empty" colSpan="6">No attendance records saved for this date.</td></tr>}</tbody>
        </table>
      </div> : <div className="table-wrap report-table-wrap">
        <table className="report-table"><thead><tr><th>{period === 'monthly' ? 'Date' : 'Month'}</th><th>Present</th><th>Absent</th><th>Late</th><th>Total Records</th></tr></thead>
          <tbody>{(report.breakdown || []).map((row) => <tr key={row.date}>
            <td>{period === 'monthly' ? new Date(`${row.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) : new Date(`${row.date}-01T00:00:00`).toLocaleDateString(undefined, { month: 'long' })}</td>
            <td><span className="report-number present">{row.present}</span></td><td><span className="report-number absent">{row.absent}</span></td><td><span className="report-number late">{row.late}</span></td><td>{row.total}</td>
          </tr>)}
          {!report.breakdown?.length && <tr><td className="report-empty" colSpan="5">No attendance records found for this period.</td></tr>}</tbody>
        </table>
      </div>}
    </section>
  </main>;
};

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState(() => localStorage.getItem('teacher-email') || '');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState(() => localStorage.getItem('login-role') === 'headmaster' ? 'headmaster' : 'teacher');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const signIn = async (event) => {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Enter your email and password to continue.');
      return;
    }
    setError('');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    try {
      const response = await authApi.login({ email, password });
      const user = responseData(response).user;
      const expectedRole = selectedRole === 'headmaster' ? 'admin' : 'teacher';
      if (user?.role !== expectedRole) {
        setError(`This account is not registered as a ${selectedRole === 'headmaster' ? 'principal' : 'teacher'}.`);
        return;
      }
      sessionStorage.setItem('token', responseData(response).token);
      sessionStorage.setItem('user', JSON.stringify(user));
      navigate('/');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Cannot connect to the server. Please try again later.');
    }
  };
  return <div className="login-page sign-in-page">
    <div className="login-card">
      <span className="brand-mark large" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 42 10v12c0 11.3-7.4 19.3-18 23C13.4 41.3 6 33.3 6 22V10L24 3Z" fill="rgba(255,255,255,.12)" stroke="currentColor" strokeWidth="1.7" /><text x="24" y="28" textAnchor="middle" fill="currentColor" fontFamily="inherit" fontSize="15" fontWeight="800" letterSpacing="-1">SA</text><path d="M17 33h14" stroke="#f0c895" strokeLinecap="round" strokeWidth="1.8" /></svg></span>
      <h1>Sign in</h1>
      <p>Sign in to manage student attendance</p>
      <form name="teacher-login" onSubmit={signIn} autoComplete="on">
        <label>Login as<select name="role" value={selectedRole} onChange={(event) => { setSelectedRole(event.target.value); localStorage.setItem('login-role', event.target.value); }}><option value="teacher">Teacher</option><option value="headmaster">Principal</option></select></label>
        <label>Email address<input type="email" name="username" autoComplete="username" value={email} onChange={(event) => { setEmail(event.target.value); localStorage.setItem('teacher-email', event.target.value); }} placeholder="you@example.com" /></label>
        <label>Password<span className="password-input-wrap"><input type={showPassword ? 'text' : 'password'} name="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter password" /><button className="password-visibility" type="button" aria-label={showPassword ? 'Release to hide password' : 'Hold to show password'} aria-pressed={showPassword} onPointerDown={(event) => { event.preventDefault(); setShowPassword(true); }} onPointerUp={() => setShowPassword(false)} onPointerLeave={() => setShowPassword(false)} onPointerCancel={() => setShowPassword(false)} onKeyDown={(event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); setShowPassword(true); } }} onKeyUp={(event) => { if (event.key === ' ' || event.key === 'Enter') setShowPassword(false); }} onBlur={() => setShowPassword(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{showPassword && <path d="m4 4 16 16" />}</svg></button></span></label>
        {error && <div className="login-error">{error}</div>}
        <button className="primary full" type="submit">Sign in</button>
        <Link className="forgot-password-link" to="/forgot-password">Forgot password?</Link>
      </form>
      <div className="auth-divider"><span>or</span></div>
      <p className="register-prompt">{selectedRole === 'headmaster' ? <>First time? <Link to="/register-principal">Create the principal account</Link></> : <>New teacher? <Link to="/register">Create a teacher account</Link></>}</p>
    </div>
  </div>;
};

const RegisterTeacher = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(() => localStorage.getItem('teacher-email') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const createAccount = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const response = await authApi.register({ name, email, password });
      sessionStorage.setItem('token', responseData(response).token);
      sessionStorage.setItem('user', JSON.stringify(responseData(response).user));
      localStorage.setItem('teacher-email', email);
      navigate('/');
    } catch (requestError) {
      setError(requestError.response?.data?.message || (apiUnavailable(requestError) ? 'Cannot connect to the server. Please try again later.' : 'Unable to create the teacher account.'));
    } finally {
      setSaving(false);
    }
  };

  return <div className="login-page"><div className="login-card"><span className="brand-mark large" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 42 10v12c0 11.3-7.4 19.3-18 23C13.4 41.3 6 33.3 6 22V10L24 3Z" fill="rgba(255,255,255,.12)" stroke="currentColor" strokeWidth="1.7" /><text x="24" y="28" textAnchor="middle" fill="currentColor" fontFamily="inherit" fontSize="15" fontWeight="800" letterSpacing="-1">SA</text><path d="M17 33h14" stroke="#f0c895" strokeLinecap="round" strokeWidth="1.8" /></svg></span><h1>Create teacher account</h1><p>Register to manage student attendance.</p><form name="teacher-register" onSubmit={createAccount} autoComplete="on"><label>Full name<input type="text" name="name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} /></label><label>Email address<input type="email" name="email" autoComplete="email" required value={email} onChange={(event) => { setEmail(event.target.value); localStorage.setItem('teacher-email', event.target.value); }} /></label><label>Password<input type="password" name="new-password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} /></label><label>Confirm password<input type="password" name="confirm-password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>{error && <div className="login-error">{error}</div>}<button className="primary full" type="submit" disabled={saving}>{saving ? 'Creating account…' : 'Create account'}</button></form><Link className="forgot-password-link" to="/login">Back to sign in</Link></div></div>;
};

const RegisterPrincipal = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState(() => localStorage.getItem('teacher-email') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const createAccount = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const response = await authApi.registerPrincipal({ name, email, password });
      sessionStorage.setItem('token', responseData(response).token);
      sessionStorage.setItem('user', JSON.stringify(responseData(response).user));
      localStorage.setItem('teacher-email', email);
      localStorage.setItem('login-role', 'headmaster');
      navigate('/');
    } catch (requestError) {
      setError(requestError.response?.data?.message || (apiUnavailable(requestError) ? 'Cannot connect to the server. Please try again later.' : 'Unable to create the principal account.'));
    } finally {
      setSaving(false);
    }
  };

  return <div className="login-page"><div className="login-card"><span className="brand-mark large" aria-hidden="true">SA</span><h1>Create principal account</h1><p>Set up the first principal account from this local development app.</p><form name="principal-register" onSubmit={createAccount} autoComplete="on"><label>Full name<input type="text" name="name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} /></label><label>Email address<input type="email" name="email" autoComplete="email" required value={email} onChange={(event) => { setEmail(event.target.value); localStorage.setItem('teacher-email', event.target.value); }} /></label><label>Password<input type="password" name="new-password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} /></label><label>Confirm password<input type="password" name="confirm-password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>{error && <div className="login-error" role="alert">{error}</div>}<button className="primary full" type="submit" disabled={saving}>{saving ? 'Creating account…' : 'Create principal account'}</button></form><Link className="forgot-password-link" to="/login">Back to sign in</Link></div></div>;
};

const ForgotPassword = () => {
  const [email, setEmail] = useState(() => localStorage.getItem('teacher-email') || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const requestReset = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    setSending(true);
    try {
      const response = await authApi.requestPasswordReset({ email });
      setMessage(responseData(response).message || 'If an account exists for this email, a reset link has been sent.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || (apiUnavailable(requestError) ? 'Cannot connect to the server. Please try again later.' : 'Unable to request a password reset.'));
    } finally {
      setSending(false);
    }
  };

  return <div className="login-page"><div className="login-card"><span className="brand-mark large" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 42 10v12c0 11.3-7.4 19.3-18 23C13.4 41.3 6 33.3 6 22V10L24 3Z" fill="rgba(255,255,255,.12)" stroke="currentColor" strokeWidth="1.7" /><text x="24" y="28" textAnchor="middle" fill="currentColor" fontFamily="inherit" fontSize="15" fontWeight="800" letterSpacing="-1">SA</text><path d="M17 33h14" stroke="#f0c895" strokeLinecap="round" strokeWidth="1.8" /></svg></span><h1>Forgot password?</h1><p>Enter your account email and we’ll send a secure reset link.</p><form onSubmit={requestReset}><label>Email address<input type="email" name="email" autoComplete="email" required value={email} onChange={(event) => { setEmail(event.target.value); localStorage.setItem('teacher-email', event.target.value); }} placeholder="you@example.com" /></label>{error && <div className="login-error">{error}</div>}{message && <div className="reset-success" role="status">{message}</div>}<button className="primary full" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send reset link'}</button></form><Link className="forgot-password-link" to="/login">Back to sign in</Link></div></div>;
};

const ResetPassword = () => {
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const updatePassword = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const response = await authApi.resetPassword(token, { password });
      setMessage(responseData(response).message || 'Password updated. You can now sign in.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || (apiUnavailable(requestError) ? 'Cannot connect to the server. Please try again later.' : 'Unable to reset password.'));
    } finally {
      setSaving(false);
    }
  };

  return <div className="login-page"><div className="login-card"><span className="brand-mark large" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 42 10v12c0 11.3-7.4 19.3-18 23C13.4 41.3 6 33.3 6 22V10L24 3Z" fill="rgba(255,255,255,.12)" stroke="currentColor" strokeWidth="1.7" /><text x="24" y="28" textAnchor="middle" fill="currentColor" fontFamily="inherit" fontSize="15" fontWeight="800" letterSpacing="-1">SA</text><path d="M17 33h14" stroke="#f0c895" strokeLinecap="round" strokeWidth="1.8" /></svg></span><h1>Set a new password</h1><p>Choose a password with at least 6 characters.</p>{message ? <div className="reset-success" role="status">{message}<Link className="forgot-password-link" to="/login">Back to sign in</Link></div> : <form onSubmit={updatePassword}><label>New password<input type="password" name="new-password" autoComplete="new-password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} /></label><label>Confirm new password<input type="password" name="confirm-password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>{error && <div className="login-error">{error}</div>}<button className="primary full" type="submit" disabled={saving}>{saving ? 'Updating…' : 'Update password'}</button></form>}</div></div>;
};

const ProtectedApp = () => sessionStorage.getItem('token')
  ? <Layout><Routes><Route path="/" element={<Dashboard />} /><Route path="/students" element={<Students />} /><Route path="/attendance" element={<Attendance />} /><Route path="/reports" element={<Reports />} /></Routes></Layout>
  : <Navigate to="/login" replace />;

const App = () => (
  <BrowserRouter>
    <Routes><Route path="/login" element={<Login />} /><Route path="/register" element={<RegisterTeacher />} /><Route path="/register-principal" element={<RegisterPrincipal />} /><Route path="/forgot-password" element={<ForgotPassword />} /><Route path="/reset-password/:token" element={<ResetPassword />} /><Route path="*" element={<ProtectedApp />} /></Routes>
  </BrowserRouter>
);

createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>,
);
