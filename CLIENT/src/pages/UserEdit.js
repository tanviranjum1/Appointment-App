import React,{useEffect,useState} from "react";
import {useSelector} from "react-redux";
import {Link,useNavigate,useParams} from "react-router-dom";
import {Alert,Button,Card,CardContent,CircularProgress,FormControlLabel,Stack,Switch,TextField,Typography} from "@mui/material";
import {api,errorMessage} from "../api/appointmentApi";
export default function UserEdit(){
 const user=useSelector(s=>s.userLogin.userInfo),{id}=useParams(),navigate=useNavigate();
 const [form,setForm]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{let live=true;api(user).get("/users/"+id).then(({data})=>{if(live)setForm(data);}).catch(e=>{if(live)setError(errorMessage(e));});return()=>{live=false;};},[user,id]);
 const submit=async e=>{e.preventDefault();setBusy(true);setError("");try{await api(user).put("/users/"+id,{name:form.name,email:form.email,role:form.role,isRegistered:form.isRegistered});navigate("/users");}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
 if(!form)return error?<Alert severity="error">{error}</Alert>:<CircularProgress/>;
 if(form.role==="admin")return <Alert severity="info">Administrator accounts cannot be edited here.</Alert>;
 return <Card variant="outlined" sx={{maxWidth:600,mx:"auto"}}><CardContent><Stack component="form" spacing={2} onSubmit={submit}><Typography variant="h4">Edit account</Typography>{error&&<Alert severity="error">{error}</Alert>}<TextField required label="Name" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/><TextField required type="email" label="Email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))}/><TextField label="Role" value={form.role} InputProps={{readOnly:true}}/><FormControlLabel control={<Switch checked={Boolean(form.isRegistered)} onChange={e=>setForm(f=>({...f,isRegistered:e.target.checked}))}/>} label="Account approved"/><Typography color="text.secondary" variant="body2">Removing approval blocks access only when account approval is enforced. Appointment history is retained.</Typography><Stack direction="row" gap={1}><Button type="submit" disabled={busy} variant="contained">Save</Button><Button component={Link} to="/users">Back</Button></Stack></Stack></CardContent></Card>;
}
