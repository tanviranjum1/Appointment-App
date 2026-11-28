import axios from "axios";
import {
  STUDENT_GET_COURSES_DEPARTMENTS_REQUEST,
  STUDENT_GET_COURSES_DEPARTMENTS_SUCCESS,
  STUDENT_GET_COURSES_DEPARTMENTS_FAIL,
  STUDENT_SEARCH_TEACHER_FAIL,
  STUDENT_SEARCH_TEACHER_REQUEST,
  STUDENT_SEARCH_TEACHER_SUCCESS,
  STUDENT_LIST_APPOINTMENT_FAIL,
  STUDENT_LIST_APPOINTMENT_SUCCESS,
  STUDENT_LIST_APPOINTMENT_REQUEST,
  STUDENT_CREATE_PROFILE_REQUEST,
  STUDENT_CREATE_PROFILE_SUCCESS,
  STUDENT_CREATE_PROFILE_FAIL,
} from "../constants/studentConstant";

export const listCoursesAndDepartments = () => async (dispatch) => {
  try {
    dispatch({
      type: STUDENT_GET_COURSES_DEPARTMENTS_REQUEST,
    });

    const { data } = await axios.get(
      `/api/students/getCoursesAndDepartments`,
      {}
    );

    dispatch({
      type: STUDENT_GET_COURSES_DEPARTMENTS_SUCCESS,
      payload: data,
    });
  } catch (error) {
    dispatch({
      type: STUDENT_GET_COURSES_DEPARTMENTS_FAIL,
      payload:
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message,
    });
  }
};

export const searchTeachers = (formData) => async (dispatch) => {
  try {
    dispatch({
      type: STUDENT_SEARCH_TEACHER_REQUEST,
    });

    const { data } = await axios.post(
      `/api/students/searchTeacher`,
      formData
    );

    dispatch({
      type: STUDENT_SEARCH_TEACHER_SUCCESS,
      payload: data,
    });
    return { payload: data };
  } catch (error) {
    dispatch({
      type: STUDENT_SEARCH_TEACHER_FAIL,
      payload:
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message,
    });
    return { error: error.response?.data?.message || error.message };
  }
};

export const listAppointmentRequestsOfStudent =
  (obj) => async (dispatch, getState) => {
    try {
      dispatch({
        type: STUDENT_LIST_APPOINTMENT_REQUEST,
      });

      const {
        userLogin: { userInfo },
      } = getState();

      const config = {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userInfo.token}`,
        },
      };

      const { data } = await axios.get(
        `/api/students/appointments`,
        config
      );

      dispatch({
        type: STUDENT_LIST_APPOINTMENT_SUCCESS,
        payload: data,
      });
    } catch (error) {
      dispatch({
        type: STUDENT_LIST_APPOINTMENT_FAIL,
        payload:
          error.response && error.response.data.message
            ? error.response.data.message
            : error.message,
      });
    }
  };

export const createStudentProfile =
  ({ studentId, department, userId }) =>
  async (dispatch, getState) => {
    try {
      dispatch({
        type: STUDENT_CREATE_PROFILE_REQUEST,
      });

      const { userLogin: { userInfo } } = getState();
      const config = { headers: { Authorization: `Bearer ${userInfo?.token}` } };

      const { data } = await axios.post(
        `/api/students/createProfile`,
        { studentId, department, ...(userId ? { userId } : {}) },
        config
      );

      dispatch({
        type: STUDENT_CREATE_PROFILE_SUCCESS,
        payload: data,
      });
    } catch (error) {
      dispatch({
        type: STUDENT_CREATE_PROFILE_FAIL,
        payload:
          error.response && error.response.data.message
            ? error.response.data.message
            : error.message,
      });
      throw error;
    }
  };

