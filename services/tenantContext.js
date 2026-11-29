const {AsyncLocalStorage}=require("node:async_hooks");
const mongoose=require("mongoose");
const storage=new AsyncLocalStorage();
const schemas=new Map();
const currentTenant=()=>storage.getStore()||{slug:"default",connection:mongoose.connection,maxUsers:0};
const currentConnection=()=>currentTenant().connection;
function tenantModel(name,schema){
 const root=mongoose.model(name,schema);schemas.set(name,schema);
 const resolve=()=>{const db=currentConnection();return db.models[name]||db.model(name,schema);};
 return new Proxy(root,{
   get(_target,key){const model=resolve(),value=Reflect.get(model,key,model);return typeof value==="function"&&key!=="prototype"?value.bind(model):value;},
   construct(_target,args){const model=resolve();return new model(...args);},
   apply(_target,_this,args){return resolve()(...args);}
 });
}
function tenantConnection(dbName){
 const db=mongoose.connection.useDb(dbName,{useCache:true});
 for(const [name,schema] of schemas)if(!db.models[name])db.model(name,schema);
 return db;
}
async function initialize(connection=currentConnection()){
 await Promise.all([...schemas.keys()].map(name=>connection.models[name].init()));
}
function runTenant(tenant,work){return storage.run(tenant,work);}
module.exports={tenantModel,currentTenant,currentConnection,tenantConnection,initialize,runTenant};
