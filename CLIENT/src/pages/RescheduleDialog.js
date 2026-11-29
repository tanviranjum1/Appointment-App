import React,{useEffect,useState} from "react";
import {Alert,Button,Dialog,DialogActions,DialogContent,DialogTitle,MenuItem,Stack,TextField,Typography,CircularProgress} from "@mui/material";
import {useInstitution} from "../api/InstitutionContext";
import {api,errorMessage,dateLabel,timeLabel} from "../api/appointmentApi";
export default function RescheduleDialog({item,user,onClose,onSaved}){
  const {settings}=useInstitution();
  const [slots,setSlots]=useState([]),[selected,setSelected]=useState(""),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState("");
  useEffect(()=>{let ignore=false;setLoading(true);api(user).get("/appointments/"+item._id+"/reschedule-slots").then(({data})=>{if(!ignore)setSlots(data);}).catch(e=>{if(!ignore)setError(errorMessage(e));}).finally(()=>{if(!ignore)setLoading(false);});return()=>{ignore=true;};},[item._id,user]);
  const submit=async()=>{setBusy(true);setError("");try{const {data}=await api(user).patch("/appointments/"+item._id+"/reschedule",{slotId:selected});onSaved(data);}catch(e){setError(errorMessage(e));setSelected("");try{const {data}=await api(user).get("/appointments/"+item._id+"/reschedule-slots");setSlots(data);}catch{} }finally{setBusy(false);}};
  return <Dialog open onClose={()=>{if(!busy)onClose();}} fullWidth maxWidth="sm"><DialogTitle>Request a new time</DialogTitle><DialogContent dividers><Stack spacing={2}>
    <Typography>Current: {dateLabel(item.start)} · {timeLabel(item.start)} – {timeLabel(item.end)}</Typography>
    <Alert severity="info">{settings?.requireTeacherApproval===false?"Your new time will be confirmed if available.":"Your appointment will keep its history but return to Pending for teacher approval."} Your original slot will be released only if the new booking succeeds.</Alert>
    {error&&<Alert severity="error">{error}</Alert>}
    {loading?<CircularProgress/>:slots.length===0?<Alert severity="warning">No alternative slots are available. Keep your current appointment or check again later.</Alert>:<TextField select fullWidth label="New available time" value={selected} onChange={e=>setSelected(e.target.value)}>{slots.map(s=><MenuItem key={s._id} value={s._id}>{dateLabel(s.from)} · {timeLabel(s.from)} – {timeLabel(s.to)}</MenuItem>)}</TextField>}
    </Stack></DialogContent><DialogActions><Button disabled={busy} onClick={onClose}>Keep current time</Button><Button disabled={busy||!selected||loading} onClick={submit} variant="contained">{busy?"Saving…":"Request new time"}</Button></DialogActions></Dialog>;
}
