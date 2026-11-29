import React,{useState} from "react";
import {useSelector} from "react-redux";
import {Link,useLocation,useNavigate,useParams} from "react-router-dom";
import {Alert,Button,Card,CardContent,MenuItem,Stack,TextField,Typography} from "@mui/material";
import {useInstitution} from "../api/InstitutionContext";
import {api,errorMessage,dateLabel,timeLabel} from "../api/appointmentApi";
export default function AppointmentSubmit(){
  const {state:slot}=useLocation(),{s_id}=useParams(),navigate=useNavigate();
  const user=useSelector(s=>s.userLogin.userInfo);
  const {settings}=useInstitution();
  const [agenda,setAgenda]=useState(""),[course,setCourse]=useState(slot?.teacherCourse?.[0]||""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  if(!slot?.teacherUserId?._id)return <Alert severity="info" action={<Button component={Link} to="/student-search">Find a slot</Button>}>Choose an available slot first.</Alert>;
  const submit=async e=>{e.preventDefault();setError("");setBusy(true);try{const {data}=await api(user).post("/appointments",{slotId:s_id,teacherUserId:slot.teacherUserId._id,agenda:agenda.trim(),courseTitle:course});navigate("/appointments",{replace:true,state:{notice:data.status==="Approved"?"Appointment confirmed.":"Appointment requested successfully. Track its status here."}});}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <Card variant="outlined" sx={{maxWidth:680,mx:"auto"}}><CardContent><Stack spacing={2} component="form" onSubmit={submit}>
  <Typography variant="h4" component="h1">Request appointment</Typography><Typography color="text.secondary">Review the selected slot and tell the teacher what you want to discuss.</Typography>
  <Alert severity="info">{slot.teacherName} · {dateLabel(slot.from)} · {timeLabel(slot.from)} – {timeLabel(slot.to)}</Alert>
  {error&&<Alert severity="error">{error}</Alert>}
  <TextField select required label="Course" value={course} onChange={e=>setCourse(e.target.value)}>{(slot.teacherCourse||[]).map(c=><MenuItem key={c} value={c}>{c}</MenuItem>)}</TextField>
  <TextField required multiline minRows={4} label="Meeting agenda" placeholder="What would you like to discuss?" value={agenda} onChange={e=>setAgenda(e.target.value)} inputProps={{maxLength:1000}} helperText={agenda.length+"/1000"}/>
  <Typography variant="body2" color="text.secondary">{settings?.requireTeacherApproval===false?"Your appointment will be confirmed immediately if the slot is available.":"Your request will be pending until the teacher approves it."}</Typography>
  <Stack direction="row" spacing={1}><Button type="submit" variant="contained" disabled={busy||!agenda.trim()||!course}>{busy?"Submitting…":"Submit request"}</Button><Button component={Link} to="/student-search" disabled={busy}>Choose another slot</Button></Stack>
  </Stack></CardContent></Card>;
}
