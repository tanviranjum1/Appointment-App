import React from "react";
import { BrowserRouter, Routes, Route, Navigate, NavLink, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppBar, Box, Button, Stack, Toolbar, Typography, CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { logout } from "./actions/userActions";
import Register from "./pages/Register";
import Login from "./pages/Login";
import PlatformAdmin from "./pages/PlatformAdmin";
import UserEdit from "./pages/UserEdit";
import UserList from "./pages/UserList";
import UserCreate from "./pages/UserCreate";
import AddCourse from "./pages/AddCourse";
import AddAvailability from "./pages/AddAvailability";
import StudentSearch from "./pages/StudentSearch";
import AppointmentSubmit from "./pages/AppointmentSubmit";
import AppointmentWorkspace from "./pages/AppointmentWorkspace";
import Reports from "./pages/Reports";
import InstitutionSettings from "./pages/InstitutionSettings";
import {InstitutionProvider,useInstitution} from "./api/InstitutionContext";
import NotificationCenter,{NotificationBell} from "./pages/NotificationCenter";

const theme=createTheme({palette:{primary:{main:"#2457a7"},background:{default:"#f5f7fb"}},shape:{borderRadius:10}, typography:{fontFamily:"system-ui, sans-serif",button:{textTransform:"none",fontWeight:600}}});
function Guard({roles,children}) {
  const user=useSelector(s=>s.userLogin.userInfo);
  if(!user)return <Navigate to="/login" replace/>;
  return !roles||roles.includes(user.role)?children:<Navigate to="/" replace/>;
}
function Navigation(){
  const user=useSelector(s=>s.userLogin.userInfo);
  const dispatch=useDispatch();
  const location=useLocation();
  const {settings}=useInstitution();
  const links=user?[["/","Dashboard"],["/appointments","Appointments"],["/calendar","Calendar"],["/reports","Reports"],...(user.role==="teacher"?[["/add-availability","Availability"],["/add-courses","Courses"]]:user.role==="student"?[["/student-search","Find a teacher"]]:[["/users","Users"],["/settings","Settings"]])]:[["/login","Sign in"],["/register","Register"]];
  return <AppBar position="static" elevation={0}><Toolbar sx={{flexWrap:"wrap",gap:1,py:1}}>
    <Typography variant="h6" component={NavLink} to="/" sx={{color:"inherit",textDecoration:"none",flexGrow:1}}>{settings?.logoUrl&&<Box component="img" src={settings.logoUrl} alt="" referrerPolicy="no-referrer" sx={{width:32,height:32,objectFit:"contain",verticalAlign:"middle",mr:1}}/>}{settings?.name||"Campus Appointments"}</Typography>
    <Stack direction="row" spacing={1} alignItems="center">{user&&<Typography variant="body2">{user.name}</Typography>}<NotificationBell user={user}/>{user&&<Button color="inherit" onClick={()=>dispatch(logout())}>Sign out</Button>}</Stack>
  </Toolbar><Stack direction="row" sx={{px:2,pb:1,overflowX:"auto",gap:0.5}}>{links.map(([to,label])=><Button key={to} component={NavLink} to={to} color="inherit" sx={{whiteSpace:"nowrap",flexShrink:0,bgcolor:location.pathname===to?"rgba(255,255,255,.2)":"transparent"}}>{label}</Button>)}</Stack></AppBar>;
}
function App(){
  return <ThemeProvider theme={theme}><CssBaseline/><InstitutionProvider><BrowserRouter><Navigation/><Box component="main" sx={{maxWidth:1240,mx:"auto",p:{xs:2,md:4},minWidth:0}}>
  <Routes>
    <Route path="/platform" element={<PlatformAdmin/>}/>
    <Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/>
    <Route path="/" element={<Guard><AppointmentWorkspace dashboard/></Guard>}/>
    <Route path="/appointments" element={<Guard><AppointmentWorkspace/></Guard>}/>
    <Route path="/reports" element={<Guard><Reports/></Guard>}/>
    <Route path="/notifications" element={<Guard><NotificationCenter/></Guard>}/>
    <Route path="/calendar" element={<Guard><AppointmentWorkspace initialView="calendar"/></Guard>}/>
    <Route path="/student/appointments" element={<Navigate to="/appointments" replace/>}/>
    <Route path="/teacher/appointment/requests" element={<Navigate to="/appointments" replace/>}/>
    <Route path="/student-search" element={<Guard roles={["student"]}><StudentSearch/></Guard>}/>
    <Route path="/appointment/submit/:s_id" element={<Guard roles={["student"]}><AppointmentSubmit/></Guard>}/>
    <Route path="/add-availability" element={<Guard roles={["teacher"]}><AddAvailability/></Guard>}/>
    <Route path="/add-courses" element={<Guard roles={["teacher"]}><AddCourse/></Guard>}/>
    <Route path="/settings" element={<Guard roles={["admin"]}><InstitutionSettings/></Guard>}/>
    <Route path="/users" element={<Guard roles={["admin"]}><UserList/></Guard>}/>
    <Route path="/user/create" element={<Guard roles={["admin"]}><UserCreate/></Guard>}/>
    <Route path="/user/:id/edit" element={<Guard roles={["admin"]}><UserEdit/></Guard>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes></Box><Typography component="footer" variant="caption" align="center" sx={{display:"block",p:3,color:"text.secondary"}}>Campus Appointments · Teacher–student scheduling</Typography></BrowserRouter></InstitutionProvider></ThemeProvider>;
}
export default App;
