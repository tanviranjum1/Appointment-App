import React,{createContext,useCallback,useContext,useEffect,useState} from "react";
import axios from "axios";
import {institutionHeaders} from "./tenant";
const Context=createContext({settings:null,refresh:async()=>{}});
export function InstitutionProvider({children}){
 const [settings,setSettings]=useState(null);
 const refresh=useCallback(async()=>{try{const {data}=await axios.get((process.env.REACT_APP_BACKEND_URL||"http://localhost:9291/api")+"/settings",{headers:institutionHeaders()});setSettings(data);}catch{}},[]);
 useEffect(()=>{refresh();},[refresh]);
 return <Context.Provider value={{settings,refresh}}>{children}</Context.Provider>;
}
export const useInstitution=()=>useContext(Context);
