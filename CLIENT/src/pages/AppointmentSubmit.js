import React, { useState, useEffect } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Grid,
  Chip,
  Avatar,
  Divider
} from "@mui/material";
import {
  Schedule as ScheduleIcon,
  Person as PersonIcon,
  Book as BookIcon,
  ArrowBack as ArrowBackIcon
} from "@mui/icons-material";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import { createAppointment } from "../actions/appointmentActions";
import { useDispatch, useSelector } from "react-redux";
import Loader from "../share/Loader";

dayjs.extend(utc);

const AppointmentSubmit = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { s_id } = useParams();

  const userLogin = useSelector((state) => state.userLogin);
  const { userInfo } = userLogin;

  const [formData, setFormData] = useState({
    agenda: "",
    from: null,
    to: null,
    teachername: "",
    teachercourses: [],
    selectedcourse: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userInfo) {
      navigate("/login");
      return;
    }

    // Check if we have the required data from location state
    if (location.state) {
      const { from, to, teacherName, teacherCourse } = location.state;
      
      if (from && to && teacherName && teacherCourse) {
        setFormData({
          agenda: location.state.agenda || "",
          from: from,
          to: to,
          teachername: teacherName,
          teachercourses: teacherCourse,
          selectedcourse: location.state.selectedCourse || teacherCourse[0] || "",
        });
      } else {
        setError("Missing appointment data. Please select a time slot from the teacher's availability.");
      }
    } else {
      setError("No appointment data found. Please go back and select a time slot.");
    }
  }, [userInfo, navigate, location.state]);

  const { agenda, from, to, teachername, teachercourses, selectedcourse } = formData;

  const submitHandler = async (event) => {
    event.preventDefault();
    
    if (!agenda.trim()) {
      setError("Please enter an agenda for the appointment.");
      return;
    }

    if (!selectedcourse) {
      setError("Please select a course.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Update teacher availability slot
      // Create appointment
      const submitData = {
        agenda,
        availabilitySlotId: s_id,
        teacherId: location.state?.teacherId,
        courseTitle: selectedcourse,
        teacherUserId: location.state?.teacherUserId,
      };

      await dispatch(createAppointment(submitData));
      navigate("/student/appointments");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to create appointment. Please try again.");
      console.error("Appointment creation error:", err);
    } finally {
      setLoading(false);
    }
  };

  const changeHandler = (event) => {
    const { name, value } = event.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  if (!userInfo) {
    return <Loader message="Loading..." />;
  }

  if (error && !from) {
    return (
      <Box sx={{ p: 3, maxWidth: 600, mx: 'auto' }}>
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 4 }}>
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
            <Button
              variant="contained"
              startIcon={<ArrowBackIcon />}
              onClick={() => navigate("/student-search")}
            >
              Back to Teacher Search
            </Button>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, maxWidth: 800, mx: 'auto' }}>
      <Card>
        <CardContent sx={{ p: 4 }}>
          {/* Header */}
          <Box sx={{ mb: 4, textAlign: 'center' }}>
            <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
              Create Appointment
            </Typography>
            <Typography variant="body1" color="textSecondary">
              Schedule your appointment with {teachername}
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={submitHandler}
            sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}
          >
            {/* Teacher Info Card */}
            <Card variant="outlined" sx={{ p: 2, bgcolor: 'grey.50' }}>
              <Grid container spacing={2} alignItems="center">
                <Grid item>
                  <Avatar sx={{ bgcolor: 'primary.main' }}>
                    <PersonIcon />
                  </Avatar>
                </Grid>
                <Grid item xs>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {teachername}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Teacher
                  </Typography>
                </Grid>
              </Grid>
            </Card>

            {/* Appointment Details */}
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Agenda"
                  placeholder="Describe what you'd like to discuss..."
                  multiline
                  rows={4}
                  value={agenda}
                  onChange={changeHandler}
                  name="agenda"
                  required
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                    }
                  }}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Course</InputLabel>
                  <Select
                    value={selectedcourse}
                    label="Course"
                    onChange={changeHandler}
                    name="selectedcourse"
                    required
                    sx={{
                      borderRadius: 2,
                    }}
                  >
                    {teachercourses &&
                      teachercourses.map((item) => (
                        <MenuItem key={item} value={item}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <BookIcon fontSize="small" />
                            {item}
                          </Box>
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            {/* Time Details */}
            <Card variant="outlined" sx={{ p: 3, bgcolor: 'primary.50' }}>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
                <ScheduleIcon sx={{ mr: 1 }} />
                Appointment Time
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Date"
                    value={from ? dayjs(from).format("MMMM DD, YYYY") : ""}
                    InputProps={{ readOnly: true }}
                    disabled
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Start Time"
                    value={from ? dayjs.utc(from).format("HH:mm A") : ""}
                    InputProps={{ readOnly: true }}
                    disabled
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="End Time"
                    value={to ? dayjs.utc(to).format("HH:mm A") : ""}
                    InputProps={{ readOnly: true }}
                    disabled
                  />
                </Grid>
              </Grid>

              <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Chip 
                  label={`Duration: ${from && to ? dayjs(to).diff(dayjs(from), 'minute') : 0} minutes`} 
                  color="primary" 
                  variant="outlined" 
                />
                <Chip 
                  label="Time slot confirmed" 
                  color="success" 
                  variant="outlined" 
                />
              </Box>
            </Card>

            <Divider />

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
              <Button
                variant="outlined"
                startIcon={<ArrowBackIcon />}
                onClick={() => navigate(-1)}
                disabled={loading}
              >
                Go Back
              </Button>
              <Button
                variant="contained"
                size="large"
                type="submit"
                disabled={loading || !agenda.trim() || !selectedcourse}
                sx={{
                  px: 4,
                  py: 1.5,
                  borderRadius: 2,
                  textTransform: 'none',
                  fontSize: '1.1rem',
                  fontWeight: 600
                }}
              >
                {loading ? <Loader message="Creating..." /> : "Create Appointment"}
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default AppointmentSubmit;

