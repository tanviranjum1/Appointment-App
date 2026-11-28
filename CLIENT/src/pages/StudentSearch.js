import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  listCoursesAndDepartments,
  searchTeachers,
} from "../actions/studentActions";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Avatar,
  Chip,
  Divider,
  Alert,
  ToggleButton,
  ToggleButtonGroup
} from "@mui/material";
import {
  Search as SearchIcon,
  School as SchoolIcon,
  Schedule as ScheduleIcon,
  Book as BookIcon,
  Clear as ClearIcon,
  ViewModule as ViewModuleIcon,
  CalendarMonth as CalendarMonthIcon,
  PersonSearchRounded as PersonSearchRoundedIcon
} from "@mui/icons-material";
import { DateTime } from "luxon";
import StudentCalendar from "../components/StudentCalendar";

const StudentSearch = () => {
  const [department, setDepartment] = useState("");
  const [course, setCourse] = useState("");
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'calendar'

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const dropdownCoursesAndDepartments = useSelector(
    (state) => state.dropdownCoursesAndDepartments
  );
  const { lists } = dropdownCoursesAndDepartments;

  const userLogin = useSelector((state) => state.userLogin);
  const { userInfo } = userLogin;

  const searchTeacher = useSelector((state) => state.searchTeacher);
  const { teachers } = searchTeacher;

  useEffect(() => {
    if (!userInfo) {
      navigate("/login");
    } else {
      dispatch(listCoursesAndDepartments());
    }
  }, [dispatch, userInfo, navigate]);

  const submitHandler = (event) => {
    event.preventDefault();
    const obj = {
      department,
      courseTitle: course,
    };
    dispatch(searchTeachers(obj));
    setSearchPerformed(true);
  };

  const clearSearch = () => {
    setDepartment("");
    setCourse("");
    setSearchPerformed(false);
  };

  const getDepartmentColor = (dept) => {
    const colors = {
      'Computer Science': 'primary',
      'Mathematics': 'secondary',
      'English': 'success',
      'Physics': 'warning',
      'Chemistry': 'info',
      'Biology': 'error'
    };
    return colors[dept] || 'default';
  };

  const formatTime = (date) => {
    return DateTime.fromISO(date).toFormat('MMM dd, yyyy - h:mm a');
  };

  const getAvailableSlotsCount = (availability) => {
    return availability?.filter(slot => !slot.isBooked)?.length || 0;
  };

  const handleViewModeChange = (event, newMode) => {
    if (newMode !== null) {
      setViewMode(newMode);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
          Find Teachers
        </Typography>
        <Typography variant="body1" color="textSecondary">
          Search for teachers by department or course to book appointments
        </Typography>
      </Box>

      {/* Search Form */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center' }}>
            <SearchIcon sx={{ mr: 1 }} />
            Search Criteria
          </Typography>
          
          <Box
            component="form"
            onSubmit={submitHandler}
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr auto' },
              gap: 2,
              alignItems: 'end'
            }}
          >
            <FormControl fullWidth>
              <InputLabel>Department</InputLabel>
              <Select
                value={department}
                label="Department"
                onChange={(event) => setDepartment(event.target.value)}
              >
                <MenuItem value="">All Departments</MenuItem>
                {lists.departments &&
                  lists.departments.map((item) => (
                    <MenuItem key={item} value={item}>
                      {item}
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Course</InputLabel>
              <Select
                value={course}
                label="Course"
                onChange={(event) => setCourse(event.target.value)}
              >
                <MenuItem value="">All Courses</MenuItem>
                {lists.courses &&
                  lists.courses.map((item) => (
                    <MenuItem key={item} value={item}>
                      {item}
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>

            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                type="submit"
                variant="contained"
                startIcon={<SearchIcon />}
                sx={{ minWidth: 120 }}
              >
                Search
              </Button>
              {(department || course) && (
                <Button
                  variant="outlined"
                  onClick={clearSearch}
                  startIcon={<ClearIcon />}
                >
                  Clear
                </Button>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* View Mode Toggle */}
      {searchPerformed && teachers?.length > 0 && (
        <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={handleViewModeChange}
            aria-label="view mode"
          >
            <ToggleButton value="cards" aria-label="card view">
              <ViewModuleIcon sx={{ mr: 1 }} />
              Card View
            </ToggleButton>
            <ToggleButton value="calendar" aria-label="calendar view">
              <CalendarMonthIcon sx={{ mr: 1 }} />
              Calendar View
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      )}

      {/* Results */}
      {searchPerformed && (
        <Box>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Search Results ({teachers?.length || 0} teachers found)
          </Typography>

          {teachers?.length === 0 ? (
            <Alert severity="info">
              No teachers found matching your criteria. Try adjusting your search parameters.
            </Alert>
          ) : viewMode === 'calendar' ? (
            <StudentCalendar />
          ) : (
            <Grid container spacing={3}>
              {teachers?.map((teacher) => (
                <Grid item xs={12} md={6} lg={4} key={teacher._id}>
                  <Card 
                    sx={{ 
                      height: '100%',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: '0 8px 25px rgba(0,0,0,0.15)'
                      }
                    }}
                  >
                    <CardContent>
                      {/* Teacher Header */}
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <Avatar 
                          sx={{ 
                            width: 56, 
                            height: 56, 
                            mr: 2,
                            bgcolor: 'primary.main',
                            fontSize: '1.25rem'
                          }}
                        >
                          {teacher.userId?.name?.charAt(0)?.toUpperCase() || 'T'}
                        </Avatar>
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {teacher.userId?.name}
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            {teacher.userId?.email}
                          </Typography>
                        </Box>
                      </Box>

                      {/* Department */}
                      <Box sx={{ mb: 2 }}>
                        <Chip
                          label={teacher.courses?.[0]?.department || 'Department'}
                          color={getDepartmentColor(teacher.courses?.[0]?.department)}
                          size="small"
                          icon={<SchoolIcon />}
                        />
                      </Box>

                      {/* Courses */}
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center' }}>
                          <BookIcon sx={{ mr: 0.5, fontSize: '1rem' }} />
                          Courses
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {teacher.courses?.slice(0, 3).map((course, index) => (
                            <Chip
                              key={index}
                              label={course.courseTitle}
                              size="small"
                              variant="outlined"
                            />
                          ))}
                          {teacher.courses?.length > 3 && (
                            <Chip
                              label={`+${teacher.courses.length - 3} more`}
                              size="small"
                              variant="outlined"
                              color="default"
                            />
                          )}
                        </Box>
                      </Box>

                      {/* Availability */}
                      <Box sx={{ mb: 3 }}>
                        <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center' }}>
                          <ScheduleIcon sx={{ mr: 0.5, fontSize: '1rem' }} />
                          Availability
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Chip
                            label={`${getAvailableSlotsCount(teacher.availability)} available slots`}
                            color={getAvailableSlotsCount(teacher.availability) > 0 ? 'success' : 'default'}
                            size="small"
                          />
                          {teacher.availability?.length > 0 && (
                            <Typography variant="caption" color="textSecondary">
                              Next: {formatTime(teacher.availability[0].from)}
                            </Typography>
                          )}
                        </Box>
                      </Box>

                      <Divider sx={{ my: 2 }} />

                      {/* Action Button */}
                      <Button
                        variant="contained"
                        fullWidth
                        onClick={() => {
                          const slot = teacher.availability.find((item) => !item.isBooked);
                          if (slot) navigate(`/appointment/submit/${slot._id}`, { state: {
                            from: slot.from, to: slot.to, teacherName: teacher.userId.name,
                            teacherCourse: teacher.courses.map((item) => item.courseTitle),
                            teacherUserId: teacher.userId._id, teacherId: teacher._id,
                          } });
                        }}
                        disabled={getAvailableSlotsCount(teacher.availability) === 0}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 600
                        }}
                      >
                        {getAvailableSlotsCount(teacher.availability) > 0 
                          ? 'Book Appointment' 
                          : 'No Available Slots'
                        }
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      )}

      {/* Initial State */}
      {!searchPerformed && (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Avatar
              sx={{
                width: 80,
                height: 80,
                mx: 'auto',
                mb: 3,
                bgcolor: 'primary.main',
                fontSize: '2rem'
              }}
            >
              <PersonSearchRoundedIcon />
            </Avatar>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Ready to Find Teachers?
            </Typography>
            <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
              Use the search form above to find teachers by department or course. 
              You can then book appointments with available teachers.
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Chip label="3 Teachers Available" color="primary" />
              <Chip label="Multiple Departments" color="secondary" />
              <Chip label="Easy Booking" color="success" />
            </Box>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default StudentSearch;

