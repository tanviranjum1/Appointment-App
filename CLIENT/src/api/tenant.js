export function validCode(value){return typeof value==="string"&&(/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(value))&&!["platform","admin"].includes(value);}
export function selectedInstitution(){return localStorage.getItem("institutionCode")||"default";}
export function initializeInstitution(){
 const code=new URLSearchParams(window.location.search).get("institution");
 if(code&&validCode(code)&&code!==selectedInstitution()){localStorage.removeItem("userInfo");localStorage.setItem("institutionCode",code);}
}
export function switchInstitution(code){
 if(!validCode(code))throw Error("Enter a valid institution code");
 localStorage.removeItem("userInfo");localStorage.setItem("institutionCode",code);window.location.assign("/login");
}
export function institutionHeaders(code=selectedInstitution()){return {"X-Institution-Slug":code};}
