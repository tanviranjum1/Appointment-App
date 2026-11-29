import React,{useState} from "react";
import axios from "axios";
import {institutionHeaders,selectedInstitution} from "../api/tenant";
import {useDispatch,useSelector} from "react-redux";
import {Link,Navigate,useNavigate} from "react-router-dom";
import {Alert,Button,Card,CardContent,MenuItem,Stack,TextField,Typography} from "@mui/material";
import {USER_LOGIN_SUCCESS} from "../constants/userConstant";
import {useInstitution} from "../api/InstitutionContext";
import {api,errorMessage} from "../api/appointmentApi";
export default function Register({admin=false}){
  const user=useSelector(s=>s.userLogin.userInfo),dispatch=useDispatch(),navigate=useNavigate();
  const {settings}=useInstitution();
  const [pending,setPending]=useState(false);
  const [form,setForm]=useState({name:"",email:"",role:"student",password:"",confirm:"",studentId:"",department:""}),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const bind=name=>({value:form[name],onChange:e=>setForm(f=>({...f,[name]:e.target.value}))});
  if(user&&!admin)return <Navigate to="/" replace/>;
  const submit=async e=>{e.preventDefault();setError("");if(form.password!==form.confirm){setError("Passwords do not match.");return;}setBusy(true);try{
    const {confirm,...payload}=form;
    const {data}=admin?await api(user).post("/users/admin-create",payload):await axios.post((process.env.REACT_APP_BACKEND_URL||"http://localhost:9291/api")+"/users",payload,{headers:institutionHeaders()});
    if(admin){navigate("/users");}else if(data.pendingApproval){setPending(true);}else{localStorage.setItem("userInfo",JSON.stringify(data));dispatch({type:USER_LOGIN_SUCCESS,payload:data});navigate("/");}
  }catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  if(pending)return <Card variant="outlined" sx={{maxWidth:520,mx:"auto"}}><CardContent><Stack spacing={2}><Typography variant="h5">Registration submitted</Typography><Alert severity="success">Your account is awaiting administrator approval. You can sign in after approval.</Alert><Button component={Link} to="/login">Back to sign in</Button></Stack></CardContent></Card>;
  return <Card variant="outlined" sx={{maxWidth:520,mx:"auto",mt:2}}><CardContent><Stack component="form" spacing={2} onSubmit={submit}>
  <Typography variant="h4" component="h1">{admin?"Create user":"Create an account"}</Typography>{!admin&&<Typography color="text.secondary">Institution: {selectedInstitution()}</Typography>}{error&&<Alert severity="error">{error}</Alert>}{!admin&&settings?.requireAccountApproval&&<Alert severity="info">An administrator must approve your account before you can sign in.</Alert>}
  <TextField required label="Full name" {...bind("name")}/><TextField required type="email" label="Email" {...bind("email")}/><TextField select label="Role" {...bind("role")}><MenuItem value="student">Student</MenuItem><MenuItem value="teacher">Teacher</MenuItem></TextField>
  {form.role==="student"&&<><TextField required label="Student ID" {...bind("studentId")}/><TextField required label="Department" {...bind("department")}/></>}
  <TextField required type="password" autoComplete="new-password" label="Password" inputProps={{minLength:8}} {...bind("password")}/><TextField required type="password" autoComplete="new-password" label="Confirm password" {...bind("confirm")}/><Button type="submit" variant="contained" disabled={busy}>{busy?"Creating…":admin?"Create user":"Register"}</Button><Button component={Link} to={admin?"/users":"/login"}>{admin?"Back to users":"Already registered? Sign in"}</Button></Stack></CardContent></Card>;
}
