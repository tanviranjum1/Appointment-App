const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
require("dotenv").config();

const User = require("./model/User");
const Teacher = require("./model/Teacher");
const Student = require("./model/Student");
const Appointment = require("./model/Appointment");

const DB_NAME = "appointment-app-test";
const CREDENTIAL_FILE = process.env.TEST_CREDENTIALS_FILE || path.join(
  process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"),
  "ts-appointment",
  "manual-test-credentials.json"
);

const accountDefinitions = [
  { key: "admin", name: "Development Admin", email: "admin@university.edu", role: "admin" },
  { key: "teacher1", name: "Dr. Sarah Johnson", email: "sarah.johnson@university.edu", role: "teacher" },
  { key: "teacher2", name: "Prof. Michael Chen", email: "michael.chen@university.edu", role: "teacher" },
  { key: "teacher3", name: "Dr. Emily Rodriguez", email: "emily.rodriguez@university.edu", role: "teacher" },
  { key: "student1", name: "Alex Thompson", email: "alex.thompson@student.university.edu", role: "student", studentId: "DEV-STU-001", department: "Computer Science" },
  { key: "student2", name: "Maria Garcia", email: "maria.garcia@student.university.edu", role: "student", studentId: "DEV-STU-002", department: "Mathematics" },
  { key: "student3", name: "David Kim", email: "david.kim@student.university.edu", role: "student", studentId: "DEV-STU-003", department: "English" },
];

const teacherDefinitions = [
  {
    key: "teacher1",
    courses: ["Advanced Mathematics", "Calculus I"].map((courseTitle) => ({ courseTitle, department: "Mathematics" })),
    slots: [[0, 9], [0, 14], [1, 10]],
  },
  {
    key: "teacher2",
    courses: ["Computer Science Fundamentals", "Data Structures", "Algorithms"].map((courseTitle) => ({ courseTitle, department: "Computer Science" })),
    slots: [[0, 11], [0, 15], [1, 13]],
  },
  {
    key: "teacher3",
    courses: ["English Literature", "Creative Writing"].map((courseTitle) => ({ courseTitle, department: "English" })),
    slots: [[0, 13], [1, 9]],
  },
];

const password = () => crypto.randomBytes(24).toString("base64url");
const makeDate = (anchor, dayOffset, hour) => {
  const date = new Date(anchor);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
};

function localDatabaseUri() {
  const uri = process.env.SEED_MONGO_URI || `mongodb://127.0.0.1:27017/${DB_NAME}`;
  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error("SEED_MONGO_URI must be a valid local MongoDB URI");
  }
  const databaseName = parsed.pathname.replace(/^\//, "").split("?")[0];
  if (!["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname) || databaseName !== DB_NAME) {
    throw new Error(`Safety check failed: seeding is limited to local database ${DB_NAME}`);
  }
  return uri;
}

async function loadOrCreateCredentials(existingUsers) {
  let credentials;
  try {
    credentials = JSON.parse(await fs.promises.readFile(CREDENTIAL_FILE, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw new Error(`Cannot read credential file ${CREDENTIAL_FILE}: ${error.message}`);
  }

  if (credentials) {
    if (credentials.database && credentials.database !== DB_NAME) {
      throw new Error(`Credential file is for another database (${credentials.database}); refusing to reuse it.`);
    }
    for (const account of accountDefinitions) {
      if (!credentials.accounts?.[account.key]?.password && existingUsers.has(account.email)) {
        throw new Error(`Existing sample account ${account.email} has no stored password; preserving it. Resolve credentials manually before seeding.`);
      }
      if (!credentials.accounts?.[account.key]) {
        if (existingUsers.has(account.email)) {
          throw new Error(`Existing sample account ${account.email} has no stored password; preserving it. Resolve credentials manually before seeding.`);
        }
        credentials.accounts[account.key] = { email: account.email, role: account.role, password: password() };
      }
    }
    if (!credentials.jwtSecret) credentials.jwtSecret = crypto.randomBytes(48).toString("hex");
    return credentials;
  }

  const conflictingAccount = accountDefinitions.find((account) => existingUsers.has(account.email));
  if (conflictingAccount) {
    throw new Error(`Found ${conflictingAccount.email} without an external credential file. No data was changed; refusing to reset its password.`);
  }

  credentials = {
    database: DB_NAME,
    createdAt: new Date().toISOString(),
    jwtSecret: crypto.randomBytes(48).toString("hex"),
    accounts: Object.fromEntries(accountDefinitions.map((account) => [account.key, {
      email: account.email,
      role: account.role,
      password: password(),
    }])),
  };

  await fs.promises.mkdir(path.dirname(CREDENTIAL_FILE), { recursive: true, mode: 0o700 });
  try {
    await fs.promises.writeFile(CREDENTIAL_FILE, `${JSON.stringify(credentials, null, 2)}\n`, { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    return JSON.parse(await fs.promises.readFile(CREDENTIAL_FILE, "utf8"));
  }
  return credentials;
}

async function seed() {
  const uri = localDatabaseUri();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  if (mongoose.connection.name !== DB_NAME || !["localhost", "127.0.0.1", "::1"].includes(mongoose.connection.host)) {
    throw new Error(`Connected target did not match local ${DB_NAME}; refusing to seed`);
  }

  const existingUsers = new Set((await User.find({ email: { $in: accountDefinitions.map((a) => a.email) } }).select("email").lean()).map((u) => u.email));
  const credentials = await loadOrCreateCredentials(existingUsers);

  const users = new Map();
  for (const definition of accountDefinitions) {
    const accountCredentials = credentials.accounts[definition.key];
    const user = await User.findOneAndUpdate(
      { email: definition.email },
      { $setOnInsert: {
        name: definition.name,
        email: definition.email,
        password: await bcrypt.hash(accountCredentials.password, 10),
        role: definition.role,
        isRegistered: true,
      } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    if (!user.isRegistered || !(await bcrypt.compare(accountCredentials.password, user.password))) {
      throw new Error(`Sample account ${definition.email} does not match its external credentials or is pending approval; preserving the existing account.`);
    }
    users.set(definition.key, user);
  }

  for (const definition of accountDefinitions.filter((a) => a.role === "student")) {
    const user = users.get(definition.key);
    const existing = await Student.findOne({ userId: user._id });
    if (!existing) {
      const studentIdExists = await Student.findOne({ studentId: definition.studentId });
      if (studentIdExists) throw new Error(`Student ID ${definition.studentId} belongs to another record; preserving existing data.`);
      await Student.create({ userId: user._id, studentId: definition.studentId, department: definition.department });
    }
  }

  const metadata = mongoose.connection.db.collection("developer_seed_metadata");
  let seedState = await metadata.findOne({ _id: "appointment-manual-test-v1" });
  const now = new Date();
  if (!seedState || new Date(seedState.anchor).getTime() < now.getTime() + 24 * 60 * 60 * 1000) {
    const anchor = new Date(now);
    anchor.setUTCDate(anchor.getUTCDate() + 2);
    anchor.setUTCHours(0, 0, 0, 0);
    seedState = { _id: "appointment-manual-test-v1", anchor, updatedAt: now };
    await metadata.replaceOne({ _id: seedState._id }, seedState, { upsert: true });
  }
  const anchor = new Date(seedState.anchor);

  const teacherProfiles = new Map();
  for (const definition of teacherDefinitions) {
    const user = users.get(definition.key);
    let teacher = await Teacher.findOne({ userId: user._id });
    if (!teacher) teacher = new Teacher({ userId: user._id, courses: [], availability: [] });
    for (const course of definition.courses) {
      if (!teacher.courses.some((c) => c.courseTitle === course.courseTitle && c.department === course.department)) {
        teacher.courses.push(course);
      }
    }
    for (const [dayOffset, hour] of definition.slots) {
      const from = makeDate(anchor, dayOffset, hour);
      const to = makeDate(anchor, dayOffset, hour + 1);
      if (!teacher.availability.some((slot) => slot.from.getTime() === from.getTime() && slot.to.getTime() === to.getTime())) {
        teacher.availability.push({ from, to, isBooked: false });
      }
    }
    await teacher.save();
    teacherProfiles.set(definition.key, teacher);
  }

  const appointments = [
    { student: "student2", teacher: "teacher1", courseTitle: "Calculus I", agenda: "Discuss calculus homework", day: 0, hour: 9, status: "Approved" },
    { student: "student1", teacher: "teacher2", courseTitle: "Data Structures", agenda: "Review linked lists and trees", day: 0, hour: 11, status: "Submitted" },
    { student: "student3", teacher: "teacher3", courseTitle: "English Literature", agenda: "Get feedback on a literature essay", day: 0, hour: 13, status: "Rejected" },
    { student: "student1", teacher: "teacher2", courseTitle: "Algorithms", agenda: "Prepare for the algorithms exam", day: 0, hour: 15, status: "Submitted" },
  ];

  for (const item of appointments) {
    const teacher = teacherProfiles.get(item.teacher);
    const start = makeDate(anchor, item.day, item.hour);
    const end = makeDate(anchor, item.day, item.hour + 1);
    const slot = teacher.availability.find((candidate) => candidate.from.getTime() === start.getTime() && candidate.to.getTime() === end.getTime());
    const filter = {
      studentUserId: users.get(item.student)._id,
      teacherUserId: users.get(item.teacher)._id,
      courseTitle: item.courseTitle,
      start,
      end,
    };
    const appointment = await Appointment.findOneAndUpdate(
      filter,
      { $setOnInsert: {
        ...filter,
        agenda: item.agenda,
        status: item.status,
        availabilitySlotId: slot._id,
        studentId: accountDefinitions.find((a) => a.key === item.student).studentId,
      } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    slot.isBooked = appointment.status !== "Rejected";
  }
  await Promise.all([...teacherProfiles.values()].map((teacher) => teacher.save()));

  const counts = {
    users: await User.countDocuments({ email: { $in: accountDefinitions.map((a) => a.email) } }),
    teachers: await Teacher.countDocuments({ userId: { $in: teacherDefinitions.map((a) => users.get(a.key)._id) } }),
    students: await Student.countDocuments({ userId: { $in: accountDefinitions.filter((a) => a.role === "student").map((a) => users.get(a.key)._id) } }),
    appointments: await Appointment.countDocuments({ studentUserId: { $in: accountDefinitions.filter((a) => a.role === "student").map((a) => users.get(a.key)._id) } }),
  };
  console.log(`Seeded local ${DB_NAME} additively (existing records were preserved).`);
  console.log(`Sample entities present: ${JSON.stringify(counts)}`);
  console.log(`Temporary credentials saved outside the project at: ${CREDENTIAL_FILE}`);
  console.log("Run scripts/start-local.ps1 to start the app against this local database.");
}

if (require.main === module) {
  seed()
    .catch((error) => {
      console.error(`Seed failed: ${error.message}`);
      process.exitCode = 1;
    })
    .finally(async () => {
      if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
}

module.exports = { seed, localDatabaseUri };

