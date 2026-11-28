import {
  TEACHER_PROFILE_REQUEST,
  TEACHER_PROFILE_SUCCESS,
  TEACHER_PROFILE_FAIL,
  TEACHER_PROFILE_ADD_COURSE_REQUEST,
  TEACHER_PROFILE_ADD_COURSE_SUCCESS,
  TEACHER_PROFILE_ADD_COURSE_FAIL,
  TEACHER_PROFILE_ADD_AVAILABILITY_REQUEST,
  TEACHER_PROFILE_ADD_AVAILABILITY_SUCCESS,
  TEACHER_PROFILE_ADD_AVAILABILITY_FAIL,
  TEACHER_PROFILE_DELETE_COURSE_REQUEST,
  TEACHER_PROFILE_DELETE_COURSE_SUCCESS,
  TEACHER_PROFILE_DELETE_COURSE_FAIL,
  TEACHER_PROFILE_DELETE_AVAILABILITY_REQUEST,
  TEACHER_PROFILE_DELETE_AVAILABILITY_SUCCESS,
  TEACHER_PROFILE_DELETE_AVAILABILITY_FAIL,
  TEACHER_AVAILABILITY_ADD_REQUEST,
  TEACHER_AVAILABILITY_ADD_SUCCESS,
  TEACHER_AVAILABILITY_ADD_FAIL,
  TEACHER_AVAILABILITY_DELETE_REQUEST,
  TEACHER_AVAILABILITY_DELETE_SUCCESS,
  TEACHER_AVAILABILITY_DELETE_FAIL,
  APPOINTMENT_LIST_FOR_TEACHER_REQUEST,
  APPOINTMENT_LIST_FOR_TEACHER_SUCCESS,
  APPOINTMENT_LIST_FOR_TEACHER_FAIL,
} from "../constants/teacherConstant";
import axios from "axios";

export const getProfile = () => async (dispatch, getState) => {
  try {
    dispatch({
      type: TEACHER_PROFILE_REQUEST,
    });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    const { data } = await axios.get("/api/teachers/profile/me", config);

    dispatch({
      type: TEACHER_PROFILE_SUCCESS,
      payload: data,
    });
  } catch (error) {
    dispatch({
      type: TEACHER_PROFILE_FAIL,
      payload:
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message,
    });
  }
};

export const addCourse = (courseData) => async (dispatch, getState) => {
  try {
    dispatch({
      type: TEACHER_PROFILE_ADD_COURSE_REQUEST,
    });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    const { data } = await axios.put("/api/teachers/profile/course", courseData, config);

    dispatch({
      type: TEACHER_PROFILE_ADD_COURSE_SUCCESS,
      payload: data,
    });
  } catch (error) {
    dispatch({
      type: TEACHER_PROFILE_ADD_COURSE_FAIL,
      payload:
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message,
    });
  }
};

export const addAvailability = (availabilityData) => async (dispatch, getState) => {
  try {
    dispatch({
      type: TEACHER_PROFILE_ADD_AVAILABILITY_REQUEST,
    });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    const { data } = await axios.put("/api/teachers/profile/availability", availabilityData, config);

    dispatch({
      type: TEACHER_PROFILE_ADD_AVAILABILITY_SUCCESS,
      payload: data,
    });
  } catch (error) {
    dispatch({
      type: TEACHER_PROFILE_ADD_AVAILABILITY_FAIL,
      payload:
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message,
    });
  }
};

export const deleteCourse = (id) => async (dispatch, getState) => {
  try {
    dispatch({
      type: TEACHER_PROFILE_DELETE_COURSE_REQUEST,
    });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    await axios.delete(`/api/teachers/profile/course/${id}`, config);

    dispatch({
      type: TEACHER_PROFILE_DELETE_COURSE_SUCCESS,
    });
  } catch (error) {
    dispatch({
      type: TEACHER_PROFILE_DELETE_COURSE_FAIL,
      payload:
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message,
    });
  }
};

export const deleteAvailability = (id) => async (dispatch, getState) => {
  try {
    dispatch({
      type: TEACHER_PROFILE_DELETE_AVAILABILITY_REQUEST,
    });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    await axios.delete(`/api/teachers/profile/availability/${id}`, config);

    dispatch({
      type: TEACHER_PROFILE_DELETE_AVAILABILITY_SUCCESS,
    });
  } catch (error) {
    dispatch({
      type: TEACHER_PROFILE_DELETE_AVAILABILITY_FAIL,
      payload:
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message,
    });
  }
};

// New calendar-based availability actions
export const addTeacherAvailability = (slotData) => async (dispatch, getState) => {
  try {
    dispatch({
      type: TEACHER_AVAILABILITY_ADD_REQUEST,
    });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    const { data } = await axios.post("/api/teachers/calendar/availability", slotData, config);

    dispatch({
      type: TEACHER_AVAILABILITY_ADD_SUCCESS,
      payload: data,
    });

    return data;
  } catch (error) {
    dispatch({
      type: TEACHER_AVAILABILITY_ADD_FAIL,
      payload:
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message,
    });
    throw error;
  }
};

export const deleteTeacherAvailability = (slotId) => async (dispatch, getState) => {
  try {
    dispatch({
      type: TEACHER_AVAILABILITY_DELETE_REQUEST,
    });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    await axios.delete(`/api/teachers/calendar/availability/${slotId}`, config);

    dispatch({
      type: TEACHER_AVAILABILITY_DELETE_SUCCESS,
    });

    return true;
  } catch (error) {
    dispatch({
      type: TEACHER_AVAILABILITY_DELETE_FAIL,
      payload:
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message,
    });
    throw error;
  }
};

// Appointment requests for teacher
export const listAppointmentRequestsForTeacher = (obj) => async (dispatch, getState) => {
  try {
    dispatch({
      type: APPOINTMENT_LIST_FOR_TEACHER_REQUEST,
    });

    const {
      userLogin: { userInfo },
    } = getState();

    const config = {
      headers: {
        Authorization: `Bearer ${userInfo.token}`,
      },
    };

    const { data } = await axios.post("/api/teachers/appointments", obj, config);

    dispatch({
      type: APPOINTMENT_LIST_FOR_TEACHER_SUCCESS,
      payload: data,
    });
  } catch (error) {
    dispatch({
      type: APPOINTMENT_LIST_FOR_TEACHER_FAIL,
      payload:
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message,
    });
  }
};

