const InstitutionSettings=require("../model/InstitutionSettings");
const {defaults}=require("./institutionPolicy");
async function getSettings(session=null){
 const doc=await InstitutionSettings.findById("institution").session(session).lean();
 return {...defaults,...doc?.config};
}
module.exports={getSettings};
