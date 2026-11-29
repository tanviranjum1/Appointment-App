import React,{useState} from "react";
import {Alert,Button,Dialog,DialogActions,DialogContent,DialogTitle,Stack,TextField} from "@mui/material";
import {api,errorMessage} from "../api/appointmentApi";
export default function MeetingNotesDialog({item,user,onClose,onSaved}){
  const [summary,setSummary]=useState(item.meetingSummary||""),[followUp,setFollowUp]=useState(item.followUp||""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const submit=async e=>{e.preventDefault();setBusy(true);setError("");try{await api(user).patch("/appointments/"+item._id+"/notes",{meetingSummary:summary,followUp});onSaved();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <Dialog open fullWidth maxWidth="sm" onClose={()=>{if(!busy)onClose();}}><form onSubmit={submit}><DialogTitle>Meeting summary and follow-up</DialogTitle><DialogContent dividers><Stack spacing={2}>
    <Alert severity="info">These notes are shared with the student and visible to administrators. Do not include confidential personal information.</Alert>{error&&<Alert severity="error">{error}</Alert>}
    <TextField label="Meeting summary" multiline minRows={4} value={summary} onChange={e=>setSummary(e.target.value)} inputProps={{maxLength:2000}} helperText={summary.length+"/2000"}/>
    <TextField label="Follow-up actions" multiline minRows={3} value={followUp} onChange={e=>setFollowUp(e.target.value)} inputProps={{maxLength:1000}} helperText={followUp.length+"/1000"}/>
    </Stack></DialogContent><DialogActions><Button disabled={busy} onClick={onClose}>Cancel</Button><Button disabled={busy} variant="contained" type="submit">{busy?"Saving…":"Save notes"}</Button></DialogActions></form></Dialog>;
}
