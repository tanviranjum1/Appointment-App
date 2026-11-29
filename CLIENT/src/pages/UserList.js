import React,{useCallback,useEffect,useState} from "react";
import {useSelector} from "react-redux";
import {Link} from "react-router-dom";
import {Alert,Button,Card,CardContent,Chip,CircularProgress,MenuItem,Stack,TextField,Typography} from "@mui/material";
import {api,errorMessage} from "../api/appointmentApi";
import {useInstitution} from "../api/InstitutionContext";
export default function UserList(){
 const user=useSelector(s=>s.userLogin.userInfo),{settings}=useInstitution();
 const [users,setUsers]=useState([]),[role,setRole]=useState(""),[query,setQuery]=useState(""),[status,setStatus]=useState(""),[loading,setLoading]=useState(true),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{setLoading(true);setError("");try{const {data}=await api(user).post("/users/list",{role:""});setUsers(data);}catch(e){setError(errorMessage(e));}finally{setLoading(false);}},[user]);
 useEffect(()=>{load();},[load]);
 const approve=async id=>{setBusy(true);setError("");try{await api(user).patch("/users/admin-registeruser",{id});await load();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
 const visible=users.filter(u=>(!role||u.role===role)&&(!status||(status==="approved"?u.isRegistered||u.role==="admin":!u.isRegistered&&u.role!=="admin"))&&[u.name,u.email].join(" ").toLowerCase().includes(query.toLowerCase()));
 return <Stack spacing={2}><Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" gap={1}><Typography variant="h4" component="h1">User management</Typography><Button component={Link} to="/user/create" variant="contained">Create user</Button></Stack>
 <Alert severity={settings?.requireAccountApproval?"success":"info"}>{settings?.requireAccountApproval?"Account approval is enforced.":"Account approval is optional. Enable enforcement in institution settings."}</Alert>{error&&<Alert severity="error">{error}</Alert>}
 <Stack direction={{xs:"column",sm:"row"}} gap={1}><TextField fullWidth label="Search name or email" value={query} onChange={e=>setQuery(e.target.value)}/><TextField select fullWidth label="Role" value={role} onChange={e=>setRole(e.target.value)}>{["","admin","teacher","student"].map(r=><MenuItem key={r} value={r}>{r||"All roles"}</MenuItem>)}</TextField><TextField select fullWidth label="Approval" value={status} onChange={e=>setStatus(e.target.value)}><MenuItem value="">All accounts</MenuItem><MenuItem value="approved">Approved</MenuItem><MenuItem value="pending">Awaiting approval</MenuItem></TextField></Stack>
 {loading?<CircularProgress/>:visible.length===0?<Alert severity="info">No matching users.</Alert>:visible.map(u=><Card key={u._id} variant="outlined"><CardContent><Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" gap={1} alignItems={{sm:"center"}}><Stack><Typography variant="h6">{u.name}</Typography><Typography color="text.secondary">{u.email} · {u.role}</Typography></Stack><Stack direction="row" gap={1} flexWrap="wrap" alignItems="center"><Chip size="small" label={u.isRegistered||u.role==="admin"?"Approved":"Unapproved"} color={u.isRegistered||u.role==="admin"?"success":"warning"}/>{u.role!=="admin"&&<><Button component={Link} to={"/user/"+u._id+"/edit"}>Edit</Button>{!u.isRegistered&&<Button disabled={busy} onClick={()=>approve(u._id)} variant="contained">Approve</Button>}</>}</Stack></Stack></CardContent></Card>)}</Stack>;
}
