import {createStore,combineReducers,applyMiddleware} from "redux";
import thunk from "redux-thunk";
import {initializeInstitution,selectedInstitution} from "./api/tenant";
import {userLoginReducer} from "./reducers/userReducers";
initializeInstitution();
let userInfo=null;
try{const saved=JSON.parse(localStorage.getItem("userInfo"));if(saved?.token&&(saved.institution||"default")===selectedInstitution())userInfo=saved;else localStorage.removeItem("userInfo");}catch{localStorage.removeItem("userInfo");}
export default createStore(combineReducers({userLogin:userLoginReducer}),{userLogin:{userInfo}},applyMiddleware(thunk));
