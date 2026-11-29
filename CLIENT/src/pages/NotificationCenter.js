import React,{useCallback,useEffect,useState} from "react";
import {useSelector} from "react-redux";
import {Link} from "react-router-dom";
import {Alert,Badge,Button,Card,CardContent,Chip,CircularProgress,IconButton,Stack,Typography} from "@mui/material";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import {api,errorMessage,dateLabel,timeLabel} from "../api/appointmentApi";

export function NotificationBell({user}){
  const [count,setCount]=useState(null);
  useEffect(()=>{
    let disposed=false;
    setCount(null);
    if(!user)return;
    const refresh=()=>api(user).get("/notifications").then(({data})=>{if(!disposed)setCount(data.unread);}).catch(()=>{if(!disposed)setCount(null);});
    refresh();
    const timer=setInterval(refresh,30000);
    window.addEventListener("focus",refresh);
    window.addEventListener("appointment-notifications-read",refresh);
    return()=>{disposed=true;clearInterval(timer);window.removeEventListener("focus",refresh);window.removeEventListener("appointment-notifications-read",refresh);};
  },[user]);
  if(!user)return null;
  return <IconButton color="inherit" component={Link} to="/notifications" aria-label={count===null?"Notifications":"Notifications, "+count+" unread"}><Badge badgeContent={count||0} color="error" max={99}><NotificationsNoneIcon/></Badge></IconButton>;
}
export default function NotificationCenter(){
  const user=useSelector(s=>s.userLogin.userInfo);
  const [data,setData]=useState({items:[],unread:0,reminders:[]}),[loading,setLoading]=useState(true),[error,setError]=useState(""),[busy,setBusy]=useState(false),[unreadOnly,setUnreadOnly]=useState(false);
  const load=useCallback(async()=>{setError("");try{const {data:result}=await api(user).get("/notifications");setData(result);}catch(e){setError(errorMessage(e));}finally{setLoading(false);}},[user]);
  useEffect(()=>{load();const timer=setInterval(load,30000);return()=>clearInterval(timer);},[load]);
  const mark=async path=>{setBusy(true);setError("");try{await api(user).patch(path);await load();window.dispatchEvent(new Event("appointment-notifications-read"));}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  const visible=data.items.filter(n=>!unreadOnly||!n.readAt);
  return <Stack spacing={2}>
    <Stack direction={{xs:"column",sm:"row"}} alignItems={{sm:"center"}} justifyContent="space-between" gap={1}><Stack><Typography variant="h4" component="h1">Notifications</Typography><Typography color="text.secondary">Appointment updates and upcoming meetings.</Typography></Stack><Stack direction="row" gap={1}><Button onClick={load}>Refresh</Button><Button disabled={busy||!data.unread} onClick={()=>mark("/notifications/read-all")} variant="outlined">Mark all read</Button></Stack></Stack>
    {error&&<Alert severity="error">{error}</Alert>}
    {loading?<CircularProgress/>:<>
      <Typography variant="h6">Upcoming in the next 24 hours</Typography>
      {data.reminders.length?data.reminders.map(a=><Card key={a._id} variant="outlined"><CardContent><Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{sm:"center"}} gap={1}><Stack><Chip label="Confirmed meeting" color="success" size="small" sx={{alignSelf:"start"}}/><Typography variant="h6">{a.courseTitle}</Typography><Typography color="text.secondary">{dateLabel(a.start)} · {timeLabel(a.start)} – {timeLabel(a.end)}</Typography></Stack><Button component={Link} to={"/appointments?appointment="+a._id}>Open appointment</Button></Stack></CardContent></Card>):<Alert severity="info">No confirmed meetings in the next 24 hours.</Alert>}
      <Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h6">Recent activity ({data.unread} unread)</Typography><Button variant={unreadOnly?"contained":"outlined"} onClick={()=>setUnreadOnly(v=>!v)}>{unreadOnly?"Show all":"Unread only"}</Button></Stack>
      {visible.length===0?<Alert severity="info">No matching notifications.</Alert>:visible.map(n=><Card variant="outlined" key={n._id} sx={{borderLeft:!n.readAt?"4px solid":"1px solid",borderLeftColor:!n.readAt?"primary.main":"divider"}}><CardContent><Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{sm:"center"}} gap={1}><Stack><Typography fontWeight={n.readAt?400:700}>{n.title}</Typography><Typography>{n.courseTitle} · {dateLabel(n.appointmentStart)} {timeLabel(n.appointmentStart)}</Typography><Typography variant="caption" color="text.secondary">{dateLabel(n.createdAt)} {timeLabel(n.createdAt)}</Typography></Stack><Stack direction="row" gap={1}>{!n.readAt&&<Button disabled={busy} onClick={()=>mark("/notifications/"+n._id+"/read")}>Mark read</Button>}<Button component={Link} to={"/appointments?appointment="+n.appointmentId}>View</Button></Stack></Stack></CardContent></Card>)}
      <Typography variant="caption" color="text.secondary">Showing the most recent 50 activity notifications. Reminders appear while using the app; no email or push messages are sent.</Typography>
    </>}
  </Stack>;
}
