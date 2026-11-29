const STATUSES=["Submitted","Approved","Rejected","Cancelled","Completed","No-show"];
function parseRange(from,to){
  if(typeof from!=="string"||typeof to!=="string"||!/(Z|[+-]\d\d:\d\d)$/.test(from)||!/(Z|[+-]\d\d:\d\d)$/.test(to))throw new Error("Choose a valid date range");
  const start=new Date(from),end=new Date(to);
  if(!Number.isFinite(+start)||!Number.isFinite(+end)||end<=start||end-start>367*86400000)throw new Error("Choose a date range of up to one year");
  return {start,end};
}
function emptyCounts(){return {total:0,Submitted:0,Approved:0,Rejected:0,Cancelled:0,Completed:0,"No-show":0};}
function add(counts,row){counts.total++;if(STATUSES.includes(row.status))counts[row.status]++;}
function rate(n,d){return d?Math.round(n*1000/d)/10:null;}
function summarize(rows){
  const totals=emptyCounts(),teachers=new Map(),students=new Map(),courses=new Map();
  const group=(map,key,name,row)=>{if(!map.has(key))map.set(key,{id:key,name,...emptyCounts()});add(map.get(key),row);};
  for(const row of rows){
    add(totals,row);
    group(teachers,row.teacherId||"missing",row.teacherName,row);
    group(students,row.studentId||"missing",row.studentName,row);
    group(courses,row.courseTitle,row.courseTitle,row);
  }
  const result=map=>[...map.values()].sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name));
  const outcomes=totals.Completed+totals["No-show"];
  return {totals,completionRate:rate(totals.Completed,totals.total),attendanceRate:rate(totals.Completed,outcomes),cancellationRate:rate(totals.Cancelled,totals.total),teachers:result(teachers),students:result(students),courses:result(courses)};
}
module.exports={STATUSES,parseRange,summarize};
