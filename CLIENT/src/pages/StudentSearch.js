import React,{useEffect,useMemo,useState} from "react";
import {useSelector} from "react-redux";
import {Link} from "react-router-dom";
import {Alert,Box,Button,Card,CardContent,Chip,CircularProgress,MenuItem,Stack,TextField,Typography} from "@mui/material";
import {api,errorMessage,dateLabel,timeLabel,dayKey} from "../api/appointmentApi";

export default function StudentSearch(){
  const user=useSelector(s=>s.userLogin.userInfo);
  const [teachers,setTeachers]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
  const [name,setName]=useState(""),[course,setCourse]=useState(""),[department,setDepartment]=useState(""),[date,setDate]=useState("");
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{let ignore=false;setLoading(true);setError("");api(user).post("/students/searchTeacher",{}).then(({data})=>{if(!ignore)setTeachers(data);}).catch(e=>{if(!ignore)setError(errorMessage(e));}).finally(()=>{if(!ignore)setLoading(false);});return()=>{ignore=true;};},[user,refresh]);
  const courses=useMemo(()=>[...new Set(teachers.flatMap(t=>(t.courses||[]).map(c=>c.courseTitle)))].sort(),[teachers]);
  const departments=useMemo(()=>[...new Set(teachers.flatMap(t=>(t.courses||[]).map(c=>c.department)))].sort(),[teachers]);
  const visible=teachers.filter(t=>t.userId?.name?.toLowerCase().includes(name.toLowerCase())&&(!course&&!department||(t.courses||[]).some(c=>(!course||c.courseTitle===course)&&(!department||c.department===department))));
  return <Stack spacing={2}><Box><Typography variant="h4" component="h1">Find a teacher</Typography><Typography color="text.secondary">Choose a teacher and an available time to request a meeting.</Typography></Box>
  <Card variant="outlined"><CardContent><Stack direction={{xs:"column",md:"row"}} spacing={1}>
    <TextField fullWidth label="Teacher name" value={name} onChange={e=>setName(e.target.value)}/>
    <TextField fullWidth select label="Department" value={department} onChange={e=>setDepartment(e.target.value)}><MenuItem value="">All departments</MenuItem>{departments.map(d=><MenuItem key={d} value={d}>{d}</MenuItem>)}</TextField>
    <TextField fullWidth select label="Course" value={course} onChange={e=>setCourse(e.target.value)}><MenuItem value="">All courses</MenuItem>{courses.map(c=><MenuItem key={c} value={c}>{c}</MenuItem>)}</TextField>
    <TextField fullWidth type="date" label="Date" InputLabelProps={{shrink:true}} value={date} onChange={e=>setDate(e.target.value)}/>
  </Stack><Stack direction="row" mt={1}><Button onClick={()=>{setName("");setCourse("");setDepartment("");setDate("");}}>Clear filters</Button><Button onClick={()=>setRefresh(v=>v+1)}>Refresh</Button></Stack></CardContent></Card>
  {error&&<Alert severity="error">{error}</Alert>}{loading?<CircularProgress/>:visible.length===0?<Alert severity="info">No matching teachers.</Alert>:visible.map(t=>{
    const matches=(t.courses||[]).filter(c=>(!course||c.courseTitle===course)&&(!department||c.department===department));
    const slots=(t.availability||[]).filter(s=>!s.isBooked&&new Date(s.from)>new Date()&&(!date||dayKey(new Date(s.from))===date)).sort((a,b)=>new Date(a.from)-new Date(b.from));
    return <Card key={t._id} variant="outlined"><CardContent><Typography variant="h6">{t.userId.name}</Typography><Stack direction="row" gap={0.5} flexWrap="wrap" my={1}>{matches.map(c=><Chip size="small" key={c._id} label={c.courseTitle+" · "+c.department}/>)}</Stack><Typography variant="subtitle2" mb={1}>Available times</Typography>{!slots.length||!matches.length?<Typography color="text.secondary">No matching bookable slots.</Typography>:<Stack direction="row" gap={1} flexWrap="wrap">{slots.map(s=><Button key={s._id} variant="outlined" component={Link} to={"/appointment/submit/"+s._id} state={{teacherName:t.userId.name,teacherUserId:t.userId,from:s.from,to:s.to,teacherCourse:[...new Set(matches.map(c=>c.courseTitle))]}}>{dateLabel(s.from)} · {timeLabel(s.from)} – {timeLabel(s.to)}</Button>)}</Stack>}</CardContent></Card>;
  })}</Stack>;
}
