import React,{useState} from "react";
import {Alert,Button,Stack,TextField,Typography} from "@mui/material";
import {selectedInstitution,switchInstitution} from "../api/tenant";
export default function InstitutionSelector(){
 const [code,setCode]=useState(selectedInstitution()),[error,setError]=useState("");
 return <Stack gap={1}><Typography variant="caption">Current institution: {selectedInstitution()}</Typography><Stack direction="row" gap={1}><TextField size="small" fullWidth label="Institution code" value={code} onChange={e=>setCode(e.target.value.toLowerCase())}/><Button type="button" disabled={code===selectedInstitution()} onClick={()=>{try{switchInstitution(code.trim());}catch(e){setError(e.message);}}}>Switch</Button></Stack>{error&&<Alert severity="error">{error}</Alert>}<Typography variant="caption" color="text.secondary">Use the code supplied by your institution. Use default for the original workspace.</Typography></Stack>;
}
