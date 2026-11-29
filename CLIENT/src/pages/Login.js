import React,{useState} from "react";
import {useDispatch,useSelector} from "react-redux";
import {Link,Navigate} from "react-router-dom";
import {Alert,Button,Card,CardContent,Stack,TextField,Typography} from "@mui/material";
import InstitutionSelector from "./InstitutionSelector";
import {login} from "../actions/userActions";
export default function Login(){
  const dispatch=useDispatch(),{userInfo,loading,error}=useSelector(s=>s.userLogin);
  const [email,setEmail]=useState(""),[password,setPassword]=useState("");
  if(userInfo)return <Navigate to="/" replace/>;
  return <Card variant="outlined" sx={{maxWidth:460,mx:"auto",mt:3}}><CardContent><Stack component="form" spacing={2} onSubmit={e=>{e.preventDefault();dispatch(login(email.trim(),password));}}>
  <Typography variant="h4" component="h1">Sign in</Typography><Typography color="text.secondary">Manage your campus appointments.</Typography>{error&&<Alert severity="error">{error}</Alert>}<InstitutionSelector/>
  <TextField required type="email" autoComplete="email" label="Email" value={email} onChange={e=>setEmail(e.target.value)}/><TextField required type="password" autoComplete="current-password" label="Password" value={password} onChange={e=>setPassword(e.target.value)}/><Button type="submit" variant="contained" disabled={loading}>{loading?"Signing in…":"Sign in"}</Button><Button component={Link} to="/register">Create an account</Button></Stack></CardContent></Card>;
}
