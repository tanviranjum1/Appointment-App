import React, { useState, useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Grid,
  Alert,
  Avatar
} from '@mui/material';
import {
  Book as BookIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon,
  Close as CloseIcon
} from '@mui/icons-material';
import { DateTime } from 'luxon';
import { useNavigate } from 'react-router-dom';
import { searchTeachers } from '../actions/studentActions';

const StudentCalendar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState('');
  const [teachers, setTeachers] = useState([]);

  const [bookingData, setBookingData] = useState({
    agenda: '',
    courseTitle: '',
    teacherId: ''
  });

  const loadTeacherAvailability = useCallback(async () => {
    try {
      // Fetch all teachers and their availability
      const result = await dispatch(searchTeachers({}));

      if (result.payload) {
        const calendarEvents = [];
        const teacherList = [];

        result.payload.forEach(teacher => {
          teacherList.push({
            id: teacher._id,
            userId: teacher.userId._id,
            name: teacher.userId.name,
            email: teacher.userId.email,
            courses: teacher.courses
          });

          // Convert availability slots to calendar events
          teacher.availability?.forEach(slot => {
            if (!slot.isBooked) {
              calendarEvents.push({
                id: slot._id,
                title: `${teacher.userId.name} - Available`,
                start: slot.from,
                end: slot.to,
                backgroundColor: '#4caf50',
                borderColor: '#4caf50',
                extendedProps: {
                  teacherId: teacher._id,
                  teacherName: teacher.userId.name,
                  teacherEmail: teacher.userId.email,
                  courses: teacher.courses,
                  slotId: slot._id
                }
              });
            }
          });
        });

        setEvents(calendarEvents);
        setTeachers(teacherList);
        setError("");
      } else if (result.error) {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to load teacher availability');
      console.error('Load availability error:', err);
    }
  }, [dispatch]);

  useEffect(() => {
    loadTeacherAvailability();
  }, [loadTeacherAvailability]);

  const handleEventClick = (clickInfo) => {
    const event = clickInfo.event;
    const teacher = teachers.find(t => t.id === event.extendedProps.teacherId);
    
    setSelectedSlot({
      id: event.extendedProps.slotId,
      start: event.start,
      end: event.end,
      teacherId: event.extendedProps.teacherId,
        teacherUserId: teachers.find(t => t.id === event.extendedProps.teacherId)?.userId,
      teacherName: event.extendedProps.teacherName,
      teacherEmail: event.extendedProps.teacherEmail,
      courses: event.extendedProps.courses
    });

    setBookingData({
      agenda: '',
      courseTitle: teacher?.courses?.[0]?.courseTitle || '',
      teacherId: event.extendedProps.teacherId
    });

    setDialogOpen(true);
  };

  const handleBookAppointment = () => {
    if (!bookingData.agenda.trim()) {
      setError('Please enter an agenda for the appointment');
      return;
    }

    if (!bookingData.courseTitle) {
      setError('Please select a course');
      return;
    }

    // Navigate to appointment submit page with the slot data
    navigate(`/appointment/submit/${selectedSlot.id}`, {
      state: {
        from: selectedSlot.start,
        to: selectedSlot.end,
        teacherName: selectedSlot.teacherName,
        teacherCourse: selectedSlot.courses.map(c => c.courseTitle),
        teacherUserId: selectedSlot.teacherUserId,
        teacherId: selectedSlot.teacherId,
        agenda: bookingData.agenda,
        selectedCourse: bookingData.courseTitle,
      }
    });
  };

  const formatTime = (date) => {
    return DateTime.fromJSDate(date).toFormat('HH:mm A');
  };

  const formatDate = (date) => {
    return DateTime.fromJSDate(date).toFormat('MMMM dd, yyyy');
  };

  const getDuration = (start, end) => {
    return DateTime.fromJSDate(end).diff(DateTime.fromJSDate(start), 'minute');
  };

  return (
    <Box sx={{ p: 3 }}>
      <Card>
        <CardContent>
          <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h5" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center' }}>
              <ScheduleIcon sx={{ mr: 1 }} />
              Teacher Availability Calendar
            </Typography>
            <Chip 
              label={`${events.length} available slots`} 
              color="primary" 
              variant="outlined"
            />
          </Box>

          <Box sx={{ height: 600 }}>
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay'
              }}
              initialView="timeGridWeek"
              selectable={false}
              dayMaxEvents={true}
              weekends={true}
              events={events}
              eventClick={handleEventClick}
              slotMinTime="08:00:00"
              slotMaxTime="20:00:00"
              allDaySlot={false}
              slotDuration="00:30:00"
              height="100%"
              eventDisplay="block"
              eventTimeFormat={{
                hour: 'numeric',
                minute: '2-digit',
                meridiem: 'short'
              }}
            />
          </Box>
        </CardContent>
      </Card>

      {/* Booking Dialog */}
      <Dialog 
        open={dialogOpen} 
        onClose={() => setDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Book Appointment with {selectedSlot?.teacherName}
        </DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {selectedSlot && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
              {/* Teacher Info */}
              <Grid item xs={12}>
                <Card variant="outlined" sx={{ p: 2, bgcolor: 'grey.50' }}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid item>
                      <Avatar sx={{ bgcolor: 'primary.main' }}>
                        <PersonIcon />
                      </Avatar>
                    </Grid>
                    <Grid item xs>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {selectedSlot.teacherName}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {selectedSlot.teacherEmail}
                      </Typography>
                    </Grid>
                  </Grid>
                </Card>
              </Grid>

              {/* Time Details */}
              <Grid item xs={12}>
                <Card variant="outlined" sx={{ p: 3, bgcolor: 'primary.50' }}>
                  <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                    <ScheduleIcon sx={{ mr: 1 }} />
                    Appointment Time
                  </Typography>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={4}>
                      <Typography variant="body2" color="textSecondary">
                        Date
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {formatDate(selectedSlot.start)}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Typography variant="body2" color="textSecondary">
                        Start Time
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {formatTime(selectedSlot.start)}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Typography variant="body2" color="textSecondary">
                        End Time
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {formatTime(selectedSlot.end)}
                      </Typography>
                    </Grid>
                  </Grid>

                  <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Chip 
                      label={`Duration: ${getDuration(selectedSlot.start, selectedSlot.end)} minutes`} 
                      color="primary" 
                      variant="outlined" 
                    />
                    <Chip 
                      label="Slot available" 
                      color="success" 
                      variant="outlined" 
                    />
                  </Box>
                </Card>
              </Grid>

              {/* Booking Form */}
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Agenda"
                  placeholder="Describe what you'd like to discuss..."
                  multiline
                  rows={4}
                  value={bookingData.agenda}
                  onChange={(e) => setBookingData(prev => ({ ...prev, agenda: e.target.value }))}
                  required
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Course</InputLabel>
                  <Select
                    value={bookingData.courseTitle}
                    label="Course"
                    onChange={(e) => setBookingData(prev => ({ ...prev, courseTitle: e.target.value }))}
                    required
                  >
                    {selectedSlot.courses?.map((course) => (
                      <MenuItem key={course._id} value={course.courseTitle}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <BookIcon fontSize="small" />
                          {course.courseTitle}
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button
            onClick={() => setDialogOpen(false)}
            startIcon={<CloseIcon />}
          >
            Cancel
          </Button>
          <Button
            onClick={handleBookAppointment}
            variant="contained"
            startIcon={<BookIcon />}
            disabled={!bookingData.agenda.trim() || !bookingData.courseTitle}
          >
            Book Appointment
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default StudentCalendar;

