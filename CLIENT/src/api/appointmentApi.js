import axios from "axios";
import {institutionHeaders} from "./tenant";
export function api(user) {
  return axios.create({ baseURL: process.env.REACT_APP_BACKEND_URL || "http://localhost:9291/api",
    headers: { Authorization: "Bearer " + user.token, ...institutionHeaders(user.institution||"default") } });
}
export const errorMessage = error => error.response?.data?.message || error.response?.data?.msg || error.message || "Something went wrong";
export const dateLabel = value => new Date(value).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
export const timeLabel = value => new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
export const statusLabel = status => status === "Submitted" ? "Pending" : status;
export const dayKey = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
