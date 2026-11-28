const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const credentialPath = process.env.TEST_CREDENTIALS_FILE || path.join(
  process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"),
  "ts-appointment",
  "manual-test-credentials.json"
);
const credentials = JSON.parse(fs.readFileSync(credentialPath, "utf8"));
const API = process.env.LOCAL_API_URL || "http://127.0.0.1:9291";
const WEB = process.env.LOCAL_WEB_URL || "http://127.0.0.1:3000";

async function request(base, route, { method = "GET", body, token } = {}) {
  const response = await fetch(`${base}${route}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await response.json() : await response.text();
  return { response, data };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
  console.log(`PASS ${message}`);
}

async function main() {
  if (credentials.database !== "appointment-app-test") throw new Error("Credential file does not target the local test database");

  const web = await request(WEB, "/");
  assert(web.response.ok && web.data.includes("<div id=\"root\">"), `frontend responds at ${WEB}`);

  const apiHealth = await request(API, "/");
  assert(apiHealth.response.ok, `API responds at ${API}`);

  const unauthorized = await request(API, "/api/users/list", { method: "POST", body: { role: "" } });
  assert(unauthorized.response.status === 401, "unauthenticated user management is rejected");

  const tokens = {};
  for (const key of ["admin", "teacher1", "student1"]) {
    const account = credentials.accounts[key];
    const login = await request(API, "/api/users/login", { method: "POST", body: { email: account.email, password: account.password } });
    assert(login.response.ok && login.data.token, `${account.role} login succeeds`);
    tokens[key] = login.data.token;
  }

  const userList = await request(API, "/api/users/list", { method: "POST", body: { role: "" }, token: tokens.admin });
  assert(userList.response.ok && userList.data.length >= 7, "admin can see the seeded users");

  const teacher = await request(API, "/api/teachers/profile/me", { token: tokens.teacher1 });
  assert(teacher.response.ok && teacher.data.courses.length > 0 && teacher.data.availability.length > 0, "teacher profile has courses and availability");

  const search = await request(API, "/api/students/searchTeacher", { method: "POST", body: {}, token: tokens.student1 });
  assert(search.response.ok && search.data.length >= 3, "student search returns seeded teachers");

  const historyBefore = await request(API, "/api/students/appointments", { token: tokens.student1 });
  assert(historyBefore.response.ok && historyBefore.data.length >= 2, "student history contains seeded appointments");

  const availableTeacher = search.data.find((item) => item.availability?.some((slot) => !slot.isBooked));
  if (!availableTeacher) throw new Error("No free slot is available for the booking smoke test");
  const slot = availableTeacher.availability.find((item) => !item.isBooked);
  const ownerKey = Object.keys(credentials.accounts).find((key) => credentials.accounts[key].email === availableTeacher.userId.email);
  const teacherLogin = await request(API, "/api/users/login", {
    method: "POST",
    body: { email: credentials.accounts[ownerKey].email, password: credentials.accounts[ownerKey].password },
  });
  if (!teacherLogin.response.ok) throw new Error("Could not authenticate the owner of the selected teacher slot");

  let smokeAppointmentId;
  try {
    const booking = await request(API, "/api/appointments", {
      method: "POST",
      token: tokens.student1,
      body: {
        availabilitySlotId: slot._id,
        teacherId: availableTeacher._id,
        teacherUserId: availableTeacher.userId._id,
        courseTitle: availableTeacher.courses[0].courseTitle,
        agenda: `Automated local smoke ${Date.now()}`,
      },
    });
    assert(booking.response.status === 201, "student booking creates a pending appointment");
    smokeAppointmentId = booking.data._id;

    const requests = await request(API, "/api/teachers/appointments", {
      method: "POST", body: { status: "Submitted" }, token: teacherLogin.data.token,
    });
    assert(requests.response.ok && requests.data.some((item) => item._id === smokeAppointmentId), "owning teacher sees the new request");

    const rejected = await request(API, `/api/appointments/${smokeAppointmentId}`, {
      method: "PATCH", body: { status: "Rejected" }, token: teacherLogin.data.token,
    });
    assert(rejected.response.ok && rejected.data.status === "Rejected", "teacher can reject the request");

    const refreshedTeacher = await request(API, "/api/teachers/profile/me", { token: teacherLogin.data.token });
    const releasedSlot = refreshedTeacher.data.availability.find((item) => item._id === slot._id);
    assert(releasedSlot && !releasedSlot.isBooked, "rejected appointment releases its slot");
  } finally {
    if (smokeAppointmentId) {
      const cleanup = await request(API, `/api/appointments/${smokeAppointmentId}`, { method: "DELETE", token: tokens.admin });
      assert(cleanup.response.ok, "temporary smoke-test appointment is removed");
    }
  }
}

main().catch((error) => {
  console.error(`FAIL local smoke test: ${error.message}`);
  process.exitCode = 1;
});

