import React,{useCallback,useEffect,useState} from "react";
import {useSelector} from "react-redux";
import {Alert,Button,Card,CardContent,Chip,Stack,TextField,Typography,CircularProgress} from "@mui/material";
import {api,errorMessage,dateLabel,timeLabel,dayKey} from "../api/appointmentApi";
export default function AddAvailability(){
  const user=useSelector(s=>s.userLogin.userInfo);
  const [slots,setSlots]=useState([]),[date,setDate]=useState(dayKey(new Date())),[from,setFrom]=useState("09:00"),[to,setTo]=useState("09:30");
  const [error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
  const reload=useCallback(async()=>{setLoading(true);try{const {data}=await api(user).get("/teachers/profile/me");setSlots(data?.availability||[]);}catch(e){setError(errorMessage(e));}finally{setLoading(false);}},[user]);
  useEffect(()=>{reload();},[reload]);
  const submit=async e=>{e.preventDefault();setError("");setNotice("");const start=new Date(date+"T"+from),end=new Date(date+"T"+to);if(!Number.isFinite(+start)||!Number.isFinite(+end)||start<=new Date()||end<=start){setError("Choose a future start and a later end time.");return;}setBusy(true);try{await api(user).put("/teachers/profile/availability",{from:start.toISOString(),to:end.toISOString()});setNotice("Availability added.");await reload();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  const remove=async id=>{if(!window.confirm("Remove this free slot?"))return;setBusy(true);setError("");setNotice("");try{await api(user).delete("/teachers/profile/availability/"+id);setNotice("Slot removed.");await reload();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <Stack spacing={2}><Typography variant="h4" component="h1">Manage availability</Typography><Typography color="text.secondary">Publish meeting times students can request. Times follow your device's time zone.</Typography>
  {error&&<Alert severity="error">{error}</Alert>}{notice&&<Alert severity="success">{notice}</Alert>}
  <Card variant="outlined"><CardContent><Stack component="form" spacing={2} onSubmit={submit}><Typography variant="h6">Add a free slot</Typography><Stack direction={{xs:"column",sm:"row"}} spacing={1}>
  <TextField required fullWidth type="date" label="Date" InputLabelProps={{shrink:true}} inputProps={{min:dayKey(new Date())}} value={date} onChange={e=>setDate(e.target.value)}/>
  <TextField required fullWidth type="time" label="From" InputLabelProps={{shrink:true}} value={from} onChange={e=>setFrom(e.target.value)}/><TextField required fullWidth type="time" label="To" InputLabelProps={{shrink:true}} value={to} onChange={e=>setTo(e.target.value)}/></Stack><Button type="submit" variant="contained" disabled={busy} sx={{alignSelf:"start"}}>Add slot</Button></Stack></CardContent></Card>
  <Typography variant="h6">Published slots</Typography>{loading?<CircularProgress/>:slots.length===0?<Alert severity="info">No availability yet. Add your first slot above.</Alert>:[...slots].sort((a,b)=>new Date(a.from)-new Date(b.from)).map(s=><Card key={s._id} variant="outlined"><CardContent><Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{sm:"center"}} gap={1}><Stack><Typography>{dateLabel(s.from)}</Typography><Typography color="text.secondary">{timeLabel(s.from)} – {timeLabel(s.to)}</Typography></Stack><Stack direction="row" gap={1} alignItems="center"><Chip color={s.isBooked?"warning":new Date(s.to)<new Date()?"default":"success"} label={s.isBooked?"Reserved":new Date(s.to)<new Date()?"Past":"Available"}/><Button color="error" disabled={s.isBooked||busy} onClick={()=>remove(s._id)}>Remove</Button></Stack></Stack></CardContent></Card>)}</Stack>;
}
