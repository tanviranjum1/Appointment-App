import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Alert, Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Stack, TextField, Typography, CircularProgress } from "@mui/material";
import { api, errorMessage, dateLabel, timeLabel, dayKey, statusLabel } from "../api/appointmentApi";

import RescheduleDialog from "./RescheduleDialog";
import MeetingNotesDialog from "./MeetingNotesDialog";
import {calendarEligible,googleCalendarUrl,downloadCalendar} from "../utils/calendarExport";

const statuses = ["Submitted","Approved","Rejected","Cancelled","Completed","No-show"];
const colors = { Submitted: "warning", Approved: "success", Rejected: "error", Cancelled: "default", Completed: "info", "No-show": "error" };
const active = a => ["Submitted","Approved"].includes(a.status);
const now = () => new Date();
const monthStart = d => new Date(d.getFullYear(), d.getMonth(), 1);
const addDays = (d,n) => new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const peer = (a,role) => role === "teacher" ? a.studentUserId?.name : role === "student" ? a.teacherUserId?.name : [a.studentUserId?.name,a.teacherUserId?.name].filter(Boolean).join(" / ");

function actions(a,role) {
  if (role === "student") return active(a) && new Date(a.start)>now() ? ["Cancelled"] : [];
  if (role !== "teacher") return [];
  if (a.status === "Submitted") return new Date(a.start)>now() ? ["Approved","Rejected"] : ["Rejected"];
  if (a.status === "Approved") return new Date(a.end)<=now() ? ["Completed","No-show","Cancelled"] : ["Cancelled"];
  return [];
}
const verbs = { Approved:"Approve", Rejected:"Reject", Cancelled:"Cancel appointment", Completed:"Mark completed", "No-show":"Mark no-show" };

function Calendar({ items, onSelect }) {
  const [cursor,setCursor] = useState(now);
  const [mode,setMode] = useState("month");
  const [selected,setSelected] = useState(dayKey(now()));
  const start = mode === "month" ? addDays(monthStart(cursor), -monthStart(cursor).getDay()) : addDays(cursor,-cursor.getDay());
  const days = Array.from({length:mode==="month"?42:7},(_,i)=>addDays(start,i));
  const move = delta => {const next=mode==="month"?new Date(cursor.getFullYear(),cursor.getMonth()+delta,1):addDays(cursor,delta*7);setCursor(next);setSelected(dayKey(next));};
  const selectedItems=items.filter(a=>dayKey(new Date(a.start))===selected);
  return <Card variant="outlined"><CardContent>
    <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" gap={1} mb={2}>
      <Typography variant="h6">{mode==="month"?cursor.toLocaleDateString(undefined,{month:"long",year:"numeric"}):dateLabel(days[0])+" – "+dateLabel(days[6])}</Typography>
      <Stack direction="row" flexWrap="wrap" gap={0.5}>
        <Button aria-label="Previous period" onClick={()=>move(-1)}>‹</Button>
        <Button onClick={()=>{setCursor(now());setSelected(dayKey(now()));}}>Today</Button>
        <Button aria-label="Next period" onClick={()=>move(1)}>›</Button>
        <Button variant={mode==="month"?"contained":"outlined"} onClick={()=>setMode("month")}>Month</Button>
        <Button variant={mode==="week"?"contained":"outlined"} onClick={()=>setMode("week")}>Week</Button>
      </Stack>
    </Stack>
    <Box sx={{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:0.5}}>
      {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><Typography key={d} align="center" variant="caption" color="text.secondary">{d}</Typography>)}
      {days.map(d=>{const key=dayKey(d), events=items.filter(a=>dayKey(new Date(a.start))===key);return <Button key={key} aria-pressed={selected===key} aria-label={dateLabel(d)+", "+events.length+" appointments"} onClick={()=>{setSelected(key);setCursor(d);}} variant={selected===key?"contained":"outlined"} sx={{minWidth:0,p:{xs:0.4,sm:1},minHeight:{xs:52,sm:75},display:"flex",flexDirection:"column",justifyContent:"flex-start",opacity:mode==="month"&&d.getMonth()!==cursor.getMonth()?0.55:1}}>
        <span>{d.getDate()}</span>{events.length>0&&<Typography variant="caption" sx={{fontSize:{xs:"0.65rem",sm:"0.75rem"}}}>{events.length} <Box component="span" sx={{display:{xs:"none",sm:"inline"}}}>appt.</Box></Typography>}
      </Button>;})}
    </Box>
    <Typography variant="subtitle1" mt={2} mb={1}>Appointments on {dateLabel(new Date(selected+"T12:00:00"))}</Typography>
    {selectedItems.length===0?<Typography color="text.secondary">No appointments on this date.</Typography>:selectedItems.map(a=><Button fullWidth key={a._id} onClick={()=>onSelect(a)} sx={{justifyContent:"space-between",textAlign:"left",textTransform:"none"}}><span>{timeLabel(a.start)} · {a.courseTitle}</span><Chip size="small" label={statusLabel(a.status)} color={colors[a.status]||"default"}/></Button>)}
  </CardContent></Card>;
}

export default function AppointmentWorkspace({ initialView="list", dashboard=false }) {
  const user=useSelector(s=>s.userLogin.userInfo);
  const location=useLocation();
  const [items,setItems]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState(location.state?.notice||"");
  useEffect(()=>{if(location.state?.notice)setNotice(location.state.notice);},[location.state]);
  const [filter,setFilter]=useState("All");
  const [query,setQuery]=useState("");
  const [view,setView]=useState(initialView);
  const [detail,setDetail]=useState(null);
  const [reschedule,setReschedule]=useState(null);
  const [notes,setNotes]=useState(null);
  const [openedLink,setOpenedLink]=useState("");
  const [period,setPeriod]=useState("All dates");
  const [pending,setPending]=useState("");
  const [busy,setBusy]=useState(false);
  const reload=useCallback(async()=>{if(!user)return;setLoading(true);setError("");try{const {data}=await api(user).get("/appointments");setItems(data);}catch(e){setError(errorMessage(e));}finally{setLoading(false);}},[user]);
  useEffect(()=>{reload();},[reload]);
  useEffect(()=>{setView(initialView);},[initialView]);
  const filtered=useMemo(()=>items.filter(a=>(period==="All dates"||(period==="Upcoming"?new Date(a.start)>now():period==="Today"?dayKey(new Date(a.start))===dayKey(now()):new Date(a.end)<=now()))&&(filter==="All"||a.status===filter)&&[a.agenda,a.courseTitle,peer(a,user?.role)].join(" ").toLowerCase().includes(query.toLowerCase())),[items,filter,query,user,period]);
  useEffect(()=>{const id=new URLSearchParams(location.search).get("appointment");if(!id||loading||openedLink===location.key)return;const match=items.find(a=>a._id===id);if(match){setDetail(match);setOpenedLink(location.key);}else if(!error){setOpenedLink(location.key);setError("Appointment is unavailable.");}},[location.search,location.key,items,loading,openedLink,error]);
  if(!user)return <Navigate to="/login" replace/>;
  const upcoming=items.filter(a=>active(a)&&new Date(a.start)>now());
  const soon=upcoming.filter(a=>a.status==="Approved"&&new Date(a.start)<=new Date(Date.now()+86400000));
  const needsReview=items.filter(a=>a.status==="Approved"&&new Date(a.end)<=now());
  const change=async()=>{setBusy(true);setError("");setNotice("");try{await api(user).patch("/appointments/"+detail._id,{status:pending});setDetail(null);setPending("");setNotice("Appointment updated.");await reload();}catch(e){setError(errorMessage(e));setDetail(null);setPending("");await reload();setError(errorMessage(e));}finally{setBusy(false);}};
  const metrics=[["Upcoming",upcoming.length],["Pending",items.filter(a=>a.status==="Submitted").length],["Approved",items.filter(a=>a.status==="Approved").length],["Completed",items.filter(a=>a.status==="Completed").length]];
  return <Stack spacing={2}>
    <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{sm:"center"}} gap={1}>
      <Box><Typography variant="overline" color="primary">{user.role} workspace</Typography><Typography variant="h4" component="h1">{dashboard?"Welcome, "+user.name:"Appointments"}</Typography><Typography color="text.secondary">Track meetings, requests and your schedule in one place. Times shown in your device's time zone.</Typography></Box>
      <Stack direction="row" gap={1} flexWrap="wrap">{user.role==="student"&&<Button component={Link} to="/student-search" variant="contained">Book appointment</Button>}{user.role==="teacher"&&<Button component={Link} to="/add-availability" variant="contained">Add availability</Button>}<Button onClick={reload} disabled={loading}>Refresh</Button>{user.role!=="admin"&&<Button disabled={loading||!items.some(a=>calendarEligible(a))} onClick={()=>downloadCalendar(items)}>Export confirmed calendar (.ics)</Button>}</Stack>
    </Stack>
    <Grid container spacing={1}>{metrics.map(([label,value])=><Grid key={label} item xs={6} md={3}><Card variant="outlined"><CardContent><Typography color="text.secondary">{label}</Typography><Typography variant="h4">{loading?"–":value}</Typography></CardContent></Card></Grid>)}</Grid>
    {dashboard&&!loading&&soon.length>0&&<Card variant="outlined"><CardContent><Typography variant="h6">Upcoming confirmed meetings · next 24 hours</Typography>{soon.map(a=><Button key={a._id} fullWidth onClick={()=>setDetail(a)} sx={{justifyContent:"flex-start",textAlign:"left"}}>{dateLabel(a.start)} · {timeLabel(a.start)} · {a.courseTitle}</Button>)}</CardContent></Card>}
    {dashboard&&user.role==="teacher"&&!loading&&needsReview.length>0&&<Alert severity="warning" action={<Button onClick={()=>{setFilter("Approved");setPeriod("Past");setView("list");}}>Review</Button>}>{needsReview.length} past confirmed meeting(s) need an outcome.</Alert>}
    {error&&<Alert severity="error">{error}</Alert>}{notice&&<Alert severity="success" onClose={()=>setNotice("")}>{notice}</Alert>}
    <Stack direction={{xs:"column",sm:"row"}} gap={1}><TextField size="small" label="Search appointments" value={query} onChange={e=>setQuery(e.target.value)} fullWidth/><TextField select size="small" label="Status" value={filter} onChange={e=>setFilter(e.target.value)} sx={{minWidth:150}}>{["All",...statuses].map(s=><MenuItem key={s} value={s}>{statusLabel(s)}</MenuItem>)}</TextField><TextField select size="small" label="Date range" value={period} onChange={e=>setPeriod(e.target.value)} sx={{minWidth:145}}>{["All dates","Upcoming","Today","Past"].map(s=><MenuItem key={s} value={s}>{s}</MenuItem>)}</TextField><Stack direction="row" gap={1}><Button variant={view==="list"?"contained":"outlined"} onClick={()=>setView("list")}>List</Button><Button variant={view==="calendar"?"contained":"outlined"} onClick={()=>setView("calendar")}>Calendar</Button></Stack></Stack>
    {loading?<Box textAlign="center" p={3}><CircularProgress/></Box>:view==="calendar"?<Calendar items={filtered} onSelect={setDetail}/>:filtered.length===0?<Card variant="outlined"><CardContent><Typography variant="h6">No matching appointments</Typography><Typography color="text.secondary">Try another filter or book a new appointment.</Typography></CardContent></Card>:filtered.map(a=><Card variant="outlined" key={a._id}><CardContent><Stack direction={{xs:"column",sm:"row"}} alignItems={{sm:"center"}} justifyContent="space-between" gap={1}><Box sx={{minWidth:0,overflowWrap:"anywhere"}}><Typography variant="h6">{a.courseTitle}</Typography><Typography>{peer(a,user.role)||"Unknown participant"} · {dateLabel(a.start)}</Typography><Typography color="text.secondary">{timeLabel(a.start)} – {timeLabel(a.end)} · {Math.round((new Date(a.end)-new Date(a.start))/60000)} min</Typography><Typography color="text.secondary" noWrap sx={{maxWidth:{xs:240,sm:420}}}>{a.agenda}</Typography></Box><Stack direction="row" alignItems="center" gap={1}><Chip label={statusLabel(a.status)} color={colors[a.status]||"default"}/><Button onClick={()=>setDetail(a)}>Details</Button></Stack></Stack></CardContent></Card>)}
    <Dialog open={Boolean(detail)} onClose={()=>{if(!busy){setDetail(null);setPending("");}}} fullWidth maxWidth="sm"><DialogTitle>Appointment details</DialogTitle>{detail&&<DialogContent dividers><Stack spacing={1}><Chip sx={{alignSelf:"start"}} label={statusLabel(detail.status)} color={colors[detail.status]||"default"}/><Typography variant="h6">{detail.courseTitle}</Typography><Typography>{peer(detail,user.role)||"Unknown participant"}</Typography><Typography>{dateLabel(detail.start)} · {timeLabel(detail.start)} – {timeLabel(detail.end)}</Typography><Typography sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{detail.agenda}</Typography>{user.role!=="admin"&&calendarEligible(detail)&&<><Stack direction="row" flexWrap="wrap" gap={1}><Button variant="outlined" component="a" href={googleCalendarUrl(detail)} target="_blank" rel="noopener noreferrer">Add to Google Calendar</Button><Button variant="outlined" onClick={()=>downloadCalendar([detail],"appointment-"+detail._id+".ics")}>Download .ics</Button></Stack><Typography variant="caption" color="text.secondary">Calendar copies contain only a generic title and the time. If the appointment changes, update your external calendar manually.</Typography></>}{detail.status==="Completed"&&<><Typography variant="subtitle2">Shared meeting summary</Typography><Typography sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{detail.meetingSummary||"No summary yet."}</Typography><Typography variant="subtitle2">Follow-up actions</Typography><Typography sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{detail.followUp||"No follow-up recorded."}</Typography></>}<Typography variant="subtitle2" mt={1}>Activity</Typography>{detail.history?.length?detail.history.map((h,i)=><Typography key={i} variant="body2">{h.action||statusLabel(h.status)} · {dateLabel(h.at)} {timeLabel(h.at)}{h.previousStart&&<> — {dateLabel(h.previousStart)} {timeLabel(h.previousStart)} → {dateLabel(h.newStart)} {timeLabel(h.newStart)}</>}</Typography>):<Typography variant="body2" color="text.secondary">Created {dateLabel(detail.createdAt)} · Earlier history unavailable</Typography>}{pending&&<Alert severity="warning">Confirm: {verbs[pending]}?</Alert>}</Stack></DialogContent>}<DialogActions sx={{flexWrap:"wrap"}}>{pending?<><Button disabled={busy} onClick={()=>setPending("")}>Back</Button><Button disabled={busy} variant="contained" onClick={change}>Confirm</Button></>:<><Button onClick={()=>setDetail(null)}>Close</Button>{detail&&user.role==="teacher"&&detail.status==="Completed"&&<Button onClick={()=>{setNotes(detail);setDetail(null);}}>Edit meeting notes</Button>}{detail&&user.role==="student"&&active(detail)&&new Date(detail.start)>now()&&detail.slotId&&<Button onClick={()=>{setReschedule(detail);setDetail(null);}} variant="outlined">Reschedule</Button>}{detail&&actions(detail,user.role).map(s=><Button key={s} onClick={()=>setPending(s)} variant="outlined">{verbs[s]}</Button>)}</>}</DialogActions></Dialog>
    {notes&&<MeetingNotesDialog item={notes} user={user} onClose={()=>setNotes(null)} onSaved={()=>{setNotes(null);setNotice("Meeting notes saved.");reload();}}/>}
    {reschedule&&<RescheduleDialog item={reschedule} user={user} onClose={()=>setReschedule(null)} onSaved={data=>{setReschedule(null);setNotice(data.status==="Approved"?"New appointment time confirmed.":"New time requested. Waiting for teacher approval.");reload();}}/>}
  </Stack>;
}
