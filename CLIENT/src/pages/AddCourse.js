import React,{useCallback,useEffect,useState} from "react";
import {useSelector} from "react-redux";
import {Alert,Button,Card,CardContent,Stack,TextField,Typography,CircularProgress} from "@mui/material";
import {api,errorMessage} from "../api/appointmentApi";
export default function AddCourse(){
  const user=useSelector(s=>s.userLogin.userInfo);
  const [courses,setCourses]=useState([]),[courseTitle,setCourseTitle]=useState(""),[department,setDepartment]=useState("");
  const [error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
  const reload=useCallback(async()=>{setLoading(true);try{const {data}=await api(user).get("/teachers/profile/me");setCourses(data?.courses||[]);}catch(e){setError(errorMessage(e));}finally{setLoading(false);}},[user]);
  useEffect(()=>{reload();},[reload]);
  const change=async(fn,message)=>{setBusy(true);setError("");setNotice("");try{await fn();setNotice(message);await reload();return true;}catch(e){setError(errorMessage(e));return false;}finally{setBusy(false);}};
  const submit=async e=>{e.preventDefault();if(!courseTitle.trim()||!department.trim())return;if(await change(()=>api(user).put("/teachers/profile/course",{courseTitle:courseTitle.trim(),department:department.trim()}),"Course added.")){setCourseTitle("");setDepartment("");}};
  return <Stack spacing={2}><Typography variant="h4" component="h1">Manage courses</Typography><Typography color="text.secondary">Students can find you by your published courses and department.</Typography>{error&&<Alert severity="error">{error}</Alert>}{notice&&<Alert severity="success">{notice}</Alert>}
  <Card variant="outlined"><CardContent><Stack component="form" spacing={2} onSubmit={submit}><Typography variant="h6">Add a course</Typography><TextField required label="Course title" value={courseTitle} onChange={e=>setCourseTitle(e.target.value)}/><TextField required label="Department" value={department} onChange={e=>setDepartment(e.target.value)}/><Button variant="contained" type="submit" disabled={busy||!courseTitle.trim()||!department.trim()} sx={{alignSelf:"start"}}>Add course</Button></Stack></CardContent></Card>
  <Typography variant="h6">Published courses</Typography>{loading?<CircularProgress/>:courses.length===0?<Alert severity="info">No courses published yet.</Alert>:courses.map(c=><Card key={c._id} variant="outlined"><CardContent><Stack direction="row" justifyContent="space-between" alignItems="center"><Stack><Typography>{c.courseTitle}</Typography><Typography color="text.secondary">{c.department}</Typography></Stack><Button color="error" disabled={busy} onClick={()=>{if(window.confirm("Remove this course from future bookings?"))change(()=>api(user).delete("/teachers/profile/course/"+c._id),"Course removed.");}}>Remove</Button></Stack></CardContent></Card>)}</Stack>;
}
